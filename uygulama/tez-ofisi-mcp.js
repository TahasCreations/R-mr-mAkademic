#!/usr/bin/env node
// Tez Ofisi MCP köprüsü — Claude'u ofisin "ana beyni" yapar (bağımlılıksız, Node 18+)
// Claude uygulaması bu dosyayı başlatır; çalışan Tez Ofisi sunucusuna (localhost) bağlanır,
// sunucu kapalıysa kendisi başlatır.
"use strict";
const fs = require("fs");
const path = require("path");
const readline = require("readline");
const { spawn } = require("child_process");

const KLASOR = __dirname;                    // uygulama/
const VERI = path.resolve(__dirname, ".."); // config.json ve calisma/ burada
let PORT = 3737;
try { PORT = JSON.parse(fs.readFileSync(path.join(VERI, "config.json"), "utf8").replace(/^\uFEFF/, "")).port || 3737; } catch {}
const URL_ = `http://127.0.0.1:${PORT}`;
// Claude bu köprüyü gerçekten başlattığında kayıt bırakılır; panel "Bağlandı" bilgisini yalnızca buna dayanarak gösterir.
function baglantiKaydet(istemci) {
  try {
    let calisma = "calisma";
    try { calisma = JSON.parse(fs.readFileSync(path.join(VERI, "config.json"), "utf8").replace(/^\uFEFF/, "")).calismaKlasoru || calisma; } catch {}
    const k = path.resolve(VERI, calisma); fs.mkdirSync(k, { recursive: true });
    fs.writeFileSync(path.join(k, ".claude-baglanti.json"), JSON.stringify({ zaman: Date.now(), istemci: istemci || null }));
  } catch {}
}

const TALIMAT = `Tez Ofisi: tez, makale, proje önerisi ve teknik raporlar için çok ajanlı araştırma ve geri bildirim ekibi. Kullanıcının rolü (öğrenci, danışman, araştırmacı), belge türü, alanı ve atıf stili ofis_durumu çıktısında kurulum.profil olarak yazar; yanıtlarını buna göre uyarla. Sen (Claude) ekibin ana beynisin.
Ekip EVREN modelleriyle çalışır: literatur (Kerem), yontem (Selin), hakem (Murat), editor (Elif), apa (Can), koordinator (Defne, panelde yazarla konuşur).
Çalışma şekli:
1) ofis_durumu ile başla: aktif tez, dosyalar, panel sohbetinin son mesajları.
2) Tezi anlamak için tez haritası notunu ve bolum_listesi/bolum_oku araçlarını kullan; uzun dosyaları kendin bölüm bölüm oku.
Uzun bir işe başlarken gorevimi_yaz ile ofisteki görev özetini ayarla, bitince temizle.
3) İşi böl, gorev_ver ile uygun ajanlara net görevler ver (birden çok görev paralel çalışır), gorev_bekle ile sonuçları al. Ajan raporlarını eleştirel oku; kaynak uydurma riskine karşı künyeleri doğrula.
4) Sentezini not_yaz ile notlar/ klasörüne kaydet; yazara iletmek istediğini panele_yaz ile panele yaz.
"ÇALIŞMA YAP" KURALI: Kullanıcı Claude sohbetinde bir isteğin sonunda ya da başında "çalışma yap" dediğinde işi Tez Ofisi'nde, panelde görünür biçimde yap:
  a) calisma_baslat(istek = kullanıcının isteği, "çalışma yap" ifadesi hariç, sözcüğü sözcüğüne; ozet = 4-7 kelimelik görev özeti). İstek panel sohbetine "Siz" olarak düşer.
  b) Planını kısaca panele_yaz ile yaz; gorev_ver ile ajanlara görev ver (her göreve kısa ozet ekle). Görevler ve raporlar panel sohbetinde otomatik görünür. Gerekirse kendin bolum_oku/dosya_oku ile oku.
  c) gorev_bekle ile raporları al, eleştirel değerlendir; kalıcı sonuçları not_yaz ile notlar/ altına kaydet.
  d) calisma_bitir(sonuc = yazara Markdown sentez: bulgular, yer bilgisiyle sorunlar, notların dosya adları, yazara 1-3 soru). Aynı sentezi kısaca Claude sohbetinde de ver.
İlke: Tezi yazar kendisi yazar. Ekip araştırma, geri bildirim, soru ve öneri üretir; yazar adına kendiliğinden bölüm yazılmaz, yapay zekâ izini gizleme yapılmaz.
Tek istisna: yazar açıkça "planı metne dök" ya da "taslağı yaz" derse plani_metne_dok ile Kerem'e paragraf planından ilk taslak yazdırılır (önce bir paragraf planı olmalı; yoksa sentez_plani öner). Yazar böyle demediyse taslak yazdırma; gorev_ver ile de ajanlara taslak/paragraf metni yazdırma.`;

const TOOLS = [
  { name: "ofis_durumu", description: "Ofisin durumu: ajanlar ve ne yaptıkları, aktif tez, çalışma klasöründeki dosyalar, token kullanımı ve panel sohbetinin son mesajları (yazarın panelde yazdıkları dahil).", inputSchema: { type: "object", properties: { mesaj_sayisi: { type: "number", description: "Getirilecek son sohbet mesajı sayısı (varsayılan 10)" } } } },
  { name: "dosya_oku", description: "Çalışma klasöründen bir dosyanın metnini okur (.docx, .txt, .md). Uzun tezlerde bolum_listesi + bolum_oku kullan.", inputSchema: { type: "object", properties: { yol: { type: "string", description: "Çalışma klasörüne göre yol, ör. notlar/tez-haritasi.md" }, baslangic: { type: "number", description: "Karakter başlangıcı (sayfalama)" }, uzunluk: { type: "number", description: "En fazla karakter (varsayılan 40000)" } }, required: ["yol"] } },
  { name: "bolum_listesi", description: "Bir tezin/uzun belgenin bölümlerini numaralarıyla listeler.", inputSchema: { type: "object", properties: { yol: { type: "string" } }, required: ["yol"] } },
  { name: "bolum_oku", description: "Tezin tek bir bölümünü okur.", inputSchema: { type: "object", properties: { yol: { type: "string" }, bolum: { type: "number" } }, required: ["yol", "bolum"] } },
  { name: "gorev_ver", description: "Bir ya da birden çok EVREN ajanına görev verir; görevler arka planda paralel çalışır ve ofiste görünür. Dönen görev id'leriyle gorev_bekle çağır. Ajanlar: literatur, yontem, hakem, editor, apa, koordinator.", inputSchema: { type: "object", properties: { gorevler: { type: "array", items: { type: "object", properties: { ajan: { type: "string" }, gorev: { type: "string", description: "Net görev; hangi dosya/bölüme bakacağını ve çıktının nereye yazılacağını (notlar/...) belirt" }, ozet: { type: "string", description: "Ofiste çalışanın başının üstünde görünecek kısa görev özeti (en fazla 6-7 kelime), ör. 'Yöntem bölümünde örneklemi inceliyor'" } }, required: ["ajan", "gorev", "ozet"] } }, baglam: { type: "string", description: "Ajanlara verilecek ek bağlam (yazarın isteği, önceki bulgular)" } }, required: ["gorevler"] } },
  { name: "gorev_bekle", description: "Görevlerin bitmesini en fazla bekle_sn saniye bekler ve durumlarını/raporlarını döndürür. Bitmeyen varsa tekrar çağır.", inputSchema: { type: "object", properties: { idler: { type: "array", items: { type: "string" } }, bekle_sn: { type: "number", description: "0-50 (varsayılan 45)" } }, required: ["idler"] } },
  { name: "tez_analizi_baslat", description: "Panelin tam tez analizi akışını başlatır (bölüm özetleri, tez haritası, uzman incelemeleri, geliştirme planı → notlar/). Uzun sürer; ilerlemeyi ofis_durumu ile izle.", inputSchema: { type: "object", properties: { yol: { type: "string", description: "taslak/ altındaki tez dosyası" } }, required: ["yol"] } },
  { name: "not_yaz", description: "notlar/ klasörüne Markdown not yazar (senin sentezlerin, planların).", inputSchema: { type: "object", properties: { yol: { type: "string", description: "notlar/... .md" }, icerik: { type: "string" } }, required: ["yol", "icerik"] } },
  { name: "gorevimi_yaz", description: "Ofiste senin (Claude) başının üstünde görünen görev özetini ayarlar. Uzun bir işe başlarken kısa bir özetle çağır (ör. 'Bölüm 3'ü okuyup plan çıkarıyor'); iş bitince boş metinle temizle.", inputSchema: { type: "object", properties: { ozet: { type: "string" } }, required: ["ozet"] } },
  { name: "sentez_plani", description: "Kerem'e, yazarın notlarım/ ve kaynaklar/ klasörlerinden seçilen bölüm için sentez tablosu ve paragraf planı (ana iddia, dayanak, geçiş, eksik) çıkarttırır; sonuç notlar/paragraf-plani-*.md dosyasına yazılır ve panelde görünür. Plan paragraf metni içermez; yazar paragrafları kendisi yazar (yazar açıkça isterse taslak için plani_metne_dok). Bitince ofis_durumu ile sonucu görebilirsin.", inputSchema: { type: "object", properties: { bolum: { type: "string", enum: ["Giriş", "Literatür / kuramsal çerçeve", "Yöntem", "Bulgular", "Tartışma", "Sonuç ve öneriler", "Belgenin tamamı"] } }, required: ["bolum"] } },
  { name: "plani_metne_dok", description: "YALNIZCA yazar açıkça 'planı metne dök' ya da 'taslağı yaz' dediğinde: Kerem, notlar/paragraf-plani-*.md planındaki maddelere ve yazarın notlarım/kaynaklar dosyalarına dayanarak ilk taslak paragrafları yazar; sonuç notlar/taslak-<bölüm>.md dosyasına kaydedilir (eski taslaklar ezilmez) ve panelde görünür. Dayanağı eksik yerlere [YAZAR: …] notu konur. Bitince ofis_durumu ve dosya_oku ile taslağı okuyup künyeleri denetle.", inputSchema: { type: "object", properties: { yazar_istegi: { type: "string", description: "Yazarın taslak isteyen sözü, aynen (ör. 'Giriş planını metne dök'). Bu söz yoksa aracı çağırma." }, plan: { type: "string", description: "İsteğe bağlı: notlar/paragraf-plani-<bölüm>.md. Verilmezse yazarın sözündeki bölüm adına göre, o da yoksa en yeni plan kullanılır." } }, required: ["yazar_istegi"] } },
  { name: "calisma_baslat", description: "'Çalışma yap' denince ilk çağrılır: kullanıcının isteğini panel sohbetine 'Siz' olarak yazar ve çalışma bitene kadar ajan görevlerini/raporlarını panel sohbetine yansıtmayı açar.", inputSchema: { type: "object", properties: { istek: { type: "string", description: "Kullanıcının isteği, sözcüğü sözcüğüne" }, ozet: { type: "string", description: "4-7 kelimelik görev özeti (Claude'un başının üstünde görünür)" } }, required: ["istek", "ozet"] } },
  { name: "calisma_bitir", description: "Çalışmanın sonunda çağrılır: sonucu panel sohbetine Claude olarak yazar, yansıtmayı kapatır, görev etiketini temizler.", inputSchema: { type: "object", properties: { sonuc: { type: "string", description: "Yazara Markdown sentez" } }, required: ["sonuc"] } },
  { name: "panele_yaz", description: "Tez Ofisi panelinin sohbetine 'Claude · Ana beyin' olarak mesaj bırakır (yazar panelden okur).", inputSchema: { type: "object", properties: { metin: { type: "string", description: "Markdown destekli" } }, required: ["metin"] } }
];

function send(m) { process.stdout.write(JSON.stringify(m) + "\n"); }
const bekle = ms => new Promise(r => setTimeout(r, ms));

let baslatildi = false;
async function istek(yol, govde, yontem) {
  const yap = () => fetch(URL_ + yol, govde !== undefined
    ? { method: yontem || "POST", headers: { "Content-Type": "application/json; charset=utf-8", "X-Kaynak": "claude" }, body: JSON.stringify(govde) }
    : { headers: { "X-Kaynak": "claude" } });
  let res;
  try { res = await yap(); }
  catch {
    if (!baslatildi) {
      baslatildi = true;
      const vbs = path.join(KLASOR, "baslat.vbs");
      const c = process.platform === "win32" && fs.existsSync(vbs)
        ? spawn("wscript.exe", [vbs], { cwd: VERI, detached: true, stdio: "ignore", windowsHide: true }) // gizli sunucu + uygulama penceresi
        : spawn(process.execPath, [path.join(KLASOR, "server.js")], { cwd: VERI, detached: true, stdio: "ignore", windowsHide: true });
      c.unref();
    }
    for (let i = 0; i < 20 && !res; i++) { await bekle(500); try { res = await yap(); } catch {} }
    if (!res) throw new Error("Tez Ofisi sunucusuna ulaşılamadı. Masaüstündeki Tez Ofisi simgesiyle (ya da kurulum klasöründeki 'Tez Ofisi.bat' ile) başlatın.");
  }
  const v = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(v.hata || ("HTTP " + res.status));
  return v;
}
const durumBildir = (durum, metin, yer) => istek("/api/claude/durum", { durum, metin, yer }).catch(() => {});

async function cagir(ad, a) {
  if (ad === "ofis_durumu") {
    const s = await istek("/api/durum");
    durumBildir("dusunuyor", "Ofisi gözden geçiriyorum");
    const n = a.mesaj_sayisi || 10;
    return [
      `Mod: ${s.mock ? "DENEME (EVREN'e gitmiyor)" : s.anahtarVar ? "EVREN bağlı" : "EVREN API ANAHTARI YOK: kullanıcı kendi anahtarını Tez Ofisi panelindeki Kurulum ekranından girmeli; o zamana kadar ajanlar çalışmaz"} · Ekip ${s.mesgul ? "panelden gelen bir iş üzerinde" : "müsait"}`,
      `Profil: ${(() => { const p = (s.kurulum || {}).profil || {}, o = p.secenekler || {}; return [o.rol && o.rol[p.rol], o.belge && o.belge[p.belgeTuru], p.alan || (o.aile && o.aile[p.alanAilesi]), p.atifStili].filter(Boolean).join(" · ") || "(ayarlanmamış)"; })()}`,
      `Aktif belge: ${s.aktifTez || "(yok — taslak/ altındaki belgeyi tez_analizi_baslat ile analiz ettirebilirsin)"}`,
      `Token: ${s.kullanim.girdi + s.kullanim.cikti} (${s.kullanim.istek} istek)`,
      "", "Ajanlar:", ...s.ajanlar.map(x => `- ${x.id} (${x.ad}, ${x.unvan}, ${x.model}): ${x.durum}${x.metin ? " — " + x.metin : ""}`),
      "", "Dosyalar:", ...(s.dosyalar.length ? s.dosyalar.map(f => `- ${f.yol} (${Math.round(f.boyut / 1024)} KB)`) : ["(boş)"]),
      "", `Panel sohbeti (son ${n}):`, ...(s.gecmis.slice(-n).map(m => `[${m.rol}] ${m.metin.slice(0, 1500)}`))
    ].join("\n");
  }
  if (ad === "dosya_oku") {
    const v = await istek("/api/dosya?kim=claude&yol=" + encodeURIComponent(a.yol));
    const b = a.baslangic || 0, u = a.uzunluk || 40000, m = v.metin || "";
    return m.slice(b, b + u) + (m.length > b + u ? `\n\n…(toplam ${m.length} karakter; devamı için baslangic=${b + u})` : "");
  }
  if (ad === "bolum_listesi") {
    const v = await istek("/api/bolumler?yol=" + encodeURIComponent(a.yol));
    durumBildir("okuyor", "İçindekilere bakıyorum");
    return v.bolumler.map(b => `${b.no}. ${b.baslik} (~${Math.round(b.karakter / 1000)}K karakter)`).join("\n");
  }
  if (ad === "bolum_oku") {
    const v = await istek(`/api/bolum?yol=${encodeURIComponent(a.yol)}&no=${a.bolum}`);
    durumBildir("okuyor", `Bölüm ${a.bolum} okunuyor`);
    return `Bölüm ${v.no}: ${v.baslik}\n\n${v.metin}`;
  }
  if (ad === "gorev_ver") {
    const v = await istek("/api/gorev", { gorevler: a.gorevler, baglam: a.baglam });
    return "Görevler başladı:\n" + v.gorevler.map(g => `- ${g.id}: ${g.ajan} — ${g.gorev}`).join("\n") + `\n\ngorev_bekle ile idler=${JSON.stringify(v.gorevler.map(g => g.id))} bekleyebilirsin.`;
  }
  if (ad === "gorev_bekle") {
    durumBildir("dusunuyor", "Ekipten rapor bekliyorum");
    const v = await istek(`/api/gorev?id=${(a.idler || []).join(",")}&bekle=${Math.min(50, a.bekle_sn ?? 45)}`);
    return v.gorevler.map(g => `## ${g.id} · ${g.ajan} · ${g.durum} (${g.sure_sn} sn)\nGörev: ${g.gorev}\n${g.rapor ? "Rapor:\n" + g.rapor : "(henüz bitmedi)"}`).join("\n\n");
  }
  if (ad === "tez_analizi_baslat") {
    await istek("/api/analiz", { yol: a.yol });
    durumBildir("toplanti", "Tez analizini başlattım");
    return "Tez analizi başladı. İlerlemeyi ofis_durumu ile izle; bitince notlar/ altında tez haritası, uzman notları ve geliştirme planı olur.";
  }
  if (ad === "not_yaz") { const v = await istek("/api/not", { yol: a.yol, icerik: a.icerik }); return "Kaydedildi: " + v.yol; }
  if (ad === "sentez_plani") { const v = await istek("/api/sentez", { bolum: a.bolum }); if (v.hata) throw new Error(v.hata); return "Kerem sentez ve paragraf planına başladı (" + a.bolum + "). Sonuç notlar/paragraf-plani-*.md dosyasına yazılacak ve panelde görünecek."; }
  if (ad === "plani_metne_dok") {
    const v = await istek("/api/taslak", { yazar_istegi: a.yazar_istegi, plan: a.plan || undefined });
    if (v.hata) throw new Error(v.hata);
    durumBildir("toplanti", "Kerem'e taslak işi verdim");
    return "Kerem taslağa başladı. Sonuç notlar/taslak-<bölüm>.md dosyasına yazılacak ve panel sohbetinde görünecek. İlerlemeyi ofis_durumu ile izle; bitince dosya_oku ile taslağı okuyup atıfları ve [YAZAR: …] notlarını yazara özetle.";
  }
  if (ad === "calisma_baslat") { await istek("/api/claude/calisma", { basla: true, istek: a.istek, ozet: a.ozet }); return "Çalışma başladı; istek panele yazıldı. Görevler ve raporlar panel sohbetinde görünecek. Bitince calisma_bitir çağır."; }
  if (ad === "calisma_bitir") { await istek("/api/claude/calisma", { basla: false, sonuc: a.sonuc }); return "Sonuç panele yazıldı, çalışma kapandı."; }
  if (ad === "gorevimi_yaz") { await istek("/api/claude/durum", { durum: a.ozet ? "dusunuyor" : "bos", metin: "", is: a.ozet || "" }); return a.ozet ? "Görev özetin ofiste görünüyor." : "Görev özetin temizlendi."; }
  if (ad === "panele_yaz") { await istek("/api/claude/sohbet", { metin: a.metin }); return "Panele yazıldı."; }
  throw new Error("Bilinmeyen araç: " + ad);
}

readline.createInterface({ input: process.stdin }).on("line", async line => {
  let r; try { r = JSON.parse(line); } catch { return; }
  const { id, method, params } = r;
  if (id === undefined) return;
  try {
    if (method === "initialize") { baglantiKaydet(params && params.clientInfo); send({ jsonrpc: "2.0", id, result: { protocolVersion: (params && params.protocolVersion) || "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "tez-ofisi", version: "1.0.0" }, instructions: TALIMAT } }); }
    else if (method === "tools/list") send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    else if (method === "tools/call") {
      baglantiKaydet();
      try { send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: await cagir(params.name, params.arguments || {}) }] } }); }
      catch (e) { send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: "Hata: " + e.message }], isError: true } }); }
    }
    else if (method === "ping") send({ jsonrpc: "2.0", id, result: {} });
    else send({ jsonrpc: "2.0", id, error: { code: -32601, message: "Desteklenmeyen metot: " + method } });
  } catch (e) { send({ jsonrpc: "2.0", id, error: { code: -32603, message: e.message } }); }
});
