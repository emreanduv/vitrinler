# Fırsat Akışı

Mobil uyumlu dijital alışveriş terminali. Havaalanı kalkış panosu görünümünde mağaza kapıları, kategori rotaları, kayan alt yazı ve fırsat kartları; yanında kart eşleştirme, bitiş takvimi ve kazanç hesaplayıcı.

## Başlatma

```sh
cd outputs
./start.sh            # veya: python3 server.py
```

Tarayıcıda `http://127.0.0.1:8765` adresini aç. Python 3 dışında kurulum gerekmez.
`index.html` dosyasını doğrudan açarsan seçilmiş kampanyalar çalışır, yalnız canlı tarama devre dışı kalır.

Port doluysa sunucu bunu söyler. Eski sunucuyu kapatmak için: `kill $(lsof -t -i:8765)`

## Neler var?

| Özellik | Ne işe yarar |
|---|---|
| **Cüzdanım** | Bonus, Maximum, World, Axess kartlarından hangilerinin sende olduğunu işaretle. Sana uyan kampanyalar öne çıkar, kartın olmayanlar soluklaşır, bu dönem toplanabilecek en yüksek puan/bonus tutarı hesaplanır. Seçim yalnız bu tarayıcıda saklanır. |
| **Hızlı filtreler** | Kartıma uygun · Kartsız · 3 gün içinde bitiyor · Hediye/bedava · Puan/para iade · Uygulamaya özel · Takip listem |
| **Sıralama** | Varsayılan **En yeni üstte**: canlı başlıklar sunucunun ilk gördüğü ana (`first_seen.json`), seçilmiş kampanyalar eklenme/başlangıç tarihine göre; aynı saatte gelenler mağaza çeşitliliğiyle karışık. Son 6 saatte gelenler 🆕 YENİ etiketi alır. Alt yazı, öne çıkanlar ve YouTube açıklaması da bu sırayla. Diğer seçenekler: önerilen, yakında bitenler, en yüksek kazanç, mağaza A–Z |
| **Geri sayım** | Etiketler (“SON 3 GÜN”, “YARIN BİTİYOR”, “BUGÜN SON GÜN”) her gün bugüne göre hesaplanır. Süresi dolan kampanya kendiliğinden listeden düşer; elle silmen gerekmez. |
| **Detay penceresi** | Geçerlilik, kalan süre, alt limit, en fazla kazanç, gereken kart, kanal; **nasıl katılırım** adımları (SMS kodu, uygulama düğmesi) ve **dikkat et** koşulları. |
| **Kazanç hesaplayıcı** | Tutarı yaz: “2.000 TL’ye 100 TL bonus, tamamı için 12 alışveriş gerekir”, “200 TL daha eklersen…” gibi net cevap. |
| **Takvime ekle** | Son günden bir gün önce uyaran `.ics` hatırlatıcısı indirir (iPhone, Mac ve Google Takvim açar). |
| **Paylaşım metni** | Telegram/WhatsApp’a yapıştırmaya hazır, emojili ve bağlantılı kısa mesaj. |
| **Bitiş takvimi** | Sağ sütunda önümüzdeki 14 günde biten ve başlayan kampanyalar. |
| **Takip listesi** | ☆ ile işaretle, “Takip listem” filtresiyle yalnız onları gör. |
| **Yayın modu** | “Tam ekran” yayın düzenini açar, 8’erli sayfalarla otomatik döner; Esc ile çıkılır. |
| **Kısayol** | `/` tuşu aramaya odaklar. |
| **🇹🇷 Yerli ve milli markalar** | yerli-markalar.com listesindeki 184 marka 11 kategoride. Şu an kampanyası olan yerli markalar üstte sayılarıyla görünür; markaya dokununca yalnız onun kampanyaları listelenir. “Yalnız yerli kampanyaları göster” tek tıkla filtreler. Yerli kampanyalar kartta ve yayın modunda kırmızı **🇹🇷 YERLİ** rozetiyle işaretlenir. Bankalar kart programından tanınır (Maximum → İş Bankası, Axess → Akbank, World → Yapı Kredi, Bankkart → Ziraat, Paraf → Halkbank). |

## 🔗 Birleşik yayın: Borsa + Futbol ana yayın, Fırsat reklam

Gerçek hayattaki gibi: **ana yayın borsa ve futbol, fırsatlar araya giren reklamlar.** OBS'de tek kaynak yeter; Fırsat sunucusu "yönetmen masası" olur ve ekrana kardeşleri koyar.

| Saat | Ana yayın (tam ekran, kendi bandı ve sesleriyle) | Arada |
|---|---|---|
| Hafta içi **09:40–18:10** (seans açık) | 📈 **Borsa Akışı** | Canlı büyük maç (Türk takımları, Süper Lig ve ana ligler) varsa **4 dakikada bir 22 sn maç ekranı** (dört büyüklerde 2 dakikada bir); gol olursa o maça geçilir, sonra "📈 Piyasalara dönüyoruz" |
| Seans kapalı · hafta sonu | ⚽ **Futbol Akışı** (maç ekranı, GOL alarmı, düdük her şeyiyle) | — |

**🖼️ Çerçeve (16.10):** ana yayın artık iki büyük bandın arasında. Üstte **144 px LED pano**, altta **144 px BORSA / SKOR bandı**: Oyun üstü bantla (`?katman=oyun`) aynı kod, aynı ölçü ve görünüm. Borsa/Futbol ekranının kendi üst şeridi ve alt bandı gizlenir, kalan kısım aradaki alana **%89 boyutta** sığar (hiçbir satır kapanmaz), iki yanda ince koyu şerit kalır. Panoda her 3 karttan biri **maç kartı**: dört büyüklerin sıradaki maçı + geri sayım, canlıysa skor ve dakika. Reklam arasında bantlar kalkar, Fırsat ekranı tam ekran gelir. Eski ince pano için `&cerceve=0`.

**⭐ Dört büyükler önceliği (FB, BJK, GS, TS ve A Milli — liste Futbol'daki `data/takimlar.json` → `anlatim`):**
- Canlı skorları 20 sn'de bir yenilenir (diğer canlı maçlar 40 sn), maç anlatımı ve istatistik de 20 sn'de bir.
- Seansta dört büyükler oynuyorsa Borsa'dan maça **2 dakikada bir** geçilir (diğer büyük maçlarda 4 dk); dört büyüklerin golünde **beklemeden** o maça gidilir.
- Futbol ana yayındayken dört büyükler oynarken **reklam arası maçın ortasında girmez**: devre arasına kayar (ara bir spot uzun olur, rozette "⚽ ikinci yarıya … sn" yazar) ya da maç bitince girer. LED panosu dönmeye devam eder.
- EuroLeague'de Türk takımlarının (Fenerbahçe Beko, Anadolu Efes, Beşiktaş) canlı skoru 20 sn'de bir, diğerleri 30 sn'de bir.
- **Maç köşesi:** LED panosunun sağ ucunda dört büyüklerin sıradaki maçı hep görünür ("⚽ Bu akşam 22:00 · ŞL · AVL v FB · ⏳ 9:09:52", 36 saat öncesinden). Maç başlayınca aynı köşede canlı skor ve dakika ("● 67' AVL 1–2 FB"). Seans boyunca ekranda Borsa olduğu için başlamamış büyük maçlar başka yerde görünmüyordu.
- **Maç önü:** dört büyüklerin maçı seans saatinde başlıyorsa, 10 dk kala bir kez "⚽ MAÇ ÖNÜ" perdesiyle Futbol'un maç önü ekranına (kadrolar, maç bilgisi) geçilir.

**Fırsatlar iki biçimde gömülü:**
- 🏟️ **Stadyum LED panosu:** ana yayının üstteki menü şeridi saha kenarı reklam panosuna döner. İki pano 8 sn'de bir sırayla döner; önce son günü gelenler ve yeni kampanyalar, sonra yerli markalar. Her mağaza bir kez.
- 📺 **Reklam arası:** 2,5 dakikada bir "📺 REKLAM ARASI" perdesi iner, Fırsat ekranında 2 fırsat gösterilir (her üçüncü arada ilki Fırsat'ın vitrin ekranıdır: Yerli Vitrin, Fırsat Ligi, Genel Bakış…). Sağ üstte "maçlara 12 sn" geri sayımı görünür, sonra "⚽ Maçlara dönüyoruz" ile ana yayına dönülür. Reklam arasındayken büyük maçta gol olursa ara hemen kesilir: **maç bekletilmez.** Reklam arasında alt bant ana yayınla aynı kalır (seansta borsa, değilse canlı skorlar).

**Başlatma:** `./yayin-hepsi.sh` (üç sunucuyu birlikte açar; Ctrl+C ya da terminal penceresini kapatmak üçünü birden kapatır; yeniden çalıştırınca önceki çalıştırmadan kalan döngüler önce temizlenir. Eski sunucu kapatılırken yalnız dinleyen sunucu hedeflenir, OBS'in tarayıcı kaynağına dokunulmaz) · OBS: `http://127.0.0.1:8765/?yayin=1` · 1920 × 1080.

**Geçişler:** 09:40'ta "🔔 SEANS AÇILDI" perdesiyle Borsa'ya, 18:10'da "🔔 SEANS KAPANDI" ile Futbol'a geçilir (seans bilgisi Borsa sunucusundan gelir; resmî tatiller hesaba katılmaz).
**Sesler:** ana yayının kendi sesleri (seans zili, gol kornası, düdük) çalar; Fırsat sesleri yalnız Fırsat ekranı görünürken çalar. Müzik OBS'te ayrı kaynak.
**Bekçi:** Borsa sunucusu yoksa Futbol, Futbol yoksa Borsa ana yayın olur; ikisi de yoksa Fırsat Akışı tek başına eskisi gibi sürer. Sunucu geri gelince kendiliğinden döner. 6 saatlik bellek tazelemesi reklam arasında, maç geçişinde ya da ana yayında canlı büyük maç varken yapılmaz.

| Adres ekleri (`?yayin=1&…`) | Ne yapar |
|---|---|
| `&reklam=150` | Reklam arası kaç saniyede bir (60–1800; varsayılan 150) |
| `&spot=2` | Reklam arasında kaç fırsat (1–5) |
| `&macara=240` | Seansta canlı büyük maç varken kaç saniyede bir maça geçilsin (`0` = yalnız golde) |
| `&pano=0` | LED panosunu ve çerçeveyi kapat |
| `&cerceve=0` | Büyük çerçeve yerine eski ince pano (menü şeridinde) ve ekranın kendi alt bandı |
| `&mod=borsa` / `&mod=futbol` | Saati yok say, ana yayını sabitle (prova) |
| `&birlesik=0` | Eski tek başına Fırsat yayını |
| `&sayfa=` `&platform=` `&ses=` | Ana yayına da geçer |
| `&borsa=http://…` · `&futbol=http://…` | Sunucular başka bilgisayardaysa |

Tanı: yayın sayfasının konsolunda `FA_BIRLESIK.tani()` → ana yayın, görünüm, reklam sayacı ve sahadaki dört büyük maçlar.
Prova tuşları (yayın penceresi seçiliyken): **r** reklam arası · **m** maça geç (seansta) · **b** ana yayını borsa ↔ futbol çevir.
Dosyalar: `birlesik.js` (yönetmen: ana yayın, reklam arası, maç geçişi, LED panosu, alt bant) · `birlesik.css` · `yayin-hepsi.sh`. `mgr.js`'e yalnız bağlantı kapıları eklendi (`FA_MGR`).
Not: Fırsat Akışı markalarla ücretli iş birliği yapmaz; "reklam arası" ve panolar bağımsız fırsat derlemesidir (panoda "FIRSAT AKIŞI" imzası ve "bağlantı açıklamada" notu durur).

## Canlı yayın (YouTube)

1. Sunucuyu başlat: `./start.sh`
2. OBS'te **Kaynak ekle → Tarayıcı** seç. Adres: `http://127.0.0.1:8765/?yayin=1`, genişlik **1920**, yükseklik **1080**. Sayfa doğrudan yayın düzeninde açılır; tam ekran tuşuna ya da ekran yakalamaya gerek kalmaz.
   - Sayfa süresi değiştirilebilir: `?yayin=1&sayfa=12` (saniye, 5–60 arası; varsayılan 10).
3. Müziği OBS'te ayrı bir ses kaynağı olarak ekle.
4. Yayından önce sağ sütundaki **🔗 Kaynak listesini kopyala** (tüm mağazaların kampanya sayfaları, ~70 bağlantı) ve **📋 YouTube açıklamasını kopyala** (öne çıkan fırsatlar) düğmelerini kullan. Biri açıklamaya, diğeri sabit yoruma.
   Eski metin: Yayından önce sağ sütundaki **📋 YouTube açıklamasını kopyala** düğmesine bas ve metni yayın açıklamasına veya sabit yoruma yapıştır. İzleyici ekrandaki düğmelere tıklayamaz; yayında kartlarda “🔗 BAĞLANTI AÇIKLAMADA” yazar.
5. Mac uyumasın: yayın boyunca ayrı bir terminal penceresinde `caffeinate -dimsu` çalıştır.

Yayın akışı: her sayfada 4 büyük fırsat kartı 10 saniye kalır, alt çubuk bir sonraki sayfaya kalan süreyi gösterir. Her 6 sayfada bir ara ekran gelir; sırayla “Son günler / Günün en büyük fırsatları”, “🇹🇷 Yerli ve milli vitrin”, “Kartına göre kazanç” ve “Beğen · abone ol · yorum yaz”. Tutarı okunamayan canlı başlıklar yayında gösterilmez. Kontrol düğmeleri izleyiciye görünmez; fareyle üzerine gelince belirir. Esc yayın düzeninden çıkarır.

## Veri

### Seçilmiş kampanyalar: `deals.js`

Her kayıt mağazanın veya bankanın kendi kampanya sayfasından kontrol edildi (`checked` alanı). Yeni kampanya eklerken şu alanlar yeterli:

```js
{ id:'benzersiz-id', store:'Mağaza', title:'Başlık', category:'Market', type:'money', emoji:'🛒',
  offer:'Kartta görünen kısa fırsat', value:500,           // value: sıralama için en fazla TL kazanç
  start:'2026-10-01', end:'2026-10-31',                     // end:null → tarih belirtilmemiş
  cards:['Bonus'], channels:['Mağaza','Online'],
  detail:'Bir iki cümle açıklama',
  how:['Katılım adımı 1', 'Adım 2'], conditions:['Koşul 1'],
  calc:{ mode:'perTx', threshold:2000, reward:100, cap:1200, label:'Tek alışverişin' },
  url:'https://…', source:'Kaynak adı', checked:'2026-10-04' }
```

`calc.mode` değerleri: `perTx` (her X TL’ye Y, toplam üst sınır), `threshold` (tek seferde X TL’ye Y), `percent` (`rate` yüzde, isteğe bağlı `min` alt limit ve `cap` üst sınır).

### Yerli markalar: `brands.js` · genişletilmiş kampanyalar: `deals-yerli.js`

`brands.js` kategorili marka listesidir. Her markaya eşleşme adları (`a`), kampanya sayfası (`u`) eklenebilir. Genel kelimeye benzeyen adlar (Tat, Halk, Test, Sunny) yalnız mağaza adında eşleşir; kampanya başlığında da aranması istenenler `t:1` ile işaretlidir. Sahiplik bilgisi henüz doğrulanmadı; “Listede yok · önerilen” grubu ayrıca kontrol edilecek.

`deals-yerli.js` 4 Ekim taramasında eklenen 46 kampanyadır: Arçelik, Beko, Vestel, Casper, Vatan, Karaca, English Home, Koçtaş, Enza, Sarar, DeFacto, Koton, Mavi, Ziraat Bankkart, VakıfBank, Pegasus.

### Canlı tarama: `server.py`

Yerel servis 64 açık kampanya/ürün sayfasını ve Steam ile Epic Games’in herkese açık veri servislerini (toplam 66 kaynak) 15 dakikada bir tarar: market, teknoloji, giyim, seyahat, banka sayfaları ve yerli markaların (Arçelik, Beko, Vestel, Casper, Vatan, Karaca, English Home, Sarar, Koton, DeFacto, Mavi, Ziraat Bankkart, VakıfBank, Pegasus) kampanya sayfaları. Sitenin robots.txt kuralı taramaya izin vermiyorsa o sayfa atlanır. Bir kaynak bir turda yanıt vermezse son başarılı taramasındaki başlıklar “son kontrolde” olarak korunur; böylece geçici bir aksaklıkta liste birden boşalmaz. Başlıktaki son tarihi (“31 Ekim’e kadar”, “15.11.2026”) okur, banka kaynaklarında kart programını ve kategoriyi (market, giyim, akaryakıt…) kendisi belirler. Kimlikler kalıcıdır; sunucu yeniden başlasa da aynı kampanya aynı kimlikle gelir, takip listen bozulmaz.

Sağ sütundaki “Canlı tarama durumu” her kaynaktan kaç başlık geldiğini gösterir. Yanıt vermeyen kaynak başarısız sayılır, engeller aşılmaya çalışılmaz. Otomatik başlıklar “CANLI KAMPANYA” etiketiyle gelir; son tarama 20 dakikayı geçerse “SON KONTROLDE” görünür.

`/api/deals`: son tarama ve başlıklar · `/api/refresh`: yeniden tarama (“Şimdi yenile” düğmesi)

## Sınırlar

Bu prototip tüm interneti taradığını iddia etmez. Stok, sepet fiyatı ve kişiye özel kupon koşulları her zaman mağaza sayfasından doğrulanmalıdır. Ürün bazında anlık fiyat için mağaza/affiliate API erişimi gerekir. Telegram/WhatsApp kanal gönderimi için bot/kanal kimlik bilgileri gerekir; o zamana kadar “Paylaşım metni” düğmesi elle paylaşmayı kolaylaştırır.

## Oyun

Steam “Özel Teklifler” (indirim oranı, eski/yeni fiyat; Türkiye bölgesi USD) ve Epic Games’in ücretsiz oyunları (başlangıç/bitiş tarihleriyle) sunucunun veri servislerinden doğrudan okunur. Steam festival takvimi, GeForce NOW (GAME+) paketleri ve Epic’in haftalık ücretsiz oyunu seçilmiş kayıtlardadır. PlayStation ve Xbox mağazaları sayfayı tarayıcıda oluşturduğu için otomatik okunamaz.

## Sayaçlar

Alt yazıdaki toplam, panodaki “/ N FIRSAT”, şeritteki aktif kampanya sayısı ve ara ekranlar aynı havuzdan beslenir. Yayında, tutarı okunamayan canlı başlıklar hepsinden birlikte çıkarılır; bu yüzden yayın ve normal görünüm sayıları birkaç adet farklı olabilir ama yayın içinde hep aynıdır.

## Boykot listeleri

`boykot.js` iki üçüncü taraf kaynağın marka listesini içerir: boykot.co (kategori sayfaları) ve boykoturunleri.com.tr (04.10.2026). Fırsat Akışı bu listeleri doğrulamaz ve boykot çağrısı yapmaz; yalnız “bu marka şu kaynakta şu adla yer alıyor” bilgisini gösterir.

- Normal görünüm: kartta gri “Boykot listesinde” etiketi; detayda hangi kaynakta hangi adla eşleştiği. Hızlı filtre: “🚫 Boykot listesindekileri gizle”.
- Yayın: varsayılan olarak etiket yok. `?yayin=1&boykot=gizle` listedekileri yayından çıkarır; `?yayin=1&boykot=goster` etiketleri gösterir.
- Eşleşme mağaza adında her adla, kampanya başlığında yalnız 5+ harfli ve genel kelime olmayan adlarla yapılır (ör. “Samsung”, “Disney”).
- Not: listelerde A101, BİM, ŞOK, Vestel, Gratis, Opet, Fenerium, GS Store gibi yerli markalar da bulunuyor; bu yüzden bir kampanya hem 🇹🇷 hem “Boykot listesinde” görünebilir.

## Yayın maskotu: Fıstık (eski adı Pars)

Maskot artık fındık (= indirim) kovalayan şapşal, kızıl bir sincap: **Fıstık**. Elinde % yazılı fındık taşır; labirent sahnesi “Fındık Avı” oldu. Kod içindeki `pars` adları uyumluluk için korunur.


Tam ekran / yayın düzeninde (`?yayin=1`) Anadolu parsı **Pars** sahneye çıkar (`pars.js`, `pars.css`):
- Her sayfada başlık satırının sağındaki boş şeritte yürür, ekrandaki iki fırsatı sırayla konuşma balonuyla gösterir (“🆕 Yeni düştü!”, “⏰ Son 2 gün!”, “🇹🇷 Yerli malı, yurdun malı!”, “🔥 %50 indirim, kaçmaz!”, kulüp mağazalarında taraftar selamı…).
- Yeni, bedava ve %50+ fırsatlarda konfeti atar. Ara ekranlarda üst banda çıkıp “Abone olmayı unutma!” der.
- Logo yayında Pars’ın yüzüne döner; müzik rozetinde yalnız hareketli ekolayzer çubukları var.
- Kartlar sağdan/soldan kayarak gelir, fırsat tutarı büyüyerek belirir ve ışıldar; 2 gün içinde bitenlerin geri sayımı nabız gibi atar.
- Sistem ayarında “hareketi azalt” açıksa canlandırmalar durur.

Kulüp sırası: Fenerbahçe, Beşiktaş, Galatasaray, Trabzonspor (taraftar ara ekranı, “Taraftar” filtresi ve marka dizini).

## Yayın sahneleri (`scenes.js`, `scenes.css`)

Ara ekranlar artık her 4 sayfada bir gelir ve sıraya iki animasyonlu sahne girer:
- **⚽ Fırsat Golü:** Pars topu sürüp şut çeker, top ağlara gider, skorbord “PARS 1 – 0 PAHALILIK” olur, tribün coşar, pankartta günün fırsatı açılır. Kulüp kampanyalarında skorbord ve top kulüp renklerine bürünür.
- **🚗 Pars Yolculukta:** Pars kırmızı arabasıyla İstanbul siluetinden Anadolu’ya yol alır; yol kenarındaki iki reklam panosunda kampanyalar belirir (biri çocuk fırsatı olabilir).
- **🐆 Fiyat Avı:** Pars labirentte ₺ toplar; “PAHALI” canavarlarını yakaladıkça her biri yıldız gibi patlar ve sağdaki listeye bir fırsat düşer (3 fırsat).
Sıra: son günler · gol · yerli vitrin · yolculuk · kartlar · fiyat avı · taraftar · gol · dost vitrini · yolculuk · beğen/abone ol · fiyat avı.

**Kontrol adresi:** `http://127.0.0.1:8765/?yayin=1&sahne=gol` (veya `sahne=yol`, `sahne=labirent`) açılır açılmaz o sahneyi oynatır; yeni sürümün yüklendiğini görmek için birebir.

Çocuk fırsatları `deals-cocuk.js` dosyasındadır (Toyzz Shop, Panço, Joker); “Çocuk” kategorisi eklendi.

## Menajer modu (yayının varsayılan görünümü)

`?yayin=1` artık yayını bir menajerlik oyununun haber merkezi gibi açar (`mgr.js`, `mgr.css`; Pars, logo, müzik rozeti ve sahneler korunur):
- **Takvim şeridi:** bugün, saat ve önümüzdeki 4 gün; o gün biten kampanya sayısı (⏰), kulüp kampanyası varsa kulüp renginde kalkan.
- **Gezinti çubuğu + Devam düğmesi:** Devam’ın altındaki çubuk bir sonraki habere kalan süreyi doldurur.
- **Gelen kutusu:** her kampanya bir haber başlığı (“Panço yeni fırsatını açıkladı”, “BİM’de son gün…”); en yeni en üstte, okunmamışlar kalın, yeniler yeşil noktalı. Her 10 saniyede bir sonraki habere geçer.
- **Haber paneli + mağaza kartı:** başlık, kampanya metni, geçerlilik, kaynak; sağda mağazanın “oyuncu kartı” (menşei, kategori, bitiş, kart). Pars köşeden yorum yapar, özel fırsatta konfeti atar.
- **Skor bandı:** kategori kategori “mağaza · fırsat” skorları akar.
- **Her 4 haberde bir ara ekran:** “İşleniyor…” + Fırsat Ligi (en çok kampanyası olan mağazalar), gol, yolculuk, labirent sahneleri, yerli vitrin, taraftar, kartlar, son günler, dost vitrini, beğen/abone ol.
- Eski kart düzeni: `?yayin=1&gorunum=klasik`. Kontrol adresi: `?yayin=1&sahne=lig|gol|yol|labirent`.

## İzleyici geri bildirimi (10.10.2026)

- **En az 5 saniye kuralı:** her haber 10 sn ekranda; “İşleniyor…” listesindeki satırlar baştan sona sabit durur (yalnız ✓ düşer); gol pankartı ~6,5 sn, yolculuk panosu ~8 sn ekranda; skor bandı yavaşladı (saniyede ~75 piksel).
- **Yerli ve milli ağırlık:** gelen kutusunda her 3 haberden 2’si yerli (yerli varken); sahneler önce yerli fırsatları seçer; 🇹🇷 Yerli vitrin ara ekranı rotasyonda 3 kez; skor bandında her kategoride yerliler önde; mağaza kartında “🇹🇷 YERLİ / YERLİ GÜNDEM” etiketi; gelen kutusu başlığında yerli sayısı.
- **Yerli gündem (`deals-yerli2.js`):** Pardus 25.2 (ücretsiz), Togg Ekim resmî finansman koşulları, TOKİ %25 erken ödeme indirimi, THY aile indirimi, Reeder, Kumtel, Arzum, Penti.

## FM2010 ek ekranlar (10.10 · Futbol Akışı ile aynı çizgi)

Ara ekran rotasyonuna FM2010'daki ekranların fırsat karşılıkları eklendi; hepsi yalnız eldeki kampanya verisinden kurulur, veri yetmezse o ekran atlanır:

| Ekran | FM2010 karşılığı | Ne gösterir | Doğrudan aç |
|---|---|---|---|
| 🏠 Genel Bakış | Overview | Sıradaki Final (bitişi en yakın kampanya, yerli önde) + bitiş fikstürü, haberler, Fırsat Ligi ilk 6, Kadro Durumu, fiyatı düşenler | `&sahne=genel` |
| 🏆 Fırsat Ligi · Puan Durumu | League Table | 16 mağaza: kategori, kampanya, yeni, son gün, en iyi indirim, puan, form (Y/S/İ/A) | `&sahne=puan` |
| 👑 Fırsat İstatistikleri | Player Stats - Overview | en yüksek indirim, en yeniler, bitişe en yakın, yerli liderler, en çok düşen fiyat, kategori dağılımı | `&sahne=istatistik` |
| 🧑‍💼 Danışman Notları | Backroom Advice | son gün / fiyat / hediye / yerli / kart notları; Baş Gözlemci Fıstık | `&sahne=danisman` |
| 👕 Kadro | Players - General Info | kategori kategori kampanya listesi (uyruk, teklif, kanal, bitiş) | `&sahne=kadro` |
| 🛒 Market Kupası | Champions Cup grup + sonuçlar | market zincirleri ve kooperatifler tablosu + katalog takvimi | `&sahne=kupa` |
| 📅 Kampanya Fikstürü | Fixtures | mağaza mağaza kampanyalar (yerli önde) + kampanya ayrıntısı | `&sahne=fikstur` |

Süreler: mesaj başına `?sayfa=` (5–60 sn, varsayılan 12; hiçbir ekran 5 sn'den kısa kalmaz), tablolu FM ekranları 1,5 kat uzun kalır. Üst sekme o an hangi ekrandaysa onu yakar. `→` tuşu sonraki ekrana geçer.

## Borsa ve Futbol Akışı'ndan gelen iyileştirmeler (11.10.2026)

**7/24 yayın:** `./yayin-7-24.sh` — Mac uyumaz (caffeinate), sunucu çökerse 5 sn'de yeniden başlar, eski sunucuyu kapatır, kayıt `sunucu.log` (5 MB'ta döner). Durdurmak: Ctrl+C. Sağlık: http://127.0.0.1:8765/saglik

**Sunucu:** `/api/deals` yanıtı 5 sn önbellekli ve sıkıştırılmış (çok izleyicide yük düşer), `/api/refresh` 30 sn'de bir, `PORT` / `FIRSAT_PORT` ortam değişkeni (bulut barındırma), port doluysa net uyarıyla çıkar (kod 3).
Aynı Wi-Fi'deki telefondan: `http://<Mac'in yerel IP'si>:8765`. İnternete açılınca yalnız web dosyaları sunulur; `server.py`, `README.md`, `first_seen.json` dışarıdan açılmaz.

**Yayında yeni:**
- Takvim şeridinde sıradaki zile geri sayım: **10:00'A** (mağazalar açılıyor) / **00:00'A** (gece yarısı, son gün kampanyaları biter). Son 10 dakikada sağda büyük sayaç ("SON GÜN KAMPANYALARI BİTİYOR · N kampanya"), son dakikada zil.
- **10:00 "MAĞAZALAR AÇILDI"** zili (bugünkü fırsat, yerli ve son gün sayısıyla) · **00:00 "GÜN BİTTİ"** zili.
- **Canlı flaşlar:** canlı taramayla yeni kampanya gelince sesli bant — 🇹🇷 **YERLİ FLAŞ** (kırmızı) · 🔥 **SÜPER FIRSAT** (%50 ve üstü) · 🆕 **YENİ KAMPANYA**. 45 sn'de en çok bir; her biri 7 sn ekranda.
- Bağlantı koparsa alt şeritte "⚠ Sunucu bağlantısı koptu · son tarama hh:mm · yeniden deneniyor"; normalde "● Canlı tarama hh:mm".
- 7/24 bekçisi: 6 saatte bir sakin anda sayfa tazelenir (OBS'de bellek şişmesin), hata birikirse sayfa kendini yeniler.
- Sesler tarayıcıda üretilir, telif yok. Düzey: `&ses=0..100` (0 = kapalı, varsayılan 70). OBS'de "Sesi OBS üzerinden kontrol et" işaretle; müzikten ayrı kanal olur.
- Mesaj süresi varsayılan 12 sn (`?sayfa=` 5–60), tablolu FM ekranları 18 sn.
- Prova tuşları (yayın penceresi seçiliyken): `f` yerli flaş · `z` zil · `e` süper fırsat · `→` sonraki ekran.

**Kamerayla yayın katmanları** (OBS tarayıcı kaynağı, şeffaf arka plan, 1920×1080, kameranın üstüne):

| Adres | Ne gösterir |
|---|---|
| `/?katman=hepsi` | sol üstte fırsat kutusu + altta kayan Fırsat Skorları + flaş/zil uyarıları |
| `/?katman=kart` | yalnız fırsat kutusu (8 sn'de bir sıradaki fırsat; TROY ve 🇹🇷 yerli önde) |
| `/?katman=bant` | yalnız kayan bant |
| `/?katman=flas` | yalnız sesli uyarılar |
| `/?katman=dikey` | **dikey yayın 1080×1920** (Shorts / TikTok / Kick mobil): öne çıkan fırsat kartı, durum kutuları (yeni, son gün, yerli, hediyeli, TROY, toplam), sayfalı listeler (bitişe en yakın · yerli vitrin · en yüksek indirim · Fırsat Ligi), gelen kutusu, kayan bant |

**Mağaza paketi:** bkz. `MAGAZA-YOL-HARITASI.md`. Sunucu internete konunca: `./magaza/kur.sh https://ADRES` (web/ klasörünü toplar, iOS + Android projeleri, Fıstık ikonları). Metinler/formlar `magaza/MAGAZA-METINLERI.md`, gizlilik + yasal uyarı sayfası `gizlilik.html`. Bulut için `Dockerfile`, `fly.toml`, `render.yaml` hazır. Telefon uygulamasında tam ekran yayın ve YouTube düğmeleri gizlenir.

## Müzik imzası platform platform (13.10.2026)

Müzik rozetindeki imza her ekran geçişinde sıradaki platforma döner: **Spotify / Mr. Anduv!** → YouTube → YouTube Music → Apple Music → Amazon Music → Instagram → X (Twitter) → TikTok → Twitch → Kick. Hepsinde kullanıcı adı **@mranduv**; "Fırsatları kaçırma!" ekranında ve YouTube açıklamasının sonunda da hesaplar listelenir.
Menajer modunda her mesaj/ara ekran geçişinde, klasik düzende ve katmanlarda `?sayfa=` süresinde değişir; dikey ekranın (`?katman=dikey`) üst bandında da var.
Tek platformda sabitlemek için: `&platform=twitch` (değerler: `spotify`, `youtube`, `ytmusic`, `apple`, `amazon`, `instagram`, `x` (ya da `twitter`), `tiktok`, `twitch`, `kick`) — ör. Twitch'te yayındayken `?yayin=1&platform=twitch`.
Platform logosu kullanılmaz (marka hakkı); yalnız adı, kendi renginde yazar. Liste ve renkler: `imza.js`.

## 🎮 Oyun üstü bant (15.10.2026)
OBS'te tek tarayıcı kaynağı, 1920×1080: `http://127.0.0.1:8765/?katman=oyun`
- **Üst:** LED pano — marka fırsatları (yerli önde); sağda tarih/saat.
- **Alt:** seansta `BORSA`, dışında `SKOR` (Borsa 8766 / Futbol 8767 açık olmalı).
- **Orta (belirip kaybolur):** canlı skorlar (6 dk), gol anonsu (anında), "Mr. Anduv! takip" ekranı (10 dk). Hesaplar: `oyun-icerik.js`.
- Ekler: `&mac=1` (panoda dört büyüklerin maç kartı) `&ust=0 &alt=0 &saat=0 &sure=8 &bilgi=1 &reklam=1 &skor=360 &takip=600 &gol=0|buyuk &buyukluk=1 &mod=borsa|futbol`
- Prova tuşları: g gol · s skor · t takip · b alt bant.

## ⌚ Saat Vitrini — ana ekran (31.10.2026)

Birleşik yayında (`/?yayin=1`) ana ekran artık **Saat Vitrini** (`saat.html`): üstte Fırsat LED panosu, altta seansta borsa / sonra maç skorları bandı aynen duruyor; ortada kol saatleri fotoğraflı, marka marka (Nacar · Momentus · Hislon · David Güner · Reward · Seiko · Casio) 12 saniyede bir dönüyor.

- Veri: `saat/saat_kaynak.py` — saatçilerin herkese açık marka sayfaları (Has Saat, Aden Saat, PB Saat, Kuzey Saat, World of Watches, Aydın Saat, David Güner'in kendi mağazası). robots.txt'ye uyulur, istekler arası bekleme var, pazar yerleri kullanılmaz. 6 saatte bir tazelenir; ilk tarama ~3–5 dk.
- Fotoğraflar bir kez indirilip `saat/resim/` klasöründen sunulur; her kartta "Fotoğraf: satıcı sitesi" ve "Satış bizde değil" yazar.
- Tek başına deneme: `python3 saat/saat_kaynak.py` · tarayıcıda `http://127.0.0.1:8765/saat.html` · veri `http://127.0.0.1:8765/api/saat`
- Vitrin boşsa ya da tarama sonuç vermezse yayın kendiliğinden eski düzene (Borsa/Futbol ana ekran) döner.
- Eski düzen: `/?yayin=1&ana=klasik` · prova tuşu `s` (saat ↔ borsa/futbol), `n` (saat.html'de sonraki kart)
- Saat vitrinindeyken maça geçilmez (31.10, Emre): skorlar altta akar, golde yalnız 1,5 sn GOL perdesi; geri açmak için `&macagec=1`; reklam arası saat düzeninde 5 dakikada bir (`&reklam=`).
- Kart süresi: `&saatsure=12` (5–60 sn). Taramayı kapatmak: `SAAT=0 bash yayin-hepsi.sh`
- Önceki dosyalar: `yedek-saat-oncesi/`
- **Saatin Fırsatı** (31.10): her saat başı vitrinin en büyük indirimli saati 45 sn tam ekran (eski fiyat çizilir, yeni fiyat iner). Son 5 dakikada başlıkta kırmızı geri sayım. Aynı saat arka arkaya gelmez. O dakikalarda reklam arası ve periyodik maç geçişi bekletilir (gol perdesi bekletilmez). Sıklık: `&firsatdk=30` (15/20/30/60). Prova: saat.html'de `f` tuşu.
- Saat vitrininde Fırsat reklam arası yok (31.10, Emre): fırsatlar üstteki LED panoda akıyor. Geri açmak için `&reklam=300`.
- Ana ekran düzeni: ortada yalnız saat vitrini (+ saat başı "Saatin Fırsatı", golde 1,5 sn GOL perdesi) · üstte Fırsat LED panosu · altta seansta borsa, sonra canlı skorlar.
- 01.11.2026 haftalık tarama: Zebrino'nun kendi mağazası (zebrino.com.tr: /marka/woodwatch + ana sayfa) eklendi · Türkçe harfli/boşluklu görsel adresleri kodlanıyor (TAF Watch fotoğrafları inmiyordu) · yavaş sitelerde zaman aşımında 45 sn ile ikinci deneme (Has Saat) · Shopify products.json 80'lik sayfa doluysa ?page=2… (David Guner) · aynı model kodlu renkler ayrı ürün (Pomander) · Has Saat arama adresi kapatıldı (kural: arama yok). Yayın yeniden başlatılınca devreye girer.
- 01.11.2026 (Emre): yeni aksesuar markası **Sümer Telkari** (kendi mağazası sumertelkari.com: erkek bileklik · kol düğmesi · tesbih). Elmasis eklenmedi: tek dükkân (Ulus/Ankara), erkek bileklikte 2 ürün — küçük dükkân kuralı.
- 08.11.2026 haftalık tarama: yeni kaynaklar Dice Kayek @ Saatlife (/dice-kayek-saat) · TAF Watch SOLOTÜRK & 10.Yıl üst kategorisi (path=78) · TAF Watch için OpenCart/Journal okuyucusu (`p_journal`; fiyatsız TÜKENDİ ürünleri atlar) · 429/503'te bekleyip bir kez yeniden deneme (Shopify hız sınırı: Pomander/Svenn/Dice Kayek) · vitrin.json'da ulaşılamayan kaynakların HTTP kodu yazılıyor (ör. "HTTPError 404"). Önceki dosya: `saat/saat_kaynak.py.yedek-1108`. Yayın yeniden başlatılınca devreye girer.
- 22.11.2026 haftalık tarama: `rel="next"` yazmayan sitelerde sayfalama (?p= / ?page= / ?sayfa= / ?pg= bir fazlası, aynı yol) — Zippo çakmak 48 → 20 sayfa; Saatçim/Gürbüz/Ersa (40'ta takılıyordu), World of Watches, Bisaat, Daniel Klein resmî de artık 2. sayfadan devam (tur biraz uzar) · yeni kaynaklar: TAF Watch seri kategorileri (path=75/76/77/90/93/95), Pomander eski mağaza (pomander.com.tr/magaza/), Altınbaş /erkek-hediyeleri/tespihler · Altınbaş gümüş erkek tesbih sayfası şu an boş (okuyucu sağlam) · TAF ürünlerinin çoğu TÜKENDİ (fiyatsız, vitrine girmez). Yedek: `saat/saat_kaynak.py.yedek-2211`

## 🔁 Yaşam Rehberi › Çarşı ile çapraz denetim (31.10.2026)
- `carsi_esitle.py`: Çarşı'nın `carsi.json`'ından `carsi_markalar.json` (sunucu) ve `carsi-markalar.js` (sayfa) üretir. Fırsat marka dizininde olmayan Çarşı markaları kendi gruplarına eklenir (yurt dışı ortaklılar hariç). Çarşı güncellenince: `python3 carsi_esitle.py /yol/yasam-rehberi/www/data/carsi.json`
- `kampanya_kesif.py`: Çarşı markalarının sitesinde /kampanyalar, /kampanya, /indirim… sayfalarını günde bir yoklar (robots.txt'ye uyarak); bulunanlar `kesif.json`'a yazılır ve canlı taramaya katılır → kampanyaları üst LED panoya düşer. Kapatmak: `KESIF=0`.
- `wiki_dogrula.py`: Fırsat'ta olup Çarşı'da olmayan 164 marka + Çarşı'daki elle kayıtlar Wikidata'dan doğrulanır (`carsi_dogrulama.json`): **dogrulandi** (ülkesi/merkezi Türkiye, yurt dışı sahip yok → Çarşı'ya eklenir) · **ortakli** / **yabanci** (eklenmez) · **bekliyor** (haftada bir yeniden denenir, doğrulanana kadar). Sunucu açılışından 4 dk sonra ve günde bir çalışır; elle: `python3 wiki_dogrula.py`
- Kapsam dışı (Çarşı kuralı): bankalar/sigorta, spor kulüpleri, kamu kurumları (TOKİ), ödeme sistemi (TROY).
- **Erkek aksesuarı** (31.10, Emre'nin kararı): ZEN Pırlanta (tesbih, erkek bileklik, kol düğmesi), Altınbaş (altın/kehribarlı tesbih, gümüş erkek tesbih), Zippo (zippo.com.tr + Edip Saat), S.T. Dupont (Edip Saat, Türkiye distribütörü garantili). Vitrinde sekme olarak saatlerin yanında; kartı gelince başlık "Aksesuar Vitrini" olur.
- Saat başı ritmi (31.10): **:00 Saatin Fırsatı** (en büyük indirim, 45 sn) · **:30 Aksesuar Seçkisi** (tesbih/bileklik/kol düğmesi/çakmak, markalar sırayla, 45 sn) · **:45 Usta Köşesi** (Sevan Bıçakçı, Oltu taşı; fotoğrafsız kaynaklı tanıtım, 20 sn; kapatmak `&usta0=1`). Prova tuşları saat.html'de: f · a · u
- 31.10 genişletme: marka başına 60 ürün, 5 liste sayfası; Hislon/Momentus resmî mağazaları (Magento), Zippo resmî çakmak sayfası, Altınbaş, Bisaat, Kargunlar için özel okuyucular.
