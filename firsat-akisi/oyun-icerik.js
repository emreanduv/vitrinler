// Oyun üstü bant (?katman=oyun) — elle düzenlenebilir içerik.
// Satır ekle/çıkar, kaydet, OBS'te sayfayı yenile (ya da 6 saatlik otomatik tazelemeyi bekle).
window.OYUN_ICERIK = {

  // 💡 Faydalı bilgi — üst panoda her 4. kartta bir tane (sırayla). Kısa tut: tek satıra sığsın, ~95 karakter. Kapatmak: &bilgi=0
  bilgiler: [
    'Kampanyaya katılmadan önce koşulları mağazanın kendi sayfasından doğrula.',
    'Taksitli alışverişte aylık tutara değil, toplam geri ödemeye bak.',
    'Kredi kartında asgari ödeme borcu kapatmaz; kalan tutara faiz işler.',
    'Mesafeli alışverişte cayma hakkı çoğu üründe 14 gündür; iade koşulunu yine de oku.',
    '"Son günler" indirimi her zaman gerçek indirim değildir; önceki fiyata bak.',
    'Yerli marka, ürünün Türkiye\'de üretildiği anlamına gelmez; etiketteki üretim yerine bak.',
    'Kampanya stokla sınırlı olabilir; sepete atmak ürünü ayırmak demek değildir.',
    'Kargo ücretini toplam fiyata ekleyip kıyasla; ucuz görünen ürün pahalıya gelebilir.',
    'Kart kampanyalarında katılım adımını atlama: çoğu kampanya önceden kayıt ister.',
    'Borsa fiyatları gecikmelidir; ekrandaki veriler yatırım tavsiyesi değildir.',
    'Aynı ürünü iki üç mağazada karşılaştırmak çoğu zaman tek tıkla en büyük kazançtır.',
    'Bu yayın bağımsızdır; markalarla ücretli iş birliği yoktur.'
  ],

  // 📣 Üst panoda duyuru kartı — varsayılan KAPALI (artık ortadaki takip ekranı var). Açmak: &reklam=1
  reklamlar: [
    '👍 Yayını beğen, kanala abone ol — yeni yayından haberin olsun.',
    '♫ Arkada çalan müzik Mr. Anduv! imzalıdır — müzik platformlarında dinle.'
  ],

  // 🔔 Ortada ara sıra çıkan "Mr. Anduv! — şu hesaplardan takip edebilirsiniz" ekranı.
  // Sıra, yazı, renk senin: p = platform, ad = hesap, c = renk. Satır sil / ekle (Instagram, X, TikTok eklemek istersen buraya).
  hesaplar: [
    { p:'YouTube',   ad:'Mr. Anduv!', c:'#ff3b3b' },
    { p:'Instagram', ad:'Mr. Anduv!', c:'#ff5fa8' },
    { p:'TikTok',    ad:'Mr. Anduv!', c:'#3ee8e0' },
    { p:'Twitter',   ad:'Mr. Anduv!', c:'#5ab8ff' },
    { p:'Spotify',   ad:'Mr. Anduv!', c:'#1ed760' },
    { p:'Twitch',    ad:'Mr. Anduv!', c:'#b18cff' },
    { p:'Kick',      ad:'Mr. Anduv!', c:'#53fc18' }
  ],

  // Borsa İstanbul resmî tatil günleri (YYYY-AA-GG). Seans bu günlerde "kapalı" sayılır, alt bant canlı skorlara geçer.
  // Sunucu tatilleri bilmiyor; yeni yılın bayram günlerini yıl başında buraya ekle.
  tatiller: ['2026-10-29', '2027-01-01']
};
