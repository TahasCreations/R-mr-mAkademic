"use strict";

const { setTimeout: bekle } = require("node:timers/promises");

function agHatasi(e) {
  const kod = e.cause?.code || e.code;
  if (kod === "ENOTFOUND" || kod === "EAI_AGAIN") {
    return new Error("EVREN adresi çözülemedi (DNS). İnternet bağlantısını ve EVREN adresini kontrol edin.");
  }
  if (kod === "ECONNREFUSED" || kod === "ENETUNREACH" || kod === "EHOSTUNREACH") {
    return new Error("EVREN sunucusuna bağlanılamadı (" + kod + ").");
  }
  if (/CERT|TLS|SSL/.test(kod || "")) return new Error("EVREN ile güvenli bağlantı kurulamadı. Sertifikayı ve sistem saatini kontrol edin.");
  const zaman = ["TimeoutError", "AbortError"].includes(e.name) || /TIMEOUT|TIMEDOUT/.test(kod || "");
  return Object.assign(new Error(zaman ? "EVREN yanıt süresi doldu." : "EVREN bağlantısı kesildi."), { gecici: true });
}

// Her model kendi FIFO sırasını kullanır. Süresi dolan bekleyici sonradan hak alamaz.
function modelSirasi(sinir) {
  const siralar = new Map();
  return async function beklet(model, son, bildir = () => {}) {
    if (!siralar.has(model)) siralar.set(model, { aktif: 0, bekleyen: new Set() });
    const s = siralar.get(model);
    if (s.aktif < sinir) s.aktif++;
    else {
      bildir(model + " için sıra bekleniyor…");
      await new Promise((devam, reddet) => {
        const baslat = () => { clearTimeout(sayac); devam(); };
        const sayac = setTimeout(() => {
          s.bekleyen.delete(baslat);
          reddet(Object.assign(new Error("EVREN model sırası için bekleme süresi doldu (" + model + ")."), { gecici: true }));
        }, Math.max(1, son - Date.now()));
        s.bekleyen.add(baslat);
      });
    }
    return () => {
      const ilk = s.bekleyen.values().next().value;
      if (ilk) { s.bekleyen.delete(ilk); ilk(); }
      else { s.aktif--; siralar.delete(model); }
    };
  };
}

function httpHatasi(res, v, model) {
  const durum = res.status;
  const kod = v?.error?.code || v?.error?.type;
  const hata = new Error(`EVREN HTTP ${durum} (${model}).`);
  if (durum === 401 || durum === 403) {
    hata.message += " Kurulumdan API anahtarını, erişim iznini ve kullanım şartlarını kontrol edin.";
  } else if (durum === 429) {
    hata.message += " İstek sınırına ulaşıldı. EVREN kotasını kontrol edin.";
    hata.gecici = kod !== "insufficient_quota";
    const deger = res.headers.get("retry-after");
    hata.tekrar = Number.isFinite(Number(deger)) ? Date.now() + Number(deger) * 1000 : Date.parse(deger);
  } else if (kod === "model_not_found" || kod === "invalid_model") {
    hata.message += " Model bulunamadı. Kurulumdan model listesini yenileyin.";
    hata.gecici = true;
  } else if (durum === 408 || durum >= 500) {
    hata.message += " Model şu anda yanıt veremiyor.";
    hata.gecici = true;
  } else if (durum === 413 || kod === "context_length_exceeded") {
    hata.message += " İçerik modelin sınırını aşıyor.";
  }
  return hata;
}

function evrenIstemcisi(ayar, kullanim) {
  const beklet = modelSirasi(ayar.modelEsZamanli);
  const tekrarZamani = new Map();
  const sinirli = model => tekrarZamani.get(model) > Date.now();
  const ara = Math.max(0, Number(process.env.TEZ_RETRY_MS ?? 1800) || 0);

  async function istek(model, messages, sure) {
    let res, ham;
    try {
      res = await fetch(ayar.baseUrl + "/chat/completions", {
        method: "POST",
        headers: { Authorization: "Bearer " + ayar.apiKey, "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ model, messages, temperature: 0.4, max_tokens: 8000 }),
        signal: AbortSignal.timeout(sure)
      });
      ham = await res.text();
    } catch (e) { throw agHatasi(e); }
    let veri;
    try { veri = JSON.parse(ham); } catch {}
    if (!res.ok) throw httpHatasi(res, veri, model);
    kullanim(veri?.usage || {}, res.headers.get("x-ratelimit-remaining-tokens"));
    const icerik = veri?.choices?.[0]?.message?.content;
    const metin = Array.isArray(icerik) ? icerik.map(p => p?.text || "").join("") : icerik;
    if (typeof metin !== "string" || !metin.trim()) {
      throw Object.assign(new Error("EVREN boş yanıt döndürdü (" + model + ")."), { gecici: true });
    }
    return metin;
  }

  // Her çağrıda sıra, gövdenin okunması ve yedekler aynı süreyi paylaşır.
  return async function sor(adaylar, mesajlar, { plan = false, bildir = () => {}, toplamMs = plan ? 60000 : 120000 } = {}) {
    const bas = Date.now(), son = bas + toplamMs;
    const modeller = [...new Set(adaylar.filter(Boolean))];
    if (!modeller.length) throw new Error("EVREN modeli seçilmemiş.");
    const denemeMs = Math.floor(toplamMs * (plan ? 0.5 : 0.75));
    const siraMs = Math.min(plan ? 5000 : 15000, Math.floor(toplamMs / 4));
    const denemeSayisi = Math.max(3, modeller.length);
    let hata;
    for (let i = 0; i < denemeSayisi && Date.now() < son; i++) {
      const model = modeller[i % modeller.length];
      let birak, sayac;
      try {
        if (!sinirli(model)) {
          if (i) bildir("Yeni deneme (" + model + ")…");
          // Dolu bir model, başka bir aday varken tüm süreyi sırada tüketmesin.
          const yedekVar = modeller.slice(i + 1).some(m => !sinirli(m));
          birak = await beklet(model, yedekVar ? Math.min(son, Date.now() + siraMs) : son, bildir);
        }
        // Biz beklerken öndeki istek 429 almış olabilir.
        if (!birak || sinirli(model)) {
          hata ||= new Error("EVREN HTTP 429. İstek sınırı nedeniyle model beklemede (" + model + ").");
          continue;
        }
        if (Date.now() >= son) break;
        tekrarZamani.delete(model);
        sayac = setInterval(() => bildir(`${model} yanıtı bekleniyor · ${Math.floor((Date.now() - bas) / 1000)} sn`), 5000);
        return await istek(model, mesajlar, Math.max(1, Math.min(denemeMs, son - Date.now())));
      } catch (e) {
        if (!e.gecici) throw e;
        hata = e;
        if (e.tekrar > Date.now()) tekrarZamani.set(model, Math.max(e.tekrar, tekrarZamani.get(model) || 0));
      } finally {
        clearInterval(sayac);
        if (birak) birak();
      }
      // Geri çekilme sırasında aynı modeli bekleyen diğer işleri engelleme.
      if (i + 1 < denemeSayisi && i + 1 >= modeller.length && ara) {
        if (Date.now() + ara >= son) break;
        await bekle(ara);
      }
    }
    throw hata || new Error("EVREN için bekleme süresi doldu.");
  };
}

module.exports = { evrenIstemcisi, agHatasi, modelSirasi };
