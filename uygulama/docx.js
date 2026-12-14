// Bağımlılıksız Word (.docx) oluşturucu (Markdown → OpenXML + ZIP, Node 18+)
"use strict";
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

// ---------- CRC32 & ZIP yazıcı ----------
const CRC_TABLO = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLO[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function zipOlustur(girdiler) {
  const yerelParcalar = [];
  const merkezParcalar = [];
  let offset = 0;
  const dosZaman = 0x5421, dosTarih = 0x590e; // sabit geçerli DOS tarih/saat

  for (const g of girdiler) {
    const adBuf = Buffer.from(String(g.ad).replace(/\\/g, "/"), "utf8");
    const ham = Buffer.isBuffer(g.veri) ? g.veri : Buffer.from(String(g.veri), "utf8");
    const sik = zlib.deflateRawSync(ham);
    const crc = crc32(ham);

    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);      // version needed
    lfh.writeUInt16LE(0x0800, 6);  // UTF-8 flag
    lfh.writeUInt16LE(8, 8);       // deflate
    lfh.writeUInt16LE(dosZaman, 10);
    lfh.writeUInt16LE(dosTarih, 12);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(sik.length, 18);
    lfh.writeUInt32LE(ham.length, 22);
    lfh.writeUInt16LE(adBuf.length, 26);
    lfh.writeUInt16LE(0, 28);
    yerelParcalar.push(lfh, adBuf, sik);

    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);      // made by
    cdh.writeUInt16LE(20, 6);      // needed
    cdh.writeUInt16LE(0x0800, 8);  // UTF-8
    cdh.writeUInt16LE(8, 10);      // deflate
    cdh.writeUInt16LE(dosZaman, 12);
    cdh.writeUInt16LE(dosTarih, 14);
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(sik.length, 20);
    cdh.writeUInt32LE(ham.length, 24);
    cdh.writeUInt16LE(adBuf.length, 28);
    cdh.writeUInt16LE(0, 30);
    cdh.writeUInt16LE(0, 32);
    cdh.writeUInt16LE(0, 34);
    cdh.writeUInt16LE(0, 36);
    cdh.writeUInt32LE(0, 38);
    cdh.writeUInt32LE(offset, 42);
    merkezParcalar.push(cdh, adBuf);

    offset += lfh.length + adBuf.length + sik.length;
  }

  const cdBuf = Buffer.concat(merkezParcalar);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(girdiler.length, 8);
  eocd.writeUInt16LE(girdiler.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...yerelParcalar, cdBuf, eocd]);
}

// ---------- XML yardımcıları ----------
function xmlKac(s) {
  return String(s || "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function runXml(metin, opts = {}) {
  const rPr = [];
  if (opts.bold) rPr.push("<w:b/>");
  if (opts.italic) rPr.push("<w:i/>");
  if (opts.code) rPr.push('<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:shd w:val="clear" w:color="auto" w:fill="F1F3F6"/><w:sz w:val="20"/>');
  if (opts.color) rPr.push(`<w:color w:val="${opts.color}"/>`);
  if (opts.size) rPr.push(`<w:sz w:val="${opts.size}"/>`);
  const pr = rPr.length ? `<w:rPr>${rPr.join("")}</w:rPr>` : "";
  return `<w:r>${pr}<w:t xml:space="preserve">${xmlKac(metin)}</w:t></w:r>`;
}

// Satır içi Markdown: **kalın**, *italik*, `kod`, [metin](url)
function satirIciRuns(satir, tabanOpts = {}) {
  const s = String(satir || "").replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1 ($2)");
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let son = 0, m;
  while ((m = re.exec(s)) !== null) {
    if (m.index > son) out.push(runXml(s.slice(son, m.index), tabanOpts));
    const tok = m[0];
    if (tok.startsWith("**")) out.push(runXml(tok.slice(2, -2), Object.assign({}, tabanOpts, { bold: true })));
    else if (tok.startsWith("`")) out.push(runXml(tok.slice(1, -1), Object.assign({}, tabanOpts, { code: true })));
    else out.push(runXml(tok.slice(1, -1), Object.assign({}, tabanOpts, { italic: true })));
    son = re.lastIndex;
  }
  if (son < s.length) out.push(runXml(s.slice(son), tabanOpts));
  return out.length ? out.join("") : runXml("", tabanOpts);
}

function paragrafXml(satir, stil = null, ekstraPr = "", tabanOpts = {}) {
  const pr = (stil ? `<w:pStyle w:val="${stil}"/>` : "") + ekstraPr;
  return `<w:p>${pr ? `<w:pPr>${pr}</w:pPr>` : ""}${satirIciRuns(satir, tabanOpts)}</w:p>`;
}

function tabloXml(satirlar) {
  const temiz = satirlar.filter(r => !/^\|?\s*:?-{2,}/.test(r));
  if (!temiz.length) return "";
  const satirMat = temiz.map(r => r.replace(/^\||\|$/g, "").split("|").map(h => h.trim()));
  const sutunSay = Math.max(...satirMat.map(r => r.length), 1);
  const colW = Math.floor(9000 / sutunSay);
  const grid = Array.from({ length: sutunSay }, () => `<w:gridCol w:w="${colW}"/>`).join("");

  const trs = satirMat.map((hucreler, rIdx) => {
    const baslik = rIdx === 0;
    const tds = Array.from({ length: sutunSay }, (_, cIdx) => {
      const val = hucreler[cIdx] || "";
      const shd = baslik ? '<w:shd w:val="clear" w:color="auto" w:fill="E4ECFB"/>' : "";
      const tcPr = `<w:tcPr><w:tcW w:w="${colW}" w:type="dxa"/>${shd}</w:tcPr>`;
      const p = paragrafXml(val, null, '<w:spacing w:before="40" w:after="40"/>', baslik ? { bold: true } : {});
      return `<w:tc>${tcPr}${p}</w:tc>`;
    }).join("");
    return `<w:tr>${baslik ? "<w:trPr><w:tblHeader/></w:trPr>" : ""}${tds}</w:tr>`;
  }).join("");

  return `<w:tbl><w:tblPr><w:tblW w:w="9000" w:type="dxa"/><w:tblBorders>` +
    `<w:top w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>` +
    `<w:left w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>` +
    `<w:bottom w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>` +
    `<w:right w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>` +
    `<w:insideH w:val="single" w:sz="4" w:space="0" w:color="DDDDDD"/>` +
    `<w:insideV w:val="single" w:sz="4" w:space="0" w:color="DDDDDD"/>` +
    `</w:tblBorders></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${trs}</w:tbl>`;
}

// ---------- Markdown → OpenXML gövde ----------
function markdownToWordXml(markdown, ustBilgi = null) {
  const temiz = String(markdown || "").replace(/^\s*<!--[\s\S]*?-->\s*/g, "").trim();
  const satirlar = temiz.split(/\r?\n/);
  const bloklar = [];
  if (ustBilgi) {
    bloklar.push(paragrafXml(ustBilgi, null, '<w:spacing w:after="160"/>', { italic: true, color: "5B667C", size: 19 }));
  }

  let tablo = [];
  let kodBlogu = false;
  let kodSatirlar = [];

  const tabloKapat = () => { if (tablo.length) { bloklar.push(tabloXml(tablo)); tablo = []; } };
  const kodKapat = () => {
    if (!kodSatirlar.length) return;
    for (const ks of kodSatirlar) {
      bloklar.push(`<w:p><w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F4F6FA"/><w:ind w:left="240"/><w:spacing w:before="20" w:after="20"/></w:pPr>${runXml(ks, { code: true })}</w:p>`);
    }
    kodSatirlar = [];
  };

  for (const ham of satirlar) {
    const l = ham;
    if (/^\s*```/.test(l)) {
      tabloKapat();
      if (kodBlogu) { kodKapat(); kodBlogu = false; } else { kodBlogu = true; }
      continue;
    }
    if (kodBlogu) { kodSatirlar.push(l); continue; }
    if (/^\s*\|/.test(l)) { tablo.push(l.trim()); continue; }
    tabloKapat();

    if (!l.trim()) continue;
    if (/^\s*[-*_]{3,}\s*$/.test(l)) {
      bloklar.push('<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="D0D7E2"/></w:pBdr><w:spacing w:before="80" w:after="120"/></w:pPr></w:p>');
      continue;
    }
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) {
      const sev = Math.min(3, m[1].length);
      bloklar.push(paragrafXml(m[2].trim(), "Heading" + sev));
    } else if ((m = l.match(/^\s*>\s?(.*)/))) {
      bloklar.push(paragrafXml(m[1], null, '<w:ind w:left="360"/><w:pBdr><w:left w:val="single" w:sz="18" w:space="10" w:color="2B59C3"/></w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="F3F5F9"/><w:spacing w:before="80" w:after="80"/>', { italic: true }));
    } else if ((m = l.match(/^\s*[-*•]\s+(.*)/))) {
      bloklar.push(paragrafXml("•  " + m[1], null, '<w:ind w:left="420" w:hanging="220"/><w:spacing w:before="40" w:after="60"/>'));
    } else if ((m = l.match(/^\s*(\d+[.)])\s+(.*)/))) {
      bloklar.push(paragrafXml(m[1] + " " + m[2], null, '<w:ind w:left="420" w:hanging="260"/><w:spacing w:before="40" w:after="60"/>'));
    } else {
      bloklar.push(paragrafXml(l.trim()));
    }
  }
  tabloKapat();
  kodKapat();

  if (!bloklar.length) bloklar.push(paragrafXml(""));

  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    `<w:body>${bloklar.join("")}` +
    `<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>` +
    `</w:body></w:document>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    `<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:lang w:val="tr-TR"/></w:rPr></w:rPrDefault>` +
    `<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>` +
    `<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/></w:pPr><w:rPr><w:b/><w:color w:val="1B2232"/><w:sz w:val="32"/></w:rPr></w:style>` +
    `<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/></w:pPr><w:rPr><w:b/><w:color w:val="2B59C3"/><w:sz w:val="26"/></w:rPr></w:style>` +
    `<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="60"/></w:pPr><w:rPr><w:b/><w:color w:val="264653"/><w:sz w:val="24"/></w:rPr></w:style>` +
    `</w:styles>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
    `<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>` +
    `</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
    `</Relationships>`;

  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    `</Relationships>`;

  return zipOlustur([
    { ad: "[Content_Types].xml", veri: contentTypes },
    { ad: "_rels/.rels", veri: rootRels },
    { ad: "word/_rels/document.xml.rels", veri: docRels },
    { ad: "word/styles.xml", veri: stylesXml },
    { ad: "word/document.xml", veri: docXml }
  ]);
}

function wordKaydet(hedefYol, markdown, ustBilgi = null) {
  const buf = markdownToWordXml(markdown, ustBilgi);
  fs.mkdirSync(path.dirname(hedefYol), { recursive: true });
  fs.writeFileSync(hedefYol, buf);
  return { yol: hedefYol, boyut: buf.length };
}

module.exports = { markdownToWordXml, wordKaydet };
