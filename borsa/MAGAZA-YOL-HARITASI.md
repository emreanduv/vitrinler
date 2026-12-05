# App Store + Google Play yol haritası (11.10.2026)

Hazır olanlar: Capacitor kabuğu (`package.json`, `capacitor.config.json`), tek komutla kurulum (`magaza/kur.sh`), ikon ve açılış ekranı (`magaza/assets/`),
gizlilik + yasal uyarı + destek sayfası (`www/gizlilik.html`), mağaza metinleri ve form cevapları (`magaza/MAGAZA-METINLERI.md`),
sunucuyu internete koymak için `Dockerfile`, `fly.toml`, `render.yaml` ve sağlık adresi `/saglik`.
Uygulama mağaza içinde açılınca "📺 Yayın" sekmesi gizlenir, bağlantı hatası mesajları telefona göre yazılır.

## 0. Mağazadan önce çözülmesi gereken 3 iş (en kritik)

1. **Lisanslı fiyat verisi.** Şu anki kaynak (Google Finance sayfaları + TCMB) yayın prototipi için yeterli, ticari uygulama için değil. Borsa İstanbul verisini dağıtma yetkisi olan bir veri sağlayıcıyla (ör. Matriks, Foreks, İdeal Veri ya da Borsa İstanbul'un veri yayın lisansı) gecikmeli veri anlaşması gerekir. `server.py`'deki `refresh_prices` tek noktadır; sağlayıcı değişince yalnız orası değişir.
2. **SPK çizgisi.** Uygulama kendi "al/sat" önerisi üretmez; üçüncü taraf içeriğini kaynağıyla gösterip bağlantı verir. "Yatırım tavsiyesi değildir" her ekranda ve gizlilik sayfasında var. Kendi tavsiyesini üretmek yatırım danışmanlığı yetkisi ister.
3. **İçerik izni.** Başlık + kısa özet + bağlantı genel uygulamadır; ticari üründe yayıncıların RSS kullanım koşullarına bakmak ve gerekirse izin almak gerekir.

## 1. Sunucuyu internete koy (telefon Python çalıştırmaz)

| Seçenek | Komut |
|---|---|
| Fly.io | `fly launch --copy-config --no-deploy` → `fly deploy` |
| Render | GitHub'a yükle → New → Blueprint → `render.yaml` (en az *starter*; ücretsiz plan uyur) |
| Railway / VPS | `Dockerfile` olduğu gibi çalışır; `PORT` ortam değişkenini kendisi verir |

Kontrol: `https://ADRES/saglik` → `{"ok": true, ...}`. Gizlilik sayfası: `https://ADRES/gizlilik.html` (destek e-postasını `destek@ornek.com` yerine kendi adresinle değiştir).

## 2. Paketle (Mac: Node 22+, Xcode 26, Android Studio)

```sh
./magaza/kur.sh https://ADRES      # config.js'e adresi yazar, paketleri kurar, ios/android projelerini ve ikonları üretir
npx cap open ios                   # Xcode → Team seç → Product › Archive → Distribute App
npx cap open android               # Build › Generate Signed App Bundle (.aab) → Play Console
```
Arayüzü değiştirdikten sonra yalnız: `npx cap sync`.

## 3. Apple'ın "sadece web sitesi" reddine (Kural 4.2) karşı sonraki yerel özellikler

- 🔔 Fiyat alarmı (bildirim) — `@capacitor/push-notifications`
- 📤 Hisse kartını görsel olarak paylaşma — `@capacitor/share`
- 📱 Ana ekran widget'ı: takip listesi

## 4. Hesaplar ve mağaza sayfası

| | Apple | Google |
|---|---|---|
| Geliştirici hesabı | Apple Developer Program (yıllık ücretli) | Google Play Console (tek seferlik ücret) |
| Kategori | Finans | Finans — **Finansal özellikler beyanı** formu zorunlu |
| Metinler | `magaza/MAGAZA-METINLERI.md` | aynı dosya |

Kişisel geliştirici hesabıyla açılan yeni Play hesaplarında yayından önce kapalı test (en az 12 test kullanıcısı, 14 gün) istenebilir. Güncel ücret ve kuralları başvuru anında developer.apple.com ve play.google.com/console'dan teyit et.

## Önerilen sıra

1. Yayını birkaç gün `./yayin-7-24.sh` ile çalıştır, kaynakları ve ekranı oturt.
2. Veri sağlayıcı ile görüş (fiyat + lisans) → `refresh_prices`'ı ona bağla.
3. Sunucuyu yayına al → `./magaza/kur.sh https://ADRES`.
4. TestFlight / dahili test → mağaza.
