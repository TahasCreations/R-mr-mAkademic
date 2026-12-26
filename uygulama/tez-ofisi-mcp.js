#!/usr/bin/env node
// Tez Ofisi MCP köprüsü — Claude Desktop, Google Antigravity veya Gemini CLI'yı ofisin "ana beyni" yapar (bağımlılıksız, Node 18+)
// İstemci bu dosyayı başlatır; çalışan Tez Ofisi sunucusuna (localhost) bağlanır, sunucu kapalıysa kendisi başlatır.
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

let sonIstemci = null;
function istemciTuru(info) {
  const ad = String((info && info.name) || "").toLowerCase();
  if (/antigravity|agy/.test(ad)) return "antigravity";
  if (/gemini/.test(ad)) return "gemini";
  if (/claude/.test(ad)) return "claude";
  return ad ? "harici" : "claude";
}

// İstemci bu köprüyü gerçekten başlattığında kayıt bırakılır; panel "Bağlandı" bilgisini yalnızca buna dayanarak gösterir.
function baglantiKaydet(istemci) {
  if (istemci) sonIstemci = istemci;
  const info = istemci || sonIstemci;
  const tur = istemciTuru(info);
  try {
    let calisma = "calisma";
    try { calisma = JSON.parse(fs.readFileSync(path.join(VERI, "config.json"), "utf8").replace(/^\uFEFF/, "")).calismaKlasoru || calisma; } catch {}
    const k = path.resolve(VERI, calisma); fs.mkdirSync(k, { recursive: true });
    const kayit = { zaman: Date.now(), istemci: info || null, tur };
    const p = path.join(k, ".ana-beyin-baglanti.json");
    let harita = {};
    try { harita = JSON.parse(fs.readFileSync(p, "utf8")); } catch {}
    harita.son = kayit;
    harita[tur] = kayit;
    fs.writeFileSync(p, JSON.stringify(harita, null, 2));
    if (tur === "claude") {
      fs.writeFileSync(path.join(k, ".claude-baglanti.json"), JSON.stringify({ zaman: kayit.zaman, istemci: info || null }));
    }
  } catch {}
}

const TALIMAT = `Tez Ofisi: tez, makale, proje önerisi, akademik yükselme dosyası ve teknik raporlar için çok ajanlı araştırma ve geri bildirim ekibi. Kullanıcının rolü (lisans, lisansüstü, doktora, doçent, profesör, danışman, araştırmacı), belge türü, alanı ve atıf stili ofis_durumu çıktısında kurulum.profil olarak yazar; yanıtlarını buna göre uyarla. Sen (Claude / Google Antigravity / Gemini CLI) ekibin ana beynisin.
Ekip EVREN modelleriyle çalışır: literatur (Kerem), yontem (Selin), hakem (Murat), editor (Elif), apa (Can), koordinator (Defne, panelde yazarla konuşur).
Çalışma şekli:
1) ofis_durumu ile başla: aktif tez, en yeniden eskiye sıralı aktif dosyalar, panel sohbetinin son mesajları. Eski yedeklere/silinenlere dayanma; gereksiz/eski dosyaları dosya_sil ile kaldırabilirsin.
2) Tezi anlamak için tez haritası notunu ve bolum_listesi/bolum_oku araçlarını kullan; uzun dosyaları (.docx ve .pdf dahil) kendin bölüm bölüm oku. Taranmış (resim) bir PDF için pdf_tara aracını kullan.
Uzun bir işe başlarken gorevimi_yaz ile ofisteki görev özetini ayarla, bitince temizle.
3) Canlı literatür taraması için literatur_tara (OpenAlex, Crossref, PubMed, arXiv), künye/DOI doğrulama için kunye_dogrula ve Zotero bağlantısı için zotero_durum / zotero_aktar / zotero_gonder araçlarını kullan; kaynak uydurma.
4) İşi böl, gorev_ver ile uygun ajanlara net görevler ver (birden çok görev paralel çalışır), gorev_bekle ile sonuçları al. Ajan raporlarını eleştirel oku; künyeleri doğrula.
5) Sentezini not_yaz ile notlar/ klasörüne kaydet; yazara iletmek istediğini panele_yaz ile panele yaz.
"ÇALIŞMA YAP" KURALI: Kullanıcı sohbette bir isteğin sonunda ya da başında "çalışma yap" dediğinde işi Tez Ofisi'nde, panelde görünür biçimde yap:
  a) calisma_baslat(istek = kullanıcının isteği, "çalışma yap" ifadesi hariç, sözcüğü sözcüğüne; ozet = 4-7 kelimelik görev özeti). İstek panel sohbetine "Siz" olarak düşer.
  b) Planını kısaca panele_yaz ile yaz; gorev_ver ile ajanlara görev ver (her göreve kısa ozet ekle). Görevler ve raporlar panel sohbetinde otomatik görünür. Gerekirse kendin bolum_oku/dosya_oku/literatur_tara ile çalış.
  c) gorev_bekle ile raporları al, eleştirel değerlendir; kalıcı sonuçları not_yaz ile notlar/ altına kaydet.
  d) calisma_bitir(sonuc = yazara Markdown sentez: bulgular, yer bilgisiyle sorunlar, notların dosya adları, yazara 1-3 soru). Aynı sentezi kısaca kendi sohbetinde de ver.
İlke: Tezi yazar kendisi yazar. Ekip araştırma, geri bildirim, soru ve öneri üretir; yazar adına kendiliğinden bölüm yazılmaz, yapay zekâ izini gizleme yapılmaz.
Tek istisna: yazar açıkça "planı metne dök" ya da "taslağı yaz" derse plani_metne_dok ile Kerem'e paragraf planından ilk taslak yazdırılır (önce bir paragraf planı olmalı; yoksa sentez_plani öner). Yazar böyle demediyse taslak yazdırma; gorev_ver ile de ajanlara taslak/paragraf metni yazdırma.`;

const TOOLS = [
  { name: "ofis_durumu", description: "Ofisin durumu: ajanlar ve ne yaptıkları, aktif tez, çalışma klasöründeki dosyalar (.docx, .pdf, .txt, .md), token kullanımı ve panel sohbetinin son mesajları.", inputSchema: { type: "object", properties: { mesaj_sayisi: { type: "number", description: "Getirilecek son sohbet mesajı sayısı (varsayılan 10)" } } } },
  { name: "dosya_oku", description: "Çalışma klasöründen bir dosyanın metnini okur (.docx, .pdf, .txt, .md). Uzun tezlerde bolum_listesi + bolum_oku kullan.", inputSchema: { type: "object", properties: { yol: { type: "string", description: "Çalışma klasörüne göre yol, ör. notlar/tez-haritasi.md veya kaynaklar/makale.pdf" }, baslangic: { type: "number", description: "Karakter başlangıcı (sayfalama)" }, uzunluk: { type: "number", description: "En fazla karakter (varsayılan 40000)" } }, required: ["yol"] } },
  { name: "pdf_tara", description: "Bir PDF dosyasını çözer; metin tabanlı değilse (taranmış/resim PDF) Windows OCR, Tesseract veya EVREN görsel modeliyle tarayıp önbelleğe alır ve özeti döndürür.", inputSchema: { type: "object", properties: { yol: { type: "string", description: "Çalışma klasörüne göre PDF yolu, ör. kaynaklar/tez.pdf" }, motor: { type: "string", enum: ["otomatik", "ocr", "evren"], description: "otomatik (önce metin, gerekirse yerel OCR), ocr (zorla yerel OCR), evren (EVREN görsel yapay zekâ)" }, zorla: { type: "boolean", description: "Önbellekte olsa bile yeniden tara" } }, required: ["yol"] } },
  { name: "bolum_listesi", description: "Bir tezin/uzun belgenin (.docx, .pdf, .txt, .md) bölümlerini numaralarıyla listeler.", inputSchema: { type: "object", properties: { yol: { type: "string" } }, required: ["yol"] } },
  { name: "bolum_oku", description: "Tezin/uzun belgenin tek bir bölümünü okur.", inputSchema: { type: "object", properties: { yol: { type: "string" }, bolum: { type: "number" } }, required: ["yol", "bolum"] } },
  { name: "literatur_tara", description: "OpenAlex, Crossref, PubMed ve arXiv üzerinden canlı akademik literatür taraması yapar; gerçek DOI, özet ve atıf künyesi döndürür; istenirse kaynaklar/ klasörüne kaydeder.", inputSchema: { type: "object", properties: { sorgu: { type: "string", description: "Aranacak konu/anahtar kelimeler (İngilizce veya Türkçe)" }, kaynaklar: { type: "array", items: { type: "string", enum: ["openalex", "crossref", "pubmed", "arxiv"] }, description: "Varsayılan: ['openalex', 'crossref']" }, yil_bas: { type: "number", description: "Başlangıç yılı (isteğe bağlı)" }, yil_bit: { type: "number", description: "Bitiş yılı (isteğe bağlı)" }, limit: { type: "number", description: "Kaynak başına sonuç sayısı (varsayılan 6)" }, sadece_acik_erisim: { type: "boolean" }, kaydet: { type: "boolean", description: "true ise sonuçları kaynaklar/tarama-*.md olarak kaydeder" } }, required: ["sorgu"] } },
  { name: "kunye_dogrula", description: "Bir DOI veya kaynakça/atıf metnini Crossref ve OpenAlex üzerinden gerçek zamanlı doğrular (kaynak uydurmayı önlemek için).", inputSchema: { type: "object", properties: { kunye: { type: "string", description: "DOI (ör. 10.1038/...) veya tam kaynakça metni" } }, required: ["kunye"] } },
  { name: "zotero_durum", description: "Kullanıcının bilgisayarındaki açık Zotero masaüstü uygulamasını (127.0.0.1:23119) ve Zotero 7 yerel kütüphane koleksiyonlarını denetler.", inputSchema: { type: "object", properties: {} } },
  { name: "zotero_aktar", description: "Açık Zotero 7 koleksiyonundan (veya aramadan) kaynakları seçili atıf stiline göre kaynaklar/ klasörüne aktarır.", inputSchema: { type: "object", properties: { koleksiyon: { type: "string", description: "Zotero koleksiyon anahtarı (isteğe bağlı, boşsa tüm kütüphane)" }, koleksiyon_ad: { type: "string" }, sorgu: { type: "string", description: "Zotero içinde arama kelimesi (isteğe bağlı)" }, limit: { type: "number", description: "En fazla kaynak sayısı (varsayılan 50)" } } } },
  { name: "zotero_gonder", description: "Bulunan veya verilen yayın listesini doğrudan açık Zotero masaüstü uygulamasındaki aktif koleksiyona kaydeder.", inputSchema: { type: "object", properties: { sonuclar: { type: "array", items: { type: "object", properties: { baslik: { type: "string" }, yazarlar: { type: "array", items: { type: "string" } }, yil: { type: "number" }, dergi: { type: "string" }, cilt: { type: "string" }, sayi: { type: "string" }, sayfa: { type: "string" }, doi: { type: "string" }, url: { type: "string" }, ozet: { type: "string" } }, required: ["baslik"] } } }, required: ["sonuclar"] } },
  { name: "gorev_ver", description: "Bir ya da birden çok EVREN ajanına görev verir; görevler arka planda paralel çalışır ve ofiste görünür. Dönen görev id'leriyle gorev_bekle çağır. Ajanlar: literatur, yontem, hakem, editor, apa, koordinator.", inputSchema: { type: "object", properties: { gorevler: { type: "array", items: { type: "object", properties: { ajan: { type: "string" }, gorev: { type: "string", description: "Net görev; hangi dosya/bölüme bakacağını ve çıktının nereye yazılacağını (notlar/...) belirt" }, ozet: { type: "string", description: "Ofiste çalışanın başının üstünde görünecek kısa görev özeti (en fazla 6-7 kelime)" } }, required: ["ajan", "gorev", "ozet"] } }, baglam: { type: "string", description: "Ajanlara verilecek ek bağlam" } }, required: ["gorevler"] } },
  { name: "gorev_bekle", description: "Görevlerin bitmesini en fazla bekle_sn saniye bekler ve durumlarını/raporlarını döndürür.", inputSchema: { type: "object", properties: { idler: { type: "array", items: { type: "string" } }, bekle_sn: { type: "number", description: "0-50 (varsayılan 45)" } }, required: ["idler"] } },
  { name: "tez_analizi_baslat", description: "Panelin tam tez analizi akışını başlatır (.docx, .pdf, .txt, .md). Uzun sürer; ilerlemeyi ofis_durumu ile izle.", inputSchema: { type: "object", properties: { yol: { type: "string", description: "taslak/ altındaki tez dosyası" } }, required: ["yol"] } },
  { name: "dosya_sil", description: "Çalışma klasöründen istenmeyen veya eski bir dosyayı (kaynaklar/, taslak/, notlarim/, notlar/, word/) siler; artık tarama ve analizlere dahil edilmez.", inputSchema: { type: "object", properties: { yol: { type: "string", description: "Çalışma klasörüne göre dosya yolu" } }, required: ["yol"] } },
  { name: "not_yaz", description: "notlar/ klasörüne Markdown not yazar (senin sentezlerin, planların).", inputSchema: { type: "object", properties: { yol: { type: "string", description: "notlar/... .md" }, icerik: { type: "string" } }, required: ["yol", "icerik"] } },
  { name: "word_olustur", description: "Markdown içeriğinden veya çalışma klasöründeki bir .md/.txt nottan biçimlendirilmiş Word (.docx) dosyası oluşturup word/ klasörüne kaydeder.", inputSchema: { type: "object", properties: { ad: { type: "string", description: "Oluşturulacak .docx dosya adı (ör. giris-inceleme-raporu)" }, icerik: { type: "string", description: "Markdown metin (yol verilmezse zorunlu)" }, yol: { type: "string", description: "İsteğe bağlı: dönüştürülecek mevcut dosya yolu (ör. notlar/taslak-giris.md)" } }, required: ["ad"] } },
  { name: "gorevimi_yaz", description: "Ofiste senin (Ana Beyin) başının üstünde görünen görev özetini ayarlar; iş bitince boş metinle temizle.", inputSchema: { type: "object", properties: { ozet: { type: "string" } }, required: ["ozet"] } },
  { name: "sentez_plani", description: "Kerem'e, yazarın notlarım/ ve kaynaklar/ klasörlerinden seçilen bölüm için sentez tablosu ve paragraf planı çıkarttırır; sonuç notlar/paragraf-plani-*.md dosyasına yazılır.", inputSchema: { type: "object", properties: { bolum: { type: "string", enum: ["Giriş", "Literatür / kuramsal çerçeve", "Yöntem", "Bulgular", "Tartışma", "Sonuç ve öneriler", "Belgenin tamamı"] } }, required: ["bolum"] } },
  { name: "plani_metne_dok", description: "YALNIZCA yazar açıkça 'planı metne dök' ya da 'taslağı yaz' dediğinde: Kerem, notlar/paragraf-plani-*.md planından ilk taslak paragrafları yazar; sonuç notlar/taslak-<bölüm>.md dosyasına kaydedilir.", inputSchema: { type: "object", properties: { yazar_istegi: { type: "string" }, plan: { type: "string" } }, required: ["yazar_istegi"] } },
  { name: "calisma_baslat", description: "'Çalışma yap' denince ilk çağrılır: kullanıcının isteğini panel sohbetine 'Siz' olarak yazar ve çalışma bitene kadar ajan görevlerini/raporlarını panel sohbetine yansıtmayı açar.", inputSchema: { type: "object", properties: { istek: { type: "string" }, ozet: { type: "string" } }, required: ["istek", "ozet"] } },
  { name: "calisma_bitir", description: "Çalışmanın sonunda çağrılır: sonucu panel sohbetine Ana Beyin olarak yazar, yansıtmayı kapatır, görev etiketini temizler.", inputSchema: { type: "object", properties: { sonuc: { type: "string" } }, required: ["sonuc"] } },
  { name: "panele_yaz", description: "Tez Ofisi panelinin sohbetine Ana Beyin olarak mesaj bırakır (yazar panelden okur).", inputSchema: { type: "object", properties: { metin: { type: "string", description: "Markdown destekli" } }, required: ["metin"] } }
];

function send(m) { process.stdout.write(JSON.stringify(m) + "\n"); }
const bekle = ms => new Promise(r => setTimeout(r, ms));

let baslatildi = false;
async function istek(yol, govde, yontem) {
  const tur = istemciTuru(sonIstemci);
  const ad = (sonIstemci && sonIstemci.name) ? sonIstemci.name : "";
  const hdrs = { "X-Kaynak": "claude", "X-Istemci": tur, "X-Istemci-Ad": ad };
  const yap = () => fetch(URL_ + yol, govde !== undefined
    ? { method: yontem || "POST", headers: Object.assign({ "Content-Type": "application/json; charset=utf-8" }, hdrs), body: JSON.stringify(govde) }
    : { headers: hdrs });
  let res;
  try { res = await yap(); }
  catch {
    if (!baslatildi) {
      baslatildi = true;
      const vbs = path.join(KLASOR, "baslat.vbs");
      const c = process.platform === "win32" && fs.existsSync(vbs)
        ? spawn("wscript.exe", [vbs], { cwd: VERI, detached: true, stdio: "ignore", windowsHide: true })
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
      `Mod: ${s.mock ? "DENEME (EVREN'e gitmiyor)" : s.anahtarVar ? "EVREN anahtarı tanımlı" : "EVREN API ANAHTARI YOK: kullanıcı kendi anahtarını Tez Ofisi panelindeki Kurulum ekranından girmeli; o zamana kadar ajanlar çalışmaz"} · Ekip ${s.mesgul ? "panelden gelen bir iş üzerinde" : "müsait"}`,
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
  if (ad === "pdf_tara") {
    durumBildir("okuyor", "PDF taranıyor: " + path.basename(a.yol || ""), "kutuphane");
    const v = await istek("/api/pdf/tara", { yol: a.yol, motor: a.motor || "otomatik", zorla: !!a.zorla });
    return `PDF tarandı (${v.yontem}, ${v.sayfaSayisi} sayfa, ${v.karakter} karakter):\n\n${(v.onizleme || "").slice(0, 12000)}`;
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
  if (ad === "literatur_tara") {
    durumBildir("okuyor", "Akademik veri tabanları taranıyor", "kutuphane");
    const v = await istek("/api/tarama", {
      sorgu: a.sorgu, kaynaklar: a.kaynaklar, yilBas: a.yil_bas, yilBit: a.yil_bit,
      limit: a.limit || 6, sadeceAcikErisim: !!a.sadece_acik_erisim
    });
    let kayitNot = "";
    if (a.kaydet && v.sonuclar && v.sonuclar.length) {
      const k = await istek("/api/tarama/kaydet", { konu: a.sorgu, sonuclar: v.sonuclar });
      kayitNot = `\n\nKaynaklara kaydedildi: ${k.yol}`;
    }
    const satirlar = (v.sonuclar || []).map((r, i) =>
      `${i + 1}. **${r.baslik}** (${r.yil || "t.y."}) [${(r.kaynaklar || []).join(", ")}]\n` +
      `   Künye: ${r.kunye}\n` +
      (r.doi ? `   DOI: https://doi.org/${r.doi}\n` : "") +
      (r.pdfUrl ? `   PDF: ${r.pdfUrl}\n` : "") +
      (r.ozet ? `   Özet: ${r.ozet.slice(0, 400)}` : "")
    );
    return `Tarama sonucu (${v.toplam} kaynak)${v.hatalar && v.hatalar.length ? " | Uyarılar: " + v.hatalar.join("; ") : ""}:\n\n` +
      (satirlar.join("\n\n") || "(sonuç bulunamadı)") + kayitNot;
  }
  if (ad === "kunye_dogrula") {
    durumBildir("okuyor", "Künye doğrulanıyor", "kutuphane");
    const v = await istek("/api/tarama/dogrula", { kunye: a.kunye });
    return `Durum: ${v.durum}${v.skor != null ? ` (%${v.skor})` : ""}\n${v.mesaj}\n\n` +
      (v.eslesenler || []).map((r, i) => `${i + 1}. ${r.kunye}${r.doi ? " | DOI: https://doi.org/" + r.doi : ""}`).join("\n");
  }
  if (ad === "zotero_durum") {
    const z = await istek("/api/zotero/durum");
    const kol = (z.koleksiyonlar || []).map(c => `- ${c.ad} (key=${c.key}, ${c.sayi} kaynak)`).join("\n");
    return `Zotero: ${z.acik ? "Açık (sürüm " + z.surum + ")" : "Kapalı"} · Connector: ${z.connector ? "evet" : "hayır"} · Yerel API: ${z.yerelApi ? "evet" : "hayır"}\n${z.mesaj}` + (kol ? `\n\nKoleksiyonlar:\n${kol}` : "");
  }
  if (ad === "zotero_aktar") {
    durumBildir("okuyor", "Zotero kaynakları aktarılıyor", "kutuphane");
    const v = await istek("/api/zotero/aktar", { koleksiyon: a.koleksiyon || "", koleksiyonAd: a.koleksiyon_ad || "", sorgu: a.sorgu || "", limit: a.limit || 50 });
    return `Zotero'dan ${v.sayi} kaynak ${v.yol} dosyasına aktarıldı.`;
  }
  if (ad === "zotero_gonder") {
    durumBildir("yaziyor", "Zotero'ya kaydediliyor", "kutuphane");
    const v = await istek("/api/zotero/gonder", { sonuclar: a.sonuclar });
    return v.mesaj || `${v.sayi} kaynak Zotero'ya gönderildi.`;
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
  if (ad === "dosya_sil") { const v = await istek("/api/dosya/sil", { yol: a.yol }); return "Silindi: " + (v.silinenler || [a.yol]).join(", "); }
  if (ad === "not_yaz") { const v = await istek("/api/not", { yol: a.yol, icerik: a.icerik }); return "Kaydedildi: " + v.yol; }
  if (ad === "word_olustur") {
    const v = await istek("/api/word", { ad: a.ad, icerik: a.icerik, yol: a.yol, kaydet: true });
    return `Word dosyası oluşturuldu: ${v.yol} (indirme: ${v.indirmeUrl})`;
  }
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
    if (method === "initialize") { baglantiKaydet(params && params.clientInfo); send({ jsonrpc: "2.0", id, result: { protocolVersion: (params && params.protocolVersion) || "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "tez-ofisi", version: "1.1.0" }, instructions: TALIMAT } }); }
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
