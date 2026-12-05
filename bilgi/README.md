# Bilgi Vitrini ❓

Fırsat, Borsa, Futbol, Sümer ve Nutuk Salonu'nun kardeşi: **bilgi yarışması** için **FM2010 menajer modu** yayın ekranı ve telefonda oynanabilir uygulama.
Sorular "gelen kutusuna" mesaj olarak düşer. Her soru açılırken **"7. SORU · 50.000 PUAN"** alarmı çıkar, soru ve **A / B / C / D** şıkları teker teker iner,
Soru Kartı'ndaki halka geri sayar. İzleyiciler YouTube sohbetine **A, B, C ya da D** yazar; sürenin yarısında **seyirci dağılımı** açılır,
zor sorularda **%50 jokeri** iki yanlışı siler. Süre dolunca seyircinin çoğunluğu turuncu "kilitli" şık olur, ardından **doğru şık yeşil yanar**,
**Baykuş Hoca** bilgi notunu okur, alt satırda sohbetten kimin bildiği ve **ilk doğru** yazar. Altta **bilgi kronolojisi** (Göbeklitepe'den James Webb'e) kayar;
sorunun yılına en yakın olay **altınla** yanar, araya "Biliyor muydun?" notları serpiştirilir.

## Başlatma

```sh
cd Bilgi
python3 server.py          # canlı kaynaklar → http://127.0.0.1:8770
python3 server.py --demo   # internetsiz önizleme: ekranda "DEMO" yazar, sahte yarışmacılar cevap verir
```

Mac'te `start.command` dosyasına çift tıklamak da olur (sunucuyu açar, yayını tarayıcıda başlatır).
VS Code'da: `Bilgi` klasörünü aç → **Terminal → Run Task…** → "❓ Bilgi Vitrini: başlat".
Port doluysa: `kill $(lsof -t -i:8770)`. Fırsat (8765), Borsa (8766), Futbol (8767), Sümer (8768) ve Nutuk Salonu (8769) aynı anda çalışabilir, çakışmaz.

İlk çalıştırmada `python3 araclar/tani.py` ile soru bankasını denetle ve canlı kaynakları test et.

## Canlı yayın (YouTube / OBS)

1. `python3 server.py`
2. OBS → Kaynak ekle → Tarayıcı → `http://127.0.0.1:8770/?yayin=1` · **1920 × 1080**
3. Müzik ayrı ses kaynağı; Mac uyumasın diye ayrı terminalde `caffeinate -dimsu`.

| Adres | Ne yapar |
|---|---|
| `?yayin=1` | Menajer modu yayını |
| `?yayin=1&sure=25` | Düşünme süresi (8–60 sn, varsayılan 20). Zor sorulara +5, İngilizce ve "Tarihte bugün" sorularına +5 sn eklenir |
| `?yayin=1&soru=tr01` | Yayını o soruyla başlat (kimlikler `data/sorular.json`'da) |
| `?yayin=1&sahne=cark` | Ara ekranı hemen göster: `lig`, `cark`, `hizli`, `kelime`, `siralama`, `bugun`, `oylama`, `biliyor`, `kronoloji`, `gundem`, `abone` |
| `→` tuşu | Sonraki mesaja geç |
| `v` tuşu | Soru alarmını dene · `i` "yeni yarışmacı" bildirimini dene |

**Yarışma akışı:** Sorular 15 basamaklı **Bilgi Merdiveni** turlarına dizilir: 1–5 kolay, 6–10 orta, 11–15 zor; 5. ve 10. sorular **baraj**.
Aynı kategori art arda gelmez, sıra her gün değişir, şıkların yeri de her gün karışır (doğru cevap hep "A" olmaz). Tur bitince **Lig Tablosu** gelir.
Her soru ~40 saniye sürer (alarm → soru → şıklar → 20 sn düşünme → süre doldu → cevap + bilgi notu). Her 4 sorudan sonra bir ara ekran:

| Ara ekran | İçerik |
|---|---|
| 🏆 **Lig Tablosu** | FM puan tablosu: sıra, yarışmacı, oynanan, doğru, %, seri 🔥, son 5 form (D/Y), puan. Günün lideri tacı. Her gece sıfırlanır |
| 🎡 **Kategori Çarkı** | 9 dilimli çark döner, durduğu kategoriden **sıradaki soru gelir** ("ÇARK SEÇTİ") |
| ⚡ **Hızlı Tur** | 5 ifade, her birine 5 saniye: **doğru mu, yanlış mı?** Damga + kısa açıklama |
| 🔤 **Kelime Tahmini** | Tanım + kutular; harfler tek tek açılır, son harflerden önce cevap gelir |
| ⏳ **Kronolojik Sıralama** | 4 olay karışık gelir (A–D), 14 saniye sonra en eskiden en yeniye kayarak dizilir, yıllar açılır |
| 📌 **Tarihte Bugün** | Türkçe Vikipedi'nin günün sayfasından olaylar (bunlar gün içinde "Hangi yılda?" sorusu olarak da gelir) |
| 🗳️ **Oylama** | "Sıradaki kategoriyi siz seçin: !1 / !2 / !3" · kazanan kategoriden soru hemen gelir ("İZLEYİCİLER SEÇTİ") |
| 💡 **Biliyor muydun?** · ⏳ **Kronoloji** · 📰 **Gündem** · 👍 **Abone ol** | Baykuş Hoca'nın notları · çağlara göre esnetilmiş zaman ekseni · bilim, keşif, kültür haberleri · kapanış |

Ekrandaki parçalar: FM takvimi (bugün sorulan, son sorunun isabeti, günün lideri, tarihte bugün ya da **sıradaki 4 sorunun kategorisi**) · Devam düğmesi · Mr. Anduv! rozeti ·
gelen kutusu (gelecek sorular 🔒 kilitli görünür) · Soru Kartı (geri sayım halkası, seyirci grafiği, 50:50 ve 📊 jokerleri, 15 basamak, garanti puan, dönem, sohbet katılımı, kaynak) · kronoloji alt yazısı.

**Puanlama (sohbet):** kolay 10 · orta 20 · zor 30 puan; ilk doğru cevaba +5, art arda doğrulara +2'şer seri bonusu (en fazla +10). İlk yazılan cevap geçerlidir.
YouTube yayını izleyiciye birkaç saniye geç ulaştığı için süre bittikten sonra `yayinGecikmesi` (varsayılan 8 sn) kadar daha cevap kabul edilir. Ayarlar `data/ayarlar.json`'da.

**Kontrol paneli:** `http://127.0.0.1:8770/panel.html` (telefondan da açılır: `http://<Mac'in IP'si>:8770/panel.html`). Yayındaki soru ve **doğru cevabı** (yalnız sende görünür),
elle cevap girme (stüdyo yarışmacısı), lig tablosu (✕ ile uygunsuz adı kaldır, sıfırla), oylama, herhangi bir ara ekranı hemen gösterme, "Sonraki mesaj".

**YouTube sohbeti (isteğe bağlı):** Google Cloud Console → "YouTube Data API v3" → API anahtarı; `data/ayarlar.json`'da `apiKey` ve `videoId` alanlarını doldur, sunucuyu yeniden başlat.
API'nin günlük kotası sınırlıdır; her sohbet okuması kotadan düşer. `yoklamaSaniye` 10 iken uzun yayınlarda kota yetmeyebilir: yayın saatine göre artır ya da Google'dan kota artışı iste (güncel kota kurallarını Google'ın sayfasından kontrol et).
Bağlantıyı buradan canlı deneyemedim; bağlanmazsa panelde "hata" görünür, cevapları ve oyları panelden girersin. API anahtarını kimseyle paylaşma.

## Uygulama görünümü (telefon)

`http://127.0.0.1:8770` → sekmeler:
- **🎮 Oyna:** 15 soruluk Bilgi Merdiveni; **50:50**, **📊 Seyirci** (kolay soruda seyirci çoğunlukla bilir, zorda kararsızdır), **⏭️ Pas** jokerleri, 🏳️ Çekil; 5. ve 10. soruda baraj. Altta **Günün sorusu** (günde bir).
- **🎡 Çark:** çevir, kategoriden bir soru gelir; her kategoride 5 doğruyla **👑 taç** (9 taç = Bilgi Ustası).
- **⚡ Hızlı Tur:** 10 ifade × 6 saniye, doğru mu yanlış mı.
- **✨ Keşfet:** kelime tahmini (harf aç / pes et), kronolojik sıralama (dokunarak sırala), tarihte bugün, Biliyor muydun?, gündem, kaynak durumu.
- **🏅 Skorlarım:** en iyi merdiven, isabet, rozetler, son oyunlar (yalnız o cihazda).

## Veri

| Ne | Nereden | Sıklık |
|---|---|---|
| Soru bankası: 191 soru, 9 kategori (Tarih, Türkiye, Coğrafya, Bilim, Edebiyat, Sanat, Spor, Dil, Genel Kültür) | `data/sorular.json` | Kaydettiğin an |
| Her gün üretilen sorular: 🏳️ bayrak, 🏛️ başkent, 🚗 plaka, ⚗️ element | `data/ekler.json` listeleri + **Wikidata** (CC0) | Günde 1 |
| 📌 "Bu olay hangi yılda?" soruları (yanlış şıklar aynı günün diğer olaylarının yılları) | **Türkçe Vikipedi** günün sayfası | Günde 1 |
| 🌐 İngilizce "World Quiz" turu | **Open Trivia DB** (CC BY-SA 4.0) · istemezsen `kaynaklar.json` → `"ingilizce": false` | 2 saatte 1 |
| Kronoloji (50 olay), Biliyor muydun? (18), kelimeler (30), doğru/yanlış (26), merdiven, Baykuş Hoca'nın cümleleri | `data/ekler.json` | Kaydettiğin an |
| Gündem: bilim, keşif, kültür haberleri | `data/kaynaklar.json`: AA, TRT Haber, Habertürk, CNN Türk, NTV | 30 dk |

- **Yeni soru eklemek:** `data/sorular.json`'da bir satırı kopyala; `cevap` doğru şık, `yanlis` üç yanlış şık (yerleri her gün karışır), `zorluk` 1/2/3, `yil` (MÖ için eksi), `bilgi` cevaptan sonra okunacak not. Kaydet, yeniden başlatmaya gerek yok. Sonra `python3 araclar/tani.py` ile denetle.
- **Zor soru ihtiyacı:** Merdivenin 11–15. basamakları zor soru ister. Şu an 31 zor soru var; Genel Kültür'de az. Tanılama aracı hangi kategoride zor soru eksik olduğunu yazar.
- **Tarafsızlık:** Gündem ve "Tarihte bugün" sorularında ölüm, şiddet, kaza, afet ve günlük siyaset geçen satırlar asla kullanılmaz (`kaynaklar.json` → `hassas`).
- Son başarılı canlı veriler `data/cache.json`'a, günün lig tablosu `data/lig.json`'a yazılır; sunucu yeniden başlarsa kaybolmaz.

API: `/api/corpus` · `/api/news` · `/api/canli` · `/api/refresh` · POST `/api/aktif` · `/api/kapat` · `/api/cevap` · `/api/oyuncu/sil` · `/api/lig/sifirla` · `/api/oylama` · `/api/oy` · `/api/komut`

## Doğruluk (dürüst not)

- Soru bankasındaki sorular genel kabul gören bilgilere göre yazıldı ve tartışmalı olanlarda bilgi notu durumu açıkça söylüyor (ör. Nil–Amazon uzunluk tartışması). Yine de **yayından önce bir kez göz gezdir**: yanlış bir cevap yorumlarda hemen yakalanır. Bir hata görürsen satırı düzelt, kaydet.
- **Canlı kaynakları bu ortamdan deneyemedim** (Vikipedi, Wikidata, Open Trivia DB ve RSS'lere erişim kapalıydı). Ayrıştırıcıları örnek verilerle test ettim; ilk çalıştırmada `python3 araclar/tani.py` çıktısına bak.
  Sorun çıkarsa `server.py` içindeki `parse_bugun`, `refresh_wikidata`, `refresh_ingilizce` tek düzeltme noktaları.
- Otomatik sorular (bayrak, başkent, plaka, element) yerel listelerden ve Wikidata'dan üretilir; Wikidata'dan gelen ülke adları bazen resmî uzun adlarla (ör. "Amerika Birleşik Devletleri") gelebilir.
- "Tarihte bugün" sorularının metni Vikipedi'den gelir (CC BY-SA); soruda kaynak satırı görünür.

## Dosyalar

```
server.py              veri servisi + sohbet cevapları + lig tablosu (yalnız Python 3, ek kurulum yok)
data/sorular.json      soru bankası (191) + 9 kategori (renk, simge)
data/ekler.json        merdiven, kronoloji, Biliyor muydun?, doğru/yanlış, kelimeler, plaka, element, ülke listeleri, Baykuş Hoca'nın cümleleri
data/kaynaklar.json    canlı kaynak anahtarları + gündem RSS + hassas kelimeler
data/ayarlar.json      YouTube sohbeti, yayın gecikmesi, puanlama, isim süzgeci
www/index.html         uygulama + yayın tek sayfa
www/common.js          ortak veri katmanı ve oyun motoru (şık karıştırma, otomatik sorular, merdiven dizilimi)
www/app.js|app.css     telefon/masaüstü uygulama (oynanabilir)
www/yayin.js|.css      FM2010 yayın görünümü (?yayin=1)
www/panel.html         yayın kontrol paneli
www/ses/               soru seslendirmeleri (BENIOKU.txt)
www/config.js          mobil uygulama için sunucu adresi
araclar/tani.py        soru bankası denetimi + kaynak tanılama
.vscode/tasks.json     VS Code'dan tek tıkla başlat / demo / yayını aç / paneli aç / uygulamayı aç / denetle
MAGAZA-YOL-HARITASI.md App Store / Google Play'e giden yol
```
