// Sümer Vitrini — ortak veri katmanı (uygulama + yayın görünümü).
// API_BASE: yerelde boş kalır. Telefon uygulamasında barındırılan sunucunun adresi yazılır (bkz. MAGAZA-YOL-HARITASI.md).
window.SA = (function(){
  const qs = new URLSearchParams(location.search);
  function lsGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  const API_BASE = (qs.get('api') || lsGet('sa_api') || window.SUMER_API_BASE || '').replace(/\/$/, '');

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const DAYS = ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'];
  const DAYS_LONG = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  const MONTHS = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
  const MONTHS_LONG = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const two = (n) => String(n).padStart(2, '0');
  function ist(t){ const d = t != null ? new Date(t * 1000) : new Date(); return new Date(d.getTime() + (d.getTimezoneOffset() + 180) * 60000); }
  const hm = (t) => { const d = ist(t); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
  function ago(t){
    const s = Date.now() / 1000 - t;
    if(s < 3600) return `${Math.max(1, Math.round(s / 60))} dk önce`;
    if(s < 86400) return `${Math.round(s / 3600)} saat önce`;
    return `${Math.round(s / 86400)} gün önce`;
  }
  const yearLabel = (y) => y < 0 ? `MÖ ${Math.abs(y).toLocaleString('tr-TR')}` : y < 1000 ? `MS ${y}` : String(y);
  const num = (n) => Number(n).toLocaleString('tr-TR');

  // Tür → renk + simge (FM2010 mesaj türü rozetleri gibi)
  const KIND = {
    'Mit':['#1f4fa0','🌌'], 'Destan':['#9b3b2a','⚔️'], 'İlahi':['#b0306a','🎶'], 'Ağıt':['#4b2d5c','🕯️'],
    'Bilgelik':['#3f7a3a','🦉'], 'Tartışma':['#2c6b8f','🗣️'], 'Yasa':['#8a5a2b','⚖️'], 'Mektup':['#d0861a','✉️'],
    'Kral Listesi':['#7a4fd1','👑'], 'Belge':['#5d6b72','🧮'], 'Arkeoloji Haberi':['#c2410c','⛏️'], 'Bugün ve O Gün':['#0f766e','📰'], 'Dizi':['#7a2e1f','📺']
  };
  const kindColor = (k) => (KIND[k] || ['#555'])[0];
  const kindIcon = (k) => (KIND[k] || ['', '📜'])[1];
  const kindChip = (k, cls = 'kind') => `<i class="${cls}" style="--k:${kindColor(k)}">${kindIcon(k)} ${esc(k)}</i>`;

  // Tablet görseli için deterministik çivi yazısı satırları (tabletin kimliğinden türetilir)
  const SIGNS = '𒀭𒆠𒈗𒂗𒀀𒆳𒌓𒊮𒁹𒌋𒂍𒉣𒈨𒄑𒋗𒁲𒇽𒊩𒌉𒆍𒀊𒅎𒁀𒉡𒈠𒈾𒊑𒋛𒌨𒄀𒆪𒅗'.match(/./gu);
  function seed(str){ let h = 2166136261; for(const c of str) h = Math.imul(h ^ c.codePointAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) % 1000) / 1000; }
  function glyphs(id, n){ const r = seed(id); return Array.from({ length:n }, () => SIGNS[Math.floor(r() * SIGNS.length)]).join(''); }
  const randGlyphs = (n) => Array.from({ length:n }, () => SIGNS[Math.floor(Math.random() * SIGNS.length)]).join('');

  // Ay evresi (Nanna/Sin) ve yaklaşık Babil ayı
  const SYN = 29.530588853, NEW0 = Date.UTC(2000, 0, 6, 18, 14) / 1000;
  function moon(t = Date.now() / 1000){
    const age = (((t - NEW0) / 86400) % SYN + SYN) % SYN, f = age / SYN;
    const ill = Math.round((1 - Math.cos(2 * Math.PI * f)) / 2 * 100);
    const name = age < 1.5 || age > SYN - 1.5 ? 'Yeni ay' : f < .23 ? 'Büyüyen hilal' : f < .27 ? 'İlk dördün' : f < .48 ? 'Büyüyen ay' : f < .52 ? 'Dolunay' : f < .73 ? 'Küçülen ay' : f < .77 ? 'Son dördün' : 'Küçülen hilal';
    const icon = ['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'][Math.round(f * 8) % 8];
    return { age, ill, name, icon };
  }
  // Babil ayı ≈ ilkbahar ılımından (20 Mart) sonraki ilk yeni aydan başlayarak sayılan ay (yaklaşık; takvim gözleme dayanırdı)
  function babMonth(names, t = Date.now() / 1000){
    if(!names || !names.length) return '';
    const lastNew = t - moon(t).age * 86400;
    const y = ist(t).getFullYear();
    const startFor = (yy) => { const eq = Date.UTC(yy, 2, 20) / 1000; const a = moon(eq).age; return eq + (a < 0.5 ? 0 : (SYN - a)) * 86400; };
    let start = startFor(y); if(start > t + 86400) start = startFor(y - 1);
    const k = Math.round((lastNew - start) / 86400 / SYN);
    return names[((k % 12) + 12) % 12];
  }


  // ───────── Babil göğü: Ay, Güneş ve beş gezegen (JPL yaklaşık yörünge öğeleri, 1800–2050; ±1–2°) ─────────
  const RAD = Math.PI / 180, norm360 = (x) => ((x % 360) + 360) % 360, norm180 = (x) => { x = norm360(x); return x > 180 ? x - 360 : x; };
  const ELEM = { // a, e, I, L, ϖ, Ω  ·  yüzyıllık değişimler
    mercury:[0.38709927,0.20563593,7.00497902,252.25032350,77.45779628,48.33076593, 0.00000037,0.00001906,-0.00594749,149472.67411175,0.16047689,-0.12534081],
    venus:[0.72333566,0.00677672,3.39467605,181.97909950,131.60246718,76.67984255, 0.00000390,-0.00004107,-0.00078890,58517.81538729,0.00268329,-0.27769418],
    earth:[1.00000261,0.01671123,-0.00001531,100.46457166,102.93768193,0, 0.00000562,-0.00004392,-0.01294668,35999.37244981,0.32327364,0],
    mars:[1.52371034,0.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891, 0.00001847,0.00007882,-0.00813131,19140.30268499,0.44441088,-0.29257343],
    jupiter:[5.20288700,0.04838624,1.30439695,34.39644051,14.72847983,100.47390909, -0.00011607,-0.00013253,-0.00183714,3034.74612775,0.21252668,0.20469106],
    saturn:[9.53667594,0.05386179,2.48599187,49.95424423,92.59887831,113.66242448, -0.00125060,-0.00050991,0.00193609,1222.49362201,-0.41897216,-0.28867794]
  };
  function helio(name, T){
    const k = ELEM[name], a = k[0] + k[6] * T, e = k[1] + k[7] * T, I = (k[2] + k[8] * T) * RAD, L = k[3] + k[9] * T, w = k[4] + k[10] * T, O = (k[5] + k[11] * T) * RAD;
    const M = norm180(L - w) * RAD, om = (w - (k[5] + k[11] * T)) * RAD;
    let E = M + e * Math.sin(M); for(let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const co = Math.cos(om), so = Math.sin(om), cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I);
    return [(co * cO - so * sO * cI) * xp + (-so * cO - co * sO * cI) * yp, (co * sO + so * cO * cI) * xp + (-so * sO + co * cO * cI) * yp];
  }
  const AYANAMSA = 24.2; // Babil burçları yıldızlara bağlıydı (yıldızıl); bugünkü kaymaya göre düzeltilir
  function sky(t = Date.now() / 1000){
    const JD = t / 86400 + 2440587.5, d = JD - 2451545, T = d / 36525;
    const E = helio('earth', T), sun = norm360(Math.atan2(-E[1], -E[0]) / RAD);
    const ML = 218.316 + 13.176396 * d, MM = (134.963 + 13.064993 * d) * RAD;
    const moonLon = norm360(ML + 6.289 * Math.sin(MM));
    const out = { sun, moon:{ lon:moonLon, elong:norm180(moonLon - sun), ...moon(t) }, planets:{} };
    for(const p of ['mercury', 'venus', 'mars', 'jupiter', 'saturn']){
      const P = helio(p, T), lon = norm360(Math.atan2(P[1] - E[1], P[0] - E[0]) / RAD), el = norm180(lon - sun);
      const lim = p === 'mercury' ? 18 : p === 'venus' ? 10 : 15;
      out.planets[p] = { lon, elong:el, vis:Math.abs(el) < lim ? 'kayip' : el > 0 ? 'aksam' : 'sabah' };
    }
    out.burc = (lon) => Math.floor(norm360(lon - AYANAMSA) / 30);
    return out;
  }

  // ───────── Adını çivi yazısıyla yaz (Akadca hece işaretleriyle, yaklaşık) ─────────
  function cuneName(name){
    const H = (C() && C().hece) || {};
    let s = (name || '').toLocaleLowerCase('tr').replace(/ç/g, 'š').replace(/ş/g, 'š').replace(/c/g, 'z').replace(/ğ/g, '').replace(/ı/g, 'i')
      .replace(/[öüo]/g, 'u').replace(/f/g, 'p').replace(/j/g, 'z').replace(/q/g, 'k').replace(/x/g, 'ks').replace(/[âà]/g, 'a').replace(/[îì]/g, 'i').replace(/[ûù]/g, 'u').replace(/[^a-zš]/g, '');
    const V = (ch) => 'aeiu'.includes(ch), Cn = (ch) => ch && !V(ch);
    s = s.replace(/y(?![aeiu])/g, 'i'); s = s.replace(/va/g, 'wa').replace(/v/g, 'b').replace(/w(?!a)/g, 'b');
    const syl = [];
    const push = (k) => { if(H[k]) syl.push(k); };
    for(let i = 0; i < s.length;){
      const c = s[i];
      if(V(c)){
        if(Cn(s[i + 1]) && (i + 2 >= s.length || Cn(s[i + 2])) && H[c + s[i + 1]]){ push(c + s[i + 1]); i += 2; continue; }
        push(c); i += 1; continue;
      }
      if(V(s[i + 1])){
        const v = s[i + 1];
        if(H[c + v]) push(c + v); else { push(v); }
        i += 2;
        if(Cn(s[i]) && (i + 1 >= s.length || Cn(s[i + 1])) && H[v + s[i]]){ push(v + s[i]); i += 1; }
        continue;
      }
      const nv = (s.slice(i).match(/[aeiu]/) || ['u'])[0];
      if(H[c + nv]) push(c + nv); else if(H[c + 'u']) push(c + 'u');
      i += 1;
    }
    return { glyphs:syl.map(k => H[k]).join(''), hece:syl.join('-') };
  }

  // ───────── veri ─────────
  const state = { corpus:null, news:null, canli:null, listeners:[] };
  async function getJSON(path){
    const r = await fetch(API_BASE + path, { cache:'no-store' });
    if(!r.ok) throw new Error(r.status);
    return r.json();
  }
  async function loadCorpus(){ try { state.corpus = await getJSON('/api/corpus'); state.corpusError = false; } catch(e){ state.corpusError = true; } emit(); }
  async function loadNews(){ try { state.news = await getJSON('/api/news'); state.newsError = false; } catch(e){ state.newsError = true; } emit(); }
  function emit(){ state.listeners.forEach(f => { try { f(state); } catch(e){ console.error(e); } }); }
  async function loadCanli(){ try { state.canli = await getJSON('/api/canli'); state.canliError = false; } catch(e){ state.canliError = true; } emit(); }
  async function post(path, body){
    try { const r = await fetch(API_BASE + path, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body || {}) }); return await r.json(); }
    catch(e){ return { ok:false, hata:'sunucuya ulaşılamadı' }; }
  }
  function start(opts = {}){
    loadCorpus(); loadNews(); setInterval(loadCorpus, 60000); setInterval(loadNews, 300000);
    if(opts.canli || qs.get('yayin') === '1'){ loadCanli(); setInterval(loadCanli, 3000); }
  }
  const onUpdate = (f) => state.listeners.push(f);

  const C = () => state.corpus;
  const tablets = () => (C() && C().tablets) || [];
  const gods = () => (C() && C().gods) || [];
  const ekler = () => (C() && C().ekler) || {};
  const news = () => (state.news && state.news.items) || [];
  const tablet = (id) => tablets().find(t => t.id === id);
  // metinde adı geçen tanrılar
  function godsIn(t){
    const names = (t.kisiler || []).join(' ') + ' ' + (t.satirlar || []).join(' ');
    return gods().filter(g => new RegExp(`(^|[^\\p{L}])(${g.ad}|${g.akad})(?!\\p{L})`, 'u').test(names));
  }
  // Günün tableti: tarihe göre sabit
  function daily(){ const T = tablets(); if(!T.length) return null; const d = ist(); const k = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate(); return T[k % T.length]; }

  const efsaneler = () => (C() && C().efsaneler) || [];
  const gilgamis = () => (C() && C().gilgamis) || {};
  const gok = () => (C() && C().gok) || {};
  const esle = () => (C() && C().esle) || [];
  const cdli = () => (C() && C().cdli) || [];
  const ses = (f) => !!(C() && (C().ses || []).includes(f));
  // Bu haftanın Gılgamış bölümü (başlangıç tarihinden itibaren her pazartesi bir sonraki)
  function weekEpisode(){
    const G = gilgamis(), B = G.bolumler || []; if(!B.length) return null;
    const s0 = Date.parse((G.baslangic || '2026-10-05') + 'T00:00:00+03:00') / 1000;
    const w = Math.max(0, Math.floor((Date.now() / 1000 - s0) / (7 * 86400)));
    return B[w % B.length];
  }
  return { API_BASE, qs, sky, cuneName, post, loadCanli, efsaneler, gilgamis, gok, esle, cdli, ses, weekEpisode, esc, two, ist, hm, ago, yearLabel, num, DAYS, DAYS_LONG, MONTHS, MONTHS_LONG,
           KIND, kindColor, kindIcon, kindChip, glyphs, randGlyphs, moon, babMonth,
           state, start, onUpdate, loadCorpus, loadNews, tablets, gods, ekler, news, tablet, godsIn, daily };
})();
