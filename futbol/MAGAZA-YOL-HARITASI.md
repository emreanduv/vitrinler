# App Store + Google Play — adım adım

Klasör: `/Users/karakalpakli/Documents/Codex/2026-10-03/Futbol`

## Hazır olanlar (kodda)

| | |
|---|---|
| Telefon arayüzü | `www/` — Maçlar, Puan (+ krallık), Haberler, Takımlarım, maç detayı (anlatım, ilk 11, istatistik), gol uyarısı |
| Capacitor kabuğu | `package.json`, `capacitor.config.json` (paket kimliği `com.anduv.futbolakisi`), `magaza/kur.sh` |
| İkon + açılış ekranı | `magaza/assets/` (1024 ikon, Android uyarlanır ikon, 2732 açılış) — kur.sh tüm boyutları üretir |
| Sunucu barındırma | `Dockerfile` (Railway / Render / Fly.io / VPS), `render.yaml`, `fly.toml`, sağlık adresi `/saglik`, gzip + 5 sn önbellek |
| Gizlilik + destek sayfası | `www/gizlilik.html` → sunucuda `https://ADRES/gizlilik.html` |
| Mağaza metinleri ve formlar | `magaza/MAGAZA-METINLERI.md` |
| Telefon uygulamasında | OBS "Yayın" sekmesi gizli, hata mesajları telefona göre, veri adresi `www/config.js` → `NATIVE_API` |

## Senin karar vermen / açman gerekenler

1. **Veri lisansı (en büyük risk).** Skorlar ESPN'in resmî olmayan servisinden geliyor. Yayın ve kişisel kullanım için sorun değil, ama mağazada dağıtılan bir üründe ESPN'in kullanım koşulları buna izin vermiyor. Apple inceleme sırasında "bu verileri kullanma hakkın var mı" (Kural 5.2.2) diye sorabilir. İki yol var:
   - **Güvenli yol:** Lisanslı bir sağlayıcıya geçmek (API-Football, Sportmonks, Sportradar, Broadage…). `server.py`'de değişen yer `fetch_board`, `refresh_table` ve `parse_event`; ekranlar aynı kalır. Türkiye Kupası, 1. Lig, BSL ve Filenin Sultanları da ancak bu yolla gelir.
   - **Hızlı yol:** Önce mevcut haliyle TestFlight'a ve Google'ın kapalı testine çıkmak (bunlar halka açık dağıtım değil). Lisansı mağazaya çıkmadan önce bağlamak.
2. **Geliştirici hesapları.**
   - Apple Developer Program: yıllık ücretli, kimlik doğrulaması birkaç gün sürebilir. Bireysel hesapta mağazada geliştirici adı olarak senin adın görünür.
   - Google Play Console: tek seferlik ücret. **13 Kasım 2023'ten sonra açılan kişisel hesaplarda**, üretime çıkmadan önce **en az 12 test kullanıcısı 14 gün boyunca kesintisiz** kapalı testte olmalı. Bu süreyi şimdiden başlatmak iyi olur.
3. **Sunucu.** Telefonlar veriyi senin Mac'inden alamaz, sunucu 7/24 açık bir yerde durmalı. Skor döngüsü sürekli çalıştığı için "uyuyan" ücretsiz planlar olmaz; aylık birkaç dolarlık sürekli açık bir plan gerekir.
4. **Destek e-postası.** `www/gizlilik.html` içindeki `destek@ornek.com` (3 yerde) yerine mağazada görünmesini istediğin adresi yaz.

## Adımlar

### 1) Sunucuyu internete koy (Railway örneği — en kısa yol)

1. railway.com → GitHub ile giriş → **New Project → Deploy from GitHub repo** (ya da `railway up` ile klasörden).
2. Railway `Dockerfile`'ı kendisi bulur. **Settings → Networking → Generate Domain** ile `https://futbol-akisi-xxxx.up.railway.app` gibi bir adres alırsın.
3. Kontrol: tarayıcıda `https://ADRES/saglik` → `{"ok": true, …}`, `https://ADRES/` → uygulama açılır.

Render ya da Fly.io kullanacaksan `render.yaml` / `fly.toml` hazır.

### 2) iOS + Android projelerini üret (Mac)

Gerekenler: Node.js 22+ (`brew install node`), **Xcode 26** (App Store'dan; Nisan 2026'dan beri Apple bunu şart koşuyor), Android Studio.

```sh
cd "/Users/karakalpakli/Documents/Codex/2026-10-03/Futbol" && chmod +x magaza/kur.sh && ./magaza/kur.sh https://SUNUCU-ADRESIN
```

Betik paketleri kurar, `ios/` ve `android/` klasörlerini oluşturur, ikonları üretir, web dosyalarını kopyalar ve veri adresini yazar. `www/` içinde bir şey değiştiğinde aynı komutu yeniden çalıştır.

Android projesi zaten **API 36**'yı hedefliyor (Google'ın 31 Ağustos 2026'dan beri istediği seviye).

### 3) iOS → TestFlight → App Store

```sh
cd "/Users/karakalpakli/Documents/Codex/2026-10-03/Futbol" && npx cap open ios
```
1. Xcode → sol üstte **App** → **Signing & Capabilities** → *Team*: geliştirici hesabın.
2. Önce simülatörde çalıştır (▶︎). Ekran görüntülerini burada çek (⌘S).
3. Hedef **Any iOS Device** → **Product › Archive** → **Distribute App › App Store Connect**.
4. appstoreconnect.apple.com → **Uygulamalar › +** → `magaza/MAGAZA-METINLERI.md`'deki değerleri gir.
5. Önce TestFlight'ta kendi telefonunda dene, sonra **İncelemeye Gönder**.

### 4) Android → kapalı test → Google Play

```sh
cd "/Users/karakalpakli/Documents/Codex/2026-10-03/Futbol" && npx cap open android
```
1. **Build › Generate Signed App Bundle or APK › Android App Bundle** → yeni anahtar deposu (keystore) oluştur.
   ⚠️ Keystore dosyasını ve şifresini kaybetme: güncelleme yüklemek için hep o anahtar gerekir (Play App Signing açık olsa da yükleme anahtarı lazım). Yedekle.
2. play.google.com/console → **Uygulama oluştur** → formları `MAGAZA-METINLERI.md`'ye göre doldur.
3. **Test › Kapalı test** → `.aab`'yi yükle → en az 12 test kullanıcısının Gmail adresini ekle → 14 gün bekle.
4. **Üretim erişimi için başvur** → onay gelince üretime çıkar.

### 5) Güncelleme çıkarmak

Sunucu tarafındaki değişiklikler (ligler, kaynaklar, skor mantığı) **mağazaya yeniden yüklemeden** herkese gider: sunucuyu güncellemek yeter.
Yalnız `www/` (ekran) değişirse: `./magaza/kur.sh` → sürüm numarasını artır (Xcode: *Version/Build*, Android: `android/app/build.gradle` → `versionCode`/`versionName`) → yeniden yükle.

## Sonraki sürüm için (Apple 4.2 "web sitesi gibi" reddine karşı da güçlü kartlar)

- 🔔 **Uygulama kapalıyken gol bildirimi** (Firebase Cloud Messaging + APNs anahtarı; sunucudaki gol algılama hazır). Şimdiki gol uyarısı yalnız uygulama açıkken çalışıyor.
- 📲 Kilit ekranında canlı skor (iOS Live Activity / Android canlı bildirim).
- 📱 Ana ekran widget'ı: takımının sıradaki maçı ve son skoru.
- Takımlarım'ı `@capacitor/preferences` ile kalıcı saklamak (iOS çok nadiren web depolamasını temizleyebilir).
