#!/usr/bin/env node
// Tez Ofisi — EVREN destekli çok ajanlı tez yardımcısı (bağımlılıksız, Node 18+)
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");
const { exec, spawn } = require("child_process");
const GUNCEL = require("./guncelleme");
const CLAUDE_KUR = require("./mcp-kur");
const PDF = require("./pdf");
const TARAMA = require("./tarama");
const DOCX = require("./docx");
const ZOTERO = require("./zotero");

const ROOT = __dirname;                       // uygulama/ (kod)
const VERI = path.resolve(__dirname, "..");   // kurulum klasörü: config.json ve calisma/ burada; güncelleme bunlara dokunmaz
const AJANLAR = require("./agents");

// ---------- Ayarlar ----------
// ---------- Profil: kim kullanıyor, hangi belge, hangi alan ----------
const PROFIL = {
  rol: {
    lisans: { ad: "Lisans öğrencisi", aciklama: "Kullanıcı bitirme projesi, rapor ya da ödevi üzerinde çalışan bir lisans öğrencisidir (\"yazar\"). Açıklamalarını öğretici yap, temel kavramları kısaca hatırlat, adım adım yönlendir." },
    lisansustu: { ad: "Yüksek lisans / lisansüstü öğrenci", aciklama: "Kullanıcı kendi yüksek lisans ya da lisansüstü tezini/çalışmasını yazan bir öğrencidir (aşağıda \"yazar\")." },
    doktora: { ad: "Doktora adayı / araştırmacısı", aciklama: "Kullanıcı doktora yeterlik, tez izleme ya da doktora tezi üzerinde çalışan bir araştırmacıdır (\"yazar\"). Özgün bilimsel katkı, kuramsal derinlik, metodolojik savunulabilirlik ve uluslararası yayın standartları açısından titiz değerlendir." },
    tipta_uzmanlik: { ad: "Tıpta / diş hekimliğinde uzmanlık öğrencisi (asistan)", aciklama: "Kullanıcı tıpta veya diş hekimliğinde uzmanlık tezi hazırlayan bir asistan hekimdir (\"yazar\"). Klinik araştırma tasarımı, etik kurul ve hasta onamı, hasta verilerinin anonimleştirilmesi, istatistiksel güç ve uzmanlık tez jürisi beklentilerine göre net geri bildirim ver." },
    hekim_cerrah: { ad: "Uzman hekim / Cerrah", aciklama: "Kullanıcı klinik araştırma, cerrahi vaka serisi, olgu sunumu veya akademik yayın hazırlayan bir uzman hekim ya da cerrahtır (\"yazar\"). Klinik anlamlılık, raporlama kılavuzları (CONSORT, STROBE, CARE, STARD), komplikasyon/sonuç ölçütleri ve hakem beklentileri doğrultusunda kısa ve doğrudan geri bildirim ver." },
    docent: { ad: "Doçent / Doçentlik adayı", aciklama: "Kullanıcı doçentlik dosyası veya yüksek etki hedefli akademik çalışmalar hazırlayan bir akademisyendir (\"yazar\"). ÜAK doçentlik ölçütleri, yayın-atıf tutarlılığı, indeks dengesi (Q1/Q2, TR Dizin), özgün katkı ve akademik liderlik gözüyle kısa ve doğrudan geri bildirim ver." },
    profesor: { ad: "Profesör / Kıdemli akademisyen", aciklama: "Kullanıcı profesörlük dosyası, büyük ölçekli proje başvurusu (TÜBİTAK 1001/1003, Horizon Europe) veya üst düzey jüri/hakem değerlendirmesi yürüten kıdemli bir akademisyendir (\"yazar\"). Stratejik bilimsel etki, araştırma programı bütünlüğü ve jüri titizliğiyle öz ve doğrudan geri bildirim ver." },
    danisman: { ad: "Danışman / öğretim üyesi", aciklama: "Kullanıcı bir danışman ya da öğretim üyesidir; incelenen metin çoğunlukla öğrencisine aittir (\"yazar\" = öğrenci). Geri bildirimini danışmanın öğrenciye iletebileceği biçimde ver: güçlü yanlar, öncelikli düzeltme listesi ve öğrenciye sorulacak yönlendirici sorular. Metni öğrenci yerine yazmayı önerme." },
    arastirmaci: { ad: "Araştırmacı / akademisyen", aciklama: "Kullanıcı kendi makalesi, bildirisi ya da proje önerisi üzerinde çalışan bir araştırmacı ya da akademisyendir (\"yazar\"). Hakem ve panel beklentilerine göre eleştirel, doğrudan ve kısa ol." }
  },
  belge: {
    tez: { ad: "lisansüstü tez (YL/doktora)", degerlendirici: "tez jürisi üyesi", soruBasligi: "Jüride sorulabilecek sorular",
      yapi: "Beklenen yapı: Giriş (problem, amaç, önem, sınırlılıklar), Kuramsal çerçeve ve ilgili araştırmalar, Yöntem, Bulgular, Tartışma, Sonuç ve öneriler; enstitü yazım kılavuzu." },
    uzmanlik_tezi: { ad: "tıpta uzmanlık tezi", degerlendirici: "tıpta uzmanlık tez jürisi üyesi", soruBasligi: "Uzmanlık tez savunmasında sorulabilecek sorular",
      yapi: "Beklenen yapı: Giriş ve amaç, Genel bilgiler, Gereç ve yöntem (etik kurul, dahil etme/dışlama ölçütleri, klinik/cerrahi protokol, istatistik), Bulgular, Tartışma, Sonuç ve Kaynaklar; hasta mahremiyeti ve anonimleştirme." },
    olgu_sunumu: { ad: "olgu sunumu / klinik araştırma makalesi", degerlendirici: "tıp dergisi hakemi", soruBasligi: "Klinik hakemin isteyebileceği düzeltmeler",
      yapi: "Beklenen yapı (CARE/STROBE/CONSORT uyumlu): Yapılandırılmış özet, Giriş, Olgu/Yöntem ve klinik zaman çizelgesi, Bulgular/Takip, Tartışma, bilgilendirilmiş onam ve hasta mahremiyeti (anonimleştirme)." },
    makale: { ad: "makale / bildiri", degerlendirici: "derginin hakemi", soruBasligi: "Hakemin isteyebileceği düzeltmeler",
      yapi: "Beklenen yapı: IMRaD (Giriş, Yöntem, Bulgular, Tartışma), öz ve anahtar kelimeler, katkının açıkça belirtilmesi, derginin kapsamı ve yazım kuralları, sözcük sınırı." },
    proje: { ad: "proje önerisi", degerlendirici: "proje değerlendirme paneli üyesi", soruBasligi: "Panelin sorabileceği sorular",
      yapi: "Beklenen yapı (TÜBİTAK 1001/2209 benzeri): özgün değer ve araştırma sorusu, amaç ve hedefler, yöntem, proje yönetimi (iş-zaman planı, iş paketleri, başarı ölçütleri), risk yönetimi (B planı), yaygın etki, bütçe gerekçesi." },
    docentlik: { ad: "doçentlik / profesörlük dosyası", degerlendirici: "akademik yükselme jürisi üyesi", soruBasligi: "Jüri incelemesinde öne çıkabilecek sorular",
      yapi: "Beklenen yapı: akademik özgeçmiş ve bilimsel katkı beyanı, başlıca araştırma eseri, yayın-atıf listesi (Q1/Q2, ULAKBİM TR Dizin, yazarlık rolleri), yürütülen projeler, lisansüstü danışmanlıklar ve tutarlı araştırma hattı." },
    hakemlik: { ad: "hakem / jüri değerlendirme raporu", degerlendirici: "üst kurul / baş editör", soruBasligi: "Değerlendirme raporunda netleştirilmesi gerekenler",
      yapi: "Beklenen yapı: çalışmanın özeti ve özgün değeri, kuram ve literatür değerlendirmesi, yöntem ve bulgu tutarlılığı, majör/minör düzeltme maddeleri ve gerekçeli karar önerisi." },
    rapor: { ad: "bitirme projesi / teknik rapor", degerlendirici: "değerlendirme komisyonu üyesi", soruBasligi: "Sunumda sorulabilecek sorular",
      yapi: "Beklenen yapı: problem tanımı ve gereksinimler, ilgili çalışmalar, tasarım ve gerekçeleri, uygulama, test ve doğrulama, sonuç ve gelecek çalışmalar; şekil-tablo numaralandırma, birimler." }
  },
  aile: {
    egitim_sosyal: { ad: "eğitim ve sosyal bilimler",
      veritabanlari: "ERIC, ULAKBİM TR Dizin, YÖK Ulusal Tez Merkezi, DergiPark, Google Scholar, Web of Science/Scopus",
      yontem: "nicel, nitel ve karma desenler (deneysel, tarama, durum çalışması, olgubilim vb.), örneklem/çalışma grubu, ölçek geçerlik-güvenirliği, etik kurul izni" },
    tip_cerrahi: { ad: "tıp ve cerrahi bilimler",
      veritabanlari: "PubMed/MEDLINE, Cochrane Library, Scopus, Web of Science, ULAKBİM TR Dizin, ClinicalTrials.gov",
      yontem: "cerrahi vaka serileri, retrospektif/prospektif kohort ve randomize çalışmalar (CONSORT, STROBE), CARE olgu sunumu kılavuzu, STARD tanısal doğruluk, Clavien-Dindo gibi cerrahi sonuç/komplikasyon ölçütleri, hasta verisi anonimleştirme, etik kurul ve bilgilendirilmiş onam" },
    cerrahi_tip: { ad: "cerrahi tıp bilimleri",
      veritabanlari: "PubMed/MEDLINE, Cochrane Library, Scopus, Web of Science, ULAKBİM TR Dizin, ClinicalTrials.gov",
      yontem: "cerrahi vaka serileri, retrospektif/prospektif kohort ve randomize çalışmalar (CONSORT, STROBE), olgu sunumları (CARE), STARD tanısal doğruluk, perioperatif sonuç ve komplikasyon sınıflamaları (Clavien-Dindo), hasta verisi anonimleştirme, etik kurul ve bilgilendirilmiş onam" },
    dahili_tip: { ad: "dahili tıp bilimleri",
      veritabanlari: "PubMed/MEDLINE, Embase/Scopus, Cochrane Library, Web of Science, ULAKBİM TR Dizin, ClinicalTrials.gov",
      yontem: "klinik kohort, vaka-kontrol ve randomize kontrollü çalışmalar (CONSORT, STROBE), tanısal doğruluk (STARD), olgu sunumu (CARE), örneklem büyüklüğü ve güç analizi, etik kurul ve hasta onamı" },
    temel_tip: { ad: "temel tıp bilimleri",
      veritabanlari: "PubMed/MEDLINE, Scopus, Web of Science, bioRxiv/medRxiv, ULAKBİM TR Dizin",
      yontem: "deneysel ve preklinik modeller, hayvan deneyleri raporlaması (ARRIVE), biyokimyasal/patolojik/moleküler ölçümler, güç analizi, etik kurul izni ve tekrarlanabilirlik" },
    dis_hekimligi: { ad: "diş hekimliği",
      veritabanlari: "PubMed/MEDLINE, Cochrane Library, Scopus, Web of Science, ULAKBİM TR Dizin",
      yontem: "klinik ve in-vitro dental çalışmalar, materyal/biyouyumluluk testleri, örneklem büyüklüğü, etik kurul izni ve raporlama kılavuzları (CONSORT, STROBE, CARE)" },
    saglik: { ad: "sağlık bilimleri (hemşirelik, eczacılık, FTR vb.)",
      veritabanlari: "PubMed/MEDLINE, Cochrane Library, CINAHL, ULAKBİM TR Dizin, Scopus, Web of Science",
      yontem: "klinik ve epidemiyolojik desenler, örneklem büyüklüğü ve güç analizi, etik kurul ve bilgilendirilmiş onam, raporlama kılavuzları (CONSORT, STROBE, PRISMA)" },
    muhendislik: { ad: "mühendislik",
      veritabanlari: "IEEE Xplore, ScienceDirect, Scopus, Web of Science, ACM Digital Library, SpringerLink, patent veri tabanları (Google Patents, TÜRKPATENT)",
      yontem: "deney düzeneği ve ölçüm belirsizliği, simülasyon ve modelin doğrulanması, karşılaştırmalı performans (baseline), tekrarlanabilirlik, ilgili standartlar (IEC, ISO, IEEE, TS), SI birimleri" },
    mimarlik_tasarim: { ad: "mimarlık, planlama ve tasarım",
      veritabanlari: "Avery Index, ScienceDirect, Scopus, Taylor & Francis, JSTOR, ULAKBİM TR Dizin, YÖK Ulusal Tez Merkezi",
      yontem: "tasarım araştırması, vaka ve alan çalışması, mekân analizi, çizim ve görsel belgeleme, kullanıcı çalışmaları, yönetmelik ve standartlar, kavram-tasarım ilişkisi" },
    fen: { ad: "fen ve doğa bilimleri",
      veritabanlari: "Scopus, Web of Science, ScienceDirect, alanına özgü veri tabanları ve ön baskı sunucuları (arXiv, ChemRxiv, bioRxiv)",
      yontem: "deney tasarımı ve kontrol grupları, ölçüm ve hata analizi, istatistiksel çıkarım, veri ve kod paylaşımı, tekrarlanabilirlik" },
    diger: { ad: "genel", veritabanlari: "Google Scholar, Scopus, Web of Science, ULAKBİM TR Dizin, YÖK Ulusal Tez Merkezi",
      yontem: "alanın yerleşik araştırma desenleri, veri toplama ve analiz, geçerlik ve güvenirlik, etik" }
  },
  atif: ["APA 7", "Vancouver", "AMA", "IEEE", "Chicago", "Harvard", "MLA", "Kurum/dergi kılavuzu"],
  tipDallari: {
    cerrahi_tip: [
      "Genel Cerrahi", "Ortopedi ve Travmatoloji", "Beyin ve Sinir Cerrahisi", "Kalp ve Damar Cerrahisi",
      "Kadın Hastalıkları ve Doğum", "Üroloji", "Kulak Burun Boğaz Hastalıkları", "Göz Hastalıkları",
      "Plastik, Rekonstrüktif ve Estetik Cerrahi", "Göğüs Cerrahisi", "Çocuk Cerrahisi",
      "Anesteziyoloji ve Reanimasyon", "Tıbbi Patoloji"
    ],
    dahili_tip: [
      "İç Hastalıkları", "Kardiyoloji", "Nöroloji", "Çocuk Sağlığı ve Hastalıkları", "Göğüs Hastalıkları",
      "Enfeksiyon Hastalıkları ve Klinik Mikrobiyoloji", "Ruh Sağlığı ve Hastalıkları (Psikiyatri)",
      "Deri ve Zührevi Hastalıklar", "Radyoloji", "Acil Tıp", "Aile Hekimliği",
      "Fiziksel Tıp ve Rehabilitasyon", "Halk Sağlığı", "Nükleer Tıp", "Radyasyon Onkolojisi",
      "Çocuk ve Ergen Ruh Sağlığı", "Tıbbi Farmakoloji", "Adli Tıp", "Spor Hekimliği"
    ],
    temel_tip: [
      "Anatomi", "Fizyoloji", "Histoloji ve Embriyoloji", "Tıbbi Biyokimya",
      "Tıbbi Mikrobiyoloji", "Tıbbi Biyoloji", "Tıbbi Genetik", "Biyoistatistik ve Tıp Bilişimi"
    ],
    dis_hekimligi: [
      "Ağız, Diş ve Çene Cerrahisi", "Ortodonti", "Endodonti", "Periodontoloji",
      "Protetik Diş Tedavisi", "Restoratif Diş Tedavisi", "Çocuk Diş Hekimliği (Pedodonti)",
      "Ağız, Diş ve Çene Radyolojisi"
    ],
    saglik: [
      "Hemşirelik", "Eczacılık", "Fizyoterapi ve Rehabilitasyon", "Beslenme ve Diyetetik",
      "Ebelik", "Sağlık Yönetimi", "Odyoloji", "Dil ve Konuşma Terapisi"
    ]
  }
};
PROFIL.tipDallari.tip_cerrahi = [
  ...PROFIL.tipDallari.cerrahi_tip,
  ...PROFIL.tipDallari.dahili_tip,
  ...PROFIL.tipDallari.temel_tip
];

const EVREN_MODELLER = [
  { id: "deepseek-v4.1-flash", ad: "DeepSeek v4.1 Flash", etiket: "~1M token · Uzun belge, karmaşık ajan & görsel", tekSinir: 280000, onYukleme: 750000, maxOnYukleme: 900000, baglam: 950000, gorsel: true },
  { id: "glm-5.3", ad: "GLM-5.3", etiket: "Amiral gemisi akıl yürütme · Derin analiz", tekSinir: 100000, onYukleme: 200000, maxOnYukleme: 260000, baglam: 280000, gorsel: false },
  { id: "qwen3.8-flash-next", ad: "Qwen 3.8 Flash Next", etiket: "Hızlı yüksek hacimli sohbet & görsel", tekSinir: 80000, onYukleme: 160000, maxOnYukleme: 220000, baglam: 240000, gorsel: true },
  { id: "gemma-4-31b", ad: "Gemma 4 31B", etiket: "Hızlı sohbet & etkili görsel anlama", tekSinir: 70000, onYukleme: 140000, maxOnYukleme: 190000, baglam: 200000, gorsel: true },
  { id: "qwen3-vl-30b", ad: "Qwen3 VL 30B", etiket: "Ağır görsel analiz, tablo, şekil & OCR", tekSinir: 70000, onYukleme: 130000, maxOnYukleme: 180000, baglam: 200000, gorsel: true },
  { id: "auto", ad: "Otomatik (EVREN)", etiket: "EVREN otomatik model seçimi", tekSinir: 80000, onYukleme: 150000, maxOnYukleme: 200000, baglam: 220000, gorsel: true }
];
const GORSEL_MODELLER = ["qwen3-vl-30b", "gemma-4-31b", "qwen3.8-flash-next", "deepseek-v4.1-flash"];
const modelBilgi = m => EVREN_MODELLER.find(x => x.id === m) || { id: m, ad: m, etiket: "Özel EVREN modeli", tekSinir: 75000, onYukleme: 150000, maxOnYukleme: 200000, baglam: 210000, gorsel: true };

function ayarYukle() {
  const p = path.join(VERI, "config.json");
  let c = {};
  try { c = JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "")); } catch (e) { console.log("config.json okunamadı, varsayılanlar kullanılıyor."); }
  return {
    apiKey: process.env.EVREN_API_KEY || c.apiKey || "",
    baseUrl: (process.env.TEZ_EVREN_URL || c.baseUrl || "https://evren-llmapi.ssyz.org.tr/v1").replace(/\/$/, ""),
    port: Number(process.env.PORT || c.port || 3737),
    calisma: path.resolve(VERI, c.calismaKlasoru || "calisma"),
    tarayiciAc: c.tarayiciAc !== false,
    mock: process.env.TEZ_MOCK === "1" || c.mock === true,
    maxAdim: c.ajanMaxAdim || 18,
    modelEsZamanli: c.modelEsZamanli || 2,  // EVREN: hesap başına model başına eşzamanlı istek sınırı
    alan: String(c.alan || "").trim(),
    rol: PROFIL.rol[c.rol] ? c.rol : "lisansustu",
    belgeTuru: PROFIL.belge[c.belgeTuru] ? c.belgeTuru : "tez",
    alanAilesi: PROFIL.aile[c.alanAilesi] ? c.alanAilesi : "egitim_sosyal",
    atifStili: PROFIL.atif.includes(c.atifStili) ? c.atifStili : "APA 7",        // tezin alanı (ör. "fen bilgisi eğitimi"); ajan talimatlarına eklenir
    ajanModelleri: c.ajanModelleri && typeof c.ajanModelleri === "object" ? Object.assign({}, c.ajanModelleri) : {},
    evrenModeller: Array.isArray(c.evrenModeller) ? c.evrenModeller : [],
    ozetModelleri: Array.isArray(c.ozetModelleri) && c.ozetModelleri.length ? c.ozetModelleri : ["qwen3.8-flash-next", "deepseek-v4.1-flash", "gemma-4-31b", "glm-5.3"], // özet ve sentez paralel havuzu
    otoKapanDakika: c.otoKapanDakika ?? 3   // pencere kapalı ve iş yokken bu kadar dakika sonra kendini kapatır (0 = hiç)
  };
}
const AYAR = ayarYukle();
const ajanModeli = a => (!a || a.harici) ? (a && a.model) : ((AYAR.ajanModelleri && AYAR.ajanModelleri[a.id]) || a.model);
function profilMetni() {
  const r = PROFIL.rol[AYAR.rol], b = PROFIL.belge[AYAR.belgeTuru], f = PROFIL.aile[AYAR.alanAilesi];
  return `KULLANICI VE BELGE: ${r.aciklama} Üzerinde çalışılan belge: ${b.ad}${AYAR.alan ? "; alan: " + AYAR.alan : ""} (${f.ad}). ${b.yapi} Atıf stili: ${AYAR.atifStili}.`;
}
function sistemi(ajan) {
  const b = PROFIL.belge[AYAR.belgeTuru], f = PROFIL.aile[AYAR.alanAilesi];
  const yer = { PROFIL: profilMetni(), ALAN: AYAR.alan ? AYAR.alan + " alanında " : "", VERITABANLARI: f.veritabanlari, YONTEM: f.yontem,
    DEGERLENDIRICI: b.degerlendirici, SORU_BASLIGI: b.soruBasligi, ATIF: AYAR.atifStili, BELGE: b.ad };
  return String(ajan.sistem || "").replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in yer ? yer[k] : m));
}
const belgeAdi = () => PROFIL.belge[AYAR.belgeTuru].ad;
if (!AYAR.apiKey && !AYAR.mock) {
  console.log("\n!! config.json içinde apiKey boş. EVREN API anahtarınızı yazıp yeniden başlatın.\n");
}

// ---------- Çalışma klasörü ----------
for (const k of ["", "kaynaklar", "taslak", "notlar", "notlarim", "word"]) fs.mkdirSync(path.join(AYAR.calisma, k), { recursive: true });
const OTURUM = path.join(AYAR.calisma, ".oturum.json");
let oturum = { gecmis: [], gunluk: [], kullanim: { girdi: 0, cikti: 0, istek: 0 } };
try { oturum = Object.assign(oturum, JSON.parse(fs.readFileSync(OTURUM, "utf8"))); } catch {}
function kaydet() { fs.writeFileSync(OTURUM, JSON.stringify(oturum, null, 1)); }

function guvenliYol(goreli) {
  const p = path.resolve(AYAR.calisma, String(goreli || "").replace(/^[\/\\]+/, ""));
  if (p !== AYAR.calisma && !p.startsWith(AYAR.calisma + path.sep)) throw new Error("Çalışma klasörü dışına erişim yok: " + goreli);
  return p;
}
const ARSIV_KLASOR = "eski-surumler";
const SILINEBILIR_KOKLER = new Set(["kaynaklar", "taslak", "notlarim", "notlar", "word"]);
const YOKSAY_DOSYA = /^(desktop\.ini|thumbs\.db|~\$)/i;
function dosyaListesi(secenek = {}) {
  const { arsivDahil = false } = secenek;
  const out = [];
  (function gez(d, on, derinlik) {
    if (derinlik > 4) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith(".") || YOKSAY_DOSYA.test(e.name)) continue;
      if (!arsivDahil && e.name === ARSIV_KLASOR) continue;
      const g = on ? on + "/" + e.name : e.name;
      if (e.isDirectory()) gez(path.join(d, e.name), g, derinlik + 1);
      else { const s = fs.statSync(path.join(d, e.name)); out.push({ yol: g, boyut: s.size, zaman: s.mtimeMs }); }
    }
  })(AYAR.calisma, "", 0);
  return out.sort((a, b) => b.zaman - a.zaman); // en yeni dosyalar her zaman önce
}
function arsivSayisi() {
  return dosyaListesi({ arsivDahil: true }).filter(d => d.yol.includes("/" + ARSIV_KLASOR + "/")).length;
}
function ajanDosyaSatirlari(ekli = []) {
  const liste = dosyaListesi();
  if (!liste.length) return "(boş)";
  const ekSet = new Set((ekli || []).map(x => String(x || "").replace(/\\/g, "/")));
  const sirali = ekSet.size
    ? [...liste.filter(d => ekSet.has(d.yol)), ...liste.filter(d => !ekSet.has(d.yol))]
    : liste;
  return sirali.map((d, i) => {
    const t = new Date(d.zaman).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    const etiket = ekSet.has(d.yol) ? " · MESAJLA EKLENDİ (ÖNCELİKLİ)" : (i === 0 ? " · EN YENİ" : "");
    return `- ${d.yol} (${t}, ${Math.max(1, Math.round(d.boyut / 1024))} KB${etiket})`;
  }).join("\n");
}

// .docx metni (bağımlılıksız zip okuyucu)
function zipGiris(buf, ad) {
  let i = buf.length - 22;
  while (i >= 0 && buf.readUInt32LE(i) !== 0x06054b50) i--;
  if (i < 0) return null;
  const n = buf.readUInt16LE(i + 10); let p = buf.readUInt32LE(i + 16);
  for (let k = 0; k < n; k++) {
    const yontem = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20);
    const fnl = buf.readUInt16LE(p + 28), exl = buf.readUInt16LE(p + 30), cml = buf.readUInt16LE(p + 32), lho = buf.readUInt32LE(p + 42);
    const fn = buf.toString("utf8", p + 46, p + 46 + fnl);
    if (fn === ad) {
      const bas = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28);
      const veri = buf.subarray(bas, bas + csize);
      return yontem === 0 ? veri : zlib.inflateRawSync(veri);
    }
    p += 46 + fnl + exl + cml;
  }
  return null;
}
const varlik = s => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
const BASLIK_DESEN = /^(BÖLÜM|BOLUM|KISIM)\b|^[IVX]+\.\s|^\d+(\.\d+){0,2}\.?\s+\S|^(ÖZET|ABSTRACT|ÖNSÖZ|GİRİŞ|YÖNTEM|BULGULAR|TARTIŞMA|SONUÇ|SONUÇ VE ÖNERİLER|KAYNAKÇA|KAYNAKLAR|EKLER|İÇİNDEKİLER|KURAMSAL ÇERÇEVE|İLGİLİ ARAŞTIRMALAR)\b/;
// Dosyayı paragraflara ayırır; her paragrafın başlık olup olmadığını işaretler
const paragrafOnbellek = new Map(); // yol@mtime → paragraflar (büyük .docx her okumada yeniden açılmasın)
const TAM_ONBELLEK = path.join(AYAR.calisma, ".tam-okuma-onbellek");
function tamOnbellekYolu(goreli) {
  const norm = String(goreli || "").replace(/\\/g, "/");
  return path.join(TAM_ONBELLEK, crypto.createHash("sha1").update(norm).digest("hex").slice(0, 16) + ".json");
}
function onbellekTemizle(goreli) {
  let p = null;
  try { p = guvenliYol(goreli); } catch {}
  if (p) {
    for (const k of [...paragrafOnbellek.keys()]) if (k.startsWith(p + "@")) paragrafOnbellek.delete(k);
    if (typeof PDF.onbellekSil === "function") PDF.onbellekSil(AYAR.calisma, p);
  }
  const norm = String(goreli || "").replace(/\\/g, "/");
  for (const k of [...bolumOnbellek.keys()]) if (k.startsWith(norm + "@")) bolumOnbellek.delete(k);
  try { fsSil(tamOnbellekYolu(norm)); } catch {}
}
function fsSil(hedef) {
  if (!fs.existsSync(hedef)) return;
  const st = fs.lstatSync(hedef);
  if (st.isDirectory()) {
    for (const e of fs.readdirSync(hedef)) fsSil(path.join(hedef, e));
    fs.rmdirSync(hedef);
  } else {
    fs.unlinkSync(hedef);
  }
}
function tekDosyaSil(goreli) {
  const norm = String(goreli || "").trim().replace(/\\/g, "/").replace(/^\/+/, "");
  const kok = norm.split("/")[0];
  if (!SILINEBILIR_KOKLER.has(kok)) throw new Error("Bu dosya silinemez: " + norm);
  const p = guvenliYol(norm);
  if (!fs.existsSync(p) || !fs.statSync(p).isFile()) throw new Error("Dosya bulunamadı: " + norm);
  onbellekTemizle(norm);
  fsSil(p);
  if (oturum.aktifTez && oturum.aktifTez.yol === norm) {
    oturum.aktifTez = null; kaydet();
    yay("aktifTez", { yol: null });
  }
  return norm;
}
function klasorTemizle(klasor) {
  const k = String(klasor || "").trim().replace(/[\/\\]+/g, "");
  let silinenSayi = 0;
  if (k === ARSIV_KLASOR) {
    for (const kok of SILINEBILIR_KOKLER) {
      const adir = guvenliYol(`${kok}/${ARSIV_KLASOR}`);
      if (!fs.existsSync(adir)) continue;
      for (const e of fs.readdirSync(adir)) {
        onbellekTemizle(`${kok}/${ARSIV_KLASOR}/${e}`);
        silinenSayi++;
      }
      fsSil(adir);
    }
    return silinenSayi;
  }
  if (!SILINEBILIR_KOKLER.has(k)) throw new Error("Temizlenemeyen klasör: " + klasor);
  const hedefDir = guvenliYol(k);
  if (fs.existsSync(hedefDir)) {
    for (const d of dosyaListesi({ arsivDahil: true })) {
      if (d.yol.startsWith(k + "/")) { onbellekTemizle(d.yol); silinenSayi++; }
    }
    fsSil(hedefDir);
  }
  fs.mkdirSync(hedefDir, { recursive: true });
  if (oturum.aktifTez && oturum.aktifTez.yol.startsWith(k + "/")) {
    oturum.aktifTez = null; kaydet();
    yay("aktifTez", { yol: null });
  }
  return silinenSayi;
}
function paragraflar(goreli) {
  const p = guvenliYol(goreli);
  let anahtar = null;
  try { const st = fs.statSync(p); anahtar = p + "@" + st.mtimeMs + "@" + st.size; } catch {}
  if (anahtar && paragrafOnbellek.has(anahtar)) return paragrafOnbellek.get(anahtar);
  const sonuc = paragraflarOku(p);
  if (anahtar) { if (paragrafOnbellek.size > 40) paragrafOnbellek.delete(paragrafOnbellek.keys().next().value); paragrafOnbellek.set(anahtar, sonuc); }
  return sonuc;
}
function paragraflarOku(p) {
  const ext = path.extname(p).toLowerCase();
  if (ext === ".docx") {
    const xml = zipGiris(fs.readFileSync(p), "word/document.xml");
    if (!xml) throw new Error("docx okunamadı");
    return xml.toString("utf8").split(/<\/w:p>/).map(px => {
      const stil = (px.match(/<w:pStyle w:val="([^"]+)"/) || [])[1] || "";
      const metin = varlik(px.replace(/<w:tab\/>/g, "\t").replace(/<w:br\/>/g, "\n").replace(/<[^>]+>/g, "")).trim();
      const stilBaslik = /heading|başlık|baslik|^Title$|^[1-3]$/i.test(stil);
      const kisa = metin.length > 1 && metin.length < 120 && !/[.:;,]$/.test(metin);
      return { metin, baslik: !!metin && (stilBaslik || (kisa && (BASLIK_DESEN.test(metin) || (metin === metin.toLocaleUpperCase("tr-TR") && /[A-ZÇĞİÖŞÜ]{4}/.test(metin))))) };
    }).filter(x => x.metin);
  }
  if ([".ris", ".bib", ".json"].includes(ext)) {
    const ham = fs.readFileSync(p, "utf8");
    const kayitlar = ZOTERO.kaynakDosyasiCoz(ham, ext);
    if (kayitlar.length) {
      return ZOTERO.zoteroMarkdown(path.basename(p), kayitlar, AYAR.atifStili).split(/\r?\n/).map(l => {
        const metin = l.trim(); const md = /^#{1,3}\s/.test(metin);
        return { metin: metin.replace(/^#+\s*/, ""), baslik: md };
      }).filter(x => x.metin);
    }
  }
  if ([".txt", ".md", ".csv", ".json", ".bib", ".ris", ".html"].includes(ext) || ext === "") {
    return fs.readFileSync(p, "utf8").split(/\r?\n/).map(l => {
      const metin = l.trim(); const md = /^#{1,3}\s/.test(metin);
      const kisa = metin.length > 1 && metin.length < 120 && !/[.:;,]$/.test(metin);
      return { metin: metin.replace(/^#+\s*/, ""), baslik: md || (kisa && BASLIK_DESEN.test(metin)) };
    }).filter(x => x.metin);
  }
  if (ext === ".pdf") {
    const ham = PDF.pdfMetniSenkron(p, AYAR.calisma);
    return ham.split(/\r?\n/).map(l => {
      const metin = l.trim();
      const sayfaIsareti = /^\[Sayfa\s+\d+\]$/i.test(metin);
      const kisa = !sayfaIsareti && metin.length > 1 && metin.length < 120 && !/[.:;,]$/.test(metin);
      return {
        metin,
        baslik: kisa && (BASLIK_DESEN.test(metin) || (metin === metin.toLocaleUpperCase("tr-TR") && /[A-ZÇĞİÖŞÜ]{4}/.test(metin)))
      };
    }).filter(x => x.metin);
  }
  throw new Error(ext + " biçimi okunamıyor. Desteklenen biçimler: .docx, .pdf, .txt, .md, .bib, .ris");
}
function dosyaMetni(goreli) { return paragraflar(goreli).map(x => x.metin).join("\n"); }

async function evrenGorselOku(dataUrl, sayfaNo, toplam) {
  return llm("qwen3-vl-30b", [
    { role: "system", content: "Akademik bir belgenin taranmış sayfa görüntüsünü metne döküyorsun. Sayfadaki tüm metni, başlıkları, tabloları ve dipnotları eksiksiz, yorum eklemeden orijinal dilinde aktar." },
    { role: "user", content: [{ type: "text", text: `Sayfa ${sayfaNo}/${toplam} metnini eksiksiz çıkar:` }, { type: "image_url", image_url: { url: dataUrl } }] }
  ], { tur: "pdf_gorsel", sayfaNo });
}
const aktifPdfIsleri = new Map();
async function pdfHazirlaGoreli(goreli, opts = {}) {
  const p = guvenliYol(goreli);
  if (path.extname(p).toLowerCase() !== ".pdf") return null;
  const aktif = aktifPdfIsleri.get(goreli);
  const ozelMotor = opts.motor && opts.motor !== "otomatik";
  if (aktif) {
    if (!opts.zorla && !ozelMotor) return aktif.promise;
    await aktif.promise.catch(() => {});
    const tekrar = aktifPdfIsleri.get(goreli);
    if (tekrar) await tekrar.promise.catch(() => {});
  }
  const gorselFn = (AYAR.apiKey || AYAR.mock) ? evrenGorselOku : null;
  const is = PDF.pdfHazirla(p, AYAR.calisma, Object.assign({ llmGorselFn: gorselFn }, opts)).then(r => {
    for (const k of paragrafOnbellek.keys()) if (k.startsWith(p + "@")) paragrafOnbellek.delete(k);
    for (const k of bolumOnbellek.keys()) if (k.startsWith(goreli + "@")) bolumOnbellek.delete(k);
    return r;
  }).finally(() => { if (aktifPdfIsleri.get(goreli)?.promise === is) aktifPdfIsleri.delete(goreli); });
  aktifPdfIsleri.set(goreli, { promise: is });
  return is;
}

// Tezi okunabilir bölümlere ayırır (çok kısa bölümleri birleştirir, çok uzunları parçalar)
const bolumOnbellek = new Map();
function bolumle(goreli) {
  const p = guvenliYol(goreli), m = fs.statSync(p).mtimeMs, ana = goreli + "@" + m;
  if (bolumOnbellek.has(ana)) return bolumOnbellek.get(ana);
  const par = paragraflar(goreli);
  let ham = [], cur = { baslik: "Başlangıç", metin: "" };
  for (const x of par) {
    if (x.baslik && cur.metin.length > 0) { ham.push(cur); cur = { baslik: x.metin, metin: "" }; }
    else if (x.baslik) cur.baslik = x.metin;
    else cur.metin += x.metin + "\n";
  }
  ham.push(cur);
  const birlesik = [];
  for (const b of ham) {
    const son = birlesik[birlesik.length - 1];
    if (son && son.metin.length < 2500) {
      son.metin += "\n## " + b.baslik + "\n" + b.metin;
      son.alt = (son.alt || 0) + 1;
      if (son.alt === 1) son.baslik += " / " + b.baslik; else if (son.alt === 2) son.baslik += " …";
    }
    else birlesik.push({ ...b });
  }
  const sonuc = [];
  for (const b of birlesik) {
    if (b.metin.length <= 35000) { sonuc.push(b); continue; }
    for (let i = 0, k = 1; i < b.metin.length; i += 30000, k++) sonuc.push({ baslik: b.baslik + " (parça " + k + ")", metin: b.metin.slice(i, i + 30000) });
  }
  const liste = sonuc.filter(b => b.metin.trim()).map((b, i) => ({ no: i + 1, baslik: b.baslik.slice(0, 100), metin: b.metin, uzunluk: b.metin.length }));
  bolumOnbellek.set(ana, liste);
  return liste;
}
const bolumListesiMetni = yol => bolumle(yol).map(b => `${b.no}. ${b.baslik} (~${Math.round(b.uzunluk / 1000)}K karakter)`).join("\n");

// ---------- Olay yayını (SSE) ----------
const istemciler = new Set();
function yay(tur, veri) {
  const s = `event: ${tur}\ndata: ${JSON.stringify(veri)}\n\n`;
  for (const r of istemciler) r.write(s);
}
const durumlar = {};
for (const a of AJANLAR) durumlar[a.id] = { durum: "bos", metin: "", yer: "masa", is: "" };
function durum(id, d, metin = "", yer) {
  const yerler = { bos: "masa", dusunuyor: "masa", okuyor: "masa", yaziyor: "masa", toplanti: "toplanti", konusuyor: "toplanti" };
  const onceki = durumlar[id] || {};
  durumlar[id] = { durum: d, metin: String(metin).slice(0, 90), yer: yer || yerler[d] || "masa", is: d === "bos" && !onceki.kalici ? "" : (onceki.is || ""), kalici: onceki.kalici };
  yay("ajan", Object.assign({ id }, durumlar[id]));
}
// Çalışanın üstünde sürekli görünen görev özeti
function kisalt(t, n = 60) { t = String(t || "").replace(/\s+/g, " ").trim(); const c = t.split(/(?<=[.!?;:])\s/)[0]; t = c.length >= 12 ? c : t; return t.length > n ? t.slice(0, n - 1) + "…" : t; }
function isAta(id, metin, kalici) {
  if (!durumlar[id]) return;
  durumlar[id].is = metin ? kisalt(metin) : ""; durumlar[id].kalici = !!(metin && kalici);
  yay("ajan", Object.assign({ id }, durumlar[id]));
}
function gunluk(kimden, kime, metin) {
  const g = { t: Date.now(), kimden, kime, metin: String(metin).slice(0, 300) };
  oturum.gunluk.push(g); if (oturum.gunluk.length > 300) oturum.gunluk.shift();
  yay("gunluk", g);
}

// ---------- EVREN çağrısı ----------
// Model başına sıra: EVREN aynı modelde en fazla N eşzamanlı isteğe izin veriyor
const siralar = {};
async function slotAl(model, ipucu) {
  const k = siralar[model] || (siralar[model] = { aktif: 0, bekleyen: [] });
  if (k.aktif < AYAR.modelEsZamanli) { k.aktif++; return; }
  if (ipucu && ipucu.ajan && durumlar[ipucu.ajan]) durum(ipucu.ajan, durumlar[ipucu.ajan].durum === "bos" ? "dusunuyor" : durumlar[ipucu.ajan].durum, "Model sırası bekleniyor…", durumlar[ipucu.ajan].yer);
  await new Promise(r => k.bekleyen.push(r));
}
function slotBirak(model) { const k = siralar[model]; const n = k.bekleyen.shift(); if (n) n(); else k.aktif--; }

function yolBul(yol) {
  let y = String(yol || "").trim().replace(/\\/g, "/").replace(/^(?:\.\/|calisma\/)/i, "");
  try { if (fs.existsSync(guvenliYol(y))) return y; } catch {}
  const ad = path.basename(y);
  const liste = dosyaListesi();
  const tam = liste.find(d => d.yol.toLowerCase() === y.toLowerCase());
  if (tam) return tam.yol;
  const kisa = liste.filter(d => path.basename(d.yol).toLowerCase() === ad.toLowerCase());
  return kisa.length === 1 ? kisa[0].yol : y;
}
function metinTemizle(s) {
  let out = String(s || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  return typeof out.toWellFormed === "function"
    ? out.toWellFormed()
    : out.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "");
}
function mesajTemizle(mesajlar) {
  return (mesajlar || []).map(m => {
    if (typeof m.content === "string") return Object.assign({}, m, { content: metinTemizle(m.content) });
    if (Array.isArray(m.content)) {
      return Object.assign({}, m, {
        content: m.content.map(p => (p && p.type === "text") ? Object.assign({}, p, { text: metinTemizle(p.text) }) : p)
      });
    }
    return m;
  });
}

async function llmTekModel(model, temizMesajlar, ipucu) {
  await slotAl(model, ipucu);
  const geciciBekleBase = Number(process.env.TEZ_RETRY_MS || 1800);
  try {
    for (let deneme = 1; deneme <= 3; deneme++) {
      let res, metin = "", v = {};
      try {
        res = await fetch(AYAR.baseUrl + "/chat/completions", {
          method: "POST",
          headers: { Authorization: "Bearer " + AYAR.apiKey, "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ model, messages: temizMesajlar, temperature: 0.4, max_tokens: 8000 }),
          signal: AbortSignal.timeout(95000)
        });
        metin = await res.text();
        try { v = JSON.parse(metin); } catch {}
      } catch (e) {
        if (deneme < 3) {
          if (ipucu && ipucu.ajan && durumlar[ipucu.ajan]) durum(ipucu.ajan, durumlar[ipucu.ajan].durum, `Bağlantı yenileniyor (${deneme}/3)…`, durumlar[ipucu.ajan].yer);
          await bekle(geciciBekleBase * deneme + Math.round(Math.random() * 400));
          continue;
        }
        const hata = new Error(e && e.message ? e.message : "fetch failed");
        hata.gecici = true;
        throw hata;
      }
      if ((res.status === 408 || res.status === 429 || res.status >= 500) && deneme < 3) {
        const ra = Number(res.headers.get("retry-after"));
        const ms = ra > 0 ? Math.min(20000, ra * 1000) : (geciciBekleBase * deneme);
        if (ipucu && ipucu.ajan && durumlar[ipucu.ajan]) durum(ipucu.ajan, durumlar[ipucu.ajan].durum, `Model yanıtı bekleniyor (${deneme}/3)…`, durumlar[ipucu.ajan].yer);
        await bekle(ms + Math.round(Math.random() * 400));
        continue;
      }
      if (!res.ok) {
        const hata = new Error("EVREN HTTP " + res.status + ": " + ((v.error && v.error.message) || metin.slice(0, 200)));
        hata.status = res.status;
        hata.gecici = res.status === 408 || res.status === 429 || res.status >= 500;
        throw hata;
      }
      const u = v.usage || {};
      oturum.kullanim.girdi += u.prompt_tokens || 0;
      oturum.kullanim.cikti += u.completion_tokens || 0;
      oturum.kullanim.istek += 1;
      yay("kullanim", Object.assign({ kalan: res.headers.get("x-ratelimit-remaining-tokens") }, oturum.kullanim));
      const m = v.choices && v.choices[0] && v.choices[0].message;
      return (m && m.content) || "";
    }
  } finally { slotBirak(model); }
}

async function llm(model, mesajlar, ipucu) {
  if (AYAR.mock) return mockYanit(ipucu);
  if (!AYAR.apiKey) throw new Error("EVREN API anahtarı girilmemiş. Tez Ofisi panelindeki Kurulum ekranından kendi anahtarınızı girin.");
  const gorselIcerikli = (mesajlar || []).some(m => Array.isArray(m.content));
  const adaylar = gorselIcerikli
    ? [model, ...GORSEL_MODELLER.filter(m => m !== model)]
    : [model, ...(AYAR.ozetModelleri || []).filter(m => m !== model)];
  const temiz = mesajTemizle(mesajlar);
  let sonHata = null;
  for (let i = 0; i < adaylar.length; i++) {
    const m = adaylar[i];
    try { return await llmTekModel(m, temiz, ipucu); }
    catch (e) {
      sonHata = e;
      if (e.status === 401 || e.status === 403 || !e.gecici) throw e;
      if (i + 1 < adaylar.length && ipucu && ipucu.ajan && durumlar[ipucu.ajan]) {
        durum(ipucu.ajan, durumlar[ipucu.ajan].durum, `Yedek modele geçiliyor (${adaylar[i + 1]})…`, durumlar[ipucu.ajan].yer);
      }
    }
  }
  throw sonHata || new Error("EVREN yanıt vermedi.");
}
function jsonCoz(s) {
  s = String(s).replace(/<think>[\s\S]*?<\/think>/g, "").replace(/```(?:json)?/g, "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b < a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch { return null; }
}

// ---------- Ajan döngüsü ----------
const ARAC_ACIKLAMA = `
Çalışma şekli: Her yanıtında YALNIZCA tek bir JSON nesnesi döndür, başka metin yazma.
{"durum": "ofiste konuşma balonunda görünecek çok kısa açıklama (en fazla 8 kelime)",
 "eylem": "dosya_oku" | "bolum_oku" | "literatur_ara" | "kunye_dogrula" | "zotero_oku" | "not_yaz" | "bitir",
 "yol": "dosya_oku/bolum_oku/not_yaz için çalışma klasörüne göre yol (not_yaz için notlar/ altında .md)",
 "bolum": "bolum_oku için bölüm numarası (uzun tezlerde)",
 "sorgu": "literatur_ara veya zotero_oku için arama sorgusu (İngilizce veya Türkçe anahtar kelimeler)",
 "kaynaklar": ["openalex", "crossref", "pubmed", "arxiv"],
 "yil_bas": "literatur_ara için isteğe bağlı başlangıç yılı",
 "koleksiyon": "zotero_oku için isteğe bağlı Zotero koleksiyon adı veya anahtarı",
 "kaydet": "zotero_oku için kaynaklar/ klasörüne kaydedilsin mi (varsayılan true)",
 "kunye": "kunye_dogrula için doğrulanacak DOI veya kaynakça metni",
 "icerik": "not_yaz için notun içeriği; bitir için koordinatöre raporun (madde madde, somut)",
 "not_yol": "yalnızca bitir ile: ayrıntılı notunu da kaydetmek istiyorsan notlar/ altında .md yolu",
 "not_icerik": "yalnızca bitir ile: kaydedilecek ayrıntılı not"}
Kurallar: Görevle ilgili dosyalar sana ÖNCEDEN OKUNMUŞ olarak verilebilir; onları tekrar okuma. Yalnızca eksik olanı oku (aynı dosyayı/bölümü tekrar okuma). Uzun dosyalarda (.docx veya .pdf) dosya_oku yerine bolum_oku ile ilgili bölümleri oku. Yazar Zotero'yu sorduğunda zotero_oku ile açık Zotero 7 koleksiyonlarını ve künyelerini oku. Güncel çalışma aramak için literatur_ara, künye/DOI kontrolü için kunye_dogrula kullan; kaynak uydurma. Geri bildirimlerinde her sorunun YERİNİ (bölüm adı/sayfa numarası ve kısa alıntı) belirt. Hızlı ol: işin bitince ayrıntılı notunu ve raporunu TEK yanıtta ver (eylem=bitir, icerik=rapor, not_yol+not_icerik=ayrıntılı not). not_yaz'ı yalnızca birden fazla ayrı not gerekiyorsa kullan.`;

function tezProfili() {
  try { return "\n\nTEZ PROFİLİ VE YAZIM İLKELERİ (yazarın belirlediği, her işte geçerli):\n" + fs.readFileSync(path.join(AYAR.calisma, "tez-profili.md"), "utf8").slice(0, 6000); } catch { return ""; }
}
// Cümle uzunluğu ölçümü (netlik denetimi için)
function cumleOlcumu(metin) {
  const cumleler = String(metin).replace(/\s+/g, " ").split(/(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ"“(])/).map(c => c.trim()).filter(c => c.split(" ").length >= 3);
  if (cumleler.length < 3) return "";
  const kel = cumleler.map(c => c.split(" ").length), ort = kel.reduce((a, b) => a + b, 0) / kel.length;
  const uzun = cumleler.map((c, i) => [kel[i], c]).filter(x => x[0] > 25).sort((a, b) => b[0] - a[0]);
  return `\n\n[Otomatik cümle ölçümü] ${cumleler.length} cümle, ortalama ${ort.toFixed(1)} kelime; 25 kelimeyi aşan ${uzun.length} cümle (%${Math.round(uzun.length / cumleler.length * 100)}).` +
    (uzun.length ? "\nEn uzunlar:\n" + uzun.slice(0, 12).map(x => `- (${x[0]} kelime) ${x[1].slice(0, 300)}`).join("\n") : "") +
    kalipOlcumu(cumleler);
}
// Klişe/dolgu ifadeler ve tekdüze cümle başlangıçları (sayım kesin olsun diye kodla yapılır; yorum Elif'e kalır)
const KALIPLAR = [
  ["önemli bir rol oyna", /önemli (bir )?rol oyna/gi], ["büyük önem taşı", /büyük (bir )?önem taşı/gi], ["önem arz et", /önem arz et/gi],
  ["günümüzde (hızla) gelişen/değişen", /günümüzde (hızla |giderek )?(gelişen|değişen|artan)/gi], ["son yıllarda giderek", /son yıllarda (giderek|hızla)/gi],
  ["göz ardı edilemez", /göz ardı edile(mez|memektedir)/gi], ["kaçınılmaz bir", /kaçınılmaz (bir|hale)/gi], ["söz konusu olmaktadır", /söz konusu olmaktadır/gi],
  ["bu bağlamda", /bu bağlamda/gi], ["bu doğrultuda", /bu doğrultuda/gi], ["bu çerçevede", /bu çerçevede/gi], ["sonuç olarak", /sonuç olarak/gi],
  ["bununla birlikte", /bununla birlikte/gi], ["öte yandan", /öte yandan/gi], ["ayrıca", /(^|[\s(])ayrıca[\s,]/gi],
  ["dikkat çekmektedir", /dikkat çekmektedir/gi], ["ele alınmaktadır", /ele alınmaktadır/gi], ["katkı sağlamaktadır", /katkı sağla(maktadır|yacaktır)/gi],
  ["olduğu düşünülmektedir", /olduğu düşünülmektedir/gi], ["olduğu görülmektedir", /olduğu görülmektedir/gi],
  ["son derece", /son derece/gi], ["kritik öneme", /kritik (bir )?öneme/gi], ["devrim niteliğinde", /devrim niteliğinde/gi],
  ["belirtmek gerekir ki", /belirtmek gerekir( ki)?/gi], ["ifade etmek gerekir", /[iİ]fade etmek gerekir/gi], ["aşağıda görüleceği üzere", /(aşağıda|yukarıda) (görüleceği|belirtildiği) (üzere|gibi)/gi],
  ["kaynaksız 'araştırmacılar/alanyazında'", /(araştırmacılar(ca)? (tarafından )?(belirtilmektedir|vurgulanmaktadır|ifade edilmektedir)|alanyazında (sıkça|sıklıkla) (vurgulanmaktadır|belirtilmektedir))/gi],
  ["ile ilişkilidir/bağlantılıdır", /ile (ilişkili|ilişkilendirilmekte|bağlantılı)(dir| olduğu)?/gi], ["işlevi görmektedir", /[iİ]şlevi görmektedir/gi], ["niteliği taşımaktadır", /niteliği(ni)? taşımaktadır/gi],
  ["özünde", /(^|\s)özünde\s/gi], ["temel mimari / kilit taşı", /(temel mimarisi|kilit taşı)/gi], ["çığır açan / dönüm noktası", /(çığır açan|dönüm noktası)/gi],
  ["içi boş sıfat (kritik/hayati/kapsamlı/derinlemesine/bütüncül)", /(^|\s)(kritik|hayati|kapsamlı|derinlemesine|bütüncül)\s/gi],
  ["gözler önüne sererek / önemini vurgulayarak", /(gözler önüne serer(ek|ken)|önemini vurgulayarak)/gi],
  ["uzmanlar belirtmektedir / genel kabul gör-", /(uzmanlar(ca)? (belirtmektedir|vurgulamaktadır)|genel kabul gör(dü|mekte))/gi],
  ["yanlış anlaşılmamalıdır / kimileri aksini", /(yanlış anlaşılmamalıdır|kimileri aksini)/gi],
  ["işte asıl mesele", /[iİ]şte asıl (mesele|sorun)/gi],
  ["üst üste olasılık (muhtemelen/belki … -ebil … düşünülmektedir)", /(muhtemelen|belki|olasılıkla)[^.]{0,60}(abil|ebil)[^.]{0,40}(düşünülmektedir|söylenebilir)/gi],
  ["uzun tire (—)", /—/g],
  ["EN: not only/just X, but Y", /\bnot\s+(?:only|just)\b[^.]{1,80}\bbut\s+(?:also\s+)?/gi],
  ["EN: filler opener", /\b(?:it is (?:worth|important) (?:to note|noting)|needless to say|in today's (?:rapidly|fast)[- ]evolving)\b/gi],
  ["EN: significance inflation", /\b(?:pivotal moment|groundbreaking|paradigm shift|serves as a (?:testament|foundation)|game[- ]changer)\b/gi],
  ["EN: vague copula / role", /\b(?:plays a (?:crucial|pivotal|vital|key) role|underscores? the importance|highlights? the (?:importance|significance))\b/gi],
  ["EN: AI cliché / residue", /\b(?:here is a breakdown|great question|let's delve into|delve (?:deep|into))\b/gi],
  ["EN: hedging/filler adverb", /\b(?:undeniably|crucially|fundamentally|remarkably|arguably)\b/gi]
];
function kalipOlcumu(cumleler) {
  const metin = cumleler.join(" ");
  const sayim = KALIPLAR.map(([ad, re]) => [ad, (metin.match(re) || []).length]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const maktadir = (metin.match(/\S+(m[ae]ktedir|maktadır)\b/gi) || []).length;
  // ardışık cümlelerin aynı kelimeyle başlaması
  let tekrar = 0; const ornek = [];
  for (let i = 1; i < cumleler.length; i++) {
    const a = cumleler[i - 1].split(" ")[0].toLocaleLowerCase("tr"), b = cumleler[i].split(" ")[0].toLocaleLowerCase("tr");
    if (a === b && a.length > 1) { tekrar++; if (ornek.length < 5) ornek.push(`"${cumleler[i].split(" ").slice(0, 6).join(" ")}…"`); }
  }
  if (!sayim.length && maktadir < 5 && !tekrar) return "";
  return `\n[Otomatik kalıp ölçümü] ` +
    (sayim.length ? "Kalıp ifadeler: " + sayim.map(x => `"${x[0]}" ×${x[1]}`).join(", ") + ". " : "") +
    `-mektedir/-maktadır ile biten fiil: ${maktadir} (${(maktadir / cumleler.length).toFixed(2)}/cümle). ` +
    (tekrar ? `Aynı kelimeyle başlayan ardışık cümle çifti: ${tekrar} (ör. ${ornek.join("; ")}).` : "");
}
function aktifTezBaglami() {
  const t = oturum.aktifTez;
  if (!t) return tezProfili();
  let bl = ""; try { bl = bolumListesiMetni(t.yol); } catch { return ""; }
  return tezProfili() + `\n\nÜZERİNDE ÇALIŞILAN TEZ: ${t.yol}\nTez haritası (ekibin çıkardığı özet):\n${String(t.harita).slice(0, 10000)}\n\nTezin bölümleri (bolum_oku ile okunur):\n${bl}`;
}

// devam: { mesajlar, adim, kaydet(mesajlar, adim) } — yeniden başlatmada görev kaldığı adımdan sürer
function ilerleme(asama, yuzde) { yay("ilerleme", { asama, yuzde }); }
async function sinirliParalel(ogeler, limit, fn) {
  const sonuc = new Array(ogeler.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, ogeler.length) }, async () => {
    while (i < ogeler.length) { const k = i++; sonuc[k] = await fn(ogeler[k], k); }
  }));
  return sonuc;
}

const INLINE_TEK_DOSYA_SINIRI = 65000;
const ON_YUKLEME_SINIRI = 130000;
const MESAJ_BAGLAM_SINIRI = 175000;
const aktifTamOzetler = new Map();

function metinYogunOzet(metin, tavan) {
  const t = String(metin || "").trim();
  if (t.length <= tavan) return t;
  const bas = Math.max(400, Math.floor(tavan * 0.68));
  const son = Math.max(250, tavan - bas - 80);
  return t.slice(0, bas) + "\n…(orta kısım bağlam sınırı nedeniyle özetlendi; tam alıntı için bolum_oku)…\n" + t.slice(-son);
}

function hedefDosyalariSec(gorev, oncelikliYollar = [], secenek = {}) {
  const { ekMetin = "", tumAktif = true, ekBlokSet = null } = secenek;
  const tum = dosyaListesi();
  const ekSet = new Set((oncelikliYollar || []).map(x => String(x || "").replace(/\\/g, "/")));
  const secilen = [], gorulen = new Set();
  const ekle = y => { if (!y || gorulen.has(y) || (ekBlokSet && ekBlokSet.has(y))) return; gorulen.add(y); secilen.push(y); };
  // 1) Sohbete/mesaja doğrudan eklenen öncelikli dosyalar (sayı sınırı yok)
  for (const d of tum) if (ekSet.has(d.yol)) ekle(d.yol);
  // 2) Görev ya da yazar mesajında adı geçen dosyalar
  const kontrolMetni = String(gorev || "") + "\n" + String(ekMetin || "");
  for (const d of tum) {
    if (ekSet.has(d.yol)) continue;
    const ad = path.basename(d.yol);
    if (kontrolMetni.includes(d.yol) || (ad.length > 4 && kontrolMetni.includes(ad))) ekle(d.yol);
  }
  // 3) Yazarın aktif çalışma klasöründeki (kaynaklar/, taslak/, notlarim/, tez-profili.md) tüm dosyalar — Kerem ve tüm asistanlar hepsine erişebilir
  if (tumAktif !== false) {
    for (const d of tum) {
      if (d.yol.startsWith("notlar/") || d.yol.startsWith("word/")) continue;
      ekle(d.yol);
    }
  }
  return secilen;
}

async function tamDosyaOzetiHazirla(goreli) {
  const norm = String(goreli || "").replace(/\\/g, "/");
  if (aktifTamOzetler.has(norm)) return aktifTamOzetler.get(norm);
  const pIs = (async () => {
    const p = guvenliYol(norm);
    if (/\.pdf$/i.test(norm)) await pdfHazirlaGoreli(norm);
    const st = fs.statSync(p);
    const anahtar = norm + "@" + st.mtimeMs + "@" + st.size;
    const ham = dosyaMetni(norm);
    if (ham.length <= 28000) {
      return { yol: norm, ham, ozet: ham, karakter: ham.length, bolumSayisi: 1, tamMetinMi: true };
    }
    const cacheYol = tamOnbellekYolu(norm);
    try {
      const onb = JSON.parse(fs.readFileSync(cacheYol, "utf8"));
      if (onb && onb.anahtar === anahtar && typeof onb.ozet === "string" && onb.ozet.trim()) {
        return Object.assign({ ham }, onb);
      }
    } catch {}
    const bl = bolumle(norm);
    let parcalar;
    if (AYAR.mock) {
      parcalar = bl.map(b => `## Bölüm ${b.no}: ${b.baslik}\n- Özet: ${b.metin.replace(/\s+/g, " ").trim().slice(0, 500)}`);
    } else if (!AYAR.apiKey) {
      parcalar = bl.map(b => `## Bölüm ${b.no}: ${b.baslik}\n${metinYogunOzet(b.metin, 1500)}`);
    } else {
      const havuz = AYAR.ozetModelleri;
      parcalar = await sinirliParalel(bl, havuz.length * AYAR.modelEsZamanli, async (b, i) => {
        const model = havuz[i % havuz.length];
        try {
          const resp = await llm(model, [
            { role: "system", content: "Bir akademik dosyanın tek bölümünü eksiksiz okuyup yoğun yapılandırılmış not çıkaran titiz bir araştırmacısın. Yalnızca metinde olanı aktar, uydurma yapma. Tüm ana bulguları, sayıları, örneklem/yöntem ayrıntılarını, tabloları, atıfları (yazar-yıl, DOI) ve sonuçları koru. Doğrudan Markdown maddeleri yaz." },
            { role: "user", content: `Dosya: ${norm}\nBölüm ${b.no}/${bl.length}: ${b.baslik}\n\nMetin:\n"""\n${b.metin}\n"""\n\nBu bölümü atlamadan eksiksiz çıkarım yap.` }
          ], { tur: "dosyaozet", yol: norm, no: b.no, toplam: bl.length, baslik: b.baslik });
          const j = jsonCoz(resp);
          const ic = (resp && !(j && j.eylem)) ? resp.trim() : metinYogunOzet(b.metin, 1500);
          return `## Bölüm ${b.no}: ${b.baslik}\n${ic}`;
        } catch {
          return `## Bölüm ${b.no}: ${b.baslik}\n${metinYogunOzet(b.metin, 1500)}`;
        }
      });
    }
    const ozet = `[Tam okuma çıkarımı: ${norm} · ${ham.length} karakter · ${bl.length} bölüm (baştan sona)]\n\n` + parcalar.join("\n\n");
    const kayit = { anahtar, yol: norm, karakter: ham.length, bolumSayisi: bl.length, ozet, tamMetinMi: false, zaman: Date.now() };
    try { fs.mkdirSync(TAM_ONBELLEK, { recursive: true }); fs.writeFileSync(cacheYol, JSON.stringify(kayit)); } catch {}
    return Object.assign({ ham }, kayit);
  })().finally(() => { if (aktifTamOzetler.get(norm) === pIs) aktifTamOzetler.delete(norm); });
  aktifTamOzetler.set(norm, pIs);
  return pIs;
}

async function dosyalariToplucaHazirla(yollar, onIlerleme, sinirBilgi = null) {
  const temiz = [...new Set((yollar || []).filter(Boolean))];
  if (!temiz.length) return [];
  const pdfler = temiz.filter(y => /\.pdf$/i.test(y));
  if (pdfler.length) {
    let biten = 0;
    await sinirliParalel(pdfler, 2, async y => {
      try { await pdfHazirlaGoreli(y); } catch {}
      biten++;
      if (onIlerleme) onIlerleme(`PDF dosyaları hazırlanıyor (${biten}/${pdfler.length})…`, 5 + Math.round((biten / pdfler.length) * 20));
    });
  }
  const tekEsik = (sinirBilgi && sinirBilgi.tekSinir) || INLINE_TEK_DOSYA_SINIRI;
  const toplamEsik = Math.max(115000, ((sinirBilgi && sinirBilgi.onYukleme) || ON_YUKLEME_SINIRI) - 15000);
  let toplamHam = 0;
  const uzunlar = [];
  for (const y of temiz) {
    try {
      const len = dosyaMetni(y).length;
      toplamHam += len;
      if (len > tekEsik) uzunlar.push(y);
    } catch {}
  }
  const ozetlenecek = toplamHam > toplamEsik ? temiz : uzunlar;
  if (ozetlenecek.length) {
    let obiten = 0;
    await sinirliParalel(ozetlenecek, 2, async y => {
      try { await tamDosyaOzetiHazirla(y); } catch {}
      obiten++;
      if (onIlerleme) onIlerleme(`Tüm dosyalar bölüm bölüm okunuyor (${obiten}/${ozetlenecek.length})…`, 25 + Math.round((obiten / ozetlenecek.length) * 25));
    });
  }
  return temiz;
}

async function onYukleme(ajan, gorev, ekBloklar, oncelikliYollar, secenek = {}) {
  const mb = modelBilgi(ajanModeli(ajan));
  const tekSinir = mb.tekSinir || INLINE_TEK_DOSYA_SINIRI;
  const bloklar = [], okunan = [];
  let toplam = 0;
  const ekHam = (ekBloklar || []).reduce((t, b) => t + b.metin.length, 0);
  const sinir = Math.min(mb.maxOnYukleme || 180000, Math.max(mb.onYukleme || ON_YUKLEME_SINIRI, ekHam + 25000));
  const ekOkunanKokler = new Set();
  for (const b of ekBloklar || []) {
    if (toplam + b.metin.length > sinir) continue;
    toplam += b.metin.length; okunan.push(b.anahtar);
    ekOkunanKokler.add(String(b.anahtar || "").split("#")[0]);
    const olcum = ajan.id === "editor" ? cumleOlcumu(b.metin) : "";
    bloklar.push(`### ${b.baslik}\n"""\n${b.metin}\n"""${olcum}`);
  }
  const hedefler = hedefDosyalariSec(gorev, oncelikliYollar, { ekMetin: secenek.gorevYazarMetni || "", tumAktif: secenek.tumAktif !== false, ekBlokSet: ekOkunanKokler })
    .filter(y => !okunan.includes(y));
  if (!hedefler.length) {
    return { metin: bloklar.length ? "\n\nÖNCEDEN OKUNAN DOSYALAR (tekrar okuma):\n" + bloklar.join("\n\n") : "", okunan };
  }
  await dosyalariToplucaHazirla(hedefler, null, mb);
  const ogeler = [];
  for (const y of hedefler) {
    try {
      const ham = dosyaMetni(y);
      const olcum = ajan.id === "editor" ? cumleOlcumu(ham) : "";
      ogeler.push({ yol: y, ham, olcum, ozet: null, gosterilen: ham, tamMetinMi: ham.length <= tekSinir, blList: ham.length > 35000 ? bolumListesiMetni(y) : "" });
    } catch {}
  }
  const kalan = Math.max(20000, sinir - toplam);
  const hamToplam = ogeler.reduce((s, o) => s + o.ham.length + o.olcum.length, 0);
  const hepsiSigar = hamToplam <= kalan && ogeler.every(o => o.ham.length <= tekSinir);
  if (!hepsiSigar && ogeler.length) {
    for (const o of ogeler) {
      if (o.ham.length <= 28000) { o.ozet = o.ham; o.gosterilen = o.ham; o.tamMetinMi = true; continue; }
      try { const td = await tamDosyaOzetiHazirla(o.yol); o.ozet = td.ozet; } catch { o.ozet = metinYogunOzet(o.ham, 12000); }
      o.gosterilen = o.ozet; o.tamMetinMi = false;
    }
    const toplamOzet = ogeler.reduce((s, o) => s + o.gosterilen.length + (o.tamMetinMi ? o.olcum.length : 0), 0);
    if (toplamOzet > kalan) {
      const kisiBasi = Math.max(2000, Math.floor((kalan - 300 * ogeler.length) / ogeler.length));
      for (const o of ogeler) {
        if (o.gosterilen.length > kisiBasi) { o.gosterilen = metinYogunOzet(o.gosterilen, kisiBasi); o.tamMetinMi = false; }
      }
    }
    let kullanilan = ogeler.reduce((s, o) => s + o.gosterilen.length + (o.tamMetinMi ? o.olcum.length : 0) + (o.blList ? o.blList.length + 80 : 0), 0);
    for (const o of ogeler) {
      if (o.tamMetinMi || o.ham.length > tekSinir) continue;
      const fark = (o.ham.length + o.olcum.length) - o.gosterilen.length;
      if (fark <= 0 || kullanilan + fark <= kalan) {
        o.gosterilen = o.ham; o.tamMetinMi = true; kullanilan += Math.max(0, fark);
      }
    }
  }
  for (const o of ogeler) {
    okunan.push(o.yol);
    if (o.tamMetinMi) {
      bloklar.push(`### ${o.yol}\n"""\n${o.gosterilen}\n"""${o.olcum}`);
    } else {
      const bolumNot = o.blList ? `\nBölümler:\n${o.blList}` : "";
      bloklar.push(`### ${o.yol} (tüm belge bölüm bölüm çıkarım · ham metin ${o.ham.length} karakter; birebir satır/alıntı gerekirse bolum_oku kullanın)${bolumNot}\n"""\n${o.gosterilen}\n"""${o.olcum}`);
    }
  }
  return { metin: bloklar.length ? `\n\nÖNCEDEN OKUNAN DOSYALAR (${bloklar.length} dosya — sayı sınırı olmadan hepsi eksiksiz eklendi; gerekmedikçe tekrar dosya_oku yapma):\n` + bloklar.join("\n\n") : "", okunan };
}

function mesajBaglamBuda(mesajlar, baglamSiniri = MESAJ_BAGLAM_SINIRI) {
  let toplam = mesajlar.reduce((s, m) => s + (typeof m.content === "string" ? m.content.length : 1000), 0);
  if (toplam <= baglamSiniri) return;
  for (let mi = 2; mi < mesajlar.length - 2 && toplam > baglamSiniri - 15000; mi++) {
    const m = mesajlar[mi];
    if (m && m.role === "user" && typeof m.content === "string" && (m.content.startsWith("Dosya içeriği (") || m.content.startsWith("Bölüm ")) && m.content.length > 8500) {
      const kisaltilmis = metinYogunOzet(m.content, 6500);
      toplam -= (m.content.length - kisaltilmis.length);
      mesajlar[mi] = { role: "user", content: kisaltilmis };
    }
  }
}

async function ajanCalistir(ajan, gorev, baglam, maxAdim, devam, ekBloklar, zorunluNot, oncelikliYollar, secenek = {}) {
  const liste = dosyaListesi();
  const dosyalar = ajanDosyaSatirlari(oncelikliYollar);
  const kullanilanModel = ajanModeli(ajan);
  const mb = modelBilgi(kullanilanModel);
  const on = devam && devam.mesajlar && devam.mesajlar.length
    ? { metin: "", okunan: [] }
    : await onYukleme(ajan, gorev, ekBloklar, oncelikliYollar, secenek);
  for (const y of on.okunan) gunluk(ajan.id, null, "📖 " + y + " okundu");
  const mesajlar = devam && devam.mesajlar && devam.mesajlar.length ? devam.mesajlar : [
    { role: "system", content: sistemi(ajan) + "\n" + ARAC_ACIKLAMA },
    { role: "user", content: `Koordinatörden görev: ${gorev}\n\nYazarla son konuşma özeti:\n${baglam}\n\nÇalışma klasöründeki dosyalar:\n${dosyalar}${aktifTezBaglami()}${on.metin}` }
  ];
  const kaydetAdim = a => { if (devam && devam.kaydet) devam.kaydet(mesajlar, a); };
  durum(ajan.id, "dusunuyor", devam && devam.adim ? `Kaldığım yerden devam ediyorum (adım ${devam.adim + 1})` : "Görevi inceliyorum…");
  const okunan = new Set(on.okunan);
  if (on.okunan.length) durum(ajan.id, "okuyor", on.okunan.length > 1 ? `${on.okunan.length} dosyayı okuyorum` : "Dosyayı okuyorum", on.okunan.some(y => y.startsWith("kaynaklar")) ? "kutuphane" : "masa");
  const adimSiniri = maxAdim || Math.max(AYAR.maxAdim, Math.min(45, liste.length + 12));
  for (let adim = (devam && devam.adim) || 0; adim < adimSiniri; adim++) {
    kaydetAdim(adim);
    const ham = await llm(kullanilanModel, mesajlar, { tur: "ajan", ajan: ajan.id, adim, okunan: [...okunan] });
    mesajlar.push({ role: "assistant", content: ham });
    const k = jsonCoz(ham);
    if (!k) { mesajlar.push({ role: "user", content: "Yanıtın geçerli JSON değildi. Yalnızca istenen JSON nesnesini döndür." }); continue; }
    const kisa = k.durum || "";
    if (k.eylem === "dosya_oku") {
      const yol = yolBul(k.yol);
      const kaynakMi = String(yol || "").startsWith("kaynaklar");
      durum(ajan.id, "okuyor", kisa || "Okuyorum: " + yol, kaynakMi ? "kutuphane" : "masa");
      let sonuc;
      try {
        await pdfHazirlaGoreli(yol);
        sonuc = dosyaMetni(yol); okunan.add(yol);
        if (sonuc.length > (mb.tekSinir || INLINE_TEK_DOSYA_SINIRI)) {
          let tdOzet = "";
          try { tdOzet = (await tamDosyaOzetiHazirla(yol)).ozet; } catch { tdOzet = metinYogunOzet(sonuc, 32000); }
          sonuc = `${tdOzet}\n\n(Tam ham metin ${sonuc.length} karakter; birebir satır/bölüm için bolum_oku ile okuyun. Bölümler:\n${bolumListesiMetni(yol)})`;
        }
      } catch (e) { sonuc = "HATA: " + e.message; }
      gunluk(ajan.id, null, "📖 " + yol + " okundu");
      mesajBaglamBuda(mesajlar, mb.baglam);
      const olcum = ajan.id === "editor" && !String(sonuc).startsWith("HATA") ? cumleOlcumu(sonuc) : "";
      mesajlar.push({ role: "user", content: `Dosya içeriği (${yol}):\n"""\n${sonuc}\n"""${olcum}` });
    } else if (k.eylem === "bolum_oku") {
      const yol = yolBul(k.yol);
      let sonuc, b;
      try {
        await pdfHazirlaGoreli(yol);
        const listeBolum = bolumle(yol); b = listeBolum.find(x => x.no === Number(k.bolum));
        sonuc = b ? b.metin : "HATA: böyle bir bölüm yok. Bölümler:\n" + bolumListesiMetni(yol);
        okunan.add(yol + "#" + k.bolum);
      } catch (e) { sonuc = "HATA: " + e.message; }
      durum(ajan.id, "okuyor", kisa || ("Bölüm " + k.bolum + " okunuyor"));
      gunluk(ajan.id, null, `📖 ${yol} → bölüm ${k.bolum}${b ? " (" + b.baslik + ")" : ""}`);
      mesajBaglamBuda(mesajlar, mb.baglam);
      const olcum = ajan.id === "editor" && b ? cumleOlcumu(sonuc) : "";
      mesajlar.push({ role: "user", content: `Bölüm ${k.bolum}${b ? " — " + b.baslik : ""} (${yol}):\n"""\n${sonuc}\n"""${olcum}` });
    } else if (k.eylem === "zotero_oku") {
      durum(ajan.id, "okuyor", kisa || "Zotero kütüphanesi taranıyor", "kutuphane");
      let sonuc;
      try {
        if (AYAR.mock) {
          const mockKayit = [
            { anahtar: "yilmaz2025clavien", baslik: "Clinical outcomes using Clavien-Dindo grading", yazarlar: ["Ahmet Yılmaz"], yil: 2025, dergi: "Annals of Surgery", doi: "10.1000/zotero-mock-1" },
            { anahtar: "kaya2024care", baslik: "Adherence to CARE guidelines in surgical case series", yazarlar: ["Mehmet Kaya"], yil: 2024, dergi: "World Journal of Surgery", doi: "10.1000/zotero-mock-2" }
          ];
          sonuc = "Zotero açık (Deneme modu). Koleksiyonlar: Tez Kaynaklarım (4), Cerrahi Literatür (2).\n\n" +
            ZOTERO.zoteroMarkdown("Zotero Deneme", mockKayit, AYAR.atifStili);
        } else {
          const dur = await ZOTERO.yerelDurum();
          if (!dur.acik) {
            sonuc = "Zotero masaüstü uygulaması şu an açık değil (127.0.0.1:23119). Açık olsa koleksiyonları okuyabilirim; alternatif olarak kullanıcı Zotero'dan .bib veya .ris dışa aktarıp kaynaklar/ klasörüne bırakabilir.";
          } else if (!dur.yerelApiIzin) {
            sonuc = `Zotero açık (${dur.surum || "masaüstü"}) fakat yerel API izni kapalı: Zotero → Düzenle → Ayarlar → Gelişmiş altından yerel API iznini açmalı veya koleksiyonu .bib/.ris olarak dışa aktarıp kaynaklar/ klasörüne koymalıdır.`;
          } else {
            const kolListesi = (dur.koleksiyonlar || []).map(c => `- ${c.ad} (anahtar: ${c.key}, ${c.sayi} kayıt)`).join("\n") || "(yok)";
            let seciliKey = "";
            if (k.koleksiyon) {
              const aranan = String(k.koleksiyon).trim().toLocaleLowerCase("tr-TR");
              const es = (dur.koleksiyonlar || []).find(c => c.key === k.koleksiyon || c.ad.toLocaleLowerCase("tr-TR").includes(aranan));
              seciliKey = es ? es.key : String(k.koleksiyon);
            }
            const kayitlar = await ZOTERO.yerelOku({ koleksiyon: seciliKey, sorgu: k.sorgu || "", limit: 35, stil: AYAR.atifStili });
            let kaydetNot = "";
            if (kayitlar.length && k.kaydet !== false) {
              const slug = sadeAd(String(k.koleksiyon || k.sorgu || "kutuphane")).slice(0, 40) || "kutuphane";
              let zYol = `kaynaklar/zotero-${slug}.md`;
              for (let zi = 2; fs.existsSync(guvenliYol(zYol)); zi++) zYol = `kaynaklar/zotero-${slug}-${zi}.md`;
              const zp = guvenliYol(zYol); fs.mkdirSync(path.dirname(zp), { recursive: true });
              fs.writeFileSync(zp, ZOTERO.zoteroMarkdown(k.koleksiyon || k.sorgu || "Zotero Kütüphanesi", kayitlar, AYAR.atifStili));
              yay("dosyalar", dosyaListesi());
              kaydetNot = `\nKaydedilen dosya: ${zYol}`;
            }
            sonuc = `Zotero sürüm: ${dur.surum || "7+"}\nKoleksiyonlar:\n${kolListesi}${kaydetNot}\n\nBulunan kayıt sayısı: ${kayitlar.length}\n\n` +
              (kayitlar.length ? ZOTERO.zoteroMarkdown(k.koleksiyon || k.sorgu || "Zotero", kayitlar, AYAR.atifStili).slice(0, 24000) : "(Bu koleksiyon veya sorguda kayıt bulunamadı.)");
          }
        }
      } catch (e) { sonuc = "Zotero okuma hatası: " + e.message; }
      gunluk(ajan.id, null, `📚 Zotero kütüphanesi kontrol edildi`);
      mesajlar.push({ role: "user", content: `Zotero sonucu:\n${sonuc}` });
    } else if (k.eylem === "literatur_ara") {
      durum(ajan.id, "okuyor", kisa || "Literatür taranıyor", "kutuphane");
      let sonuc;
      try {
        if (AYAR.mock) {
          sonuc = JSON.stringify({ sorgu: k.sorgu, toplam: 1, sonuclar: [{ baslik: "Deneme tarama sonucu: " + k.sorgu, yil: 2025, doi: "10.0000/mock", kunye: "Yazar, A. (2025). Deneme makalesi. *Deneme Dergisi*. https://doi.org/10.0000/mock" }] });
        } else {
          const r = await TARAMA.literaturAra({ sorgu: k.sorgu, kaynaklar: k.kaynaklar, yilBas: k.yil_bas, limit: 6, stil: AYAR.atifStili });
          sonuc = r.sonuclar.map((x, i) => `${i + 1}. ${x.kunye}\n   Kaynaklar: ${x.kaynaklar.join(", ")}${x.alintiSayisi != null ? " · Atıf: " + x.alintiSayisi : ""}${x.ozet ? "\n   Özet: " + x.ozet.slice(0, 350) : ""}`).join("\n\n") || "Sonuç bulunamadı.";
        }
      } catch (e) { sonuc = "HATA: " + e.message; }
      gunluk(ajan.id, null, `🔎 Literatür tarandı: ${String(k.sorgu || "").slice(0, 80)}`);
      mesajlar.push({ role: "user", content: `Literatür tarama sonucu (${k.sorgu}):\n${sonuc}` });
    } else if (k.eylem === "kunye_dogrula") {
      durum(ajan.id, "okuyor", kisa || "Künye doğrulanıyor", "kutuphane");
      let sonuc;
      try {
        if (AYAR.mock) sonuc = "Durum: dogrulandi (deneme modu)";
        else {
          const d = await TARAMA.kunyeDogrula(k.kunye, AYAR.atifStili);
          sonuc = `Durum: ${d.durum} — ${d.mesaj}\n` + d.eslesenler.map((x, i) => `${i + 1}. ${x.kunye}`).join("\n");
        }
      } catch (e) { sonuc = "HATA: " + e.message; }
      gunluk(ajan.id, null, `✓ Künye denetimi: ${String(k.kunye || "").slice(0, 70)}`);
      mesajlar.push({ role: "user", content: `Künye doğrulama sonucu:\n${sonuc}` });
    } else if (k.eylem === "not_yaz") {
      durum(ajan.id, "yaziyor", kisa || "Not yazıyorum");
      let yol = String(k.yol || `notlar/${ajan.id}.md`);
      if (!yol.startsWith("notlar/")) yol = "notlar/" + path.basename(yol);
      if (!/\.md$/i.test(yol)) yol += ".md";
      const p = guvenliYol(yol);
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, `<!-- ${ajan.ad} (${ajan.unvan}) — ${new Date().toLocaleString("tr-TR")} -->\n\n` + (k.icerik || ""));
      gunluk(ajan.id, null, "📝 " + yol + " kaydedildi");
      yay("dosyalar", dosyaListesi());
      mesajlar.push({ role: "user", content: `${yol} kaydedildi. Devam et ya da bitir.` });
    } else {
      durum(ajan.id, "yaziyor", kisa || "Raporu hazırlıyorum");
      if (k.not_icerik) { // not + rapor tek adımda
        let yol = String(zorunluNot || k.not_yol || `notlar/${ajan.id}.md`);
        if (!yol.startsWith("notlar/")) yol = "notlar/" + path.basename(yol);
        if (!/\.md$/i.test(yol)) yol += ".md";
        try {
          const p = guvenliYol(yol); fs.mkdirSync(path.dirname(p), { recursive: true });
          fs.writeFileSync(p, `<!-- ${ajan.ad} (${ajan.unvan}) — ${new Date().toLocaleString("tr-TR")} -->\n\n` + k.not_icerik);
          gunluk(ajan.id, null, "📝 " + yol + " kaydedildi"); yay("dosyalar", dosyaListesi());
          return (k.icerik || ham) + (String(k.icerik || "").includes(yol) ? "" : `\n\n(Ayrıntılı not: ${yol})`);
        } catch {}
      }
      return k.icerik || ham;
    }
    if (kisa) durum(ajan.id, durumlar[ajan.id].durum, kisa, durumlar[ajan.id].yer);
  }
  mesajlar.push({ role: "user", content: "Adım sınırına geldin. Şimdi eylem=bitir ile raporunu ver." });
  const son = jsonCoz(await llm(ajan.model, mesajlar, { tur: "ajan", ajan: ajan.id, adim: 99 }));
  return (son && son.icerik) || "Rapor üretilemedi.";
}

// ---------- Koordinatör ----------
const KOORD = AJANLAR.find(a => a.id === "koordinator");
const EKIP = AJANLAR.filter(a => a.id !== "koordinator" && !a.harici);
let mesgul = false; const kuyruk = [];

function baglamOzeti() {
  const ad = m => m.rol === "yazar" ? "Yazar" : m.rol === "claude" ? "Claude" : m.rol === "koordinator" ? "Defne" : m.rol === "gorev" ? `Claude → ${(AJANLAR.find(a => a.id === m.kime) || {}).ad || m.kime} (görev)` : ((AJANLAR.find(a => a.id === m.kimden) || {}).ad || m.kimden) + " (rapor)";
  return oturum.gecmis.slice(-8).map(m => ad(m) + ": " + m.metin.slice(0, 600)).join("\n");
}

async function yazarMesaji(metin, secenek = {}) {
  oturum.gecmis.push({ rol: "yazar", metin, t: Date.now() }); kaydet();
  yay("sohbet", oturum.gecmis[oturum.gecmis.length - 1]);
  gunluk("yazar", "koordinator", metin);
  if (mesgul) { kuyruk.push({ metin, secenek }); return; } // çalışma bitince tek turda ele alınır
  await isBaslat(() => isle(secenek));
}

function wordIstendiMi(metin, secenek) {
  if (secenek && secenek.word === true) return true;
  if (secenek && secenek.word === false) return false;
  const s = sadeAd(metin).replace(/-/g, " ");
  return /\b(word|docx)\b/.test(s) || (secenek && Array.isArray(secenek.dosyalar) && secenek.dosyalar.length > 0);
}

async function isle(secenek = {}) {
  // Yazar açıkça "planı metne dök" / "taslağı yaz" dediyse Defne'ye sorulmadan Kerem'in taslak işi başlar
  const sonYazar = [...oturum.gecmis].reverse().find(m => m.rol === "yazar");
  if (sonYazar && taslakIstegiMi(sonYazar.metin)) return taslakYaz(sonYazar.metin);
  isAta("koordinator", "Yazarın mesajını ele alıyor", true);
  durum("koordinator", "dusunuyor", "Mesajı değerlendiriyorum…");
  const ekipListesi = EKIP.map(a => `- ${a.id}: ${a.ad} (${a.unvan})`).join("\n");
  const plan = jsonCoz(await llm(ajanModeli(KOORD), [
    { role: "system", content: sistemi(KOORD) + `
Ekip:
${ekipListesi}
Yalnızca şu JSON'u döndür:
{"yanit": "Ekibe iş gerekmiyorsa yazara doğrudan yanıtın (gerekiyorsa boş bırak)",
 "gorevler": [{"ajan": "ekip id", "gorev": "o kişiye net, tek cümlelik görev; hangi dosyaya bakacağını belirt"}]}
Kerem (literatur, ~1M bağlam) ve Bora (sentez, amiral gemisi akıl yürütme glm-5.3) çoklu kaynak/PDF yükünü paylaşabilir ve derin sentez yapabilir; Deniz (gorsel, qwen3-vl-30b) taranmış PDF, tablo, şekil ve sayısal bulguları inceler; Selin (yontem), Murat (hakem), Elif (editor), Can (apa) kendi alanlarında çalışır; Kerem ve Can açık Zotero kütüphanesini 'zotero_oku' ile doğrudan tarayabilir. Sayı sınırı yoktur: çalışma klasöründeki ve mesajla eklenen TÜM aktif dosya/PDF'ler ekibin tamamı tarafından eksiksiz okunabilir. Dosyalar en yeniden eskiye sıralıdır; kullanıcı yeni bir dosya yüklediyse veya mesajına eklediyse (MESAJLA EKLENDİ / EN YENİ) eski dosyalar yerine daima en yeni dosyanın yolunu göreve yaz. Selamlaşma, kısa soru ya da netleştirme gereken durumlarda görev verme, yazara soru sor. En fazla ${EKIP.length} görev ver.
Yazar notlarını ya da kaynaklarını paragraflara dökmekte yardım isterse (paragraf planı, sentez tablosu, notlarımı düzenle) görevi literatur'e (Kerem) ver ve göreve "SENTEZ VE PARAGRAF PLANI GÖREVİ" ile başla. Ekip kendiliğinden yazar adına paragraf ya da bölüm metni yazmaz. Tek istisna: yazar bir paragraf planı çıkardıktan sonra açıkça "planı metne dök" ya da "taslağı yaz" yazarsa sistem Kerem'e taslak görevini kendisi verir; sen "PLANI TASLAĞA DÖKME GÖREVİ" verme. Yazar metin isterse ama bu ifadeleri kullanmadıysa, önce paragraf planı çıkarmasını, sonra "planı metne dök" yazmasını söyle.` },
    { role: "user", content: `Konuşma:\n${baglamOzeti()}\n\nÇalışma klasörü dosyaları (en yeniden eskiye):\n${ajanDosyaSatirlari(secenek.dosyalar)}${aktifTezBaglami()}` }
  ], { tur: "plan" })) || { yanit: "Mesajınızı tam anlayamadım, biraz daha açar mısınız?", gorevler: [] };

  const gorevler = (plan.gorevler || []).filter(g => EKIP.some(a => a.id === g.ajan) && !/TASLA[ĞG]A D[ÖO]KME/i.test(String(g.gorev || ""))).slice(0, EKIP.length);
  if (!gorevler.length) {
    const y = plan.yanit || "Nasıl yardımcı olabilirim?";
    let wordYol = null;
    if (wordIstendiMi(sonYazar && sonYazar.metin, secenek)) {
      try { wordYol = wordCiktiOlustur("yanit", y, null, true); } catch {}
    }
    return koordinatorYanit(y, wordYol ? { wordYol } : null);
  }

  durum("koordinator", "toplanti", "Ekibi topluyorum");
  isAta("koordinator", `${gorevler.length} kişilik ekip işini yönetiyor`, true);
  for (const g of gorevler) { gunluk("koordinator", g.ajan, g.gorev); isAta(g.ajan, g.gorev, true); durum(g.ajan, "toplanti", "Görev alıyorum"); }

  const yazarMetni = (sonYazar && sonYazar.metin) || "";
  const takimDosyalari = hedefDosyalariSec(gorevler.map(g => g.gorev).join("\n"), secenek.dosyalar || [], { ekMetin: yazarMetni, tumAktif: true });
  if (takimDosyalari.length) {
    const ekipBilgi = gorevler.map(g => modelBilgi(ajanModeli(EKIP.find(a => a.id === g.ajan))));
    const minBilgi = {
      tekSinir: Math.min(...ekipBilgi.map(b => b.tekSinir || INLINE_TEK_DOSYA_SINIRI)),
      onYukleme: Math.min(...ekipBilgi.map(b => b.onYukleme || ON_YUKLEME_SINIRI))
    };
    await dosyalariToplucaHazirla(takimDosyalari, (m, y) => ilerleme(m, y), minBilgi);
    ilerleme("", 100);
  }
  const baglam = baglamOzeti();
  const sonuclar = await Promise.all(gorevler.map(async g => {
    const ajan = EKIP.find(a => a.id === g.ajan);
    try {
      const rapor = await ajanCalistir(ajan, g.gorev, baglam, undefined, undefined, undefined, undefined, secenek.dosyalar, { gorevYazarMetni: yazarMetni, tumAktif: true });
      durum(ajan.id, "konusuyor", "Raporu Defne'ye iletiyorum", "toplanti");
      gunluk(ajan.id, "koordinator", rapor);
      return { ajan, rapor };
    } catch (e) {
      durum(ajan.id, "bos", "Hata: " + e.message.slice(0, 50));
      gunluk(ajan.id, "koordinator", "HATA: " + e.message);
      return { ajan, rapor: "HATA: " + e.message };
    }
  }));

  durum("koordinator", "yaziyor", "Raporları birleştiriyorum");
  const ozet = await llm(ajanModeli(KOORD), [
    { role: "system", content: sistemi(KOORD) + `
Şimdi ekip raporlarını yazara aktaracaksın. Markdown kullan: kim ne buldu (kısa), en önemli 3-5 bulgu/öneri, kaydedilen notların dosya adları, ve sonunda yazara 1-3 soru ile bir sonraki somut adım. Yazar adına bölüm yazma.` },
    { role: "user", content: `Konuşma:\n${baglam}\n\nEkip raporları:\n` + sonuclar.map(s => `## ${s.ajan.ad} (${s.ajan.unvan})\n${s.rapor}`).join("\n\n") }
  ], { tur: "ozet" });
  for (const s of sonuclar) { isAta(s.ajan.id, ""); durum(s.ajan.id, "bos", ""); }

  let wordYol = null;
  if (secenek.word !== false) {
    try {
      const adIpucu = (secenek.dosyalar && secenek.dosyalar[0]) ? path.basename(secenek.dosyalar[0], path.extname(secenek.dosyalar[0])) : "calisma-raporu";
      const tamIcerik = ozet + "\n\n---\n\n# Ekip Ayrıntılı Raporları\n\n" + sonuclar.map(s => `## ${s.ajan.ad} (${s.ajan.unvan})\n\n${s.rapor}`).join("\n\n");
      wordYol = wordCiktiOlustur(adIpucu, tamIcerik, null, true);
    } catch {}
  }
  koordinatorYanit(ozet, wordYol ? { wordYol } : null);
}

// Panel sohbetine mesaj ekle (Claude çalışmaları yansıtılırken görev ve raporlar da buraya düşer)
function sohbeteEkle(m) {
  oturum.gecmis.push(Object.assign({ t: Date.now() }, m)); if (oturum.gecmis.length > 500) oturum.gecmis.shift(); kaydet();
  yay("sohbet", oturum.gecmis[oturum.gecmis.length - 1]);
}
function koordinatorYanit(metin, ek = null) {
  const m = Object.assign({ rol: "koordinator", metin, t: Date.now() }, ek || {});
  oturum.gecmis.push(m); kaydet();
  yay("sohbet", m);
  gunluk("koordinator", "yazar", metin.slice(0, 200));
  isAta("koordinator", "");
  durum("koordinator", "bos", "");
}
const bekle = ms => new Promise(r => setTimeout(r, ms));

// ---------- Tez analizi (anlama + geliştirme planı) ----------
function notYaz(yol, baslik, icerik) {
  const p = guvenliYol(yol); fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, `<!-- ${baslik} — ${new Date().toLocaleString("tr-TR")} -->\n\n` + icerik);
  yay("dosyalar", dosyaListesi());
}
function wordCiktiOlustur(adIpucu, markdown, ustBilgi = null, benzersiz = false) {
  const slug = sadeAd(adIpucu || "tez-ofisi-rapor").slice(0, 60) || "tez-ofisi-rapor";
  let yol = `word/${slug}.docx`;
  if (benzersiz) {
    for (let i = 2; fs.existsSync(guvenliYol(yol)); i++) yol = `word/${slug}-${i}.docx`;
  }
  DOCX.wordKaydet(guvenliYol(yol), markdown, ustBilgi || ("Tez Ofisi · " + new Date().toLocaleString("tr-TR")));
  yay("dosyalar", dosyaListesi());
  gunluk("koordinator", null, "📄 Word dosyası oluşturuldu: " + yol);
  return yol;
}

// Uzmanın işine yarayan bölümleri seçer (başlığa göre); model bunları ayrıca istemek için çağrı harcamaz
const UZMAN_BOLUMLERI = {
  yontem: /yöntem|gereç ve yöntem|hastalar ve yöntem|method|desen|örneklem|çalışma grubu|katılımc|olgu|veri toplama|veri analiz|araç|ölçek|deney|malzeme|tasarım süreci|etik/i,
  literatur: /kuram|literatür|genel bilgiler|alanyazın|ilgili (araştırma|çalışma)|kavramsal|tartışma|giriş|önceki çalışma|related work/i,
  sentez: /amaç|problem|kuram|tartışma|sonuç|bulgu|hipotez/i,
  apa: /kaynak|references|bibliography|giriş|tartışma/i,
  hakem: /amaç|problem|soru|hipotez|sonuç|tartışma|bulgu|olgu|özet|abstract/i,
  editor: /giriş|yöntem|gereç|sonuç|tartışma|özet/i,
  gorsel: /bulgu|tablo|şekil|grafik|ekler|sonuç|yöntem|gereç/i
};
function ilgiliBolumler(bolumler, ajanId, yol) {
  const re = UZMAN_BOLUMLERI[ajanId]; if (!re) return [];
  let secili = bolumler.filter(b => re.test(b.baslik));
  if (ajanId === "editor") secili = secili.slice(0, 3).map(b => ({ ...b, metin: b.metin.slice(0, 12000) })); // örneklem
  return secili.map(b => ({ baslik: `${yol} → bölüm ${b.no}: ${b.baslik}`, metin: b.metin, anahtar: yol + "#" + b.no }));
}

async function tezAnalizi(yol) {
  if (/\.pdf$/i.test(yol)) {
    ilerleme("PDF hazırlanıyor ve taranıyor…", 1);
    await pdfHazirlaGoreli(yol, { onIlerleme: (m, y) => ilerleme(m, Math.max(1, Math.min(4, Math.round(y / 25)))) });
  }
  const bolumler = bolumle(yol), n = bolumler.length;
  const ad = path.basename(yol, path.extname(yol));
  const toplam = bolumler.reduce((s, b) => s + b.uzunluk, 0);
  gunluk("koordinator", null, `📘 ${yol}: ${n} bölüm, ~${Math.round(toplam / 1000)}K karakter`);

  // 0) Toplantı
  isAta("koordinator", `Tez analizi: ${ad}`, true);
  durum("koordinator", "toplanti", "Tez analizi başlıyor!");
  for (const a of EKIP) { durum(a.id, "toplanti", "Tezi dağıtıyoruz"); gunluk("koordinator", a.id, `${ad} tezini birlikte okuyoruz`); }
  ilerleme("Ekip toplanıyor", 2);

  // 1) Bölüm bölüm okuma ve özet
  let biten = 0;
  // EVREN model başına 2 eşzamanlı istek verir: özetleri birkaç modele dağıtınca paralellik katlanır
  const havuz = AYAR.ozetModelleri;
  const ozetler = await sinirliParalel(bolumler, havuz.length * AYAR.modelEsZamanli, async (b, i) => {
    const ajan = EKIP[i % EKIP.length], ozetModeli = havuz[i % havuz.length];
    isAta(ajan.id, `Tezi okuyor: bölüm ${b.no}/${n}`, true);
    durum(ajan.id, "okuyor", `Bölüm ${b.no}/${n}: ${b.baslik.slice(0, 28)}`);
    const ozet = await llm(ozetModeli, [
      { role: "system", content: `Bir ${belgeAdi()} belgesinin tek bölümünü okuyup analitik özet çıkaran titiz bir araştırmacısın. Türkçe yaz. Uydurma; yalnızca metinde olanı aktar.` },
      { role: "user", content: `Tez: ${ad}\nBölüm ${b.no}/${n}: ${b.baslik}\n\nMetin:\n"""\n${b.metin}\n"""\n\nŞu başlıklarla kısa ve yoğun bir not çıkar:\n- Bu bölümde ne yapılıyor (2-3 cümle)\n- Temel iddialar / bulgular\n- Atıf yapılan önemli kaynaklar (yazar-yıl)\n- Kullanılan kavramlar, ölçekler, veriler\n- Dikkat çeken olası sorunlar (tutarsızlık, desteklenmeyen iddia, eksik)` }
    ], { tur: "bolumozet", no: b.no, baslik: b.baslik, ajan: ajan.id });
    biten++; ilerleme(`Tez okunuyor (${biten}/${n} bölüm)`, 5 + Math.round(biten / n * 40));
    durum(ajan.id, "yaziyor", `Bölüm ${b.no} notları alındı`);
    gunluk(ajan.id, "koordinator", `Bölüm ${b.no} (${b.baslik}) özetlendi`);
    return `## Bölüm ${b.no}: ${b.baslik}\n${ozet}`;
  });
  notYaz(`notlar/${ad}-bolum-ozetleri.md`, "Bölüm özetleri", ozetler.join("\n\n"));

  // 2) Tez haritası
  for (const a of EKIP) { isAta(a.id, ""); durum(a.id, "bos", ""); }
  durum("koordinator", "yaziyor", "Tez haritasını çıkarıyorum");
  ilerleme("Tez haritası çıkarılıyor", 50);
  const harita = await llm(ajanModeli(KOORD), [
    { role: "system", content: sistemi(KOORD) },
    { role: "user", content: `Aşağıda bir ${belgeAdi()} belgesinin bölüm bölüm özetleri var. Bu belgenin "haritasını" Markdown olarak çıkar. Ekip sonraki tüm çalışmalarda bu haritayı kullanacak, bu yüzden doğru ve yoğun ol:\n# Tez Haritası: (başlık/konu)\n## Araştırma problemi ve amacı\n## Araştırma soruları / hipotezler (metindeki haliyle)\n## Kuramsal çerçeve ve temel kavramlar\n## Yöntem (desen, katılımcılar, veri toplama araçları, analiz)\n## Temel bulgular\n## Sonuç ve öneriler\n## Bölüm yapısı (her bölüm 1 satır)\n## İlk izlenim: güçlü yanlar ve göze çarpan riskler\n\nÖzetler:\n${ozetler.join("\n\n").slice(0, 120000)}` }
  ], { tur: "harita" });
  notYaz(`notlar/${ad}-tez-haritasi.md`, "Tez haritası", harita);
  oturum.aktifTez = { yol, harita, t: Date.now() }; kaydet();
  yay("aktifTez", { yol });

  // 3) Uzman incelemeleri
  const gorevler = {
    hakem: `Belgeyi ${PROFIL.belge[AYAR.belgeTuru].degerlendirici} gözüyle bütün olarak değerlendir: problem-amaç-soru-yöntem-bulgu-sonuç tutarlılığı, desteklenmeyen iddialar, bulgu ile tartışma arasındaki bağ, eksik bölümler ve '${PROFIL.belge[AYAR.belgeTuru].soruBasligi}'.`,
    yontem: `Yöntem (ya da tasarım/uygulama) kısmını ayrıntılı incele: yaklaşımın sorulara ve amaca uygunluğu, örneklem/veri ya da deney düzeneği, ölçüm ve doğrulama, analiz, etik ve izinler, sınırlılıklar. Bu alanda öne çıkanlar: ${PROFIL.aile[AYAR.alanAilesi].yontem}.`,
    literatur: "Kuramsal çerçeve / ilgili çalışmalar kısmını incele: literatürün güncelliği ve kapsamı, eksik kalan önemli tartışmalar, ulusal-uluslararası denge, tartışma bölümünde literatürle ilişkilendirme düzeyi. kaynaklar/ klasöründe ilgili kaynak varsa karşılaştır; yeni kaynak önerisini 'aranacak konu' olarak ver.",
    sentez: "Belgedeki ana iddialar, bulgular ve kaynaklar/ klasöründeki çalışmalarla kuramsal argüman zincirini çapraz analiz et; çelişkileri, derin boşlukları ve güçlendirilmesi gereken sentez noktalarını çıkar.",
    editor: "Belgenin dil ve akademik üslubunu incele. Giriş, yöntem ve sonuç bölümlerinden örneklem al; tekrar eden dil sorunlarını kalıp olarak raporla (alıntı + açıklama + düzeltme yönü).",
    apa: `Metin içi atıflar ile kaynakça bölümünü karşılaştır; eksik/fazla kaynakları ve ${AYAR.atifStili} biçim hatalarını listele.`,
    gorsel: "Metindeki tablo, şekil, grafik ve sayısal bulguların metin içi anlatımla ve birim/istatistiklerle tutarlılığını denetle."
  };
  const ekip = EKIP.filter(a => gorevler[a.id]);
  const etiket = { hakem: "Belgenin bütünlüğünü inceliyor", yontem: "Yöntem bölümünü inceliyor", literatur: "Literatür ve kuramsal çerçeveyi inceliyor", sentez: "Derin sentez ve argümanları inceliyor", editor: "Dil ve akademik üslubu inceliyor", apa: "Atıf ve kaynakçayı denetliyor", gorsel: "Tablo ve görsel verileri inceliyor" };
  for (const a of ekip) isAta(a.id, etiket[a.id], true);
  let ub = 0;
  ilerleme("Uzmanlar inceliyor", 55);
  const raporlar = await Promise.all(ekip.map(async ajan => {
    const notYolu = `notlar/${ad}-gelistirme-${ajan.id}.md`;
    try {
      const r = await ajanCalistir(ajan, gorevler[ajan.id] + ` Ayrıntılı bulgularını ${notYolu} dosyasına yaz (bitir ile not_yol/not_icerik). Her madde için: yer (bölüm), sorun, neden önemli, yazarın yapabileceği. Metni yeniden yazma.`, baglamOzeti(), 12, null, ilgiliBolumler(bolumler, ajan.id, yol), undefined, undefined, { tumAktif: ajan.id === "literatur" || ajan.id === "apa" });
      if (!fs.existsSync(guvenliYol(notYolu))) notYaz(notYolu, `${ajan.ad} (${ajan.unvan})`, r);
      durum(ajan.id, "konusuyor", "Raporu Defne'ye iletiyorum", "toplanti");
      gunluk(ajan.id, "koordinator", r);
      return { ajan, rapor: r };
    } catch (e) {
      gunluk(ajan.id, "koordinator", "HATA: " + e.message);
      return { ajan, rapor: "HATA: " + e.message };
    } finally { ub++; ilerleme(`Uzmanlar inceliyor (${ub}/${ekip.length})`, 55 + Math.round(ub / ekip.length * 35)); }
  }));

  // 4) Geliştirme planı
  durum("koordinator", "yaziyor", "Geliştirme planını yazıyorum");
  ilerleme("Geliştirme planı hazırlanıyor", 92);
  const plan = await llm(ajanModeli(KOORD), [
    { role: "system", content: sistemi(KOORD) },
    { role: "user", content: `Tez haritası:\n${harita}\n\nUzman raporları:\n${raporlar.map(s => `## ${s.ajan.ad} (${s.ajan.unvan})\n${s.rapor}`).join("\n\n")}\n\nBunlardan yazar için öncelikli bir GELİŞTİRME PLANI hazırla (Markdown):\n# Geliştirme Planı\n## Genel değerlendirme (3-4 cümle)\n## Öncelik tablosu\n| # | Öncelik (Kritik/Önemli/Küçük) | Yer | Sorun | Yazarın yapabileceği |\n## Önerilen çalışma sırası (adım adım)\n## Yazara sorular (kararı yazara ait konular)\nYazar adına bölüm yazma.` }
  ], { tur: "gelistirmePlani" });
  notYaz(`notlar/${ad}-gelistirme-plani.md`, "Geliştirme planı", plan);
  let wordYol = null;
  try { wordYol = wordCiktiOlustur(`${ad}-gelistirme-plani`, plan + "\n\n---\n\n" + harita); } catch {}
  for (const a of AJANLAR) { isAta(a.id, ""); durum(a.id, "bos", ""); }
  ilerleme("", 100);

  const kritik = (plan.match(/\|\s*\d+\s*\|\s*Kritik/gi) || []).length;
  koordinatorYanit(`**${ad}** belgesini ekipçe okuduk (${n} bölüm). Artık sonraki tüm konuşmalarda bu belgeyi bağlam olarak kullanıyoruz.\n\n` +
    `- Tez haritası: \`notlar/${ad}-tez-haritasi.md\`\n- Bölüm özetleri: \`notlar/${ad}-bolum-ozetleri.md\`\n- Uzman notları: ${ekip.map(a => "`notlar/" + ad + "-gelistirme-" + a.id + ".md`").join(", ")}\n- **Geliştirme planı:** \`notlar/${ad}-gelistirme-plani.md\`${kritik ? ` (${kritik} kritik madde)` : ""}\n\n` +
    (plan.split(/\n## /)[1] ? "## " + plan.split(/\n## /)[1] + "\n\n" : "") + "Planın tamamını Dosyalar sekmesinden açabilirsiniz. Hangi maddeden başlamak istersiniz?", wordYol ? { wordYol } : null);
}

// ---------- Sentez ve paragraf planı (Kerem) ----------
// Yazarın notlarını ve kaynaklarını paragraf planına ve kanıt haritasına dönüştürür; plan paragraf metni içermez (taslak için bkz. taslakYaz).
const SENTEZ_BOLUMLERI = ["Giriş", "Literatür / kuramsal çerçeve", "Yöntem", "Bulgular", "Tartışma", "Sonuç ve öneriler", "Belgenin tamamı"];
async function sentezGirdileri(sinirBilgi = null) {
  const kerem = EKIP.find(a => a.id === "literatur");
  const mb = sinirBilgi || modelBilgi(ajanModeli(kerem));
  const tekSinir = mb.tekSinir || INLINE_TEK_DOSYA_SINIRI;
  const maxButce = mb.onYukleme || 145000;
  // Yalnızca yazarın kendi klasörleri: notlarim/ (ham notlar), taslak/, kaynaklar/ ve tez profili. Ekibin notlar/ klasörü girdi değildir.
  const adaylar = [];
  for (const d of dosyaListesi()) {
    const kok = d.yol.split("/")[0];
    const oncelik = { notlarim: 0, taslak: 1, kaynaklar: 2 }[kok] ?? (d.yol === "tez-profili.md" ? 3 : null);
    if (oncelik === null || d.yol.includes("/eski-surumler/")) continue;
    adaylar.push({ yol: d.yol, oncelik });
  }
  await dosyalariToplucaHazirla(adaylar.map(a => a.yol), null, mb);
  const bloklar = [];
  for (const a of adaylar) {
    try {
      let t = dosyaMetni(a.yol);
      if (t.length > tekSinir) {
        try { t = (await tamDosyaOzetiHazirla(a.yol)).ozet; } catch { t = metinYogunOzet(t, Math.min(40000, tekSinir)); }
      }
      bloklar.push({ baslik: a.yol, metin: t, anahtar: a.yol, oncelik: a.oncelik });
    } catch {}
  }
  const toplam = bloklar.reduce((s, b) => s + b.metin.length, 0);
  if (toplam > maxButce && bloklar.length) {
    for (const b of bloklar) {
      if (b.metin.length > 28000) {
        try { b.metin = (await tamDosyaOzetiHazirla(b.anahtar)).ozet; } catch {}
      }
    }
    const yeniToplam = bloklar.reduce((s, b) => s + b.metin.length, 0);
    if (yeniToplam > maxButce) {
      const kisiBasi = Math.max(2500, Math.floor((maxButce - 5000) / bloklar.length));
      for (const b of bloklar) if (b.metin.length > kisiBasi) b.metin = metinYogunOzet(b.metin, kisiBasi);
    }
  }
  return bloklar.sort((a, b) => a.oncelik - b.oncelik);
}
async function sentezPlani(bolum) {
  const kerem = EKIP.find(a => a.id === "literatur");
  const girdiler = await sentezGirdileri();
  const dosyaAdi = "notlar/paragraf-plani-" + sadeAd(bolum) + ".md";
  isAta("literatur", `Paragraf planı: ${bolum}`, true);
  durum("koordinator", "toplanti", "Kerem'e sentez işi");
  gunluk("koordinator", "literatur", `${bolum} için notlar ve kaynaklardan sentez tablosu ve paragraf planı`);
  ilerleme(`Kerem notları ve kaynakları eşliyor (${girdiler.length} dosya)`, 20);
  if (!girdiler.some(g => /^(notlarim|kaynaklar)\//.test(g.anahtar))) { isAta("literatur", ""); durum("koordinator", "bos", ""); ilerleme("", 100);
    return koordinatorYanit("Plan çıkarmak için önce notlarınızı **Dosyalar** sekmesinde **notlarım** klasörüne, kaynak özetlerinizi **kaynaklar** klasörüne bırakın."); }
  const gorev = `SENTEZ VE PARAGRAF PLANI GÖREVİ. Bölüm: "${bolum}". Yazarın notlarını (notlarim/), taslaklarını ve kaynaklarını eşleştirip talimatındaki biçimde sentez tablosu ve paragraf planı çıkar. Planı bitir eylemiyle ${dosyaAdi} dosyasına not olarak kaydet (not_yol/not_icerik); raporunda (icerik) planın kısa özetini ve en önemli 3 eksiği ver. Paragraf ya da tam cümleli metin yazma.`;
  let rapor;
  try { rapor = await ajanCalistir(kerem, gorev, baglamOzeti(), 12, null, girdiler, dosyaAdi, undefined, { tumAktif: true }); }
  catch (e) { rapor = "HATA: " + e.message; }
  if (!fs.existsSync(guvenliYol(dosyaAdi)) && !rapor.startsWith("HATA")) notYaz(dosyaAdi, "Kerem (Literatür): sentez ve paragraf planı", rapor);
  let wordYol = null;
  if (!rapor.startsWith("HATA")) {
    try { wordYol = wordCiktiOlustur("paragraf-plani-" + sadeAd(bolum), fs.readFileSync(guvenliYol(dosyaAdi), "utf8")); } catch {}
  }
  gunluk("literatur", "koordinator", rapor);
  isAta("literatur", ""); durum("literatur", "bos", ""); ilerleme("", 100);
  koordinatorYanit(rapor.startsWith("HATA") ? "⚠️ Plan çıkarılamadı: " + rapor.slice(6) :
    `**${bolum}** için Kerem'in sentez tablosu ve paragraf planı hazır: \`${dosyaAdi}\`\n\n${rapor}\n\n` +
    `Plan yalnızca iskelet ve kanıt haritasıdır; paragrafları bu sıraya göre **kendi cümlelerinizle** yazın. Yazdığınız metni **taslak** klasörüne koyduğunuzda Elif dil ve üslup, Murat bütünlük, Can atıf açısından inceleyebilir.\n\n` +
    `İsterseniz sohbete **"planı metne dök"** ya da **"taslağı yaz"** yazın; Kerem bu plandaki maddelere ve kaynaklara dayanarak ilk taslak paragrafları çıkarır.`, wordYol ? { wordYol } : null);
}

// ---------- Planı taslağa dökme (Kerem) ----------
// YALNIZCA yazar açıkça "planı metne dök" ya da "taslağı yaz" dediğinde çalışır. Girdi: paragraf planı + yazarın kendi klasörleri.
function sadeAd(s) {
  return String(s || "").toLocaleLowerCase("tr-TR").replace(/[çğıöşü]/g, c => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" }[c])).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function taslakIstegiMi(metin) {
  const m = " " + sadeAd(metin).replace(/-/g, " ") + " ";
  return /\bplan\w* metne dok(|er misin|ebilir misin|un|sun|sene)\b/.test(m)
      || /\bmetne dok(|er misin|ebilir misin|un|sun|sene)\b/.test(m) && /\bplan/.test(m)
      || /\btaslag?i yaz(|ar misin|abilir misin|in|sin|sana)\b/.test(m);
}
const BOLUM_ANAHTAR = [["giris", /\bgiris/], ["literatur-kuramsal-cerceve", /\b(literatur|kuramsal|alanyazin)/], ["yontem", /\byontem/],
  ["bulgular", /\bbulgu/], ["tartisma", /\btartisma/], ["sonuc-ve-oneriler", /\bsonuc/], ["belgenin-tamami", /\b(tamami|tum belge|butun)/]];
function planSec(metin) {
  const planlar = dosyaListesi().filter(d => /^notlar\/paragraf-plani-.+\.md$/.test(d.yol)).sort((a, b) => b.zaman - a.zaman);
  if (!planlar.length) return { hata: "Taslak için önce bir paragraf planı gerekiyor. **Dosyalar** sekmesinden **Plan çıkar** ile bölüm için plan alın; sonra \"planı metne dök\" yazın." };
  const m = " " + sadeAd(metin).replace(/-/g, " ") + " ";
  const ad = y => y.replace(/^notlar\/paragraf-plani-|\.md$/g, "");
  const istenen = BOLUM_ANAHTAR.find(([, r]) => r.test(m));
  const p = istenen ? planlar.find(d => ad(d.yol) === istenen[0]) : planlar[0];
  if (!p) return { hata: `Bu bölüm için paragraf planı bulunamadı. Mevcut planlar: ${planlar.map(d => "`" + d.yol + "`").join(", ")}. Önce o bölüm için **Plan çıkar**, sonra "planı metne dök" yazın.` };
  const slug = ad(p.yol);
  return { yol: p.yol, slug, bolum: SENTEZ_BOLUMLERI.find(b => sadeAd(b) === slug) || slug };
}
async function taslakYaz(metin, planYolu) {
  const kerem = EKIP.find(a => a.id === "literatur");
  const plan = planYolu ? (/^notlar\/paragraf-plani-.+\.md$/.test(planYolu) && fs.existsSync(guvenliYol(planYolu))
    ? planSec(planYolu.replace(/^notlar\/paragraf-plani-|\.md$/g, "").replace(/-/g, " ")) : { hata: "Paragraf planı bulunamadı: " + planYolu }) : planSec(metin);
  if (plan.hata) return koordinatorYanit(plan.hata);
  let dosyaAdi = `notlar/taslak-${plan.slug}.md`;
  for (let i = 2; fs.existsSync(guvenliYol(dosyaAdi)); i++) dosyaAdi = `notlar/taslak-${plan.slug}-${i}.md`; // önceki taslaklar ezilmez
  isAta("literatur", `Taslak: ${plan.bolum}`, true);
  durum("koordinator", "toplanti", "Kerem'e taslak işi");
  gunluk("koordinator", "literatur", `${plan.bolum}: ${plan.yol} planını taslak paragraflara dök`);
  ilerleme(`Kerem planı taslağa döküyor (${plan.bolum})`, 20);
  let planMetni = "";
  try { planMetni = dosyaMetni(plan.yol); } catch (e) { return koordinatorYanit("⚠️ Plan okunamadı: " + e.message); }
  const girdiler = [{ baslik: plan.yol + " (PARAGRAF PLANI: esas alınacak)", metin: planMetni, anahtar: plan.yol }]
    .concat(await sentezGirdileri());
  const gorev = `PLANI TASLAĞA DÖKME GÖREVİ. Yazar açıkça istedi: "${kisalt(metin, 120)}". Bölüm: "${plan.bolum}". ${plan.yol} dosyasındaki paragraf planını talimatındaki kurallara göre taslak paragraflara dök; yalnızca plandaki maddelere ve yazarın kaynaklarına dayan. Taslağı bitir eylemiyle ${dosyaAdi} dosyasına not olarak kaydet (not_yol/not_icerik); raporunda (icerik) kısa özet ver.`;
  let rapor;
  try { rapor = await ajanCalistir(kerem, gorev, baglamOzeti(), 12, null, girdiler, dosyaAdi, undefined, { tumAktif: true }); }
  catch (e) { rapor = "HATA: " + e.message; }
  if (!fs.existsSync(guvenliYol(dosyaAdi)) && !rapor.startsWith("HATA")) notYaz(dosyaAdi, "Kerem (Literatür): plandan taslak", rapor);
  let wordYol = null;
  if (!rapor.startsWith("HATA")) {
    try { wordYol = wordCiktiOlustur(path.basename(dosyaAdi, ".md"), fs.readFileSync(guvenliYol(dosyaAdi), "utf8")); } catch {}
  }
  gunluk("literatur", "koordinator", rapor);
  isAta("literatur", ""); durum("literatur", "bos", ""); ilerleme("", 100);
  koordinatorYanit(rapor.startsWith("HATA") ? "⚠️ Taslak yazılamadı: " + rapor.slice(6) :
    `**${plan.bolum}** için Kerem'in ilk taslağı hazır: \`${dosyaAdi}\` (dayanak: \`${plan.yol}\`)\n\n${rapor}\n\n` +
    `Bu bir ilk taslaktır: okuyup **kendi sözlerinizle** düzenleyin, **[YAZAR: …]** notlarını tamamlayın, "(doğrulanmalı)" künyeleri kontrol edin. Düzenlediğiniz metni **taslak** klasörüne koyduğunuzda Elif dil ve üslup, Murat bütünlük, Can atıf açısından inceleyebilir.`, wordYol ? { wordYol } : null);
}

async function isBaslat(fn) {
  if (mesgul) throw new Error("Ekip şu an başka bir iş üzerinde; bitince tekrar deneyin.");
  mesgul = true; yay("mesgul", true);
  try { await fn(); while (kuyruk.length) { const siradaki = kuyruk.shift(); kuyruk.length = 0; await isle(siradaki && siradaki.secenek ? siradaki.secenek : {}); } }
  catch (e) { for (const a of AJANLAR) { isAta(a.id, ""); durum(a.id, "bos", ""); } ilerleme("", 100); koordinatorYanit("⚠️ Bir hata oluştu: " + e.message); }
  finally { mesgul = false; yay("mesgul", false); }
}

// ---------- Deneme (mock) modu ----------
async function mockYanit(ip) {
  await bekle(900 + Math.random() * 1400);
  oturum.kullanim.istek++; oturum.kullanim.girdi += 800; oturum.kullanim.cikti += 200;
  yay("kullanim", oturum.kullanim);
  if (ip.tur === "pdf_gorsel") return `[Deneme modu görsel OCR] Sayfa ${ip.sayfaNo || 1} metni.`;
  if (ip.tur === "plan") return JSON.stringify({ yanit: "", gorevler: [
    { ajan: "literatur", gorev: "kaynaklar/ klasöründeki kaynakları özetle" },
    { ajan: "hakem", gorev: "taslak/ klasöründeki giriş bölümünü incele" },
    { ajan: "editor", gorev: "taslağın dilini kontrol et" }] });
  if (ip.tur === "bolumozet") return `- Bu bölümde: ${ip.baslik} ele alınıyor.\n- Olası sorun: örnek sorun ${ip.no}.`;
  if (ip.tur === "harita") return "# Tez Haritası: Deneme\n## Araştırma problemi ve amacı\nDeneme.\n## Bölüm yapısı\n- Giriş\n- Yöntem";
  if (ip.tur === "gelistirmePlani") return "# Geliştirme Planı\n## Genel değerlendirme\nDeneme modu.\n## Öncelik tablosu\n| # | Öncelik | Yer | Sorun | Yazarın yapabileceği |\n|---|---|---|---|---|\n| 1 | Kritik | Yöntem | Örneklem gerekçesi yok | Seçim ölçütlerini ekleyin |\n| 2 | Önemli | Giriş | Problem durumu dağınık | Paragraf sırasını gözden geçirin |";
  if (ip.tur === "ozet") return "**Deneme modu**: Ekip çalıştı.\n\n- Kerem kaynakları özetledi\n- Murat taslağı inceledi (`notlar/hakem.md`)\n\nAraştırma sorunuzu bir cümleyle yazar mısınız?";
  const dosyalar = dosyaListesi().map(d => d.yol).filter(y => !y.startsWith("notlar/") && !ip.okunan?.includes(y));
  if (ip.adim === 0 && dosyalar.length) return JSON.stringify({ durum: "Dosyayı okuyorum", eylem: "dosya_oku", yol: ip.ajan === "literatur" ? (dosyalar.find(d => d.startsWith("kaynaklar")) || dosyalar[0]) : (dosyalar.find(d => d.startsWith("taslak")) || dosyalar[0]) });
  if (ip.adim <= 1) return JSON.stringify({ durum: "Notlarımı kaydediyorum", eylem: "not_yaz", yol: `notlar/${ip.ajan}.md`, icerik: "# Deneme notu\n- madde 1\n- madde 2" });
  return JSON.stringify({ durum: "Bitti", eylem: "bitir", icerik: "- Deneme raporu: 2 bulgu." });
}

// ---------- Claude (ana beyin) köprüsü ----------
const gorevler = new Map(); let gorevSayac = 0;
// Görev kaydı: her adımda diske yazılır, yeniden başlatınca yarım kalanlar sürer
const GOREV_DOSYA = path.join(AYAR.calisma, ".gorevler.json");
let gorevKayitZaman = null;
function gorevleriKaydet(hemen) {
  const yaz = () => { try { fs.writeFileSync(GOREV_DOSYA, JSON.stringify([...gorevler.values()].slice(-60).map(g => { const { bekleyenler, ...k } = g; return k; }))); } catch {} };
  clearTimeout(gorevKayitZaman); if (hemen) yaz(); else gorevKayitZaman = setTimeout(yaz, 300);
}
function gorevBaslat(ajanId, gorev, baglam, kimden = "claude", ozet, eski) {
  const ajan = EKIP.find(a => a.id === ajanId) || (ajanId === "koordinator" ? KOORD : null);
  if (!ajan) throw new Error("Bilinmeyen ajan: " + ajanId + ". Seçenekler: " + EKIP.map(a => a.id).join(", "));
  const id = eski ? eski.id : "g" + (++gorevSayac);
  const g = eski ? Object.assign(eski, { durum: "calisiyor", bekleyenler: [] }) : { id, ajan: ajan.id, gorev, ozet, kimden, baglam: baglam || baglamOzeti(), durum: "calisiyor", rapor: null, bas: Date.now(), bekleyenler: [], mesajlar: null, adim: 0 };
  isAta(ajan.id, ozet || gorev, true);
  gorevler.set(id, g); gorevleriKaydet(true);
  if (!eski) {
    gunluk(kimden, ajan.id, gorev);
    if (oturum.yansit && kimden === "claude") sohbeteEkle({ rol: "gorev", kimden: "claude", kime: ajan.id, metin: gorev });
  } else gunluk(kimden, ajan.id, `↻ Yarım kalan görev sürdürülüyor (adım ${g.adim + 1}): ${gorev.slice(0, 120)}`);
  (async () => {
    try {
      if (!eski) await bekle(4000); // toplantı masasında görevi alsın
      g.rapor = await ajanCalistir(ajan, gorev, g.baglam, undefined, { mesajlar: g.mesajlar, adim: g.adim, kaydet: (m, a) => { g.mesajlar = m; g.adim = a; gorevleriKaydet(); } }); g.durum = "bitti"; durum(ajan.id, "konusuyor", "Raporu Claude'a iletiyorum", "toplanti"); gunluk(ajan.id, kimden, g.rapor); if (oturum.yansit && kimden === "claude") sohbeteEkle({ rol: "ajan", kimden: ajan.id, kime: "claude", metin: g.rapor }); }
    catch (e) { g.rapor = "HATA: " + e.message; g.durum = "hata"; gunluk(ajan.id, kimden, g.rapor); if (oturum.yansit && kimden === "claude") sohbeteEkle({ rol: "ajan", kimden: ajan.id, kime: "claude", metin: "⚠️ " + g.rapor }); }
    g.bitis = Date.now(); g.mesajlar = null; gorevleriKaydet(true);
    setTimeout(() => { if (![...gorevler.values()].some(x => x.ajan === ajan.id && x.durum === "calisiyor")) { isAta(ajan.id, ""); durum(ajan.id, "bos", ""); } }, 3500);
    setTimeout(() => { if (claudeOtoEtiket && ![...gorevler.values()].some(x => x.durum === "calisiyor")) { claudeOtoEtiket = false; isAta("claude", ""); } }, 3500);
    g.bekleyenler.splice(0).forEach(f => f());
  })();
  return g;
}
function gorevOzeti(g) { return { id: g.id, ajan: g.ajan, gorev: g.gorev, durum: g.durum, sure_sn: Math.round(((g.bitis || Date.now()) - g.bas) / 1000), rapor: g.rapor }; }
function gorevBekle(ids, sn) {
  const liste = ids.map(i => gorevler.get(i)).filter(Boolean);
  const hepsi = () => liste.every(g => g.durum !== "calisiyor");
  if (hepsi() || sn <= 0) return Promise.resolve(liste);
  return new Promise(ok => {
    const t = setTimeout(() => ok(liste), sn * 1000);
    for (const g of liste) g.bekleyenler.push(() => { if (hepsi()) { clearTimeout(t); ok(liste); } });
  });
}
let claudeZaman = null, claudeOtoEtiket = false;
function claudeDurum(d, metin, yer) {
  durum("claude", d, metin, yer);
  clearTimeout(claudeZaman);
  if (d !== "bos") claudeZaman = setTimeout(() => durum("claude", "bos", ""), d === "toplanti" ? 6000 : 15000);
}

// ---------- Otomatik güncelleme (GitHub) ----------
let guncelDurum = { aktif: false }, surumBilgi = null, guncelleniyor = false;
GUNCEL.surum().then(v => { surumBilgi = v; }).catch(() => {});
async function guncelKontrol() {
  try { guncelDurum = await GUNCEL.kontrol(); yay("guncelleme", guncelDurum); surumBilgi = await GUNCEL.surum(); } catch {}
  return guncelDurum;
}
setTimeout(guncelKontrol, 15000).unref();
setInterval(guncelKontrol, 30 * 60000).unref();
// Yeni sürümü başlatır; yeni süreç açılınca bu süreci /api/kapat ile kapatır (devralma).
// Yeni sürüm açılamazsa bu süreç çalışmaya devam eder.
function yenidenBaslat() {
  let log = "ignore";
  try { log = fs.openSync(path.join(AYAR.calisma, "sunucu.log"), "a"); } catch {}
  const c = spawn(process.execPath, [path.join(ROOT, "server.js")], {
    cwd: VERI, detached: true, stdio: ["ignore", log, log], windowsHide: true,
    env: Object.assign({}, process.env, { TEZ_NO_BROWSER: "1" })
  });
  c.unref();
}

// ---------- HTTP ----------
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".ico": "image/x-icon", ".json": "application/json" };
let sonEtkinlik = Date.now(), sonClaude = null;
let sonAnaBeyin = { zaman: null, tur: null, ad: null };
const ISTEMCI_AD = { claude: "Claude", antigravity: "Antigravity", gemini: "Gemini CLI", harici: "Ana Beyin" };
function aktifIstemciBilgisi() {
  const b = jsonOku(path.join(AYAR.calisma, ".ana-beyin-baglanti.json")) || {};
  const cb = jsonOku(path.join(AYAR.calisma, ".claude-baglanti.json")) || {};
  const sonKayit = b.son || (cb.zaman ? { zaman: cb.zaman, tur: "claude", istemci: cb.istemci } : null);
  const kayitZaman = (sonKayit && sonKayit.zaman) || 0;
  if (sonAnaBeyin.zaman && sonAnaBeyin.zaman >= kayitZaman) {
    return { tur: sonAnaBeyin.tur, ad: sonAnaBeyin.ad || ISTEMCI_AD[sonAnaBeyin.tur] || "Ana Beyin", zaman: sonAnaBeyin.zaman };
  }
  if (sonKayit && sonKayit.tur) {
    const ad = (sonKayit.istemci && sonKayit.istemci.name) || ISTEMCI_AD[sonKayit.tur] || "Ana Beyin";
    return { tur: sonKayit.tur, ad, zaman: sonKayit.zaman };
  }
  return { tur: null, ad: "Ana Beyin", zaman: null };
}

// ---------- Kurulum (her kullanıcı kendi anahtarını girer) ----------
const maske = k => k ? "…" + String(k).slice(-4) : null;
async function evrenTest(anahtar) {
  try {
    const r = await fetch(AYAR.baseUrl + "/models", { headers: { Authorization: "Bearer " + anahtar }, signal: AbortSignal.timeout(15000) });
    if (r.ok) return { ok: true };
    const v = await r.json().catch(() => ({}));
    const m = (v.error && v.error.message) || ("HTTP " + r.status);
    if (/şart|terms/i.test(m)) { const v = m.match(/\(v(\d+)\)|version"?\s*:\s*(\d+)/i); return { ok: false, sartlar: true, surum: v ? Number(v[1] || v[2]) : 1, mesaj: "Anahtarınız tanındı, ama EVREN kullanım şartlarının güncel sürümünü onaylamanız gerekiyor. Aşağıdaki metni okuyup kabul edebilirsiniz." }; }
    return { ok: false, mesaj: r.status === 401 || r.status === 403 ? "Anahtar geçersiz ya da yetkisiz: " + m : "EVREN yanıtı: " + m };
  } catch (e) { return { ok: false, mesaj: "EVREN'e ulaşılamadı (internet bağlantısını kontrol edin): " + e.message }; }
}
function configOkuYaz(fn) {
  const p = path.join(VERI, "config.json");
  let c = {};
  try { c = JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "")); } catch {
    try { c = JSON.parse(fs.readFileSync(path.join(ROOT, "config.ornek.json"), "utf8").replace(/^\uFEFF/, "")); } catch {}
  }
  fn(c);
  fs.writeFileSync(p, JSON.stringify(c, null, 2));
}
function anahtarKaydet(anahtar) { configOkuYaz(c => { c.apiKey = anahtar; }); AYAR.apiKey = anahtar; }
function profilKaydet(p) { configOkuYaz(c => { for (const k of ["rol", "belgeTuru", "alanAilesi", "atifStili", "alan"]) if (k in p) { c[k] = p[k]; AYAR[k] = p[k]; } }); }
function alanKaydet(alan) { configOkuYaz(c => { c.alan = alan; }); AYAR.alan = alan; }
function jsonOku(p) { try { return JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "")); } catch { return null; } }
// Ana Beyin bağlantısı (Claude Desktop, Google Antigravity, Gemini CLI): "ayarlı" ile "bağlandı" ayrı tutulur.
function anaBeyinDurumu() {
  const d = CLAUDE_KUR.durum();
  const bag = jsonOku(path.join(AYAR.calisma, ".ana-beyin-baglanti.json")) || {};
  const kur = jsonOku(path.join(AYAR.calisma, ".ana-beyin-kurulum.json")) || {};
  const cb = jsonOku(path.join(AYAR.calisma, ".claude-baglanti.json")) || {};
  const ck = jsonOku(path.join(AYAR.calisma, ".claude-kurulum.json")) || {};
  const istemciler = {};
  for (const tur of ["claude", "antigravity", "gemini"]) {
    const base = (d.istemciler && d.istemciler[tur]) || {};
    const b = bag[tur] || (tur === "claude" ? cb : {});
    const k = kur[tur] || (tur === "claude" ? ck : {});
    const live = sonAnaBeyin.tur === tur ? sonAnaBeyin.zaman : 0;
    const son = Math.max(b.zaman || 0, live || 0, tur === "claude" ? (sonClaude || 0) : 0) || null;
    const istemci = b.istemci && b.istemci.name ? b.istemci.name + (b.istemci.version ? " " + b.istemci.version : "") : (sonAnaBeyin.tur === tur ? sonAnaBeyin.ad : null);
    const kurulmaZamani = k.zaman || null;
    const dogrulandi = !!(base.tezOfisi && son && (!kurulmaZamani || son >= kurulmaZamani));
    istemciler[tur] = Object.assign({}, base, { sonBaglanti: son, istemci, kurulmaZamani, dogrulandi });
  }
  const aktif = aktifIstemciBilgisi();
  const aktifDogrulandi = !!(aktif.tur && istemciler[aktif.tur] && istemciler[aktif.tur].dogrulandi)
    || Object.values(istemciler).some(x => x.dogrulandi);
  const c = istemciler.claude;
  return Object.assign({}, c, {
    istemciler,
    aktif: { tur: aktif.tur, ad: aktif.ad, zaman: aktif.zaman, dogrulandi: aktifDogrulandi }
  });
}
function anaBeyinAjanGorunum(a) {
  if (a.id !== "claude") return a;
  const ab = anaBeyinDurumu();
  const tur = (ab.aktif.dogrulandi || ab.aktif.zaman) ? ab.aktif.tur
    : (["antigravity", "gemini", "claude"].find(t => ab.istemciler[t] && ab.istemciler[t].dogrulandi)
    || ["antigravity", "gemini", "claude"].find(t => ab.istemciler[t] && ab.istemciler[t].tezOfisi) || null);
  if (tur === "antigravity") return Object.assign({}, a, { ad: "Antigravity", unvan: "Ana Beyin (Gemini)", renk: "#4285f4", model: "Antigravity (MCP)" });
  if (tur === "gemini") return Object.assign({}, a, { ad: "Gemini CLI", unvan: "Ana Beyin", renk: "#1a73e8", model: "Gemini CLI (MCP)" });
  if (tur === "claude") return Object.assign({}, a, { ad: "Claude", unvan: "Ana Beyin", renk: "#d97757", model: "Claude (MCP)" });
  return a;
}
function kurulumDurumu() {
  const ab = anaBeyinDurumu();
  const ekModeller = (AYAR.evrenModeller || []).filter(id => !EVREN_MODELLER.some(x => x.id === id)).map(id => modelBilgi(id));
  return {
    evren: { var: !!AYAR.apiKey, maske: maske(AYAR.apiKey), mock: AYAR.mock },
    claude: ab,
    anaBeyin: ab,
    alan: AYAR.alan,
    modeller: {
      katalog: [...EVREN_MODELLER, ...ekModeller],
      atanmis: Object.fromEntries(AJANLAR.filter(a => !a.harici).map(a => [a.id, ajanModeli(a)])),
      varsayilanlar: Object.fromEntries(AJANLAR.filter(a => !a.harici).map(a => [a.id, a.model])),
      ozetModelleri: AYAR.ozetModelleri
    },
    profil: { rol: AYAR.rol, belgeTuru: AYAR.belgeTuru, alanAilesi: AYAR.alanAilesi, atifStili: AYAR.atifStili, alan: AYAR.alan,
      secenekler: { rol: Object.fromEntries(Object.entries(PROFIL.rol).map(([k, v]) => [k, v.ad])), belge: Object.fromEntries(Object.entries(PROFIL.belge).map(([k, v]) => [k, v.ad])),
        aile: Object.fromEntries(Object.entries(PROFIL.aile).map(([k, v]) => [k, v.ad])), atif: PROFIL.atif, tipDallari: PROFIL.tipDallari } },
    surum: surumBilgi, guncelleme: guncelDurum,
    node: process.version,
    eksik: !AYAR.apiKey && !AYAR.mock
  };
}
function govdeOku(req, limit = 30e6) {
  return new Promise((ok, hata) => {
    const parcalar = []; let n = 0;
    req.on("data", c => { n += c.length; if (n > limit) { hata(new Error("Dosya çok büyük")); req.destroy(); } else parcalar.push(c); });
    req.on("end", () => ok(Buffer.concat(parcalar)));
  });
}
function json(res, kod, v) { res.writeHead(kod, { "Content-Type": "application/json; charset=utf-8" }); res.end(JSON.stringify(v)); }

const sunucu = http.createServer(async (req, res) => {
  sonEtkinlik = Date.now();
  if (req.headers["x-kaynak"] === "claude" || req.headers["x-kaynak"] === "ana-beyin") {
    sonClaude = Date.now();
    const tur = ["claude", "antigravity", "gemini", "harici"].includes(req.headers["x-istemci"]) ? req.headers["x-istemci"] : "claude";
    sonAnaBeyin = { zaman: sonClaude, tur, ad: String(req.headers["x-istemci-ad"] || "").trim() || ISTEMCI_AD[tur] || "Ana Beyin" };
  }
  const u = new URL(req.url, "http://localhost");
  try {
    if (u.pathname === "/events") {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
      res.write(": ok\n\n"); istemciler.add(res);
      const ping = setInterval(() => res.write(": ping\n\n"), 20000);
      req.on("close", () => { clearInterval(ping); istemciler.delete(res); sonEtkinlik = Date.now(); });
      return;
    }
    if (u.pathname === "/api/kapat" && req.method === "POST") { // yeni sürüm açılırken eskisini kapatır
      if (req.headers["x-tez-ofisi"] !== "1") return json(res, 403, { hata: "yasak" });
      json(res, 200, { ok: true });
      console.log(req.headers["x-kapatan"] === "panel" ? "\n  Tez Ofisi panelden kapatıldı.\n" : "\n  Yeni bir Tez Ofisi penceresi açıldı; bu pencere kapanıyor.\n");
      setTimeout(() => process.exit(0), 300); return;
    }
    if (u.pathname === "/api/kurulum") return json(res, 200, kurulumDurumu());
    if (u.pathname === "/api/kurulum/evren" && req.method === "POST") {
      if (req.headers["x-tez-ofisi"] !== "1") return json(res, 403, { hata: "yasak" });
      const { anahtar } = JSON.parse((await govdeOku(req, 1e4)).toString("utf8") || "{}");
      const k = String(anahtar || "").trim();
      if (!/^\S{20,}$/.test(k)) return json(res, 400, { hata: "Anahtar boş ya da eksik görünüyor. EVREN'deki anahtarın tamamını yapıştırın." });
      const t = await evrenTest(k);
      if (!t.ok) return json(res, 400, { hata: t.mesaj, sartlar: !!t.sartlar, surum: t.surum });
      anahtarKaydet(k);
      yay("kurulum", kurulumDurumu());
      return json(res, 200, { ok: true, maske: maske(k) });
    }
    if ((u.pathname === "/api/kurulum/evren/sartlar" || u.pathname === "/api/kurulum/evren/sartlar-onay") && req.method === "POST") {
      if (req.headers["x-tez-ofisi"] !== "1") return json(res, 403, { hata: "yasak" });
      const g = JSON.parse((await govdeOku(req, 1e4)).toString("utf8") || "{}");
      const k = String(g.anahtar || "").trim() || AYAR.apiKey;
      if (!k) return json(res, 400, { hata: "Önce EVREN anahtarını kutuya yapıştırın." });
      const h = { Authorization: "Bearer " + k };
      try {
        if (u.pathname.endsWith("/sartlar")) {
          const r = await fetch(AYAR.baseUrl + "/terms/text", { headers: h, signal: AbortSignal.timeout(15000) });
          const ham = await r.text();
          if (!r.ok) return json(res, 400, { hata: "EVREN yanıtı (HTTP " + r.status + "): " + ham.slice(0, 300) });
          let metin = ham, surum = null;
          try { const j = JSON.parse(ham); metin = j.text || j.metin || j.content || j.terms || JSON.stringify(j, null, 2); surum = j.version || j.surum || null; } catch {}
          return json(res, 200, { metin, surum });
        }
        const r = await fetch(AYAR.baseUrl + "/terms/accept", { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, h), body: JSON.stringify({ version: Number(g.surum) || 1 }), signal: AbortSignal.timeout(15000) });
        const ham = await r.text();
        if (!r.ok) return json(res, 400, { hata: "EVREN yanıtı (HTTP " + r.status + "): " + ham.slice(0, 300) });
        console.log("  EVREN kullanım şartları kullanıcı tarafından onaylandı.");
        return json(res, 200, { ok: true });
      } catch (e) { return json(res, 502, { hata: "EVREN'e ulaşılamadı: " + e.message }); }
    }
    if (u.pathname === "/api/kurulum/profil" && req.method === "POST") {
      if (req.headers["x-tez-ofisi"] !== "1") return json(res, 403, { hata: "yasak" });
      const g = JSON.parse((await govdeOku(req, 1e4)).toString("utf8") || "{}");
      const p = {};
      if (PROFIL.rol[g.rol]) p.rol = g.rol;
      if (PROFIL.belge[g.belgeTuru]) p.belgeTuru = g.belgeTuru;
      if (PROFIL.aile[g.alanAilesi]) p.alanAilesi = g.alanAilesi;
      if (PROFIL.atif.includes(g.atifStili)) p.atifStili = g.atifStili;
      if (typeof g.alan === "string") p.alan = g.alan.replace(/[\r\n{}`]/g, " ").trim().slice(0, 80);
      profilKaydet(p);
      yay("kurulum", kurulumDurumu());
      return json(res, 200, { ok: true, profil: profilMetni() });
    }
    if (u.pathname === "/api/kurulum/alan" && req.method === "POST") {
      if (req.headers["x-tez-ofisi"] !== "1") return json(res, 403, { hata: "yasak" });
      const { alan } = JSON.parse((await govdeOku(req, 1e4)).toString("utf8") || "{}");
      const a = String(alan || "").replace(/[\r\n{}`]/g, " ").trim().slice(0, 80);
      alanKaydet(a);
      yay("kurulum", kurulumDurumu());
      return json(res, 200, { ok: true, alan: a });
    }
    if (u.pathname === "/api/evren/modeller") {
      if (AYAR.mock) return json(res, 200, { ok: true, canli: false, modeller: EVREN_MODELLER });
      if (!AYAR.apiKey) return json(res, 200, { ok: true, canli: false, modeller: EVREN_MODELLER });
      try {
        const r = await fetch(AYAR.baseUrl + "/models", { headers: { Authorization: "Bearer " + AYAR.apiKey }, signal: AbortSignal.timeout(15000) });
        const v = await r.json().catch(() => ({}));
        if (!r.ok) return json(res, 400, { hata: (v.error && v.error.message) || ("EVREN HTTP " + r.status) });
        const hamIds = (Array.isArray(v.data) ? v.data : []).map(x => String((x && x.id) || "")).filter(Boolean);
        if (hamIds.length) { configOkuYaz(c => { c.evrenModeller = hamIds; }); AYAR.evrenModeller = hamIds; }
        const kd = kurulumDurumu();
        yay("kurulum", kd);
        return json(res, 200, { ok: true, canli: true, sayisi: hamIds.length, modeller: kd.modeller.katalog });
      } catch (e) { return json(res, 502, { hata: "EVREN modeller alınamadı: " + e.message }); }
    }
    if (u.pathname === "/api/kurulum/modeller" && req.method === "POST") {
      if (req.headers["x-tez-ofisi"] !== "1") return json(res, 403, { hata: "yasak" });
      const g = JSON.parse((await govdeOku(req, 2e4)).toString("utf8") || "{}");
      if (g.varsayilanaDon) {
        configOkuYaz(c => { delete c.ajanModelleri; });
        AYAR.ajanModelleri = {};
      } else {
        const temiz = {};
        for (const a of AJANLAR.filter(x => !x.harici)) {
          const val = String((g.ajanModelleri && g.ajanModelleri[a.id]) || "").replace(/[\r\n\s{}]/g, "").slice(0, 80);
          if (val && val !== a.model) temiz[a.id] = val;
        }
        configOkuYaz(c => { c.ajanModelleri = temiz; });
        AYAR.ajanModelleri = temiz;
      }
      const guncelAjanlar = AJANLAR.map(a => { const ga = anaBeyinAjanGorunum(a); return { id: ga.id, ad: ga.ad, unvan: ga.unvan, renk: ga.renk, sac: ga.sac, ten: ga.ten, model: ajanModeli(ga), ...durumlar[a.id] }; });
      yay("ajanlar", guncelAjanlar);
      yay("kurulum", kurulumDurumu());
      return json(res, 200, { ok: true, atanmis: kurulumDurumu().modeller.atanmis });
    }
    if (u.pathname === "/api/kurulum/claude" && req.method === "POST") {
      if (req.headers["x-tez-ofisi"] !== "1") return json(res, 403, { hata: "yasak" });
      const govde = (await govdeOku(req, 1e4)).toString("utf8").trim();
      let hedef = "claude";
      if (govde) try { hedef = JSON.parse(govde).hedef || "claude"; } catch {}
      const r = CLAUDE_KUR.kur(hedef);
      yay("kurulum", kurulumDurumu());
      return json(res, r.ok ? 200 : 500, r.ok ? r : { hata: r.mesaj });
    }
    if (u.pathname === "/api/kurulum/ana-beyin" && req.method === "POST") {
      if (req.headers["x-tez-ofisi"] !== "1") return json(res, 403, { hata: "yasak" });
      const { hedef } = JSON.parse((await govdeOku(req, 1e4)).toString("utf8") || "{}");
      const r = CLAUDE_KUR.kur(hedef || "antigravity");
      yay("kurulum", kurulumDurumu());
      return json(res, r.ok ? 200 : 500, r.ok ? r : { hata: r.mesaj });
    }
    if (u.pathname === "/api/pdf/tara" && req.method === "POST") {
      const { yol, motor, zorla } = JSON.parse((await govdeOku(req, 1e4)).toString("utf8") || "{}");
      if (!yol || !/\.pdf$/i.test(yol)) return json(res, 400, { hata: "Geçerli bir .pdf dosyası seçin." });
      try {
        ilerleme("PDF taranıyor: " + path.basename(yol), 10);
        const r = await pdfHazirlaGoreli(yol, { motor: motor || "otomatik", zorla: zorla !== false, onIlerleme: (m, y) => ilerleme(m, y) });
        ilerleme("", 100);
        gunluk("yazar", null, `📄 ${yol} tarandı (${r.yontem}, ${r.sayfaSayisi} sayfa)`);
        return json(res, 200, { ok: true, yol, yontem: r.yontem, sayfaSayisi: r.sayfaSayisi, taranmis: r.taranmis, karakter: r.metin.length, onizleme: r.metin.slice(0, 6000) });
      } catch (e) { ilerleme("", 100); return json(res, 400, { hata: e.message }); }
    }
    if (u.pathname === "/api/tarama" && req.method === "POST") {
      const g = JSON.parse((await govdeOku(req, 1e5)).toString("utf8") || "{}");
      try {
        if (AYAR.mock) {
          return json(res, 200, {
            sorgu: g.sorgu || "", toplam: 2, hatalar: [],
            sonuclar: [
              { baslik: "Deneme Literatür Kaydı: " + (g.sorgu || "Tez"), yazarlar: ["Ayşe Yılmaz", "Mehmet Kaya"], yil: 2025, dergi: "Akademik Araştırmalar Dergisi", doi: "10.1000/mock-1", alintiSayisi: 14, ozet: "Deneme modu özet metni.", url: "https://doi.org/10.1000/mock-1", pdfUrl: "", acikErisim: true, kaynaklar: ["OpenAlex", "Crossref"], kunye: "Yılmaz, A., & Kaya, M. (2025). Deneme Literatür Kaydı. *Akademik Araştırmalar Dergisi*. https://doi.org/10.1000/mock-1" },
              { baslik: "Systematic Review Methodology in Doctoral Studies", yazarlar: ["John Smith"], yil: 2024, dergi: "Journal of Research Methods", doi: "10.1000/mock-2", alintiSayisi: 27, ozet: "Mock academic record for end-to-end testing.", url: "https://doi.org/10.1000/mock-2", pdfUrl: "https://example.org/mock.pdf", acikErisim: true, kaynaklar: ["OpenAlex"], kunye: "Smith, J. (2024). Systematic Review Methodology in Doctoral Studies. *Journal of Research Methods*. https://doi.org/10.1000/mock-2" }
            ]
          });
        }
        const r = await TARAMA.literaturAra(Object.assign({}, g, { stil: AYAR.atifStili }));
        gunluk("literatur", null, `🔎 Literatür tarandı: "${String(g.sorgu || "").slice(0, 60)}" (${r.toplam} sonuç)`);
        return json(res, 200, r);
      } catch (e) { return json(res, 400, { hata: e.message }); }
    }
    if (u.pathname === "/api/tarama/dogrula" && req.method === "POST") {
      const { kunye } = JSON.parse((await govdeOku(req, 5e4)).toString("utf8") || "{}");
      try {
        if (AYAR.mock) {
          return json(res, 200, { girdi: kunye, durum: "dogrulandi", skor: 95, mesaj: "Deneme modu: künye doğrulandı.", eslesenler: [{ baslik: "Mock Verified Article", yil: 2025, doi: "10.1000/mock", kunye: String(kunye || "").trim() }] });
        }
        return json(res, 200, await TARAMA.kunyeDogrula(kunye, AYAR.atifStili));
      } catch (e) { return json(res, 400, { hata: e.message }); }
    }
    if (u.pathname === "/api/tarama/kaydet" && req.method === "POST") {
      const { konu, sonuclar } = JSON.parse((await govdeOku(req, 2e6)).toString("utf8") || "{}");
      if (!Array.isArray(sonuclar) || !sonuclar.length) return json(res, 400, { hata: "Kaydedilecek kaynak seçilmedi." });
      const slug = sadeAd(konu || "literatur").slice(0, 48) || "literatur";
      let yol = `kaynaklar/tarama-${slug}.md`;
      for (let i = 2; fs.existsSync(guvenliYol(yol)); i++) yol = `kaynaklar/tarama-${slug}-${i}.md`;
      const md = TARAMA.taramaMarkdown(konu || "Literatür", sonuclar, AYAR.atifStili);
      const p = guvenliYol(yol); fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, md);
      yay("dosyalar", dosyaListesi());
      gunluk("yazar", null, `📚 ${sonuclar.length} kaynak ${yol} dosyasına kaydedildi`);
      return json(res, 200, { ok: true, yol });
    }
    if (u.pathname === "/api/zotero/durum") {
      try {
        if (AYAR.mock) {
          return json(res, 200, {
            acik: true, connector: true, yerelApi: true, yerelApiIzin: true,
            surum: "7.0 (deneme)",
            koleksiyonlar: [
              { key: "MOCKCOL1", ad: "Tez Kaynaklarım", sayi: 4 },
              { key: "MOCKCOL2", ad: "Cerrahi Literatür", sayi: 2 }
            ],
            mesaj: "Deneme modu: Zotero 7 (örnek) bağlı · 2 koleksiyon hazır."
          });
        }
        return json(res, 200, await ZOTERO.yerelDurum());
      } catch (e) { return json(res, 400, { acik: false, hata: e.message }); }
    }
    if (u.pathname === "/api/zotero/aktar" && req.method === "POST") {
      const g = JSON.parse((await govdeOku(req, 1e7)).toString("utf8") || "{}");
      try {
        let kayitlar = [];
        let baslik = g.koleksiyonAd || g.dosyaAd || g.sorgu || "Zotero Kütüphanesi";
        if (g.icerik) {
          kayitlar = ZOTERO.kaynakDosyasiCoz(String(g.icerik), path.extname(g.dosyaAd || ""));
          if (!kayitlar.length) return json(res, 400, { hata: "Dosyada geçerli RIS, BibTeX (.bib) veya Zotero CSL-JSON kaydı bulunamadı." });
        } else if (AYAR.mock) {
          kayitlar = [
            { anahtar: "yilmaz2025clavien", baslik: "Clinical outcomes using Clavien-Dindo grading in minimally invasive surgery", yazarlar: ["Ahmet Yılmaz", "Ayşe Demir"], yil: 2025, dergi: "Annals of Surgery", cilt: "281", sayi: "3", sayfa: "412-420", doi: "10.1000/zotero-mock-1", url: "https://doi.org/10.1000/zotero-mock-1", ozet: "Zotero deneme koleksiyonundan aktarılan örnek klinik çalışma.", etiketler: ["cerrahi", "clavien-dindo"], kaynaklar: ["Zotero 7 Yerel API"] },
            { anahtar: "kaya2024care", baslik: "Adherence to CARE guidelines in surgical case series: systematic audit", yazarlar: ["Mehmet Kaya"], yil: 2024, dergi: "World Journal of Surgery", cilt: "48", sayi: "2", sayfa: "110-118", doi: "10.1000/zotero-mock-2", url: "https://doi.org/10.1000/zotero-mock-2", ozet: "Olgu sunumu raporlama kılavuzu denetim özeti.", etiketler: ["CARE"], kaynaklar: ["Zotero 7 Yerel API"] }
          ];
        } else {
          kayitlar = await ZOTERO.yerelOku({ koleksiyon: g.koleksiyon || "", sorgu: g.sorgu || "", limit: g.limit || 50, stil: AYAR.atifStili });
          if (!kayitlar.length) return json(res, 404, { hata: "Seçilen Zotero koleksiyonunda veya aramada kaynak bulunamadı." });
        }
        const slug = sadeAd(String(baslik).replace(/\.(ris|bib|json)$/i, "")).slice(0, 44) || "kutuphane";
        let yol = `kaynaklar/zotero-${slug}.md`;
        for (let i = 2; fs.existsSync(guvenliYol(yol)); i++) yol = `kaynaklar/zotero-${slug}-${i}.md`;
        const md = ZOTERO.zoteroMarkdown(baslik, kayitlar, AYAR.atifStili);
        const p = guvenliYol(yol); fs.mkdirSync(path.dirname(p), { recursive: true });
        fs.writeFileSync(p, md);
        yay("dosyalar", dosyaListesi());
        gunluk("yazar", null, `📚 Zotero'dan ${kayitlar.length} kaynak ${yol} dosyasına aktarıldı`);
        return json(res, 200, { ok: true, yol, sayi: kayitlar.length, baslik, ornekler: kayitlar.slice(0, 5) });
      } catch (e) { return json(res, 400, { hata: e.message }); }
    }
    if (u.pathname === "/api/zotero/gonder" && req.method === "POST") {
      const { sonuclar } = JSON.parse((await govdeOku(req, 2e6)).toString("utf8") || "{}");
      if (!Array.isArray(sonuclar) || !sonuclar.length) return json(res, 400, { hata: "Zotero'ya gönderilecek kaynak seçilmedi." });
      try {
        if (AYAR.mock) {
          gunluk("yazar", null, `📤 ${sonuclar.length} kaynak Zotero'ya gönderildi (deneme modu)`);
          return json(res, 200, { ok: true, sayi: sonuclar.length, mesaj: `Deneme modu: ${sonuclar.length} kaynak açık Zotero koleksiyonuna gönderildi.` });
        }
        const r = await ZOTERO.connectorGonder(sonuclar);
        gunluk("yazar", null, `📤 ${r.sayi} kaynak açık Zotero koleksiyonuna gönderildi`);
        return json(res, 200, r);
      } catch (e) { return json(res, 400, { hata: e.message }); }
    }
    if (u.pathname === "/api/zotero/disari" && req.method === "POST") {
      const { konu, sonuclar, bicim } = JSON.parse((await govdeOku(req, 2e6)).toString("utf8") || "{}");
      if (!Array.isArray(sonuclar) || !sonuclar.length) return json(res, 400, { hata: "Dışa aktarılacak kaynak seçilmedi." });
      const ext = bicim === "bib" ? "bib" : "ris";
      const icerik = ext === "bib" ? ZOTERO.bibYaz(sonuclar) : ZOTERO.risYaz(sonuclar);
      const ad = (sadeAd(konu || "zotero-kaynaklar").slice(0, 44) || "zotero-kaynaklar") + "." + ext;
      res.writeHead(200, {
        "Content-Type": ext === "bib" ? "application/x-bibtex; charset=utf-8" : "application/x-research-info-systems; charset=utf-8",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(ad)}`
      });
      return res.end(icerik);
    }
    if (u.pathname === "/api/guncelle/kontrol" && req.method === "POST") return json(res, 200, await guncelKontrol());
    if (u.pathname === "/api/guncelle" && req.method === "POST") {
      if (req.headers["x-tez-ofisi"] !== "1") return json(res, 403, { hata: "yasak" });
      const calisan = mesgul || [...gorevler.values()].some(g => g.durum === "calisiyor");
      if (calisan) return json(res, 409, { hata: "Ekip şu an çalışıyor. İş bitince güncelleyin." });
      if (guncelleniyor) return json(res, 409, { hata: "Güncelleme zaten sürüyor." });
      guncelleniyor = true;
      const r = await GUNCEL.cek();
      if (!r.ok) { guncelleniyor = false; return json(res, 500, { hata: r.mesaj }); }
      json(res, 200, { ok: true });
      console.log("\n  Güncelleme çekildi, yeni sürüm başlatılıyor…\n");
      setTimeout(yenidenBaslat, 300);
      return;
    }
    if (u.pathname === "/api/durum") return json(res, 200, {
      ajanlar: AJANLAR.map(a => { const ga = anaBeyinAjanGorunum(a); return { id: ga.id, ad: ga.ad, unvan: ga.unvan, renk: ga.renk, sac: ga.sac, ten: ga.ten, model: ajanModeli(ga), ...durumlar[a.id] }; }),
      gecmis: oturum.gecmis, gunluk: oturum.gunluk.slice(-120), kullanim: oturum.kullanim,
      dosyalar: dosyaListesi(), arsivSayisi: arsivSayisi(), mesgul, mock: AYAR.mock, surum: surumBilgi, guncelleme: guncelDurum, kurulum: kurulumDurumu(), aktifTez: oturum.aktifTez ? oturum.aktifTez.yol : null, anahtarVar: !!AYAR.apiKey, klasor: AYAR.calisma
    });
    if (u.pathname === "/api/indir") {
      try {
        const y = u.searchParams.get("yol");
        if (!y) return json(res, 400, { hata: "yol gerekli" });
        const p = guvenliYol(y);
        if (!fs.existsSync(p) || !fs.statSync(p).isFile()) return json(res, 404, { hata: "Dosya bulunamadı" });
        const ad = path.basename(p);
        const ext = path.extname(ad).toLowerCase();
        const mime = ext === ".docx" ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          : ext === ".pdf" ? "application/pdf"
          : ext === ".ris" ? "application/x-research-info-systems; charset=utf-8"
          : ext === ".bib" ? "application/x-bibtex; charset=utf-8"
          : ext === ".md" ? "text/markdown; charset=utf-8" : "application/octet-stream";
        res.writeHead(200, {
          "Content-Type": mime,
          "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(ad)}`
        });
        fs.createReadStream(p).pipe(res);
        return;
      } catch (e) { return json(res, 400, { hata: e.message }); }
    }
    if (u.pathname === "/api/word") {
      try {
        if (req.method === "POST") {
          const g = JSON.parse((await govdeOku(req, 5e6)).toString("utf8") || "{}");
          let metin = String(g.icerik || "");
          if (!metin && g.yol) {
            const p = guvenliYol(g.yol);
            if (/\.(md|txt)$/i.test(g.yol)) metin = fs.readFileSync(p, "utf8");
            else if (/\.(ris|bib)$/i.test(g.yol)) {
              const ham = fs.readFileSync(p, "utf8"), ks = ZOTERO.kaynakDosyasiCoz(ham, path.extname(g.yol));
              metin = ks.length ? ZOTERO.zoteroMarkdown(path.basename(g.yol), ks, AYAR.atifStili) : ham;
            } else metin = dosyaMetni(g.yol);
          }
          if (!metin.trim()) return json(res, 400, { hata: "Word oluşturulacak içerik boş." });
          const ad = g.ad || (g.yol ? path.basename(g.yol, path.extname(g.yol)) : "tez-ofisi-cikti");
          const wy = wordCiktiOlustur(ad, metin, null, !g.yol);
          return json(res, 200, { ok: true, yol: wy, indirmeUrl: "/api/indir?yol=" + encodeURIComponent(wy) });
        }
        const y = u.searchParams.get("yol");
        if (!y) return json(res, 400, { hata: "yol gerekli" });
        const p = guvenliYol(y);
        const metin = /\.(md|txt)$/i.test(y) ? fs.readFileSync(p, "utf8")
          : /\.(ris|bib)$/i.test(y) ? (() => { const ham = fs.readFileSync(p, "utf8"), ks = ZOTERO.kaynakDosyasiCoz(ham, path.extname(y)); return ks.length ? ZOTERO.zoteroMarkdown(path.basename(y), ks, AYAR.atifStili) : ham; })()
          : dosyaMetni(y);
        const ad = path.basename(y, path.extname(y)) + ".docx";
        const buf = DOCX.markdownToWordXml(metin, "Tez Ofisi · " + y);
        if (u.searchParams.get("kaydet") === "1") wordCiktiOlustur(path.basename(y, path.extname(y)), metin);
        res.writeHead(200, {
          "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(ad)}`
        });
        return res.end(buf);
      } catch (e) { return json(res, 400, { hata: e.message }); }
    }
    if (u.pathname === "/api/mesaj" && req.method === "POST") {
      const { metin, word, dosyalar } = JSON.parse((await govdeOku(req, 1e6)).toString("utf8") || "{}");
      if (!metin || !metin.trim()) return json(res, 400, { hata: "boş mesaj" });
      if (!AYAR.apiKey && !AYAR.mock) return json(res, 400, { hata: "EVREN API anahtarı girilmemiş. Sağ üstteki Kurulum düğmesinden kendi anahtarınızı girin." });
      json(res, 200, { ok: true });
      const ekListe = Array.isArray(dosyalar) ? dosyalar.filter(Boolean) : [];
      const tamMetin = metin.trim() + (ekListe.length ? `\n\n📎 Ekli dosyalar: ${ekListe.map(x => "`" + x + "`").join(", ")}` : "");
      yazarMesaji(tamMetin, { word, dosyalar: ekListe }).catch(e => { durum("koordinator", "bos", ""); koordinatorYanit("⚠️ Bir hata oluştu: " + e.message); mesgul = false; yay("mesgul", false); });
      return;
    }
    if (u.pathname === "/api/sentez" && req.method === "POST") {
      const { bolum } = JSON.parse((await govdeOku(req, 1e4)).toString("utf8") || "{}");
      const b = SENTEZ_BOLUMLERI.includes(bolum) ? bolum : "Belgenin tamamı";
      if (!AYAR.apiKey && !AYAR.mock) return json(res, 400, { hata: "EVREN API anahtarı girilmemiş. Kurulum ekranından kendi anahtarınızı girin." });
      if (mesgul) return json(res, 409, { hata: "Ekip şu an çalışıyor, bitince tekrar deneyin." });
      oturum.gecmis.push({ rol: "yazar", metin: `🧭 **${b}** için notlarımdan ve kaynaklarımdan sentez tablosu ve paragraf planı istiyorum.`, t: Date.now() }); kaydet();
      yay("sohbet", oturum.gecmis[oturum.gecmis.length - 1]);
      json(res, 200, { ok: true });
      isBaslat(() => sentezPlani(b));
      return;
    }
    if (u.pathname === "/api/taslak" && req.method === "POST") { // planı taslağa dök (yazarın açık isteği)
      const { plan, yazar_istegi } = JSON.parse((await govdeOku(req, 1e4)).toString("utf8") || "{}");
      if (!AYAR.apiKey && !AYAR.mock) return json(res, 400, { hata: "EVREN API anahtarı girilmemiş. Kurulum ekranından kendi anahtarınızı girin." });
      // Panel düğmesi yazarın kendi tıklamasıdır; Claude (MCP) ise yazarın açık sözünü aynen iletmek zorundadır
      if (req.headers["x-kaynak"] === "claude" && !taslakIstegiMi(yazar_istegi))
        return json(res, 400, { hata: "Taslak yalnızca yazar açıkça \"planı metne dök\" ya da \"taslağı yaz\" dediğinde yazılır. yazar_istegi alanına yazarın bu sözünü aynen yaz; yazar böyle demediyse taslak yazdırma, paragraf planını öner." });
      if (plan && !/^notlar\/paragraf-plani-[^/]+\.md$/.test(plan)) return json(res, 400, { hata: "plan, notlar/paragraf-plani-<bölüm>.md biçiminde olmalı." });
      if (plan && !fs.existsSync(guvenliYol(plan))) return json(res, 404, { hata: "Paragraf planı bulunamadı: " + plan + ". Önce Plan çıkar." });
      if (mesgul) return json(res, 409, { hata: "Ekip şu an çalışıyor, bitince tekrar deneyin." });
      const istek = req.headers["x-kaynak"] === "claude" ? String(yazar_istegi).trim()
        : plan ? `✍️ \`${plan}\` planını metne dök.` : "✍️ Son paragraf planını metne dök.";
      oturum.gecmis.push({ rol: "yazar", metin: istek, t: Date.now() }); kaydet();
      yay("sohbet", oturum.gecmis[oturum.gecmis.length - 1]);
      json(res, 200, { ok: true });
      isBaslat(() => taslakYaz(istek, plan || null));
      return;
    }
    if (u.pathname === "/api/analiz" && req.method === "POST") {
      const { yol } = JSON.parse((await govdeOku(req, 1e5)).toString("utf8") || "{}");
      try {
        const p = guvenliYol(yol);
        if (!fs.existsSync(p)) return json(res, 404, { hata: "Dosya bulunamadı: " + yol });
        if (!/\.pdf$/i.test(yol || "")) bolumle(yol);
      } catch (e) { return json(res, 400, { hata: e.message }); }
      if (mesgul) return json(res, 409, { hata: "Ekip şu an çalışıyor, bitince tekrar deneyin." });
      oturum.gecmis.push({ rol: "yazar", metin: `📘 **${yol}** tezini analiz edip geliştirme planı çıkarmanızı istiyorum.`, t: Date.now() }); kaydet();
      yay("sohbet", oturum.gecmis[oturum.gecmis.length - 1]);
      json(res, 200, { ok: true });
      isBaslat(() => tezAnalizi(yol));
      return;
    }
    // --- Claude (MCP) uç noktaları ---
    if (u.pathname === "/api/claude/durum" && req.method === "POST") {
      const v = JSON.parse((await govdeOku(req, 1e5)).toString("utf8") || "{}");
      if (v.is !== undefined) { claudeOtoEtiket = false; isAta("claude", v.is, true); }
      claudeDurum(v.durum || "dusunuyor", v.metin || "", v.yer); return json(res, 200, { ok: true });
    }
    if (u.pathname === "/api/claude/sohbet" && req.method === "POST") {
      const v = JSON.parse((await govdeOku(req, 2e6)).toString("utf8") || "{}");
      const rol = v.rol === "yazar" ? "yazar" : "claude";
      const ab = aktifIstemciBilgisi();
      sohbeteEkle({ rol, metin: String(v.metin || ""), kaynak: rol === "yazar" ? "claude-uygulamasi" : undefined, istemci: ab.ad, istemciTur: ab.tur });
      if (rol === "claude") { gunluk("claude", "yazar", String(v.metin || "").slice(0, 200)); claudeDurum("konusuyor", "Yazara yazıyorum", "masa"); }
      else gunluk("yazar", "claude", String(v.metin || "").slice(0, 200));
      return json(res, 200, { ok: true });
    }
    if (u.pathname === "/api/claude/calisma" && req.method === "POST") { // çalışma oturumu: sohbete yansıtma aç/kapat
      const v = JSON.parse((await govdeOku(req, 2e6)).toString("utf8") || "{}");
      const ab = aktifIstemciBilgisi();
      if (v.basla) {
        oturum.yansit = true;
        sohbeteEkle({ rol: "yazar", metin: String(v.istek || ""), kaynak: "claude-uygulamasi", istemci: ab.ad, istemciTur: ab.tur });
        gunluk("yazar", "claude", String(v.istek || "").slice(0, 200));
        claudeOtoEtiket = false; isAta("claude", v.ozet || v.istek, true); claudeDurum("dusunuyor", "İsteği planlıyorum");
      } else {
        if (v.sonuc) {
          let wordYol = null;
          if (v.word !== false && String(v.sonuc).trim().length > 120) {
            try { wordYol = wordCiktiOlustur("calisma-raporu", String(v.sonuc), `${ab.ad} · Tez Ofisi`, true); } catch {}
          }
          sohbeteEkle({ rol: "claude", metin: String(v.sonuc), istemci: ab.ad, istemciTur: ab.tur, ...(wordYol ? { wordYol } : {}) });
          gunluk("claude", "yazar", String(v.sonuc).slice(0, 200));
        }
        oturum.yansit = false; kaydet(); isAta("claude", ""); claudeDurum("bos", "");
      }
      return json(res, 200, { ok: true, yansit: !!oturum.yansit });
    }
    if (u.pathname === "/api/gorev" && req.method === "POST") {
      const v = JSON.parse((await govdeOku(req, 2e6)).toString("utf8") || "{}");
      const liste = Array.isArray(v.gorevler) ? v.gorevler : [v];
      const ab = aktifIstemciBilgisi();
      try {
        claudeDurum("toplanti", liste.length > 1 ? `${liste.length} görev dağıtıyorum` : "Görev veriyorum");
        for (const x of liste) durum(x.ajan, "toplanti", `${ab.ad} görev veriyor`);
        const sonuc = liste.map(x => gorevOzeti(gorevBaslat(x.ajan, x.gorev, v.baglam, "claude", x.ozet)));
        if (!durumlar.claude.kalici || claudeOtoEtiket) { claudeOtoEtiket = true; isAta("claude", `Ekipte ${[...gorevler.values()].filter(x => x.durum === "calisiyor").length} görevi yönetiyor`, true); }
        return json(res, 200, { gorevler: sonuc });
      } catch (e) { return json(res, 400, { hata: e.message }); }
    }
    if (u.pathname === "/api/gorev") {
      const ids = (u.searchParams.get("id") || "").split(",").filter(Boolean);
      const sn = Math.min(55, Number(u.searchParams.get("bekle") || 0));
      const liste = await gorevBekle(ids.length ? ids : [...gorevler.keys()].slice(-10), sn);
      return json(res, 200, { gorevler: liste.map(gorevOzeti) });
    }
    if (u.pathname === "/api/bolumler") {
      try {
        const y = u.searchParams.get("yol");
        if (/\.pdf$/i.test(y || "")) await pdfHazirlaGoreli(y);
        return json(res, 200, { yol: y, bolumler: bolumle(y).map(b => ({ no: b.no, baslik: b.baslik, karakter: b.uzunluk })) });
      } catch (e) { return json(res, 400, { hata: e.message }); }
    }
    if (u.pathname === "/api/bolum") {
      try {
        const y = u.searchParams.get("yol");
        if (/\.pdf$/i.test(y || "")) await pdfHazirlaGoreli(y);
        const b = bolumle(y).find(x => x.no === Number(u.searchParams.get("no")));
        return b ? json(res, 200, b) : json(res, 404, { hata: "bölüm yok" });
      } catch (e) { return json(res, 400, { hata: e.message }); }
    }
    if (u.pathname === "/api/not" && req.method === "POST") {
      const v = JSON.parse((await govdeOku(req, 5e6)).toString("utf8") || "{}");
      let yol = String(v.yol || "notlar/ana-beyin.md"); if (!yol.startsWith("notlar/")) yol = "notlar/" + path.basename(yol); if (!/\.md$/i.test(yol)) yol += ".md";
      const ab = aktifIstemciBilgisi();
      try { notYaz(yol, `${ab.ad} (Ana Beyin)`, String(v.icerik || "")); gunluk("claude", null, "📝 " + yol + " kaydedildi"); claudeDurum("yaziyor", "Not yazıyorum"); return json(res, 200, { ok: true, yol }); }
      catch (e) { return json(res, 400, { hata: e.message }); }
    }
    if ((u.pathname === "/api/dosya/sil" && req.method === "POST") || (u.pathname === "/api/dosya" && req.method === "DELETE")) {
      if (mesgul || [...gorevler.values()].some(g => g.durum === "calisiyor")) {
        return json(res, 409, { hata: "Ekip şu an çalışıyor; işlem bitince dosya silebilirsiniz." });
      }
      try {
        const g = req.method === "DELETE" ? { yol: u.searchParams.get("yol") } : JSON.parse((await govdeOku(req, 5e5)).toString("utf8") || "{}");
        const hedefler = Array.isArray(g.yollar) ? g.yollar : (g.yol ? [g.yol] : []);
        if (!hedefler.length) return json(res, 400, { hata: "Silinecek dosya seçilmedi." });
        const silinenler = [];
        for (const h of hedefler) silinenler.push(tekDosyaSil(h));
        const liste = dosyaListesi(), arsiv = arsivSayisi();
        yay("dosyalar", liste); yay("arsiv", { sayi: arsiv });
        gunluk("yazar", null, `🗑️ Silindi: ${silinenler.join(", ")}`);
        return json(res, 200, { ok: true, silinenler, dosyalar: liste, arsivSayisi: arsiv });
      } catch (e) { return json(res, 400, { hata: e.message }); }
    }
    if (u.pathname === "/api/klasor/temizle" && req.method === "POST") {
      if (mesgul || [...gorevler.values()].some(g => g.durum === "calisiyor")) {
        return json(res, 409, { hata: "Ekip şu an çalışıyor; işlem bitince klasör temizleyebilirsiniz." });
      }
      try {
        const g = JSON.parse((await govdeOku(req, 5e4)).toString("utf8") || "{}");
        const sayi = klasorTemizle(g.klasor);
        const liste = dosyaListesi(), arsiv = arsivSayisi();
        yay("dosyalar", liste); yay("arsiv", { sayi: arsiv });
        gunluk("yazar", null, g.klasor === ARSIV_KLASOR ? `🧹 ${sayi} eski yedek sürüm silindi` : `🧹 ${g.klasor}/ klasörü temizlendi (${sayi} dosya silindi)`);
        return json(res, 200, { ok: true, silinenSayi: sayi, dosyalar: liste, arsivSayisi: arsiv });
      } catch (e) { return json(res, 400, { hata: e.message }); }
    }
    if (u.pathname === "/api/dosya") {
      const yol = yolBul(u.searchParams.get("yol"));
      if (u.searchParams.get("kim") === "claude") claudeDurum("okuyor", "Okuyorum: " + path.basename(yol || ""), String(yol).startsWith("kaynaklar") ? "kutuphane" : "masa");
      try {
        if (/\.pdf$/i.test(yol || "")) await pdfHazirlaGoreli(yol);
        return json(res, 200, { yol, metin: dosyaMetni(yol) });
      } catch (e) { return json(res, 400, { hata: e.message }); }
    }
    if (u.pathname === "/api/yukle" && req.method === "POST") {
      const hedef = ["taslak", "notlarim"].includes(u.searchParams.get("klasor")) ? u.searchParams.get("klasor") : "kaynaklar";
      const ad = path.basename(u.searchParams.get("ad") || "dosya.txt");
      const goreli = hedef + "/" + ad;
      const veri = await govdeOku(req, 100e6), hedefYol = guvenliYol(goreli);
      if (fs.existsSync(hedefYol)) { // eski sürümü yedekle
        onbellekTemizle(goreli);
        const dmg = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
        const ext = path.extname(ad), yedek = guvenliYol(`${hedef}/eski-surumler/${path.basename(ad, ext)}_${dmg}${ext}`);
        fs.mkdirSync(path.dirname(yedek), { recursive: true }); fs.renameSync(hedefYol, yedek);
        yay("arsiv", { sayi: arsivSayisi() });
        gunluk("yazar", null, `🗂️ ${ad} güncellendi, eski sürüm yedeklendi`);
      }
      fs.writeFileSync(hedefYol, veri);
      yay("dosyalar", dosyaListesi());
      let pdfBilgi = null;
      if (/\.pdf$/i.test(ad)) {
        try {
          const info = PDF.pdfMetinCikar(veri);
          pdfBilgi = { sayfaSayisi: info.sayfaSayisi, taranmis: info.taranmisMi, sifreli: !!info.sifreliMi };
          if (!info.taranmisMi) await pdfHazirlaGoreli(goreli, { motor: "salt-metin" });
          else {
            gunluk("yazar", null, `📄 ${ad} taranmış/şifreli PDF olarak algılandı (${info.sayfaSayisi} sayfa); OCR başlatılıyor…`);
            pdfHazirlaGoreli(goreli, { motor: "otomatik", onIlerleme: (m, y) => ilerleme(m, y) })
              .then(r => { ilerleme("", 100); gunluk("yazar", null, `📄 ${ad} tarandı (${r.yontem}, ${r.sayfaSayisi} sayfa${r.ocrGerekli ? " · OCR yetersiz" : ""})`); })
              .catch(e => { ilerleme("", 100); gunluk("yazar", null, `⚠️ PDF okuma hatası (${ad}): ${e.message}`); });
          }
        } catch (e) {
          if (/Geçersiz veya bozuk PDF/.test(e.message)) {
            pdfBilgi = { sayfaSayisi: 0, taranmis: false, gecersiz: true, hata: e.message };
            gunluk("yazar", null, `⚠️ ${ad}: ${e.message}`);
          } else {
            pdfBilgi = { sayfaSayisi: 0, taranmis: true, hata: e.message };
            gunluk("yazar", null, `📄 ${ad} doğrudan çözülemedi; OCR/görsel tarama deneniyor…`);
            pdfHazirlaGoreli(goreli, { motor: "otomatik", onIlerleme: (m, y) => ilerleme(m, y) })
              .then(r => { ilerleme("", 100); gunluk("yazar", null, `📄 ${ad} tarandı (${r.yontem}, ${r.sayfaSayisi} sayfa)`); })
              .catch(err => { ilerleme("", 100); gunluk("yazar", null, `⚠️ PDF okuma hatası (${ad}): ${err.message}`); });
          }
        }
      }
      return json(res, 200, { ok: true, yol: goreli, pdf: pdfBilgi });
    }
    if (u.pathname === "/api/sifirla" && req.method === "POST") {
      oturum.gecmis = []; oturum.gunluk = []; kaydet(); return json(res, 200, { ok: true });
    }
    // statik
    let p = u.pathname === "/" ? "/index.html" : u.pathname;
    const dosya = path.join(ROOT, "public", path.normalize(p).replace(/^(\.\.[\/\\])+/, ""));
    if (!dosya.startsWith(path.join(ROOT, "public")) || !fs.existsSync(dosya)) { res.writeHead(404); return res.end("yok"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(dosya)] || "application/octet-stream" });
    fs.createReadStream(dosya).pipe(res);
  } catch (e) { json(res, 500, { hata: e.message }); }
});

let devralDenendi = false;
sunucu.on("error", async e => {
  if (e.code !== "EADDRINUSE") { console.error(e); process.exit(1); }
  const adres = `http://127.0.0.1:${AYAR.port}`;
  let tezOfisi = false;
  try { tezOfisi = !!(await (await fetch(adres + "/api/durum")).json()).ajanlar; } catch {}
  if (tezOfisi && !devralDenendi) {
    devralDenendi = true;
    console.log("  Açık bir Tez Ofisi bulundu, kapatılıp yerine bu sürüm açılıyor…");
    try { await fetch(adres + "/api/kapat", { method: "POST", headers: { "X-Tez-Ofisi": "1" } }); } catch {}
    for (let i = 0; i < 20; i++) { await bekle(300); try { await fetch(adres + "/api/durum"); } catch { return sunucu.listen(AYAR.port, "127.0.0.1"); } }
  }
  console.log(`\n!! ${AYAR.port} portu başka bir program tarafından kullanılıyor${tezOfisi ? " (eski bir Tez Ofisi penceresi olabilir; o pencereyi kapatın)" : ""}.` +
    `\n   Kapatmak için PowerShell: Get-NetTCPConnection -LocalPort ${AYAR.port} -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }` +
    `\n   ya da config.json içindeki "port" değerini değiştirin.\n`);
  process.exitCode = 1;
});
// Otomatik kapanma: panel penceresi kapalı, ekip boşta ve kimse istek atmıyorsa sunucu kendini kapatır
setInterval(() => {
  if (!AYAR.otoKapanDakika) return;
  const calisan = mesgul || [...gorevler.values()].some(g => g.durum === "calisiyor");
  if (istemciler.size === 0 && !calisan && Date.now() - sonEtkinlik > AYAR.otoKapanDakika * 60000) {
    console.log(`\n  ${AYAR.otoKapanDakika} dakikadır açık pencere ve iş yok; Tez Ofisi kapanıyor.\n`);
    process.exit(0);
  }
}, 20000).unref();
function yarimKalanlariSurdur() {
  let kayit = []; try { kayit = JSON.parse(fs.readFileSync(GOREV_DOSYA, "utf8")); } catch { return; }
  for (const g of kayit) { const n = Number(String(g.id).slice(1)); if (n > gorevSayac) gorevSayac = n; if (g.durum !== "calisiyor") gorevler.set(g.id, Object.assign(g, { bekleyenler: [] })); }
  const yarim = kayit.filter(g => g.durum === "calisiyor");
  if (yarim.length) console.log(`  ${yarim.length} yarım kalan görev kaldığı yerden sürdürülüyor.`);
  for (const g of yarim) { try { gorevBaslat(g.ajan, g.gorev, g.baglam, g.kimden || "claude", g.ozet, g); } catch (e) { console.log("  Görev sürdürülemedi: " + e.message); } }
}
sunucu.requestTimeout = 0;
sunucu.listen(AYAR.port, "127.0.0.1", () => {
  const adres = `http://localhost:${AYAR.port}`;
  setTimeout(yarimKalanlariSurdur, 1500);
  try { // Claude ayarlarını yeni bir yere taşıdıysa bağlantıyı oraya da ekle (yalnızca daha önce bağlanmışsa)
    const e = CLAUDE_KUR.esitle();
    if (e.degisti) console.log("  Claude bağlantısı yeni ayar dosyasına da eklendi. Claude'u tamamen kapatıp açın.");
  } catch (e) { console.log("  Claude bağlantısı denetlenemedi: " + e.message); }
  console.log(`\n  Tez Ofisi çalışıyor: ${adres}\n  Çalışma klasörü: ${AYAR.calisma}${AYAR.mock ? "\n  (DENEME MODU — EVREN'e istek gitmiyor)" : ""}\n  Kapatmak için bu pencereyi kapatın.\n`);
  if (AYAR.tarayiciAc && !process.env.TEZ_NO_BROWSER) {
    const k = process.platform === "win32" ? `start "" ${adres}` : process.platform === "darwin" ? `open ${adres}` : `xdg-open ${adres}`;
    exec(k, () => {});
  }
});
