# 🏢 Tez Ofisi

## Bu Uygulama Ne İşe Yarar?

**Tez Ofisi**, tez, makale, ödev, bitirme projesi, TÜBİTAK proje önerisi ya da doçentlik/profesörlük dosyası hazırlayan herkes için **bilgisayarınızda çalışan 6 kişilik yapay zekâ destekli akademik çalışma ekibidir.**

![Tez Ofisi çalışırken](uygulama/gorseller/ofis.gif)

### Kısaca size ne kazandırır?
- 📄 **Word ve PDF (resimli/taranmış PDF dâhil) okur:** Kaynaklarınızı ya da kendi yazdığınız taslakları yüklersiniz; ekip hepsini okur, özetler, sorunlu yerleri sayfa ve cümle göstererek bulur.
- 🔎 **İnternetten gerçek makale arar ve kaynak doğrular:** Uydurma kaynak yazmaz. OpenAlex, Crossref, PubMed ve arXiv üzerinden gerçek makaleleri bulur; elinizdeki bir kaynağın veya DOI numarasının doğru olup olmadığını kontrol eder.
- 🧠 **Ücretsiz Google veya Claude hesabıyla yönetebilirsiniz:** Claude hesabınız yoksa **Google Antigravity** veya **Gemini CLI** ile ücretsiz Google hesabınızı bağlayabilirsiniz.
- 🧭 **Dağınık notlarınızı sıraya sokar:** Ham notlarınızdan ve makalelerinizden **"hangi paragrafta ne yazılmalı, hangi kaynak kullanılmalı"** planı çıkarır.
- 📥 **Sonucu size Word (`.docx`) dosyası olarak verir:** Sohbetten dosya atıp bir görev verdiğinizde, ekip çalışmayı bitirince çıktıyı doğrudan bilgisayarınıza **Word belgesi** olarak indirebilirsiniz.

> **Önemli İlke:** Tez Ofisi kendi kafasından uydurma tez yazıp önünüze koymaz. Metni siz yazarsınız; ekip araştırmayı, incelemeyi, dil ve atıf denetimini yapar. Yalnızca siz notlarınızdan **paragraf planı** çıkarıp açıkça **"planı metne dök"** derseniz, Kerem o plandaki maddelere ve kaynaklara dayanarak düzenleyebileceğiniz bir ilk taslak hazırlar.

---

## Kimler Kullanabilir?

İlk kurulumda kendi durumunuzu seçtiğinizde ekip bütün yorumlarını sizin seviyenize göre değiştirir:

- **Lisans öğrencileri:** Bitirme projesi ve ödevlerde anlaşılır, adım adım anlatım.
- **Yüksek lisans ve Doktora araştırmacıları:** Tez önerisi, yeterlik, kuramsal çerçeve, yöntem tutarlılığı ve jüri soruları.
- **Doçentlik ve Profesörlük adayları:** Yayın–atıf uyumu, indeks dengesi (Q1/Q2, TR Dizin), yükselme dosyası ve proje önerisi incelemesi.
- **Danışmanlar / Hocalar:** Öğrencinin taslağını okuyup öğrenciye gönderilecek düzeltme listesi ve sorular çıkarma.
- **Araştırmacılar / Hakemler:** Makale, bildiri ve hakem değerlendirme raporu hazırlama.

---

## Başlamadan Önce: 2 Dakikada Kurulum (Adım Adım)

### 1. İndirin ve Açın (Windows)
1. Bu sayfanın sağ üstündeki yeşil **`<> Code`** düğmesine basın → **`Download ZIP`** seçeneğine tıklayın.
2. İnen ZIP dosyasını bilgisayarınızda istediğiniz bir klasöre çıkarın. *(Git biliyorsanız klonlayabilirsiniz.)*
3. Klasörün içindeki **`Tez Ofisi.bat`** dosyasına çift tıklayın.
   - Bilgisayarınızda Node.js yoksa *"kurulsun mu?"* diye sorar, **E** tuşuna basıp kurabilirsiniz.
   - Masaüstünüze **Tez Ofisi** simgesi ekler ve uygulamayı kendi penceresinde açar.
4. Bundan sonraki her seferde masaüstündeki **Tez Ofisi** simgesine tıklamanız yeterlidir.

*(macOS veya Linux kullanıyorsanız: Node.js 18+ kurun, klasörde `sh uygulama/baslat.sh` çalıştırın ve tarayıcıdan `http://localhost:3737` adresini açın.)*

---

### 2. İlk Açılışta 3 Ayarı Yapın (Kurulum Ekranı)

Uygulama ilk açıldığında **Kurulum** penceresi gelir (sonradan sağ üstteki **Kurulum** düğmesinden her zaman açabilirsiniz):

![Kurulum ekranı](uygulama/gorseller/kurulum.png)

#### Adım 1 — EVREN API Anahtarı *(Zorunlu)*
Ekibin (Defne, Kerem, Selin, Murat, Elif, Can) çalışabilmesi için yerli yapay zekâ platformu **EVREN** anahtarına ihtiyaç vardır:
1. [evren.ssyz.org.tr](https://evren.ssyz.org.tr/llm-inference) adresine girin ve **e-Devlet ile giriş** yapın.
2. **LLM Çıkarımı** sayfasından **API Anahtarı Oluştur** düğmesine basın.
3. Çıkan anahtarı (`evren_llm_...` ile başlar) kopyalayıp kurulum ekranındaki kutuya yapıştırın ve **Kaydet ve test et** deyin.
4. Kullanım şartlarını onaylamanızı isterse ekranda açılan metni okuyup **Okudum, kabul ediyorum**'a basın.

#### Adım 2 — Ana Beyin Bağlantısı *(İsteğe Bağlı — Claude veya Google/Gemini)*
Uygulamayı kendi başına da kullanabilirsiniz; ama isterseniz dışarıdaki bir yapay zekâyı (Claude veya Google Gemini) ofisin **baş editörü ("Ana Beyin")** olarak bağlayabilirsiniz:
- **Claude'unuz yoksa (ücretsiz Google hesabıyla):**
  - Bilgisayarınızda **Google Antigravity** kuruluysa **Antigravity'ye bağla** düğmesine basın, ardından Antigravity'yi yenileyin/yeniden açın.
  - Terminalde **Gemini CLI** kullanıyorsanız **Gemini CLI'ya bağla** düğmesine basın, terminalde `gemini` yazıp başlatın.
- **Claude masaüstü uygulamanız varsa:** **Claude'a bağla** düğmesine basın; Claude'u tamamen kapatıp (Görev Yöneticisi'nden tüm Claude işlemlerini sonlandırarak) yeniden açın.
- Bağlantı kurulduğunda ekranda yeşil **`✓ Bağlandı`** yazar.

#### Adım 3 — Profilinizi Seçin *(Önerilir)*
**Rolünüz** (Lisans, Yüksek lisans, Doktora, Doçentlik, Profesörlük, Danışman, Araştırmacı), **Belge türü** (Tez, Makale, Proje önerisi, Doçentlik dosyası, Hakem raporu vb.), **Alan** ve **Atıf stili** (APA 7, IEEE, Chicago vb.) seçeneklerini işaretleyip **Profili kaydet**'e basın.

---

## Ekranı Tanıyalım: Ofiste Kim Ne İş Yapar?

![Tez Ofisi nasıl çalışır](uygulama/gorseller/nasil-calisir.png)

| Kişi | Görevi (Günlük Dille) |
|---|---|
| **Defne** *(Koordinatör)* | Sizinle sohbet eden ekip lideri. Mesajınızı anlar, işi ekibe dağıtır ve sonuçları toparlayıp size geri döner. |
| **Kerem** *(Literatür)* | Yüklediğiniz makaleleri ve PDF'leri özetler, internetten gerçek yayın arar, notlarınızdan paragraf planı çıkarır. |
| **Selin** *(Yöntem)* | Araştırma deseni, örneklem sayısı, anket/deney düzeneği ve geçerlik-güvenirlik konusunda seçenekler sunar. |
| **Murat** *(Hakem)* | Çalışmanızı tez jürisi, dergi hakemi ya da doçentlik/proje paneli gözüyle eleştirir; gelebilecek soruları söyler. |
| **Elif** *(Dil & Üslup)* | Yazım/noktalama hatalarını, çok uzun cümleleri ve gereksiz tekrarları bulur; 50 üzerinden üslup puanı verir. |
| **Can** *(Atıf Denetçi)* | Metin içi atıflarla kaynakçayı karşılaştırır; eksik/fazla kaynakları ve seçtiğiniz stile (APA 7, IEEE…) uymayan yerleri gösterir. |
| **Ana Beyin** *(İsteğe bağlı)* | Bağladığınız Claude, Antigravity veya Gemini CLI ekibi yönetip dışarıdan görev verebilir. |

### Ofis Görünümü ve Sade Görünüm
Sağ üstteki **Ofis / Sade** düğmesiyle iki görünüm arasında geçebilirsiniz:
- **Ofis:** Ekibin masalarda çalışmasını, kütüphaneye gidişini ve toplantı yapmasını piksel ofiste canlı izlersiniz.
- **Sade:** Uzun raporları, geliştirme planlarını ve yazışmaları beyaz sayfada rahatça okumak içindir.

![Sade görünüm](uygulama/gorseller/sade-gorunum.png)

---

## Tüm Özellikler Nasıl Kullanılır? (Kullanım Kılavuzu)

### 1. Dosya Gönderip Soru Sormak ve Word (`.docx`) Dosyası Almak

En hızlı kullanım şekli sağ alttaki sohbet kutusudur:
1. İnceletmek istediğiniz dosyayı (`.docx`, `.pdf`, `.txt`, `.md`) doğrudan **sohbet yazma kutusunun üzerine sürükleyin** ya da **`📎 Dosya`** düğmesine basıp seçin.
2. Kutuya ne yapılmasını istediğinizi yazın. Örnekler:
   - *"Bu makaleyi özetle ve ana bulgularını çıkar"*
   - *"Eklediğim tezin giriş bölümünü jüri gözüyle eleştir"*
   - *"Uzun cümleleri ve anlatım bozukluklarını bul"*
3. **`Enter`** tuşuna basarak gönderin. *(Alt satıra geçmek isterseniz `Shift + Enter` kullanın.)*
4. Kutunun yanındaki **`Word (.docx)`** işareti açık olduğu için ekip işini bitirdiğinde yanıtın altında **`📥 Word (.docx) indir`** düğmesi çıkar. Tıkladığınızda bütün çalışma sonucu bilgisayarınıza Word dosyası olarak iner.

---

### 2. PDF ve Taranmış (Resimli) PDF Dosyalarını Okutmak

Tez Ofisi hem normal PDF'leri hem de tarayıcıdan/telefon kamerasından geçmiş (üzerindeki yazı fareyle seçilemeyen) PDF'leri okuyabilir:

![Dosyalar sekmesi](uygulama/gorseller/dosyalar.png)

1. Sağ üstteki **Dosyalar** sekmesine geçin.
2. Yukarıdan dosyanın nereye gideceğini seçin:
   - **`kaynaklar`:** Okutacağınız makaleler, kitap bölümleri, referans PDF'ler.
   - **`taslak`:** Kendi yazdığınız tez, makale, ödev veya dosya.
   - **`notlarım`:** Kendi aldığınız dağınık ham notlar.
3. Dosyaları kesikli alana sürükleyip bırakın.
4. **Normal PDF** ise hemen okunur. **Taranmış (resimli) PDF** ise uygulama bunu otomatik anlar ve Windows'un dahili Türkçe okuyucusuyla (OCR) yazıya döker.
5. Eğer taranmış PDF'te karmaşık tablolar, formüller varsa ya da okuma yetersiz gelirse:
   - Dosya adının yanındaki **`OCR / Tara`** düğmesine basabilir, ya da
   - Dosyanın üzerine tıklayıp açılan pencerede **`Görsel YZ ile tara`** düğmesini kullanabilirsiniz *(EVREN görsel yapay zekâ modeliyle sayfaları tek tek okur).*

> **Her notu Word'e çevirebilirsiniz:** **Dosyalar** sekmesinde ekip notlarının yanındaki **`Word`** düğmesine (veya `Word çıktıları` altındaki **`İndir`** düğmesine) tıklayarak istediğiniz dosyayı Word (`.docx`) olarak indirebilirsiniz.

---

### 3. Tezin veya Makalenin Tamamını Tek Tıkla Analiz Ettirmek (`Analiz et`)

Uzun bir teziniz, makaleniz ya da doçentlik dosyanız varsa:
1. Dosyayı **`taslak`** klasörüne yükleyin (`.docx`, `.pdf`, `.txt` veya `.md`).
2. **Dosyalar** sekmesinde dosyanın sağında çıkan sarı **`Analiz et`** düğmesine basın.
3. Ekip belgeyi başlıklarına göre bölümlere ayırır, her bölümü paralel okur ve size şunları hazırlar:
   - **Bölüm özetleri** (`calisma/notlar/...-bolum-ozetleri.md`)
   - **Tez haritası** (`calisma/notlar/...-tez-haritasi.md`)
   - **5 uzmanın ayrı inceleme raporu** (`...-gelistirme-hakem.md`, `yontem`, `literatur`, `editor`, `apa`)
   - **Öncelikli Geliştirme Planı** (hem panelde hem de indirilebilir **Word `.docx`** olarak!)
4. Aynı dosya adıyla yeni bir sürüm yüklediğinizde eski dosyanız silinmez, `taslak/eski-surumler/` içine yedeklenir.

---

### 4. İnternetten Gerçek Makale Taramak ve Kaynak Doğrulamak (`Tarama` Sekmesi)

Kafadan uydurma kaynak riskini sıfırlamak için gerçek akademik veri tabanlarını kullanabilirsiniz:

![Tarama sekmesi](uygulama/gorseller/tarama.png)

1. Üstteki **`Tarama`** sekmesine geçin.
2. Arama kutusuna konuyu yazın (Türkçe veya İngilizce), isterseniz yıl aralığı (`2020` – `2026`) ve veri tabanlarını (**OpenAlex, Crossref, PubMed, arXiv**) seçip **`Tara`** düğmesine basın.
3. Gelen yayınların özetini, atıf sayısını, DOI bağlantısını ve varsa **Açık PDF** bağlantısını inceleyin.
4. İşinize yarayan yayınların yanındaki kutucuğu işaretleyip **`Seçilenleri kaynaklara kaydet`** düğmesine basın; seçtikleriniz otomatik atıf künyesiyle doğrudan `kaynaklar/` klasörüne eklenir.
5. **Künye / DOI Doğrulama:** Alttaki kutuya elinizdeki bir DOI numarasını (ör. `10.1038/...`) veya bir kaynakça satırını yapıştırıp **`Doğrula`**'ya basarsanız o yayının gerçekten var olup olmadığını kontrol eder.

---

### 5. Dağınık Notlardan Paragraf Planı ve İlk Taslak Çıkarmak

*"Elimde notlar ve makaleler var ama nereden başlayıp nasıl sıraya koyacağımı bilmiyorum"* diyorsanız:
1. Ham notlarınızı **`notlarım`**, makalelerinizi **`kaynaklar`** klasörüne bırakın.
2. **Dosyalar** sekmesinde **"Notlarımdan paragraf planı"** kutusundan bölümü seçip (ör. *Giriş*, *Yöntem*, *Belgenin tamamı*) **`Plan çıkar`** düğmesine basın.
3. Kerem size iki şey hazırlar (hem not hem Word olarak):
   - **Sentez tablosu:** Hangi fikrinizi hangi kaynak destekliyor, hangisi çelişiyor?
   - **Paragraf planı:** 1. paragraf ne anlatacak, dayanağı ne, 2. paragrafa nasıl geçilecek, neresi eksik?
4. Bu plana bakarak kendi cümlelerinizle yazabileceğiniz gibi, isterseniz aynı kutudan planı seçip **`Metne dök`** düğmesine basabilirsiniz *(ya da sohbete `"planı metne dök"` yazabilirsiniz)*. Kerem **yalnızca o plandaki maddelere ve kaynaklara dayanarak** ilk taslak paragrafları yazar; dayanağı eksik olan yerlere **`[YAZAR: …]`** diye not bırakır. Sonucu Word olarak indirip kendi üslubunuzla düzenleyebilirsiniz.

---

### 6. Ekibi Antigravity, Gemini CLI veya Claude Üzerinden Yönetmek

Kurulum ekranından **Google Antigravity**, **Gemini CLI** veya **Claude Desktop** bağladıysanız:

![Ana Beyin görev dağıtıyor](uygulama/gorseller/claude-ana-beyin.png)

1. Doğrudan o uygulamanın sohbetine isteğinizi yazın (ör. *"taslak/tezim.pdf dosyamı incele ve Word raporu hazırla"*).
2. İsteğinizin başına veya sonuna **`çalışma yap`** eklerseniz, Ana Beyin ekibi piksel ofiste canlı toplayarak görevleri dağıtır ve tüm süreci Tez Ofisi ekranında da görürsünüz.
3. Ana Beyin kendi kotanızı (EVREN tokenınızı) harcamadan belgeleri bölüm bölüm okuyup literatür tarayabilir.

---

## Sık Sorulan Sorular

- **Oluşturulan Word dosyalarını nerede bulurum?**  
  Sohbet yanıtının hemen altındaki **`📥 Word (.docx) indir`** düğmesine tıklayarak direkt indirebilirsiniz. Tüm Word dosyaları ayrıca **Dosyalar → Word çıktıları** (`calisma/word/`) klasöründe saklanır.
- **Taranmış PDF yükledim ama yazılar okunmadı, ne yapmalıyım?**  
  Dosyalar sekmesinde PDF'in üzerine tıklayın ve açılan pencerenin üstündeki **`Görsel YZ ile tara`** düğmesine basın.
- **Uygulama internete veya başkasına benim tezimi gönderir mi?**  
  Hayır. API anahtarınız `config.json` dosyasında, bütün tez/not/Word dosyalarınız `calisma/` klasöründe yalnızca kendi bilgisayarınızda tutulur. Uygulama yalnızca EVREN, seçtiğiniz akademik tarama servisleri (OpenAlex/Crossref/PubMed/arXiv) ve bağladıysanız kendi Ana Beyin uygulamanızla iletişim kurar.
- **Yeni güncelleme çıkınca nasıl yüklenir?**  
  Uygulama açılırken GitHub'dan yeni sürümü kendiliğinden kontrol edip yükler; açıkken güncelleme gelirse üstte **`Güncellemeyi yükle`** düğmesi çıkar. Güncelleme sırasında ayarlarınız (`config.json`) ve çalışmalarınız (`calisma/`) asla silinmez.

---

## Klasör Yapısı (Merak Edenler İçin)

```text
Tez Ofisi.bat      ← Windows'ta kurar ve başlatır
README.md, LICENSE
uygulama/          ← Uygulamanın program dosyaları (güncellemeyle yenilenir)
config.json        ← Ayarlarınız ve API anahtarınız (sadece bilgisayarınızda)
calisma/           ← notlarım, kaynaklar, taslaklar, ekip notları ve word/ çıktıları
```

İleri düzey ayarlar için `config.json` içinden `"otoKapanDakika"` (pencere kapalıyken kapanma süresi), `"mock": true` (anahtarsız deneme modu) veya `"port"` değiştirilebilir.

---

Lisans: [MIT](LICENSE) · Bu bağımsız bir projedir; EVREN, Anthropic veya Google'ın resmî bir ürünü değildir.
