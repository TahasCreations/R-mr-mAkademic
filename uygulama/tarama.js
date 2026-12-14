// Canlı akademik literatür tarama ve künye/DOI doğrulama modülü (bağımlılıksız, Node 18+)
// Kaynaklar: OpenAlex, Crossref, PubMed (NCBI E-utilities), arXiv
"use strict";

const HEADERS = { "User-Agent": "TezOfisi/1.0 (https://github.com/TahasCreations/R-mr-mAkademic)" };

function temizMetin(s) {
  return String(s || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
function normDoi(d) {
  return String(d || "").replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").trim().toLowerCase();
}
function normBaslik(b) {
  return String(b || "").toLocaleLowerCase("tr-TR").replace(/[^a-z0-9çğıöşü]+/gi, " ").trim();
}
function invertedAbstract(inv) {
  if (!inv || typeof inv !== "object") return "";
  const words = [];
  for (const [w, locs] of Object.entries(inv)) {
    if (!Array.isArray(locs)) continue;
    for (const pos of locs) words[pos] = w;
  }
  return words.filter(Boolean).join(" ").trim();
}

function yazarFormatApa(yazarlar) {
  if (!Array.isArray(yazarlar) || !yazarlar.length) return "Yazar belirtilmemiş";
  const f = ad => {
    const p = String(ad || "").trim().split(/\s+/);
    if (p.length <= 1) return p[0] || "";
    const soyad = p[p.length - 1];
    const basHarfler = p.slice(0, -1).map(x => x.charAt(0).toLocaleUpperCase("tr-TR") + ".").join(" ");
    return `${soyad}, ${basHarfler}`;
  };
  const liste = yazarlar.slice(0, 6).map(f);
  if (liste.length === 1) return liste[0];
  if (liste.length === 2) return liste[0] + " & " + liste[1];
  if (yazarlar.length > 6) return liste.slice(0, 6).join(", ") + ", …";
  return liste.slice(0, -1).join(", ") + ", & " + liste[liste.length - 1];
}

function kunyeOlustur(k, stil = "APA 7") {
  const yil = k.yil || "t.y.";
  const doiUrl = k.doi ? `https://doi.org/${k.doi}` : (k.url || "");
  if (/AMA|Vancouver/i.test(stil)) {
    const fTip = ad => {
      const p = String(ad || "").trim().split(/\s+/);
      if (p.length <= 1) return p[0] || "";
      const soyad = p[p.length - 1];
      const bas = p.slice(0, -1).map(x => x.charAt(0).toLocaleUpperCase("tr-TR")).join("");
      return `${soyad} ${bas}`;
    };
    const yz = (k.yazarlar || []).slice(0, 6).map(fTip).join(", ") + ((k.yazarlar || []).length > 6 ? ", et al" : "");
    const dergi = k.dergi ? ` *${k.dergi}*.` : "";
    const ciltSayfa = k.cilt ? ` ${yil};${k.cilt}${k.sayi ? "(" + k.sayi + ")" : ""}${k.sayfa ? ":" + k.sayfa : ""}.` : ` ${yil}.`;
    return `${yz || "Anon"}. ${k.baslik}.${dergi}${ciltSayfa}${k.doi ? " doi:" + k.doi : (doiUrl ? " " + doiUrl : "")}`.replace(/\s+/g, " ").trim();
  }
  if (/IEEE/i.test(stil)) {
    const ys = (k.yazarlar || []).slice(0, 4).join(", ") + ((k.yazarlar || []).length > 4 ? " et al." : "");
    return `${ys || "Anon."}, "${k.baslik}," ${k.dergi ? "*" + k.dergi + "*, " : ""}${k.cilt ? "vol. " + k.cilt + ", " : ""}${k.sayi ? "no. " + k.sayi + ", " : ""}${k.sayfa ? "pp. " + k.sayfa + ", " : ""}${yil}.${doiUrl ? " " + doiUrl : ""}`;
  }
  const yz = yazarFormatApa(k.yazarlar);
  const dergiKismi = k.dergi ? ` *${k.dergi}*${k.cilt ? ", " + k.cilt : ""}${k.sayi ? "(" + k.sayi + ")" : ""}${k.sayfa ? ", " + k.sayfa : ""}.` : "";
  return `${yz} (${yil}). ${k.baslik}.${dergiKismi}${doiUrl ? " " + doiUrl : ""}`.replace(/\s+/g, " ").trim();
}

// ---------- Kaynak istemcileri ----------
async function fetchJson(url) {
  const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
async function fetchText(url) {
  const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}

async function araOpenAlex(sorgu, { yilBas, yilBit, limit = 8, sadeceAcikErisim = false } = {}) {
  const filtreler = [];
  if (yilBas || yilBit) filtreler.push(`publication_year:${yilBas || 1900}-${yilBit || 2100}`);
  if (sadeceAcikErisim) filtreler.push("is_oa:true");
  const u = new URL("https://api.openalex.org/works");
  u.searchParams.set("search", sorgu);
  u.searchParams.set("per-page", String(Math.min(20, Math.max(1, limit))));
  if (filtreler.length) u.searchParams.set("filter", filtreler.join(","));
  const data = await fetchJson(u.toString());
  return (data.results || []).map(w => {
    const doi = normDoi(w.doi);
    const yazarlar = (w.authorships || []).map(a => a.author && a.author.display_name).filter(Boolean);
    const loc = w.primary_location || {};
    const oa = w.best_oa_location || {};
    const b = w.biblio || {};
    const sayfa = b.first_page ? (b.last_page ? `${b.first_page}-${b.last_page}` : b.first_page) : "";
    return {
      baslik: temizMetin(w.title || w.display_name),
      yazarlar,
      yil: w.publication_year || null,
      dergi: temizMetin((loc.source && loc.source.display_name) || ""),
      cilt: b.volume || "",
      sayi: b.issue || "",
      sayfa,
      doi,
      alintiSayisi: Number(w.cited_by_count || 0),
      ozet: invertedAbstract(w.abstract_inverted_index),
      url: doi ? `https://doi.org/${doi}` : (loc.landing_page_url || w.id || ""),
      pdfUrl: oa.pdf_url || (w.open_access && w.open_access.oa_url) || "",
      acikErisim: !!(w.open_access && w.open_access.is_oa),
      kaynaklar: ["OpenAlex"]
    };
  }).filter(x => x.baslik);
}

function crossrefKayitCoz(w) {
  const doi = normDoi(w.DOI);
  const yazarlar = (w.author || []).map(a => [a.given, a.family].filter(Boolean).join(" ") || a.name).filter(Boolean);
  const dp = (w.published && w.published["date-parts"]) || (w["published-print"] && w["published-print"]["date-parts"]) || (w["published-online"] && w["published-online"]["date-parts"]) || (w.issued && w.issued["date-parts"]);
  const yil = dp && dp[0] && dp[0][0] ? Number(dp[0][0]) : null;
  return {
    baslik: temizMetin((w.title && w.title[0]) || ""),
    yazarlar,
    yil,
    dergi: temizMetin((w["container-title"] && w["container-title"][0]) || ""),
    cilt: w.volume || "",
    sayi: w.issue || "",
    sayfa: w.page || "",
    doi,
    alintiSayisi: Number(w["is-referenced-by-count"] || 0),
    ozet: temizMetin(w.abstract || ""),
    url: doi ? `https://doi.org/${doi}` : (w.URL || ""),
    pdfUrl: "",
    acikErisim: false,
    kaynaklar: ["Crossref"]
  };
}

async function araCrossref(sorgu, { yilBas, yilBit, limit = 8 } = {}) {
  const u = new URL("https://api.crossref.org/works");
  u.searchParams.set("query", sorgu);
  u.searchParams.set("rows", String(Math.min(20, Math.max(1, limit))));
  const f = [];
  if (yilBas) f.push(`from-pub-date:${yilBas}-01-01`);
  if (yilBit) f.push(`until-pub-date:${yilBit}-12-31`);
  if (f.length) u.searchParams.set("filter", f.join(","));
  const data = await fetchJson(u.toString());
  return ((data.message && data.message.items) || []).map(crossrefKayitCoz).filter(x => x.baslik);
}

async function araPubMed(sorgu, { yilBas, yilBit, limit = 6 } = {}) {
  let term = sorgu;
  if (yilBas || yilBit) term += ` AND (${yilBas || 1900}[dp] : ${yilBit || 2100}[dp])`;
  const es = new URL("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi");
  es.searchParams.set("db", "pubmed");
  es.searchParams.set("retmode", "json");
  es.searchParams.set("retmax", String(Math.min(15, Math.max(1, limit))));
  es.searchParams.set("term", term);
  const sData = await fetchJson(es.toString());
  const ids = (sData.esearchresult && sData.esearchresult.idlist) || [];
  if (!ids.length) return [];

  const sumUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=${ids.join(",")}`;
  const efUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml&id=${ids.join(",")}`;
  const [sumRes, efRes] = await Promise.allSettled([fetchJson(sumUrl), fetchText(efUrl)]);
  const sum = sumRes.status === "fulfilled" ? (sumRes.value.result || {}) : {};
  const xml = efRes.status === "fulfilled" ? efRes.value : "";

  const absMap = new Map();
  for (const art of xml.match(/<PubmedArticle>[\s\S]*?<\/PubmedArticle>/g) || []) {
    const pmidM = art.match(/<PMID[^>]*>(\d+)<\/PMID>/);
    if (!pmidM) continue;
    const parcalar = [...art.matchAll(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g)].map(m => temizMetin(m[1]));
    if (parcalar.length) absMap.set(pmidM[1], parcalar.join(" "));
  }

  return ids.map(id => {
    const it = sum[id];
    if (!it || !it.title) return null;
    const doiObj = (it.articleids || []).find(a => a.idtype === "doi");
    const doi = doiObj ? normDoi(doiObj.value) : "";
    const yilM = String(it.pubdate || "").match(/\b(19|20)\d{2}\b/);
    return {
      baslik: temizMetin(it.title).replace(/\.$/, ""),
      yazarlar: (it.authors || []).map(a => a.name).filter(Boolean),
      yil: yilM ? Number(yilM[0]) : null,
      dergi: temizMetin(it.fulljournalname || it.source || ""),
      cilt: it.volume || "",
      sayi: it.issue || "",
      sayfa: it.pages || "",
      doi,
      alintiSayisi: null,
      ozet: absMap.get(id) || "",
      url: doi ? `https://doi.org/${doi}` : `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
      pdfUrl: "",
      acikErisim: false,
      kaynaklar: ["PubMed"]
    };
  }).filter(Boolean);
}

async function araArxiv(sorgu, { yilBas, yilBit, limit = 6 } = {}) {
  const u = new URL("https://export.arxiv.org/api/query");
  u.searchParams.set("search_query", "all:" + sorgu);
  u.searchParams.set("start", "0");
  u.searchParams.set("max_results", String(Math.min(15, Math.max(1, limit))));
  const xml = await fetchText(u.toString());
  const out = [];
  for (const entry of xml.match(/<entry>[\s\S]*?<\/entry>/g) || []) {
    const title = temizMetin((entry.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1]);
    const summary = temizMetin((entry.match(/<summary[^>]*>([\s\S]*?)<\/summary>/) || [])[1]);
    const pub = (entry.match(/<published>(\d{4})/) || [])[1];
    const yil = pub ? Number(pub) : null;
    if (yilBas && yil && yil < Number(yilBas)) continue;
    if (yilBit && yil && yil > Number(yilBit)) continue;
    const yazarlar = [...entry.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>/g)].map(m => temizMetin(m[1]));
    const idUrl = temizMetin((entry.match(/<id>([\s\S]*?)<\/id>/) || [])[1]);
    const pdfM = entry.match(/<link[^>]*title="pdf"[^>]*href="([^"]+)"/i) || entry.match(/<link[^>]*href="([^"]*\/pdf\/[^"]+)"/i);
    const doiM = entry.match(/<arxiv:doi[^>]*>([\s\S]*?)<\/arxiv:doi>/);
    out.push({
      baslik: title,
      yazarlar,
      yil,
      dergi: "arXiv",
      cilt: "", sayi: "", sayfa: "",
      doi: doiM ? normDoi(doiM[1]) : "",
      alintiSayisi: null,
      ozet: summary,
      url: idUrl,
      pdfUrl: pdfM ? pdfM[1] : (idUrl ? idUrl.replace("/abs/", "/pdf/") + ".pdf" : ""),
      acikErisim: true,
      kaynaklar: ["arXiv"]
    });
  }
  return out;
}

// ---------- Birleşik arama & tekilleştirme ----------
function birlestirVeTekillestir(listeler, stil = "APA 7") {
  const byKey = new Map();
  for (const item of listeler.flat()) {
    const dKey = item.doi ? "doi:" + item.doi : null;
    const tKey = "t:" + normBaslik(item.baslik);
    const eski = (dKey && byKey.get(dKey)) || byKey.get(tKey);
    if (!eski) {
      byKey.set(tKey, item);
      if (dKey) byKey.set(dKey, item);
    } else {
      if (!eski.ozet && item.ozet) eski.ozet = item.ozet;
      if (!eski.pdfUrl && item.pdfUrl) { eski.pdfUrl = item.pdfUrl; eski.acikErisim = true; }
      if (!eski.doi && item.doi) { eski.doi = item.doi; byKey.set("doi:" + item.doi, eski); }
      if (!eski.cilt && item.cilt) eski.cilt = item.cilt;
      if (!eski.sayi && item.sayi) eski.sayi = item.sayi;
      if (!eski.sayfa && item.sayfa) eski.sayfa = item.sayfa;
      if ((eski.alintiSayisi == null) && item.alintiSayisi != null) eski.alintiSayisi = item.alintiSayisi;
      for (const k of item.kaynaklar) if (!eski.kaynaklar.includes(k)) eski.kaynaklar.push(k);
    }
  }
  const benzersiz = [...new Set(byKey.values())];
  for (const k of benzersiz) k.kunye = kunyeOlustur(k, stil);
  benzersiz.sort((a, b) => (b.alintiSayisi || 0) - (a.alintiSayisi || 0) || (b.yil || 0) - (a.yil || 0));
  return benzersiz;
}

async function literaturAra({ sorgu, kaynaklar = ["openalex", "crossref"], yilBas = null, yilBit = null, limit = 8, sadeceAcikErisim = false, stil = "APA 7" } = {}) {
  const q = String(sorgu || "").trim();
  if (!q) throw new Error("Arama sorgusu boş olamaz.");
  const secili = (Array.isArray(kaynaklar) && kaynaklar.length ? kaynaklar : ["openalex", "crossref"]).map(x => String(x).toLowerCase());
  const gorevler = [];
  const adlar = [];
  const opt = { yilBas, yilBit, limit, sadeceAcikErisim };

  if (secili.includes("openalex")) { adlar.push("OpenAlex"); gorevler.push(araOpenAlex(q, opt)); }
  if (secili.includes("crossref")) { adlar.push("Crossref"); gorevler.push(araCrossref(q, opt)); }
  if (secili.includes("pubmed")) { adlar.push("PubMed"); gorevler.push(araPubMed(q, opt)); }
  if (secili.includes("arxiv")) { adlar.push("arXiv"); gorevler.push(araArxiv(q, opt)); }

  const res = await Promise.allSettled(gorevler);
  const basarili = [], hatalar = [];
  res.forEach((r, i) => {
    if (r.status === "fulfilled") basarili.push(r.value);
    else hatalar.push(`${adlar[i]}: ${r.reason && r.reason.message}`);
  });
  const sonuclar = birlestirVeTekillestir(basarili, stil);
  return { sorgu: q, toplam: sonuclar.length, sonuclar, hatalar };
}

// ---------- Künye / DOI doğrulama ----------
function kelimeKesişimi(a, b) {
  const sa = new Set(normBaslik(a).split(" ").filter(w => w.length > 2));
  const sb = new Set(normBaslik(b).split(" ").filter(w => w.length > 2));
  if (!sa.size || !sb.size) return 0;
  let ort = 0;
  for (const w of sa) if (sb.has(w)) ort++;
  return ort / Math.min(sa.size, sb.size);
}

async function kunyeDogrula(girdi, stil = "APA 7") {
  const ham = String(girdi || "").trim();
  if (!ham) throw new Error("Doğrulanacak künye veya DOI boş.");
  const doiM = ham.match(/10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+/);
  if (doiM) {
    const doi = doiM[0].replace(/[.,;)\]]+$/, "");
    const [cr, oa] = await Promise.allSettled([
      fetchJson(`https://api.crossref.org/works/${encodeURIComponent(doi)}`),
      fetchJson(`https://api.openalex.org/works/https://doi.org/${encodeURIComponent(doi)}`)
    ]);
    const list = [];
    if (cr.status === "fulfilled" && cr.value && cr.value.message) list.push(crossrefKayitCoz(cr.value.message));
    if (oa.status === "fulfilled" && oa.value && oa.value.id) {
      const w = oa.value;
      list.push({
        baslik: temizMetin(w.title || ""), yazarlar: (w.authorships || []).map(a => a.author && a.author.display_name).filter(Boolean),
        yil: w.publication_year || null, dergi: temizMetin((w.primary_location && w.primary_location.source && w.primary_location.source.display_name) || ""),
        doi: normDoi(w.doi), alintiSayisi: Number(w.cited_by_count || 0), ozet: invertedAbstract(w.abstract_inverted_index),
        url: `https://doi.org/${doi}`, pdfUrl: (w.best_oa_location && w.best_oa_location.pdf_url) || "", acikErisim: !!(w.open_access && w.open_access.is_oa),
        kaynaklar: ["OpenAlex"]
      });
    }
    const eslesenler = birlestirVeTekillestir([list], stil);
    return {
      girdi: ham,
      durum: eslesenler.length ? "dogrulandi" : "bulunamadi",
      mesaj: eslesenler.length ? `DOI doğrulandı (${doi}).` : `DOI bulunamadı (${doi}).`,
      eslesenler
    };
  }

  const [cr, oa] = await Promise.allSettled([
    fetchJson(`https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(ham)}&rows=3`),
    araOpenAlex(ham, { limit: 3 })
  ]);
  const adaylar = [];
  if (cr.status === "fulfilled") adaylar.push(((cr.value.message && cr.value.message.items) || []).map(crossrefKayitCoz));
  if (oa.status === "fulfilled") adaylar.push(oa.value);
  const eslesenler = birlestirVeTekillestir(adaylar, stil).slice(0, 5);
  const enIyi = eslesenler[0];
  const skor = enIyi ? kelimeKesişimi(ham, `${enIyi.baslik} ${(enIyi.yazarlar || []).join(" ")} ${enIyi.yil || ""}`) : 0;
  const durum = !eslesenler.length ? "bulunamadi" : skor >= 0.55 ? "dogrulandi" : "benzer_bulundu";
  return {
    girdi: ham,
    durum,
    skor: Math.round(skor * 100),
    mesaj: durum === "dogrulandi" ? "Künye Crossref/OpenAlex kayıtlarıyla yüksek eşleşme gösterdi."
      : durum === "benzer_bulundu" ? "Tam eşleşme kesin değil; benzer kayıtlar bulundu, kontrol edin."
      : "Crossref ve OpenAlex'te eşleşen kayıt bulunamadı (doğrulanmalı).",
    eslesenler
  };
}

function taramaMarkdown(konu, sonuclar, stil = "APA 7") {
  const satirlar = [
    `# Literatür Taraması: ${konu}`,
    `> Tarih: ${new Date().toLocaleString("tr-TR")} · Toplam: ${sonuclar.length} doğrulanmış kaynak (Atıf stili: ${stil})`,
    ""
  ];
  sonuclar.forEach((r, i) => {
    const kunye = r.kunye || kunyeOlustur(r, stil);
    satirlar.push(`## ${i + 1}. ${r.baslik}`);
    satirlar.push(`- **Künye (${stil}):** ${kunye}`);
    satirlar.push(`- **Kaynak veri tabanları:** ${(r.kaynaklar || []).join(", ")}${r.alintiSayisi != null ? ` · Atıf: ${r.alintiSayisi}` : ""}${r.acikErisim ? " · Açık erişim" : ""}`);
    if (r.doi) satirlar.push(`- **DOI:** https://doi.org/${r.doi}`);
    if (r.pdfUrl) satirlar.push(`- **Açık Erişim PDF:** ${r.pdfUrl}`);
    if (r.ozet) satirlar.push(`- **Özet:** ${r.ozet}`);
    satirlar.push("");
  });
  return satirlar.join("\n");
}

module.exports = { literaturAra, kunyeDogrula, kunyeOlustur, taramaMarkdown };
