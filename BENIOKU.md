# Tez Ofisi

EVREN modelleriyle çalışan, tez yazarıyla karşılıklı konuşan çok ajanlı bir araştırma ve geri bildirim ekibi. Ekibin çalışmasını tarayıcıda piksel-art bir ofiste izlersiniz.

Metni yazar kendisi yazar. Ekip kaynakları okur, özetler, yöntem önerir, taslakları hakem gözüyle inceler, dil ve APA hatalarını işaretler, soru sorar.

## Kurulum (her bilgisayarda bir kez)

Herkes **kendi** EVREN anahtarını ve **kendi** Claude hesabını kullanır. Anahtarlar yalnızca o bilgisayardaki `config.json` dosyasında saklanır; GitHub'a ya da başka birine gitmez.

1. Node.js LTS kurun: https://nodejs.org
2. `Uygulamayi Kur (Windows).bat` dosyasına çift tıklayın ve masaüstündeki **Tez Ofisi** simgesiyle açın.
3. İlk açılışta **Kurulum** ekranı gelir:
   - **EVREN API anahtarı (zorunlu):** evren.ssyz.org.tr adresine e-Devlet ile girin, LLM Çıkarımı sayfasında **API Anahtarı Oluştur** deyin, anahtarı yapıştırıp **Kaydet ve test et**'e basın. Anahtar çalışmazsa ekran nedenini söyler.
   - **Claude bağlantısı (isteğe bağlı):** Claude masaüstü uygulamasını kurup kendi hesabınızla giriş yapın, **Claude'a bağla**'ya basın, sonra Claude'u kapatıp yeniden açın. Ayrı bir Claude API anahtarı gerekmez.
   - **Tezin alanı (isteğe bağlı):** ör. *sınıf öğretmenliği*, *fen bilgisi eğitimi*. Ajanlar önerilerini bu alana göre verir; boş bırakılırsa genel lisansüstü tez desteği verilir.
4. Eksik bir şey olursa sağ üstte kırmızı **⚠ Kurulum eksik** düğmesi görünür. Kurulum ekranına her zaman **⚙ Kurulum** düğmesinden dönebilirsiniz.

## Çalıştırma

**Uygulama olarak (önerilen):**
1. `Uygulamayi Kur (Windows).bat` dosyasına bir kez çift tıklayın. Masaüstüne ve Başlat menüsüne **Tez Ofisi** simgesi eklenir.
2. Bundan sonra **Tez Ofisi** simgesine çift tıklamanız yeterli. Siyah komut penceresi çıkmaz; panel kendi penceresinde açılır (Edge ya da Chrome uygulama penceresi).
3. Kapatmak için paneldeki **⏻ Kapat** düğmesini kullanın. Pencereyi doğrudan kapatırsanız, ekip boştaysa Tez Ofisi 3 dakika sonra kendiliğinden kapanır. Süreyi `config.json` içindeki `"otoKapanDakika"` ile değiştirebilirsiniz; 0 yazarsanız hiç kapanmaz.

Sunucunun kayıtları `calisma/sunucu.log` dosyasına yazılır.

**Klasik yol:** `Baslat (Windows).bat` (komut penceresiyle) · macOS/Linux: `./baslat.sh` · Anahtarsız deneme: `Deneme modu (Windows).bat`

## Kullanım

1. **Dosyalar** sekmesine sürükleyin:
   - Okuduğunuz makaleler → **kaynaklar** (.txt, .md, .docx; PDF'leri önce .txt olarak kaydedin)
   - Kendi yazdığınız bölümler → **taslak** (.docx desteklenir)
2. **Sohbet** sekmesinde Defne'ye ne istediğinizi yazın. Örnekler:
   - "taslak/giris.docx dosyamı jüri gözüyle inceleyin"
   - "kaynaklardaki çalışmalardan bir literatür tablosu çıkarın"
   - "Araştırma sorum şu: … Hangi desen uygun olur?"
3. Ekibin hazırladığı ayrıntılı notlar `calisma/notlar/` klasörüne kaydedilir.

## Tezin tamamını analiz ettirme

Tezi **taslak** klasörüne yükleyin, Dosyalar sekmesinde dosyanın yanındaki **Analiz et** düğmesine basın. Ekip:

1. Tezi başlıklarına göre bölümlere ayırır (Word başlık stilleri ya da "BÖLÜM 1", "1.1.", "GİRİŞ", "YÖNTEM" gibi satırlar) ve her bölümü okuyup özetler → `notlar/<tez>-bolum-ozetleri.md`
2. Tezin haritasını çıkarır: problem, sorular, yöntem, bulgular, yapı → `notlar/<tez>-tez-haritasi.md`
3. Uzmanlar kendi alanlarından inceler: hakem, yöntem, literatür, dil, APA → `notlar/<tez>-gelistirme-<uzman>.md`
4. Defne öncelikli bir geliştirme planı hazırlar → `notlar/<tez>-gelistirme-plani.md`

Bundan sonra ekip bu tezi bağlam olarak kullanır. Sohbette "plandaki 2. maddeyi birlikte ele alalım" ya da "yöntem bölümünü düzelttim, tekrar bakar mısınız" diyebilirsiniz.

Tezin yeni sürümünü aynı adla yüklediğinizde eskisi `taslak/eski-surumler/` klasörüne tarihli olarak yedeklenir. Yeni sürümde tekrar Analiz et'e basarak güncel bir plan alabilirsiniz.

Maliyet: 100 sayfalık bir tezin analizi kabaca 300–600 bin token tutar, yani günlük 25M kotanın küçük bir kısmı. Hafta içi mesai saatleri dışında çalıştırmak krediyi yarıya indirir.

## Claude'u ana beyin yapma

Ofiste bir de **Claude** masası var. Claude masaüstü uygulamasındaki Claude ofise MCP ile bağlanır. Sohbet ettiğiniz Claude ekibe görev dağıtır, tezi bölüm bölüm okur, raporları değerlendirir, notları `notlar/` klasörüne yazar ve panele mesaj bırakır. Bütün bunları ofiste canlı izlersiniz. Claude EVREN kotanızı kullanmaz; ajanlar EVREN'de çalışır.

Kurulum, her bilgisayarda bir kez:
1. `Claude baglantisi (Windows).bat` dosyasına çift tıklayın. Claude uygulamasının ayar dosyasına `tez-ofisi` eklenir; eski ayar dosyası yedeklenir.
2. Claude uygulamasını tamamen kapatıp (sistem tepsisinden de çıkın) yeniden açın.
3. Claude'a "Tez ofisine bağlan, aktif tezin durumu ne?" gibi bir şey yazın. Tez Ofisi kapalıysa Claude onu kendisi başlatır.

Claude'un araçları: ofis_durumu, dosya_oku, bolum_listesi, bolum_oku, gorev_ver, gorev_bekle, tez_analizi_baslat, not_yaz, panele_yaz.

## Başka bilgisayara taşıma

1. Bu bilgisayarda Tez Ofisi penceresini kapatın. Sonra `tez-ofisi` klasörünün tamamını kopyalayın (USB, Drive ya da zip). `calisma/` klasörü sohbet geçmişini, notları ve kaynakları taşır, onu da dahil edin.
2. Yeni bilgisayara Node.js LTS kurun: https://nodejs.org
3. Klasörü istediğiniz yere koyun, örneğin Masaüstüne.
4. `Uygulamayi Kur (Windows).bat` dosyasına çift tıklayın, sonra masaüstündeki **Tez Ofisi** simgesiyle açın. Panelde "EVREN bağlı" yazmalı.
5. Yeni bilgisayarda Claude masaüstü uygulaması kuruluysa `Claude baglantisi (Windows).bat` dosyasına çift tıklayın. Bu dosya klasörün yeni yerini kendisi bulur. Claude'a hem `tez-ofisi` hem `evren` bağlantısını ekler; EVREN anahtarını `config.json` dosyasından alır. Ardından Claude uygulamasını tamamen kapatıp yeniden açın.

`config.json` dosyasındaki EVREN API anahtarı klasörle birlikte taşınır. İki bilgisayar aynı anahtarı kullanırsa günlük 25M token kotası ve "her modelde aynı anda 2 istek" sınırı ortak olur.

## GitHub ve otomatik güncelleme

GitHub'a yalnızca uygulamanın kodu yüklenir. `.gitignore` şunları dışarıda tutar:
- `config.json`: EVREN API anahtarı
- `calisma/`: sohbet, notlar, kaynaklar ve taslaklar

Depoyu mutlaka **Private** (gizli) olarak oluşturun.

**Geliştirdiğiniz bilgisayarda:** Değişiklik yapın, GitHub Desktop'ta **Commit**, sonra **Push** deyin.

**Uygulamanın kullanıldığı bilgisayarda, bir kez:**
1. Git for Windows (https://git-scm.com) ya da GitHub Desktop kurun ve GitHub hesabınızla giriş yapın.
2. Depoyu klonlayın (GitHub Desktop: **File > Clone repository**), örneğin Masaüstüne.
3. `config.ornek.json` dosyasını `config.json` adıyla kopyalayıp EVREN anahtarını yazın.
4. Tez çalışmasını taşıyacaksanız eski bilgisayardaki `calisma` klasörünü buraya kopyalayın.
5. `Uygulamayi Kur (Windows).bat` ve `Claude baglantisi (Windows).bat` dosyalarını çalıştırın.

**Bundan sonra güncelleme kendiliğinden olur:**
- Tez Ofisi her açılışta GitHub'daki yeni sürümü sessizce çeker.
- Açıkken 30 dakikada bir kontrol eder. Yeni sürüm varsa panelde **⬆ Güncelleme hazır** düğmesi çıkar; tıklayınca yükler ve yeniden başlar. Ekip çalışırken güncelleme yapılmaz.
- Panel başlığındaki simgenin üzerine gelince çalışan sürüm görünür.
- Uygulama bilgisayarında kod dosyaları elle değiştirildiyse güncelleme o değişiklikleri ezmez, durur. Kayıt: `calisma/guncelleme.log` ve `calisma/sunucu.log`.
- Claude bağlantı dosyası (`tez-ofisi-mcp.js`) değiştiyse, değişikliğin geçerli olması için Claude uygulamasını yeniden açın.

## Ekibi özelleştirme

`agents.js` dosyasında her ajanın adı, rolü, talimatı ve kullandığı EVREN modeli yazılıdır. Değişiklikten sonra programı yeniden başlatın.

| Ajan | Rol | Model |
|---|---|---|
| Defne | Koordinatör, yazarla konuşur | deepseek-v4.1-flash |
| Kerem | Literatür | deepseek-v4.1-flash |
| Selin | Yöntem | deepseek-v4.1-flash |
| Murat | Hakem / jüri | deepseek-v4.1-flash |
| Elif | Dil ve üslup | qwen3.8-flash-next |
| Can | APA 7 denetçi | qwen3.8-flash-next |

Not: EVREN'de hafta içi 09:00–18:00 arasında kredi fiyatı iki katıdır. Günlük 25M token kotası her gece 03:00'te yenilenir.
