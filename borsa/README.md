# Borsa Vitrini 📈🐂

Fırsat Vitrini'nin kardeşi: Borsa İstanbul için **FM2010 menajer modu** yayın ekranı + telefon uyumlu uygulama.
Uzman analizleri ve piyasa haberleri "gelen kutusuna" mesaj olarak düşer, yanında ilgili hissenin **oyuncu kartı** açılır, altta hisseler **alfabetik borsa skorları** olarak kayar.

## Başlatma

```sh
cd Borsa
python3 server.py          # canlı veri  → http://127.0.0.1:8766
python3 server.py --demo   # internetsiz önizleme (ekranda "DEMO VERİ" yazar)
```

Mac'te `start.command` dosyasına çift tıklamak da olur (sunucuyu açar, tarayıcıyı başlatır).
VS Code'da: klasörü aç → **Terminal → New Terminal** → `python3 server.py`.
Port doluysa: `kill $(lsof -t -i:8766)` (Fırsat Vitrini 8765'te çalışmaya devam edebilir, çakışmaz.)

## Canlı yayın (YouTube / OBS)

1. `python3 server.py`
2. OBS → Kaynak ekle → Tarayıcı → `http://127.0.0.1:8766/?yayin=1` · **1920 × 1080**
3. Müzik ayrı ses kaynağı; Mac uyumasın diye ayrı terminalde `caffeinate -dimsu`.

| Adres | Ne yapar |
|---|---|
| `?yayin=1` | Menajer modu yayını |
| `?yayin=1&sayfa=12` | Mesaj başına süre (5–60 sn, varsayılan 12; hiçbir ekran 5 sn'den kısa kalmaz) |
| `?yayin=1&sahne=lig` | Ara ekranı hemen göster: `genel`, `lig`, `puan`, `kadro`, `istatistik`, `danisman`, `kupa`, `resmi`, `endeks`, `ligtum`, `golcu`, `sektor`, `taraftar`, `abone` |
| `→` tuşu | Sonraki mesaja geç |

**Yayın akışı:** her mesaj 10 sn; her 4 mesajda bir 15 sn'lik ara ekran:
🏆 **Borsa Ligi** (yükselenler = şampiyonluk yarışı, düşenler = küme düşme hattı) · 📊 **Skorbord** (BIST 100/30/Banka, dolar, euro, gram altın, ons, Brent, Bitcoin) · ⚽ **Gol Krallığı** (en yüksek işlem hacmi) · 🏟️ **Sektör Puan Durumu** · ⚽ **Taraftar Köşesi** (FENER, BJKAS, GSRAY, TSPOR derbisi) · 👍 **Beğen · Abone ol**.

Ekrandaki parçalar: takvim şeridi + seans durumu (09:40 açılış, 10:00–18:00 sürekli işlem, 18:10 kapanış) · Devam düğmesi (sonraki mesaja kalan süre) · Mr. Anduv! müzik rozeti · gelen kutusu (uzman içeriği ve haber dönüşümlü) · Boğa yorumcu (hissenin günlük değişimi, lig sırası, 1 aylık getirisi — yalnız veriden, yorum katmadan) · oyuncu kartı (fiyat, gün grafiği, gün aralığı, hacim, lig sırası, **Form**: son 5 gün Y/D/S) · alfabetik skor bandı.


### 🖼️ Çerçeveli yayın (16.10.2026)
OBS'teki `/?yayin=1` adresi artık kendiliğinden **çerçeveli** açılır (`cerceve.html`); adres değiştirmek gerekmez:
- **Üstte 144 px LED pano:** Fırsat Vitrini'nin marka fırsatları ve dört büyüklerin maç kartı (sıradaki maç + geri sayım, canlıysa skor). Fırsat sunucusundaki Oyun üstü bantla aynı.
- **Altta 144 px bant:** BORSA (endeksler, döviz, BIST 100 hisseleri), büyük punto, sakin hız.
- **Ortada** bu yayının kendi ekranı %89 boyutta: kendi üst şeridi ve küçük alt bandı gizlenir, hiçbir satır kapanmaz.
- Fırsat sunucusu (8765) kapalıysa ya da yanıt vermezse eski düz görünüm gelir, geri gelince çerçeve döner (30 sn'de bir kontrol).
- Çerçevesiz istersen: `/?yayin=1&cerceve=0`. Birleşik yayının (Fırsat 8765) içinde çerçeve ikinci kez binmez.

## Uygulama görünümü (telefon)

`http://127.0.0.1:8766` → sekmeler: **Piyasa** (endeks kutuları, arama, alfabetik hisse listesi) · **Analizler** (tür filtresi, kaynağa bağlantı, hisse etiketleri) · **Lig** (yükselen/düşen/hacim/sektör) · **Takip** (☆ ile işaretlenen hisseler, yalnız o cihazda saklanır). Hisseye dokununca detay: 1 gün / 3 ay grafik, istatistikler, ilgili analizler.
Aynı Wi-Fi'deki telefondan denemek için: `http://<Mac'in yerel IP'si>:8766`.

## Veri

| Ne | Nereden | Sıklık |
|---|---|---|
| Hisse, endeks, döviz fiyatı + gün içi grafik + son 1 ay | Google Finance hisse sayfaları (BIST ~15 dk gecikmeli; robots.txt izinli). Döviz okunamazsa TCMB günlük kurları | Seansta her hisse ~5 dk'da bir (sırayla), kapalıyken saatte bir |
| TCMB basın duyuruları + PPK kararları | TCMB resmî RSS | 10 dk |
| KAP bildirimleri | Bigpara KAP Haberleri sayfası | 10 dk |
| Uzman analizleri | Investing.com Türkçe yazar analizleri (Hisse + Piyasa görüşleri) | 10 dk |
| Piyasa haberleri | Patronlar Dünyası (ekonomi), CNBC-e, Foreks, Borsa Gündem, Bloomberg HT, Ekonomim, Dünya, Habertürk, AA Ekonomi (yalnız borsa/piyasa başlıkları) | 10 dk |

- Hisse listesi: `data/tum_hisseler.json`, BIST TÜM endeksindeki ~580 hisse ve resmî BIST 100/50/30 üyelikleri. KAP'tan `python3 araclar/hisse_listesi.py` ile üretilir; endeks bileşimi değiştiğinde (çeyrekte bir) bu komutu yeniden çalıştırman yeterli. BIST 100 üyeleri seansta ~5 dk'da, diğerleri ~45 dk'da bir yenilenir. `data/hisseler.json` elle seçilmiş kısa ad, sektör, endeks/döviz ve kulüp renklerini tutar.
- Kaynak listesi: `data/kaynaklar.json`. robots.txt izin vermeyen RSS atlanır. Uygulamada **Analizler → Kaynak durumu** hangi kaynaktan kaç başlık geldiğini gösterir.
- İçerik türü: yazar imzalı analiz = **Uzman Analizi** · başlığında hedef fiyat / tavsiye / aracı kurum geçen = **Aracı Kurum** · analiz/beklenti/teknik/strateji geçen = **Uzman Görüşü** · diğerleri = **Piyasa Haberi**.
- Hisse eşleştirme: başlık ve özetteki kodlar (THYAO) ve şirket adları (Aselsan, THY, Erdemir…). "Garanti BBVA Yatırım" gibi aracı kurum adları hisseyle eşleşmez.
- Son başarılı veriler `data/cache.json`'a yazılır; sunucu yeniden başlarsa ekran boş açılmaz, "Son kontrolde" uyarısıyla gelir.

API: `/api/market` · `/api/news` · `/api/chart?s=THYAO` · `/api/refresh`

## Dosyalar

```
server.py            veri servisi (yalnız Python 3, ek kurulum yok)
data/hisseler.json   izlenen hisseler, endeks/döviz, kulüp renkleri
data/kaynaklar.json  analiz ve haber kaynakları
www/index.html       uygulama + yayın tek sayfa
www/common.js        ortak veri ve biçim katmanı
www/app.js|app.css   telefon/masaüstü uygulama görünümü
www/yayin.js|.css    FM2010 yayın görünümü (?yayin=1)
www/config.js        mobil uygulama için sunucu adresi
MAGAZA-YOL-HARITASI.md  App Store / Google Play'e giden yol
```

## Sınırlar (dürüst not)

- Fiyatlar **gecikmelidir** ve resmî olmayan bir kaynaktan gelir; yayın ve kişisel kullanım için uygundur. Mağazada ticari uygulama için **lisanslı veri** gerekir (bkz. yol haritası).
- Resmî tatiller seans hesabına dahil değildir (bayram günü "Seans açık" görünebilir; fiyatlar değişmez).
- Ekranda yalnız başlık + kısa özet + kaynak gösterilir; yazının tamamı yayıncının sitesindedir.
- Borsa Vitrini kendi al/sat tavsiyesi üretmez; ekrandaki tüm yorumlar kaynağına atfedilir. Her ekranda "Yatırım tavsiyesi değildir" yazar.

## Kaynak tanılama

`python3 araclar/tani.py` ve `python3 araclar/tani2.py`: hangi kaynağın bu bilgisayardan açıldığını ve robots.txt iznini gösterir, ham yanıtları `data/tani/` klasörüne kaydeder. Yahoo, TradingView ve İş Yatırım robots.txt ile otomatik erişimi yasakladığı için kullanılmaz.

## İzleyici geri bildirimi (10.10.2026)

- **En az 5 saniye kuralı:** her mesaj 12 sn ekranda (`?sayfa=` 5–60); ara ekranlar 18 sn, büyük FM tabloları (Genel Bakış, Sezon Tablosu, Kadro, İstatistik, Danışman, Kupa) 24 sn; üst şeritteki piyasa panosu 8 sn'de bir sayfa değiştirir; skor bandı yavaşladı (saniyede ~75 piksel).

## FM2010 ek ekranlar (10.10 · Futbol ve Fırsat Vitrini ile aynı çizgi)

Hepsi yalnız eldeki fiyat ve haber verisinden kurulur; veri yetmezse o ekran atlanır. Üst sekme o an hangi ekrandaysa onu yakar.

| Ekran | FM2010 karşılığı | Ne gösterir | Doğrudan aç |
|---|---|---|---|
| 🏠 Genel Bakış | Overview | Günün Maçı (BIST 100 grafiği, gün aralığı, 1 ay, dolar/euro/gram altın/Brent) · son gelişmeler · Borsa Ligi ilk 5 · Kadro Durumu (artı/eksi, tavan/tabana yakın) | `&sahne=genel` |
| 🏆 Sezon Tablosu | League Table | BIST 30'un son 1 aylık getiriye göre tam puan tablosu (fiyat, gün, 1 ay, form; üst/alt bölge renkleri) | `&sahne=puan` |
| 👕 Kadro | Players - General Info | BIST 30 hisseleri sektör (mevki) sırasıyla: fiyat, gün, hacim | `&sahne=kadro` |
| 👑 İstatistikler | Player Stats | günün en çok yükselen/düşenleri, hacim liderleri, 1 ayın yıldızları ve en kötüleri, yükseliş serisi | `&sahne=istatistik` |
| 🧑‍💼 Danışman Notları | Backroom Advice | Baş Analist Boğa'nın yalnız veriden notları: endeks, piyasa genişliği, seriler, hacim lideri, en güçlü/zayıf sektör, döviz/altın | `&sahne=danisman` |
| 🏆 Borsa Kupası | Champions Cup grubu | A Grubu Bankalar · B Grubu Holdingler (gün, 1 ay, form) + BIST Banka endeksi | `&sahne=kupa` |
| 🎙️ Basın | Press conference | TCMB duyuruları + KAP bildirimleri | `&sahne=resmi` |

Ara ekran sırası: Genel Bakış · Borsa Ligi · Basın · Sezon Tablosu · Skorbord · Danışman · Tüm BIST · İstatistik · Gol Krallığı · Kadro · Sektörler · Kupa · Taraftar · Abone ol.

## 🇹🇷 Resmî ve yerli-milli kurumlar önde (10.10.2026)

- **Kurum tanıma:** her başlık ve özet şu kurumlar için taranır: TCMB/PPK, SPK, BDDK, KAP, Borsa İstanbul, Türkiye Varlık Fonu, Türk Eximbank, TÜİK, Hazine ve Maliye, Ticaret ve Sanayi bakanlıkları, Enerji (EPDK, BOTAŞ, TPAO), Savunma sanayii (SSB, ASELSAN, Roketsan, TUSAŞ, Baykar, Havelsan, KAAN, MKE), TOGG, TMSF, Rekabet Kurulu, TOKİ, Takasbank/MKK, TİM, TOBB, KGF, Kalkınma ve Yatırım Bankası, kamu bankaları, Yatırım Ofisi, THY; ayrıca "yerli / milli / yerlileştirme" geçen haberler. Liste `server.py` → `KURUMLAR`.
- **Gelen kutusunda öncelik:** her 4 mesajın 2'si kurum havuzundan (varsa), 1'i uzman içeriği, 1'i piyasa haberi. Kurum haberleri 🇹🇷 bayrakla ve kırmızı kurum rozetiyle ("🇹🇷 SPK") gelir; "🇹🇷 Kurumlar" alt sekmesi yanar; başlıkta kurum sayısı yazar. Genel haber akışında başlığında kurum adı geçen her haber (piyasa kelimesi olmasa da) alınır.
- **🇹🇷 Kurumlar Masası** ara ekranı (`&sahne=kurum`): kurum kurum son duyurular; turda 3 kez gelir, Basın (TCMB + KAP) 2 kez. Genel Bakış'taki "Son gelişmeler" kurum haberleriyle başlar.
- **Uygulama:** Analizler sekmesinde "🇹🇷 Kurumlar" filtresi; "Tümü"nde kurum haberleri üstte, kartlarda kurum rozeti.
- **Kurumların kendi RSS'leri:** `python3 araclar/kurum_tara.py` SPK, BDDK, Borsa İstanbul, TVF, Eximbank, TÜİK, bakanlıklar, EPDK, Rekabet, TMSF, Takasbank, MKK, TİM, TOBB, KGF, TKYB, Yatırım Ofisi, SSB, TSPB sitelerinde RSS arar; bulduklarını "resmi" türüyle kaynaklara ekler.

## Futbol Vitrini'nden gelen iyileştirmeler (11.10.2026)

**7/24 yayın:** `./yayin-7-24.sh` — Mac uyumaz (caffeinate), sunucu çökerse 5 sn'de yeniden başlar, eski sunucuyu kapatır, kayıt `data/sunucu.log` (5 MB'ta döner). Durdurmak: Ctrl+C. Sağlık: http://127.0.0.1:8766/saglik

**Sunucu:** yanıtlar 5 sn önbellekli ve sıkıştırılmış (çok izleyicide yük düşer), `/api/refresh` 30 sn'de bir, `PORT` ortam değişkeni (bulut barındırma), port doluysa net uyarıyla çıkar.

**Yayında yeni:**
- Üst şeritte **AÇILIŞA / KAPANIŞA geri sayım**; son 10 dakikada büyük sayaç, son dakikada zil sesi.
- **10:00 açılış zili, 18:10 kapanış zili** (çan sesi + tam ekran bant).
- **🇹🇷 Kurum flaşı:** KAP/SPK/BDDK/TCMB… yeni duyuru gelince sesli kırmızı flaş bant (45 sn'de en çok bir).
- **BIST 100 eşik flaşı:** seans içinde endeks %1, %2, %3… geçince yeşil/kırmızı sesli bant.
- Bağlantı koparsa ekranda bilgi notu; 7/24 bekçisi (6 saatte bir sakin anda tazeler, hata birikirse yeniler).
- Sesler tarayıcıda üretilir, telif yok. Düzey: `&ses=0..100` (0 = kapalı). OBS'de "Sesi OBS üzerinden kontrol et" işaretle.
- Prova tuşları (yayın penceresi seçiliyken): `f` flaş · `z` zil · `e` eşik · `→` sonraki ekran.

**Kamerayla yayın katmanları** (OBS tarayıcı kaynağı, şeffaf arka plan, 1920×1080, kameranın üstüne):

| Adres | Ne gösterir |
|---|---|
| `/?katman=hepsi` | sol üstte endeks kutusu + altta kayan Borsa Skorları + flaş/zil uyarıları |
| `/?katman=endeks` | yalnız endeks kutusu (BIST 100 + 8 sn'de bir BIST 30, dolar, gram altın, euro, BIST 50, Brent) |
| `/?katman=bant` | yalnız kayan bant |
| `/?katman=flas` | yalnız sesli uyarılar |
| `/?katman=dikey` | **dikey yayın 1080×1920** (Shorts / TikTok / Kick mobil): BIST 100 kartı, piyasa kutuları, yükselen/düşen/hacim sayfaları, gelen kutusu (kurumlar önde), kayan bant |

**Mağaza paketi:** bkz. `MAGAZA-YOL-HARITASI.md`. Sunucu internete konunca: `./magaza/kur.sh https://ADRES` (iOS + Android projeleri, ikonlar). Metinler/formlar `magaza/MAGAZA-METINLERI.md`, gizlilik + yasal uyarı sayfası `www/gizlilik.html`. Bulut için `Dockerfile`, `fly.toml`, `render.yaml` hazır.
