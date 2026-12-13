// Tez Ofisi güncelleme modülü: uygulama klasörü bir git deposuysa GitHub'daki yeni sürümü çeker.
// Doğrudan çalıştırılırsa (node guncelleme.js) güncellemeyi çekip çıkar; başlatıcı bunu açılışta kullanır.
"use strict";
const fs = require("fs");
const path = require("path");
const { execFile, execFileSync } = require("child_process");

const KOK = __dirname;
let gitYolu; // önbellek

// git'i bul: PATH, Git for Windows, GitHub Desktop'ın kendi git'i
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
    execFile(g, args, {
      cwd: KOK, timeout, windowsHide: true,
      env: Object.assign({}, process.env, { GIT_TERMINAL_PROMPT: "0" })
    }, (err, stdout, stderr) => ok({ kod: err ? (err.code || 1) : 0, cikti: String(stdout || "").trim(), hata: String(stderr || "").trim() }));
  });
}

const depoMu = () => fs.existsSync(path.join(KOK, ".git"));

// Yerel sürüm (kısa commit) — ağ gerektirmez
async function surum() {
  if (!depoMu() || !gitBul()) return null;
  const r = await git(["log", "-1", "--format=%h|%cd|%s", "--date=format:%d.%m.%Y %H:%M"], 5000);
  if (r.kod) return null;
  const [kisa, tarih, mesaj] = r.cikti.split("|");
  return { kisa, tarih, mesaj };
}

// GitHub'da yeni sürüm var mı?
async function kontrol() {
  if (!depoMu()) return { aktif: false, neden: "Uygulama klasörü bir GitHub kopyası (clone) değil." };
  if (!gitBul()) return { aktif: false, neden: "Git bulunamadı (Git for Windows ya da GitHub Desktop kurun)." };
  const f = await git(["fetch", "--quiet"]);
  if (f.kod) return { aktif: true, hata: "GitHub'a ulaşılamadı: " + (f.hata || f.cikti).slice(0, 200) };
  const n = await git(["rev-list", "--count", "HEAD..@{u}"], 5000);
  const geride = Number(n.cikti) || 0;
  let uzak = null;
  if (geride) { const l = await git(["log", "-1", "--format=%h|%s", "@{u}"], 5000); const [kisa, mesaj] = l.cikti.split("|"); uzak = { kisa, mesaj }; }
  return { aktif: true, geride, uzak, zaman: Date.now() };
}

// Yeni sürümü çek (yalnızca ileri sarma; yerel değişiklikleri asla ezmez)
async function cek() {
  if (!depoMu() || !gitBul()) return { ok: false, mesaj: "Güncelleme kapalı (git deposu ya da git yok)." };
  const r = await git(["pull", "--ff-only", "--quiet"], 60000);
  if (r.kod) {
    const yerel = /local changes|overwritten|yerel/i.test(r.hata) ? " Bu bilgisayarda uygulama dosyalarında değişiklik yapılmış; güncelleme onları ezmemek için durdu." : "";
    return { ok: false, mesaj: "Güncelleme yapılamadı." + yerel + " Ayrıntı: " + (r.hata || r.cikti).slice(0, 300) };
  }
  return { ok: true, mesaj: "Güncel." };
}

module.exports = { gitBul, kontrol, cek, surum, depoMu };

// Başlatıcıdan: node guncelleme.js  → açılışta sessizce güncelle
if (require.main === module) {
  const zaman = setTimeout(() => { console.log("Güncelleme zaman aşımı, atlandı."); process.exit(0); }, 40000);
  cek().then(r => { console.log(new Date().toLocaleString("tr-TR") + " güncelleme: " + r.mesaj); clearTimeout(zaman); process.exit(0); });
}
