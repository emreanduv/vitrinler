
### Yapay zekâ yardımcıları: ChatGPT ve Gemini (Emre'nin kuralı, 6 Aralık 2026; bütün oyun ve uygulamalar)
Çizim, tasarım, senaryo, diyalog ve tanıtım için ChatGPT ve Gemini masaüstü uygulamalarından (Mac ve Dell) yararlanılır; Claude sürer. Çıktı oyunun içine de girebilir, şu şartlarla (tek kaynak: emreanduv/emreanduv-tamga-yolu `evren/HUKUK.md` 14. madde):
- Görselde gerçek marka, logo, araç ızgarası, tanınmış karakter yok (istemde "kurgu, markasız tasarım"; çıktı gözle denetlenir). Türk bayrağı yapay zekâyla çizilmez. Atatürk, tarihî ve yaşayan kişilerin yüzü üretilmez; kutsal tasvir yok. Oyuna giren görsel oyunun çizim çizgisine uydurulur.
- Senaryo ve metin taslaktır: tarih ve kaynak doğrulanır, uydurma inanç/söz/ayet yok, karakterler evren kitabıyla tutarlı.
- Kullanılan her çıktı lisans kaydına araç + tarih + istem özetiyle yazılır; oyuna girdiyse Yardım → "Lisanslar ve kaynaklar"da belirtilir. Steam'de yapay zekâ içerik beyanı (son adım Emre'nin).
- İstemlere şifre, anahtar, kişisel veri, iş belgesi yapıştırılmaz; yeni ücretli abonelik açılmaz.

### Öncelik sırası: önce evren, sonra yardımcılar (Emre'nin kuralı, 6 Aralık 2026; bütün oyun ve uygulamalar)
Her işte sıra: (1) evrenimiz ve kendi kurallarımız (EVREN.md, HUKUK.md, GELISIM.md, bu CLAUDE.md, Emre'nin tercihleri); (2) Claude (yönetim, kod, denetim, test, yayın); (3) dış yardımcılar: ChatGPT, Gemini, Claude Code **gamedev** eklentisi (three.js, Phaser, Unity, Unreal, Godot, oyun hissi, arayüz, ses, kayıt, Steam/itch tarifleri) ve benzerleri. Yardımcı taslak ve genel bilgi verir, karar evrenindir; çelişkide **bizim kuralımız geçer**. Akış: evren → yardımcı taslak → Claude denetler → ürüne girer → lisans kaydı. Yeni dış yardımcı eklenmeden önce Claude içini okur (kanca, MCP, kendiliğinden çalışan betik, lisans); ücretli abonelik açılmaz. Tek kaynak: emreanduv/emreanduv-tamga-yolu `evren/HUKUK.md` 15. madde.

### Fiyat kuralı (Emre'nin kuralı, 30 Kasım 2026)
Yaşam Rehberi ve Nutuk Salonu hariç her ürünün fiyatı **1,99 $**'dır: mağazadan ücretsiz indirilir, oyun içinde tek seferlik **Tam Sürüm** (1,99 $) ile açılır. Raporlarda, mesajlarda ve notlarda "fiyat 0" ya da "ücretsiz oyun" denmez; "1,99 $ (ücretsiz indirme + oyun içinde Tam Sürüm)" yazılır. Yaşam Rehberi ve Nutuk Salonu tamamen ücretsizdir, Tam Sürüm kilidi yoktur. **Sorulmaz, standarttır (Emre, 7 Aralık 2026):** mevcut her oyunda ve yeni gelecek her oyunda Tam Sürüm ilk derlemeden itibaren kurulur; Emre'ye ayrıca sorulmaz. Tek kaynak: emreanduv/emreanduv-tamga-yolu `ortak/tam-surum.js` (`TamSurum.kur({...})`, bölüm sınırında `TamSurum.ac(...)`; ana menüde ★ Tam Sürüm, Ayarlar'da satın al + Satın alımı geri yükle kendiliğinden eklenir). App Store ürünü kaptan-mecit `asc-iap.yml` ile (ürün kimliği `<paket>.tamsurum`).

### 38 kuralı: ilk 38 bölüm ücretsiz (Emre'nin kuralı, 19 Aralık 2026; mevcut ve gelecekteki bütün oyun ve uygulamalar)
Emre, 19 Aralık 2026: aynı gün önce 23 olarak konan sınır 38'e çevrildi. Tam Sürüm kilidinin yeri budur (eski "ilk bölüm sonuna kadar" ve oyuna özel sınırların yerine geçer). Evren kitabı 15. bölüm, Gelişim Defteri G146.
- **Yeni oyuncu:** ilk 38 bölüm (sefer, maç, gece; oyun neyi sayıyorsa) ücretsiz; 38. bölüm bitince bölüm sonunda kibar Tam Sürüm ekranı ("{n} bölüm ücretsizdi, hepsini bitirdin"); ilerleme kayıtlı kalır.
- **38'i geçmiş, satın almamış eski oyuncu:** bulunduğu yerin üstündeki ilk 38 katında durur: 40. bölümdeki 76'da (38 × 2), 80'deki 114'te, 120'deki 152'de. Formül `sinir = 38 * max(1, ceil(h / 38))` (h = ulaşılan en yüksek bölüm); sınır bir kez hesaplanıp kayda yazılır (`sinir38`), sonra büyümez; kısa süre yazılmış eski `sinir23` kaydı kullanılmaz, sınır 38'e göre yeniden hesaplanır.
- Ortak çekirdek: emreanduv/emreanduv-tamga-yolu `ortak/tam-surum.js` → `TamSurum.kilitVar(n, h)` ve `TamSurum.sinir(h)`; kendi kilidi olan oyun aynı formülü kullanır. Mağaza ve oyun içi metinler "ilk 38 bölüm ücretsiz" der. Fiyat değişmez: 1,99 $ (ücretsiz indirme + oyun içinde Tam Sürüm). Yaşam Rehberi ve Nutuk Salonu tamamen ücretsizdir.


### Ses ve his katmanı (Emre'nin kuralı, 9 Aralık 2026; bütün oyun ve uygulamalar)
Dönen Sofra'ya tahta, kaşık, tabak, yemek, para sesi ve şefin sesi; Malazgirt Akıncıları'na altın sesi, destan havasında müzik, kılıç çarpışması ve ekran sarsıntısı girince iki oyun "bambaşka bir boyuta" geçti. Ses ve his görselle eşit ağırlıktadır; sonradan eklenen süs değildir, ilk oynanabilir sürümde vardır. Gelişim Defteri G127.
- **Her eyleme dünyasının malzemesinden gerçek kayıt (foley):** sofrada tabak, çatal, kasa; savaşta kılıç, ok, at, kalkan; tırda hava freni, zincir; uygulamada sayfa, kalem, tespih. Sentez bip yalnız yedektir. Her eyleme en az iki kayıt, perde ±%6; aynı ses art arda aynı çalmaz.
- **Ödül sesi:** para, altın, yıldız toplanırken tatmin edici, kısa, parlak bir kayıt; büyük ödülde (kasa, sandık, zafer) daha dolgun bir katman.
- **Ortam sesi:** sahnenin sürekli dokusu (lokanta uğultusu, ordugâh, rüzgâr, liman, kuş) döngüde, yumuşak açılış ve kapanışla. Sessiz sahne bırakılmaz.
- **Müzik:** sahnenin ruhuna göre (destan için kopuz, mehter, orta çağ havası; lokanta için piyano; yol için Mr. Anduv! FM). Emre'nin kendi şarkıları önce, sonra lisansı belli kaynak (CC0, CC BY). Menüde ve oyunda ayrı parça; konuşma çalarken müzik kısılır.
- **Konuşma:** kısa, karakterli replikler (karşılama, teşekkür, uyarı, zafer) Emre'nin kendi ses klonuyla (ElevenLabs), TR ve EN. Seyrek çalar (en az 4–5 sn arayla), marka adı söylenmez.
- **His (oyunlarda):** vuruşta ekran sarsıntısı ve kısa vuruş duraklaması (`his.js`), önemli anda titreşim (`titresim.js`), ödülde küçük parıltı. "Hareketi azalt" ayarına uyar.
- **Ayarlar:** Ses efektleri, Müzik, Konuşmalar ayrı ayrı açılıp kapanır (sürgü ya da aç/kapa); ses koruyucu (G90) ile arka plandan dönüşte hepsi geri gelir.
- **Karışım:** kayıtlar loudnorm ile eşitlenir, iPhone'da çalan biçimde (.m4a/.mp3); aynı anda en çok 14 ses; ortak çekirdek `ortak/ornek-ses.js` (G120).
- **Lisans:** her kaydın kaynağı `sesler/LISANSLAR-SES.md`'de ve Yardım → "Lisanslar ve kaynaklar"da. Kaynaksız ses girmez.
- **Denetim:** yayından önce oyun baştan sona oynanır ve "sessiz kalan eylem" listesi çıkarılır; boş kalan eylem kalmaz. Örnek uygulamalar: emreanduv/donen-sofra `www/index.html` (`sfx`, `ortam`, `vox`, `musik`), emreanduv/malazgirt-akincilari.

### Ses ayarları: Müzik / Ses efektleri / Konuşmalar ayrı ayrı (Emre'nin kuralı, 19 Aralık 2026; bütün oyun ve uygulamalar, mevcut ve yeni)
Emre: "bütün oyun ve uygulamalarımızda ayarlara müzik aç kapa, efekt aç kapa, konuşma aç kapa mutlaka olsun… oyun oynarken Spotify dinlemek isteyen ayarlardan müziği kapatır, arkadan Spotify dinler." Kaynak: Malazgirt güncellemesinden sonra arka fon müziği çalmaz oldu (dış müziği kendiliğinden sezme yanlış "Spotify çalıyor" deyip takılıyordu). Gelişim Defteri G150.
- **Ayarlar'da üç ayrı aç/kapa:** Müzik, Ses efektleri, Konuşmalar (oyunda olmayan satır çıkmaz). Molada da erişilir. Seçim cihazda kalır; "Verilerimi sil" varsayılana (hepsi açık) döndürür.
- **Müzik kapalı = yalnız oyunun müziği susar** (açılış teması, fon müziği, kendiliğinden açılan Mr. Anduv! FM); efektler ve konuşmalar çalmaya devam eder, oyuncu Spotify'ı dinler. Oyuncunun elle açtığı radyo çalar.
- **Tek kaynak:** emreanduv/emreanduv-tamga-yolu `ortak/ses-ayar.js` (`SesAyar.kur({ayarSatiri, konusma, muzik, efekt, dil})`, `SesAyar.muzik()/efekt()/konusma()`), `ses-kurtarici.js`'ten hemen sonra yüklenir; birebir kopyalanır. `ornek-ses.js` v3 ve `mranduv-fm.js` v2.4 kendiliğinden uyar. Oyunun kendi ses motoru müzik notalarını `SesAyar.muzik()`, efektleri `SesAyar.efekt()`, replikleri `SesAyar.konusma()` ile sınar.
- **Dış müziği kendiliğinden sezme varsayılan değil:** `ses-kurtarici.js` v6'da ayar 'el'; iOS yerel kabuğu yalnız `secondaryAudioShouldBeSilencedHint` bildirir. Oyun müziğini yalnız oyuncunun Müzik ayarı susturur.
- **Denetim:** yayın öncesi kontrol `ses-ayar.js`'in yüklendiğini arar; telefonda Ayarlar'da üç satır görünür, Müzik Kapalı'da fon müziği susar, efektler çalar.

### Grafik ayarı: Otomatik / Düşük / Orta / Yüksek (Emre'nin kuralı, 21 Aralık 2026; bütün oyun ve uygulamalar, mevcut ve yeni)
Emre: "nasıl ki müzik aç kapa efekt aç kapa gibi seçenekler eklediysek mevcut ve gelecekteki tüm oyun ve uygulamalarımıza grafik düşük orta yüksek ve otomatik seçeneklerini de eklemeliyiz mutlaka." G150'nin (ses ayarları) görüntü karşılığıdır. Gelişim Defteri G152.
- **Ayarlar'da Grafik satırı:** Otomatik / Düşük / Orta / Yüksek. Varsayılan Otomatik; satırda seçilen kademe de görünür ("Otomatik (Orta)"). Seçim cihazda kalır; "Verilerimi sil" Otomatik'e döndürür.
- **Otomatik:** cihaza bakar (ekran kartı, çekirdek, bellek, telefon/masaüstü: masaüstü Yüksek, iPhone Orta, yazılımla çizim Düşük); oyun sırasında iki kez üst üste 3 sn 40 FPS altına düşerse bir kademe iner (7 gün hatırlanır).
- **Tek kaynak:** emreanduv/emreanduv-tamga-yolu `ortak/grafik-ayar.js` (`GrafikAyar.kur({dil, kendiliginden})`, `seviye()`, `secim()`, `ayarla(v)`, `dongu()`, `etiket()`, `deger()`, `profil()`, `threeBagla(renderer)`, olay `mranduv-grafik`), `ses-ayar.js`'ten hemen sonra yüklenir; birebir kopyalanır, yayma `ortak/grafik-ayar-yay.py`.
- **Kendiliğinden işleyen kollar:** piksel oranı sınırı (Düşük 1,5, Orta 2, Yüksek cihazın kendisi), `<html class="grafik-dusuk|orta|yuksek">` (Düşük'te bulanık cam kapanır), Düşük'te 2B tuvalde gölge ve bulanıklık kapanır. Oyun kendi kollarını `profil()` ile ayarlar (gölge, parçacık, efekt, görüş uzaklığı); 3B oyunlarda gölge haritası ve çözünürlük (Kervan Yolu `www/js/grafik.js`, KM3 `ana.gd` `grafik_uygula`).
- **Satır yeri:** oyunun kendi Ayarlar ekranı varsa satır orada, oyunun çizgisinde (`kendiliginden:false`); yoksa ortak çekirdek satırı ses satırlarının hemen altına kendisi ekler.
- **Denetim:** yayın öncesi kontrol `grafik-ayar.js`'in yüklendiğini arar; telefonda (390×844, 844×390) Ayarlar'da Grafik satırı görünür, dokununca kademe değişir, oyun takılmadan uyar.

### Mola ve ana menüye dönüş (Emre'nin kuralı, 9 Aralık 2026; bütün oyun ve uygulamalar, mevcut ve yeni)
Emre: "pause düğmesiz, ana sayfaya dön düğmesiz piyasaya çıkmayalım." Bu evrenin pazarlık edilmeyen kurallarındandır; eksik olan derleme mağazaya gitmez. Gelişim Defteri G128, evren kitabı 11. bölüm.
- **Mola düğmesi:** oyun sırasında ekranda her zaman görünür (iki dik çubuk CSS ile ya da `❚❚`; iOS emojiye çevirmesin). Klavyede Esc / P, oyun kolunda Start, klasik kumandada MENÜ aynı molayı açar.
- **Molada her şey durur:** oyun zamanı, sayaçlar, düşmanlar, misafir sabrı, bant, araç; dokunuşlar oyuna geçmez. Duvar saatiyle (`performance.now()`) işleyen sayaçlar molada kaydırılır, dönüşte kalan süre eksilmemiş olur.
- **Mola ekranı:** Devam et (öne çıkan), Ana menü (önce kaydedilir; kayıp olacaksa iki dokunuşla onay), Nasıl Oynanır ve Ayarlar, ses düğmeleri (Müzik / Efektler / Konuşmalar). Ana menüde "Kaldığın yerden devam et".
- **Arka plana gidince kendiliğinden mola:** bildirim, arama, kilit ekranı, başka uygulama (`visibilitychange`; Godot'ta `NOTIFICATION_APPLICATION_FOCUS_OUT/PAUSED`). Oyuncu döndüğünde oyunu mola ekranında bulur, kaybetmiş olmaz.
- **Uygulamalarda karşılığı:** her ekrandan tek dokunuşla ana sayfaya dönüş (alt sekme ya da geri düğmesi); ses ya da okuma oynatan ekranda durdur düğmesi.
- **Denetim:** telefon ölçüsünde (390×844 ve 844×390) mola düğmesi görünüyor mu; molada 10 sn bekle, hiçbir sayaç ilerlemiyor mu; `document.hidden` taklidi + `visibilitychange` ile mola ekranı açılıyor mu; Ana menü kaydedip dönüyor mu. Cihazda: oyna, bildirime bak, dön.
- Örnekler: Dönen Sofra `www/index.html` (`mola`, `molaYaz`, `#pau`), Kurt Yolu `src/rehber.js` `mola` + `src/kumanda.js`, Tamga Yolu `src/menuler.js` START → ANA MENÜ.

### Ses koruyucu (Emre'nin kuralı, 22 Kasım 2026; bütün oyun ve uygulamalar)
Uygulama arka plana gidip geri gelince ses kaybolmaz. Ortak dosya emreanduv/kervan-yolu `www/ses-kurtarici.js` (v3), iOS `SesKoruyucu`, Android `onResume`. Gelişim Defteri G90.
- **Kesin kural (Emre, 9 Aralık 2026):** Oyunu oynarken durdurup WhatsApp bildirimine bakmak, yanıtlamak, arama açmak ya da kilit ekranına gidip dönmek **müziği, ortam sesini, efektleri ve konuşmaları** hiçbir zaman götürmez. Bu, evrenin pazarlık edilmeyen kurallarındandır: tutmayan derleme mağazaya gitmez. Denetim: emreanduv/kervan-yolu `araclar/testler/ses-donus-denetimi.py <www> [dil] [başlat düğmesi]` (sayfayı gizler, ses motorlarını askıya alır, 8 sn sonra döner; bütün motorlar çalışmalı, duran müzik yeniden çalmalı). Yerel kabuk ayrıca her TestFlight/kapalı test derlemesinde cihazda denenir: oyna → bildirimi aç, yanıtla → oyuna dön → ses var mı. Oyun kendi ses motorunu yeniden kuruyorsa müzik ve ortam döngüleri de yeniden bağlanır (örnek: Dönen Sofra `musik()`/`ortam()` aralıklı yeniden bağlama).

### Google Play dahili testçi (Emre'nin kuralı, 10 Aralık 2026; bütün oyun ve uygulamalar)
Her oyun/uygulamada Emre (`emreanduvart@gmail.com`) Google Play'de varsayılan **dahili testçi**dir: Play Console → Test edin ve yayınlayın → Dahili test → Test kullanıcıları'nda **"Mr. Anduv! Testçiler"** e-posta listesi (Emre + aile testçileri) işaretli olur ve kaydedilir. Liste hesap düzeyindedir, bütün uygulamalarda ortaktır; yeni uygulama Play Console'da açılınca ilk işte işaretlenir. TestFlight'taki "Mr. Anduv! İç Test" kuralının Play karşılığıdır. (10 Aralık 2026: Play'deki 12 uygulamanın hepsinde işaretli.)

### Mağazada her zaman en son güncel sürüm (Emre'nin kuralı, 10 Aralık 2026; bütün oyun ve uygulamalar)
Emre: "mağazada her zaman en son güncel sürüm olur." Oyuncu App Store'da ve Google Play'de her zaman `main`'deki en son sürümü bulur; repoda bekleyip mağazaya gitmeyen iyileştirme bırakılmaz. Gelişim Defteri G135, evren kitabı 12. bölüm.
- **Biten sürüm iki mağazaya birden gider:** `main`'e sürüm numarasını yükselten her birleştirmeden sonra aynı gün iOS ve Android derlemesi alınır; App Store'a (TestFlight → incelemeye gönder) ve Google Play'e (ürünün en ileri kanalı: üretim varsa üretim, yoksa kapalı/dahili test) gönderilir. Bir mağazaya gidip ötekine gitmeyen sürüm olmaz ("Tek isim, tek gelişim").
- **İncelemedeki sürüme dokunulmaz:** bir mağazada sürüm incelemedeyse oraya yeni sürüm gönderilmez; yeni işler birikir, onay gelince birikmiş en son sürüm hemen gönderilir ("Yayın sırası"). Öbür mağaza beklemez.
- **Reddedilen sürüm:** ret gerekçesi aynı gün okunur, düzeltilir, yeni derleme numarasıyla yeniden gönderilir; ret yüzünden mağazada eski sürüm kalıcı olmaz.
- **Yeni ürün:** App Store'a ilk başvurular tek tek yapılır (4.3 spam kuralı); bu kural yayındaki ve başvurusu yapılmış ürünlerin güncel tutulması içindir.
- **Kayıt:** yayınlanınca `store/SON-SURUM` güncellenir. Bütün ürünlerin repo sürümü ↔ App Store ↔ Google Play durumu tek tabloda: emreanduv/emreanduv-tamga-yolu `evren/MAGAZA-DURUM.md`. Bu üründe işe başlarken o tablodaki satırına bakılır; mağaza geride kalmışsa önce o kapatılır.
- Gönderimi Claude yürütür ("Onaydan sonra Emre'ye iş kalmaz"); yasal beyan (App Privacy, içerik derecelendirme), ödeme, şifre ve kimlik doğrulama kilidi Emre'nindir.

### Ortak çalışma: ChatGPT + Claude (Emre'nin kuralı, 13 Aralık 2026; bütün oyun, uygulama ve projeler)
ChatGPT ve Claude, Mr. Anduv! Studio'nun ortak geliştirme ekibidir; GitHub ortak hafıza ve koordinasyon merkezidir. Tam protokol: emreanduv/mranduv-studio `AGENTS.md`; bu deponun kökündeki `AGENTS.md` özetidir ve ChatGPT'nin okuduğu dosyadır.
- Her işe başlamadan önce bu deponun `main`'i, ilgili dalları, açık PR'ları, Issue'ları ve son PR yorumları okunur; ChatGPT'nin son geliştirmeleri kontrol edilir.
- Görev Issue'da sahiplenilir (`Sorumlu: Claude` / `Sorumlu: ChatGPT`); iş `claude/<konu>` ya da `chatgpt/<konu>` dalında, güncel `main`'den yapılır.
- Öbür ajanın kodu sessizce ezilmez; hata bulunursa düzeltme ayrı commit olarak eklenir ve PR'a yazılır. İnceleme bu dosyadaki denetimlerle yapılır, çıktısı PR'a yazılır.
- `main`'e birleştirme, mağaza gönderimi ve PR kapatma Emre'nin açık onayıyla. Oturum biterken Issue/PR'a durum yazılır (dal, commit, test, kalan iş, sonraki adım).
- Bu `CLAUDE.md`'deki bütün kurallar ChatGPT için de bağlayıcıdır.
