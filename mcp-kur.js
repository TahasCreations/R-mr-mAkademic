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
const ayarYolu = () => path.join(claudeKlasoru(), "claude_desktop_config.json");
const mcpYolu = () => path.join(__dirname, "tez-ofisi-mcp.js");

function oku() {
  const p = ayarYolu();
  if (!fs.existsSync(p)) return {};
  return JSON.parse(fs.readFileSync(p, "utf8").replace(/^﻿/, "") || "{}");
}

// Bu bilgisayardaki Claude bağlantı durumu
function durum() {
  const d = { claudeVar: fs.existsSync(claudeKlasoru()), tezOfisi: false, evren: false, baskaKlasor: null };
  try {
    const c = oku(), s = (c.mcpServers || {});
    if (s["tez-ofisi"]) {
      const yol = (s["tez-ofisi"].args || [])[0] || "";
      if (path.resolve(yol).toLowerCase() === path.resolve(mcpYolu()).toLowerCase()) d.tezOfisi = true;
      else d.baskaKlasor = yol;
    }
    d.evren = !!s["evren"];
  } catch (e) { d.hata = "Claude ayar dosyası okunamadı: " + e.message; }
  return d;
}

function kur() {
  const p = ayarYolu();
  let c;
  try { c = oku(); } catch (e) { return { ok: false, mesaj: "Claude ayar dosyası geçersiz; dokunulmadı. " + e.message }; }
  if (fs.existsSync(p)) fs.copyFileSync(p, p + ".yedek-" + Date.now());
  else fs.mkdirSync(path.dirname(p), { recursive: true });
  c.mcpServers = c.mcpServers || {};
  c.mcpServers["tez-ofisi"] = { command: "node", args: [mcpYolu()] };

  let ayar = {};
  try { ayar = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8")); } catch {}
  let evrenNot;
  if (ayar.apiKey) {
    c.mcpServers["evren"] = {
      command: "node", args: [path.join(__dirname, "evren-mcp.js")],
      env: { EVREN_API_KEY: ayar.apiKey, EVREN_BASE_URL: ayar.baseUrl || "https://evren-llmapi.ssyz.org.tr/v1" }
    };
    evrenNot = "EVREN bağlantısı sizin anahtarınızla eklendi.";
  } else evrenNot = "EVREN anahtarı girilmediği için EVREN bağlantısı eklenmedi.";
  fs.writeFileSync(p, JSON.stringify(c, null, 2));
  return { ok: true, mesaj: "Claude'a eklendi. " + evrenNot + " Claude uygulamasını tamamen kapatıp (sistem tepsisinden de çıkın) yeniden açın.", sunucular: Object.keys(c.mcpServers) };
}

module.exports = { kur, durum, claudeKlasoru };

if (require.main === module) {
  const r = kur();
  console.log(r.mesaj.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i"));
  if (r.sunucular) console.log("Mevcut MCP sunuculari: " + r.sunucular.join(", "));
}
