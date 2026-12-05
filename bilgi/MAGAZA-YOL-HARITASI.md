# App Store + Google Play yol haritası

Kod buna göre kuruldu: arayüz `www/` klasöründe tek başına durur (Capacitor'ın beklediği yapı), oyun motoru tamamen tarayıcıda çalışır (`www/common.js`),
veri tek bir API adresinden gelir (`www/config.js`). Sümer ve Nutuk Salonu ile aynı yol; Bilgi Vitrini'nin ailedeki en güçlü mağaza adayı olmasının nedeni:
**insanların her gün geri döndüğü bir oyun döngüsü var** (günün sorusu, merdiven rekoru, kategori tacı, hızlı tur rekoru).

## 0. Mağazadan önce çözülmesi gereken 5 iş

1. **İsim ve görünüm bizim olmalı (en önemlisi).** "Kim Milyoner Olmak İster", "Trivia Crack", "Bilgi Yarışması X" gibi adlar, logolar, müzikler ve stüdyo tasarımları başkalarının tescilli markası ve telifidir.
   Uygulamanın adı, açıklaması, ekran görüntüleri ve anahtar kelimelerinde bu adları **kullanma**. Bizim kurgumuz zaten özgün: FM2010 menajer modu gelen kutusu, Baykuş Hoca,
   "Bilgi Merdiveni", kendi çark ve kart tasarımları. Apple'ın taklit uygulamalarla ilgili kuralları (4.1) ve Google'ın fikrî mülkiyet politikası bunu sıkı denetler.
2. **Soru doğruluğu.** Hedef kitle bilgili insanlar; tek yanlış cevap tek yıldızlı yorum demektir. `python3 araclar/tani.py` temiz çıkmalı, sorular bir kez de ikinci bir gözle okunmalı.
   Uygulamaya **"Bu soruda hata var" bildir düğmesi** eklemek (e-posta ya da form) hem kaliteyi hem güveni artırır.
3. **Soru sayısı.** Mağaza sürümü için 191 elle yazılmış soru + günlük üretilenler iyi bir başlangıç; ama her gün oynayan kullanıcı birkaç haftada tekrar görmeye başlar.
   Hedef: ilk sürümde **500+**, sonra her hafta yeni paket. Yeni soru yazarken kaynağını not et.
4. **Lisanslar ve atıf.** Open Trivia DB soruları **CC BY-SA 4.0**: atıf zorunlu ve türetilmiş içerik aynı lisansla paylaşılmalı; ücretli/kapalı bir sürümde kullanmak istemezsen `"ingilizce": false`.
   Vikipedi metinleri CC BY-SA (soru üzerinde kaynak satırı var), Wikidata CC0 (serbest). Elle yazılan sorular senin içeriğin.
5. **Para ödülü yok, puan sanal.** Uygulama içinde gerçek para ya da ödül verilecekse bu bir **çekiliş/yarışma** olur: Türkiye'de ve mağazalarda ayrı izin ve resmî kurallar gerekir. Şimdiki hâliyle (sanal puan) böyle bir yük yok; açıklamada da "puanlar sanaldır" yazıyor.

## 1. Sunucu: iki seçenek

- **A. Sunucusuz (önerilen ilk sürüm):** `data/sorular.json` ve `data/ekler.json`'ı `www/data/` içine kopyalayıp `common.js`'te `/api/corpus` yerine bu dosyaları okut.
  Oyun motoru zaten tarayıcıda çalıştığı için **uygulama tamamen çevrimdışı** oynanır: merdiven, çark, hızlı tur, kelime, sıralama, bayrak/başkent/plaka/element soruları.
  "Tarihte bugün" ve İngilizce tur bu sürümde olmaz ya da uygulama açılınca doğrudan Vikipedi'den çekilir.
- **B. Sunuculu:** `server.py`'yi Render, Railway, Fly.io ya da küçük bir VPS'e koy, sonra:
  ```js
  // www/config.js
  window.BILGI_API_BASE = 'https://bilgi-akisi.ornek.com';
  ```
  Bu yolla ileride **çevrim içi lig** (uygulama kullanıcıları ile YouTube izleyicileri aynı tabloda) kurulabilir. Bunun için hesap/takma ad ve kötüye kullanım önlemi gerekir.

## 2. Capacitor ile paketle (Mac + Xcode + Android Studio)

```sh
cd Bilgi
npm init -y
npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap init "Bilgi Vitrini" com.anduv.bilgiakisi --web-dir=www
npx cap add ios && npx cap add android
npx cap sync
npx cap open ios        # Xcode → Archive → App Store Connect
npx cap open android    # Android Studio → Build → Generate Signed Bundle (.aab)
```

İkon: `www/icon.svg`'yi 1024×1024 PNG'ye çevir (ör. `@capacitor/assets` ile tüm boyutlar tek komutla üretilir).

## 3. Apple'ın "sadece web sitesi" reddine (Kural 4.2) karşı yerel özellikler

- 🔔 **Günün sorusu bildirimi**: her sabah "❓ Bugünün sorusu: Ekvator hangi kıtadan geçmez?" (`@capacitor/local-notifications`, sunucusuz; mantık `gunlukSoru()` içinde hazır).
- 🔥 **Seri (streak)**: art arda kaç gün günün sorusunu cevapladın (`@capacitor/preferences`); en güçlü geri getirme aracı.
- 📳 **Titreşim ve ses**: doğru/yanlışta kısa titreşim (`@capacitor/haptics`), geri sayımda tik sesi.
- 🎙️ **Sesli sunucu**: radyo ve tiyatro sesinle "50.000 puan için sıradaki soru…" kayıtları; uygulamayı rakiplerinden ayıracak kart. Altyapı hazır: `www/ses/<soru-kimliği>.mp3`.
- 📤 **Paylaş**: "Bilgi Merdiveni'nde 10. basamağa çıktım, sen kaçıncı basamaktasın?" kartı (`@capacitor/share`).
- 🏆 **Game Center / Google Play Games** lider tabloları ve başarımlar (taçlar, 1.000.000 puan) ileride eklenebilir.
- 📱 **Ana ekran widget'ı**: günün sorusu.

## 4. Hesaplar ve mağaza sayfası

| | Apple | Google |
|---|---|---|
| Geliştirici hesabı | Apple Developer Program (yıllık ücretli) | Google Play Console (tek seferlik ücret) |
| Kategori | Oyunlar → Bilgi Yarışması (Trivia) · ikinci: Eğitim | Oyunlar → Bilgi Yarışması |
| Gerekenler | Gizlilik politikası adresi, ekran görüntüleri, yaş sınırı, veri toplama beyanı | Gizlilik politikası, veri güvenliği formu, 512 px ikon, öne çıkan görsel |
| Yaş | İçerik herkese uygun; reklam ya da sohbet eklenirse yaş derecelendirmesi değişebilir | aynı |

Güncel ücret ve kuralları başvuru anında developer.apple.com ve play.google.com/console'dan teyit et.

## Önerilen sıra

1. Yayını bir iki hafta çalıştır: hangi kategoriler, hangi ara ekranlar sohbeti hareketlendiriyor, hangi sorular "çok kolay/çok zor" yorumu alıyor? Soru bankasını buna göre büyüt.
2. `araclar/tani.py` temiz + ikinci göz okuması + soru sayısını 500'e çıkar.
3. Sunucusuz ilk sürüm → günün sorusu bildirimi + seri + titreşim → Capacitor paketi → TestFlight / dahili test → mağaza.
4. Fırsat, Borsa, Futbol, Sümer, Nutuk ve Bilgi Vitrini aynı iskelette. İleride tek uygulamada sekmeler ("Vitrin" ailesi) olarak da paketlenebilir; Bilgi Vitrini o pakette "oyun" ayağı olur.
