// Bağımlılıksız PDF metin çıkarıcı + taranmış (resim) PDF OCR / görsel model tarama köprüsü (Node 18+)
"use strict";
const fs = require("fs");
const path = require("path");
const os = require("os");
const zlib = require("zlib");
const crypto = require("crypto");
const { execFile } = require("child_process");

// ---------- WinAnsi & Türkçe glif adları ----------
const WINANSI_80_9F = {
  0x80: "\u20AC", 0x82: "\u201A", 0x83: "\u0192", 0x84: "\u201E", 0x85: "\u2026", 0x86: "\u2020", 0x87: "\u2021",
  0x88: "\u02C6", 0x89: "\u2030", 0x8A: "\u0160", 0x8B: "\u2039", 0x8C: "\u0152", 0x8E: "\u017D", 0x91: "\u2018",
  0x92: "\u2019", 0x93: "\u201C", 0x94: "\u201D", 0x95: "\u2022", 0x96: "\u2013", 0x97: "\u2014", 0x98: "\u02DC",
  0x99: "\u2122", 0x9A: "\u0161", 0x9B: "\u203A", 0x9C: "\u0153", 0x9E: "\u017E", 0x9F: "\u0178"
};
const GLIF_ADLARI = {
  space: " ", nbspace: " ", hyphen: "-", endash: "\u2013", emdash: "\u2014", period: ".", comma: ",", colon: ":",
  semicolon: ";", exclam: "!", question: "?", parenleft: "(", parenright: ")", bracketleft: "[", bracketright: "]",
  braceleft: "{", braceright: "}", slash: "/", backslash: "\\", quotesingle: "'", quotedbl: '"',
  quoteleft: "\u2018", quoteright: "\u2019", quotedblleft: "\u201C", quotedblright: "\u201D",
  guillemotleft: "\u00AB", guillemotright: "\u00BB", bullet: "\u2022", ellipsis: "\u2026", percent: "%",
  ampersand: "&", at: "@", plus: "+", minus: "-", equal: "=", numbersign: "#", asterisk: "*", underscore: "_",
  fi: "fi", fl: "fl", ff: "ff", ffi: "ffi", ffl: "ffl",
  zero: "0", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9",
  gbreve: "ğ", Gbreve: "Ğ", scedilla: "ş", Scedilla: "Ş", dotlessi: "ı", Idotaccent: "İ",
  ccedilla: "ç", Ccedilla: "Ç", odieresis: "ö", Odieresis: "Ö", udieresis: "ü", Udieresis: "Ü",
  acircumflex: "â", Acircumflex: "Â", icircumflex: "î", Icircumflex: "Î", ucircumflex: "û", Ucircumflex: "Û",
  germandbls: "ß", Euro: "€", copyright: "©", registered: "®", trademark: "™", degree: "°", section: "§"
};

const MACROMAN_80_FF = (
  "ÄÅÇÉÑÖÜáàâäãåçéèêëíìîïñóòôöõúùûü†°¢£§•¶ß®©™´¨≠ÆØ∞±≤≥¥µ∂∑∏π∫ªºΩæø" +
  "¿¡¬√ƒ≈∆«»…\u00A0ÀÃÕŒœ–—“”‘’÷◊ÿŸ⁄€‹›\uFB01\uFB02‡·‚„‰ÂÊÁËÈÍÎÏÌÓÔ\uF8FFÒÚÛÙıˆ˜¯˘˙˚¸˝˛ˇ"
);
function temizMetin(s) {
  let out = String(s || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  return typeof out.toWellFormed === "function"
    ? out.toWellFormed()
    : out.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "");
}

function winAnsiChar(b) {
  if (b >= 0x80 && b <= 0x9F && WINANSI_80_9F[b]) return WINANSI_80_9F[b];
  return String.fromCharCode(b);
}
function macRomanChar(b) {
  if (b >= 0x80 && b <= 0xFF) return MACROMAN_80_FF[b - 0x80] || String.fromCharCode(b);
  return String.fromCharCode(b);
}
function utf16beDecode(bytes) {
  let s = "";
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const code = (bytes[i] << 8) | bytes[i + 1];
    if (code === 0xFEFF && i === 0) continue;
    s += String.fromCharCode(code);
  }
  return s;
}
function hexToBytes(hex) {
  const clean = hex.replace(/[^0-9A-Fa-f]/g, "");
  const padded = clean.length % 2 ? clean + "0" : clean;
  const out = Buffer.alloc(padded.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(padded.slice(i * 2, i * 2 + 2), 16);
  return out;
}

// ---------- Düşük seviye PDF sözlük/değer ayrıştırıcı ----------
function skipWS(s, i) {
  while (i < s.length) {
    const c = s.charCodeAt(i);
    if (c === 37) { while (i < s.length && s.charCodeAt(i) !== 10 && s.charCodeAt(i) !== 13) i++; continue; } // % comment
    if (c <= 32) { i++; continue; }
    break;
  }
  return i;
}
function readLitString(s, i) {
  i++; // '('
  const bytes = [];
  let depth = 1;
  while (i < s.length && depth > 0) {
    const c = s.charCodeAt(i++);
    if (c === 92) { // '\'
      if (i >= s.length) break;
      const e = s.charCodeAt(i++);
      if (e === 110) bytes.push(10);
      else if (e === 114) bytes.push(13);
      else if (e === 116) bytes.push(9);
      else if (e === 98) bytes.push(8);
      else if (e === 102) bytes.push(12);
      else if (e === 13) { if (s.charCodeAt(i) === 10) i++; }
      else if (e === 10) {}
      else if (e >= 48 && e <= 55) {
        let oct = String.fromCharCode(e);
        for (let k = 0; k < 2 && i < s.length; k++) {
          const d = s.charCodeAt(i);
          if (d >= 48 && d <= 55) { oct += String.fromCharCode(d); i++; } else break;
        }
        bytes.push(parseInt(oct, 8) & 0xff);
      } else bytes.push(e & 0xff);
    } else if (c === 40) { depth++; bytes.push(c); }
    else if (c === 41) { depth--; if (depth > 0) bytes.push(c); }
    else bytes.push(c & 0xff);
  }
  return [Buffer.from(bytes), i];
}
function readVal(s, i, depth = 0) {
  if (depth > 28) return [null, s.length];
  i = skipWS(s, i);
  if (i >= s.length) return [null, i];
  const ch = s[i];
  if (ch === "<" && s[i + 1] === "<") {
    i += 2;
    const obj = {};
    while (i < s.length) {
      i = skipWS(s, i);
      if (s[i] === ">" && s[i + 1] === ">") { i += 2; break; }
      if (s[i] !== "/") { i++; continue; }
      const [key, next] = readVal(s, i, depth + 1);
      const nextWs = skipWS(s, next);
      if (s[nextWs] === ">" && s[nextWs + 1] === ">") {
        if (typeof key === "string") obj[key] = null;
        i = nextWs + 2;
        break;
      }
      const [val, next2] = readVal(s, next, depth + 1);
      if (typeof key === "string") obj[key] = val;
      if (next2 <= i) { i++; continue; }
      i = next2;
    }
    return [obj, i];
  }
  if (ch === "<") {
    const end = s.indexOf(">", i + 1);
    if (end < 0) return [Buffer.alloc(0), s.length];
    return [{ hex: hexToBytes(s.slice(i + 1, end)) }, end + 1];
  }
  if (ch === "(") {
    const [buf, next] = readLitString(s, i);
    return [{ lit: buf }, next];
  }
  if (ch === "[") {
    i++;
    const arr = [];
    while (i < s.length) {
      i = skipWS(s, i);
      if (s[i] === "]") { i++; break; }
      const [v, next] = readVal(s, i, depth + 1);
      arr.push(v);
      if (next <= i) { i++; continue; }
      i = next;
    }
    return [arr, i];
  }
  if (ch === "/") {
    let j = i + 1;
    while (j < s.length && !/[\s<>\[\]()\/%]/.test(s[j])) j++;
    const name = s.slice(i + 1, j).replace(/#([0-9A-Fa-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
    return ["/" + name, j];
  }
  // N M R veya sayı / anahtar sözcük
  let j = i;
  while (j < s.length && !/[\s<>\[\]()\/%]/.test(s[j])) j++;
  const tok = s.slice(i, j);
  if (/^[+-]?\d+$/.test(tok)) {
    const k1 = skipWS(s, j);
    let j2 = k1; while (j2 < s.length && !/[\s<>\[\]()\/%]/.test(s[j2])) j2++;
    const tok2 = s.slice(k1, j2);
    if (/^\d+$/.test(tok2)) {
      const k2 = skipWS(s, j2);
      if (s[k2] === "R" && (k2 + 1 >= s.length || /[\s<>\[\]()\/%]/.test(s[k2 + 1]))) {
        return [{ ref: Number(tok) }, k2 + 1];
      }
    }
    return [Number(tok), j];
  }
  if (/^[+-]?\d*\.\d+$/.test(tok)) return [Number(tok), j];
  if (tok === "true") return [true, j];
  if (tok === "false") return [false, j];
  if (tok === "null") return [null, j];
  return [tok, j];
}

// ---------- Akış çözme (Flate + PNG/TIFF predictor + ASCII85/Hex) ----------
function pngUnfilter(raw, cols, colors = 1, bpc = 8) {
  cols = Math.max(1, Math.min(20000, Number(cols) || 1));
  colors = Math.max(1, Math.min(8, Number(colors) || 1));
  bpc = Math.max(1, Math.min(16, Number(bpc) || 8));
  const bpp = Math.max(1, Math.ceil((colors * bpc) / 8));
  const rowBytes = Math.ceil((cols * colors * bpc) / 8);
  const stride = rowBytes + 1;
  if (stride <= 1 || !Number.isFinite(stride)) return raw;
  const rows = Math.floor(raw.length / stride);
  if (!Number.isFinite(rows) || rows <= 0 || rows * rowBytes > 50e6) return raw;
  const out = Buffer.alloc(rows * rowBytes);
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c);
  };
  for (let r = 0; r < rows; r++) {
    const ft = raw[r * stride];
    const inOff = r * stride + 1;
    const outOff = r * rowBytes;
    for (let i = 0; i < rowBytes; i++) {
      const x = raw[inOff + i];
      const a = i >= bpp ? out[outOff + i - bpp] : 0;
      const b = r > 0 ? out[outOff - rowBytes + i] : 0;
      const c = (r > 0 && i >= bpp) ? out[outOff - rowBytes + i - bpp] : 0;
      let v = x;
      if (ft === 1) v = (x + a) & 0xff;
      else if (ft === 2) v = (x + b) & 0xff;
      else if (ft === 3) v = (x + ((a + b) >> 1)) & 0xff;
      else if (ft === 4) v = (x + paeth(a, b, c)) & 0xff;
      out[outOff + i] = v;
    }
  }
  return out;
}
function decodeAsciiHex(buf) { return hexToBytes(buf.toString("latin1")); }
function decodeAscii85(buf) {
  const s = buf.toString("latin1").replace(/\s+/g, "").replace(/^<~/, "").replace(/~>.*$/, "");
  const out = [];
  for (let i = 0; i < s.length; ) {
    if (s[i] === "z") { out.push(0, 0, 0, 0); i++; continue; }
    const grp = s.slice(i, i + 5);
    i += grp.length;
    const pad = 5 - grp.length;
    const full = grp + "u".repeat(pad);
    let val = 0;
    for (let k = 0; k < 5; k++) val = val * 85 + (full.charCodeAt(k) - 33);
    const bytes = [(val >>> 24) & 0xff, (val >>> 16) & 0xff, (val >>> 8) & 0xff, val & 0xff];
    for (let k = 0; k < 4 - pad; k++) out.push(bytes[k]);
  }
  return Buffer.from(out);
}
function inflateSafe(buf) {
  try { return zlib.inflateSync(buf); }
  catch {
    try { return zlib.inflateRawSync(buf); }
    catch {
      // Bazen sonda ekstra çöp baytlar olur; flush/partial dene
      try { return zlib.inflateSync(buf, { finishFlush: zlib.constants.Z_SYNC_FLUSH }); }
      catch { return null; }
    }
  }
}
function decodeStreamData(raw, dict, resolver) {
  let filters = dict["/Filter"];
  if (!filters) return raw;
  if (!Array.isArray(filters)) filters = [filters];
  let parms = dict["/DecodeParms"];
  if (parms && parms.ref) parms = resolver(parms);
  const parmArr = Array.isArray(parms) ? parms : filters.map(() => parms);

  let data = raw;
  for (let idx = 0; idx < filters.length; idx++) {
    const f = filters[idx];
    let p = parmArr[idx];
    if (p && p.ref) p = resolver(p);
    try {
      if (f === "/FlateDecode" || f === "/Fl") {
        const inf = inflateSafe(data);
        if (!inf) return null;
        data = inf;
        if (p && typeof p === "object" && p["/Predictor"] >= 10) {
          data = pngUnfilter(data, p["/Columns"] || 1, p["/Colors"] || 1, p["/BitsPerComponent"] || 8);
        }
      } else if (f === "/ASCII85Decode" || f === "/A85") {
        data = decodeAscii85(data);
      } else if (f === "/ASCIIHexDecode" || f === "/AHx") {
        data = decodeAsciiHex(data);
      } else {
        return null; // DCTDecode / JPXDecode / LZWDecode vb. metin akışı değil
      }
    } catch {
      return null;
    }
  }
  return data;
}

// ---------- PDF nesne haritası ----------
function parsePdfObjects(buf) {
  const s = buf.toString("latin1");
  const objs = new Map();
  const objRe = /(?:^|[\r\n]|(?<=endobj))\s*(\d+)\s+(\d+)\s+obj(?=\s|<|\[|\/|$)/g;
  let m;
  while ((m = objRe.exec(s)) !== null) {
    const num = Number(m[1]);
    const bodyStart = m.index + m[0].length;
    const endObj = s.indexOf("endobj", bodyStart);
    if (endObj < 0) continue;
    const [val, afterVal] = readVal(s, bodyStart);
    let streamRaw = null;
    const tail = s.slice(afterVal, Math.min(endObj, afterVal + 40));
    const sm = /^\s*stream(\r\n|\n|\r)/.exec(tail);
    if (sm) {
      const stStart = afterVal + sm[0].length;
      let stEnd = -1;
      if (val && typeof val === "object" && typeof val["/Length"] === "number" && val["/Length"] >= 0) {
        const cand = stStart + val["/Length"];
        if (cand <= endObj && /^\s*endstream/.test(s.slice(cand, cand + 20))) stEnd = cand;
      }
      if (stEnd < 0) {
        stEnd = s.lastIndexOf("endstream", endObj);
        if (stEnd > stStart && s[stEnd - 1] === "\n") stEnd--;
        if (stEnd > stStart && s[stEnd - 1] === "\r") stEnd--;
      }
      if (stEnd >= stStart) streamRaw = buf.subarray(stStart, stEnd);
    }
    objs.set(num, { val, streamRaw });
    objRe.lastIndex = endObj + 6;
  }

  const resolve = v => {
    let cur = v;
    for (let hop = 0; hop < 8 && cur && typeof cur === "object" && cur.ref; hop++) {
      const o = objs.get(cur.ref);
      cur = o ? o.val : null;
    }
    return cur;
  };
  const getStream = v => {
    const num = v && v.ref ? v.ref : null;
    const o = num ? objs.get(num) : null;
    if (!o || !o.streamRaw || !o.val || typeof o.val !== "object") return null;
    return { dict: o.val, data: decodeStreamData(o.streamRaw, o.val, resolve), raw: o.streamRaw };
  };

  // PDF 1.5+ /ObjStm sıkıştırılmış nesne akışlarını aç
  for (const [num, o] of [...objs.entries()]) {
    if (!o.streamRaw || !o.val || o.val["/Type"] !== "/ObjStm") continue;
    const dec = decodeStreamData(o.streamRaw, o.val, resolve);
    if (!dec) continue;
    const ds = dec.toString("latin1");
    const first = Number(o.val["/First"] || 0);
    const n = Number(o.val["/N"] || 0);
    const header = ds.slice(0, first).trim().split(/\s+/).map(Number);
    for (let i = 0; i < n && i * 2 + 1 < header.length; i++) {
      const subNum = header[i * 2], off = first + header[i * 2 + 1];
      if (!objs.has(subNum)) {
        const [subVal] = readVal(ds, off);
        objs.set(subNum, { val: subVal, streamRaw: null });
      }
    }
  }

  // Root / Catalog ve şifreleme bilgisi bul
  let rootRef = null, sifreliMi = false;
  if (/\/Encrypt\s+\d+\s+\d+\s+R|\/Encrypt\s*<</.test(s.slice(-65536))) sifreliMi = true;
  const trRe = /trailer\s*<<[\s\S]*?\/Root\s+(\d+)\s+\d+\s+R/g;
  while ((m = trRe.exec(s)) !== null) rootRef = { ref: Number(m[1]) };
  if (!rootRef) {
    for (const [num, o] of objs) {
      if (o.val && typeof o.val === "object" && o.val["/Encrypt"]) sifreliMi = true;
      if (o.val && typeof o.val === "object" && o.val["/Root"] && o.val["/Root"].ref) rootRef = o.val["/Root"];
      else if (o.val && typeof o.val === "object" && o.val["/Type"] === "/Catalog") { rootRef = { ref: num }; }
    }
  }
  return { objs, resolve, getStream, rootRef, sifreliMi };
}

// ---------- Font ToUnicode CMap & Encoding ----------
function parseToUnicode(cmapStr) {
  const map = new Map();
  let codeBytes = 1, minKeyBytes = 99, maxKeyBytes = 0;
  const csRe = /begincodespacerange([\s\S]*?)endcodespacerange/g;
  let cm;
  while ((cm = csRe.exec(cmapStr)) !== null) {
    const hm = cm[1].match(/<([0-9A-Fa-f]+)>/);
    if (hm) codeBytes = Math.max(codeBytes, Math.max(1, Math.round(hm[1].length / 2)));
  }
  const notKeyLen = hex => {
    const nb = Math.max(1, Math.round(hex.length / 2));
    if (nb < minKeyBytes) minKeyBytes = nb;
    if (nb > maxKeyBytes) maxKeyBytes = nb;
  };
  const bfcharRe = /beginbfchar([\s\S]*?)endbfchar/g;
  let m;
  while ((m = bfcharRe.exec(cmapStr)) !== null) {
    const pairRe = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
    let p;
    while ((p = pairRe.exec(m[1])) !== null) {
      notKeyLen(p[1]);
      map.set(parseInt(p[1], 16), utf16beDecode(hexToBytes(p[2])));
    }
  }
  const bfrangeRe = /beginbfrange([\s\S]*?)endbfrange/g;
  while ((m = bfrangeRe.exec(cmapStr)) !== null) {
    const rngRe = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(?:\[([\s\S]*?)\]|<([0-9A-Fa-f]+)>)/g;
    let rm;
    while ((rm = rngRe.exec(m[1])) !== null) {
      notKeyLen(rm[1]);
      const s0 = parseInt(rm[1], 16), s1 = parseInt(rm[2], 16);
      if (rm[3] !== undefined) {
        const targets = [...rm[3].matchAll(/<([0-9A-Fa-f]+)>/g)];
        for (let k = s0; k <= s1 && k - s0 < targets.length; k++) {
          map.set(k, utf16beDecode(hexToBytes(targets[k - s0][1])));
        }
      } else if (rm[4] !== undefined && s1 - s0 <= 65536) {
        const dBytes = hexToBytes(rm[4]);
        const dStart = dBytes.length >= 2 ? ((dBytes[dBytes.length - 2] << 8) | dBytes[dBytes.length - 1]) : dBytes[0];
        const prefix = dBytes.length > 2 ? utf16beDecode(dBytes.subarray(0, dBytes.length - 2)) : "";
        for (let k = s0; k <= s1; k++) {
          map.set(k, prefix + String.fromCharCode(dStart + (k - s0)));
        }
      }
    }
  }
  return { map, codeBytes, minKeyBytes: maxKeyBytes ? minKeyBytes : codeBytes, maxKeyBytes: maxKeyBytes || codeBytes };
}

function buildFontDecoder(fontRef, ctx, cache) {
  const key = fontRef && fontRef.ref ? "R" + fontRef.ref : null;
  if (key && cache.has(key)) return cache.get(key);
  const f = ctx.resolve(fontRef);
  if (!f || typeof f !== "object") return buf => [...buf].map(winAnsiChar).join("");

  let cmap = null;
  if (f["/ToUnicode"]) {
    const st = ctx.getStream(f["/ToUnicode"]);
    if (st && st.data) cmap = parseToUnicode(st.data.toString("latin1"));
  }
  const diffMap = new Map();
  let enc = ctx.resolve(f["/Encoding"]);
  const macRoman = f["/Encoding"] === "/MacRomanEncoding" || (enc && typeof enc === "object" && enc["/BaseEncoding"] === "/MacRomanEncoding");
  const baseChar = macRoman ? macRomanChar : winAnsiChar;
  if (enc && typeof enc === "object" && Array.isArray(enc["/Differences"])) {
    let code = 0;
    for (const item of enc["/Differences"]) {
      if (typeof item === "number") code = item;
      else if (typeof item === "string" && item.startsWith("/")) {
        const gn = item.slice(1);
        if (GLIF_ADLARI[gn]) diffMap.set(code, GLIF_ADLARI[gn]);
        else if (gn.length === 1) diffMap.set(code, gn);
        else if (/^uni([0-9A-Fa-f]{4})$/i.test(gn)) diffMap.set(code, String.fromCharCode(parseInt(gn.slice(3), 16)));
        code++;
      }
    }
  }
  const identity2 = typeof f["/Encoding"] === "string" && /Identity-H|Identity-V/i.test(f["/Encoding"]);
  const descFonts = ctx.resolve(f["/DescendantFonts"]);
  const isType0 = f["/Subtype"] === "/Type0" || Array.isArray(descFonts) || identity2;
  const widthMap = new Map();
  let defaultW = 550, hasWidths = false;
  if (Array.isArray(descFonts) && descFonts.length) {
    const cidFont = ctx.resolve(descFonts[0]);
    if (cidFont && typeof cidFont === "object") {
      if (typeof cidFont["/DW"] === "number" && cidFont["/DW"] > 0) defaultW = cidFont["/DW"];
      const wArr = ctx.resolve(cidFont["/W"]);
      if (Array.isArray(wArr)) {
        hasWidths = true;
        for (let wi = 0; wi < wArr.length; ) {
          const c = wArr[wi++], next = wArr[wi];
          if (typeof c !== "number") break;
          if (Array.isArray(next)) {
            wi++;
            for (let k = 0; k < next.length; k++) if (typeof next[k] === "number") widthMap.set(c + k, next[k]);
          } else if (typeof next === "number" && typeof wArr[wi + 1] === "number") {
            const c2 = next, w = wArr[wi + 1]; wi += 2;
            for (let k = c; k <= c2; k++) widthMap.set(k, w);
          } else break;
        }
      }
    }
  } else if (f["/Widths"]) {
    const wArr = ctx.resolve(f["/Widths"]);
    const fc = Number(f["/FirstChar"] || 0);
    if (Array.isArray(wArr)) {
      hasWidths = true;
      for (let k = 0; k < wArr.length; k++) if (typeof wArr[k] === "number") widthMap.set(fc + k, wArr[k]);
    }
  }

  // Basit yazı tipleri (Type1/TrueType/Type3) ToUnicode <0000><FFFF> yazsa bile her zaman 1 baytlıktır
  const codeStep = isType0 ? ((cmap && cmap.maxKeyBytes === 1 && !identity2 && cmap.codeBytes <= 1) ? 1 : 2) : 1;

  const decode = buf => {
    if (!buf || !buf.length) return "";
    if (cmap && cmap.map.size > 0) {
      let out = "";
      for (let i = 0; i < buf.length; ) {
        let code = buf[i];
        if (codeStep === 2 && i + 1 < buf.length) { code = (buf[i] << 8) | buf[i + 1]; i += 2; }
        else i += 1;
        if (cmap.map.has(code)) out += cmap.map.get(code);
        else if (diffMap.has(code)) out += diffMap.get(code);
        else if (codeStep === 1) out += baseChar(code);
        else if (code >= 32 && code < 0xFFFE) out += String.fromCharCode(code);
      }
      return out;
    }
    if (codeStep === 2 && buf.length >= 2) {
      let out = "";
      for (let i = 0; i + 1 < buf.length; i += 2) {
        const c = (buf[i] << 8) | buf[i + 1];
        if (c >= 32 && c < 0xFFFE) out += String.fromCharCode(c);
      }
      return out;
    }
    let out = "";
    for (let i = 0; i < buf.length; i++) {
      const b = buf[i];
      out += diffMap.has(b) ? diffMap.get(b) : baseChar(b);
    }
    return out;
  };
  decode.advance = buf => {
    if (!buf || !buf.length) return 0;
    let total = 0;
    for (let i = 0; i < buf.length; ) {
      let code = buf[i];
      if (codeStep === 2 && i + 1 < buf.length) { code = (buf[i] << 8) | buf[i + 1]; i += 2; }
      else i += 1;
      if (hasWidths) total += (widthMap.has(code) ? widthMap.get(code) : defaultW);
      else total += defaultW;
    }
    return total / 1000;
  };
  if (key) cache.set(key, decode);
  return decode;
}

// ---------- Sayfa içerik akışı metin çıkarıcı ----------
function extractTextFromContent(contentStr, resources, ctx, fontCache, formDepth = 0) {
  const fonts = (resources && ctx.resolve(resources["/Font"])) || {};
  const xobjs = (resources && ctx.resolve(resources["/XObject"])) || {};
  const defaultDec = buf => [...buf].map(winAnsiChar).join("");
  defaultDec.advance = buf => (buf ? buf.length * 0.55 : 0);
  let curDec = defaultDec, fontSize = 12, hScale = 1;
  let inBT = false, line = "", lines = [];
  let lineStartX = 0, penX = 0, lastY = null;
  const stack = [];
  const flushLine = () => { const t = line.replace(/[ \t]+/g, " ").trim(); if (t) lines.push(t); line = ""; };
  const addStr = tok => {
    const raw = (tok && tok.lit) || (tok && tok.hex) || null;
    if (!raw) return;
    line += curDec(raw);
    penX += (curDec.advance ? curDec.advance(raw) : raw.length * 0.55) * fontSize * hScale;
  };

  let i = 0;
  while (i < contentStr.length) {
    i = skipWS(contentStr, i);
    if (i >= contentStr.length) break;
    const ch = contentStr[i];
    if (ch === "(" || ch === "<" || ch === "[" || ch === "/") {
      const [val, next] = readVal(contentStr, i);
      stack.push(val);
      if (stack.length > 32) stack.shift();
      i = next;
      continue;
    }
    if (ch === "%") { while (i < contentStr.length && contentStr[i] !== "\n" && contentStr[i] !== "\r") i++; continue; }
    let j = i;
    while (j < contentStr.length && !/[\s<>\[\]()\/%]/.test(contentStr[j])) j++;
    const tok = contentStr.slice(i, j);
    i = j;
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(tok)) { stack.push(Number(tok)); if (stack.length > 32) stack.shift(); continue; }

    // PDF operatörleri
    if (tok === "BT") { inBT = true; lineStartX = 0; penX = 0; lastY = null; hScale = 1; stack.length = 0; }
    else if (tok === "ET") { flushLine(); inBT = false; stack.length = 0; }
    else if (tok === "Tf") {
      const fsVal = Math.abs(Number(stack[stack.length - 1] || 0));
      if (fsVal > 0) fontSize = fsVal;
      const fname = stack[stack.length - 2];
      curDec = (typeof fname === "string" && fonts[fname]) ? buildFontDecoder(fonts[fname], ctx, fontCache) : defaultDec;
      stack.length = 0;
    } else if (tok === "Td" || tok === "TD") {
      const dy = Number(stack[stack.length - 1] || 0);
      const dx = Number(stack[stack.length - 2] || 0);
      if (lastY === null) {
        lineStartX += dx;
        penX = lineStartX;
        lastY = dy;
      } else if (Math.abs(dy) > Math.max(2, fontSize * 0.25)) {
        flushLine();
        lineStartX += dx;
        penX = lineStartX;
        lastY += dy;
      } else {
        lineStartX += dx;
        if (line && !line.endsWith(" ") && (lineStartX - penX) > fontSize * 0.16) line += " ";
        penX = lineStartX;
      }
      stack.length = 0;
    } else if (tok === "Tm") {
      const y = Number(stack[stack.length - 1] || 0);
      const x = Number(stack[stack.length - 2] || 0);
      const a = Number(stack[stack.length - 6] ?? 1), b = Number(stack[stack.length - 5] || 0);
      hScale = (b === 0 && a > 0.2 && a < 5) ? a : 1;
      if (lastY !== null && Math.abs(y - lastY) > Math.max(2, fontSize * 0.25)) {
        flushLine();
      } else if (line && !line.endsWith(" ") && (x - penX) > fontSize * 0.16) {
        line += " ";
      }
      lineStartX = x; penX = x; lastY = y;
      stack.length = 0;
    } else if (tok === "T*") { flushLine(); penX = lineStartX; stack.length = 0; }
    else if (tok === "Tj" && inBT) { addStr(stack.pop()); stack.length = 0; }
    else if ((tok === "'" || tok === '"') && inBT) { flushLine(); penX = lineStartX; addStr(stack.pop()); stack.length = 0; }
    else if (tok === "TJ" && inBT) {
      const arr = stack.pop();
      if (Array.isArray(arr)) {
        for (const item of arr) {
          if (typeof item === "number") {
            penX -= (item / 1000) * fontSize * hScale;
            if (item < -160 && line && !line.endsWith(" ")) line += " ";
          } else addStr(item);
        }
      }
      stack.length = 0;
    } else if (tok === "BI") {
      // Satır içi görüntü (BI ... ID <binary> EI): ham ikili baytların parantez/ayrıştırıcıyı bozmasını engelle
      const idM = /\bID\s/.exec(contentStr.slice(i));
      if (idM) {
        let pos = i + idM.index + idM[0].length;
        const eiM = /[\s\r\n]EI(?=\s|$)/.exec(contentStr.slice(pos));
        i = eiM ? pos + eiM.index + eiM[0].length : contentStr.length;
      }
      stack.length = 0;
    } else if (tok === "Do" && formDepth < 3) {
      const xname = stack.pop();
      const xref = typeof xname === "string" ? xobjs[xname] : null;
      const xo = xref ? ctx.getStream(xref) : null;
      if (xo && xo.dict["/Subtype"] === "/Form" && xo.data) {
        flushLine();
        const fRes = ctx.resolve(xo.dict["/Resources"]) || resources;
        const sub = extractTextFromContent(xo.data.toString("latin1"), fRes, ctx, fontCache, formDepth + 1);
        if (sub) lines.push(sub);
      }
      stack.length = 0;
    } else {
      stack.length = 0;
    }
  }
  flushLine();
  return temizMetin(lines.join("\n"));
}

// ---------- Sayfa ağacı & görsel çıkarma ----------
function collectPages(nodeRef, inheritedRes, ctx, out, seen = new Set()) {
  if (nodeRef && nodeRef.ref) {
    if (seen.has(nodeRef.ref)) return;
    seen.add(nodeRef.ref);
  }
  const node = ctx.resolve(nodeRef);
  if (!node || typeof node !== "object") return;
  const res = ctx.resolve(node["/Resources"]) || inheritedRes || {};
  const kids = ctx.resolve(node["/Kids"]);
  if (node["/Type"] === "/Pages" && Array.isArray(kids)) {
    for (const k of kids) collectPages(k, res, ctx, out, seen);
  } else if (node["/Type"] === "/Page" || node["/Contents"]) {
    out.push({ page: node, res });
  }
}

const CRC_TABLE = (() => {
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
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const tp = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([tp, data])), 0);
  return Buffer.concat([len, tp, data, crc]);
}
function encodeRawPng(pixels, width, height, channels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = channels === 1 ? 0 : 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const rowLen = width * channels;
  const raw = Buffer.alloc(height * (rowLen + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (rowLen + 1)] = 0;
    pixels.copy(raw, y * (rowLen + 1) + 1, y * rowLen, (y + 1) * rowLen);
  }
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", zlib.deflateSync(raw)), pngChunk("IEND", Buffer.alloc(0))]);
}

function extractPageImages(res, ctx) {
  const xobjs = (res && ctx.resolve(res["/XObject"])) || {};
  const imgs = [];
  for (const [, xref] of Object.entries(xobjs)) {
    const xo = ctx.getStream(xref);
    if (!xo || xo.dict["/Subtype"] !== "/Image") continue;
    const f = xo.dict["/Filter"];
    const fl = Array.isArray(f) ? f[f.length - 1] : f;
    if (fl === "/DCTDecode") { imgs.push({ mime: "image/jpeg", ext: "jpg", buf: xo.raw }); continue; }
    if (fl === "/FlateDecode" && xo.data) {
      const w = Number(xo.dict["/Width"] || 0), h = Number(xo.dict["/Height"] || 0);
      const bpc = Number(xo.dict["/BitsPerComponent"] || 8);
      const cs = xo.dict["/ColorSpace"];
      const ch = cs === "/DeviceGray" ? 1 : cs === "/DeviceRGB" ? 3 : 0;
      if (w > 0 && h > 0 && bpc === 8 && ch > 0 && xo.data.length >= w * h * ch) {
        imgs.push({ mime: "image/png", ext: "png", buf: encodeRawPng(xo.data, w, h, ch) });
      }
    }
  }
  return imgs;
}

// ---------- Saf Node PDF metin çıkarıcı ----------
function pdfMetinCikar(buf) {
  if (!buf || !buf.subarray(0, 1024).toString("latin1").includes("%PDF-")) {
    throw new Error("Geçersiz veya bozuk PDF dosyası (%PDF- başlığı bulunamadı).");
  }
  if (buf.subarray(0, 64).includes(Buffer.from([0xEF, 0xBF, 0xBD, 0xEF, 0xBF, 0xBD]))) {
    throw new Error("Geçersiz veya bozuk PDF dosyası (ikili veri UTF-8 metin olarak bozulmuş; özgün PDF dosyasını kullanın).");
  }
  const ctx = parsePdfObjects(buf);
  const catalog = ctx.resolve(ctx.rootRef);
  const pages = [];
  if (catalog && catalog["/Pages"]) collectPages(catalog["/Pages"], null, ctx, pages);
  else {
    for (const [, o] of ctx.objs) {
      if (o.val && typeof o.val === "object" && o.val["/Type"] === "/Page") pages.push({ page: o.val, res: ctx.resolve(o.val["/Resources"]) || {} });
    }
  }

  const fontCache = new Map();
  const sayfalar = [];
  for (let idx = 0; idx < pages.length; idx++) {
    const { page, res } = pages[idx];
    const rawContents = page["/Contents"];
    const resolvedContents = Array.isArray(rawContents) ? rawContents : ctx.resolve(rawContents);
    const cRefs = Array.isArray(resolvedContents) ? resolvedContents : (rawContents ? [rawContents] : []);
    let combined = "";
    for (const cr of cRefs) {
      const st = ctx.getStream(cr);
      if (st && st.data) combined += st.data.toString("latin1") + "\n";
    }
    let metin = "";
    try { metin = combined ? extractTextFromContent(combined, res, ctx, fontCache) : ""; } catch {}
    let gorseller = [];
    try { gorseller = extractPageImages(res, ctx); } catch {}
    sayfalar.push({ no: idx + 1, metin, gorselSayisi: gorseller.length });
  }
  return { sayfaSayisi: sayfalar.length, sayfalar, taranmisMi: ctx.sifreliMi || taranmisTespit(sayfalar), sifreliMi: !!ctx.sifreliMi };
}

function taranmisTespit(sayfalar) {
  if (!sayfalar.length) return true;
  let anlamli = 0, bozuk = 0, gorselli = 0;
  for (const s of sayfalar) {
    const t = s.metin || "";
    const harf = (t.match(/[a-zA-ZçğıöşüÇĞİÖŞÜ0-9]/g) || []).length;
    const cop = (t.match(/[\u0000-\u0008\u000B-\u001F\uFFFD]/g) || []).length;
    anlamli += harf;
    bozuk += cop;
    if (s.gorselSayisi > 0) gorselli++;
  }
  const ort = anlamli / sayfalar.length;
  if (ort < 45) return true;
  if (bozuk > anlamli * 0.25) return true;
  if (ort < 120 && gorselli >= sayfalar.length * 0.6) return true;
  return false;
}

// ---------- Sistem / OCR / Görsel Model yardımcıları ----------
function calistir(cmd, args, timeout = 120000, extraEnv = null) {
  return new Promise(ok => {
    const env = extraEnv ? Object.assign({}, process.env, extraEnv) : process.env;
    execFile(cmd, args, { timeout, maxBuffer: 50 * 1024 * 1024, windowsHide: true, env }, (err, stdout, stderr) => {
      ok({ kod: err ? (err.code || 1) : 0, cikti: String(stdout || ""), hata: String(stderr || "") });
    });
  });
}

async function winInfo(pdfPath) {
  if (process.platform !== "win32") return { ok: false };
  const ps = path.join(__dirname, "pdf-win.ps1");
  const r = await calistir("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", ps, "-Mode", "info"], 30000, { TEZ_PDF_B64: Buffer.from(pdfPath, "utf8").toString("base64") });
  try {
    const j = JSON.parse(String(r.cikti || "").replace(/^\uFEFF/, "").trim());
    return j.ok ? { ok: true, pageCount: j.pageCount } : { ok: false, hata: j.error || "" };
  } catch { return { ok: false, hata: r.hata || r.cikti }; }
}

async function winOcr(pdfPath, startPage = 1, endPage = 0, lang = "tr", onIlerleme = null) {
  if (process.platform !== "win32") return { ok: false, hata: "WinRT yalnızca Windows'ta çalışır" };
  const ps = path.join(__dirname, "pdf-win.ps1");
  let s = Math.max(1, Number(startPage) || 1), e = Number(endPage) || 0;
  let toplamSayfa = 0;
  if (e === 0) {
    const inf = await winInfo(pdfPath);
    if (!inf.ok) return { ok: false, hata: inf.hata || "Windows PDF motoru dosyayı açamadı" };
    toplamSayfa = inf.pageCount || 0;
    if (!toplamSayfa) return { ok: false, hata: "PDF sayfa sayısı okunamadı" };
    e = toplamSayfa;
  }
  const chunk = 12;
  const tumSayfalar = [];
  let secilenDil = lang;
  for (let p = s; p <= e; p += chunk) {
    const b = Math.min(e, p + chunk - 1);
    if (onIlerleme) onIlerleme(`Windows OCR (${p}–${b}/${e}. sayfa)…`, 15 + Math.round((p / Math.max(1, e)) * 55));
    const args = ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", ps, "-Mode", "ocr", "-StartPage", String(p), "-EndPage", String(b), "-Lang", lang];
    const r = await calistir("powershell.exe", args, 150000, { TEZ_PDF_B64: Buffer.from(pdfPath, "utf8").toString("base64") });
    if (r.kod !== 0) {
      try {
        const je = JSON.parse(String(r.cikti || "").replace(/^\uFEFF/, "").trim());
        if (je && je.error && !tumSayfalar.length) return { ok: false, hata: je.error };
      } catch {}
      if (!tumSayfalar.length) return { ok: false, hata: r.hata || r.cikti };
      break;
    }
    try {
      const j = JSON.parse(r.cikti.replace(/^\uFEFF/, "").trim());
      if (!j.ok) { if (!tumSayfalar.length) return { ok: false, hata: j.error || "OCR başarısız" }; break; }
      toplamSayfa = toplamSayfa || j.pageCount;
      if (j.lang) secilenDil = j.lang;
      for (const pg of j.pages || []) tumSayfalar.push({ no: pg.page, metin: pg.text || "" });
    } catch (ex) {
      if (!tumSayfalar.length) return { ok: false, hata: "WinRT OCR çıktısı çözülemedi: " + ex.message };
      break;
    }
  }
  return { ok: true, sayfaSayisi: toplamSayfa || tumSayfalar.length, dil: secilenDil, sayfalar: tumSayfalar };
}

async function winRenderSayfalar(pdfPath, outDir, startPage = 1, endPage = 0) {
  if (process.platform !== "win32") return { ok: false };
  const ps = path.join(__dirname, "pdf-win.ps1");
  const args = ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", ps, "-Mode", "render", "-StartPage", String(startPage), "-EndPage", String(endPage), "-Width", "1100"];
  const r = await calistir("powershell.exe", args, 180000, {
    TEZ_PDF_B64: Buffer.from(pdfPath, "utf8").toString("base64"),
    TEZ_OUT_B64: Buffer.from(outDir, "utf8").toString("base64")
  });
  if (r.kod !== 0) return { ok: false };
  try {
    const j = JSON.parse(r.cikti.replace(/^\uFEFF/, "").trim());
    return j.ok ? { ok: true, sayfaSayisi: j.pageCount, dosyalar: j.files || [] } : { ok: false };
  } catch { return { ok: false }; }
}

async function pdftotextDene(pdfPath) {
  const r = await calistir("pdftotext", ["-layout", "-enc", "UTF-8", pdfPath, "-"], 60000);
  if (r.kod !== 0 || !r.cikti.trim()) return null;
  const parcalar = r.cikti.split("\f");
  if (parcalar.length > 1 && !parcalar[parcalar.length - 1].trim()) parcalar.pop();
  return parcalar.map((t, i) => ({ no: i + 1, metin: t.trim(), gorselSayisi: 0 }));
}

async function tesseractDene(pngDosyalari) {
  const sayfalar = [];
  for (const f of pngDosyalari) {
    const r = await calistir("tesseract", [f.path, "stdout", "-l", "tur+eng"], 60000);
    if (r.kod !== 0) return null;
    sayfalar.push({ no: f.page, metin: r.cikti.trim() });
  }
  return sayfalar;
}

async function sayfaGorselleriHazirla(pdfPath, buf, tempDir, maxSayfa = 25) {
  if (process.platform === "win32") {
    const wr = await winRenderSayfalar(pdfPath, tempDir, 1, maxSayfa);
    if (wr.ok && wr.dosyalar.length) return wr.dosyalar.map(f => ({
      page: f.page,
      mime: /\.jpe?g$/i.test(f.path) ? "image/jpeg" : "image/png",
      ext: /\.jpe?g$/i.test(f.path) ? "jpg" : "png",
      buf: fs.readFileSync(f.path)
    }));
  }
  const ppm = await calistir("pdftoppm", ["-png", "-r", "150", "-f", "1", "-l", String(maxSayfa), pdfPath, path.join(tempDir, "page")], 120000);
  if (ppm.kod === 0 && fs.existsSync(tempDir)) {
    const pngs = fs.readdirSync(tempDir).filter(x => /\.png$/i.test(x)).sort();
    if (pngs.length) return pngs.map((n, i) => ({ page: i + 1, mime: "image/png", buf: fs.readFileSync(path.join(tempDir, n)) }));
  }
  // Saf Node gömülü görsel çıkarıcı (her işletim sisteminde çalışır)
  const ctx = parsePdfObjects(buf);
  const catalog = ctx.resolve(ctx.rootRef);
  const pages = [];
  if (catalog && catalog["/Pages"]) collectPages(catalog["/Pages"], null, ctx, pages);
  const out = [];
  for (let i = 0; i < Math.min(pages.length, maxSayfa); i++) {
    const imgs = extractPageImages(pages[i].res, ctx);
    if (imgs.length) out.push({ page: i + 1, mime: imgs[0].mime, buf: imgs[0].buf });
  }
  return out;
}

// ---------- Önbellek ve ana giriş noktası ----------
function onbellekYolu(calismaDir, pdfPath) {
  const st = fs.statSync(pdfPath);
  const hash = crypto.createHash("sha1").update(path.resolve(pdfPath) + "@" + st.size + "@" + st.mtimeMs).digest("hex").slice(0, 16);
  const dir = path.join(calismaDir, ".pdf-onbellek");
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, hash + ".json");
}

function onbellektenOku(calismaDir, pdfPath) {
  try {
    const p = onbellekYolu(calismaDir, pdfPath);
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {}
  return null;
}

function onbellegeYaz(calismaDir, pdfPath, veri) {
  try { fs.writeFileSync(onbellekYolu(calismaDir, pdfPath), JSON.stringify(veri)); } catch {}
}
function silYol(p) {
  try {
    if (!fs.existsSync(p)) return;
    if (fs.lstatSync(p).isDirectory()) {
      for (const e of fs.readdirSync(p)) silYol(path.join(p, e));
      fs.rmdirSync(p);
    } else fs.unlinkSync(p);
  } catch {}
}
function onbellekSil(calismaDir, pdfPath) {
  try {
    if (!calismaDir || !pdfPath || !fs.existsSync(pdfPath)) return;
    const p = onbellekYolu(calismaDir, pdfPath);
    if (fs.existsSync(p)) silYol(p);
  } catch {}
}

function metinBirlestir(sayfalar) {
  return sayfalar.filter(s => (s.metin || "").trim()).map(s => `[Sayfa ${s.no}]\n${temizMetin(s.metin).trim()}`).join("\n\n");
}

// Hızlı senkron okuma: önce önbellek, yoksa saf Node metin çıkarıcı
function pdfMetniSenkron(pdfPath, calismaDir) {
  if (calismaDir) {
    const hit = onbellektenOku(calismaDir, pdfPath);
    if (hit && hit.metin) return hit.metin;
  }
  const buf = fs.readFileSync(pdfPath);
  let res;
  try { res = pdfMetinCikar(buf); }
  catch (e) {
    if (/Geçersiz veya bozuk PDF/.test(e.message)) return "(" + e.message + ")";
    return "(Bu PDF doğrudan ayrıştırılamadı; Dosyalar sekmesinden 'OCR / Tara' veya 'Görsel YZ ile tara' ile metne dökün.)";
  }
  const metin = metinBirlestir(res.sayfalar);
  if (!res.taranmisMi && metin.trim()) {
    if (calismaDir) onbellegeYaz(calismaDir, pdfPath, { yontem: "saf-node", taranmis: false, sayfaSayisi: res.sayfaSayisi, sayfalar: res.sayfalar, metin, zaman: Date.now() });
    return metin;
  }
  return metin || "(Bu PDF taranmış/resim tabanlı görünüyor; Dosyalar sekmesinden 'OCR / Tara' ile metne dökün.)";
}

// Asenkron hazırlama ve tarama: metin PDF + OCR + EVREN Görsel Model
async function pdfHazirla(pdfPath, calismaDir, opts = {}) {
  const { motor = "otomatik", zorla = false, llmGorselFn = null, onIlerleme = null, maxGorselSayfa = 25 } = opts;
  if (!zorla && motor === "otomatik" && calismaDir) {
    const hit = onbellektenOku(calismaDir, pdfPath);
    if (hit && hit.metin && !hit.ocrGerekli) return hit;
  }

  const buf = fs.readFileSync(pdfPath);
  let sonuc = { sayfaSayisi: 0, sayfalar: [], taranmisMi: true, sifreliMi: false };
  let yontem = "saf-node", hataDetay = "";
  try { sonuc = pdfMetinCikar(buf); }
  catch (e) {
    if (/Geçersiz veya bozuk PDF/.test(e.message)) throw e;
    hataDetay = e.message;
  }

  // 1) Saf Node az veya karmaşık metin bulduysa (otomatik modda) pdftotext dene
  if (motor === "otomatik" && (sonuc.taranmisMi || zorla)) {
    const pt = await pdftotextDene(pdfPath);
    if (pt && !taranmisTespit(pt)) {
      sonuc = { sayfaSayisi: pt.length, sayfalar: pt, taranmisMi: false };
      yontem = "pdftotext";
    }
  }

  // 2) Hâlâ taranmış/şifreli PDF ise (resim tabanlı) veya kullanıcı OCR/EVREN istediyse
  if ((sonuc.taranmisMi && motor !== "salt-metin") || motor === "ocr" || motor === "evren") {
    let ocrOk = false;
    const harfSayisi = ss => ss.reduce((t, s) => t + ((s.metin || "").match(/[a-zA-ZçğıöşüÇĞİÖŞÜ0-9]/g) || []).length, 0);

    // 2a) Önce ücretsiz yerel Windows WinRT OCR dene (motor="evren" değilse)
    if (motor !== "evren" && process.platform === "win32") {
      if (onIlerleme) onIlerleme("Windows OCR ile taranmış sayfalar okunuyor…", 15);
      const wr = await winOcr(pdfPath, 1, 0, "tr", onIlerleme);
      if (wr.ok && wr.sayfalar.length && (!taranmisTespit(wr.sayfalar) || (harfSayisi(wr.sayfalar) >= 10 && harfSayisi(wr.sayfalar) >= harfSayisi(sonuc.sayfalar)))) {
        sonuc = { sayfaSayisi: wr.sayfaSayisi, sayfalar: wr.sayfalar, taranmisMi: false };
        yontem = "windows-ocr (" + (wr.dil || "tr") + ")";
        ocrOk = true;
      } else if (wr.hata) {
        hataDetay = wr.hata;
        if (/password/i.test(wr.hata)) {
          throw new Error("Bu PDF açılış şifresi ile korunuyor. Şifreyi kaldırıp yeniden yükleyin.");
        }
      }
    }

    // 2b) Yerel Tesseract dene (macOS/Linux veya WinRT başarısızsa)
    if (!ocrOk && motor !== "evren") {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tezpdf-"));
      try {
        const imgs = await sayfaGorselleriHazirla(pdfPath, buf, tmp, 40);
        if (imgs.length) {
          const pngFiles = imgs.map(im => {
            const p = path.join(tmp, `p-${im.page}.${im.ext || "png"}`);
            fs.writeFileSync(p, im.buf);
            return { page: im.page, path: p };
          });
          const ts = await tesseractDene(pngFiles);
          if (ts && !taranmisTespit(ts)) {
            sonuc = { sayfaSayisi: Math.max(sonuc.sayfaSayisi, ts.length), sayfalar: ts, taranmisMi: false };
            yontem = "tesseract";
            ocrOk = true;
          }
        }
      } catch (e) { if (!hataDetay) hataDetay = e.message; }
      finally { silYol(tmp); }
    }

    // 2c) EVREN görsel model ile tarama (hata durumunda tüm süreci çökertmez; anlaşılır mesaj döndürür)
    if ((!ocrOk || motor === "evren") && typeof llmGorselFn === "function") {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tezpdf-vis-"));
      try {
        const imgs = await sayfaGorselleriHazirla(pdfPath, buf, tmp, maxGorselSayfa);
        if (imgs.length) {
          const sayfalar = [];
          for (let i = 0; i < imgs.length; i++) {
            const im = imgs[i];
            if (onIlerleme) onIlerleme(`Görsel model sayfayı okuyor (${i + 1}/${imgs.length})…`, 20 + Math.round(((i + 1) / imgs.length) * 70));
            const dataUrl = `data:${im.mime};base64,${im.buf.toString("base64")}`;
            try {
              const yazi = await llmGorselFn(dataUrl, im.page, imgs.length);
              if (yazi && yazi.trim()) sayfalar.push({ no: im.page, metin: yazi });
            } catch (e) {
              hataDetay = e.message;
              if (!sayfalar.length) break; // İlk sayfada model/anahtar reddettiyse kalan sayfalarla kota harcama
            }
          }
          if (sayfalar.length) {
            sonuc = { sayfaSayisi: Math.max(sonuc.sayfaSayisi, imgs.length), sayfalar, taranmisMi: false };
            yontem = "evren-gorsel";
            ocrOk = true;
          }
        }
      } finally { silYol(tmp); }
    }
    if (!ocrOk && motor === "evren") {
      throw new Error("Görsel YZ ile PDF taraması başarısız" + (hataDetay ? ": " + hataDetay : "."));
    }
  }

  const metin = metinBirlestir(sonuc.sayfalar);
  const eksikOcr = !!sonuc.taranmisMi && motor !== "salt-metin";
  const cikti = {
    yontem: (eksikOcr && !metin.trim()) ? "okunamadi" : yontem,
    taranmis: !!sonuc.taranmisMi,
    ocrGerekli: eksikOcr,
    sayfaSayisi: sonuc.sayfaSayisi,
    sayfalar: sonuc.sayfalar,
    hata: hataDetay || null,
    metin: metin || ("(PDF'ten okunabilir metin çıkarılamadı" + (hataDetay ? ": " + hataDetay : ". Taranmış PDF için Windows OCR veya EVREN anahtarı gerekir.") + ")"),
    zaman: Date.now()
  };
  if (calismaDir && !cikti.ocrGerekli) onbellegeYaz(calismaDir, pdfPath, cikti);
  return cikti;
}

module.exports = { pdfMetinCikar, pdfMetniSenkron, pdfHazirla, taranmisTespit, onbellekSil };
