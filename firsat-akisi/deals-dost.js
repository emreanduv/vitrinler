// Fırsat Akışı — 🤝 Dost vitrini: yayıncının tanıdıklarına ait mağazalar (şeffaflık için rozetle gösterilir)
// friend:true → kartta “🤝 DOST VİTRİNİ” rozeti, alt notta açıklama.
// paused:true → mağaza satışa kapalıyken gizli tutulur; açılınca false yapmak yeterli.
(function(){
  const BA = 'https://bitmedenalshop.com/product/';
  const D = (o) => Object.assign({ friend:true, cards:[], channels:['Online'], checked:'2026-10-04', start:null, end:null,
    how:['Ürün sayfasından siparişi ver.','Ödemeyi kapıda yap.'], conditions:['Kapıda ödemeli.','Eski fiyat mağazanın belirttiği liste fiyatıdır.','Stoklarla sınırlı.'],
    source:'Bitmeden Al Shop', type:'percent' }, o);
  const P = (old, nw) => ({ oldPrice:old, newPrice:nw, value:old-nw, offer:`%${Math.round((1-nw/old)*100)} indirim` });
  window.FIRSAT_DEALS.push(
    D({ id:'ba-lamba', store:'Bitmeden Al Shop', title:'Güneş enerjili 120 LED’li duvar lambası', category:'Ev & Yaşam', emoji:'💡', ...P(1800,1099),
      detail:'Bahçe, balkon ve giriş için kablosuz, güneşle şarj olan 120 LED’li duvar lambası.', url:BA+'duvar-lambasi' }),
    D({ id:'ba-sticker', store:'Bitmeden Al Shop', title:'3D mermer görünümlü kendinden yapışkanlı duvar sticker', category:'Ev & Yaşam', emoji:'🧱', ...P(1499,999),
      detail:'Tadilatsız duvar yenileme: yapışkanlı, mermer desenli 3D kaplama.', url:BA+'3d-mermer-gorunumlu-kendinden-yapiskanli-duvar-sticker' }),
    D({ id:'ba-mermer', store:'Bitmeden Al Shop', title:'5 metre mermer desenli yapışkanlı kaplama', category:'Ev & Yaşam', emoji:'🪨', ...P(750,599),
      detail:'Tezgâh, raf ve mobilya yüzeyleri için 5 metrelik mermer desenli kaplama.', url:BA+'mermer-desen-kaplama' }),
    D({ id:'ba-titresim', store:'Bitmeden Al Shop', title:'Çamaşır makinesi titreşim önleyici set', category:'Ev & Yaşam', emoji:'🧺', ...P(550,449),
      detail:'Sıkma sırasında makinenin yürümesini ve titreşimi azaltan ayak seti.', url:BA+'camasir-makinesi-titresim-onleyici' }),
    D({ id:'ba-carsaf', store:'Bitmeden Al Shop', title:'Çarşaf sabitleyici tutucu set', category:'Ev & Yaşam', emoji:'🛏️', ...P(599,499),
      detail:'Çarşafın kaymasını önleyen pratik tutucu set.', url:BA+'carsaf-sabitleyici-tutucu-set' }),
    D({ id:'ba-cam', store:'Bitmeden Al Shop', title:'Cam yağ filmi temizleyici', category:'Oto & Mobilite', emoji:'🚗', ...P(599,449),
      detail:'Araç camındaki yağ filmini ve lekeleri temizleyen ürün.', url:BA+'cam-yag-filmi-temizleme' }),
    D({ id:'ba-firca', store:'Bitmeden Al Shop', title:'Deterjan hazneli silikon tuvalet fırçası', category:'Ev & Yaşam', emoji:'🧽', ...P(699,599),
      detail:'Deterjan haznesi olan, hijyenik silikon fırça.', url:BA+'deterjan-hazneli-silikon-tuvalet-fircasi' }),
    D({ id:'ba-mama', store:'Bitmeden Al Shop', title:'Dökülmeyen bebek mama kasesi', category:'Anne & Bebek', emoji:'🍼', ...P(459,399),
      detail:'Devrilse de dökülmeyen, bebek ve küçük çocuklar için mama kasesi.', url:BA+'dokulmeyen-bebek-mama-kasesi' }),
    D({ id:'ba-pati', store:'Bitmeden Al Shop', title:'Evcil hayvan pati izi fotoğraf çerçevesi seti', category:'Evcil Hayvan', emoji:'🐾', ...P(719,499),
      detail:'Kedinin ya da köpeğin pati izini hatıra olarak saklayan çerçeve seti.', url:BA+'evcil-hayvan-pati-izi' }),
    D({ id:'ba-stres', store:'Bitmeden Al Shop', title:'Stres topu', category:'Hobi & Oyuncak', emoji:'🟡', ...P(499,399),
      detail:'Masa başı için sıkılabilir stres topu.', url:BA+'stres-topu' }),
    // ── Nygar Crafts: el yapımı örgü çanta ve giyim. Dükkân 04.10.2026 itibarıyla satışa ara verdi → paused ──
    D({ id:'nygar-canta', store:'Nygar Crafts', title:'El örgüsü yazlık ve plaj çantaları', category:'Takı & Aksesuar', emoji:'👜', paused:true,
      offer:'El yapımı · 300 TL’den', value:0, source:'Nygar Crafts (Shopier)', url:'https://www.shopier.com/nygarcrafts',
      detail:'Kâğıt ip ve örgü çantalar, makrome bel çantası, file çanta, örgü kazak ve crop top; hepsi el yapımı.',
      how:['Shopier mağazasından ürünü seç.'], conditions:['El yapımı ürünler; stok adetle sınırlı.'] })
  );
})();
