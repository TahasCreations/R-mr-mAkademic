# 🏢 Tez Ofisi

**Öğrenciler, araştırmacılar ve akademisyenler için EVREN yapay zekâ modelleriyle çalışan çok ajanlı araştırma, tarama ve geri bildirim ekibi.**  
Lisanstan yüksek lisansa, doktoradan doçentlik ve profesörlük dosyalarına kadar her düzeydeki akademik çalışmaya uyumlanır. Ekibin ne yaptığını piksel-art bir ofiste canlı izlersiniz.

![Tez Ofisi çalışırken](uygulama/gorseller/ofis.gif)

> **Metni siz yazarsınız.** Tez Ofisi kendiliğinden bölüm yazıp adınıza metin üretmez; kaynakları ve PDF'leri okur, canlı veri tabanlarından gerçek yayınları tarar, yöntem seçenekleri sunar, çalışmanızı jüri/hakem gözüyle eleştirir, dil ve atıf denetimi yapar. Yalnızca siz notlarınızdan bir **paragraf planı** çıkarıp açıkça **"planı metne dök"** derseniz, Kerem o plandaki maddelere ve kaynaklara dayanarak işaretli (`[YAZAR: …]`, `(doğrulanmalı)`) bir ilk taslak hazırlar. Kaynak uydurmaz.

---

## Neler Yapabilirsiniz?

- **📄 Normal ve taranmış (resim) PDF'leri okuyup analiz edebilirsiniz:** `.docx`, `.pdf`, `.txt` ve `.md` dosyaları doğrudan okunur. Metin katmanı olmayan tarama PDF'ler ise Windows'un dahili Türkçe OCR'ı ya da EVREN görsel yapay zekâsı ile metne dökülür.
- **🔎 Canlı literatür taraması ve DOI/künye doğrulaması yapabilirsiniz:** **Tarama** sekmesinden **OpenAlex, Crossref, PubMed ve arXiv** üzerinde yıl ve açık erişim filtresiyle gerçek makaleler arayabilir, seçtiklerinizi `kaynaklar/` klasörüne ekleyebilir ve metninizdeki künyelerin gerçek olup olmadığını kontrol edebilirsiniz.
- **🧠 Claude'unuz yoksa Google / Gemini ile kullanabilirsiniz:** **Google Antigravity** veya **Gemini CLI** üzerinden ücretsiz Google hesabınızı "Ana Beyin" olarak bağlayabilir, Claude Desktop kullanıcıları ise kendi Claude hesabıyla devam edebilir.
- **🧭 Dağınık notlardan sentez tablosu ve paragraf planı çıkarabilirsiniz:** Ham notlarınızla kaynaklarınız eşleştirilir; hangi iddianın hangi kaynakla desteklendiği ve nerede boşluk kaldığı haritalanır.
- **📘 Tek tıkla tam tez / dosya analizi alabilirsiniz:** Belge başlıklarına göre bölünür, özetlenir, haritası çıkarılır ve her uzman kendi alanından geliştirme planı hazırlar.

---

## Kimler için?

Kurulum ekranındaki **Profil** bölümünden seçilir; ekip üslubunu ve denetim ölçütlerini buna göre değiştirir.

| Seçim | Seçenekler | Ne değişir |
|---|---|---|
| **Rol** | Lisans · Yüksek lisans · Doktora · Doçentlik · Profesörlük · Danışman · Araştırmacı | Lisans öğrencisine öğretici adım adım anlatım; doktora rolünde özgün bilimsel katkı ve kuramsal derinlik; doçentlik ve profesörlükte ÜAK/jüri ölçütleri, yayın-atıf ve indeks dengesi; danışman rolünde öğrenciye verilecek düzeltme listesi |
| **Belge türü** | Tez · Makale / bildiri · Proje önerisi · Doçentlik / profesörlük dosyası · Hakem / jüri raporu · Bitirme projesi / teknik rapor | Beklenen yapı (IMRaD, TÜBİTAK 1001/2209, yükselme dosyası, jüri raporu) ve değerlendirici bakışı |
| **Alan** | Eğitim ve sosyal · Sağlık · Mühendislik · Mimarlık, planlama ve tasarım · Fen · Genel + kendi alanınız | Yöntem önerileri (deney düzeneği, CONSORT/PRISMA, tasarım araştırması, standartlar) ve önerilen veri tabanları |
| **Atıf stili** | APA 7 · IEEE · Chicago · Harvard · Vancouver · MLA · Kurum/dergi kılavuzu | Can'ın atıf–kaynakça denetimi ve Tarama sekmesindeki künye biçimi |

---

## İki görünüm

Üst çubuktaki **Ofis / Sade** düğmesiyle geçilir:
- **Ofis:** Ekibin masalar arası hareketini, kütüphaneye gidişini ve o an ne üzerinde çalıştığını piksel ofiste canlı izlersiniz.
- **Sade:** Uzun raporları, geliştirme planlarını ve sohbet çıktılarını okumak için açık zeminli, gözü yormayan okuma görünümüdür (animasyon durur).

![Sade görünüm](uygulama/gorseller/sade-gorunum.png)

---

## Kurulum (Windows)

1. Sayfanın üstündeki yeşil **Code** düğmesinden **Download ZIP**'i seçin ve ZIP'i istediğiniz bir klasöre çıkarın (Git ile klonladıysanız da aynı şekilde çalışır ve güncelleme alır).
2. Klasördeki **`Tez Ofisi.bat`** dosyasına çift tıklayın.
   - Bilgisayarda Node.js yoksa otomatik kurulumu önerir.
   - Masaüstüne ve Başlat menüsüne **Tez Ofisi** simgesini ekler ve uygulamayı kendi penceresinde açar.
3. Sonraki kullanımlarda masaüstündeki **Tez Ofisi** simgesine tıklamanız yeterlidir.

İlk açılışta **Kurulum** penceresi açılır:

![Kurulum ekranı](uygulama/gorseller/kurulum.png)

| Adım | Ne yapılır |
|---|---|
| **1. EVREN API anahtarı** *(zorunlu)* | [evren.ssyz.org.tr](https://evren.ssyz.org.tr/llm-inference) → **e-Devlet ile giriş** → *LLM Çıkarımı* → *API Anahtarı Oluştur*. Anahtarı yapıştırıp **Kaydet ve test et**'e basın. EVREN kullanım şartlarını sorarsa ekrandan okuyup onaylayabilirsiniz. |
| **2. Ana Beyin bağlantısı** *(isteğe bağlı)* | Claude'u olmayanlar **Google Antigravity** veya **Gemini CLI** düğmesiyle ücretsiz Google hesaplarını bağlayabilir; Claude kullanıcıları **Claude'a bağla** düğmesini kullanır. İlgili uygulama açılıp bağlandığında ekranda **✓ Bağlandı** görünür. |
| **3. Profil** *(önerilir)* | Akademik rolünüzü, belge türünüzü, alanınızı ve atıf stilinizi seçip kaydedin. Bkz. [Kimler için?](#kimler-için) |
| **4–5. Node.js ve Sürüm** | Node.js sürümünü ve GitHub üzerinden güncel olup olmadığınızı gösterir. |

**macOS / Linux:** Node.js 18+ kurun, klasörde `sh uygulama/baslat.sh` çalıştırın ve tarayıcıda `http://localhost:3737` adresini açın.

---

## Ekip Nasıl Çalışır?

![Tez Ofisi nasıl çalışır](uygulama/gorseller/nasil-calisir.png)

| Ajan | Görevi |
|---|---|
| **Defne** · Koordinatör | Mesajınızı anlar, işi ekibe paylaştırır, raporları toplayıp size soru ve sonraki somut adımla döner |
| **Kerem** · Literatür | Kaynakları (`.docx`, `.pdf`, `.txt`, `.md`) özetler, ortak bulguları ve boşlukları çıkarır; gerektiğinde canlı veri tabanlarından gerçek yayın arar, sentez tablosu ve paragraf planı hazırlar |
| **Selin** · Yöntem | Araştırma deseni, örneklem, veri toplama ve geçerlik-güvenirlik seçeneklerini artı-eksileriyle sunar |
| **Murat** · Hakem | Belgenizi türüne göre tez jürisi, dergi hakemi, proje panelisti veya doçentlik jürisi gözüyle değerlendirir |
| **Elif** · Dil & Üslup | Anlatım bozukluklarını, 25 kelimeyi aşan cümleleri, klişeleri ve dolgu ifadeleri işaretler; 50 puan üzerinden üslup değerlendirmesi verir (metni yeniden yazmaz) |
| **Can** · Atıf | Seçilen stile göre metin içi atıf–kaynakça tutarlılığını denetler; şüpheli künyeleri ve DOI'leri Crossref/OpenAlex üzerinden doğrular |
| **Ana Beyin** *(Claude / Antigravity / Gemini CLI)* | İsteğe bağlı olarak harici sohbetinizden bağlanır ve ekibi yönetir |

---

## Kullanım

### 1. Dosyalarınızı yükleyin ve PDF'leri taratın
**Dosyalar** sekmesine kaynak makalelerinizi (`kaynaklar`), taslaklarınızı (`taslak`) ve ham notlarınızı (`notlarım`) sürükleyin (`.docx`, `.pdf`, `.txt`, `.md`).
- Metin tabanlı PDF'ler anında okunur.
- Taranmış (resim) PDF'ler otomatik algılanıp yerel Türkçe OCR ile çözülür; isterseniz dosya yanındaki **OCR / Tara** veya önizleme penceresindeki **Görsel YZ ile tara** düğmesini kullanabilirsiniz.

![Dosyalar sekmesi](uygulama/gorseller/dosyalar.png)

### 2. Canlı literatür taraması ve künye doğrulama yapın
**Tarama** sekmesinde konu veya anahtar kelime girip **OpenAlex, Crossref, PubMed ve arXiv** üzerinde arama yapabilirsiniz.
- Özetleri ve atıf sayılarını inceleyin, beğendiğiniz yayınları işaretleyip **Seçilenleri kaynaklara kaydet** düğmesiyle doğrudan `kaynaklar/` klasörüne aktarın.
- Alt bölümdeki **Künye / DOI doğrulama** kutusuna elinizdeki bir atıfı veya DOI'yi yapıştırıp kaynağın gerçekliğini kontrol edin.

![Tarama sekmesi](uygulama/gorseller/tarama.png)

### 3. Sohbette ekibe görev verin
**Sohbet** sekmesinde Defne'ye ne istediğinizi yazın:
- *"taslak/giris.pdf dosyamı jüri gözüyle inceleyin"*
- *"kaynaklar/ içindeki çalışmalardan bir literatür tablosu çıkarın"*
- *"Doçentlik dosyamın yayın ve atıf tutarlılığını değerlendirin"*

Defne ekibi toplantı masasında toplar; her ajanın başının üstünde o an ne yaptığı canlı görünür ve ayrıntılı notlar `calisma/notlar/` klasörüne kaydedilir.

![Ekip bir isteği işliyor](uygulama/gorseller/ekip-calisiyor.png)

### 4. Notlarınızdan sentez tablosu, paragraf planı ve kontrollü taslak
1. Ham notlarınızı **notlarım**, kaynak özetlerinizi **kaynaklar** klasörüne bırakın.
2. **Dosyalar** sekmesinde ilgili bölümü seçip **Plan çıkar**'a basın. Kerem iki bölüm hazırlar (`calisma/notlar/paragraf-plani-<bölüm>.md`):
   - **Sentez tablosu:** Her tema için sizin notunuz, destekleyen/çelişen kaynaklar ve kanıt durumu.
   - **Paragraf planı:** Her paragraf için ana iddia, dayanak, geçiş bağı ve eksikler.
3. Paragrafları bu plana göre kendiniz yazabilir ya da isterseniz **Metne dök** düğmesiyle (veya sohbette *"planı metne dök"* yazarak) Kerem'in plandaki maddelere dayalı ilk taslağı (`notlar/taslak-*.md`) çıkarmasını isteyebilirsiniz. Dayanağı eksik noktalar `[YAZAR: …]` olarak bırakılır.

### 5. Belgenin tamamını analiz ettirme
Tezinizi, makalenizi ya da dosyanızı **taslak** klasörüne yükleyip **Analiz et**'e basın. Ekip belgeyi bölümlere ayırır, her bölümü paralel özetler, tezin haritasını çıkarır, uzman raporlarını üretir ve Defne öncelikli bir geliştirme planı hazırlar. Aynı dosya adıyla yeni sürüm yüklediğinizde eskisi `eski-surumler/` altında yedeklenir.

### 6. Ana Beyin olarak Antigravity, Gemini CLI veya Claude
Kurulum ekranından **Google Antigravity**, **Gemini CLI** ya da **Claude Desktop** bağladığınızda kendi sohbetinizden doğrudan ekibi yönetebilirsiniz:
- Ana Beyin PDF/DOCX dosyalarını bölüm bölüm okur, canlı literatür taraması yapar, ajanlara paralel görev verir ve sonuçları panelde özetler.
- İsteğinizin başına veya sonuna **"çalışma yap"** yazdığınızda tüm süreç Tez Ofisi sohbetinde de görünür. Bu bağlantı EVREN token kotanızı kullanmaz.

![Ana Beyin görev dağıtıyor](uygulama/gorseller/claude-ana-beyin.png)

---

## Güncelleme

Yeni sürümler uygulama açılırken **kendiliğinden** yüklenir. Uygulama açıkken yeni sürüm çıkarsa üst çubukta **Güncellemeyi yükle** düğmesi görünür.
- ZIP ile kurduysanız uygulama yeni sürümü GitHub'dan kendisi indirir; Git ile klonladıysanız `git pull` ile çeker.
- Güncelleme yalnızca uygulama kodunu yeniler; **EVREN anahtarınıza (`config.json`) ve çalışmalarınıza (`calisma/`) hiçbir zaman dokunmaz.**

## Gizlilik

- Herkes **kendi** EVREN anahtarını ve **kendi** Claude/Google hesabını kullanır.
- Anahtarınız `config.json` dosyasında, çalışmalarınız, PDF önbelleğiniz ve notlarınız `calisma/` klasöründe yalnızca kendi bilgisayarınızda tutulur; `.gitignore` içindedir ve GitHub'a gönderilmez.
- Tez Ofisi; EVREN, seçtiğiniz akademik veri tabanları (OpenAlex, Crossref, PubMed, arXiv) ve bağladıysanız kendi Ana Beyin istemciniz dışında hiçbir yere veri göndermez. Güncelleme denetimi yalnızca GitHub'dan sürüm bilgisi alır.

## Klasör yapısı

```
Tez Ofisi.bat      ← kurar ve açar
README.md, LICENSE
uygulama/          ← uygulamanın kodu (güncellemeyle yenilenir)
config.json        ← ayarlarınız ve API anahtarınız (ilk açılışta oluşur, yerel)
calisma/           ← notlarım, kaynaklar, taslaklar ve ekibin notları (yerel)
```

Ayarlar `config.json` içinden de düzenlenebilir: `"otoKapanDakika"` (pencere kapalıyken kaç dakika sonra kapanacağı; `0` = hiç), `"mock": true` (anahtarsız deneme modu), `"port"`.

---

Lisans: [MIT](LICENSE) · Bu bağımsız bir projedir; EVREN, Anthropic veya Google'ın resmî bir ürünü değildir.
