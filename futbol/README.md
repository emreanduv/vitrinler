# Futbol Vitrini ⚽

Fırsat Vitrini ve Borsa Vitrini'nin kardeşi: Türkiye ve dünya futbolu için **FM2010 menajer modu** yayın ekranı + telefon uyumlu uygulama.
Futbol haberleri, demeçler, transferler ve köşe yazıları "gelen kutusuna" mesaj olarak düşer, yanında ilgili takımın **kulüp kartı** açılır,
altta Türkiye'den ve dünyadan **canlı skorlar** kayar, gol olunca ekranda **GOOOL!** alarmı çıkar.

## Başlatma

```sh
cd Futbol
python3 server.py          # canlı veri  → http://127.0.0.1:8767
python3 server.py --demo   # internetsiz önizleme (ekranda "DEMO VERİ" yazar)
```

Mac'te `start.command` dosyasına çift tıklamak da olur (sunucuyu açar, tarayıcıyı başlatır).
VS Code'da: klasörü aç → **Terminal → Run Task…** → "⚽ Futbol Vitrini: başlat" (ya da Terminal → New Terminal → `python3 server.py`).
Port doluysa: `kill $(lsof -t -i:8767)`. Fırsat Vitrini (8765) ve Borsa Vitrini (8766) aynı anda çalışabilir, çakışmaz.

## Canlı yayın (YouTube / OBS)

1. **7/24 için:** `./yayin-7-24.sh` — Mac uyumaz, sunucu durursa 5 sn'de kendiliğinden kalkar, eski sunucu açıksa önce kapatılır, kayıt `data/sunucu.log`.
   (Kısa deneme için `./start.sh` yeterli.)
2. OBS → Kaynak ekle → Tarayıcı → `http://127.0.0.1:8767/?yayin=1` · **1920 × 1080** · ✅ **Sesi OBS üzerinden kontrol et** (gol kornası ve düdük miksere ayrı kanal gelir).
3. Müzik ayrı ses kaynağı.

| Adres | Ne yapar |
|---|---|
| `?yayin=1` | Menajer modu yayını |
| `?yayin=1&sayfa=12` | Mesaj başına süre (5–60 sn, varsayılan 12; hiçbir ekran 5 sn'den kısa kalmaz) |
| `?yayin=1&sahne=mac` | Maç ekranını hemen göster (`&gorunum=anlatim`, `kadro`, `istatistik`, `maconu`, `macsonu`) |
| `?yayin=1&sahne=puan` | Ara ekranı hemen göster: `canli`, `puan`, `krallik`, `teknik`, `fikstur`, `kupa`, `kadro`, `avrupa`, `kulupfikstur`, `derbi`, `gol`, `milli`, `abone` |
| `&ses=40` | Ses düzeyi 0–100 (varsayılan 70; `ses=0` sessiz) |
| `&platform=twitch,kick,youtube,instagram,x,tiktok,spotify,ytmuzik,applemuzik,amazonmuzik` | Sağ üstteki **♫ Platform / Mr. Anduv!** imzasında dönen platformlar ve sırası (her ekran geçişinde bir sonraki; varsayılan hepsi) |
| `→` tuşu | Sonraki mesaja geç |
| `g` / `d` tuşu | GOL alarmını / düdük şeridini dene (prova için) |

**Yayın sesleri** (hepsi tarayıcıda üretilir, kayıt yok → telif sorunu yok): büyük maçta golde stadyum kornası + tribün uğultusu, diğer maçlarda kısa gong;
büyük maçlarda ve Süper Lig'de hakem düdüğü (başlama 1, devre arası 2, maç sonu 3) ve ekranda düdük şeridi. Sıradaki büyük maçın geri sayımı takvim şeridinde;
son 10 dakikada sağ üstte büyük geri sayım, son dakikada zil.

**7/24 bekçisi:** sunucuya ulaşılamazsa bantta "bağlantı koptu · son veri" yazar ve kendiliğinden yeniden dener; OBS'de bellek şişmesin diye sayfa 6 saatte bir,
sakin bir anda (canlı büyük maç, gol, düdük yokken) kendini tazeler; üst üste hata olursa kendini yeniler.

### Kamerayla yayın katmanları ve dikey ekran

Kendin kameradayken bunlar **şeffaf** tarayıcı kaynağı olarak kameranın üstüne konur (1920 × 1080):

| Adres | Ne gösterir |
|---|---|
| `?katman=hepsi` | Sol üstte skor kutusu + altta kayan skor bandı + gol / düdük uyarıları |
| `?katman=skor` | Yalnız skor kutusu (canlı büyük maçlar 15 sn'de bir döner; canlı maç yoksa sıradaki büyük maça geri sayım) |
| `?katman=bant` | Yalnız kayan skor bandı |
| `?katman=gol` | Yalnız gol / düdük uyarıları (sesli) |
| `&mac=ID` | Skor kutusunda hep aynı maç |

**Dikey yayın** (YouTube Shorts canlı, TikTok, Kick/Twitch mobil): `?katman=dikey` · **1080 × 1920** — üst bant, öne çıkan maç (takım renkleri, skor, son 5 anlatım satırı),
canlı skor listesi (8'erli sayfa), gelen kutusu haber kartı, kayan bant, gol/düdük uyarıları.
OBS'de dikey için: Ayarlar → Video → Temel/Çıkış çözünürlüğü 1080×1920 (ya da Aitum Vertical eklentisi ile yatayla aynı anda).

**7/24 canlı yayın (FM2010 maç ekranı):** `data/ligler.json` 72 yarışma içerir:
- **Türkiye:** Süper Lig (Türkiye Kupası ve 1. Lig listede; ESPN yayınlamadığı için canlı skorları lisanslı sağlayıcı gelince açılır)
- **Milli takımlar:** Dünya Kupası, EURO, Dünya Kupası ve EURO elemeleri (Avrupa), Uluslar Ligi, hazırlık maçları
- **Avrupa kupaları:** Şampiyonlar Ligi, Avrupa Ligi, Konferans Ligi, UEFA Süper Kupa, FIFA Kulüpler Dünya Kupası
- **Basketbol:** EuroLeague, NBA
- **5 büyük lig (birinci + ikinci lig + kupalar):** İngiltere (Premier Lig, Championship, FA Cup, Lig Kupası) · İspanya (LaLiga, LaLiga 2, Copa del Rey, Süper Kupa) ·
  İtalya (Serie A, Serie B, İtalya Kupası, Süper Kupa) · Almanya (Bundesliga, 2. Bundesliga, DFB-Pokal) · Fransa (Ligue 1, Ligue 2, Fransa Kupası)
- **Diğer ülkeler:** yalnız birinci lig (Hollanda, Portekiz, Belçika, İskoçya … Brezilya, Arjantin, MLS, Japonya, Suudi Arabistan vb.) ve Copa Libertadores / Sudamericana
- **Henüz yok (ücretsiz açık kaynak bulunamadı):** Basketbol Süper Ligi, Basketbol Cumhurbaşkanlığı Kupası, Filenin Sultanları maçları — haberleri akışta; maç verisi için lisanslı sağlayıcı gerekir (bkz. MAGAZA-YOL-HARITASI.md).
**Öncelik:** 1) **Fenerbahçe, Beşiktaş, Galatasaray, Trabzonspor** (ve A Milli) — `data/takimlar.json` → `anlatim` sırasıyla; her turda bütün sekmeleriyle
(anlatım, kadro, istatistik, diğer skorlar). 2) Diğer bütün canlı maçlar `sira` değerine göre (Türkiye, Avrupa kupaları, EuroLeague, büyük 7 lig, sonra dünya); büyük maç sürerken
her turda ikişer, yoksa dörder maç anlatım + istatistikle döner. Canlı maç yoksa büyük maçların ve Süper Lig'in maç önü / maç sonu gelir. Neden yayında olduğu ⭐ ile yazar.
**Milli takımlar:** Dünya Kupası, EURO, Dünya Kupası ve EURO elemeleri (Avrupa), Uluslar Ligi, hazırlık maçları.
**NBA:** ESPN (sayı, mola, çeyrek sonu Türkçe anlatım; çeyrek skorları).
**EuroLeague:** resmî EuroLeague servisleri (fikstür + canlı skor + her pozisyon). Basketbol maç ekranında çeyrek, süre, çeyrek skorları, hakemler ve Türkçe anlatım
(üçlük, iki sayı, serbest atış, blok, top çalma, mola, faul, çeyrek başı/sonu) yer alır; basketbolda GOL alarmı çıkmaz.
**Alt yazı:** bütün liglerin skorları; kalabalıkta canlı maçlar + son 6 saatin sonuçları + önümüzdeki 12 saat. ESPN'de kodu bulunamayan lig kendiliğinden bir gün devre dışı kalır
(Haberler → Kaynak durumu). Bir ligi çıkarmak için satırını sil ya da `"ana": false` yap (o zaman yalnız alt yazıda görünür).
Düdük satırları (başladı / devre / ikinci yarı / bitti) ESPN göndermediği için maçın durum bilgisinden eklenir.
Her maçın ham özetinden kısa bir kesit `data/tani/ozet-<maç no>.json` dosyasına yazılır. Tarayıcı konsolunda `FA_YAYIN.kuyruk()` sıradaki yayın listesini gösterir.
Maç ekranının akışı:
(4 adımın 3'ü maç ekranı, 1'i haber). Maç ekranında takım renkli skor bandı, golcüler, Türkçe canlı anlatım (gol, kart, değişiklik, düdükler,
korner/isabetli şut/ofsayt/kurtarış artışları — yalnız veriden), FM'deki kırmızı anlatım çubuğu, kadrolar (tek yatay saha, forma numaraları),
istatistik çubukları ve canlı puan durumu dönüşümlü gelir. Maçtan 75 dk önce **Maç Önü** (karşılaştırma, hakem, stat, ilk 11'ler açıklanınca kadro),
bitişten sonra 3 saat **Maç Sonu** (golcüler, istatistik) gösterilir. Anlatım takımları `data/takimlar.json` → `anlatim` listesinden değiştirilir.

**Yayın akışı:** her mesaj 12 sn; her 4 mesajda bir 18 sn'lik ara ekran:
⚽ **Canlı Skor Merkezi** (bugünün maçları; maç yoksa sıradaki maçlar) · 🏆 **Süper Lig Puan Durumu** (18 takım, Avrupa/küme düşme bölgeleri, form) ·
📅 **Fikstür** (son sonuçlar + sıradaki maçlar) · 🇹🇷 **Avrupa'da Türk takımları** · 🌍 **Avrupa'nın zirvesi** (Premier Lig, LaLiga, Serie A, Bundesliga, Ligue 1, 1. Lig ilk 5) ·
📣 **Taraftar Köşesi** (Fenerbahçe, Galatasaray, Beşiktaş, Trabzonspor) · ⚽ **Gol Krallığı** (en golcü / en az gol yiyen takımlar) · 🇹🇷 **A Milli Takım** · 👍 **Beğen · Abone ol**.
FM2010'dan gelen ek ara ekranlar: 🏆 **tek parça Süper Lig puan tablosu** (18 takım, bölge renkleri, form) · 👑 **Gol ve Asist Krallığı** (oyuncu, takım, maç, gol, asist) ·
🧑‍💼 **Teknik Ekip Notları** (sıradaki büyük maç için yalnız sayılardan: form, gol ortalaması, sıra farkı, tehlikeli oyuncu) · 🇪🇺 **Avrupa Kupaları** (ŞL/AL/KL'de Türk takımlarının sırası ve maçları) ·
👕 **Kadro** (dört büyükler sırayla: forma no, mevki, uyruk, yaş, boy, kilo) · 📅 **Kulüp Fikstürü** (tarih, rakip, İ/D, skor, turnuva + maç ayrıntısı).
Veri yoksa o ara ekran atlanır, sıradaki gelir. Piyasa değeri ve oyuncu puanı (yıldız) verisi olmadığı için gösterilmez.

Ekrandaki parçalar: FM takvimi (bugün + önümüzdeki 4 günün maç sayısı, 🇹🇷 Türk takımı maçları; arada Süper Lig ilk 4) · Devam düğmesi · Mr. Anduv! müzik rozeti ·
gelen kutusu (haber · köşe yazısı/demeç · transfer/resmî dönüşümlü) · top maskot yorumcu (takımın sırası, puanı, sıradaki maçı; canlıysa skoru — yalnız veriden) ·
kulüp kartı (sıra, puan, O·G·B·M, gol averajı, son maç, sıradaki maç, form G/B/M) · **canlı skor alt yazısı** (lig lig; canlı maçlar dakikasıyla, bitenler MS, sıradakiler saatiyle) · **GOOOL!** alarmı.


### 🖼️ Çerçeveli yayın (16.10.2026)
OBS'teki `/?yayin=1` adresi artık kendiliğinden **çerçeveli** açılır (`cerceve.html`); adres değiştirmek gerekmez:
- **Üstte 144 px LED pano:** Fırsat Vitrini'nin marka fırsatları ve dört büyüklerin maç kartı (sıradaki maç + geri sayım, canlıysa skor). Fırsat sunucusundaki Oyun üstü bantla aynı.
- **Altta 144 px bant:** SKOR (lig lig canlı maçlar), büyük punto, sakin hız.
- **Ortada** bu yayının kendi ekranı %89 boyutta: kendi üst şeridi ve küçük alt bandı gizlenir, hiçbir satır kapanmaz.
- Fırsat sunucusu (8765) kapalıysa ya da yanıt vermezse eski düz görünüm gelir, geri gelince çerçeve döner (30 sn'de bir kontrol).
- Çerçevesiz istersen: `/?yayin=1&cerceve=0`. Birleşik yayının (Fırsat 8765) içinde çerçeve ikinci kez binmez.


### 🎮 Maç Kanalı (Kaptan Mecit canlandırması)

`http://127.0.0.1:8767/?yayin=1&kanal=1` — haber yok; çerçeve (üstte LED pano, altta skor bandı) aynen kalır.
- **Canlı büyük maç varsa** (FB, GS, BJK, TS, A Milli; yoksa ana liglerden en ilginç üç canlı maç sırayla): Kaptan Mecit motoru o maçı gerçek dakikayla oynar. Sunucuya gol düşünce gol sahada, gerçek golcünün adıyla atılır; kartlar dakikasında çıkar; devre arasında görüntü durur. Her 4 dakikada bir 22 sn'lik ara ekran.
- **Canlı maç yoksa:** son 30 saatte biten ana lig maçlarının **özeti** (varsayılan 270 sn): goller gerçek dakikasında ve golcüsüyle, kartlar, oyuncu değişiklikleri; golden sonra başka kameradan ağır çekim tekrar. Yan panelde o ana kadarki gerçek olaylar (sonuç önceden görünmez), kadrolar, puan durumu.
- Kamera yönetmeni 16–28 sn'de bir Tele → TV → Dinamik → Stadyum → Klasik geçer; şut anında kale arkasına keser.
- Senaryoda olmayan şut gol olmaz (direk / kaleci / çizgiden döner). Ekranda sürekli: *Canlı veriden canlandırma · gerçek maç görüntüsü değildir*.
- Ekler: `&ozet=200` özet süresi (sn) · `&sadece=ozet` canlı maçları atla · `&kameralar=2,4,1` kamera sırası (0 Klasik, 1 Dinamik, 2 Tele, 3 Stadyum, 4 TV) · `&ses=0` sessiz · `→` tuşu sıradaki maç.
- **Basketbol ve voleybol da Champion Battle'ın izleme modu çizimiyle canlandırılır** (futbol sahası çizilmez): `www/km/salon-cbm.js` — Champion Battle'ın kamerası, oyuncu çizimi, stadyumu (salon ölçüsünde), LED panoları, tribün sesi, skor kutusu, anlatım şeridi, devre / maç sonu ekranları ve "R" tekrar. Adres: `/km/izle.html?spor=basket` ya da `?spor=voleybol` (deneme: `&demo=1`). Basketbolda her sayı gerçek sırasıyla ve sayı yapan oyuncunun adıyla (üçlük, turnike/smaç, serbest atış, top çalma, blok, mola; ilk 5 ESPN kutu skorundan), voleybolda her setin skoru gerçek set skoruna göre. Ekrandaki tablolar yalnız gerçek veriden (skor, çeyrek / set skorları, en skorerler). Eski çizimler (`basket.html`, `voleybol.html`, `salon.js`) yedek olarak duruyor.
  Kanal sırası: dört büyükler / A Milli futbolda → Türk takımlı basketbol-voleybol → diğer futbol → diğer basketbol. `&spor=futbol` (ya da `basket`, `voleybol`, virgülle birkaçı) yalnız o sporları gösterir.
  Voleybol için bugün canlı veri kaynağı yok; lisanslı sağlayıcı bağlanınca maç `sport:'voleybol'` ve `sets:[[25,21],…]` alanlarıyla gelirse kanal kendiliğinden oynatır. Deneme: `/km/izle.html?spor=voleybol&demo=1`, `/km/izle.html?spor=basket&demo=1`.
- Tek maçı denemek: `http://127.0.0.1:8767/km/index.html?canlandir=1&id=<maç no>&mod=ozet` (ya da `mod=canli`).
- Motor `www/km/` içindeki Kaptan Mecit kopyasıdır; oyun güncellenince: `python3 araclar/km-kopyala.py /yol/kaptan-mecit/www/index.html`.

## Uygulama görünümü (telefon)

`http://127.0.0.1:8767` → sekmeler: **Maçlar** (gün şeridi, Tümü / Canlı / Türkiye / Avrupa / Dünya filtresi, lig lig maçlar) ·
**Puan** (ligler arası geçiş, bölge renkleri) · **Haberler** (tür filtresi, kaynağa bağlantı, takım etiketleri, kaynak durumu) ·
**Takımlarım** (☆ ile eklenen takımların maçları ve haberleri; yalnız o cihazda saklanır).
Maça dokununca: gol/kart dakikaları, stat, iki takımın sırası ve formu. Takıma dokununca: puan, istatistik, maçlar, haberler.
Aynı Wi-Fi'deki telefondan denemek için: `http://<Mac'in yerel IP'si>:8767`.

## Veri

| Ne | Nereden | Sıklık |
|---|---|---|
| Skorlar, maç saatleri, gol ve kart dakikaları | ESPN'in herkese açık skor servisi (site.api.espn.com) | Canlı maç varken ~40 sn · bugünün maçları 5 dk · ileri tarihler 30 dk · biten günler 3 saat |
| Puan durumu | Aynı servisin puan durumu uç noktası | Maç oynanırken 10 dk, değilken 60 dk |
| Haberler, demeçler, transferler | **Ajanslar:** AA, DHA · **Spor:** NTV Spor (futbol + basketbol), Fanatik, Fotomaç, A Spor, Sporx, Ajansspor, beIN Sports, Milliyet Skorer, TRT Spor · **Gazeteler:** Hürriyet, Sabah, Habertürk, Sözcü, CNN Türk, Cumhuriyet, Yeni Şafak | 10 dk |
| Resmî açıklamalar | TFF, Galatasaray, Fenerbahçe, Beşiktaş, Trabzonspor, TVF (yalnız Filenin Sultanları) — RSS'i olmayanlarda haber listesinden yalnız başlık + bağlantı | 10 dk |
| Basketbol / voleybol haberleri | Aynı kaynaklar: yalnız erkek basketbolu (EuroLeague, NBA, BSL, 12 Dev Adam) ve Filenin Sultanları; diğer sporlar, kadın basketbolu ve kulüp voleybolu elenir | 10 dk |
| Köşe yazıları | Fotomaç ve Fanatik yazarlar | 10 dk |

- **Ligler:** `data/ligler.json` — Süper Lig, 1. Lig, Uluslar Ligi, Şampiyonlar Ligi, Avrupa Ligi, Konferans Ligi, Premier Lig, LaLiga, Serie A, Bundesliga, Ligue 1, Eredivisie, Liga Portugal. Lig eklemek için ESPN lig kodunu (ör. `bel.1`, `sco.1`) listeye yaz.
- **Takım adları ve forma renkleri:** `data/takimlar.json` — ESPN'in İngilizce/aksansız adlarını Türkçeye çevirir (Fenerbahce → Fenerbahçe, FB), forma renklerini verir; milli takım adlarını Türkçeleştirir. Listede olmayan takım ESPN'in adı ve rengiyle görünür.
- **Haber kaynakları:** `data/kaynaklar.json`. Basketbol, voleybol, tenis, F1 vb. başlıklar elenir. robots.txt izin vermeyen kaynak atlanır.
- **Tür:** köşe yazısı akışı = **Köşe Yazısı** · TFF/PFDK/MHK/resmî açıklama = **Resmî Açıklama** · transfer/imza/kiralık/sözleşme = **Transfer** · skor/gol/derbi/kadro/maç önü = **Maç Haberi** · "dedi/açıkladı/konuştu" = **Demeç** · diğerleri = **Futbol Haberi**.
- Son başarılı veriler `data/cache.json`'a yazılır; sunucu yeniden başlarsa ekran boş açılmaz.

API: `/api/scores` · `/api/news` · `/api/refresh`

## Dosyalar

```
server.py              veri servisi (yalnız Python 3, ek kurulum yok)
data/ligler.json       izlenen ligler, renkleri, ekran önceliği
data/takimlar.json     Türkçe takım adları, kısa kodlar, forma renkleri, haber eşleştirme adları
data/kaynaklar.json    haber ve köşe yazısı kaynakları
www/index.html         uygulama + yayın tek sayfa
www/common.js          ortak veri ve biçim katmanı
www/app.js|app.css     telefon/masaüstü uygulama görünümü
www/yayin.js|.css      FM2010 yayın görünümü (?yayin=1)
www/config.js          mobil uygulama için sunucu adresi
araclar/tani.py        kaynak tanılama (hangi lig/kaynak açılıyor, kaç kayıt geliyor)
.vscode/tasks.json     VS Code'dan tek tıkla başlat / demo / tanılama
MAGAZA-YOL-HARITASI.md App Store / Google Play'e giden yol
```

## Sınırlar (dürüst not)

- Skor kaynağı resmî değildir ve **gecikmeli olabilir**; yayın ve kişisel kullanım için uygundur. Mağazada ticari uygulama için **lisanslı veri** gerekir (bkz. yol haritası).
- Kulüp armaları ve lig logoları kullanılmaz (marka hakkı); takımlar FM2010'daki gibi forma renkli kutularla gösterilir.
- Futbol Vitrini **bahis oranı göstermez, bahis sitesine bağlantı vermez**; iddaa oynayanlar için maç saati, skor ve form bilgisi sunan bağımsız bir bilgi ekranıdır.
- Ekranda yalnız başlık + kısa özet + kaynak gösterilir; haberin tamamı yayıncının sitesindedir.
- ESPN takvimi ABD saatine göre gün ayırır; gece yarısından sonra başlayan maçlarda (Güney Amerika vb.) gün kayması olabilir. Avrupa maçlarında sorun yok.

## Kaynak tanılama

`python3 araclar/tani.py` — her lig için skor ve puan durumunun, her haber kaynağının bu bilgisayardan açılıp açılmadığını ve kaç kayıt geldiğini gösterir.
Uygulamada **Haberler → Kaynak durumu** aynı bilgiyi canlı gösterir.
