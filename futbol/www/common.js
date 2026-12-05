// Futbol Vitrini — ortak veri katmanı (uygulama + yayın görünümü).
// API_BASE: yerelde boş kalır. Telefon uygulamasında barındırılan sunucunun adresi yazılır
// (ör. https://futbol-akisi.ornek.com) — bkz. MAGAZA-YOL-HARITASI.md.
window.FA = (function(){
  const qs = new URLSearchParams(location.search);
  function lsGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  // Telefon uygulaması (Capacitor) içinde mi çalışıyoruz?
  const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const API_BASE = (qs.get('api') || lsGet('fa_api') || window.FUTBOL_API_BASE || '').replace(/\/$/, '');

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const DAYS = ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'];
  const DAYS_LONG = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  const MONTHS = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
  const MONTHS_LONG = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const two = (n) => String(n).padStart(2, '0');

  // Türkiye saati (UTC+3) — cihaz saat dilimi farklı olsa da.
  function ist(t){ const d = t != null ? new Date(t * 1000) : new Date(); return new Date(d.getTime() + (d.getTimezoneOffset() + 180) * 60000); }
  const hm = (t) => { const d = ist(t); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
  const dayKey = (t) => { const d = ist(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
  const todayKey = () => dayKey(Date.now() / 1000);
  function dayLabel(t, long){
    const k = dayKey(t), now = Date.now() / 1000;
    if(k === dayKey(now)) return 'Bugün';
    if(k === dayKey(now - 86400)) return 'Dün';
    if(k === dayKey(now + 86400)) return 'Yarın';
    const d = ist(t);
    return long ? `${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${DAYS_LONG[d.getDay()]}` : `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  }
  function ago(t){
    const s = Date.now() / 1000 - t;
    if(s < 90) return 'az önce';
    if(s < 3600) return `${Math.round(s / 60)} dk önce`;
    if(s < 86400) return `${Math.round(s / 3600)} saat önce`;
    return `${Math.round(s / 86400)} gün önce`;
  }

  // ───────── takım / maç biçimleri ─────────
  function lum(hex){
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if(!m) return 0.3;
    const n = parseInt(m[1], 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  }
  const ink = (hex) => lum(hex) > .45 ? '#10181a' : '#ffffff';
  // FM2010'daki gibi: takım adı forma renginde kutu içinde
  const kit = (t, label) => t ? `<span class="kit" style="--a:${t.c1};--b:${t.c2};--i:${ink(t.c1)}">${esc(label ?? t.n)}</span>` : '';
  const kitAb = (t) => kit(t, t && t.ab);
  const FORM = { W:'G', D:'B', L:'M' };
  const form = (f) => (f || '').split('').filter(x => FORM[x]).map(x => `<i class="${FORM[x]}">${FORM[x]}</i>`).join('');
  const isLive = (e) => e.st === 'in';
  const score = (e) => e.st === 'pre' ? '–' : `${e.h.sc ?? 0}–${e.a.sc ?? 0}`;
  function status(e){
    if(e.st === 'pre') return e.lbl && ['ERT','İPT'].includes(e.lbl) ? e.lbl : hm(e.t);
    return e.lbl || (e.st === 'post' ? 'MS' : 'CANLI');
  }

  // ───────── veri ─────────
  const state = { scores:null, news:null, listeners:[] };
  async function getJSON(path){
    const r = await fetch(API_BASE + path, { cache:'no-store' });
    if(!r.ok) throw new Error(r.status);
    return r.json();
  }
  async function loadScores(){ try { state.scores = await getJSON('/api/scores'); state.scoresError = false; emit(); } catch(e){ state.scoresError = true; emit(); } }
  async function loadNews(){ try { state.news = await getJSON('/api/news'); emit(); } catch(e){ state.newsError = true; emit(); } }
  function emit(){ state.listeners.forEach(f => { try { f(state); } catch(e){ console.error(e); } }); }
  function start(){
    loadScores(); loadNews();
    setInterval(loadScores, 15000);
    setInterval(loadNews, 120000);
  }
  const onUpdate = (f) => state.listeners.push(f);

  const S = () => state.scores;
  const events = () => (S() && S().events) || [];
  const leagues = () => (S() && S().leagues) || [];
  const league = (id) => leagues().find(l => l.id === id) || { id, ad:id, kisa:'?', ulke:'', renk:'#36505a', sira:99 };
  const lgBadge = (id) => { const l = league(id); return `<span class="lgb" style="--l:${l.renk}" title="${esc(l.ad)}">${esc(l.kisa)}</span>`; };
  const table = (id) => { const t = S() && S().tables && S().tables[id]; return t && t.groups && t.groups[0] ? t.groups[0].rows : []; };

  // Takımın lig satırı: önce Türk ligleri, sonra diğerleri
  function teamRow(id){
    const tabs = (S() && S().tables) || {};
    const order = Object.keys(tabs).sort((a, b) => league(a).sira - league(b).sira);
    for(const lid of order){
      for(const g of tabs[lid].groups || []){
        const r = g.rows.find(x => x.t.id === id);
        if(r) return { ...r, lg:lid, n:g.rows.length };
      }
    }
    return null;
  }
  function teamByName(name){
    for(const e of events()){ if(e.sport === 'basket') continue; for(const s of ['h', 'a']){ if(e[s].n === name) return e[s]; } }
    const tabs = (S() && S().tables) || {};
    for(const lid in tabs){ for(const g of tabs[lid].groups || []){ const r = g.rows.find(x => x.t.n === name); if(r) return r.t; } }
    return null;
  }
  function teamGames(id){
    const ev = events().filter(e => e.h.id === id || e.a.id === id);
    const live = ev.find(isLive);
    const last = [...ev].reverse().find(e => e.st === 'post' && e.lbl !== 'ERT');
    const next = ev.find(e => e.st === 'pre' && e.t > Date.now() / 1000 - 3600 && !['ERT','İPT'].includes(e.lbl));
    const f = [...ev].reverse().find(e => (e.h.id === id ? e.h : e.a).form);
    return { live, last, next, form: f ? (f.h.id === id ? f.h.form : f.a.form) : '' };
  }
  // Önem sırası: Türk takımı > canlı > lig önceliği
  const weight = (e) => (e.h.tr || e.a.tr ? 0 : 100) + league(e.lg).sira;

  return { API_BASE, NATIVE, qs, esc, two, ist, hm, dayKey, todayKey, dayLabel, ago, DAYS, DAYS_LONG, MONTHS, MONTHS_LONG,
           kit, kitAb, ink, form, isLive, score, status, state, start, onUpdate, getJSON, loadScores, loadNews,
           events, leagues, league, lgBadge, table, teamRow, teamByName, teamGames, weight };
})();
