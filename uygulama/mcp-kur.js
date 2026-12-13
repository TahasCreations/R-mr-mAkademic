// Tez Ofisi'ni (ve kullanıcının EVREN anahtarı varsa EVREN'i) bu bilgisayardaki
// Ana Beyin istemcilerine MCP sunucusu olarak ekler:
//   - Claude Desktop (claude_desktop_config.json)
//   - Google Antigravity (~/.gemini/config/mcp_config.json)
//   - Gemini CLI (~/.gemini/settings.json)
// Panelden (Kurulum ekranı) ya da doğrudan çalıştırılabilir: node mcp-kur.js [claude|antigravity|gemini|hepsi]
"use strict";
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");

const VERI = path.resolve(__dirname, ".."); // kurulum klasörü (config.json, calisma/)
const mcpYolu = () => path.join(__dirname, "tez-ofisi-mcp.js");
const evrenMcpYolu = () => path.join(__dirname, "evren-mcp.js");

function komutVar(cmd, ekstraYollar = []) {
  for (const p of ekstraYollar) if (p && fs.existsSync(p)) return true;
  try {
    const tool = process.platform === "win32" ? "where" : "which";
    execFileSync(tool, [cmd], { stdio: "ignore", windowsHide: true, timeout: 3000 });
    return true;
  } catch { return false; }
}

// ---------- Claude Desktop yolları ----------
function claudeKlasoru() {
  return process.platform === "win32" ? path.join(process.env.APPDATA || "", "Claude")
    : process.platform === "darwin" ? path.join(os.homedir(), "Library/Application Support/Claude")
    : path.join(os.homedir(), ".config/Claude");
}
function storeKlasorleri() {
  if (process.platform !== "win32" || !process.env.LOCALAPPDATA) return [];
  const pk = path.join(process.env.LOCALAPPDATA, "Packages");
  try {
    return fs.readdirSync(pk).filter(a => /^(AnthropicPBC\.)?Claude_/i.test(a))
      .map(a => path.join(pk, a, "LocalCache", "Roaming", "Claude"));
  } catch { return []; }
}
function veriKlasorleri() {
  if (process.platform !== "win32" || !process.env.LOCALAPPDATA) return [];
  const kok = path.join(process.env.LOCALAPPDATA, "Claude-Data");
  try {
    return fs.readdirSync(kok, { withFileTypes: true }).filter(d => d.isDirectory() && /^claude/i.test(d.name))
      .map(d => path.join(kok, d.name));
  } catch { return []; }
}
function klasorler() {
  const k = [claudeKlasoru(), ...storeKlasorleri(), ...veriKlasorleri()];
  return [...new Set(k)];
}
const claudeAyarYolu = (k = claudeKlasoru()) => path.join(k, "claude_desktop_config.json");

// ---------- Antigravity & Gemini CLI yolları ----------
const geminiKok = () => path.join(os.homedir(), ".gemini");
const antigravityAyarYolu = () => path.join(geminiKok(), "config", "mcp_config.json");
const geminiCliAyarYolu = () => path.join(geminiKok(), "settings.json");

function antigravityVarMi() {
  return fs.existsSync(path.join(geminiKok(), "config"))
    || fs.existsSync(path.join(geminiKok(), "antigravity"))
    || komutVar("agy", [
      process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "agy", "bin", "agy.exe"),
      process.platform === "darwin" ? "/Applications/Antigravity.app" : null
    ]);
}
function geminiCliVarMi() {
  return fs.existsSync(geminiCliAyarYolu())
    || komutVar("gemini", [
      process.env.APPDATA && path.join(process.env.APPDATA, "npm", "gemini.cmd"),
      process.env.APPDATA && path.join(process.env.APPDATA, "npm", "gemini.ps1")
    ]);
}

// ---------- Ortak JSON okuma / yazma / durum ----------
function oku(p) {
  if (!fs.existsSync(p)) return {};
  return JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "") || "{}");
}
function configOku() {
  try { return JSON.parse(fs.readFileSync(path.join(VERI, "config.json"), "utf8").replace(/^\uFEFF/, "")); } catch { return {}; }
}
function kurulumKaydet(tur, yazilan) {
  if (!yazilan.length) return;
  try {
    const ayar = configOku();
    const k = path.resolve(VERI, ayar.calismaKlasoru || "calisma");
    fs.mkdirSync(k, { recursive: true });
    if (tur === "claude") {
      fs.writeFileSync(path.join(k, ".claude-kurulum.json"), JSON.stringify({ zaman: Date.now(), dosyalar: yazilan }));
    }
    const p = path.join(k, ".ana-beyin-kurulum.json");
    let tum = {};
    try { tum = JSON.parse(fs.readFileSync(p, "utf8")); } catch {}
    tum[tur] = { zaman: Date.now(), dosyalar: yazilan };
    fs.writeFileSync(p, JSON.stringify(tum, null, 2));
  } catch {}
}

function tekDurum(dosyaListesi, kuruluVar, ad) {
  const d = { var: kuruluVar, dosyalar: dosyaListesi.length, eksikDosya: 0, tezOfisi: false, evren: false, baskaKlasor: null, tasindi: false };
  for (const p of dosyaListesi) {
    try {
      const s = (oku(p).mcpServers || {});
      const yol = (s["tez-ofisi"] && s["tez-ofisi"].args && s["tez-ofisi"].args[0]) || "";
      const bu = !!(s["tez-ofisi"] && path.resolve(yol).toLowerCase() === path.resolve(mcpYolu()).toLowerCase());
      if (!bu) d.eksikDosya++;
      const eski = s["tez-ofisi"] && path.resolve(yol);
      if (eski && !bu && !fs.existsSync(eski) && eski.toLowerCase().startsWith(VERI.toLowerCase())) d.tasindi = true;
      if (s["tez-ofisi"]) {
        if (bu) d.tezOfisi = true;
        else if (!d.tezOfisi) d.baskaKlasor = yol;
      }
      if (s["evren"]) d.evren = true;
    } catch (e) { d.hata = `${ad} ayar dosyası okunamadı: ${e.message}`; }
  }
  if (d.tezOfisi) d.baskaKlasor = null;
  return d;
}

function durum() {
  const ks = klasorler();
  const claudeVar = ks.some(k => fs.existsSync(k)) || storeKlasorleri().length > 0 || veriKlasorleri().length > 0;
  const claude = tekDurum(ks.map(k => claudeAyarYolu(k)), claudeVar, "Claude");
  claude.claudeVar = claudeVar;
  claude.store = storeKlasorleri().length > 0;

  const antigravity = tekDurum([antigravityAyarYolu()], antigravityVarMi(), "Antigravity");
  const gemini = tekDurum([geminiCliAyarYolu()], geminiCliVarMi(), "Gemini CLI");

  return Object.assign({}, claude, {
    istemciler: { claude, antigravity, gemini }
  });
}

function mcpSunucuYaz(dosyaYollari, tur) {
  const ayar = configOku();
  const node = process.execPath;
  const yazilan = [], hatalar = [];
  let sunucular = [];
  for (const p of dosyaYollari) {
    let c;
    try { c = oku(p); } catch (e) { hatalar.push(p + ": geçersiz JSON, dokunulmadı"); continue; }
    try {
      if (fs.existsSync(p)) fs.copyFileSync(p, p + ".yedek-" + Date.now());
      else fs.mkdirSync(path.dirname(p), { recursive: true });
      c.mcpServers = c.mcpServers || {};
      c.mcpServers["tez-ofisi"] = { command: node, args: [mcpYolu()] };
      if (ayar.apiKey) {
        c.mcpServers["evren"] = {
          command: node, args: [evrenMcpYolu()],
          env: { EVREN_API_KEY: ayar.apiKey, EVREN_BASE_URL: ayar.baseUrl || "https://evren-llmapi.ssyz.org.tr/v1" }
        };
      }
      fs.writeFileSync(p, JSON.stringify(c, null, 2));
      yazilan.push(p);
      sunucular = Object.keys(c.mcpServers);
    } catch (e) { hatalar.push(p + ": " + e.message); }
  }
  kurulumKaydet(tur, yazilan);
  return { yazilan, hatalar, sunucular, evrenVar: !!ayar.apiKey };
}

function kur(hedef = "claude") {
  const h = String(hedef || "claude").toLowerCase();
  if (h === "hepsi") {
    const sonuclar = {};
    for (const t of ["claude", "antigravity", "gemini"]) sonuclar[t] = kur(t);
    const ok = Object.values(sonuclar).some(r => r.ok);
    return { ok, mesaj: Object.entries(sonuclar).map(([k, v]) => `${k}: ${v.ok ? "yazıldı" : v.mesaj}`).join(" | "), sonuclar };
  }
  if (h === "antigravity") {
    const r = mcpSunucuYaz([antigravityAyarYolu()], "antigravity");
    if (!r.yazilan.length) return { ok: false, mesaj: "Antigravity MCP ayar dosyasına yazılamadı. " + r.hatalar.join("; ") };
    const evrenNot = r.evrenVar ? "EVREN bağlantısı da eklendi." : "EVREN anahtarı girilmediği için yalnızca Tez Ofisi eklendi.";
    return {
      ok: true, hedef: "antigravity", sunucular: r.sunucular, yazilan: r.yazilan,
      mesaj: `Tez Ofisi, Google Antigravity ayar dosyasına (${r.yazilan[0]}) yazıldı. ${evrenNot} Antigravity içinde MCP sunucularını yenileyin ya da Antigravity'yi yeniden açın; ilk araç çağrısında burada "✓ Bağlandı" görünür.`
    };
  }
  if (h === "gemini") {
    const r = mcpSunucuYaz([geminiCliAyarYolu()], "gemini");
    if (!r.yazilan.length) return { ok: false, mesaj: "Gemini CLI settings.json dosyasına yazılamadı. " + r.hatalar.join("; ") };
    const evrenNot = r.evrenVar ? "EVREN bağlantısı da eklendi." : "EVREN anahtarı girilmediği için yalnızca Tez Ofisi eklendi.";
    return {
      ok: true, hedef: "gemini", sunucular: r.sunucular, yazilan: r.yazilan,
      mesaj: `Tez Ofisi, Gemini CLI ayar dosyasına (${r.yazilan[0]}) yazıldı. ${evrenNot} Terminalde "gemini" yazıp /mcp list ile bağlantıyı görebilirsiniz; ilk mesajda burada "✓ Bağlandı" görünür.`
    };
  }
  const r = mcpSunucuYaz(klasorler().map(k => claudeAyarYolu(k)), "claude");
  if (!r.yazilan.length) return { ok: false, mesaj: "Claude ayar dosyasına yazılamadı. " + r.hatalar.join("; ") };
  const evrenNot = r.evrenVar ? "EVREN bağlantısı sizin anahtarınızla eklendi." : "EVREN anahtarı girilmediği için EVREN bağlantısı eklenmedi.";
  return {
    ok: true, hedef: "claude", sunucular: r.sunucular, yazilan: r.yazilan,
    mesaj: "Bağlantı ayarı Claude'un " + r.yazilan.length + " ayar dosyasına yazıldı. " + evrenNot + " Bağlantı henüz doğrulanmadı: Claude'u tamamen kapatıp (Görev Yöneticisi'nde tüm Claude işlemlerini sonlandırarak) yeniden açın. Claude Tez Ofisi'ne gerçekten bağlandığında bu ekranda \"✓ Bağlandı\" yazar."
  };
}

function esitle() {
  const d = durum();
  const c = d.istemciler.claude;
  if (!(c.tezOfisi || c.tasindi) || !c.eksikDosya) return { ok: true, degisti: false };
  const r = kur("claude");
  return Object.assign(r, { degisti: r.ok });
}

module.exports = { kur, durum, esitle, claudeKlasoru, klasorler, antigravityAyarYolu, geminiCliAyarYolu };

if (require.main === module) {
  const arg = process.argv[2] || "claude";
  const r = kur(arg);
  console.log(r.mesaj.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i"));
  if (r.sunucular) console.log("Mevcut MCP sunuculari: " + r.sunucular.join(", "));
}
