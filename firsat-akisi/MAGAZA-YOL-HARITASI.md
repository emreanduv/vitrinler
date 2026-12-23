# App Store + Google Play yol haritası (11.10.2026 · Borsa/Futbol Akışı ile aynı yol)

Hazır olanlar: Capacitor kabuğu (`package.json`, `capacitor.config.json`), tek komutla kurulum (`magaza/kur.sh`), Fıstık ikonu ve açılış ekranı (`magaza/assets/`, `icon.svg`, `icon-180.png`, `icon-512.png`),
gizlilik + yasal uyarı + destek sayfası (`gizlilik.html`), mağaza metinleri ve form cevapları (`magaza/MAGAZA-METINLERI.md`),
sunucuyu internete koymak için `Dockerfile`, `fly.toml`, `render.yaml` ve sağlık adresi `/saglik`.
Uygulama mağaza içinde açılınca tam ekran yayın, YouTube açıklaması ve yorum düğmeleri gizlenir; bağlantı hatası mesajları telefona göre yazılır.
Sunucu internete açılınca yalnız web dosyalarını sunar: `server.py`, `README.md`, `first_seen.json`, kayıtlar dışarıdan açılmaz.

## 0. Mağazadan önce çözülmesi gereken 3 iş (en kritik)

1. **Marka ve içerik kullanımı.** Uygulama marka logosu kullanmıyor; mağaza adları bilgi amaçlı geçiyor, başlık + kısa açıklama + kaynak bağlantısı gösteriliyor. Ticari üründe kampanya sayfalarının kullanım koşullarına bakmak, gerekirse izin almak gerekir. Apple 4.1 / 5.2 ve Google "Taklit" kuralı: ikon, ad ve ekran görüntülerinde hiçbir mağazanın logosu ya da "resmî" ifadesi olmamalı.
   **Mağaza görselleri (Emre onayı, 23 Aralık 2026):** ekran görüntülerinde gerçek market, mağaza ve banka adları bulanıklaştırılır (kartın düzeni, indirim oranı ve tarih okunur kalır). Açıklamalı set (P19) `ortak/magaza-cerceve.py` ile, TR + EN; ham kareler çekilirken adlar kırpılmaz, üstüne bulanık bant konur.
2. **Doğruluk.** Kampanyalar tarih ve koşuluyla, kaynağından gösteriliyor; bitenler düşüyor, "%100 indirim" gibi saçma iddialar eleniyor. Bu çizgi korunmalı — yanlış kampanya, mağaza yorumlarında en hızlı 1 yıldız sebebi.
3. **Satış ortaklığı (affiliate) kararı.** Şu an bağlantılardan komisyon alınmıyor; gizlilik sayfası da bunu söylüyor. İleride satış ortaklığı bağlantısı eklenirse gizlilik sayfası, App Privacy formu ve açıklama güncellenmeli.

## 1. Sunucuyu internete koy (telefon Python çalıştırmaz)

| Seçenek | Komut |
|---|---|
| Fly.io | `fly launch --copy-config --no-deploy` → `fly deploy` |
| Render | GitHub'a yükle → New → Blueprint → `render.yaml` (en az *starter*; ücretsiz plan uyur, tarama durur) |
| Railway / VPS | `Dockerfile` olduğu gibi çalışır; `PORT` ortam değişkenini kendisi verir |

Kontrol: `https://ADRES/saglik` → `{"ok": true, ...}`. Gizlilik sayfası: `https://ADRES/gizlilik.html` (destek e-postasını `destek@ornek.com` yerine kendi adresinle değiştir).

## 2. Paketle (Mac: Node 22+, Xcode 26, Android Studio)

```sh
./magaza/kur.sh https://ADRES      # config.js'e adresi yazar, web/ klasörünü toplar, paketleri kurar, ios/android projelerini ve ikonları üretir
npx cap open ios                   # Xcode → Team seç → Product › Archive → Distribute App
npx cap open android               # Build › Generate Signed App Bundle (.aab) → Play Console
```
Arayüzü ya da kampanya dosyalarını değiştirdikten sonra yalnız: `./magaza/kur.sh` (web/ yeniden toplanır, projelere kopyalanır).
Not: telefon uygulamasındaki seçilmiş kampanyalar (deals*.js) paketle birlikte gider; yenileri için uygulama güncellemesi gerekir. Canlı tarama sunucudan anında gelir.

## 3. Apple'ın "sadece web sitesi" reddine (Kural 4.2) karşı sonraki yerel özellikler

- 🔔 Son gün hatırlatması (yerel bildirim) — `@capacitor/local-notifications`: takip edilen kampanya bitmeden 1 gün önce
- 📤 Kampanya kartını görsel olarak paylaşma — `@capacitor/share`
- 📅 Takvime ekle: şu an .ics dosyası; yerelde `@capacitor/calendar` benzeri eklentiyle doğrudan takvime
- 📱 Ana ekran widget'ı: bugün biten kampanyalar

## 4. Hesaplar ve mağaza sayfası

| | Apple | Google |
|---|---|---|
| Geliştirici hesabı | Apple Developer Program (yıllık ücretli) | Google Play Console (tek seferlik ücret) |
| Kategori | Alışveriş | Alışveriş |
| Metinler | `magaza/MAGAZA-METINLERI.md` | aynı dosya |

Kişisel geliştirici hesabıyla açılan yeni Play hesaplarında yayından önce kapalı test (en az 12 test kullanıcısı, 14 gün) istenebilir. Güncel ücret ve kuralları başvuru anında developer.apple.com ve play.google.com/console'dan teyit et.

## Önerilen sıra

1. Yayını birkaç gün `./yayin-7-24.sh` ile çalıştır, kaynakları ve ekranı oturt.
2. Sunucuyu yayına al (`fly deploy` ya da Render) → `https://ADRES/saglik` açılıyor mu bak.
3. `./magaza/kur.sh https://ADRES` → simülatörde dene.
4. Son gün hatırlatması (yerel bildirim) ekle → TestFlight / dahili test → mağaza.
