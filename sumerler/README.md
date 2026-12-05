# Sümer Vitrini 𒀭

Fırsat Vitrini, Borsa Vitrini ve Futbol Vitrini'nin kardeşi: Sümer, Akad ve Babil kil tabletleri için **FM2010 menajer modu** yayın ekranı ve telefon uyumlu uygulama.
Tabletler "gelen kutusuna" mesaj olarak düşer. Her tablet açıldığında önce **"YENİ TABLET İNDİ"** alarmı çıkar, sonra satırlar teker teker önce **çivi yazısı** olarak parlar ve Türkçeye "çözülür".
Yanında **tablet kartı** (dönem, buluntu yeri, bugün hangi müzede olduğu, kişiler) durur. Altta **kronoloji** alt yazısı kayar: MÖ 5400'den 2021'e kadar olaylar, araya "Sümerlerin ilk'leri" serpiştirilir.
Alt yazıda, ekrandaki tabletin dönemine en yakın olay **altınla** vurgulanır.

## Başlatma

```sh
cd Sumerler
python3 server.py          # canlı kaynaklar → http://127.0.0.1:8768
python3 server.py --demo   # internetsiz önizleme (ekranda "DEMO" yazar)
```

Mac'te `start.command` dosyasına çift tıklamak da olur (sunucuyu açar, tarayıcıyı başlatır).
VS Code'da: klasörü aç → **Terminal → Run Task…** → "𒀭 Sümer Vitrini: başlat".
Port doluysa: `kill $(lsof -t -i:8768)`. Fırsat (8765), Borsa (8766) ve Futbol Vitrini (8767) aynı anda çalışabilir, çakışmaz.

## Canlı yayın (YouTube / OBS)

1. `python3 server.py`
2. OBS → Kaynak ekle → Tarayıcı → `http://127.0.0.1:8768/?yayin=1` · **1920 × 1080**
3. Müzik ayrı ses kaynağı; Mac uyumasın diye ayrı terminalde `caffeinate -dimsu`.

| Adres | Ne yapar |
|---|---|
| `?yayin=1` | Menajer modu yayını |
| `?yayin=1&sayfa=3.5` | Satır başına süre (1,5–8 sn, varsayılan 4,5: rahat okuma). Daha hızlı akış için 3, daha törensel okuma için 6 |
| `?yayin=1&tablet=gilgamis-tufan` | Yayını o tabletle başlat (kimlikler `data/tabletler.json`'da) |
| `?yayin=1&sahne=efsane` | Ara ekranı hemen göster: `efsane`, `gok`, `isim`, `oylama`, `cdli`, `panteon`, `kronoloji`, `atasozu`, `krallistesi`, `sehirler`, `isaret`, `arkeoloji`, `ilkler`, `abone` |
| `→` tuşu | Sonraki mesaja geç |
| `v` tuşu | "Yeni tablet indi" alarmını dene |

**Yayın akışı:** bir tablet ortalama 45 sn sürer (satır sayısı × 4,5 sn + son satırdan sonra 10 sn bekleme). Önceki satırlar ekranda okunur hâlde kalır. Her 4 mesajda bir 22 sn'lik ara ekran gelir:
🏛️ **Tanrılar Meclisi** (12 tanrı, şehirleri, simgeleri, kaç tablette geçtikleri) · ⏳ **Kronoloji** (çağ şeridi + olaylar + yeniden keşif) ·
🦉 **Atasözleri** · 👑 **Kral Listesi** (tufan öncesi 28.800 yıllık krallar ile Gılgamış'ın 126 yılı aynı ölçekte) · 🗺️ **Şehirler haritası** ·
✍️ **Kâtip Okulu** (10 çivi yazısı işareti, anlamları) · ⛏️ **Arkeoloji Gündemi** · ✨ **Sümerlerin İlk'leri** · 👍 **Abone ol**.
Akış sırası her gün değişir. Mit ve destanlar ağırlıklıdır, araya ilahi, ağıt, bilgelik, yasa ve mektuplar girer. Her 6 mesajda bir de arkeoloji haberi gelir.

Ekrandaki parçalar: FM takvimi (bugün + yaklaşık **Babil ayı**; dönüşümlü olarak **ay evresi**, arşiv sayıları ya da **sıradaki 4 tablet**) · Devam düğmesi · Mr. Anduv! rozeti ·
gelen kutusu · **Kâtip** maskotu ("Biliyor muydun?" balonu) · tablet kartı (kil tablet çizimi; Wikipedia görseli varsa yanında) · kronoloji alt yazısı.

## v2 · Her gün değişen bölümler

Yedek: ilk sürüm `../Sumerler-yedek-v1-2026-10-08` klasöründe duruyor; dönmek istersen o klasörü kullan.

| Bölüm | Ne yapar | Neden her gün farklı |
|---|---|---|
| 📰 **Bugün ve O Gün** (gelen kutusu mesajı) | Günün gerçek haber başlığını 4.000 yıllık bir satırla yan yana koyar: vergi haberi ↔ "asıl korkulacak kişi vergi memurudur", tüketici şikâyeti ↔ Ea-nasir mektubu | Gündem RSS'leri 20 dk'da bir taranır (`data/esler.json`). **Ölüm, kaza, şiddet** içeren başlıklar asla eşleşmez |
| 📺 **Gılgamış Destanı dizisi** (gelen kutusu) | 12 tablet = 12 hafta; her hafta bir bölüm, "Gelecek hafta: …" kancasıyla | Her pazartesi bölüm ilerler (`data/gilgamis.json`) |
| 🔍 **Efsane mi, Gerçek mi?** (ara ekran) | Popüler bir iddia → tabletler ne diyor → bilim ne diyor → **damga**: ❌ Efsane / 🟡 Kısmen / ✅ Gerçek. Nükleer tufan, Anunnaki-Nibiru, "Sümerce Türkçenin atası" dahil 12 iddia | `data/efsaneler.json`'a yenilerini ekle |
| 🌙 **Babil Göğü Bu Gece** (ara ekran) | Bugünkü gerçek ay evresi, Ay'ın Babil burcu, beş gezegenin akşam/şafak görünürlüğü ve kâhin tableti tarzında 3 kehanet | Gök her gece başka; hesap internetsiz, tarayıcıda (±2°) |
| ✍️ **Adını çivi yazısıyla yaz** (ara ekran + köşe bildirimi) | İzleyici sohbete `!isim Ayşe` yazar → adı Akadca hece işaretleriyle kil tablete kazınır (a-i-še) | İzleyiciler üretir. Uygunsuz kelimeler süzülür, panelden ✕ ile kaldırılır |
| 🗳️ **İzleyici oylaması** (ara ekran + üstte sayaç) | "Sıradaki tableti siz seçin: !1 / !2" · 2,5 dk sürer, kazanan hemen yayına girer ("İZLEYİCİLER SEÇTİ") | Her seferinde farklı iki mit/destan |
| 🎲 **Günün gerçek tableti** (ara ekran) | CDLI arşivinden saatte bir rastgele, fotoğraflı gerçek bir tablet: dönem, yer, tür, müze ve çeviriyazı satırları | Yüz binlerce kayıt arasından |
| ⛏️ **YENİ BULUNDU!** alarmı | Son 48 saatteki arkeoloji haberi gelince turuncu alarm | Haber akışına bağlı |
| 🔊 **Sesli okuma** | `www/ses/` klasörüne `inanna-inis.mp3` ya da `gilgamis-01.mp3` koyarsan o mesajda çalar, süre sese göre uzar | Senin sesinle |

**Kontrol paneli:** `http://127.0.0.1:8768/panel.html` (telefondan da açılır: `http://<Mac'in IP'si>:8768/panel.html`).
İsim gir, oylamaya +1 ver, yeni oylama başlat, herhangi bir ara ekranı hemen göster, "Sonraki mesaj".
Yayın ekranında prova tuşları: `→` sonraki · `v` alarm · `i` isim bildirimi.

**YouTube sohbetini bağlamak (isteğe bağlı):** Google Cloud Console → "YouTube Data API v3" → API anahtarı.
`data/ayarlar.json`'da `apiKey` alanına anahtarı, `videoId` alanına canlı yayının kimliğini (`youtube.com/watch?v=BURASI`) yaz ve sunucuyu yeniden başlat. Bağlantı durumu panelde görünür.
- Kota: sohbet 20 sn'de bir okunur (`yoklamaSaniye`). Günlük ücretsiz kota uzun yayınlarda dolabilir; 30–45 sn daha güvenli.
- Bu bağlantıyı burada canlı deneyemedim. YouTube anahtarla okumaya izin vermezse panelde "hata" görünür; o durumda isimleri ve oyları panelden gir. Yayın etkilenmez.
- API anahtarını kimseyle paylaşma; klasörü bir yere yüklersen `data/ayarlar.json`'daki anahtarı sil.

## Uygulama görünümü (telefon)

`http://127.0.0.1:8768` → sekmeler: **Tabletler** (günün tableti, arama, tür filtresi, tablet okuyucu) · **Keşfet** (adını çivi yazısıyla yaz, Gılgamış dizisinin 12 bölümü, bu geceki Babil göğü, Bugün ve O Gün, Efsane mi Gerçek mi) · **Tanrılar** · **Kronoloji** (+ arkeoloji gündemi, kaynak durumu) · **Kaydettiklerim** (☆; yalnız o cihazda).
Tablet okuyucu: tüm satırlar, "Biliyor muydun?", künye, geçen tanrılar, ETCSL alıntısı, Wikipedia özeti, **Tam metin · ETCSL ↗** bağlantısı, Paylaş.
Aynı Wi-Fi'deki telefondan: `http://<Mac'in yerel IP'si>:8768`.

## Veri

| Ne | Nereden | Sıklık |
|---|---|---|
| Tablet satırları, künye, "Biliyor muydun?" | `data/tabletler.json` (37 tablet: Sümerce ve Akadca) | Dosyayı kaydettiğin an |
| Tanrılar | `data/tanrilar.json` (12 tanrı) | Kaydettiğin an |
| Kronoloji, ilk'ler, şehirler, kral listesi, çivi işaretleri | `data/ekler.json` | Kaydettiğin an |
| İngilizce açılış alıntısı + toplam satır sayısı | **ETCSL**, Oxford Üniversitesi (etcsl.orinst.ox.ac.uk) | Günde 1 |
| Özet + görsel | **Wikipedia** (önce Türkçe, yoksa İngilizce) | Günde 1 |
| Arkeoloji haberleri | `data/kaynaklar.json`: Arkeofili, Arkeolojik Haber, The History Blog, HeritageDaily, Ancient Origins. Yalnız Mezopotamya kelimeleri geçen başlıklar alınır | 30 dk |

- **Yeni tablet eklemek:** `data/tabletler.json`'da bir tableti kopyala, alanları doldur, kaydet. Sunucuyu yeniden başlatmaya gerek yok, ekran bir dakika içinde yenisini alır. JSON'da virgül hatası yaparsan terminalde uyarı çıkar ve eski hali kullanılmaya devam edilir.
- **Satırlar serbest Türkçe anlatımdır:** metnin içeriğini izler, ama hiçbir yayımlanmış çevirinin birebir çevirisi değildir. Tam ve bilimsel metin için tabletin ETCSL bağlantısına bakılmalı.
- Son başarılı canlı veriler `data/cache.json`'a yazılır; sunucu yeniden başlarsa ekran boş açılmaz.
- Çivi yazısı fontu (`www/fonts/NotoSansCuneiform.woff2`, SIL Open Font License) uygulamanın içinde gelir; internet olmasa da işaretler görünür.

API: `/api/corpus` · `/api/news` · `/api/canli` · `/api/refresh` · POST `/api/isim` · `/api/isim/sil` · `/api/oylama` · `/api/oy` · `/api/komut`

## Dosyalar

```
server.py              veri servisi (yalnız Python 3, ek kurulum yok)
data/tabletler.json    37 tablet: satırlar, künye, "Biliyor muydun?"
data/tanrilar.json     12 tanrı
data/ekler.json        kronoloji, ilk'ler, şehirler + nehirler, kral listesi, çivi işaretleri, Babil ayları
data/kaynaklar.json    arkeoloji haber kaynakları + anahtar kelimeler
data/esler.json        Bugün ve O Gün: eşleşme kuralları, hassas kelimeler, gündem RSS'leri
data/efsaneler.json    Efsane mi, Gerçek mi? iddiaları
data/gilgamis.json     Gılgamış dizisi: 12 bölüm
data/gok.json          Babil burçları, gezegen adları, kehanet kalıpları
data/hece.json         Adını çivi yazısıyla yaz: hece → işaret tablosu
data/ayarlar.json      YouTube sohbeti, komutlar, isim süzgeci
www/panel.html         yayın kontrol paneli
www/ses/               sesli okuma dosyaları (BENIOKU.txt)
www/index.html         uygulama + yayın tek sayfa
www/common.js          ortak veri ve biçim katmanı (ay evresi, Babil ayı, tür renkleri)
www/app.js|app.css     telefon/masaüstü uygulama görünümü
www/yayin.js|.css      FM2010 yayın görünümü (?yayin=1)
www/fonts/             Noto Sans Cuneiform (OFL)
www/config.js          mobil uygulama için sunucu adresi
araclar/tani.py        kaynak tanılama (ETCSL, Wikipedia, RSS açılıyor mu)
.vscode/tasks.json     VS Code'dan tek tıkla başlat / demo / tanılama
MAGAZA-YOL-HARITASI.md App Store / Google Play'e giden yol
```

## Sınırlar (dürüst not)

- **ETCSL'in sayfa yapısını buradan doğrulayamadım** (bu ortamdan siteye erişim kapalıydı). Ayrıştırıcı esnek yazıldı: ilk satır numaralı paragrafı alıntı olarak, en büyük satır numarasını uzunluk olarak alır. Alıntı gelmezse ekran yalnız Türkçe anlatımla akmaya devam eder.
  İlk çalıştırmada `python3 araclar/tani.py` ile kontrol et; sorun çıkarsa `server.py` içindeki `etcsl_parse` tek düzeltme noktası.
- **ETCSL çevirileri telif kapsamındadır** (Oxford Üniversitesi). Yayında yalnız kısa, kaynak gösterilen bir alıntı kullanılır; ticari uygulamada izin gerekir (bkz. yol haritası).
- Tarihler yaklaşıktır ("civarı"); Mezopotamya kronolojisinde uzmanlar arasında onlarca yıllık farklar olağandır. Babil ayı da gözleme dayalı gerçek takvimin yaklaşık karşılığıdır (≈).
- Wikipedia görselleri kendi lisanslarıyla gelir; ekranda "📷 Wikipedia" yazar.
- **CDLI ve gündem kaynaklarını da buradan deneyemedim.** CDLI'nin JSON biçimi tahmine dayalı ve esnek yazıldı; gelmezse o ara ekran atlanır. `araclar/tani.py` ikisini de test eder.
- "Babil Göğü" kehanetleri gerçek kehanet derlemelerinin kalıbında yazılmış örneklerdir; ekranda "eğlence içindir" notu var.
- Ad çevirisi yaklaşıktır: Türkçede olup Akadcada olmayan sesler (o, ö, ü, ç, ş, ğ) en yakın hece değerine uyarlanır.

## Sümer Ziguratı (VR · Meta Quest)
Ur Ziguratı'nın tepesinde, gece: taş levhada tabletler satır satır (çivi yazısı → Türkçe), Gılgamış rafı (12 tablet), tablet sunağı (adın çivi yazısıyla), gerçek Ay evresi ve gezegenlerle Babil göğü.
- Canlı: https://emreanduv.github.io/sumer-zigurati/ (bilgisayar, telefon ve Quest tarayıcısında açılır)
- Kod: `emreanduv.github.io` deposu › `sumer-zigurati/` · veri: `python3 araclar/vr_veri.py` → `vr/veri.json`
- APK: GitHub Actions "Sümer Ziguratı VR (Meta Quest APK)" → `quest-sumer` dalı (imzasız)
- İmza: `bash vr-imzala.sh` (ilk seferde anahtar şifresini sen belirlersin; `imza-anahtari/` klasörünü Drive'a yedekle)
- Mağaza metni ve görseller: `store/meta/`
