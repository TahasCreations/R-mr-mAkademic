// Tez Ofisi güncelleme modülü. İki yol vardır:
//  1) Kurulum klasörü bir git kopyasıysa (GitHub Desktop ile klonlandıysa): git pull --ff-only
//  2) ZIP ile indirildiyse: GitHub'daki son sürümün ZIP'ini indirir, yalnızca uygulama dosyalarını yeniler.
// Kullanıcının verisi (config.json, calisma/) hiçbir yolda okunmaz, değiştirilmez, silinmez.
// Doğrudan çalıştırılırsa (node uygulama/guncelleme.js) güncellemeyi yapıp çıkar; başlatıcı bunu açılışta kullanır.
"use strict";
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { execFile, execFileSync } = require("child_process");

const UYG = __dirname;                       // uygulama/
const KOK = path.resolve(__dirname, "..");   // kurulum klasörü
const SURUM_DOSYASI = path.join(UYG, ".surum.json");
const VARSAYILAN_DEPO = "TahasCreations/R-mr-mAkademic";
const DAL = "main";
const API = process.env.TEZ_GUNCEL_API || "https://api.github.com";          // testte sahte sunucu için
const ZIPKOK = process.env.TEZ_GUNCEL_ZIP || "https://codeload.github.com";
// Güncellemenin asla dokunmayacağı kullanıcı verisi (kök klasöre göre)
const KORUNAN = [/^config\.json$/i, /^calisma(\/|$)/i, /^\.git(\/|$)/i];

function depoAdi() {
  try {
    const c = JSON.parse(fs.readFileSync(path.join(KOK, "config.json"), "utf8").replace(/^﻿/, ""));
    if (c.guncellemeDeposu && /^[\w.-]+\/[\w.-]+$/.test(c.guncellemeDeposu)) return c.guncellemeDeposu;
  } catch {}
  return VARSAYILAN_DEPO;
}

// Yerel olarak değiştirilmiş uygulama dosyaları (config.json → "yerelKorunan"). ZIP güncellemesi bunların üzerine yazmaz, silmez;
// GitHub'daki yeni hâli farklıysa calisma/.yedek-kod/github-<sha>/ altına karşılaştırma için kaydedilir.
function yerelKorunan() {
  try {
    const c = JSON.parse(fs.readFileSync(path.join(KOK, "config.json"), "utf8").replace(/^\uFEFF/, ""));
    return new Set((Array.isArray(c.yerelKorunan) ? c.yerelKorunan : []).map(x => guvenliGoreli(String(x).replace(/\\/g, "/"))).filter(x => x && x.startsWith("uygulama/")));
  } catch { return new Set(); }
}

// ---------- git yolu ----------
let gitYolu;
function gitBul() {
  if (gitYolu !== undefined) return gitYolu;
  const adaylar = ["git"];
  if (process.platform === "win32") {
    for (const pf of [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Programs")])
      if (pf) adaylar.push(path.join(pf, "Git", "cmd", "git.exe"));
    const gd = process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "GitHubDesktop");
    try {
      for (const d of fs.readdirSync(gd).filter(x => x.startsWith("app-")).sort().reverse())
        adaylar.push(path.join(gd, d, "resources", "app", "git", "cmd", "git.exe"));
    } catch {}
  }
  for (const a of adaylar) {
    try { execFileSync(a, ["--version"], { stdio: "ignore", windowsHide: true, timeout: 5000 }); return (gitYolu = a); } catch {}
  }
  return (gitYolu = null);
}
function git(args, timeout = 25000) {
  return new Promise(ok => {
    const g = gitBul();
    if (!g) return ok({ kod: -1, cikti: "git bulunamadı" });
    execFile(g, args, { cwd: KOK, timeout, windowsHide: true, env: Object.assign({}, process.env, { GIT_TERMINAL_PROMPT: "0" }) },
      (err, stdout, stderr) => ok({ kod: err ? (err.code || 1) : 0, cikti: String(stdout || "").trim(), hata: String(stderr || "").trim() }));
  });
}
const depoMu = () => fs.existsSync(path.join(KOK, ".git")) && !!gitBul();
const mod = () => (depoMu() ? "git" : "zip");

// ---------- ZIP yolu ----------
function yerelSurum() { try { return JSON.parse(fs.readFileSync(SURUM_DOSYASI, "utf8")); } catch { return null; } }

async function githubSon() {
  const r = await fetch(`${API}/repos/${depoAdi()}/commits/${DAL}`, {
    headers: { "User-Agent": "Tez-Ofisi", Accept: "application/vnd.github+json" }, signal: AbortSignal.timeout(15000)
  });
  if (r.status === 404) throw new Error("GitHub'da depo bulunamadı ya da depo gizli (gizli depolar yalnızca GitHub Desktop kurulumlarıyla güncellenir).");
  if (r.status === 403 || r.status === 429) throw new Error("GitHub kısa süreli istek sınırına ulaşıldı; daha sonra tekrar denenecek.");
  if (!r.ok) throw new Error("GitHub yanıtı: HTTP " + r.status);
  const j = await r.json();
  return { sha: j.sha, kisa: String(j.sha).slice(0, 7), mesaj: String((j.commit && j.commit.message) || "").split("\n")[0], tarih: j.commit && j.commit.committer && j.commit.committer.date };
}

// Bağımlılıksız ZIP okuyucu (merkezi dizin + deflate)
function zipAc(buf) {
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error("İndirilen dosya geçerli bir ZIP değil.");
  const adet = buf.readUInt16LE(e + 10);
  let p = buf.readUInt32LE(e + 16);
  const cikti = [];
  for (let i = 0; i < adet; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("ZIP dizini bozuk.");
    const yontem = buf.readUInt16LE(p + 10), boy = buf.readUInt32LE(p + 20);
    const adBoy = buf.readUInt16LE(p + 28), ekBoy = buf.readUInt16LE(p + 30), yorumBoy = buf.readUInt16LE(p + 32);
    const yerel = buf.readUInt32LE(p + 42);
    const ad = buf.slice(p + 46, p + 46 + adBoy).toString("utf8");
    p += 46 + adBoy + ekBoy + yorumBoy;
    if (ad.endsWith("/")) continue;
    const veriBas = yerel + 30 + buf.readUInt16LE(yerel + 26) + buf.readUInt16LE(yerel + 28);
    const ham = buf.slice(veriBas, veriBas + boy);
    const veri = yontem === 0 ? ham : yontem === 8 ? zlib.inflateRawSync(ham) : null;
    if (!veri) throw new Error("Desteklenmeyen ZIP sıkıştırması: " + yontem);
    cikti.push({ ad, veri });
  }
  return cikti;
}

function guvenliGoreli(g) {
  const n = path.posix.normalize(g).replace(/^\/+/, "");
  if (!n || n.startsWith("..") || path.isAbsolute(n)) return null;
  return n;
}

function uygulamaDosyalari(k = UYG, on = "uygulama") {
  const l = [];
  for (const d of fs.readdirSync(k, { withFileTypes: true })) {
    const g = on + "/" + d.name;
    if (d.isDirectory()) l.push(...uygulamaDosyalari(path.join(k, d.name), g)); else l.push(g);
  }
  return l;
}

async function zipGuncelle(son) {
  const r = await fetch(`${ZIPKOK}/${depoAdi()}/zip/${son.sha}`, { headers: { "User-Agent": "Tez-Ofisi" }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error("Güncelleme indirilemedi: HTTP " + r.status);
  const girdiler = zipAc(Buffer.from(await r.arrayBuffer()));
  // ZIP'in en üstündeki "<depo>-<sha>/" klasörünü at
  const dosyalar = [];
  for (const g of girdiler) {
    const ic = guvenliGoreli(g.ad.split("/").slice(1).join("/"));
    if (!ic || KORUNAN.some(k => k.test(ic))) continue;
    dosyalar.push({ ic, veri: g.veri });
  }
  if (!dosyalar.some(d => d.ic === "uygulama/server.js")) throw new Error("İndirilen sürüm beklenen dosyaları içermiyor; güncelleme yapılmadı.");
  // Önce geçici klasöre yaz, sonra yerine koy (yarım kalan güncelleme uygulamayı bozmasın)
  const silYol = p => {
    if (!fs.existsSync(p)) return;
    if (fs.lstatSync(p).isDirectory()) { for (const e of fs.readdirSync(p)) silYol(path.join(p, e)); fs.rmdirSync(p); }
    else fs.unlinkSync(p);
  };
  const gecici = path.join(KOK, ".guncelleme-gecici");
  silYol(gecici);
  for (const d of dosyalar) { const h = path.join(gecici, d.ic); fs.mkdirSync(path.dirname(h), { recursive: true }); fs.writeFileSync(h, d.veri); }
  const yeniSet = new Set(dosyalar.map(d => d.ic));
  const yerel = yerelKorunan(), farkli = [];
  for (const d of dosyalar) {
    const hedef = path.join(KOK, d.ic);
    try { if (fs.readFileSync(hedef).equals(d.veri)) continue; } catch {}  // aynıysa dokunma (çalışan .bat dahil)
    if (yerel.has(d.ic) && fs.existsSync(hedef)) { // yerel değişiklik korunur; GitHub'daki hâli yanına saklanır
      const k = path.join(KOK, "calisma", ".yedek-kod", "github-" + son.kisa, d.ic);
      fs.mkdirSync(path.dirname(k), { recursive: true }); fs.writeFileSync(k, d.veri); farkli.push(d.ic); continue;
    }
    fs.mkdirSync(path.dirname(hedef), { recursive: true });
    fs.copyFileSync(path.join(gecici, d.ic), hedef);
  }
  // Yeni sürümde artık olmayan eski uygulama dosyalarını kaldır (yalnızca uygulama/ içinde)
  for (const g of uygulamaDosyalari()) if (!yeniSet.has(g) && !yerel.has(g) && !g.endsWith("/.surum.json")) silYol(path.join(KOK, g));
  silYol(gecici);
  fs.writeFileSync(SURUM_DOSYASI, JSON.stringify({ sha: son.sha, kisa: son.kisa, mesaj: son.mesaj, tarih: son.tarih, kurulma: Date.now(), yerelKorunan: farkli }));
  return farkli;
}

// Eski düzenden (her şey kök klasördeyken) kalan uygulama dosyalarını kaldırır.
// Yalnızca bu adlara dokunur; config.json ve calisma/ listede yoktur. Git kopyalarında git kendisi temizler.
const ESKI_DOSYALAR = ["server.js", "agents.js", "tez-ofisi-mcp.js", "evren-mcp.js", "mcp-kur.js", "guncelleme.js", "config.ornek.json",
  "Tez Ofisi.vbs", "uygulama-kur.ps1", "baslat.sh", "BENIOKU.md", "Baslat (Windows).bat", "Deneme modu (Windows).bat",
  "Claude baglantisi (Windows).bat", "Uygulamayi Kur (Windows).bat"];
const ESKI_KLASORLER = ["public", "docs"];
function eskiDuzeniTemizle() {
  if (mod() === "git" || !fs.existsSync(path.join(UYG, "server.js")) || path.basename(UYG) !== "uygulama") return [];
  const silinen = [];
  const silYol = p => {
    if (!fs.existsSync(p)) return;
    if (fs.lstatSync(p).isDirectory()) { for (const e of fs.readdirSync(p)) silYol(path.join(p, e)); fs.rmdirSync(p); }
    else fs.unlinkSync(p);
  };
  for (const a of ESKI_DOSYALAR) { const p = path.join(KOK, a); if (fs.existsSync(p) && fs.statSync(p).isFile()) { silYol(p); silinen.push(a); } }
  for (const a of ESKI_KLASORLER) {
    const p = path.join(KOK, a);
    // yalnızca Tez Ofisi'nin kendi eski klasörleri (public/index.html ya da docs/gorseller içeren)
    if (fs.existsSync(path.join(p, a === "public" ? "index.html" : "gorseller"))) { silYol(p); silinen.push(a + "/"); }
  }
  return silinen;
}

// ---------- ortak arayüz ----------
async function surum() {
  if (mod() === "git") {
    const r = await git(["log", "-1", "--format=%h|%cd|%s", "--date=format:%d.%m.%Y %H:%M"], 5000);
    if (r.kod) return null;
    const [kisa, tarih, mesaj] = r.cikti.split("|");
    return { kisa, tarih, mesaj, mod: "git" };
  }
  const y = yerelSurum();
  return y ? { kisa: y.kisa, tarih: y.tarih ? new Date(y.tarih).toLocaleString("tr-TR") : "", mesaj: y.mesaj, mod: "zip" } : { kisa: null, mod: "zip" };
}

async function kontrol() {
  if (mod() === "git") {
    const f = await git(["fetch", "--quiet"]);
    if (f.kod) return { aktif: true, mod: "git", hata: "GitHub'a ulaşılamadı: " + (f.hata || f.cikti).slice(0, 200) };
    const n = await git(["rev-list", "--count", "HEAD..@{u}"], 5000);
    const geride = Number(n.cikti) || 0;
    let uzak = null;
    if (geride) { const l = await git(["log", "-1", "--format=%h|%s", "@{u}"], 5000); const [kisa, mesaj] = l.cikti.split("|"); uzak = { kisa, mesaj }; }
    return { aktif: true, mod: "git", geride, uzak, zaman: Date.now() };
  }
  try {
    const son = await githubSon(), y = yerelSurum();
    const geride = y && y.sha === son.sha ? 0 : 1;
    return { aktif: true, mod: "zip", geride, uzak: geride ? { kisa: son.kisa, mesaj: son.mesaj } : null, zaman: Date.now() };
  } catch (e) { return { aktif: true, mod: "zip", hata: agHatasi(e) }; }
}

async function cek() {
  if (mod() === "git") {
    const r = await git(["pull", "--ff-only", "--quiet"], 60000);
    if (r.kod) {
      const yerel = /local changes|overwritten|yerel/i.test(r.hata) ? " Bu bilgisayarda uygulama dosyalarında değişiklik yapılmış; güncelleme onları ezmemek için durdu." : "";
      return { ok: false, mesaj: "Güncelleme yapılamadı." + yerel + " Ayrıntı: " + (r.hata || r.cikti).slice(0, 300) };
    }
    return { ok: true, mesaj: "Güncel (git)." };
  }
  try {
    const son = await githubSon(), y = yerelSurum();
    if (y && y.sha === son.sha) return { ok: true, mesaj: "Güncel (" + son.kisa + ")." };
    const farkli = await zipGuncelle(son);
    return { ok: true, degisti: true, mesaj: "Güncellendi: " + son.kisa + " — " + son.mesaj +
      (farkli.length ? ". Yerel değişiklik korundu (GitHub'da yeni hâli var, calisma/.yedek-kod/github-" + son.kisa + "/ altında): " + farkli.join(", ") : "") };
  } catch (e) { return { ok: false, mesaj: "Güncelleme yapılamadı: " + agHatasi(e) }; }
}
const agHatasi = e => /fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|timeout|aborted/i.test(String(e && (e.message + (e.cause ? " " + e.cause.code : ""))))
  ? "GitHub'a ulaşılamadı (internet bağlantısı yok ya da yavaş). Uygulama mevcut sürümle çalışmaya devam ediyor." : e.message;

module.exports = { gitBul, kontrol, cek, surum, depoMu, mod, zipAc, eskiDuzeniTemizle };

if (require.main === module) {
  const zaman = setTimeout(() => { console.log("Güncelleme zaman aşımı, atlandı."); process.exit(0); }, 90000);
  try { const t = eskiDuzeniTemizle(); if (t.length) console.log("Eski düzenden kalan dosyalar kaldırıldı: " + t.join(", ")); } catch (e) { console.log("Eski dosyalar temizlenemedi: " + e.message); }
  cek().then(r => { console.log(new Date().toLocaleString("tr-TR") + " güncelleme: " + r.mesaj); clearTimeout(zaman); process.exit(0); });
}
