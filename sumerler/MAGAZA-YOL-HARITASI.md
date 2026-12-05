# App Store + Google Play yol haritası

Kod buna göre kuruldu: arayüz `www/` klasöründe tek başına durur (Capacitor'ın beklediği yapı), veri tek bir API adresinden gelir (`www/config.js`).
Borsa ve Futbol Vitrini ile aynı yol. Sümer Vitrini'nin büyük avantajı şu: **içeriğin omurgası (37 tablet, tanrılar, kronoloji) uygulamanın kendi dosyalarında.** Lisanslı canlı veri gerekmez, uygulama internetsiz de çalışabilir.

## 0. Mağazadan önce çözülmesi gereken 3 iş

1. **Metin hakları.** Antik metinlerin kendisi kamu malıdır; **modern çeviriler değildir.**
   - `data/tabletler.json`'daki satırlar bu proje için yazılmış serbest Türkçe anlatımdır. Mağazada ürünün kendi içeriği olarak kalabilir.
   - ETCSL'den çekilen İngilizce alıntılar Oxford Üniversitesi'nin telifindedir. Ticari sürümde ya ETCSL ekibinden izin al, ya da alıntıyı kapatıp yalnız "Tam metin · ETCSL ↗" bağlantısını bırak.
     Bunun için `server.py`'de `etcsl_one` sonucunu `excerpt` olmadan döndürmek yeterli.
   - Daha uzun Türkçe metin istersen iki temiz yol var: 1929 öncesi yayımlanmış ve telifi düşmüş çeviriler (ör. L. W. King'in *Enuma Eliş*'i (1902), *Hammurabi Yasaları* (1910)) ya da bir Sümerolog ile anlaşıp kendi çevirini yaptırmak.
     İstanbul Arkeoloji Müzeleri ve Türk Tarih Kurumu çevresinde bu işi yapan uzmanlar var.
2. **İçerik doğruluğu.** Satırlar ve "Biliyor muydun?" notları genel kabul gören bilgilere göre yazıldı, ama mağaza öncesi bir uzmanın (Sümerolog / Asurolog) bir kez okuması değerli olur. Bu, mağaza açıklamasında da güven verir.
3. **Görseller.** Wikipedia görsellerinin çoğu CC lisanslıdır ve atıf ister. Uygulamada atıf satırı var. Ticari sürümde yalnız kamu malı (PD) görselleri seçmek ya da müzelerin açık erişim arşivlerini kullanmak daha temiz olur. British Museum, Met ve Penn Müzesi'nde bu tür arşivler var, kullanım koşullarını kontrol et.

## 1. Sunucu: iki seçenek

- **A. Sunucusuz (önerilen ilk sürüm):** `data/*.json` dosyalarını `www/` içine kopyalayıp `common.js`'te `/api/corpus` yerine bu dosyaları okut. Uygulama tamamen çevrimdışı çalışır.
  Wikipedia özetleri ve arkeoloji haberleri bu sürümde olmaz, ya da doğrudan uygulamadan çekilir.
- **B. Sunuculu:** `server.py`'yi Render, Railway, Fly.io ya da küçük bir VPS'e koy, sonra:
  ```js
  // www/config.js
  window.SUMER_API_BASE = 'https://sumer-akisi.ornek.com';
  ```

## 2. Capacitor ile paketle (Mac + Xcode + Android Studio)

```sh
cd Sumerler
npm init -y
npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap init "Sümer Vitrini" com.anduv.sumerakisi --web-dir=www
npx cap add ios && npx cap add android
npx cap sync
npx cap open ios        # Xcode → Archive → App Store Connect
npx cap open android    # Android Studio → Build → Generate Signed Bundle (.aab)
```

## 3. Apple'ın "sadece web sitesi" reddine (Kural 4.2) karşı yerel özellikler

- 🔔 **Günün tableti bildirimi**: her sabah "𒀭 Bugünün tableti: Gılgamış ve Huvava". `@capacitor/local-notifications` ile sunucusuz yapılabilir, mantık `SA.daily()` içinde hazır.
- 📱 **Ana ekran widget'ı**: günün tabletinden bir satır + çivi yazısı süsü.
- 🔊 **Sesli okuma**: radyo ve tiyatro sesinle satırların seslendirilmesi. Bu uygulamayı rakiplerinden ayıracak en güçlü kart olur, mağazada "premium" paket olarak da düşünülebilir.
- ⭐ Kaydettiklerim (var) + cihazda kalıcılık: `@capacitor/preferences`
- 📤 Paylaş: tablet kartını görsel olarak paylaşma (`@capacitor/share`). Instagram ve X için dikey kart, kitap kurtları ve mitoloji sayfaları için birebir.

## 4. Hesaplar ve mağaza sayfası

| | Apple | Google |
|---|---|---|
| Geliştirici hesabı | Apple Developer Program (yıllık ücretli) | Google Play Console (tek seferlik ücret) |
| Kategori | Eğitim (ikinci: Kitaplar) | Eğitim / Kitaplar ve Kaynaklar |
| Gerekenler | Gizlilik politikası adresi, ekran görüntüleri (6,7" ve 5,5"), yaş sınırı, veri toplama beyanı | Gizlilik politikası, veri güvenliği formu, 512 px ikon, öne çıkan görsel |

Güncel ücret ve kuralları başvuru anında developer.apple.com ve play.google.com/console'dan teyit et.

## Önerilen sıra

1. Yayını bir iki hafta çalıştır; izleyicinin hangi tabletlerde kaldığına, yorumlarda neyi sorduğuna bak. Yeni tabletleri `data/tabletler.json`'a ekle.
2. Metin hakları (ETCSL alıntısı açık mı, kapalı mı) + uzman okuması.
3. Sunucusuz ilk sürüm → günün tableti bildirimi → Capacitor paketi → TestFlight / dahili test → mağaza.
4. Fırsat, Borsa, Futbol ve Sümer Vitrini aynı iskelette. İleride tek uygulamada dört sekme ("Vitrin" ailesi) olarak da paketlenebilir.
