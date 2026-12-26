"use strict";
// node --test test/evren.test.js — yalnızca geçici çalışma klasörü ve yerel HTTP.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const http = require("node:http");
const { fork, spawn } = require("node:child_process");
const { once } = require("node:events");
const { setTimeout: bekle } = require("node:timers/promises");
const { evrenIstemcisi, agHatasi } = require("../uygulama/evren");

function yanit(res, icerik) {
  res.end(JSON.stringify({ choices: [{ message: { content: icerik } }] }));
}

async function yerelEvren(t, cevapla) {
  const istekler = [];
  const evren = http.createServer(async (req, res) => {
    if (req.url !== "/v1/chat/completions") return res.writeHead(404).end();
    let veri = "";
    for await (const parca of req) veri += parca;
    const g = JSON.parse(veri);
    istekler.push(g);
    if (cevapla) await cevapla(g, res, istekler.length);
    else res.writeHead(500).end();
  });
  evren.listen(0, "127.0.0.1");
  await once(evren, "listening");
  const url = "http://127.0.0.1:" + evren.address().port;
  t.after(() => { evren.close(); evren.closeAllConnections(); });
  const sor = evrenIstemcisi({ baseUrl: url + "/v1", apiKey: "yerel-test", modelEsZamanli: 2 }, () => {});
  return { url, istekler, sor };
}

async function ofis(t, cevapla, ayarlar = {}) {
  const { url, istekler } = await yerelEvren(t, cevapla);
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), "tez-evren-"));
  const uygulama = path.join(kok, "uygulama");
  const kaynak = path.resolve(__dirname, "../uygulama");
  fs.mkdirSync(uygulama);
  for (const ad of fs.readdirSync(kaynak).filter(x => x.endsWith(".js"))) {
    fs.copyFileSync(path.join(kaynak, ad), path.join(uygulama, ad));
  }
  // Portu işletim sistemi seçer. Test başka bir Tez Ofisi oturumunu devralamaz.
  const dosya = path.join(uygulama, "server.js");
  fs.appendFileSync(dosya, '\nsunucu.on("listening", () => process.send(sunucu.address().port));\n');
  fs.writeFileSync(path.join(kok, "config.json"), JSON.stringify({ tarayiciAc: false, ...ayarlar }));
  const sunucu = fork(dosya, [], {
    cwd: kok, silent: true, windowsHide: true,
    env: { ...process.env, HOME: kok, USERPROFILE: kok, APPDATA: kok, LOCALAPPDATA: kok,
      TEZ_EVREN_URL: url + "/v1", EVREN_API_KEY: "yerel-test", TEZ_GUNCEL_API: url,
      PORT: "0", TEZ_RETRY_MS: "1", TEZ_MOCK: cevapla ? "0" : "1" }
  });
  sunucu.stderr.pipe(process.stderr);
  t.after(async () => {
    if (sunucu.exitCode === null && !sunucu.signalCode) {
      const cikis = once(sunucu, "exit");
      sunucu.kill();
      await cikis;
    }
    if (path.dirname(kok) === os.tmpdir() && path.basename(kok).startsWith("tez-evren-")) {
      fs.rmSync(kok, { recursive: true, force: true, maxRetries: 3 });
    }
  });
  const [port] = await once(sunucu, "message", { signal: AbortSignal.timeout(8000) });
  async function api(yol, veri) {
    const r = await fetch("http://127.0.0.1:" + port + "/api/" + yol, {
      method: veri ? "POST" : "GET", headers: { "X-Tez-Ofisi": "1", "Content-Type": "application/json" },
      body: JSON.stringify(veri), signal: AbortSignal.timeout(12000)
    });
    assert.equal(r.status, 200);
    return r.json();
  }
  async function sonuc(sure = 4000) {
    const son = Date.now() + sure;
    while (Date.now() < son) {
      const d = await api("durum");
      if (!d.mesgul) return d;
      await bekle(40);
    }
    assert.fail("Ekip beklenen sürede boşta durumuna dönmedi.");
  }
  return { api, istekler, sonuc, mesaj: metin => api("mesaj", { metin, word: false }) };
}

test("asılı kalan HTTP gövdesi iptal edilir, yedek kalan sürede yanıtlar", async t => {
  const { sor, istekler } = await yerelEvren(t, (g, res) => {
    if (g.model === "bir") return res.write('{"choices":');
    yanit(res, "tamam");
  });
  const sonuc = await sor(["bir", "iki"], [], { toplamMs: 1000, plan: true });
  assert.equal(sonuc, "tamam");
  assert.deepEqual(istekler.map(g => g.model), ["bir", "iki"]);
});

test("tüm modeller sessizken denemeler tek zaman sınırını paylaşır", async t => {
  const { sor, istekler } = await yerelEvren(t, () => {});
  const bas = Date.now();
  await assert.rejects(sor(["bir", "iki", "üç", "dört"], [], { toplamMs: 600 }), /süre/);
  assert.ok(Date.now() - bas < 1250);
  assert.ok(istekler.length <= 2);
});

test("iki eşzamanlı istek sınırı korunur, süresi dolan sıra görevi engellemez", async t => {
  const bekleyenler = [];
  const { sor, istekler } = await yerelEvren(t, (g, res, no) => {
    if (no <= 2) bekleyenler.push(res);
    else yanit(res, "yeni");
  });
  const basla = (id, toplamMs = 3000) => sor(["tek"], [{ role: "user", content: id }], { toplamMs });
  const ilkler = Promise.all([basla("1"), basla("2")]);
  await assert.rejects(basla("iptal", 150), /sırası/);
  const son = basla("3");
  assert.equal(istekler.length, 2);
  for (const r of bekleyenler) yanit(r, "ilk");
  await ilkler;
  assert.equal(await son, "yeni");
  assert.equal(istekler.length, 3);
  assert.equal(istekler[2].messages[0].content, "3");
});

test("ilk model doluyken uygun yedek sıra süresi içinde devralır", async t => {
  const bekleyenler = [];
  const { sor, istekler } = await yerelEvren(t, (g, res) => {
    if (g.model === "dolu") bekleyenler.push(res);
    else yanit(res, "yedek");
  });
  const ilkler = Promise.all([sor(["dolu"], []), sor(["dolu"], [])]);
  assert.equal(await sor(["dolu", "bos"], [], { toplamMs: 1000 }), "yedek");
  for (const r of bekleyenler) yanit(r, "ilk");
  await ilkler;
  assert.deepEqual(istekler.map(g => g.model), ["dolu", "dolu", "bos"]);
});

test("429 için Retry-After boyunca aynı modele dönülmez, 403 tekrar edilmez", async t => {
  const { sor, istekler } = await yerelEvren(t, (g, res) => {
    if (g.model === "kota") return res.writeHead(429, { "Retry-After": "60" }).end("{}");
    if (g.model === "yasak") return res.writeHead(403).end("{}");
    yanit(res, "tamam");
  });
  for (let i = 0; i < 2; i++) assert.equal(await sor(["kota", "yedek"], []), "tamam");
  await assert.rejects(sor(["yasak", "yedek"], []), /403/);
  assert.deepEqual(istekler.map(g => g.model), ["kota", "yedek", "yedek", "yasak"]);
  const hata = agHatasi({ cause: { code: "ENOTFOUND" } });
  assert.match(hata.message, /DNS/);
  assert.ok(!hata.gecici);
});

test("MCP görevi bekletilmez, bozuk JSON sonsuz bir döngüye girmez", async t => {
  const { api, istekler } = await ofis(t, (g, res) => yanit(res, "geçersiz çıktı"));
  const { gorevler } = await api("gorev", { ajan: "sentez", gorev: "kontrol" });
  const d = await api("gorev?id=" + gorevler[0].id + "&bekle=3");
  assert.equal(d.gorevler[0].durum, "hata");
  assert.match(d.gorevler[0].rapor, /geçersiz yanıt/);
  assert.equal(istekler.length, 2);
});

test("doğrudan EVREN MCP çağrılarında da aynı anda en fazla iki istek yürür", async t => {
  let aktif = 0, enFazla = 0;
  const { url, istekler } = await yerelEvren(t, async (g, res) => {
    enFazla = Math.max(enFazla, ++aktif);
    await bekle(100);
    aktif--;
    yanit(res, "tamam");
  });
  const mcp = spawn(process.execPath, [path.resolve(__dirname, "../uygulama/evren-mcp.js")], {
    windowsHide: true, timeout: 6000,
    env: { ...process.env, EVREN_BASE_URL: url + "/v1", EVREN_API_KEY: "yerel-test" }
  });
  const cikis = once(mcp, "close");
  let cikti = "";
  mcp.stdout.on("data", veri => { cikti += veri; });
  for (const id of [1, 2, 3, 4]) {
    mcp.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method: "tools/call",
      params: { name: "evren_chat", arguments: { model: "tek", prompt: "kontrol" } } }) + "\n");
  }
  mcp.stdin.end();
  assert.equal((await cikis)[0], 0);
  assert.equal(enFazla, 2);
  assert.equal(istekler.length, 4);
  const cevaplar = cikti.trim().split("\n").map(s => JSON.parse(s));
  assert.deepEqual(cevaplar.map(c => c.id).sort(), [1, 2, 3, 4]);
  assert.ok(cevaplar.every(c => c.result.content[0].text.startsWith("tamam")));
});

test("Defne özet alamadığında hazır uzman raporu sohbete ulaşır", async t => {
  const { mesaj, sonuc, istekler } = await ofis(t, (g, res, no) => {
    if (no === 1) return yanit(res, '{"gorevler":[{"ajan":"hakem","gorev":"kontrol"}]}');
    if (no === 2) return yanit(res, '{"eylem":"bitir","icerik":"uzman-raporu"}');
    res.writeHead(503).end("{}");
  });
  await mesaj("incele");
  const d = await sonuc();
  assert.match(d.gecmis.at(-1).metin, /503[\s\S]*uzman-raporu/);
  assert.ok(d.ajanlar.every(a => a.durum === "bos"));
  assert.equal(istekler.length, 6);
});

test("aynı dosya okuması sürekli yinelenmez ve son çağrı seçili modelde kalır", async t => {
  const { api, istekler } = await ofis(t, (g, res, no) => {
    yanit(res, no <= 3 ? '{"eylem":"dosya_oku","yol":"taslak/eksik.md"}' : '{"eylem":"bitir","icerik":"tamam"}');
  }, { ajanModelleri: { literatur: "secili" } });
  const { gorevler } = await api("gorev", { ajan: "literatur", gorev: "kontrol" });
  const d = await api("gorev?id=" + gorevler[0].id + "&bekle=3");
  assert.equal(d.gorevler[0].durum, "bitti");
  assert.equal(istekler.length, 4);
  assert.ok(istekler.every(x => x.model === "secili"));
  assert.equal(istekler[3].messages.filter(m => m.content.startsWith("Dosya içeriği (")).length, 1);
});

test("hata sonrası sıradaki her mesaj kendi bağlamıyla bir kez işlenir", async t => {
  let ilk;
  const { mesaj, sonuc, istekler } = await ofis(t, (g, res, no) => {
    if (no === 1) { ilk = res; return; }
    yanit(res, JSON.stringify({ yanit: "yanıt-" + no, gorevler: [] }));
  });
  await mesaj("ilk-mesaj");
  await mesaj("ikinci-mesaj");
  await mesaj("son-mesaj");
  for (let i = 0; !ilk && i < 100; i++) await bekle(10);
  ilk.writeHead(401).end('{"error":{"message":"Unauthorized"}}');
  const d = await sonuc();
  assert.equal(istekler.length, 3);
  assert.match(istekler[1].messages[1].content, /ikinci-mesaj/);
  assert.doesNotMatch(istekler[1].messages[1].content, /son-mesaj/);
  assert.match(istekler[2].messages[1].content, /son-mesaj/);
  const cevaplar = d.gecmis.filter(x => x.rol === "koordinator").map(x => x.metin);
  assert.match(cevaplar[0], /401/);
  assert.deepEqual(cevaplar.slice(1), ["yanıt-2", "yanıt-3"]);
});

test("boş yanıtta yedek modele geçilir ve plan tamamlanır", async t => {
  const { mesaj, sonuc, istekler } = await ofis(t, (g, res, no) =>
    yanit(res, no === 1 ? " " : '{"yanit":"tamam","gorevler":[]}'));
  await mesaj("kontrol");
  const d = await sonuc();
  assert.equal(d.gecmis.at(-1).metin, "tamam");
  assert.equal(istekler.length, 2);
  assert.notEqual(istekler[0].model, istekler[1].model);
});

test("deneme modunda Defne ve uzmanlar dış istek olmadan bitirir", async t => {
  const { mesaj, sonuc, istekler } = await ofis(t, null);
  await mesaj("deneme");
  const d = await sonuc(14000);
  assert.equal(d.mock, true);
  assert.equal(istekler.length, 0);
  assert.match(d.gecmis.at(-1).metin, /Deneme modu/);
  assert.ok(d.ajanlar.every(a => a.durum === "bos"));
});
