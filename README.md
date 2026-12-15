# 🏢 Tez Ofisi

## Bu Uygulama Ne İşe Yarar?

**Tez Ofisi**; tez, tıpta uzmanlık tezi, olgu sunumu, makale, bitirme projesi, TÜBİTAK proje önerisi ya da doçentlik/profesörlük dosyası hazırlayan herkes için **kendi bilgisayarınızda çalışan 9 karakterli (Defne + 7 EVREN uzmanı + isteğe bağlı Ana Beyin) yapay zekâ destekli akademik çalışma ekibidir.**

![Tez Ofisi çalışırken](uygulama/gorseller/ofis.gif)

> 📄 **Görsel Tanıtım ve Kullanım Kitapçığı (PDF):** Uygulamanın tüm özelliklerini sayfa sayfa anlatan PDF rehberini buradan indirebilirsiniz → [**Tez-Ofisi-Tanitim-Kilavuzu.pdf**](Tez-Ofisi-Tanitim-Kilavuzu.pdf)

### Kısaca size ne kazandırır?
- 📄 **Word ve PDF (resimli/taranmış PDF dâhil) okur:** Kaynaklarınızı ya da kendi yazdığınız taslakları yüklersiniz (`.docx`, `.pdf`, `.txt`, `.md`, `.bib`, `.ris`); ekip hepsini okur, özetler, sorunlu yerleri bölüm ve cümle göstererek bulur.
- 🔎 **İnternetten gerçek makale arar ve kaynak doğrular:** Uydurma kaynak yazmaz. **OpenAlex, Crossref, PubMed ve arXiv** üzerinden gerçek yayınları bulur; elinizdeki bir kaynağın veya DOI numarasının doğru olup olmadığını kontrol eder.
- 📚 **Zotero ile çift yönlü çalışır:** Zotero 7 açıkken koleksiyonlarınızı doğrudan `kaynaklar/` klasörüne aktarır, tarama sonuçlarını tek tıkla **Zotero'ya gönderir** (`127.0.0.1:23119`) ve **`.ris` / `.bib` / CSL JSON** dosyalarını okuyup dışa aktarır.
- 🧠 **Ücretsiz Google veya Claude hesabıyla yönetebilirsiniz:** Claude hesabınız yoksa **Google Antigravity** veya **Gemini CLI** ile ücretsiz Google hesabınızı bağlayarak ekibi dışarıdan "Baş Editör (Ana Beyin)" gibi yönetebilirsiniz.
- 🩺 **Tıp, cerrahi, diş hekimliği, mühendislik, eğitim/sosyal, mimarlık ve fen için alan ayarı:** Seçtiğiniz alana göre inceleme ölçütleri, önerilen veri tabanları ve atıf kuralları (`APA 7`, `Vancouver`, `AMA`, `IEEE` vb.) otomatik uyarlanır.
- ✍️ **50 puanlık dil & üslup denetimi yapar (Türkçe + İngilizce):** Metninizi sizin yerinize yeniden yazmadan gereksiz uzun cümleleri, anlatım bozukluklarını ve basmakalıp yapay zekâ/dolgu ifadelerini bulup Word tablosu hâlinde düzeltme yönü önerir.
- 🧭 **Dağınık notlarınızı sıraya sokar:** Ham notlarınızdan ve makalelerinizden **"hangi paragrafta ne yazılmalı, hangi kaynak kullanılmalı"** planı çıkarır.
- 📥 **Sonucu size Word (`.docx`) dosyası olarak verir:** Sohbetten dosya atıp **`Enter`** ile görev verdiğinizde, ekip çalışmayı bitirince çıktıyı doğrudan bilgisayarınıza **Word belgesi** olarak indirebilirsiniz.

> **Değişmez İlke:** Tez Ofisi kendi kafasından uydurma tez yazıp önünüze koymaz ve metninizi sizin sesinizden koparan sözde "insansılaştırma" hileleri yapmaz. Metni siz yazarsınız; ekip araştırmayı, incelemeyi, dil ve atıf denetimini yapar. Yalnızca siz notlarınızdan **paragraf planı** çıkarıp açıkça **"planı metne dök"** derseniz, Kerem o plandaki maddelere ve kaynaklara dayanarak düzenleyebileceğiniz işaretli (`[YAZAR: …]`) bir ilk taslak hazırlar.

### Son Güncellemelerde Neler Eklendi?
- 📚 **Sayı Sınırı Olmadan Çoklu PDF/Dosya Okuma & EVREN 5 Model Entegrasyonu:** Artık 3 PDF ya da kısa adım sınırı yok! Kerem (`deepseek-v4.1-flash`, ~1M token bağlam) düzinelerce PDF'i aynı anda birebir tam metin okur; ekibin diğer uzmanları (`Bora` · `glm-5.3` amiral gemisi derin sentez, `Deniz` · `qwen3-vl-30b` ağır görsel/tablo/OCR, `Selin`, `Murat`, `Elif`, `Can`) gönderilen bütün dosyaları eksiksiz görür. **Kurulum → Ekip ve EVREN modelleri** bölümünden ajanların modelini değiştirebilir veya EVREN'den canlı modelleri çekebilirsiniz.
- 🗑️ **Dosya, Klasör ve Eski Sürüm Temizliği:** İstenmeyen dosyaları satırdaki veya önizlemedeki **Sil** düğmesiyle tek tıkla silebilir, klasörleri **Temizle** ile boşaltabilir ve `eski-surumler/` arşivini (`Yedekleri sil`) temizleyebilirsiniz. Ajanlar daima en güncel aktif dosyalara odaklanır; silinen ya da eski sürüm dosyaları okumaz.
- 📚 **Zotero Uyumluluğu (Canlı + Dosya Modu):** Açık Zotero uygulamanıza tek tıkla yayın gönderme (`📤 Zotero'ya gönder`), Zotero 7 koleksiyonlarından doğrudan içe aktarma, `.ris` / `.bib` indirme ve Zotero dışa aktarımlarını (`.ris`, `.bib`, `CSL JSON`) otomatik biçimli okumaya/Word'e dönüştürme.
- 🩺 **Tıp, Cerrahi, Diş Hekimliği ve Sağlık Profilleri:** *Tıpta uzmanlık öğrencisi (asistan)* ve *Uzman hekim / Cerrah* rolleri; *Tıpta uzmanlık tezi* ve *Olgu sunumu / klinik araştırma makalesi* belge türleri; hızlı uzmanlık/branş seçici; `AMA` ve `Vancouver` künye biçimlendirme; tıp seçilince otomatik `PubMed` taraması ve **KVKK hasta verisi anonimleştirme** hatırlatması.
- 📥 **Tek Tıkla Word (`.docx`) Çıktısı & `Enter` ile Gönderme:** Sohbet kutusuna dosya sürükle-bırak (`📎 Dosya`) ve `Enter` ile hızlı gönderme (`Shift + Enter` alt satır); harici npm paketi gerektirmeden doğrudan `.docx` üretip indirme.
- ✍️ **Türkçe + İngilizce Üslup ve Klişe Denetimi (`Elif`):** Otomatik cümle uzunluğu (`>25` kelime) ve tekrar/kalıp sayımı, 5 boyuttan 50 puanlık değerlendirme ve Word uyumlu düzeltme tablosu.
- 🤖 **Google Antigravity & Gemini CLI Desteği + Ağır Görsel PDF OCR (`qwen3-vl-30b`):** Claude dışında ücretsiz Google hesabıyla Ana Beyin bağlantısı, taranmış PDF'ler için Windows Türkçe OCR ve `qwen3-vl-30b` öncelikli EVREN Görsel YZ sayfa okuma.

---

## Hangi Alanlarda ve Kimler İçin Neler Yapabilir?

İlk kurulumda **Rolünüzü, Belge Türünüzü, Alan Ailenizi ve Atıf Stilinizi** seçtiğinizde ekibin tüm inceleme ölçütleri alanınıza göre değişir.

### 1. Alanlara Göre Yapabilecekleri

| Alan Ailesi | Desteklenen Odak & Ölçütler | Öncelikli Veri Tabanları | Neler Yapar / Neleri Kontrol Eder? |
|---|---|---|---|
| **🩺 Tıp ve Cerrahi Bilimler** *(Tıp ve cerrahi bilimler, Cerrahi tıp, Dahili tıp, Temel tıp)* | `CONSORT`, `STROBE`, `CARE`, `STARD`, `ARRIVE`, `Clavien-Dindo`, güç analizi, etik kurul & hasta onamı, KVKK anonimleştirme | `PubMed/MEDLINE`, `Cochrane Library`, `ClinicalTrials.gov`, `Scopus`, `Web of Science`, `ULAKBİM TR Dizin`, `bioRxiv/medRxiv` | • **Cerrahi & klinik seriler:** Retrospektif/prospektif kohort, vaka serisi, randomize çalışma ve perioperatif komplikasyon/sonuç ölçütlerini (*Clavien-Dindo* vb.) denetler.<br>• **Olgu sunumu & uzmanlık tezi:** `Gereç ve Yöntem` / `Hastalar ve Yöntem` / `Genel Bilgiler` bölümlerini tanır; dahil etme-dışlama ölçütleri, klinik zaman çizelgesi ve savunma sorularını çıkarır.<br>• **Hızlı branş seçimi:** Genel Cerrahi, Ortopedi, Beyin/KVC, Kadın Doğum, Üroloji, KBB, Göz, Plastik/Göğüs/Çocuk Cerrahisi, Anesteziyoloji, Patoloji; İç Hastalıkları, Kardiyoloji, Nöroloji, Pediatri, Göğüs, Enfeksiyon, Psikiyatri, Radyoloji, Acil Tıp, Aile Hekimliği, FTR, Halk Sağlığı; Anatomi, Fizyoloji, Biyokimya, Mikrobiyoloji, Genetik, Biyoistatistik.<br>• **Otomatik kolaylık:** `PubMed` taramasını otomatik seçer, `Vancouver` / `AMA` atıf künyesi üretir, hasta verisi anonimleştirme uyarısı gösterir. |
| **🦷 Diş Hekimliği ve Sağlık Bilimleri** *(Diş hekimliği; Hemşirelik, Eczacılık, FTR, Beslenme ve Diyetetik, Ebelik, Sağlık Yönetimi, Odyoloji, Dil ve Konuşma Terapisi)* | `CONSORT`, `STROBE`, `CARE`, `PRISMA`, örneklem büyüklüğü, biyouyumluluk, etik kurul & onam | `PubMed/MEDLINE`, `Cochrane Library`, `CINAHL`, `Scopus`, `Web of Science`, `ULAKBİM TR Dizin` | • **Diş hekimliği:** Klinik ve *in-vitro* dental çalışmalar ile materyal/biyouyumluluk testlerini; Ağız, Diş ve Çene Cerrahisi, Ortodonti, Endodonti, Periodontoloji, Protetik/Restoratif/Pedodonti/Radyoloji branşlarında inceler.<br>• **Sağlık bilimleri:** Klinik ve epidemiyolojik desenleri, ölçek/örneklem yeterliliğini, sistematik derleme (`PRISMA`) akışını ve `Vancouver`/`AMA` atıf uyumunu kontrol eder. |
| **📚 Eğitim ve Sosyal Bilimler** | Nicel, nitel ve karma desenler (deneysel, tarama, durum çalışması, olgubilim), ölçek geçerlik-güvenirliği, etik kurul izni | `ERIC`, `ULAKBİM TR Dizin`, `YÖK Ulusal Tez Merkezi`, `DergiPark`, `Google Scholar`, `Web of Science / Scopus` | • Kuramsal çerçeve–araştırma sorusu–yöntem–bulgu uyumunu inceler.<br>• Örneklem/çalışma grubu seçimini, veri toplama araçlarının geçerlik-güvenirlik kanıtlarını ve `APA 7` / `Chicago` / `MLA` / `Harvard` atıf düzenini denetler. |
| **⚙️ Mühendislik** | Deney düzeneği ve ölçüm belirsizliği, simülasyon/model doğrulama, *baseline* kıyası, tekrarlanabilirlik, `IEC`/`ISO`/`IEEE`/`TS`, `SI` birimleri | `IEEE Xplore`, `ScienceDirect`, `Scopus`, `Web of Science`, `ACM Digital Library`, `SpringerLink`, `Google Patents`, `TÜRKPATENT` | • Bitirme projesi, teknik rapor veya mühendislik tezinde tasarım gerekçelerini, test/doğrulama adımlarını, şekil-tablo numaralandırmasını ve birim tutarlılığını inceler.<br>• Karşılaştırmalı performans kıyaslarının (*baseline*) ve `IEEE` atıf biçiminin eksiksiz olmasını kontrol eder. |
| **🏛️ Mimarlık, Planlama ve Tasarım** | Tasarım araştırması, vaka ve alan çalışması, mekân analizi, çizim/görsel belgeleme, kullanıcı çalışmaları, yönetmelik & standartlar | `Avery Index`, `ScienceDirect`, `Scopus`, `Taylor & Francis`, `JSTOR`, `ULAKBİM TR Dizin`, `YÖK Ulusal Tez Merkezi` | • Kavram–tasarım ilişkisinin metin ve görsel belgelerde tutarlı kurulup kurulmadığını sorgular.<br>• Alan/mekân analizi bulguları ile tasarım kararları arasındaki bağı jüri gözüyle değerlendirir. |
| **🔬 Fen ve Doğa Bilimleri** | Deney tasarımı ve kontrol grupları, ölçüm/hata analizi, istatistiksel çıkarım, veri ve kod paylaşımı, tekrarlanabilirlik | `Scopus`, `Web of Science`, `ScienceDirect`, `arXiv`, `ChemRxiv`, `bioRxiv` | • Kontrol gruplarının, deney tekrarlarının ve hata payı/istatistik raporlamasının yeterliliğini inceler.<br>• `arXiv` üzerinden canlı literatür tarar ve veri/kod paylaşımı açıklığını kontrol eder. |
| **🌐 Genel Akademik Çalışmalar** | Yerleşik araştırma desenleri, veri toplama ve analiz, geçerlik-güvenirlik ve araştırma etiği | `Google Scholar`, `Scopus`, `Web of Science`, `ULAKBİM TR Dizin`, `YÖK Ulusal Tez Merkezi` | • Disiplinlerarası veya genel çalışmalarda bütünlük, yöntem tutarlılığı, üslup ve atıf denetimi sağlar. |

### 2. Kullanıcının Rolüne ve Belge Türüne Göre Desteği

- **Lisans öğrencileri (Bitirme projesi / teknik rapor / ödev):** Temel kavramları hatırlatan, anlaşılır, adım adım yönlendirme.
- **Yüksek lisans ve Doktora araştırmacıları (Tez / yeterlik):** Özgün bilimsel katkı, kuramsal çerçeve, metodolojik savunulabilirlik ve jüri savunma soruları.
- **Tıpta / Diş hekimliğinde uzmanlık öğrencileri (Uzmanlık tezi):** Klinik araştırma tasarımı, etik kurul ve hasta onamı, istatistiksel güç, KVKK anonimleştirme ve uzmanlık tez savunması soruları.
- **Uzman Hekimler ve Cerrahlar (Olgu sunumu / klinik araştırma makalesi):** Cerrahi vaka serileri, klinik anlamlılık, `CARE`/`CONSORT`/`STROBE`/`STARD` uyumu, `PubMed` taraması ve klinik hakem düzeltmeleri.
- **Doçentlik ve Profesörlük adayları (Akademik yükselme dosyası / büyük projeler):** ÜAK doçentlik ölçütleri odağında yayın–atıf uyumu, indeks dengesi (`Q1/Q2`, `TR Dizin`), TÜBİTAK `1001/1003` veya `Horizon Europe` proje yapısı incelemesi.
- **Danışmanlar / Hocalar:** Öğrencinin taslağını okuyup öğrenciye iletilebilecek güçlü yanlar, öncelikli düzeltme listesi ve yönlendirici sorular çıkarma *(öğrenci yerine metin yazmaz)*.
- **Araştırmacılar / Hakemler (Makale / bildiri / hakem raporu):** `IMRaD` yapısı, dergi kapsamı ve sözcük sınırı kontrolü; majör/minör hakem değerlendirme raporu hazırlama.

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

### 2. İlk Açılış Ayarları (Kurulum Ekranı)

Uygulama ilk açıldığında **Kurulum** penceresi gelir (sonradan sağ üstteki **Kurulum** düğmesinden her zaman açabilirsiniz):

![Kurulum ekranı](uygulama/gorseller/kurulum.png)

#### Adım 1 — EVREN API Anahtarı *(Zorunlu)*
Ekibin (Defne, Kerem, Bora, Selin, Murat, Elif, Can, Deniz) çalışabilmesi için yerli yapay zekâ platformu **EVREN** anahtarına ihtiyaç vardır:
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
**Rolünüz**, **Belge türü**, **Alan ailesi** ve **Atıf stili** (*APA 7, Vancouver, AMA, IEEE, Chicago, Harvard, MLA, Kurum/dergi kılavuzu*) seçeneklerini işaretleyip **Profili kaydet**'e basın:
- Tıp veya sağlık alanlarından birini seçtiğinizde açılan **Tıpta uzmanlık / sağlık branşı (hızlı seçim)** listesinden doğrudan kendi uzmanlık dalınızı (ör. *Genel Cerrahi, Kardiyoloji, Ortopedi ve Travmatoloji, İç Hastalıkları*) tek tıkla seçebilirsiniz.
- Tıp/cerrahi/diş hekimliği alanlarında varsayılan atıf stili otomatik **`Vancouver`** olarak önerilir ve **Tarama** sekmesinde **`PubMed`** otomatik işaretlenir.

#### Adım 4 — Ekip ve EVREN Modelleri *(İsteğe Bağlı)*
Kurulum ekranının **4. Ekip ve EVREN modelleri** bölümünde her asistanın kullandığı EVREN modelini (`deepseek-v4.1-flash`, `glm-5.3`, `qwen3.8-flash-next`, `gemma-4-31b`, `qwen3-vl-30b`, `auto`) görebilir, isterseniz değiştirebilir veya **`EVREN'den canlı modelleri çek`** düğmesiyle hesabınızdaki yeni modelleri anında listeleyebilirsiniz. *(Varsayılana dönmek için `Varsayılanlara döndür` düğmesi her zaman hazırdır.)*

---

## Ekranı Tanıyalım: Ofiste Kim Ne İş Yapar?

![Tez Ofisi nasıl çalışır](uygulama/gorseller/nasil-calisir.png)

| Kişi | Varsayılan EVREN Modeli | Görevi (Günlük Dille) |
|---|---|---|
| **Defne** *(Koordinatör)* | `deepseek-v4.1-flash` *(~1M bağlam)* | Sizinle sohbet eden ekip lideri. Mesajınızı anlar, işi ekibe dağıtır ve sonuçları toparlayıp size geri döner. |
| **Kerem** *(Literatür)* | `deepseek-v4.1-flash` *(~1M bağlam)* | Sayı sınırı olmadan bütün PDF ve kaynaklarınızı baştan sona okur, internetten gerçek yayın arar, sentez tablosu ve paragraf planı çıkarır. |
| **Bora** *(Derin Sentez)* | `glm-5.3` *(Amiral gemisi)* | Karmaşık akıl yürütmeyle çoklu kaynaklar arasındaki çelişkileri, kuramsal boşlukları ve argüman zincirini derinlemesine analiz eder; Kerem'in yükünü paylaşır. |
| **Selin** *(Yöntem)* | `qwen3.8-flash-next` | Araştırma deseni, örneklem/güç analizi, klinik/cerrahi veya deney düzeneği, kılavuzlar (`CONSORT`, `CARE`, `STROBE`, `STARD` vb.) ve geçerlik-güvenirlik konusunda seçenekler sunar. |
| **Murat** *(Hakem)* | `glm-5.3` *(Amiral gemisi)* | Çalışmanızı tez jürisi, uzmanlık tez jürisi, tıp/alan dergisi hakemi ya da doçentlik/proje paneli gözüyle eleştirir; gelebilecek soruları çıkarır. |
| **Elif** *(Dil & Üslup)* | `qwen3.8-flash-next` | Türkçe ve İngilizce metinlerde anlatım bozukluklarını, 25 kelimeyi aşan cümleleri, şişirme/dolgu kalıpları ve tekrarları bulur; 50 üzerinden üslup puanı ve Word düzeltme tablosu verir. |
| **Can** *(Atıf Denetçi)* | `gemma-4-31b` | Metin içi atıflarla kaynakçayı karşılaştırır; eksik/fazla kaynakları, DOI'leri ve seçtiğiniz stile (`APA 7`, `Vancouver`, `AMA`, `IEEE` vb.) uymayan yerleri gösterir. |
| **Deniz** *(Görsel & Veri)* | `qwen3-vl-30b` *(Ağır görsel)* | Taranmış PDF sayfalarını, karmaşık tabloları, şekilleri, grafikleri ve sayısal/klinik verileri okuyup denetler; ağır görsel PDF taramada birincil modeldir. |
| **Ana Beyin** *(İsteğe bağlı)* | Claude / Antigravity / Gemini | Bağladığınız Claude, Antigravity veya Gemini CLI ekibi yönetip dışarıdan görev verebilir. |

> Kurulum ekranındaki **Ekip ve EVREN modelleri** bölümünden istediğiniz ajanın modelini değiştirebilir veya EVREN hesabınızdaki canlı modelleri çekebilirsiniz.

### Ofis Görünümü ve Sade Görünüm
Sağ üstteki **Ofis / Sade** düğmesiyle iki görünüm arasında geçebilirsiniz:
- **Ofis:** Ekibin masalarda çalışmasını, kütüphaneye gidişini ve toplantı yapmasını piksel ofiste canlı izlersiniz.
- **Sade:** Uzun raporları, geliştirme planlarını ve yazışmaları beyaz sayfada rahatça okumak içindir.

![Sade görünüm](uygulama/gorseller/sade-gorunum.png)

---

## Tüm Özellikler Nasıl Kullanılır? (Kullanım Kılavuzu)

### 1. Dosya Gönderip Soru Sormak ve Word (`.docx`) Dosyası Almak

En hızlı kullanım şekli sağ alttaki sohbet kutusudur:
1. İnceletmek istediğiniz bir veya **birden çok dosyayı/PDF'i** (`.docx`, `.pdf`, `.txt`, `.md`, `.bib`, `.ris`, `.json`, `.csv`) doğrudan **sohbet yazma kutusunun üzerine sürükleyin** ya da **`📎 Dosya`** düğmesine basıp seçin. Sayı sınırı yoktur; eklediğiniz dosyalar Kerem ile birlikte diğer tüm asistanlar tarafından baştan sona okunur.
2. Kutuya ne yapılmasını istediğinizi yazın. Örnekler:
   - *"Bu makaleyi özetle ve ana bulgularını çıkar"*
   - *"Eklediğim uzmanlık tezinin gereç ve yöntem bölümünü jüri gözüyle eleştir"*
   - *"Uzun cümleleri, anlatım bozukluklarını ve dolgu ifadeleri bul"*
3. **`Enter`** tuşuna basarak gönderin. *(Alt satıra geçmek isterseniz `Shift + Enter` kullanın.)*
4. Kutunun yanındaki **`Word (.docx)`** işareti açık olduğu için ekip çalışmayı bitirdiğinde yanıtın altında **`📥 Word (.docx) indir`** düğmesi çıkar. Tıkladığınızda bütün çalışma sonucu bilgisayarınıza Word dosyası olarak iner.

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
   - Dosyanın üzerine tıklayıp açılan pencerede **`Görsel YZ ile tara`** düğmesini kullanabilirsiniz *(EVREN `qwen3-vl-30b` görsel modeliyle sayfaları tek tek okur ve gerekirse yedek modellere geçer).*

> **Gereksiz / eski dosyaları silmek:** İstenmeyen dosyaları satırdaki veya önizlemedeki **`Sil`** düğmesiyle kaldırabilir, bir klasörü **`Temizle`** ile boşaltabilir ya da güncellemelerden biriken yedekleri **`Yedekleri sil`** ile temizleyebilirsiniz. Ekip daima en güncel aktif dosyalarınızı esas alır.

> **Her notu Word'e çevirebilirsiniz:** **Dosyalar** sekmesinde ekip notlarının ve kendi notlarınızın yanındaki **`Word`** düğmesine (veya `Word çıktıları` altındaki **`İndir`** düğmesine) tıklayarak istediğiniz dosyayı Word (`.docx`) olarak indirebilirsiniz.

---

### 3. Tezin veya Makalenin Tamamını Tek Tıkla Analiz Ettirmek (`Analiz et`)

Uzun bir teziniz, uzmanlık teziniz, makaleniz ya da doçentlik dosyanız varsa:
1. Dosyayı **`taslak`** klasörüne yükleyin (`.docx`, `.pdf`, `.txt` veya `.md`).
2. **Dosyalar** sekmesinde dosyanın sağında çıkan sarı **`Analiz et`** düğmesine basın.
3. Ekip belgeyi başlıklarına göre bölümlere ayırır, her bölümü paralel okur ve size şunları hazırlar:
   - **Bölüm özetleri** (`calisma/notlar/...-bolum-ozetleri.md`)
   - **Tez haritası** (`calisma/notlar/...-tez-haritasi.md`)
   - **7 uzmanın ayrı inceleme raporu** (`...-gelistirme-hakem.md`, `yontem`, `literatur`, `sentez`, `editor`, `apa`, `gorsel`)
   - **Öncelikli Geliştirme Planı** (hem panelde hem de indirilebilir **Word `.docx`** olarak!)
4. Aynı dosya adıyla yeni bir sürüm yüklediğinizde eski dosyanız `taslak/eski-surumler/` içine yedeklenir (isterseniz **Yedekleri sil** ile temizleyebilirsiniz); ekip daima en son sürümü okur.

---

### 4. İnternetten Gerçek Makale Taramak ve Kaynak Doğrulamak (`Tarama` Sekmesi)

Kafadan uydurma kaynak riskini sıfırlamak için gerçek akademik veri tabanlarını kullanabilirsiniz:

![Tarama sekmesi](uygulama/gorseller/tarama.png)

1. Üstteki **`Tarama`** sekmesine geçin.
2. Arama kutusuna konuyu yazın (Türkçe veya İngilizce), isterseniz yıl aralığı (`2020` – `2026`), `Yalnızca açık erişim` filtresi ve veri tabanlarını (**OpenAlex, Crossref, PubMed, arXiv**) seçip **`Tara`** düğmesine basın. *(Tıp, cerrahi, diş hekimliği veya sağlık alanı seçtiğinizde `PubMed` otomatik işaretlenir.)*
3. Gelen yayınların özetini, atıf sayısını, DOI bağlantısını ve varsa **Açık PDF** bağlantısını inceleyin.
4. İşinize yarayan yayınların yanındaki kutucuğu işaretleyip **`Seçilenleri kaynaklara kaydet`** düğmesine basın; seçtikleriniz seçili atıf stilinize (`APA 7`, `Vancouver`, `AMA`, `IEEE` vb.) göre hazırlanmış künyesiyle doğrudan `kaynaklar/` klasörüne eklenir (isterseniz hemen yanındaki **`📤 Zotero'ya gönder`**, **`📥 Zotero (.ris)`** veya **`📥 BibTeX (.bib)`** düğmelerini kullanın).
5. **Künye / DOI Doğrulama:** Alttaki kutuya elinizdeki bir DOI numarasını (ör. `10.1038/...`) veya bir kaynakça satırını yapıştırıp **`Doğrula`**'ya basarsanız o yayının gerçekten var olup olmadığını Crossref ve OpenAlex üzerinden kontrol eder.

---

### 5. Zotero Nasıl Bağlanır ve Kullanılır? (Adım Adım)

Zotero kullanıyorsanız herhangi bir API anahtarı almadan iki yoldan biriyle çalışabilirsiniz:

#### A. Canlı Zotero Bağlantısı *(Zotero 7 — Tek Seferlik Ayar)*
1. Bilgisayarınızda **Zotero 7** uygulamasını açın.
2. Zotero menüsünden **Düzenle → Ayarlar → Gelişmiş** *(macOS'ta `Zotero → Settings → Advanced`)* bölümüne girin.
3. **"Bu bilgisayardaki diğer uygulamaların Zotero ile iletişim kurmasına izin ver"** *(Allow other applications on this computer to communicate with Zotero)* kutusunu işaretleyin.
4. Tez Ofisi'nde **Tarama** sekmesine geçip **Yenile**'ye bastığınızda **`✓ Zotero 7 bağlı`** yazar ve tüm Zotero koleksiyonlarınız listelenir.
5. Koleksiyonunuzu seçip **`Zotero'dan kaynaklara aktar`** dediğinizde yayınlar seçili atıf stilinize (`APA 7`, `Vancouver`, `AMA`, `IEEE` vb.) ve özetlerine göre doğrudan `kaynaklar/zotero-*.md` olarak eklenir.

#### B. Tek Tıkla Zotero'ya Yayın Gönderme *(Zotero 6 ve 7)*
1. Bilgisayarınızda Zotero'yu açın ve yeni kaynakların ekleneceği koleksiyona tıklayın.
2. Tez Ofisi **Tarama** sekmesinde aradığınız makaleleri işaretleyip **`📤 Zotero'ya gönder`** düğmesine basın; seçili yayınlar (yazarlar, dergi, cilt/sayı/sayfa, yıl, DOI, özet) anında Zotero'ya kaydedilir.

#### C. Zotero 6 veya Dosya Yolu *(Zotero Kapalıyken Bile Çalışır)*
- **Zotero'dan Tez Ofisi'ne:** Zotero'da bir koleksiyona sağ tıklayıp **Koleksiyonu Dışa Aktar** (`RIS`, `BibTeX` veya `CSL JSON`) deyin; çıkan dosyayı **Tarama → `📂 .ris / .bib / Zotero JSON yükle`** düğmesiyle *(veya **Dosyalar** sekmesine sürükleyerek)* yükleyin. Ekip dosyadaki künyeleri otomatik biçimlendirir; isterseniz tek tıkla **`Word`** belgesine çevirebilirsiniz.
- **Tez Ofisi'nden Zotero'ya:** Tarama sonuçlarından **`📥 Zotero (.ris)`** veya **`📥 BibTeX (.bib)`** indirin; inen `.ris` dosyasına çift tıkladığınızda Zotero doğrudan **İçe Aktar** penceresini açar.

---

### 6. Dağınık Notlardan Paragraf Planı ve İlk Taslak Çıkarmak

*"Elimde notlar ve makaleler var ama nereden başlayıp nasıl sıraya koyacağımı bilmiyorum"* diyorsanız:
1. Ham notlarınızı **`notlarım`**, makalelerinizi **`kaynaklar`** klasörüne bırakın.
2. **Dosyalar** sekmesinde **"Notlarımdan paragraf planı"** kutusundan bölümü seçip (ör. *Giriş*, *Yöntem*, *Belgenin tamamı*) **`Plan çıkar`** düğmesine basın.
3. Kerem size iki şey hazırlar (hem not hem Word olarak):
   - **Sentez tablosu:** Hangi fikrinizi hangi kaynak destekliyor, hangisi çelişiyor?
   - **Paragraf planı:** 1. paragraf ne anlatacak, dayanağı ne, 2. paragrafa nasıl geçilecek, neresi eksik?
4. Bu plana bakarak kendi cümlelerinizle yazabileceğiniz gibi, isterseniz aynı kutudan planı seçip **`Metne dök`** düğmesine basabilirsiniz *(ya da sohbete `"planı metne dök"` yazabilirsiniz)*. Kerem **yalnızca o plandaki maddelere ve kaynaklara dayanarak** ilk taslak paragrafları yazar; dayanağı eksik olan yerlere **`[YAZAR: …]`** diye not bırakır. Sonucu Word olarak indirip kendi üslubunuzla düzenleyebilirsiniz.

---

### 7. Dil ve Üslup Denetimi (`Elif` — Türkçe ve İngilizce)

Metninizin okunabilirliğini ve akademik netliğini ölçmek için Elif'ten inceleme isteyebilirsiniz *(ör. "taslağımın dil ve üslup denetimini yap")*:
- **Otomatik sayım:** 25 kelimeyi aşan uzun cümleleri, ortalama cümle uzunluğunu, `-mektedir/-maktadır` yığılmasını, aynı kelimeyle başlayan ardışık cümleleri ve dolgu/klişe ifadeleri (hem Türkçe hem İngilizce akademik kalıplar) sayısal olarak ölçer.
- **50 puanlık değerlendirme:** Doğrudanlık, Ritim, Okura güven, Yazarın sesi ve Yoğunluk boyutlarını 1–10 arası puanlar *(35'in altı revizyon önerisi olarak işaretlenir)*.
- **Word uyumlu düzeltme tablosu:** Metni sizin yerinize yeniden yazmak yerine `| Yer | Alıntı | Sorun | Öneri yönü |` tablosu verir; böylece kendi akademik sesinizi koruyarak düzenleme yapabilirsiniz.

---

### 8. Ekibi Antigravity, Gemini CLI veya Claude Üzerinden Yönetmek

Kurulum ekranından **Google Antigravity**, **Gemini CLI** veya **Claude Desktop** bağladıysanız:

![Ana Beyin görev dağıtıyor](uygulama/gorseller/claude-ana-beyin.png)

1. Doğrudan o uygulamanın sohbetine isteğinizi yazın (ör. *"taslak/tezim.pdf dosyamı incele ve Word raporu hazırla"*).
2. İsteğinizin başına veya sonuna **`çalışma yap`** eklerseniz, Ana Beyin ekibi piksel ofiste canlı toplayarak görevleri dağıtır ve tüm süreci Tez Ofisi ekranında da görürsünüz.
3. Ana Beyin kendi kotanızı (EVREN tokenınızı) harcamadan belgeleri bölüm bölüm okuyup literatür tarayabilir ve `word/` klasörüne doğrudan `.docx` çıktısı üretebilir.

---

## Sık Sorulan Sorular

- **Birden fazla PDF veya büyük dosya yükledim, ekip hepsini okuyor mu?**  
  Evet; artık 3 PDF ya da kısa adım sınırı yoktur. Kerem (`deepseek-v4.1-flash`, ~1M token bağlam) çok sayıda PDF'i birebir tam metin okur; Bora (`glm-5.3`), Deniz (`qwen3-vl-30b`), Selin, Murat, Elif ve Can da gönderilen bütün aktif dosyaları eksiksiz görür.
- **Yanlış yüklediğim veya eskimiş dosyaları nasıl silerim?**  
  **Dosyalar** sekmesinde dosya satırının sağındaki **`Sil`** düğmesine, önizleme penceresindeki **`Sil`** düğmesine veya klasör başlığındaki **`Temizle`** düğmesine basabilirsiniz. Eski sürüm yedekleri birikirse üstteki **`Yedekleri sil`** çubuğundan kaldırabilirsiniz; ajanlar silinen ve yedek dosyaları asla okumaz.
- **Oluşturulan Word dosyalarını nerede bulurum?**  
  Sohbet yanıtının hemen altındaki **`📥 Word (.docx) indir`** düğmesine tıklayarak direkt indirebilirsiniz. Tüm Word dosyaları ayrıca **Dosyalar → Word çıktıları** (`calisma/word/`) klasöründe saklanır.
- **Taranmış PDF yükledim ama yazılar okunmadı, ne yapmalıyım?**  
  Dosyalar sekmesinde PDF'in üzerine tıklayın ve açılan pencerenin üstündeki **`Görsel YZ ile tara`** düğmesine basın *(veya listedeki `OCR / Tara` düğmesini kullanın)*.
- **Hasta verisi veya klinik dosya yüklerken neye dikkat etmeliyim?**  
  Tıp/cerrahi profili seçildiğinde kurulum ekranı da hatırlatır: klinik çalışma, olgu sunumu veya uzmanlık tezi yüklemeden önce hasta adı, T.C. kimlik/dosya/protokol numarası gibi kimlik bilgilerini mutlaka anonimleştirin (**KVKK / hasta mahremiyeti**).
- **Uygulama internete veya başkasına benim tezimi gönderir mi?**  
  API anahtarınız `config.json` dosyasında, bütün tez/not/Word dosyalarınız `calisma/` klasöründe yalnızca kendi bilgisayarınızda tutulur. Uygulama yalnızca EVREN, seçtiğiniz akademik tarama servisleri (`OpenAlex/Crossref/PubMed/arXiv`) ve bağladıysanız kendi Ana Beyin uygulamanızla iletişim kurar.
- **Zotero açıkken neden koleksiyonlarımı görmüyor (`403` uyarısı alıyorum)?**  
  Zotero 7'de **Düzenle → Ayarlar → Gelişmiş** altında *"Bu bilgisayardaki diğer uygulamaların Zotero ile iletişim kurmasına izin ver"* kutusunun işaretli olması gerekir. İşaretledikten sonra Tez Ofisi'nde **Yenile**'ye basmanız yeterlidir. Zotero 6 kullanıyorsanız gönderim doğrudan çalışır; içe aktarma için `.ris` / `.bib` yükleyebilirsiniz.
- **Yeni güncelleme çıkınca nasıl yüklenir?**  
  Uygulama açılırken GitHub'dan yeni sürümü kendiliğinden kontrol edip yükler; açıkken güncelleme gelirse üstte **`Güncellemeyi yükle`** düğmesi çıkar. Güncelleme sırasında ayarlarınız (`config.json`) ve çalışmalarınız (`calisma/`) asla silinmez.

---

## Klasör Yapısı (Merak Edenler İçin)

```text
Tez Ofisi.bat      ← Windows'ta kurar ve başlatır
README.md, LICENSE
uygulama/          ← Uygulamanın program dosyaları (güncellemeyle yenilenir)
config.json        ← Ayarlarınız ve API anahtarınız (sadece bilgisayarınızda)
calisma/           ← notlarım, kaynaklar, taslak, notlar ve word/ çıktıları
```

İleri düzey ayarlar için Kurulum ekranından **Ekip ve EVREN modelleri** değiştirilebilir; ayrıca `config.json` içinden `"otoKapanDakika"` (pencere kapalıyken kapanma süresi), `"ajanMaxAdim"`, `"mock": true` (anahtarsız deneme modu) veya `"port"` düzenlenebilir.

---

Lisans: [MIT](LICENSE) · Bu bağımsız bir projedir; EVREN, Anthropic veya Google'ın resmî bir ürünü değildir.
