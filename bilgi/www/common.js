// Bilgi Vitrini — ortak veri katmanı ve oyun motoru (uygulama + yayın görünümü).
// Soru havuzu: data/sorular.json (elle yazılmış) + her gün üretilen sorular (bayrak, başkent, plaka, element)
// + canlı kaynaklar (Vikipedi "Tarihte bugün", Wikidata ülkeleri, Open Trivia DB İngilizce turu).
// API_BASE: yerelde boş kalır. Telefon uygulamasında barındırılan sunucunun adresi yazılır (bkz. MAGAZA-YOL-HARITASI.md).
window.BA = (function(){
  const qs = new URLSearchParams(location.search);
  function lsGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  const API_BASE = (qs.get('api') || lsGet('ba_api') || window.BILGI_API_BASE || '').replace(/\/$/, '');

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const DAYS = ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'];
  const DAYS_LONG = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  const MONTHS = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
  const MONTHS_LONG = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const two = (n) => String(n).padStart(2, '0');
  function ist(t){ const d = t != null ? new Date(t * 1000) : new Date(); return new Date(d.getTime() + (d.getTimezoneOffset() + 180) * 60000); }
  function ago(t){
    const s = Date.now() / 1000 - t;
    if(s < 3600) return `${Math.max(1, Math.round(s / 60))} dk önce`;
    if(s < 86400) return `${Math.round(s / 3600)} saat önce`;
    return `${Math.round(s / 86400)} gün önce`;
  }
  const num = (n) => Number(n).toLocaleString('tr-TR');
  const yilLabel = (y) => y == null ? '' : y < 0 ? `MÖ ${num(-y)}` : String(y);
  const yilOnce = (y) => y == null ? '' : `${num(ist().getFullYear() - y)} yıl önce`;
  const dayKey = () => { const d = ist(); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };

  // ───────── tohumlu rastgele (her gün aynı sıra, ertesi gün farklı) ─────────
  function hash(s){ let h = 2166136261; for(const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
  function rng(seed){ let a = typeof seed === 'number' ? seed : hash(seed); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(a, r){ a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const pick = (a, r) => a[Math.floor(r() * a.length)];

  // ───────── kategoriler: renk + simge (FM2010 mesaj türü rozetleri gibi) ─────────
  const EXTRA = { 'Tarihte Bugün':['#9b1c1c','📌'], 'English':['#0891b2','🌐'], 'Gündem':['#c2410c','📰'] };
  function katMap(){ const m = { ...EXTRA }; ((state.corpus && state.corpus.kategoriler) || []).forEach(k => { m[k.ad] = [k.renk, k.simge]; }); return m; }
  const kindColor = (k) => (katMap()[k] || ['#555'])[0];
  const kindIcon = (k) => (katMap()[k] || ['', '❓'])[1];
  const kindChip = (k, cls = 'kind') => `<i class="${cls}" style="--k:${kindColor(k)}">${kindIcon(k)} ${esc(k)}</i>`;
  const kategoriler = () => ((state.corpus && state.corpus.kategoriler) || []).map(k => k.ad);
  const yildiz = (z) => '★'.repeat(z) + '☆'.repeat(3 - z);
  const HARF = ['A', 'B', 'C', 'D'];

  // ───────── Mors (SOS sorusu ve süslemeler için) ─────────
  const MORSE = { a:'.-', b:'-...', c:'-.-.', d:'-..', e:'.', f:'..-.', g:'--.', h:'....', i:'..', ı:'..', j:'.---', k:'-.-', l:'.-..', m:'--', n:'-.', o:'---', p:'.--.', r:'.-.', s:'...', t:'-', u:'..-', v:'...-', y:'-.--', z:'--..' };
  const morse = (t, n = 10) => [...String(t).toLocaleLowerCase('tr')].map(c => MORSE[c]).filter(Boolean).slice(0, n).join(' ').replace(/\./g, '·').replace(/-/g, '−');
  const flag = (iso) => String.fromCodePoint(...[...String(iso).toUpperCase()].map(c => 0x1F1E6 + c.charCodeAt(0) - 65));

  // ───────── veri ─────────
  const state = { corpus:null, news:null, canli:null, listeners:[] };
  async function getJSON(path){ const r = await fetch(API_BASE + path, { cache:'no-store' }); if(!r.ok) throw new Error(r.status); return r.json(); }
  function emit(){ state.listeners.forEach(f => { try { f(state); } catch(e){ console.error(e); } }); }
  async function loadCorpus(){ try { state.corpus = await getJSON('/api/corpus'); state.corpusError = false; poolKey = ''; } catch(e){ state.corpusError = true; } emit(); }
  async function loadNews(){ try { state.news = await getJSON('/api/news'); state.newsError = false; } catch(e){ state.newsError = true; } emit(); }
  async function loadCanli(){ try { state.canli = await getJSON('/api/canli'); state.canliError = false; } catch(e){ state.canliError = true; } emit(); }
  async function post(path, body){
    try { const r = await fetch(API_BASE + path, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body || {}) }); return await r.json(); }
    catch(e){ return { ok:false, hata:'sunucuya ulaşılamadı' }; }
  }
  function start(opts = {}){
    loadCorpus(); loadNews(); setInterval(loadCorpus, 120000); setInterval(loadNews, 300000);
    if(opts.canli || qs.get('yayin') === '1'){ loadCanli(); setInterval(loadCanli, 2500); }
  }
  const onUpdate = (f) => state.listeners.push(f);
  const C = () => state.corpus;
  const ekler = () => (C() && C().ekler) || {};
  const news = () => (state.news && state.news.items) || [];
  const ses = (f) => !!(C() && (C().ses || []).includes(f));
  const kronoloji = () => [...(ekler().kronoloji || [])].sort((a, b) => a.yil - b.yil);
  const merdiven = () => ekler().merdiven || [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000];
  const baraj = () => ekler().baraj || [5, 10];

  // ───────── soru: şıkları günün tohumuyla karıştır ─────────
  function make(o, day){
    const r = rng(o.id + '|' + day);
    const opts = shuffle([o.cevap, ...o.yanlis.slice(0, 3)], r);
    return { id:o.id, kat:o.kat, soru:o.soru, secenekler:opts, d:opts.indexOf(o.cevap), cevap:o.cevap, bilgi:o.bilgi || '', yil:o.yil ?? null,
             z:Math.min(3, Math.max(1, o.zorluk || 1)), kaynak:o.kaynak || 'Bilgi Vitrini soru bankası', etiket:o.etiket || '', ek:o.ek || '', en:!!o.en };
  }
  const others = (all, right, n, r) => shuffle([...new Set(all.filter(x => x !== right))], r).slice(0, n);

  // Plaka: "61 plakalı araç hangi ilimizden?" · "Kars ilinin plaka kodu kaçtır?"
  const LATIN_PLAKA = 'İlk 67 ilin kodu, o dönemki il adlarının alfabetik sırasıyla verildi: Mersin (İçel) 33, Kahramanmaraş (Maraş) 46, Şanlıurfa (Urfa) 63 bu yüzdendir. 68 ve sonrası sonradan il olanlardır.';
  function genPlaka(day, n){
    const P = ekler().plaka || [], U = ekler().plakaUnlu || []; if(P.length < 10) return [];
    const r = rng('plaka' + day), out = [];
    shuffle(P.map((il, i) => ({ il, kod:i + 1 })), r).slice(0, n).forEach((p, k) => {
      const unlu = U.includes(p.kod), kod = two(p.kod);
      if(k % 2 === 0){
        out.push(make({ id:'pl-a' + kod, kat:'Türkiye', etiket:'Plaka', zorluk:unlu ? 1 : 2, soru:`Plakası ${kod} ile başlayan bir araç hangi ilimize kayıtlıdır?`, cevap:p.il,
          yanlis:others(P, p.il, 3, r), bilgi:`${kod} = ${p.il}. ${LATIN_PLAKA}`, ek:`<span class="ek-plaka"><b>TR</b>${kod} BA ${100 + (p.kod * 37) % 900}</span>`, kaynak:'Bilgi Vitrini · il plaka kodları' }, day));
      } else {
        const near = shuffle([-9, -6, -4, -3, -2, -1, 1, 2, 3, 4, 6, 9].map(d => p.kod + d).filter(c => c >= 1 && c <= 81), r).slice(0, 3).map(two);
        out.push(make({ id:'pl-b' + kod, kat:'Türkiye', etiket:'Plaka', zorluk:unlu ? 2 : 3, soru:`${p.il} ilinin plaka kodu kaçtır?`, cevap:kod, yanlis:near,
          bilgi:`${p.il} = ${kod}. ${LATIN_PLAKA}`, kaynak:'Bilgi Vitrini · il plaka kodları' }, day));
      }
    });
    return out;
  }
  // Element: "'Au' simgesi hangi elementin?" · "Demir elementinin simgesi hangisi?"
  const LATIN = { Au:'Latince aurum', Ag:'Latince argentum', Pb:'Latince plumbum', Hg:'Latince hydrargyrum (sıvı gümüş)', Sn:'Latince stannum', Na:'Latince natrium', K:'Latince kalium', W:'Almanca wolfram', Fe:'Latince ferrum', Cu:'Latince cuprum' };
  function genElement(day, n){
    const E = ekler().elementler || []; if(E.length < 8) return [];
    const r = rng('el' + day);
    return shuffle(E, r).slice(0, n).map((e, k) => {
      const why = LATIN[e.s] ? ` Simge ${LATIN[e.s]} kelimesinden gelir.` : '';
      const bor = e.s === 'B' ? ' Türkiye, dünyadaki bilinen bor rezervlerinin büyük bölümüne sahiptir.' : '';
      return k % 2 === 0
        ? make({ id:'el-a' + e.s, kat:'Bilim', etiket:'Element', zorluk:e.z, soru:`Periyodik tabloda “${e.s}” simgesi hangi elementi gösterir?`, cevap:e.ad, yanlis:others(E.map(x => x.ad), e.ad, 3, r),
            bilgi:`${e.s} = ${e.ad}, atom numarası ${e.no}.${why}${bor}`, ek:`<span class="ek-el"><small>${e.no}</small><b>${esc(e.s)}</b></span>`, kaynak:'Bilgi Vitrini · periyodik tablo', yil:1869 }, day)
        : make({ id:'el-b' + e.s, kat:'Bilim', etiket:'Element', zorluk:Math.min(3, e.z + (LATIN[e.s] ? 0 : 0)), soru:`${e.ad} elementinin simgesi hangisidir?`, cevap:e.s,
            yanlis:others(E.map(x => x.s), e.s, 3, r), bilgi:`${e.ad} = ${e.s}, atom numarası ${e.no}.${why}${bor}`, kaynak:'Bilgi Vitrini · periyodik tablo', yil:1869 }, day);
    });
  }
  // Ülkeler: yerel liste + Wikidata (CC0) → bayrak ve başkent soruları
  function ulkeler(){
    const L = ekler().ulkeler || [], seen = new Set(L.map(x => x.iso));
    return [...L.map(x => ({ ...x, yerel:true })), ...((C() && C().wikidata) || []).filter(x => !seen.has(x.iso))];
  }
  const KOLAY = ['TR','DE','FR','IT','ES','GB','US','JP','CN','BR','CA','GR','RU','AZ','KR','MX','AR','PT','IN','SA'];
  function genUlke(day, n){
    const U = ulkeler(); if(U.length < 12) return [];
    const r = rng('ulke' + day), out = [];
    shuffle(U.filter(u => u.yerel || r() < .5), r).slice(0, n).forEach((u, k) => {
      const ayni = U.filter(x => x.kita === u.kita && x.iso !== u.iso), havuz = ayni.length >= 3 ? ayni : U.filter(x => x.iso !== u.iso);
      const kaynak = u.yerel ? 'Bilgi Vitrini · ülkeler' : 'Wikidata (CC0)';
      if(k % 2 === 0){
        out.push(make({ id:'fl-' + u.iso, kat:'Coğrafya', etiket:'Bayrak', zorluk:KOLAY.includes(u.iso) ? 1 : u.yerel ? 2 : 3, soru:'Bu bayrak hangi ülkenin bayrağıdır?', cevap:u.ad,
          yanlis:others(havuz.map(x => x.ad), u.ad, 3, r), bilgi:`${flag(u.iso)} ${u.ad} · başkenti ${u.b} · ${u.kita}`, ek:`<span class="ek-flag">${flag(u.iso)}</span>`, kaynak }, day));
      } else {
        out.push(make({ id:'bk-' + u.iso, kat:'Coğrafya', etiket:'Başkent', zorluk:KOLAY.includes(u.iso) ? 1 : u.yerel ? 2 : 3, soru:`Hangisi ${u.ad} ülkesinin başkentidir?`, cevap:u.b,
          yanlis:others(havuz.map(x => x.b), u.b, 3, r), bilgi:`${flag(u.iso)} ${u.b}, ${u.ad} ülkesinin başkentidir (${u.kita}).`, ek:`<span class="ek-flag sm">${flag(u.iso)}</span>`, kaynak }, day));
      }
    });
    return out;
  }
  // Tarihte bugün (Vikipedi): "Bu olay hangi yılda yaşandı?" Yanlış şıklar aynı günün diğer olaylarının yılları.
  function genBugun(day, n){
    const B = C() && C().bugun, d = ist(), key = `${two(d.getMonth() + 1)}-${two(d.getDate())}`;
    if(!B || B.gun !== key || !(B.items || []).length) return [];
    const r = rng('bugun' + day), years = [...new Set(B.items.map(x => x.yil))];
    const gun = `${d.getDate()} ${MONTHS_LONG[d.getMonth()]}`;
    return shuffle(B.items, r).slice(0, n).map((it, k) => {
      let wrong = years.filter(y => y !== it.yil).sort((a, b) => Math.abs(a - it.yil) - Math.abs(b - it.yil)).slice(0, 6);
      wrong = shuffle(wrong, r).slice(0, 3);
      while(wrong.length < 3){ const y = it.yil + pick([-40, -25, -12, -7, 7, 12, 25, 40], r); if(y !== it.yil && !wrong.includes(y) && y <= d.getFullYear()) wrong.push(y); }
      const fark = Math.min(...wrong.map(y => Math.abs(y - it.yil)));
      return make({ id:`tb-${key}-${it.yil}-${k}`, kat:'Tarihte Bugün', etiket:B.sayfa === 'DEMO' ? 'DEMO' : 'Vikipedi', zorluk:fark <= 5 ? 3 : 2,
        soru:`${gun} · “${it.metin}” Bu olay hangi yılda yaşandı?`, cevap:String(it.yil), yanlis:wrong.map(String),
        bilgi:`${it.yil}: ${it.metin.replace(/^DEMO · /, '')} Bugün tam ${num(d.getFullYear() - it.yil)}. yıl dönümü.`, yil:it.yil, kaynak:`Vikipedi · ${gun} sayfası` }, day);
    });
  }
  // İngilizce tur (Open Trivia DB, CC BY-SA 4.0)
  function genEnglish(day, n){
    const E = (C() && C().ingilizce) || [];
    return shuffle(E, rng('en' + day)).slice(0, n).map(q => make({ ...q, kat:'English', etiket:q.konu || 'World Quiz', en:true,
      bilgi:`Correct answer: ${q.cevap}${q.konu ? ` · ${q.konu}` : ''}. Doğru cevap: ${q.cevap}.`, kaynak:'Open Trivia DB · CC BY-SA 4.0' }, day));
  }

  let poolKey = '', poolCache = [];
  function havuz(){
    const day = dayKey(), c = C();
    if(!c) return [];
    const key = day + '|' + (c.sorular || []).length + '|' + ((c.bugun || {}).t || 0) + '|' + (c.wikidata || []).length + '|' + (c.ingilizce || []).length;
    if(key === poolKey) return poolCache;
    poolKey = key;
    poolCache = [...(c.sorular || []).map(q => make(q, day)), ...genUlke(day, 14), ...genPlaka(day, 8), ...genElement(day, 8), ...genBugun(day, 6), ...genEnglish(day, 8)];
    return poolCache;
  }
  const soru = (id) => havuz().find(q => q.id === id);

  // ───────── merdiven: 15 soru · 1–5 kolay, 6–10 orta, 11–15 zor; art arda aynı kategori gelmez ─────────
  const hedefZ = (slot) => slot < 5 ? 1 : slot < 10 ? 2 : 3;
  function siraliTurlar(seed, pool){
    pool = pool || havuz();
    const r = rng(seed), left = shuffle(pool, r), out = [];
    const take = (z, recent, round) => {
      let best = -1, bs = -1e9;
      for(let i = 0; i < left.length; i++){
        const q = left[i]; let s = -Math.abs(q.z - z) * 10;
        if(recent.includes(q.kat)) s -= recent.indexOf(q.kat) === recent.length - 1 ? 8 : 4;
        const same = round.filter(x => x.kat === q.kat).length; s -= same * 2.5;
        if(['English', 'Tarihte Bugün'].includes(q.kat) && same >= 1) s -= 6;
        if(s > bs){ bs = s; best = i; if(s === 0) break; }
      }
      return best >= 0 ? left.splice(best, 1)[0] : null;
    };
    while(left.length){
      const round = [];
      for(let s = 0; s < 15 && left.length; s++){ const q = take(hedefZ(s), out.slice(-2).map(x => x.kat), round); if(!q) break; round.push(q); out.push(q); }
    }
    return out;
  }

  // ───────── kronoloji: tarihte bugün (yerel + Vikipedi) ─────────
  function tarihteBugun(){
    const n = ist(), key = `${two(n.getMonth() + 1)}-${two(n.getDate())}`, B = C() && C().bugun;
    const items = B && B.gun === key ? (B.items || []) : [];
    return { key, gun:`${n.getDate()} ${MONTHS_LONG[n.getMonth()]}`, items, url:B && B.gun === key ? B.url : '' };
  }
  function enYakin(y){ if(y == null) return null; let best = null, d = 1e9; kronoloji().forEach(k => { const v = Math.abs(k.yil - y); if(v < d){ d = v; best = k; } }); return best; }

  return { API_BASE, qs, esc, two, ist, ago, num, yilLabel, yilOnce, dayKey, DAYS, DAYS_LONG, MONTHS, MONTHS_LONG, HARF,
           hash, rng, shuffle, pick, kindColor, kindIcon, kindChip, kategoriler, yildiz, morse, flag,
           state, start, onUpdate, loadCorpus, loadNews, loadCanli, post, ekler, news, ses, kronoloji, merdiven, baraj,
           havuz, soru, siraliTurlar, hedefZ, tarihteBugun, enYakin, ulkeler };
})();
