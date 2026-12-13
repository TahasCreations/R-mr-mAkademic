# 🏢 Tez Ofisi

**Tez, makale, proje önerisi ve teknik raporlar için EVREN yapay zekâ modelleriyle çalışan çok ajanlı araştırma ve geri bildirim ekibi.**
Öğrenciler, danışmanlar ve araştırmacılar için; eğitimden mühendisliğe, sağlıktan mimarlığa her alana uyarlanır. Ekibin ne yaptığını piksel-art bir ofiste canlı izlersiniz.

![Tez Ofisi çalışırken](uygulama/gorseller/ofis.gif)

> **Tez Ofisi metin yazmaz.** Metni yazar kendisi yazar. Ekip kaynakları okur, özetler, yöntem seçenekleri sunar, taslağı jüri, hakem ya da panel gözüyle eleştirir, uzun cümleleri ve anlatım bozukluklarını işaretler, atıfları seçilen stile göre denetler ve yazara soru sorar. Kaynak uydurmaz; emin olmadığı künyeleri "doğrulanmalı" diye işaretler.

---

## Kimler için?

Kurulum ekranındaki **Profil** bölümünden seçilir; ekip talimatlarını buna göre değiştirir.

| Seçim | Seçenekler | Ne değişir |
|---|---|---|
| **Rol** | Lisans · Yüksek lisans · Doktora · Doçentlik · Profesörlük · Danışman · Araştırmacı | Doçentlik ve profesörlük rollerinde ekip jüri/ÜAK ölçütlerine, doktora rolünde özgün katkıya, danışman rolünde öğrenci düzeltme listesine, lisans öğrencisine öğretici anlatıma göre uyumlanır |
| **Belge türü** | Tez · Makale / bildiri · Proje önerisi · Doçentlik / profesörlük dosyası · Hakem / jüri raporu · Bitirme projesi / teknik rapor | Beklenen yapı (IMRaD, TÜBİTAK, yükselme dosyası, jüri raporu) ve değerlendirici |
| **Alan** | Eğitim ve sosyal · Sağlık · Mühendislik · Mimarlık, planlama ve tasarım · Fen · Genel + kendi alanınız | Yöntem önerileri (ör. deney düzeneği ve standartlar, tasarım araştırması, CONSORT) ve kaynak aranacak veri tabanları (ör. IEEE Xplore, Avery Index, PubMed) |
| **Atıf stili** | APA 7 · IEEE · Chicago · Harvard · Vancouver · MLA · Kurum/dergi kılavuzu | Can'ın atıf ve kaynakça denetimi |

## İki görünüm

Üst çubuktaki **Ofis / Sade** düğmesiyle geçilir. **Ofis** görünümünde ekibin çalışmasını piksel ofiste izlersiniz. **Sade** görünüm uzun raporları okumak içindir: açık zemin, okumaya uygun yazı ve genişliği sınırlı bir metin sütunu, solda ekibin durum listesi. Sade görünümde ofis animasyonu durur, bilgisayarı yormaz.

![Sade görünüm](uygulama/gorseller/sade-gorunum.png)

---

## Kurulum (Windows)

1. Sağ üstteki yeşil **Code** düğmesinden **Download ZIP**'i seçin ve ZIP'i istediğiniz bir klasöre çıkarın. Git biliyorsanız klonlayabilirsiniz de; ikisi de güncelleme alır.
2. Klasördeki **`Tez Ofisi.bat`** dosyasına çift tıklayın.
   - Bilgisayarda Node.js yoksa sizin için kurmayı önerir.
   - Masaüstüne ve Başlat menüsüne **Tez Ofisi** simgesini ekler, sonra uygulamayı açar.
3. Bundan sonra masaüstündeki **Tez Ofisi** simgesini kullanın. Uygulama kendi penceresinde açılır.

İlk açılışta **Kurulum** ekranı gelir:

![Kurulum ekranı](uygulama/gorseller/kurulum.png)

| Adım | Ne yapılır |
|---|---|
| **1. EVREN API anahtarı** (zorunlu) | evren.ssyz.org.tr → e-Devlet ile giriş → *LLM Çıkarımı* → *API Anahtarı Oluştur*. Anahtarı yapıştırıp **Kaydet ve test et**'e basın. EVREN kullanım şartlarını onaylamanızı isterse metin ekranda açılır; okuyup **Okudum, kabul ediyorum** diyebilirsiniz. |
| **2. Ana Beyin bağlantısı** (isteğe bağlı) | Claude'u olmayanlar **Google Antigravity** veya **Gemini CLI** ile ücretsiz Google hesaplarını bağlayabilir; Claude kullanıcıları da Claude Desktop üzerinden bağlanır. Kurulum ekranından ilgili düğmeye basıp uygulamayı yenilediğinizde **✓ Bağlandı** yazar. |
| **3. Profil** (önerilir) | Rolünüz, belge türü, alan ailesi, alanınız ve atıf stili. Bkz. [Kimler için?](#kimler-için) |
| **5. Sürüm ve güncelleme** | Yüklü sürümü ve güncel olup olmadığını gösterir. |

Ekrandaki her durum gerçekten denetlenmiştir: anahtar ancak EVREN kabul ederse "Kayıtlı", Claude ancak bağlantıyı gerçekten açtığında "Bağlandı" görünür. Eksik bir zorunlu ayar varsa sağ üstte kırmızı **⚠ Kurulum eksik** düğmesi çıkar.

**macOS / Linux:** Node.js 18+ kurun, klasörde `sh uygulama/baslat.sh` çalıştırın ve tarayıcıda `http://localhost:3737` adresini açın.

---

## Ekip

![Tez Ofisi nasıl çalışır](uygulama/gorseller/nasil-calisir.png)

| Ajan | Görevi |
|---|---|
| **Defne** · Koordinatör | Mesajınızı anlar, işi ekibe dağıtır, raporları toplayıp size soru ve sonraki adım önerisiyle döner |
| **Kerem** · Literatür | Kaynakları özetler; ortak bulguları, çelişkileri, boşlukları çıkarır. Notlarınızdan sentez tablosu ve paragraf planı hazırlar |
| **Selin** · Yöntem | Desen, örneklem, veri toplama, geçerlik-güvenirlik seçenekleri sunar; kararı size bırakır |
| **Murat** · Hakem | Belgeyi türüne göre jüri, dergi hakemi ya da panelist gözüyle eleştirir |
| **Elif** · Dil & Üslup | Anlatım bozuklukları, uzun cümleler, klişe ve dolgu ifadeler, tekdüzelik; 50 puanlık üslup değerlendirmesi. Yeniden yazmaz, yer ve öneri yönü gösterir |
| **Can** · Atıf | Atıf–kaynakça tutarlılığını seçtiğiniz stile göre (APA, IEEE, Chicago…) denetler |
| **Ana Beyin** *(Claude / Antigravity / Gemini CLI · isteğe bağlı)* | Kendi Claude veya Google/Gemini hesabınızdan MCP ile bağlanır, ekibi yönetir |

## Kullanım

**Dosyalar** sekmesine kaynaklarınızı (makaleler) ve taslaklarınızı sürükleyin (`.docx`, `.pdf`, `.txt`, `.md`). Metin tabanlı PDF'ler doğrudan okunur; taranmış (resim) PDF'ler ise **OCR** veya **EVREN görsel yapay zekâ** ile taranıp metne dökülür. **Tarama** sekmesinden ise OpenAlex, Crossref, PubMed ve arXiv üzerinde canlı akademik literatür taraması ve DOI/künye doğrulaması yapabilirsiniz. Sonra **Sohbet** sekmesinde Defne'ye ne istediğinizi yazın, örneğin:

- "taslak/giris.docx dosyamı jüri gözüyle inceleyin"
- "kaynaklardaki çalışmalardan bir literatür tablosu çıkarın"
- "Araştırma sorum şu: … Hangi desen uygun olur?"

Bir istek yazdığınızda Defne ekibi toplantı masasında toplar. Her ajanın üstünde o an ne yaptığı yazar.

![Ekip bir isteği işliyor](uygulama/gorseller/ekip-calisiyor.png)

Ekibin ayrıntılı notları `calisma/notlar/` klasörüne kaydedilir.

![Dosyalar sekmesi](uygulama/gorseller/dosyalar.png)

### Notlarınızdan paragraf planı

Ham notlarınızı **notlarım** klasörüne, kaynak özetlerinizi **kaynaklar** klasörüne bırakın; Dosyalar sekmesinde bölümü seçip **Plan çıkar**'a basın. Kerem iki şey hazırlar:

- **Sentez tablosu:** her tema için notunuz, onu destekleyen ve onunla çelişen kaynaklar, kanıt durumu
- **Paragraf planı:** her paragraf için ana iddia (sizin notunuzdan), dayanak, bir önceki paragraftan geçiş ve eksikler

Plan iskelet ve kanıt haritasıdır, paragraf metni içermez; paragrafları kendi cümlelerinizle yazarsınız. Yazdığınız metni **taslak** klasörüne koyduğunuzda Elif, Murat ve Can inceleyebilir. Sonuç `calisma/notlar/paragraf-plani-<bölüm>.md` dosyasına kaydedilir.

### Belgenin tamamını analiz ettirme

Tezi, makaleyi ya da raporu **taslak** olarak yükleyip Dosyalar sekmesinde **Analiz et**'e basın. Ekip tezi başlıklarına göre bölümlere ayırır, her bölümü özetler, tezin haritasını çıkarır, her uzman kendi alanından inceler ve Defne öncelikli bir geliştirme planı hazırlar. Sonuçlar `calisma/notlar/` altına yazılır. Tezin yeni sürümünü aynı adla yüklediğinizde eskisi `taslak/eski-surumler/` klasörüne yedeklenir.

100 sayfalık bir tezin analizi kabaca 300–600 bin token tutar. Bölüm özetleri birkaç EVREN modeline paralel dağıtılır ve uzmanlara ilgili bölümler önceden verilir; bu yüzden analiz ve tek bir isteğin yanıtı, her adımı ayrı soran yaklaşıma göre birkaç kat daha az model çağrısıyla tamamlanır.

### Ana Beyin olarak Claude, Antigravity veya Gemini CLI

Claude Desktop, Google Antigravity ya da Gemini CLI bağlıysa sohbetinizden verdiğiniz istek panele düşer. Ana Beyin görevleri dağıtır, tezi (.docx veya .pdf) bölüm bölüm okur, canlı literatür taraması ve künye doğrulaması yapar, raporları değerlendirip sonucu panelde size yazar. **"çalışma yap"** derseniz bütün konuşma panel sohbetinde de görünür. Bu bağlantı EVREN kotanızı kullanmaz.

![Claude görev dağıtıyor](uygulama/gorseller/claude-ana-beyin.png)

---

## Güncelleme

Yeni sürümler uygulama açılırken **kendiliğinden** yüklenir. Uygulama açıkken yeni sürüm çıkarsa üstte **⬆ Güncelleme hazır** düğmesi görünür. ZIP ile kurduysanız uygulama yeni sürümü GitHub'dan kendisi indirir; klonladıysanız git ile çeker.

Güncelleme yalnızca `uygulama/` klasörünü ve kökteki `Tez Ofisi.bat`, `README.md` gibi dosyaları yeniler. **Anahtarınıza (`config.json`) ve çalışmalarınıza (`calisma/`) hiçbir zaman dokunmaz.**

## Gizlilik

- Herkes **kendi** EVREN anahtarını ve **kendi** Claude hesabını kullanır.
- Anahtar yalnızca bilgisayarınızdaki `config.json` dosyasında, tezleriniz ve notlarınız `calisma/` klasöründe durur. İkisi de `.gitignore` içindedir; GitHub'a gönderilmez.
- Tez Ofisi, EVREN ve (bağladıysanız) Claude dışında hiçbir yere veri göndermez. Güncelleme denetimi yalnızca GitHub'dan sürüm bilgisi alır.

## Klasör yapısı

```
Tez Ofisi.bat      ← kurar ve açar
README.md, LICENSE
uygulama/          ← uygulamanın kodu (güncellemeyle yenilenir)
config.json        ← sizin ayarlarınız ve anahtarınız (ilk açılışta oluşur, yerel)
calisma/           ← notlarım, kaynaklar, taslaklar ve ekibin notları (yerel)
```

Ayarlar `config.json` içinden de değiştirilebilir: `"otoKapanDakika"` (pencere kapalıyken kaç dakika sonra kapanacağı; 0 = hiç), `"mock": true` (anahtarsız deneme modu), `"port"`.

---

Lisans: [MIT](LICENSE) · Bu bağımsız bir projedir; EVREN'in resmî bir ürünü değildir.
