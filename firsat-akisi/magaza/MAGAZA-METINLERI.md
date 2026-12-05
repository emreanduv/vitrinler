# Mağaza metinleri ve formlar — kopyala / yapıştır

**Hiçbir alanda kullanma:** mağaza, banka ya da marka **logoları ve adları ikon/ekran görüntüsü başlığında**, "resmî uygulama", "en ucuz garantisi", "%100 indirim", "bedava ürün kazan", çekiliş/ödül vaadi.
Apple 2.3.7 / 4.1 / 5.2 ve Google Play "Taklit" + "Fikrî mülkiyet" kuralları yüzünden ret sebebidir. Mağaza adları uygulama içinde bilgi amaçlı geçebilir; ikon ve ekran görüntüsü başlıklarında geçmez.
Her açıklamanın sonunda **"Fiyat ve koşullar mağazada değişebilir."** bulunur.

---

## App Store Connect

| Alan | Değer |
|---|---|
| Ad (en çok 30) | `Fırsat Akışı: Kampanyalar` |
| Alt başlık (en çok 30) | `İndirim, katalog, yerli vitrin` |
| Paket kimliği (Bundle ID) | `com.anduv.firsatakisi` |
| SKU | `firsatakisi-ios-1` |
| Birincil kategori | Alışveriş (Shopping) |
| İkincil kategori | Yaşam Tarzı (isteğe bağlı) |
| Fiyat | Ücretsiz |
| Gizlilik politikası adresi | `https://SUNUCU-ADRESIN/gizlilik.html` |
| Destek adresi | `https://SUNUCU-ADRESIN/gizlilik.html#destek` |
| Telif (Copyright) | `2026 Emre …` (adın soyadın) |

**Tanıtım metni (en çok 170):**
Market katalogları, banka ve kart kampanyaları, yerli markaların indirimleri — tarihli, koşullu, kaynağıyla; eski menajerlik oyunlarının tadında tek ekranda.

**Anahtar kelimeler (en çok 100, virgülle, boşluksuz):**
`kampanya,indirim,katalog,aktüel,fırsat,kupon,yerli,troy,market,kart,banka,alışveriş,son gün`

**Açıklama:**
```
Fırsat Akışı, Türkiye'deki kampanya ve indirimleri eski menajerlik oyunlarının ekranı tadında takip etmen için tasarlandı.

KAMPANYALAR
• Market katalogları ve aktüel ürünler; zincirler, kooperatif marketler ve bölgesel marketler
• Teknoloji, giyim, ev, kişisel bakım, çocuk, seyahat, yeme-içme, dijital platform ve operatör kampanyaları
• Banka ve kart kampanyaları: hangi kartla geçerli olduğu, alt limit ve en fazla kazanç

🇹🇷 YERLİ VİTRİN
• Yerli ve milli markaların, TROY gibi yerli ödeme sistemlerinin kampanyaları öne çıkarılır

TAKVİM
• Bitiş tarihi, kalan gün ve "son gün" uyarısı; bitmiş kampanyalar kendiliğinden düşer
• Takvime ekle ve paylaşım metni

CÜZDANIM
• Sahip olduğun kartları seç, sana uygun kampanyaları gör (seçimin yalnız cihazında saklanır)

Üyelik yok, reklam yok, kişisel veri toplanmaz. Uygulama üzerinden alışveriş ya da ödeme yapılmaz; bağlantılar mağazanın kendi sitesinde açılır.

Fırsat Akışı bağımsız bir bilgi uygulamasıdır; gösterilen mağaza, banka ve markalarla bağlantısı yoktur. Fiyat ve koşullar mağazada değişebilir.
```
> Uygulamada olmayan özelliği yazma (ör. bildirim, fiyat alarmı) — Apple 2.3.1 ret sebebi. Bildirim eklenince açıklamaya eklenir.

**Yaş derecelendirmesi formu:** her soruya *Yok / None*. "Kumar / çekiliş": **Yok**. "Sınırsız web erişimi": **Hayır** (bağlantılar dış tarayıcıda açılır). Sonuç: 4+.

**App Privacy (Uygulama gizliliği):** "Do you or your third-party partners collect data from this app?" → **No, we do not collect data from this app.** Etiket: *Data Not Collected*.

**Export compliance (şifreleme):** kur.sh, Info.plist'e `ITSAppUsesNonExemptEncryption = NO` yazar.

**İnceleme notu (App Review Information → Notes):**
```
Fırsat Akışı is a read-only shopping-deals information app for Türkiye. No login is required.
It lists public campaigns of retailers, supermarket catalogs, banks and card programs with dates, conditions and the source; links open on the retailer's own website. "Cüzdanım" lets users mark the cards they own (stored on device only) to highlight matching campaigns.
The app does not sell anything, take payments, ask for card numbers, run lotteries or earn affiliate commission. It is not affiliated with the retailers or brands shown and uses no brand logos.
Native features: on-device saved campaigns and card matching, add-to-calendar for campaign end dates, share sheet for campaign summaries.
```

---

## Google Play Console

| Alan | Değer |
|---|---|
| Uygulama adı (en çok 30) | `Fırsat Akışı: Kampanyalar` |
| Paket adı | `com.anduv.firsatakisi` |
| Uygulama / oyun | Uygulama |
| Ücretli / ücretsiz | Ücretsiz |
| Kategori | Alışveriş |
| Gizlilik politikası | `https://SUNUCU-ADRESIN/gizlilik.html` |
| E-posta | destek e-postan |

**Kısa açıklama (en çok 80):**
`Market katalogları, kart kampanyaları ve yerli markaların indirimleri tek ekranda.`

**Tam açıklama:** App Store açıklamasının aynısı.

**Grafikler:** ikon 512×512 (`icon-512.png` hazır), öne çıkan görsel 1024×500, en az 2 telefon ekran görüntüsü.

**Uygulama içeriği formları:**
- *Reklam:* Reklam içermiyor.
- *Uygulama erişimi:* Tüm işlevler kısıtlama olmadan kullanılabilir.
- *İçerik derecelendirmesi (IARC):* "Diğer tüm uygulama türleri"; şiddet, kumar, kullanıcı etkileşimi soruları **Hayır**.
- *Hedef kitle:* 18+ ya da 13+ (banka/kart kampanyaları içerdiği için 18+ önerilir; çocuklara yönelik değil).
- *Veri güvenliği:* "Uygulamanız gerekli kullanıcı veri türlerinden herhangi birini topluyor veya paylaşıyor mu?" → **Hayır**. Aktarılan veriler şifreleniyor → **Evet**.
- *Finansal özellikler beyanı* (çıkarsa): uygulama ödeme, kredi, yatırım ya da kripto hizmeti **sunmuyor** → hiçbirini işaretleme; yalnız bilgi amaçlı banka kampanyası gösteriliyor.
- *Haber uygulaması mı?* → **Hayır**.

---

## Ekran görüntüleri

| Mağaza | Gerekli boyut |
|---|---|
| App Store (iPhone 6,9") | 1320×2868 (dikey) — en az 1 adet, en çok 10 |
| App Store (iPad) | Yalnız iPad desteği açıksa gerekir; istemiyorsan Xcode'da *Supported Destinations*'tan iPad'i kaldır. |
| Google Play (telefon) | 1080×1920 ya da 1080×2400 — en az 2 adet |

Çekmek için: Xcode → iPhone 17 Pro Max simülatörü → uygulamayı aç → ⌘S. Ekran görüntüsünde mağaza logosu görünmemeli (uygulama logo kullanmıyor; yalnız Fıstık ve adlar).
Hızlı taslak için dikey yayın ekranı da işe yarar: `http://127.0.0.1:8765/?katman=dikey` (1080×1920).
