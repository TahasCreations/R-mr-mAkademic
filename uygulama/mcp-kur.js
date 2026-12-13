// Tez Ofisi'ni (ve kullanıcının kendi EVREN anahtarı varsa EVREN'i) bu bilgisayardaki
// Claude masaüstü uygulamasına MCP sunucusu olarak ekler. Her kullanıcı kendi Claude hesabını kullanır.
// Panelden (Kurulum ekranı) ya da doğrudan çalıştırılabilir: node mcp-kur.js
"use strict";
const fs = require("fs"), path = require("path"), os = require("os");

function claudeKlasoru() {
  return process.platform === "win32" ? path.join(process.env.APPDATA || "", "Claude")
    : process.platform === "darwin" ? path.join(os.homedir(), "Library/Application Support/Claude")
    : path.join(os.homedir(), ".config/Claude");
}
// Microsoft Store'dan kurulan Claude ayarlarını sanal bir klasörde tutar:
// %LOCALAPPDATA%\Packages\Claude_xxxx\LocalCache\Roaming\Claude
function storeKlasorleri() {
  if (process.platform !== "win32" || !process.env.LOCALAPPDATA) return [];
  const pk = path.join(process.env.LOCALAPPDATA, "Packages");
  try {
    return fs.readdirSync(pk).filter(a => /^(AnthropicPBC\.)?Claude_/i.test(a))
      .map(a => path.join(pk, a, "LocalCache", "Roaming", "Claude"));
  } catch { return []; }
}
// Yeni Claude sürümleri ayarları %LOCALAPPDATA%\Claude-Data\<kimlik>\ içinde tutuyor.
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
const ayarYolu = (k = claudeKlasoru()) => path.join(k, "claude_desktop_config.json");
const VERI = path.resolve(__dirname, ".."); // kurulum klasörü (config.json, calisma/)
const mcpYolu = () => path.join(__dirname, "tez-ofisi-mcp.js");

function oku(p = ayarYolu()) {
  if (!fs.existsSync(p)) return {};
  return JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "") || "{}");
}

// Bu bilgisayardaki Claude bağlantı durumu
function durum() {
  const ks = klasorler();
  const d = { claudeVar: ks.some(k => fs.existsSync(k)) || storeKlasorleri().length > 0 || veriKlasorleri().length > 0, dosyalar: ks.length, eksikDosya: 0, tezOfisi: false, evren: false, baskaKlasor: null, store: storeKlasorleri().length > 0 };
  for (const k of ks) {
    try {
      const s = (oku(ayarYolu(k)).mcpServers || {});
      const bu = s["tez-ofisi"] && path.resolve((s["tez-ofisi"].args || [])[0] || "").toLowerCase() === path.resolve(mcpYolu()).toLowerCase();
      if (!bu) d.eksikDosya++;
      const eski = s["tez-ofisi"] && path.resolve((s["tez-ofisi"].args || [])[0] || "");
      if (eski && !bu && !fs.existsSync(eski) && eski.toLowerCase().startsWith(VERI.toLowerCase())) d.tasindi = true; // aynı kurulum, dosyalar uygulama/ klasörüne taşınmış
      if (s["tez-ofisi"]) {
        const yol = (s["tez-ofisi"].args || [])[0] || "";
        if (path.resolve(yol).toLowerCase() === path.resolve(mcpYolu()).toLowerCase()) d.tezOfisi = true;
        else if (!d.tezOfisi) d.baskaKlasor = yol;
      }
      if (s["evren"]) d.evren = true;
    } catch (e) { d.hata = "Claude ayar dosyası okunamadı: " + e.message; }
  }
  if (d.tezOfisi) d.baskaKlasor = null;
  return d;
}

function kur() {
  let ayar = {};
  try { ayar = JSON.parse(fs.readFileSync(path.join(VERI, "config.json"), "utf8").replace(/^\uFEFF/, "")); } catch {}
  // Claude, PATH'te node'u bulamayabilir; bu yüzden node'un tam yolu yazılır.
  const node = process.execPath;
  const yazilan = [], hatalar = [];
  let sunucular = [];
  for (const k of klasorler()) {
    const p = ayarYolu(k);
    let c;
    try { c = oku(p); } catch (e) { hatalar.push(p + ": geçersiz JSON, dokunulmadı"); continue; }
    try {
      if (fs.existsSync(p)) fs.copyFileSync(p, p + ".yedek-" + Date.now());
      else fs.mkdirSync(k, { recursive: true });
      c.mcpServers = c.mcpServers || {};
      c.mcpServers["tez-ofisi"] = { command: node, args: [mcpYolu()] };
      if (ayar.apiKey) c.mcpServers["evren"] = {
        command: node, args: [path.join(__dirname, "evren-mcp.js")],
        env: { EVREN_API_KEY: ayar.apiKey, EVREN_BASE_URL: ayar.baseUrl || "https://evren-llmapi.ssyz.org.tr/v1" }
      };
      fs.writeFileSync(p, JSON.stringify(c, null, 2));
      yazilan.push(p); sunucular = Object.keys(c.mcpServers);
    } catch (e) { hatalar.push(p + ": " + e.message); }
  }
  if (yazilan.length) try {
    const k = path.resolve(VERI, ayar.calismaKlasoru || "calisma"); fs.mkdirSync(k, { recursive: true });
    fs.writeFileSync(path.join(k, ".claude-kurulum.json"), JSON.stringify({ zaman: Date.now(), dosyalar: yazilan }));
  } catch {}
  if (!yazilan.length) return { ok: false, mesaj: "Claude ayar dosyasına yazılamadı. " + hatalar.join("; ") };
  const evrenNot = ayar.apiKey ? "EVREN bağlantısı sizin anahtarınızla eklendi." : "EVREN anahtarı girilmediği için EVREN bağlantısı eklenmedi.";
  return { ok: true, mesaj: "Bağlantı ayarı Claude'un " + yazilan.length + " ayar dosyasına yazıldı. " + evrenNot + " Bağlantı henüz doğrulanmadı: Claude'u tamamen kapatıp (Görev Yöneticisi'nde tüm Claude işlemlerini sonlandırarak) yeniden açın. Claude Tez Ofisi'ne gerçekten bağlandığında bu ekranda \"✓ Bağlandı\" yazar.", sunucular, yazilan };
}

// Bu bilgisayar daha önce Claude'a bağlandıysa (en az bir ayar dosyasında bu klasörün
// tez-ofisi kaydı varsa) ve Claude ayarlarını yeni bir yere taşıdıysa, eksik dosyalara da ekler.
// Hiç bağlanmamış bilgisayarda hiçbir şey yapmaz.
function esitle() {
  const d = durum();
  if (!(d.tezOfisi || d.tasindi) || !d.eksikDosya) return { ok: true, degisti: false };
  const r = kur();
  return Object.assign(r, { degisti: r.ok });
}

module.exports = { kur, durum, esitle, claudeKlasoru, klasorler };

if (require.main === module) {
  const r = kur();
  console.log(r.mesaj.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i"));
  if (r.sunucular) console.log("Mevcut MCP sunuculari: " + r.sunucular.join(", "));
}
