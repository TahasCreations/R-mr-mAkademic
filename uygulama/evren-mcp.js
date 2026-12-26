#!/usr/bin/env node
// EVREN LLM MCP sunucusu (bagimliliksiz, Node 18+)
// Anahtar EVREN_API_KEY ortam degiskeninden okunur.

const fs = require("fs");
const path = require("path");
const readline = require("readline");
const { modelSirasi, agHatasi } = require("./evren");
const siraAl = modelSirasi(2);

const BASE_URL = process.env.EVREN_BASE_URL || "https://evren-llmapi.ssyz.org.tr/v1";
const API_KEY = process.env.EVREN_API_KEY || "";

const TOOLS = [
  {
    name: "evren_chat",
    description:
      "EVREN (SSB yerli LLM platformu) uzerindeki bir modele mesaj gonderir ve yanitini dondurur. " +
      "Modeller: deepseek-v4.1-flash (~1M token bağlam, kod/ajan/uzun belge, görsel, reasoning_effort), " +
      "glm-5.3 (amiral gemisi akıl yürütme, derin analiz), qwen3.8-flash-next (hızlı sohbet + görsel), " +
      "gemma-4-31b (hızlı sohbet + etkili görsel), qwen3-vl-30b (ağır görsel analiz), auto (otomatik seçim). " +
      "Istege bagli image_path ile yerel bir gorsel de gonderilebilir.",
    inputSchema: {
      type: "object",
      properties: {
        prompt: { type: "string", description: "Modele gonderilecek mesaj" },
        model: { type: "string", description: "Model adi (varsayilan: auto)" },
        system: { type: "string", description: "Istege bagli sistem mesaji" },
        image_path: { type: "string", description: "Istege bagli yerel gorsel dosyasi yolu (png/jpg/webp)" },
        max_tokens: { type: "number", description: "Maksimum cikti token sayisi" },
        temperature: { type: "number", description: "0-2 arasi sicaklik" }
      },
      required: ["prompt"]
    }
  },
  {
    name: "evren_list_models",
    description: "EVREN API'de kullanilabilir modelleri listeler.",
    inputSchema: { type: "object", properties: {} }
  }
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

async function api(pathname, body) {
  if (!API_KEY) throw new Error("EVREN_API_KEY ortam degiskeni tanimli degil.");
  const son = Date.now() + (body ? 120000 : 15000);
  const birak = body && await siraAl(body.model, son);
  let res, text;
  try {
    res = await fetch(BASE_URL + pathname, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + API_KEY,
        "Content-Type": "application/json; charset=utf-8"
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(Math.max(1, son - Date.now()))
    });
    text = await res.text();
  } catch (e) { throw agHatasi(e); }
  finally { if (birak) birak(); }
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  if (!res.ok) {
    const m = (data && data.error && data.error.message) || text;
    throw new Error("HTTP " + res.status + ": " + m);
  }
  const quota = ["x-ratelimit-remaining-tokens", "x-ratelimit-limit-tokens"]
    .map(h => res.headers.get(h) ? h.replace("x-ratelimit-", "") + "=" + res.headers.get(h) : null)
    .filter(Boolean).join(", ");
  return { data, quota };
}

function imagePart(p) {
  const ext = path.extname(p).toLowerCase().replace(".", "");
  const mime = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" }[ext] || "image/png";
  const b64 = fs.readFileSync(p).toString("base64");
  return { type: "image_url", image_url: { url: "data:" + mime + ";base64," + b64 } };
}

async function callTool(name, args) {
  if (name === "evren_list_models") {
    const { data } = await api("/models");
    const ids = (data.data || []).map(m => m.id).join("\n");
    return ids || JSON.stringify(data);
  }
  if (name === "evren_chat") {
    const messages = [];
    if (args.system) messages.push({ role: "system", content: args.system });
    const content = args.image_path
      ? [{ type: "text", text: args.prompt }, imagePart(args.image_path)]
      : args.prompt;
    messages.push({ role: "user", content });
    const body = { model: args.model || "auto", messages };
    if (args.max_tokens) body.max_tokens = args.max_tokens;
    if (args.temperature !== undefined) body.temperature = args.temperature;
    const { data, quota } = await api("/chat/completions", body);
    const msg = data.choices && data.choices[0] && data.choices[0].message;
    const answer = (msg && msg.content) || JSON.stringify(data);
    const u = data.usage || {};
    const meta = "\n\n---\n[model: " + (data.model || body.model) +
      " | token: " + (u.prompt_tokens || 0) + " girdi / " + (u.completion_tokens || 0) + " cikti" +
      (quota ? " | " + quota : "") + "]";
    return answer + meta;
  }
  throw new Error("Bilinmeyen arac: " + name);
}

const rl = readline.createInterface({ input: process.stdin });
rl.on("line", async line => {
  if (!line.trim()) return;
  let req;
  try { req = JSON.parse(line); } catch { return; }
  const { id, method, params } = req;
  if (id === undefined) return; // bildirimler (notifications/initialized vb.)
  try {
    if (method === "initialize") {
      send({ jsonrpc: "2.0", id, result: {
        protocolVersion: (params && params.protocolVersion) || "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "evren", version: "1.0.0" }
      }});
    } else if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    } else if (method === "tools/call") {
      try {
        const text = await callTool(params.name, params.arguments || {});
        send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text }] } });
      } catch (e) {
        send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: "Hata: " + e.message }], isError: true } });
      }
    } else if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
    } else {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message: "Desteklenmeyen metot: " + method } });
    }
  } catch (e) {
    send({ jsonrpc: "2.0", id, error: { code: -32603, message: e.message } });
  }
});
