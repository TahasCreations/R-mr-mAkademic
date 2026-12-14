# Tez Ofisi — Geliştirici Kuralları

EVREN modelleri ve yerel/harici Ana Beyin köprüsü (Claude Desktop, Google Antigravity, Gemini CLI) ile çalışan; tez, makale, proje önerisi, akademik yükselme dosyası ve teknik rapor yazarlarına araştırma, tarama ve geri bildirim desteği veren çok ajanlı sistem.

- **Çalışma ortamı:** Node.js 18+, **harici npm bağımlılığı yok** (`package.json` / `node_modules` ekleme).
- **Skill:** Akademik üslup ve akıcılık denetimleri için `.agents/skills/akademik-uslup/SKILL.md` (ve Claude Code için `.claude/skills/akademik-uslup/SKILL.md`) kılavuzunu izle.

## Değişmez İlke
**Metni yazar kendisi yazar.** Hiçbir ajan ya da akış yazar adına kendiliğinden bölüm veya tam metin üretmez; üretilmiş metni "insansı" hale getirmez ya da yapay zekâ tespitinden kaçırmaz (humanizer ekleme).
- **Tek istisna:** Yazar bir paragraf planı (`notlar/paragraf-plani-*.md`) oluşturduktan sonra açıkça `"planı metne dök"` ya da `"taslağı yaz"` derse, yalnızca `literatur` (Kerem) ajanı plandaki maddelere ve yazarın dosyalarına dayanarak işaretli ilk taslağı (`[YAZAR: …]`, `(doğrulanmalı)`) oluşturur.
- **Kaynak uydurma yok:** Yalnızca çalışma klasöründeki dosyalara veya canlı akademik tarama API'lerinden (`OpenAlex`, `Crossref`, `PubMed`, `arXiv`) doğrulanan künyelere dayan; doğrulanamayan her künyeyi `(doğrulanmalı)` olarak işaretle.

## Mimari Yapı
- `Tez Ofisi.bat`: Windows kurulumu ve başlatıcı (`uygulama/baslat.vbs`, `uygulama/kisayol.ps1`).
- `uygulama/server.js`: HTTP/SSE sunucusu, profil/ayarlar, ajan döngüsü (`ajanCalistir`), koordinatör (`isle`), tam analiz (`tezAnalizi`), sentez/paragraf planı (`sentezPlani`), plandan taslak (`taslakYaz`).
- `uygulama/pdf.js`: Bağımlılıksız PDF metin çıkarıcı + taranmış (resim) PDF'ler için OCR / görsel model tarama köprüsü ve önbellekleme.
- `uygulama/docx.js`: Bağımlılıksız Markdown → Word (`.docx`) oluşturucu (`word/` çıktıları ve indirme).
- `uygulama/tarama.js`: OpenAlex, Crossref, PubMed ve arXiv üzerinden canlı literatür taraması ve künye/DOI doğrulama.
- `uygulama/zotero.js`: Yerel Zotero Connector / Zotero 7 API köprüsü ile `.ris`, `.bib` ve `CSL JSON` okuma/dışa aktarma.
- `uygulama/agents.js`: Ekip tanımları ve talimatları — Defne (koordinatör), Kerem (literatür), Selin (yöntem), Murat (hakem), Elif (dil & üslup, 50 puanlık değerlendirme), Can (atıf), Ana Beyin (Claude / Antigravity / Gemini CLI MCP).
- `uygulama/tez-ofisi-mcp.js`: Standart MCP köprüsü (Claude Desktop, Antigravity ve Gemini CLI).
- `uygulama/mcp-kur.js`: Claude Desktop, Google Antigravity (`~/.gemini/config/mcp_config.json`) ve Gemini CLI (`~/.gemini/settings.json`) MCP ayarlayıcısı.
- `uygulama/guncelleme.js`: Git / GitHub ZIP otomatik güncelleme (`config.json` ve `calisma/` hiçbir zaman değiştirilmez).
- `uygulama/public/index.html`: Tek dosya panel arayüzü (Ofis / Sade görünüm).

## Geliştirme ve Doğrulama Kuralları
- **Hız ve kota:** Görevde adı geçen dosyalar ön-yüklenir (`onYukleme`); `bitir` eylemi not ve raporu tek çağrıda döndürür. EVREN model başına 2 eşzamanlı istek kabul eder.
- **Gizlilik:** Kullanıcının API anahtarı (`config.json`), tez/çalışma dosyaları (`calisma/`), bilgisayar yolları ve kişisel veriler asla depoya, README'ye ya da görsellere girmez.
- **Betik biçimi:** `.bat`, `.vbs`, `.ps1` dosyaları CRLF satır sonu ve ASCII karakterlerle yazılır.
- **Değişiklik sonrası zorunlu denetimler:**
  1. Tüm `.js` dosyalarında `node --check`.
  2. `uygulama/public/index.html` içindeki `<script>` bloğu için sözdizimi denetimi.
  3. `"mock": true` / `TEZ_MOCK=1` ile sunucu ve yeni modüllerin uçtan uca testi.
