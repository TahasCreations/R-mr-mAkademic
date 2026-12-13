# 🏢 Tez Ofisi

**Lisansüstü tez yazarları için, EVREN yapay zekâ modelleriyle çalışan çok ajanlı araştırma ve geri bildirim ekibi.**
Ekibin ne yaptığını piksel-art bir ofiste canlı izlersiniz.

![Tez Ofisi çalışırken](uygulama/gorseller/ofis.gif)

> **Tez Ofisi tez yazmaz.** Tezi yazar kendisi yazar. Ekip kaynakları okur, özetler, yöntem seçenekleri sunar, taslağı jüri gözüyle eleştirir, uzun cümleleri ve anlatım bozukluklarını işaretler, APA tutarlılığını denetler ve yazara soru sorar. Kaynak uydurmaz; emin olmadığı künyeleri "doğrulanmalı" diye işaretler.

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
| **2. Claude bağlantısı** (isteğe bağlı) | Claude masaüstü uygulamasında kendi hesabınızla giriş yapın, **Claude'a bağla**'ya basın, Claude'u tamamen kapatıp açın. Claude gerçekten bağlandığında ekranda **✓ Bağlandı** yazar. |
| **3. Tezin alanı** (isteğe bağlı) | Ör. *fen bilgisi eğitimi*. Ajanlar önerilerini bu alana göre verir. |
| **5. Sürüm ve güncelleme** | Yüklü sürümü ve güncel olup olmadığını gösterir. |

Ekrandaki her durum gerçekten denetlenmiştir: anahtar ancak EVREN kabul ederse "Kayıtlı", Claude ancak bağlantıyı gerçekten açtığında "Bağlandı" görünür. Eksik bir zorunlu ayar varsa sağ üstte kırmızı **⚠ Kurulum eksik** düğmesi çıkar.

**macOS / Linux:** Node.js 18+ kurun, klasörde `sh uygulama/baslat.sh` çalıştırın ve tarayıcıda `http://localhost:3737` adresini açın.

---

## Ekip

![Tez Ofisi nasıl çalışır](uygulama/gorseller/nasil-calisir.png)

| Ajan | Görevi |
|---|---|
| **Defne** · Koordinatör | Mesajınızı anlar, işi ekibe dağıtır, raporları toplayıp size soru ve sonraki adım önerisiyle döner |
| **Kerem** · Literatür | Kaynakları özetler; ortak bulguları, çelişkileri, boşlukları çıkarır |
| **Selin** · Yöntem | Desen, örneklem, veri toplama, geçerlik-güvenirlik seçenekleri sunar; kararı size bırakır |
| **Murat** · Hakem | Taslağı jüri üyesi gözüyle eleştirir |
| **Elif** · Dil & Üslup | Uzun cümleleri, anlatım bozukluklarını, yazım hatalarını işaretler |
| **Can** · APA | Atıf–kaynakça tutarlılığını ve APA biçimini denetler |
| **Claude** · Ana beyin *(isteğe bağlı)* | Kendi Claude uygulamanızdan bağlanır, ekibi yönetir |

## Kullanım

**Dosyalar** sekmesine kaynaklarınızı (makaleler) ve taslaklarınızı sürükleyin (.docx, .txt, .md; PDF'leri önce .txt olarak kaydedin). Sonra **Sohbet** sekmesinde Defne'ye ne istediğinizi yazın, örneğin:

- "taslak/giris.docx dosyamı jüri gözüyle inceleyin"
- "kaynaklardaki çalışmalardan bir literatür tablosu çıkarın"
- "Araştırma sorum şu: … Hangi desen uygun olur?"

Bir istek yazdığınızda Defne ekibi toplantı masasında toplar. Her ajanın üstünde o an ne yaptığı yazar.

![Ekip bir isteği işliyor](uygulama/gorseller/ekip-calisiyor.png)

Ekibin ayrıntılı notları `calisma/notlar/` klasörüne kaydedilir.

![Dosyalar sekmesi](uygulama/gorseller/dosyalar.png)

### Tezin tamamını analiz ettirme

Tezi **taslak** olarak yükleyip Dosyalar sekmesinde **Analiz et**'e basın. Ekip tezi başlıklarına göre bölümlere ayırır, her bölümü özetler, tezin haritasını çıkarır, her uzman kendi alanından inceler ve Defne öncelikli bir geliştirme planı hazırlar. Sonuçlar `calisma/notlar/` altına yazılır. Tezin yeni sürümünü aynı adla yüklediğinizde eskisi `taslak/eski-surumler/` klasörüne yedeklenir.

100 sayfalık bir tezin analizi kabaca 300–600 bin token tutar.

### Claude ana beyin olarak

Claude masaüstü uygulaması bağlıysa Claude'a yazdığınız istek panele düşer. Claude görevleri dağıtır, tezi bölüm bölüm okur, raporları değerlendirir ve sonucu panelde size yazar. Claude'a **"çalışma yap"** derseniz bütün konuşma panel sohbetinde de görünür. Claude EVREN kotanızı kullanmaz.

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
calisma/           ← kaynaklarınız, taslaklarınız, ekibin notları (yerel)
```

Ayarlar `config.json` içinden de değiştirilebilir: `"otoKapanDakika"` (pencere kapalıyken kaç dakika sonra kapanacağı; 0 = hiç), `"mock": true` (anahtarsız deneme modu), `"port"`.

---

Lisans: [MIT](LICENSE) · Bu bağımsız bir projedir; EVREN'in resmî bir ürünü değildir.
