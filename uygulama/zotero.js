// Zotero uyumluluk modülü — yerel Zotero Connector / Zotero 7 API + RIS, BibTeX, CSL-JSON (bağımlılıksız, Node 18+)
"use strict";

const TARAMA = require("./tarama");

const ZOTERO_VARSAYILAN = "http://127.0.0.1:23119";
const ZOTERO_HDR = { "User-Agent": "TezOfisi/1.0 (https://github.com/TahasCreations/R-mr-mAkademic)" };

function temelUrl(baseUrl) {
  return String(baseUrl || process.env.ZOTERO_LOCAL_URL || ZOTERO_VARSAYILAN).replace(/\/+$/, "");
}

function normDoi(d) {
  return String(d || "").replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").trim().toLowerCase();
}

function kisiAdinaCevir(ad) {
  const s = String(ad || "").trim();
  if (!s) return "";
  if (s.includes(",")) {
    const [soyad, ...on] = s.split(",").map(x => x.trim());
    const bir = [on.join(" ").trim(), soyad].filter(Boolean).join(" ").trim();
    return bir;
  }
  return s;
}

function zoteroCreatorYap(ad) {
  const s = kisiAdinaCevir(ad).trim();
  if (!s) return null;
  const p = s.split(/\s+/);
  if (p.length === 1) return { creatorType: "author", lastName: p[0], firstName: "" };
  const lastName = p.pop();
  return { creatorType: "author", firstName: p.join(" "), lastName };
}

function asciiSlug(s) {
  return String(s || "")
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşü]/g, c => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" }[c]))
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}

function latexTemizle(s) {
  let t = String(s || "").trim();
  const esle = [
    [/\\c\{([cCsS])\}/g, (_, a) => a === "c" ? "ç" : a === "C" ? "Ç" : a === "s" ? "ş" : "Ş"],
    [/\\u\{([gG])\}/g, (_, a) => a === "g" ? "ğ" : "Ğ"],
    [/\\\.\{I\}|\\\.I/g, "İ"],
    [/\{\\i\}|\\i(?![a-zA-Z])/g, "ı"],
    [/\\"\{?([uUoOaAiIeE])\}?/g, (_, c) => ({ u: "ü", U: "Ü", o: "ö", O: "Ö", a: "ä", A: "Ä", i: "ï", I: "Ï", e: "ë", E: "Ë" }[c] || c)],
    [/\\'\{?([aAeEiIoOuUcCnNsSzZ])\}?/g, (_, c) => ({ a: "á", A: "Á", e: "é", E: "É", i: "í", I: "Í", o: "ó", O: "Ó", u: "ú", U: "Ú", c: "ć", s: "ś" }[c] || c)],
    [/\\([&%$#_])/g, "$1"],
    [/--+/g, "–"]
  ];
  for (const [re, rep] of esle) t = t.replace(re, rep);
  return t.replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
}

// ---------- RIS Okuyucu / Yazıcı ----------
function risOku(metin) {
  const satirlar = String(metin || "").replace(/^\uFEFF/, "").split(/\r?\n/);
  const kayitlar = [];
  let cur = null, sonTag = null;
  const kapat = () => {
    if (!cur || !cur.baslik) return;
    cur.doi = normDoi(cur.doi);
    if (!cur.url && cur.doi) cur.url = "https://doi.org/" + cur.doi;
    kayitlar.push(cur);
  };
  for (const raw of satirlar) {
    const m = raw.match(/^([A-Z0-9]{2})\s{1,2}-\s?(.*)$/);
    if (m) {
      const tag = m[1], val = m[2].trim();
      if (tag === "TY") { kapat(); cur = { tur: val, baslik: "", yazarlar: [], yil: null, dergi: "", cilt: "", sayi: "", sayfa: "", basSayfa: "", bitSayfa: "", doi: "", url: "", ozet: "", etiketler: [], dosya: "", kaynaklar: ["Zotero (RIS)"] }; sonTag = tag; continue; }
      if (!cur) continue;
      if (tag === "ER") { cur.sayfa = cur.sayfa || (cur.basSayfa ? (cur.bitSayfa ? `${cur.basSayfa}-${cur.bitSayfa}` : cur.basSayfa) : ""); kapat(); cur = null; sonTag = null; continue; }
      sonTag = tag;
      if (["TI", "T1", "CT"].includes(tag) && !cur.baslik) cur.baslik = val;
      else if (["AU", "A1"].includes(tag) && val) cur.yazarlar.push(kisiAdinaCevir(val));
      else if (["PY", "Y1", "DA"].includes(tag) && !cur.yil) { const ym = val.match(/\b(18|19|20)\d{2}\b/); if (ym) cur.yil = Number(ym[0]); }
      else if (["JO", "JF", "T2", "JA", "BT"].includes(tag) && !cur.dergi) cur.dergi = val;
      else if (tag === "VL" && !cur.cilt) cur.cilt = val;
      else if (tag === "IS" && !cur.sayi) cur.sayi = val;
      else if (tag === "SP" && !cur.basSayfa) cur.basSayfa = val;
      else if (tag === "EP" && !cur.bitSayfa) cur.bitSayfa = val;
      else if (tag === "DO" && !cur.doi) cur.doi = val;
      else if (tag === "UR" && !cur.url) cur.url = val;
      else if (["AB", "N2"].includes(tag)) cur.ozet = cur.ozet ? cur.ozet + " " + val : val;
      else if (tag === "KW" && val) cur.etiketler.push(val);
      else if (tag === "L1" && !cur.dosya) cur.dosya = val;
    } else if (cur && sonTag && raw.trim()) {
      if (["AB", "N2"].includes(sonTag)) cur.ozet += " " + raw.trim();
      else if (["TI", "T1"].includes(sonTag)) cur.baslik += " " + raw.trim();
    }
  }
  kapat();
  return kayitlar.map(k => ({
    baslik: k.baslik.trim(), yazarlar: k.yazarlar, yil: k.yil, dergi: k.dergi,
    cilt: k.cilt, sayi: k.sayi, sayfa: k.sayfa, doi: k.doi, url: k.url,
    ozet: k.ozet.trim(), etiketler: k.etiketler, dosya: k.dosya,
    tur: k.tur, kaynaklar: k.kaynaklar
  }));
}

function risYaz(kayitlar) {
  const out = [];
  for (const k of kayitlar || []) {
    if (!k || !k.baslik) continue;
    const tip = /conf|proc/i.test(k.tur || "") ? "CONF" : /book|chap/i.test(k.tur || "") ? "BOOK" : "JOUR";
    out.push(`TY  - ${tip}`);
    out.push(`TI  - ${String(k.baslik).replace(/\r?\n/g, " ").trim()}`);
    for (const y of k.yazarlar || []) {
      const p = kisiAdinaCevir(y).split(/\s+/);
      const formatted = p.length > 1 ? `${p[p.length - 1]}, ${p.slice(0, -1).join(" ")}` : (p[0] || "");
      if (formatted) out.push(`AU  - ${formatted}`);
    }
    if (k.yil) out.push(`PY  - ${k.yil}`);
    if (k.dergi) out.push(`JO  - ${String(k.dergi).replace(/\r?\n/g, " ").trim()}`);
    if (k.cilt) out.push(`VL  - ${k.cilt}`);
    if (k.sayi) out.push(`IS  - ${k.sayi}`);
    if (k.sayfa) {
      const [sp, ep] = String(k.sayfa).split(/[-–]/).map(x => x.trim());
      if (sp) out.push(`SP  - ${sp}`);
      if (ep) out.push(`EP  - ${ep}`);
    }
    if (k.doi) out.push(`DO  - ${normDoi(k.doi)}`);
    if (k.url) out.push(`UR  - ${k.url}`);
    if (k.pdfUrl) out.push(`L1  - ${k.pdfUrl}`);
    if (k.ozet) out.push(`AB  - ${String(k.ozet).replace(/\r?\n/g, " ").trim()}`);
    out.push("ER  - ", "");
  }
  return out.join("\r\n");
}

// ---------- BibTeX Okuyucu / Yazıcı ----------
function bibDegerOku(s, i) {
  while (i < s.length && /\s/.test(s[i])) i++;
  if (i >= s.length) return ["", i];
  const c = s[i];
  if (c === "{" || c === '"') {
    const bit = c === "{" ? "}" : '"';
    let depth = c === "{" ? 1 : 0, j = i + 1;
    while (j < s.length) {
      if (s[j] === "\\" && j + 1 < s.length) { j += 2; continue; }
      if (c === "{") {
        if (s[j] === "{") depth++;
        else if (s[j] === "}") { depth--; if (depth === 0) { j++; break; } }
      } else if (s[j] === bit) { j++; break; }
      j++;
    }
    return [s.slice(i + 1, j - 1), j];
  }
  let j = i;
  while (j < s.length && !/[,}\r\n]/.test(s[j])) j++;
  return [s.slice(i, j).trim(), j];
}

function bibOku(metin) {
  const s = String(metin || "").replace(/^\uFEFF/, "");
  const kayitlar = [];
  let i = 0;
  while (i < s.length) {
    const at = s.indexOf("@", i);
    if (at < 0) break;
    const tipM = s.slice(at + 1).match(/^([a-zA-Z]+)\s*([({])/);
    if (!tipM) { i = at + 1; continue; }
    const tip = tipM[1].toLowerCase();
    if (["comment", "preamble", "string"].includes(tip)) {
      // Atla: dengeli parantez sonuna kadar git
      let j = at + 1 + tipM[0].length, d = 1;
      const ac = tipM[2], kap = ac === "{" ? "}" : ")";
      while (j < s.length && d > 0) { if (s[j] === ac) d++; else if (s[j] === kap) d--; j++; }
      i = j; continue;
    }
    const ac = tipM[2], kap = ac === "{" ? "}" : ")";
    let p = at + 1 + tipM[0].length;
    const virg = s.indexOf(",", p);
    const key = virg > 0 ? s.slice(p, virg).trim() : "";
    p = virg > 0 ? virg + 1 : p;
    const alan = {};
    while (p < s.length) {
      while (p < s.length && /[\s,]/.test(s[p])) p++;
      if (p >= s.length || s[p] === kap) { p++; break; }
      const fm = s.slice(p).match(/^([a-zA-Z0-9_-]+)\s*=\s*/);
      if (!fm) { p++; continue; }
      p += fm[0].length;
      const [val, next] = bibDegerOku(s, p);
      alan[fm[1].toLowerCase()] = latexTemizle(val);
      p = next;
    }
    i = p;
    if (!alan.title) continue;
    const rawAuth = alan.author || alan.editor || "";
    const yazarlar = rawAuth ? rawAuth.split(/\s+and\s+/i).map(kisiAdinaCevir).filter(Boolean) : [];
    const ym = String(alan.year || alan.date || "").match(/\b(18|19|20)\d{2}\b/);
    const doi = normDoi(alan.doi);
    kayitlar.push({
      anahtar: key,
      tur: tip,
      baslik: alan.title,
      yazarlar,
      yil: ym ? Number(ym[0]) : null,
      dergi: alan.journal || alan.journaltitle || alan.booktitle || alan.publisher || "",
      cilt: alan.volume || "",
      sayi: alan.number || alan.issue || "",
      sayfa: (alan.pages || "").replace(/--+|–/g, "-"),
      doi,
      url: alan.url || (doi ? "https://doi.org/" + doi : ""),
      ozet: alan.abstract || "",
      etiketler: alan.keywords ? alan.keywords.split(/[,;]/).map(x => x.trim()).filter(Boolean) : [],
      dosya: alan.file || "",
      kaynaklar: ["Zotero (BibTeX)"]
    });
  }
  return kayitlar;
}

function bibYaz(kayitlar) {
  const kullanilan = new Set();
  const out = [];
  for (const k of kayitlar || []) {
    if (!k || !k.baslik) continue;
    const tip = /conf|proc/i.test(k.tur || "") ? "inproceedings" : /book/i.test(k.tur || "") ? "book" : "article";
    const ilkYazar = ((k.yazarlar && k.yazarlar[0]) ? kisiAdinaCevir(k.yazarlar[0]).split(/\s+/).pop() : "kaynak");
    const ilkKelime = (k.baslik.split(/\s+/).find(w => asciiSlug(w).length >= 3) || "calisma");
    let baz = (asciiSlug(ilkYazar) || "kaynak") + (k.yil || "") + asciiSlug(ilkKelime).slice(0, 12);
    let anahtar = k.anahtar || baz || "ref";
    if (kullanilan.has(anahtar)) {
      let ek = "a";
      while (kullanilan.has(anahtar + ek)) ek = String.fromCharCode(ek.charCodeAt(0) + 1);
      anahtar += ek;
    }
    kullanilan.add(anahtar);

    const f = [];
    f.push(`  title = {${String(k.baslik).replace(/[{}]/g, "")}}`);
    if (k.yazarlar && k.yazarlar.length) {
      const ys = k.yazarlar.map(y => {
        const p = kisiAdinaCevir(y).split(/\s+/);
        return p.length > 1 ? `${p[p.length - 1]}, ${p.slice(0, -1).join(" ")}` : p[0];
      }).join(" and ");
      f.push(`  author = {${ys}}`);
    }
    if (k.yil) f.push(`  year = {${k.yil}}`);
    if (k.dergi) f.push(`  ${tip === "inproceedings" ? "booktitle" : "journal"} = {${String(k.dergi).replace(/[{}]/g, "")}}`);
    if (k.cilt) f.push(`  volume = {${k.cilt}}`);
    if (k.sayi) f.push(`  number = {${k.sayi}}`);
    if (k.sayfa) f.push(`  pages = {${String(k.sayfa).replace(/\s*-\s*/g, "--")}}`);
    if (k.doi) f.push(`  doi = {${normDoi(k.doi)}}`);
    if (k.url) f.push(`  url = {${k.url}}`);
    if (k.ozet) f.push(`  abstract = {${String(k.ozet).replace(/[{}]/g, "").replace(/\r?\n/g, " ")}}`);
    out.push(`@${tip}{${anahtar},\n${f.join(",\n")}\n}`);
  }
  return out.join("\n\n") + (out.length ? "\n" : "");
}

// ---------- CSL-JSON Okuyucu (Zotero JSON Export) ----------
function cslJsonOku(metin) {
  let veri;
  try { veri = JSON.parse(String(metin || "").replace(/^\uFEFF/, "")); } catch { return []; }
  const arr = Array.isArray(veri) ? veri : (veri && Array.isArray(veri.items) ? veri.items : []);
  if (!arr.length) return [];
  return arr.filter(x => x && typeof x === "object" && (x.title || x.id)).map(x => {
    const yazarlar = (x.author || []).map(a => a.literal || [a.given, a.family].filter(Boolean).join(" ")).filter(Boolean);
    const dp = x.issued && x.issued["date-parts"] && x.issued["date-parts"][0];
    const yil = dp && dp[0] ? Number(dp[0]) : null;
    const doi = normDoi(x.DOI || x.doi);
    return {
      anahtar: x.id || "",
      tur: x.type || "article-journal",
      baslik: String(x.title || "").trim(),
      yazarlar,
      yil,
      dergi: x["container-title"] || x.publisher || "",
      cilt: x.volume ? String(x.volume) : "",
      sayi: x.issue ? String(x.issue) : "",
      sayfa: x.page ? String(x.page) : "",
      doi,
      url: x.URL || x.url || (doi ? "https://doi.org/" + doi : ""),
      ozet: String(x.abstract || "").trim(),
      etiketler: [],
      kaynaklar: ["Zotero (CSL-JSON)"]
    };
  }).filter(x => x.baslik);
}

// ---------- Dosyadan otomatik Zotero/kaynakça ayrıştırıcı ----------
function kaynakDosyasiCoz(icerik, uzanti = "") {
  const ext = String(uzanti || "").toLowerCase();
  const s = String(icerik || "").replace(/^\uFEFF/, "").trim();
  if (!s) return [];
  if (ext === ".ris" || /^TY\s{1,2}-/m.test(s)) return risOku(s);
  if (ext === ".bib" || /@[a-zA-Z]+\s*[{(]/.test(s)) return bibOku(s);
  if (ext === ".json" || s.startsWith("[")) return cslJsonOku(s);
  return [];
}

function zoteroMarkdown(baslik, kayitlar, stil = "APA 7") {
  const list = (kayitlar || []).map((k, i) => {
    const kunye = TARAMA.kunyeOlustur(k, stil);
    const ek = [
      k.anahtar ? `BibTeX anahtarı: \`${k.anahtar}\`` : "",
      k.etiketler && k.etiketler.length ? `Etiketler: ${k.etiketler.slice(0, 8).join(", ")}` : "",
      k.dosya ? `Ekli dosya: ${k.dosya}` : ""
    ].filter(Boolean).join(" · ");
    return `## ${i + 1}. ${k.baslik} (${k.yil || "t.y."})\n` +
      `- **Atıf künyesi (${stil}):** ${kunye}\n` +
      (k.doi ? `- **DOI:** https://doi.org/${normDoi(k.doi)}\n` : (k.url ? `- **Bağlantı:** ${k.url}\n` : "")) +
      (ek ? `- **Zotero bilgisi:** ${ek}\n` : "") +
      (k.ozet ? `- **Özet:** ${k.ozet.slice(0, 1200)}\n` : "");
  });
  return `# Zotero Kaynak Koleksiyonu: ${baslik}\n` +
    `> Aktarım tarihi: ${new Date().toLocaleString("tr-TR")} · Toplam ${list.length} kaynak · Stil: ${stil}\n\n` +
    list.join("\n");
}

// ---------- Canlı Zotero Masaüstü Bağlantısı (localhost:23119) ----------
async function zoteroIstek(yol, opts = {}, baseUrl) {
  const url = temelUrl(baseUrl) + yol;
  const r = await fetch(url, Object.assign({}, opts, {
    headers: Object.assign({}, ZOTERO_HDR, opts.headers || {}),
    signal: AbortSignal.timeout(opts.timeoutMs || 5000)
  }));
  return r;
}

async function yerelDurum(baseUrl) {
  const sonuc = { acik: false, connector: false, yerelApi: false, yerelApiIzin: true, surum: null, koleksiyonlar: [], mesaj: "" };
  try {
    const p = await zoteroIstek("/connector/ping", { timeoutMs: 2000 }, baseUrl);
    if (!p.ok) return { ...sonuc, mesaj: `Zotero yanıtı HTTP ${p.status}` };
    sonuc.acik = true;
    sonuc.connector = true;
    sonuc.surum = p.headers.get("x-zotero-version") || "bilinmiyor";
  } catch {
    sonuc.mesaj = "Zotero masaüstü uygulaması açık görünmüyor. Zotero'yu açıp Yenile'ye basın; isterseniz .ris / .bib / .json dosyası da yükleyebilirsiniz.";
    return sonuc;
  }

  try {
    const cr = await zoteroIstek("/api/users/0/collections?limit=100", { timeoutMs: 3500 }, baseUrl);
    if (cr.ok) {
      const cols = await cr.json();
      sonuc.yerelApi = true;
      sonuc.koleksiyonlar = (Array.isArray(cols) ? cols : []).map(c => ({
        key: c.key,
        ad: (c.data && c.data.name) || c.key,
        ust: (c.data && c.data.parentCollection) || null,
        sayi: (c.meta && c.meta.numItems) || 0
      })).sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
      sonuc.mesaj = `Zotero ${sonuc.surum} bağlı · ${sonuc.koleksiyonlar.length} koleksiyon hazır.`;
    } else if (cr.status === 403) {
      sonuc.yerelApiIzin = false;
      sonuc.mesaj = `Zotero ${sonuc.surum} açık (gönderim hazır). Kütüphanenizi okumak için Zotero → Ayarlar → Gelişmiş bölümünden "Bu bilgisayardaki diğer uygulamaların Zotero ile iletişim kurmasına izin ver" kutusunu işaretleyin.`;
    } else if (cr.status === 404) {
      sonuc.mesaj = `Zotero ${sonuc.surum} açık (Zotero'ya gönderim hazır). Otomatik kütüphane okuma Zotero 7+ ile gelir; Zotero 6 kullanıyorsanız .ris / .bib dosyası yükleyebilirsiniz.`;
    }
  } catch {
    sonuc.mesaj = `Zotero ${sonuc.surum} açık (gönderim hazır).`;
  }
  return sonuc;
}

function zoteroItemDonustur(it) {
  const d = (it && it.data) || it || {};
  const tumYaratici = d.creators || [];
  let yazarlar = tumYaratici.filter(c => !c.creatorType || c.creatorType === "author" || c.creatorType === "presenter").map(c => c.name || [c.firstName, c.lastName].filter(Boolean).join(" ")).filter(Boolean);
  if (!yazarlar.length) yazarlar = tumYaratici.map(c => c.name || [c.firstName, c.lastName].filter(Boolean).join(" ")).filter(Boolean);
  const ym = String(d.date || "").match(/\b(18|19|20)\d{2}\b/);
  const doi = normDoi(d.DOI);
  const etiketler = (d.tags || []).map(t => t.tag).filter(Boolean);
  return {
    anahtar: d.key || it.key || "",
    tur: d.itemType || "journalArticle",
    baslik: String(d.title || "").trim(),
    yazarlar,
    yil: ym ? Number(ym[0]) : null,
    dergi: d.publicationTitle || d.bookTitle || d.proceedingsTitle || d.publisher || "",
    cilt: d.volume || "",
    sayi: d.issue || "",
    sayfa: d.pages || "",
    doi,
    url: d.url || (doi ? "https://doi.org/" + doi : ""),
    ozet: d.abstractNote || "",
    etiketler,
    kaynaklar: ["Zotero 7 Yerel API"]
  };
}

async function yerelOku({ koleksiyon = "", sorgu = "", limit = 50, stil = "APA 7" } = {}, baseUrl) {
  const yol = koleksiyon
    ? `/api/users/0/collections/${encodeURIComponent(koleksiyon)}/items/top`
    : `/api/users/0/items/top`;
  const u = new URLSearchParams({ format: "json", limit: String(Math.min(100, Math.max(1, limit))) });
  if (sorgu && String(sorgu).trim()) u.set("q", String(sorgu).trim());

  const r = await zoteroIstek(`${yol}?${u.toString()}`, { timeoutMs: 8000 }, baseUrl);
  if (r.status === 403) throw new Error('Zotero 7 yerel API izni kapalı. Zotero → Ayarlar → Gelişmiş bölümünden "Bu bilgisayardaki diğer uygulamaların Zotero ile iletişim kurmasına izin ver" seçeneğini işaretleyin.');
  if (!r.ok) throw new Error(`Zotero okuma hatası (HTTP ${r.status}). Zotero'nun açık olduğundan emin olun.`);
  const ham = await r.json();
  const kayitlar = (Array.isArray(ham) ? ham : []).map(zoteroItemDonustur).filter(k => k.baslik && k.tur !== "attachment" && k.tur !== "note");
  kayitlar.forEach(k => { k.kunye = TARAMA.kunyeOlustur(k, stil); });
  return kayitlar;
}

async function connectorGonder(kayitlar, baseUrl) {
  if (!Array.isArray(kayitlar) || !kayitlar.length) throw new Error("Zotero'ya gönderilecek kaynak seçilmedi.");
  const zItems = kayitlar.filter(k => k && k.baslik).map((k, idx) => {
    const creators = (k.yazarlar || []).map(zoteroCreatorYap).filter(Boolean);
    const tip = /conf|proc/i.test(k.tur || "") ? "conferencePaper" : /book/i.test(k.tur || "") ? "book" : "journalArticle";
    const out = {
      id: `tez-ofisi-${Date.now()}-${idx}`,
      itemType: tip,
      title: String(k.baslik).trim()
    };
    if (creators.length) out.creators = creators;
    if (k.dergi) out[tip === "conferencePaper" ? "proceedingsTitle" : tip === "book" ? "publisher" : "publicationTitle"] = String(k.dergi).trim();
    if (k.cilt) out.volume = String(k.cilt);
    if (k.sayi) out.issue = String(k.sayi);
    if (k.sayfa) out.pages = String(k.sayfa);
    if (k.yil) out.date = String(k.yil);
    if (k.doi) out.DOI = normDoi(k.doi);
    if (k.url || k.doi) out.url = k.url || `https://doi.org/${normDoi(k.doi)}`;
    if (k.ozet) out.abstractNote = String(k.ozet).trim();
    if (k.kaynaklar && k.kaynaklar.length) out.libraryCatalog = k.kaynaklar.join(", ");
    return out;
  });
  if (!zItems.length) throw new Error("Geçerli başlığa sahip kaynak bulunamadı.");

  const sessionID = "tez-ofisi-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
  const r = await zoteroIstek("/connector/saveItems", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      sessionID,
      uri: zItems[0].url || "https://tez-ofisi.local/",
      items: zItems
    }),
    timeoutMs: 8000
  }, baseUrl);

  if (r.status === 201 || r.status === 200) {
    return { ok: true, sayi: zItems.length, mesaj: `${zItems.length} kaynak açık Zotero koleksiyonunuza kaydedildi.` };
  }
  const body = await r.text().catch(() => "");
  if (r.status === 500) {
    throw new Error("Zotero kaydetme reddetti (HTTP 500). Zotero'da bir kitaplık veya koleksiyon seçili olduğundan emin olun veya .ris / .bib olarak indirip Zotero'ya aktarın.");
  }
  throw new Error(`Zotero Connector hatası (HTTP ${r.status}): ${body.slice(0, 160)}`);
}

module.exports = {
  risOku, risYaz,
  bibOku, bibYaz,
  cslJsonOku, kaynakDosyasiCoz, zoteroMarkdown,
  yerelDurum, yerelOku, connectorGonder
};
