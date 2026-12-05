# Mağaza metinleri ve formlar — kopyala / yapıştır

Kulüp adı, lig sponsoru adı ("Trendyol"), arma ve bahis kelimeleri (iddaa, Misli, oran, kupon) **hiçbir alanda kullanılmaz**:
Apple 2.3.7 / 5.2 ve Google Play'in marka ve kumar kuralları yüzünden ret sebebidir.

---

## App Store Connect

| Alan | Değer |
|---|---|
| Ad (en çok 30) | `Futbol Vitrini: Canlı Skor` |
| Alt başlık (en çok 30) | `Maç merkezi, fikstür, puan` |
| Paket kimliği (Bundle ID) | `com.anduv.futbolakisi` |
| SKU | `futbolakisi-ios-1` |
| Birincil kategori | Spor |
| İkincil kategori | Haberler (isteğe bağlı) |
| Fiyat | Ücretsiz |
| Gizlilik politikası adresi | `https://SUNUCU-ADRESIN/gizlilik.html` |
| Destek adresi | `https://SUNUCU-ADRESIN/gizlilik.html#destek` |
| Telif (Copyright) | `2026 Emre …` (adın soyadın) |

**Tanıtım metni (en çok 170):**
Canlı skorlar, dakika dakika maç anlatımı, puan durumu ve gol krallığı — eski menajerlik oyunlarının tadında, tek ekranda.

**Anahtar kelimeler (en çok 100, virgülle, boşluksuz):**
`canlı skor,futbol,maç,süper lig,fikstür,puan durumu,gol,avrupa,basketbol,euroleague,nba,milli takım`

**Açıklama:**
```
Futbol Vitrini, futbolu eski menajerlik oyunlarının maç ekranı tadında takip etmen için tasarlandı.

CANLI MAÇ MERKEZİ
• Canlı skorlar; öne çıkan maçlarda dakika dakika anlatım: goller, kartlar, oyuncu değişiklikleri
• İlk 11'ler ve dizilişler
• Maç istatistikleri: topla oynama, şut, korner, faul
• Takımlarının maçlarında gol olduğunda ekranda gol uyarısı

LİGLER VE KUPALAR
• Türkiye: Süper Lig
• Avrupa kupaları: Şampiyonlar Ligi, Avrupa Ligi, Konferans Ligi
• İngiltere, İspanya, İtalya, Almanya ve Fransa'nın birinci ve ikinci ligleri ile kupaları
• Hollanda, Portekiz, Belçika, İskoçya ve dünyanın onlarca birinci ligi
• Milli takımlar: Dünya Kupası, EURO, elemeler, Uluslar Ligi, hazırlık maçları
• Basketbol: EuroLeague ve NBA

PUAN DURUMU VE İSTATİSTİK
• Tüm liglerin güncel puan tabloları, form durumu (G-B-M)
• Gol ve asist krallığı

TAKIMLARIM
• Takımlarını yıldızla, maçları ve haberleri tek sekmede topla

GÜNDEM
• Güvenilir spor yayıncılarından futbol ve basketbol başlıkları; haberin tamamı yayıncının kendi sitesinde açılır

Üyelik yok, reklam yok, kişisel veri toplanmaz.

Futbol Vitrini bağımsız bir bilgi uygulamasıdır; hiçbir kulüp, lig, federasyon ya da bahis kuruluşuyla bağlantısı yoktur. Bahis oranı göstermez.
```
> Not: Türkiye Kupası, 1. Lig, BSL ve Filenin Sultanları canlı skorları lisanslı sağlayıcı bağlanınca açıklamaya eklenir. Uygulamada olmayan özelliği yazma — Apple 2.3.1 ret sebebi.

**Yaş derecelendirmesi formu:** her soruya *Yok / None*. "Kumar / Simulated Gambling": **Yok**. "Sınırsız web erişimi": **Hayır** (haberler dış tarayıcıda açılır). Sonuç: 4+.

**App Privacy (Uygulama gizliliği):** "Do you or your third-party partners collect data from this app?" → **No, we do not collect data from this app.** Etiket: *Data Not Collected*.

**Export compliance (şifreleme):** kur.sh, Info.plist'e `ITSAppUsesNonExemptEncryption = NO` yazar; yalnız HTTPS kullanılıyor, form sorulmaz.

**İnceleme notu (App Review Information → Notes):**
```
Futbol Vitrini is a live football (soccer) score centre. No login is required.
Open the "Maçlar" (Matches) tab and tap any match to see the live commentary, line-ups and statistics.
"Puan" shows league tables, "Haberler" shows headlines from Turkish sports publishers (links open on the publisher's site), "Takımlarım" lets users star teams.
The app contains no betting odds, no gambling links and no user-generated content.
```

---

## Google Play Console

| Alan | Değer |
|---|---|
| Uygulama adı (en çok 30) | `Futbol Vitrini: Canlı Skor` |
| Paket adı | `com.anduv.futbolakisi` |
| Uygulama / oyun | Uygulama |
| Ücretli / ücretsiz | Ücretsiz |
| Kategori | Spor |
| Gizlilik politikası | `https://SUNUCU-ADRESIN/gizlilik.html` |
| E-posta | destek e-postan |

**Kısa açıklama (en çok 80):**
`Canlı skor, maç anlatımı, puan durumu ve fikstür — menajerlik oyunu tadında.`

**Tam açıklama:** App Store açıklamasının aynısı.

**Grafikler:** ikon 512×512 (`magaza/assets/icon-only.png`'den küçültülür), öne çıkan görsel 1024×500, en az 2 telefon ekran görüntüsü.

**Uygulama içeriği formları:**
- *Reklam:* Reklam içermiyor.
- *Uygulama erişimi:* Tüm işlevler kısıtlama olmadan kullanılabilir.
- *İçerik derecelendirmesi (IARC):* Kategori "Referans, Haber veya Eğitim" değil → **"Diğer tüm uygulama türleri"**; şiddet, kumar, kullanıcı etkileşimi soruları **Hayır**.
- *Hedef kitle:* 13+ (çocuklara yönelik değil — "Families" kurallarına girmemek için).
- *Veri güvenliği:* "Uygulamanız gerekli kullanıcı veri türlerinden herhangi birini topluyor veya paylaşıyor mu?" → **Hayır**. Aktarılan veriler şifreleniyor → **Evet**.
- *Haber uygulaması mı?* → **Hayır** (birincil işlev canlı skor; haberler bağlantı olarak gösteriliyor).
- *Devlet uygulaması / finans / sağlık:* Hayır.

---

## Ekran görüntüleri

| Mağaza | Gerekli boyut |
|---|---|
| App Store (iPhone 6,9") | 1320×2868 (dikey) — en az 1 adet, en çok 10 |
| App Store (iPad) | Yalnız iPad desteği açıksa gerekir. kur.sh iPhone + iPad üretir; iPad istemiyorsan Xcode'da *Supported Destinations*'tan iPad'i kaldır. |
| Google Play (telefon) | 1080×1920 ya da 1080×2400 — en az 2 adet |

Çekmek için: Xcode → iPhone 17 Pro Max simülatörü → uygulamayı aç → ⌘S. Canlı maç olan bir akşam çek (Süper Lig maçı ve maç ekranı açıkken).
