# Tez Ofisi: geliştirici kuralları

EVREN modelleriyle çalışan, tez/makale/proje önerisi/teknik rapor yazarlarına geri bildirim veren çok ajanlı sistem. Node 18+, **bağımlılık yok**.

## Değişmez ilke
**Metni yazar kendisi yazar.** Hiçbir ajan ya da akış yazar adına bölüm, paragraf veya tam cümleli metin üretmez; üretilmiş metni "insansı" hale getirmez ya da yapay zekâ tespitinden kaçırmaz. Bu ilkeyi zayıflatan özellik ekleme (ör. nottan bölüm yazan ajan, humanizer). İzin verilenler: araştırma, özet, sentez tablosu, paragraf **planı** (iskelet ve kanıt haritası), soru, geri bildirim, denetim.

## Yapı
- `Tez Ofisi.bat`: kurar ve açar. `uygulama/`: tüm kod. Kökte `config.json` ve `calisma/`: kullanıcı verisi, **asla commit edilmez**.
- `uygulama/server.js`: sunucu, ajan döngüsü (`ajanCalistir`), koordinatör (`isle`), tez analizi (`tezAnalizi`), sentez ve paragraf planı (`sentezPlani`), profil (`PROFIL`, `sistemi()`), kurulum, güncelleme.
- `uygulama/pdf.js`, `uygulama/pdf-win.ps1`: bağımlılıksız PDF metin çıkarıcı + taranmış PDF için Windows WinRT OCR / Tesseract / EVREN görsel model tarama köprüsü.
- `uygulama/docx.js`: bağımlılıksız Markdown → Word (`.docx`) oluşturucu (`word/` çıktıları).
- `uygulama/tarama.js`: OpenAlex, Crossref, PubMed ve arXiv canlı literatür tarama ve künye/DOI doğrulama.
- `uygulama/zotero.js`: Yerel Zotero Connector / Zotero 7 API ve `.ris`/`.bib`/`CSL JSON` okuma/dışa aktarma.
- `uygulama/agents.js`: ajan talimatları; `{{PROFIL}}` gibi yer tutucuları `sistemi()` doldurur.
- `uygulama/tez-ofisi-mcp.js`: Ana Beyin MCP köprüsü (Claude Desktop, Google Antigravity, Gemini CLI). `uygulama/mcp-kur.js`: MCP istemci ayar dosyaları. `uygulama/guncelleme.js`: git/ZIP güncelleme.
- `uygulama/public/index.html`: tek dosya panel (Ofis/Sade görünüm, Sohbet/Günlük/Dosyalar/Tarama).

## Ekip
Defne (koordinatör), Kerem (literatür + sentez ve paragraf planı), Selin (yöntem), Murat (hakem), Elif (dil ve üslup, 50 puanlık değerlendirme), Can (atıf, stil profilden). Claude / Antigravity / Gemini CLI (MCP) ana beyin.

## Kurallar
- Hız: görevde adı geçen dosyalar ön-yüklenir (`onYukleme`); `bitir` eylemi not ve raporu tek çağrıda verir. EVREN model başına 2 eşzamanlı istek kabul eder.
- Kullanıcının kişisel bilgisi (anahtar, tez başlığı, alanı, bilgisayar yolları) depoya, README'ye ya da görsellere girmez. Görseller deneme modunda örnek içerikle çekilir.
- `.bat`/`.vbs`/`.ps1`: CRLF ve ASCII.
- Değişiklikten önce ve sonra: `node --check`, panel JS'i için sözdizimi denetimi, deneme modunda (`"mock": true`) uçtan uca deneme.
