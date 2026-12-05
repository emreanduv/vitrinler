# Mağaza metinleri ve formlar — kopyala / yapıştır

**Hiçbir alanda kullanma:** "al / sat önerisi", "kesin kazanç", "garanti getiri", "sinyal", "hedef fiyat önerimiz", Borsa İstanbul / KAP / SPK logoları,
"resmî uygulama" ifadesi. Apple 2.3.7 / 5.2 / 3.2.1 ve Google Play finans kuralları yüzünden ret sebebidir; SPK mevzuatına göre de yatırım danışmanlığı izni olmadan tavsiye verilemez.
Her metnin sonunda **"Yatırım tavsiyesi değildir."** bulunur.

---

## App Store Connect

| Alan | Değer |
|---|---|
| Ad (en çok 30) | `Borsa Vitrini: BIST Haberleri` |
| Alt başlık (en çok 30) | `Hisse, endeks, KAP ve analiz` |
| Paket kimliği (Bundle ID) | `com.anduv.borsaakisi` |
| SKU | `borsaakisi-ios-1` |
| Birincil kategori | Finans |
| İkincil kategori | Haberler (isteğe bağlı) |
| Fiyat | Ücretsiz |
| Gizlilik politikası adresi | `https://SUNUCU-ADRESIN/gizlilik.html` |
| Destek adresi | `https://SUNUCU-ADRESIN/gizlilik.html#destek` |
| Telif (Copyright) | `2026 Emre …` (adın soyadın) |

**Tanıtım metni (en çok 170):**
BIST hisseleri, endeksler, döviz ve altın; KAP bildirimleri, resmî kurum duyuruları ve uzman analizleri — eski menajerlik oyunlarının tadında, tek ekranda.

**Anahtar kelimeler (en çok 100, virgülle, boşluksuz):**
`borsa,bist,hisse,bist100,kap,endeks,dolar,altın,piyasa,ekonomi,analiz,haber,spk,tcmb`

**Açıklama:**
```
Borsa Vitrini, Borsa İstanbul'u eski menajerlik oyunlarının ekranı tadında takip etmen için tasarlandı.

PİYASA
• Borsa İstanbul'da işlem gören tüm paylar; BIST 100, BIST 50, BIST 30 ve Banka endeksi
• Dolar, euro, sterlin, gram ve ons altın, gümüş, Brent petrol
• Günlük grafik, gün aralığı, 1 aylık değişim ve son 5 günün formu
• Seans durumu: açılışa ve kapanışa geri sayım

BORSA LİGİ
• Günün yükselenleri, düşenleri ve hacim liderleri
• Sektör tablosu

🇹🇷 KURUMLAR VE KAP
• KAP bildirimleri, SPK, BDDK, TCMB, TÜİK, Borsa İstanbul, Türkiye Varlık Fonu ve Türk Eximbank duyuruları öne çıkarılır

ANALİZLER VE HABERLER
• Uzman analizleri, aracı kurum raporları ve piyasa haberleri; içeriğin tamamı yayıncının kendi sitesinde açılır

TAKİP
• Hisselerini yıldızla, tek sekmede topla (yalnız cihazında saklanır)

Üyelik yok, reklam yok, kişisel veri toplanmaz. Alım-satım yapılmaz, aracı kurum hesabı bağlanmaz.

Fiyatlar gecikmeli olabilir. Borsa Vitrini bağımsız bir bilgi uygulamasıdır; Borsa İstanbul, SPK, KAP ya da herhangi bir aracı kurumla bağlantısı yoktur. Yatırım tavsiyesi değildir.
```
> Uygulamada olmayan özelliği yazma (ör. anlık veri, bildirim, portföy) — Apple 2.3.1 ret sebebi.

**Yaş derecelendirmesi formu:** her soruya *Yok / None*. "Kumar": **Yok**. "Sınırsız web erişimi": **Hayır** (haberler dış tarayıcıda açılır). Sonuç: 4+. (İstersen 17+ seçebilirsin; finans uygulamaları için zorunlu değil.)

**App Privacy (Uygulama gizliliği):** "Do you or your third-party partners collect data from this app?" → **No, we do not collect data from this app.** Etiket: *Data Not Collected*.

**Export compliance (şifreleme):** kur.sh, Info.plist'e `ITSAppUsesNonExemptEncryption = NO` yazar.

**İnceleme notu (App Review Information → Notes):**
```
Borsa Vitrini is a read-only market information app for Borsa Istanbul (Turkish stock exchange). No login is required.
"Piyasa" shows delayed stock and index prices, FX and gold. "Analizler" shows headlines from Turkish financial publishers and official institutions (KAP, CMB, central bank); links open on the publisher's site. "Lig" ranks daily gainers/losers, "Takip" is an on-device watchlist.
The app does not offer trading, brokerage, investment advice, crypto exchange, loans or any financial transactions. Every screen shows "Yatırım tavsiyesi değildir" (not investment advice).
```

---

## Google Play Console

| Alan | Değer |
|---|---|
| Uygulama adı (en çok 30) | `Borsa Vitrini: BIST Haberleri` |
| Paket adı | `com.anduv.borsaakisi` |
| Uygulama / oyun | Uygulama |
| Ücretli / ücretsiz | Ücretsiz |
| Kategori | Finans |
| Gizlilik politikası | `https://SUNUCU-ADRESIN/gizlilik.html` |
| E-posta | destek e-postan |

**Kısa açıklama (en çok 80):**
`BIST hisseleri, endeksler, KAP ve uzman analizleri — menajerlik oyunu tadında.`

**Tam açıklama:** App Store açıklamasının aynısı.

**Grafikler:** ikon 512×512 (`magaza/assets/icon-only.png`'den küçültülür), öne çıkan görsel 1024×500, en az 2 telefon ekran görüntüsü.

**Uygulama içeriği formları:**
- *Reklam:* Reklam içermiyor.
- *Uygulama erişimi:* Tüm işlevler kısıtlama olmadan kullanılabilir.
- *İçerik derecelendirmesi (IARC):* "Diğer tüm uygulama türleri"; şiddet, kumar, kullanıcı etkileşimi soruları **Hayır**.
- *Hedef kitle:* 18+ (finans içeriği; çocuklara yönelik değil).
- *Veri güvenliği:* "Uygulamanız gerekli kullanıcı veri türlerinden herhangi birini topluyor veya paylaşıyor mu?" → **Hayır**. Aktarılan veriler şifreleniyor → **Evet**.
- ***Finansal özellikler beyanı*** (zorunlu): "Uygulamanız aşağıdaki finansal ürün ve hizmetlerden herhangi birini sunuyor mu?" → yalnız **"Finansal bilgi / haber / piyasa verisi"** benzeri seçenek varsa onu seç; *yatırım hizmeti, alım-satım, kredi, kripto borsası, ödeme* seçeneklerinin **hiçbirini işaretleme**. Uygulama bunları sunmuyor.
- *Haber uygulaması mı?* → **Hayır** (birincil işlev piyasa verisi; haberler bağlantı olarak gösteriliyor).
- *Devlet uygulaması / sağlık:* Hayır.

---

## Ekran görüntüleri

| Mağaza | Gerekli boyut |
|---|---|
| App Store (iPhone 6,9") | 1320×2868 (dikey) — en az 1 adet, en çok 10 |
| App Store (iPad) | Yalnız iPad desteği açıksa gerekir; istemiyorsan Xcode'da *Supported Destinations*'tan iPad'i kaldır. |
| Google Play (telefon) | 1080×1920 ya da 1080×2400 — en az 2 adet |

Çekmek için: Xcode → iPhone 17 Pro Max simülatörü → uygulamayı aç → ⌘S. Seans açıkken çek (hafta içi 10:00–18:00). DEMO yazan ekran **kullanma**.
