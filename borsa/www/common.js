// Borsa Vitrini — ortak veri katmanı (uygulama + yayın görünümü).
// API_BASE: yerelde boş kalır. Telefon uygulamasında barındırılan sunucunun adresi yazılır
// (ör. https://borsa-akisi.ornek.com) — bkz. MAGAZA-YOL-HARITASI.md.
window.BA = (function(){
  const qs = new URLSearchParams(location.search);
  // Telefon uygulaması (Capacitor) içinde mi çalışıyoruz?
  const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const API_BASE = (qs.get('api') || localStorageGet('ba_api') || window.BORSA_API_BASE || '').replace(/\/$/, '');

  function localStorageGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }

  const nf = (d) => new Intl.NumberFormat('tr-TR', { minimumFractionDigits:d, maximumFractionDigits:d });
  const NF = { 0:nf(0), 1:nf(1), 2:nf(2), 3:nf(3), 4:nf(4) };
  function digits(p){ return p >= 1000 ? 2 : p >= 100 ? 2 : p >= 10 ? 2 : p >= 1 ? 3 : 4; }
  const price = (p, d) => p == null ? '—' : NF[d ?? digits(p)].format(p);
  // piyasa değerleri: döviz 4 hane, diğerleri 2 hane
  const mprice = (s) => s.k === 'doviz' ? price(s.p, 4) : s.k === 'hisse' ? price(s.p) : price(s.p, 2);
  const pct = (x) => x == null ? '—' : `${x > 0 ? '+' : x < 0 ? '−' : ''}%${NF[2].format(Math.abs(x))}`;
  const arrow = (x) => x > 0 ? '▲' : x < 0 ? '▼' : '■';
  const dir = (x) => x > 0 ? 'up' : x < 0 ? 'down' : 'flat';
  function big(n){
    if(n == null || !isFinite(n)) return '—';
    if(n >= 1e9) return NF[2].format(n / 1e9) + ' mr';
    if(n >= 1e6) return NF[1].format(n / 1e6) + ' mn';
    if(n >= 1e3) return NF[0].format(n / 1e3) + ' bin';
    return NF[0].format(n);
  }
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const hm = (t) => { const d = new Date(t * 1000); return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
  function ago(t){
    const s = Date.now() / 1000 - t;
    if(s < 90) return 'az önce';
    if(s < 3600) return `${Math.round(s / 60)} dk önce`;
    if(s < 86400) return `${Math.round(s / 3600)} saat önce`;
    return `${Math.round(s / 86400)} gün önce`;
  }
  const DAYS = ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'];
  const DAYS_LONG = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  const MONTHS = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
  const MONTHS_LONG = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];

  const SEC_COLOR = { 'Banka':'#2c4a63','Holding':'#7a4fd1','Enerji':'#e3a21a','Savunma':'#4d5d3a','Ulaştırma':'#1f8fb3','Metal':'#6b7280','Kimya':'#0f9488',
    'Gıda-İçecek':'#d9481c','Perakende':'#1f8a70','Otomotiv':'#47708a','Telekom':'#3d6fd8','Çimento':'#8a7a63','Sağlık':'#d0517a','Teknoloji':'#5a4fd8',
    'Madencilik':'#a2672b','Sigorta':'#2f6b8a','Finans':'#355e3b','GYO':'#9b7b2a','İnşaat':'#b5651d','Dayanıklı Tüketim':'#c2417a','Spor':'#e8601c','Sanayi':'#555d66',
    'endeks':'#173b40','doviz':'#2f63c4','emtia':'#b8860b','kripto':'#f7931a' };
  const secColor = (s) => SEC_COLOR[s] || '#173b40';

  function spark(values, w = 160, h = 44, opts = {}){
    const v = (values || []).filter(x => typeof x === 'number');
    if(v.length < 2) return `<svg class="spark" viewBox="0 0 ${w} ${h}"></svg>`;
    const lo = Math.min(...v, opts.base ?? Infinity), hi = Math.max(...v, opts.base ?? -Infinity), span = hi - lo || 1;
    const pts = v.map((y, i) => [ (i / (v.length - 1)) * w, h - 3 - ((y - lo) / span) * (h - 6) ]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
    const up = opts.up ?? (v[v.length - 1] >= (opts.base ?? v[0]));
    const c = up ? (opts.upColor || '#2fa45f') : (opts.downColor || '#e3262c');
    const base = opts.base != null ? `<line x1="0" x2="${w}" y1="${(h - 3 - ((opts.base - lo) / span) * (h - 6)).toFixed(1)}" y2="${(h - 3 - ((opts.base - lo) / span) * (h - 6)).toFixed(1)}" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="3 4"/>` : '';
    const id = 'g' + Math.random().toString(36).slice(2, 8);
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>${base}<path d="${d}L${w} ${h}L0 ${h}Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${opts.sw || 2.2}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
  }

  // ───────── veri ─────────
  const state = { market:null, news:null, listeners:[] };
  async function getJSON(path){
    const r = await fetch(API_BASE + path, { cache:'no-store' });
    if(!r.ok) throw new Error(r.status);
    return r.json();
  }
  // marketError: son denemede sunucuya ulaşılamadı (ekranda "bağlantı koptu · son veri" yazar, 20 sn'de bir yeniden dener)
  async function loadMarket(){ try { state.market = await getJSON('/api/market'); state.marketError = false; state.okAt = Date.now(); emit(); } catch(e){ state.marketError = true; emit(); } }
  async function loadNews(){ try { state.news = await getJSON('/api/news'); state.newsError = false; emit(); } catch(e){ state.newsError = true; emit(); } }
  function emit(){ state.listeners.forEach(f => { try { f(state); } catch(e){ console.error(e); } }); }
  function start(){
    loadMarket(); loadNews();
    setInterval(loadMarket, 20000);
    setInterval(loadNews, 120000);
  }
  const onUpdate = (f) => state.listeners.push(f);
  const stock = (code) => state.market && (state.market.stocks.find(s => s.s === code) || state.market.markets.find(s => s.s === code));

  // Türkiye saati (UTC+3) — cihaz saat dilimi farklı olsa da.
  function ist(){ const d = new Date(); return new Date(d.getTime() + (d.getTimezoneOffset() + 180) * 60000); }

  return { API_BASE, NATIVE, price, mprice, pct, arrow, dir, big, esc, hm, ago, spark, secColor, DAYS, DAYS_LONG, MONTHS, MONTHS_LONG,
           state, start, onUpdate, stock, ist, getJSON, loadMarket, loadNews, qs };
})();
