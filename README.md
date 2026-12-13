# 🏢 Tez Ofisi

**Lisansüstü tez yazarları için, EVREN yapay zekâ modelleriyle çalışan çok ajanlı araştırma ve geri bildirim ekibi.**
Ekibin ne yaptığını tarayıcıda, piksel-art bir ofiste canlı izlersiniz.

![Tez Ofisi çalışırken](docs/gorseller/ofis.gif)

> **Tez Ofisi tez yazmaz.** Tezi yazar kendisi yazar. Ekip kaynakları okur, özetler, yöntem seçenekleri sunar, taslağı jüri gözüyle eleştirir, uzun cümleleri ve anlatım bozukluklarını işaretler, APA tutarlılığını denetler ve yazara soru sorar. Kaynak uydurmaz; emin olmadığı künyeleri "doğrulanmalı" diye işaretler.

---

## Nasıl çalışır?

![Tez Ofisi nasıl çalışır](docs/gorseller/nasil-calisir.png)

| Ajan | Görevi |
|---|---|
| **Defne** · Koordinatör | Mesajınızı anlar, işi ekibe dağıtır, raporları toplayıp size döner |
| **Kerem** · Literatür | Kaynakları özetler; ortak bulguları, çelişkileri, boşlukları çıkarır |
| **Selin** · Yöntem | Desen, örneklem, veri toplama, geçerlik-güvenirlik seçenekleri sunar |
| **Murat** · Hakem | Taslağı jüri üyesi gözüyle eleştirir |
| **Elif** · Dil & Üslup | Uzun cümleleri, anlatım bozukluklarını, yazım hatalarını işaretler |
| **Can** · APA | Atıf–kaynakça tutarlılığını ve APA biçimini denetler |
| **Claude** · Ana beyin *(isteğe bağlı)* | Kendi Claude uygulamanızdan bağlanır, ekibi yönetir |

## Ekip çalışırken

Bir istek yazdığınızda Defne ekibi toplantı masasında toplar. Her ajanın üstünde o an ne yaptığı yazar, işini bitiren masasına dönüp notunu yazar.

![Ekip bir isteği işliyor](docs/gorseller/ekip-calisiyor.png)

## Claude ana beyin olarak

Claude masaüstü uygulaması bağlıysa, Claude'a yazdığınız istek panele düşer. Claude görevleri dağıtır, raporları değerlendirir ve sonucu panelde size yazar.

![Claude görev dağıtıyor](docs/gorseller/claude-ana-beyin.png)

## Dosyalar

Kaynaklarınızı ve taslaklarınızı sürükleyip bırakın (.docx, .txt, .md). Bir tezin tamamını **Analiz et** düğmesiyle bölüm bölüm inceletebilirsiniz. Ekibin notları `calisma/notlar/` klasörüne kaydedilir.

![Dosyalar sekmesi](docs/gorseller/dosyalar.png)

---

## Kurulum

**Gerekenler:** Windows (macOS/Linux için `baslat.sh`), [Node.js 18+](https://nodejs.org), bir [EVREN](https://evren.ssyz.org.tr) hesabı. Claude masaüstü uygulaması isteğe bağlıdır.

1. Bu depoyu **GitHub Desktop** ile klonlayın (*Code → Open with GitHub Desktop*). ZIP olarak indirirseniz de çalışır, ama otomatik güncelleme almaz.
2. Klasördeki **`Uygulamayi Kur (Windows).bat`** dosyasına çift tıklayın. Masaüstüne **Tez Ofisi** simgesi eklenir.
3. Tez Ofisi'ni açın. İlk açılışta kurulum ekranı gelir:

![Kurulum ekranı](docs/gorseller/kurulum.png)

- **EVREN API anahtarı (zorunlu):** evren.ssyz.org.tr → e-Devlet ile giriş → *LLM Çıkarımı* → *API Anahtarı Oluştur*. Anahtarı yapıştırıp **Kaydet ve test et**'e basın.
- **Claude bağlantısı (isteğe bağlı):** Claude masaüstü uygulamasında kendi hesabınızla giriş yapın, **Claude'a bağla**'ya basın, Claude'u yeniden başlatın.
- **Tezin alanı (isteğe bağlı):** ör. *sınıf öğretmenliği*. Ajanlar önerilerini bu alana göre verir.

Eksik bir ayar varsa sağ üstte kırmızı **⚠ Kurulum eksik** düğmesi görünür.

### Gizlilik

- Herkes **kendi** EVREN anahtarını ve **kendi** Claude hesabını kullanır.
- Anahtarınız yalnızca bilgisayarınızdaki `config.json` dosyasında, tezleriniz ve notlarınız `calisma/` klasöründe durur. İkisi de `.gitignore` içindedir; GitHub'a gönderilmez.

### Güncelleme

GitHub Desktop ile klonladıysanız yeni sürümler uygulama açılırken kendiliğinden iner. Uygulama açıkken yeni sürüm çıkarsa üstte **⬆ Güncelleme hazır** düğmesi görünür.

---

Ayrıntılı kullanım kılavuzu: **[BENIOKU.md](BENIOKU.md)**

Lisans: [MIT](LICENSE) · Bu bağımsız bir projedir; EVREN'in resmî bir ürünü değildir.
