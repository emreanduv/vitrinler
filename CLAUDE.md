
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
