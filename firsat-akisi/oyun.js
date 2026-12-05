// Fırsat Akışı — OYUN ÜSTÜ BANT: FM2010, FIFA, PES, CM… hangi oyunu oynarsan oyna, arkada kalır.
// OBS'te TEK tarayıcı kaynağı, 1920 × 1080, orta kısım şeffaf. Kaynağı oyun yakalamanın ÜSTÜNE koy.
//
//   http://127.0.0.1:8765/?katman=oyun
//
//   ÜST   stadyum LED panosu: marka fırsatları / kampanyalar (🇹🇷 yerli önde) · sağda tarih / saat
//   ALT   seans açıkken (hafta içi 09:40–18:10, resmî tatil hariç) BORSA, değilken SKOR
//   ORTA  ara sıra beliren anlık ekranlar: ⚽ canlı skorlar · 🥅 gol anonsu · 🔔 "Mr. Anduv! — şu hesaplardan takip edebilirsiniz"
//
// Adres ekleri (?katman=oyun&…):
//   &ust=0 / &alt=0 / &saat=0   üst bandı / alt bandı / tarih-saati kapat
//   &sure=8                     üst panoda kart süresi (5–30 sn) · &yerli=0 yabancı markaları da kat · &bilgi=1 faydalı bilgi kartlarını aç (varsayılan kapalı) · &reklam=1 duyuru kartlarını aç
//   &skor=360                   canlı skor ekranı kaç saniyede bir (0 = kapalı)
//   &takip=600                  takip ekranı kaç saniyede bir (0 = kapalı)
//   &gol=0|buyuk                gol anonsu: 0 kapalı · buyuk yalnız FB/BJK/GS/TS/A Milli
//   &buyukluk=1                 bant ölçeği (0.6–1.4)
//   &mac=1                      üst panoda her 3 karttan biri MAÇ KARTI: dört büyüklerin (FB, BJK, GS, TS, A Milli) sıradaki maçı + geri sayım, canlıysa skor
//   &mod=borsa|futbol           alt bandı sabitle (prova) · &borsa=http://…  &futbol=http://…  sunucu adresleri
// Prova tuşları: g gol · s canlı skor · t takip ekranı · b alt bandı borsa ↔ skor ↔ saate göre çevir
(function(){
  const qs = new URLSearchParams(location.search);
  if(qs.get('katman') !== 'oyun') return;
  const C = window.OYUN_ICERIK || {};
  const num = (k, def, lo, hi) => { const v = Number(qs.get(k)); return qs.has(k) && !isNaN(v) ? Math.min(hi, Math.max(lo, v)) : def; };
  const YER = qs.get('yerli') !== '0';
  const SURE = num('sure', 8, 5, 30), SCALE = num('buyukluk', 1, .6, 1.4), SKOR = num('skor', 360, 0, 7200), TAKIP = num('takip', 600, 0, 7200);
  const UST = qs.get('ust') !== '0', ALT = qs.get('alt') !== '0', SAAT = qs.get('saat') !== '0', GOL = qs.get('gol') || '', MAC = qs.get('mac') === '1';
  const host = location.hostname || '127.0.0.1', proto = location.protocol === 'https:' ? 'https:' : 'http:';
  const BASE = {
    borsa:  (qs.get('borsa')  || `${proto}//${host}:8766`).replace(/\/$/, ''),
    futbol: (qs.get('futbol') || `${proto}//${host}:8767`).replace(/\/$/, '')
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const two = (n) => String(n).padStart(2, '0');
  const nowS = () => Date.now() / 1000;
  const ist = (t) => { const d = t != null ? new Date(t * 1000) : new Date(); return new Date(d.getTime() + (d.getTimezoneOffset() + 180) * 60000); };
  const hm = (t) => { const d = ist(t); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
  const DAYS = ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'];
  const GUN = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  const MONTHS = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const CAT = { 'Market':'#1f8a70','Teknoloji':'#3d6fd8','Giyim':'#c2417a','Spor':'#e8601c','Taraftar':'#0b2b6b','Oyun':'#6a3fc1','Eğlence':'#b5367a','Ev & Yaşam':'#a2672b','Beyaz Eşya':'#47708a','Kişisel Bakım':'#d0517a','Hobi & Oyuncak':'#e3a21a','Çocuk':'#f08a24','Anne & Bebek':'#e57aa0','Seyahat':'#1f8fb3','Oto & Mobilite':'#555d66','Banka':'#2c4a63','Akaryakıt':'#8a4b1f','Yemek':'#d9481c','Pazaryeri':'#7a4fd1','Evcil Hayvan':'#7d9a2e','Takı & Aksesuar':'#9b7b2a' };

  document.body.classList.add('oyun');
  const root = document.createElement('div');
  root.id = 'og'; root.style.setProperty('--s', SCALE);
  root.innerHTML =
    (UST ? `<div class="og-top"><div class="og-slot" id="ogSlide"></div>${SAAT ? '<div class="og-dt" id="ogDt"></div>' : ''}</div>` : '') +
    (ALT ? `<div class="og-bot" id="ogBot"><b class="og-lab" id="ogLab"></b><div class="og-w"><div class="og-t" id="ogTrack"></div></div><b class="og-cnt" id="ogCnt"></b></div>` : '') +
    `<div class="og-pop" id="ogPop" hidden></div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  function fit(){
    const k = Math.min(innerWidth / 1920, innerHeight / 1080);
    root.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px, ${(innerHeight - 1080 * k) / 2}px) scale(${k})`;
  }
  addEventListener('resize', fit); fit();

  // ═════════ ÜST: LED panosu ═════════
  let list = [], acildi = false;
  function rebuild(){
    try {
      const pool = activeDeals().filter(d => concrete(d) && !d.stale);
      const own = (d) => { const s = String(d.store || '').toLocaleLowerCase('tr-TR'); return YERLI.some(x => !x.off && x.re.test(s)); };   // üst panoda MARKANIN KENDİSİ yerli olmalı (yalnız kart/banka eşleşmesi yetmez)
      const troy = (a) => [...a.filter(d => /^TROY\b/.test(d.store)), ...a.filter(d => !/^TROY\b/.test(d.store))];
      const o = freshOrder(pool), yq = troy(o.filter(d => (qs.get('yerli') === '0' ? isYerli(d) : own(d)))), oq = qs.get('yerli') === '0' ? o.filter(d => !isYerli(d)) : [];   // varsayılan: yalnız yerli & milli markalar (&yerli=0 → karışık)
      const mixed = [];
      while(yq.length || oq.length){ if(yq.length) mixed.push(yq.shift()); if(yq.length) mixed.push(yq.shift()); if(oq.length) mixed.push(oq.shift()); }
      list = cesitle(mixed);
      if(!acildi && list.length){ acildi = true; di = Math.floor(Date.now() / 1000 / SURE) % list.length; }   // açılışta panonun saate göre kaldığı yer
    } catch(e){ list = []; }
  }
  // 31.10 düzeltme: canlı taramada bir banka/mağaza 40 kampanya getirince pano ilk 60 kartta hep aynı 2-3 markayı döndürüyordu.
  // Artık her turda her markadan en çok PER_TUR kart, markalar sırayla (art arda aynı marka yok); bir sonraki turda o markanın SIRADAKİ kampanyaları gelir.
  const PER_TUR = 2, ptr = new Map();
  let tur = 0;
  // 01.11 (Emre): yayın yenilenince pano hep aynı kampanyalarla baştan başlamasın —
  // markaların sırası güne göre karışır, her markanın kaçıncı kampanyasından başlanacağı ve panonun kaldığı yer saate göre bulunur;
  // art arda aynı kategori/marka gelmesin (bir o bir bu bir şu)
  const gunTohum = () => { const d = new Date(); return d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate(); };
  function karistir(a, tohum){
    let t = tohum >>> 0; const r = () => { t += 0x6D2B79F5; let x = Math.imul(t ^ t >>> 15, 1 | t); x ^= x + Math.imul(x ^ x >>> 7, 61 | x); return ((x ^ x >>> 14) >>> 0) / 4294967296; };
    for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const saatBaz = () => Math.floor(Date.now() / (SURE * 1000 * 60));   // ~her 60 kartta bir her markanın sıradaki kampanyası
  function cesitle(arr){
    const by = new Map();
    for(const d of arr){ const k = sk(d); if(!by.has(k)) by.set(k, []); by.get(k).push(d); }
    const kuyruk = karistir([...by.entries()], gunTohum()).map(([k, v]) => { const p0 = (ptr.has(k) ? ptr.get(k) : saatBaz()) % v.length; return [k, [...v.slice(p0), ...v.slice(0, p0)].slice(0, PER_TUR)]; });
    const ham = [];
    for(let i = 0; i < PER_TUR; i++) for(const [, v] of kuyruk) if(v[i]) ham.push(v[i]);
    const out = [];
    while(ham.length){
      const o = out[out.length - 1];
      let k = 0; while(o && k < ham.length - 1 && k < 8 && (ham[k].category === o.category || sk(ham[k]) === sk(o))) k++;
      out.push(ham.splice(k, 1)[0]);
    }
    return out;
  }
  function turAtla(){   // tur bitti: her markanın göstergesini ilerlet, listeyi yeniden kur
    tur++;
    const sayi = new Map(); list.forEach(d => { const k = sk(d); sayi.set(k, (sayi.get(k) || 0) + 1); });
    for(const [k, c] of sayi) ptr.set(k, (ptr.has(k) ? ptr.get(k) : saatBaz()) + c);
    rebuild(); di = 0;
  }
  const sk = (d) => { try { return merchantKey(d.store).replace(/\s+×\s.*$/, ''); } catch(e){ return d.store; } };
  const flag = (d) => { try { return isYerli(d) ? '🇹🇷 ' : ''; } catch(e){ return ''; } };
  const endTxt = (d) => {
    try {
      const k = daysLeft(d);
      if(k === null) return 'Süre belirtilmemiş';
      if(k === 0) return '⏰ SON GÜN';
      if(k === 1) return '⏰ Yarın bitiyor';
      const e = parseDate(d.end);
      return `${e.getDate()} ${MONTHS[e.getMonth()]} · ${k} gün`;
    } catch(e){ return ''; }
  };
  // kampanya süre aralığı: metinde "15.10.2026 - 22.10.2026" varsa başlangıç–bitiş, yoksa bitiş
  function periodTxt(d){
    try {
      const t = String(d.title || '') + ' ' + String(d.detail || '');
      const m = /(\d{1,2})\.(\d{1,2})\.(\d{4})[^\d]{1,16}?(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(t.replace(/\d{1,2}:\d{2}/g, ' '));
      const S = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
      if(m) return `${+m[1]} ${S[m[2] - 1]} – ${+m[4]} ${S[m[5] - 1]}`;
      const e = parseDate(d.end);
      return e ? `${e.getDate()} ${S[e.getMonth()]}'a kadar` : 'Süresiz';
    } catch(e){ return ''; }
  }
  // teklifin NE KAPSADIĞINI anlatan kısa alt satır (ör. "₺800 üzerine ₺400 indirim · seçili ürünlerde")
  function scopeTxt(d, off){
    try {
      const raw = String(d.title || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim();
      const all = (raw + ' ' + String(d.detail || '')).toLocaleLowerCase('tr-TR');
      let first = raw.split(/(?<=[.!?])\s/)[0].replace(/[.!]+$/, '').replace(/…$/, '').trim();
      if(first.length > 54) first = first.slice(0, 52).replace(/\s+\S*$/, '') + '…';
      const same = first.toLocaleLowerCase('tr-TR') === String(off).toLocaleLowerCase('tr-TR');
      const sc = /seçili ürün/.test(all) ? 'seçili ürünlerde' : /tüm ürün|tüm sepet|her alışveriş/.test(all) ? 'tüm ürünlerde' : /indirimsiz ürün/.test(all) ? 'indirimsiz ürünlerde' : '';
      const parts = [];
      if(first && !same && first.length > 3 && !/^(kupon kodu|kurumsal)/i.test(first) && !/\d{4}|saat \d|tarihleri/.test(first)) parts.push(first);
      if(sc && !parts.join(' ').toLocaleLowerCase('tr-TR').includes(sc)) parts.push(sc);
      return parts.join(' · ');
    } catch(e){ return ''; }
  }
  let n = 0, di = 0, bi = 0, ri = 0;
  function slideHTML(){
    n++;
    const bil = C.bilgiler || [], rek = C.reklamlar || [], bilOk = bil.length && qs.get('bilgi') === '1';
    let kind = 'deal';
    if(n % 7 === 0 && rek.length && qs.get('reklam') === '1') kind = 'reklam';
    else if(n % 4 === 0 && bilOk) kind = 'bilgi';
    if(kind === 'deal' && !list.length) kind = bilOk ? 'bilgi' : 'bos';
    if(MAC && n % 3 === 0){ const h = macHTML(); if(h) return h; }
    if(kind === 'bilgi') return `<div class="og-b" style="--c:#3d6fd8"><span class="og-br">💡 BİLGİ</span><span class="og-tx">${esc(bil[bi++ % bil.length])}</span></div>`;
    if(kind === 'reklam') return `<div class="og-b" style="--c:#e8601c"><span class="og-br">📣 DUYURU</span><span class="og-tx">${esc(rek[ri++ % rek.length])}</span></div>`;
    if(kind === 'bos') return `<div class="og-b" style="--c:#3d6fd8"><span class="og-br">🛍️ FIRSATLAR</span><span class="og-tx">Kampanyalar yükleniyor…</span></div>`;
    if(di >= list.length) turAtla();
    if(!list.length) return `<div class="og-b" style="--c:#3d6fd8"><span class="og-br">🛍️ FIRSATLAR</span><span class="og-tx">Kampanyalar yükleniyor…</span></div>`;
    const d = list[di++];
    let off = d.offer, isNew = false, dl = null;
    try { off = offerText(d); isNew = isFresh(d); dl = daysLeft(d); } catch(e){}
    const sub = scopeTxt(d, off), per = periodTxt(d);
    const left = dl === 0 ? '<em class="hot">SON GÜN</em>' : dl === 1 ? '<em class="hot">YARIN BİTİYOR</em>' : dl !== null ? `<em>${dl} gün kaldı</em>` : '<em>süre belirtilmemiş</em>';
    const perShown = dl === null && per === 'Süresiz' ? '' : per;
    return `<div class="og-b og-cols" style="--c:${CAT[d.category] || '#173b40'}"><span class="og-br">${esc(flag(d) + sk(d))}</span><span class="og-c og-th"><span class="og-of ${(() => { const L = String(off).length; return L <= 14 ? '' : L <= 22 ? 'long' : L <= 34 ? 'xl' : 'xxl'; })()}">${esc(off)}</span></span><span class="og-c og-kp">${sub ? esc(sub) : '<i>—</i>'}</span><span class="og-c og-pr">${perShown ? `<b>${esc(perShown)}</b>` : ''}${left}</span></div>`;
  }
  // ── maç kartı (&mac=1): dört büyüklerin sıradaki maçı (36 saat öncesinden) ya da canlı maçı ──
  function nextBig4(){
    const live = evs().filter(e => isLive(e) && BIG4(e)).sort((a, b) => weight(a) - weight(b))[0]; if(live) return live;
    const t = nowS();
    return evs().filter(e => e.st === 'pre' && BIG4(e) && e.t > t && e.t - t < 36 * 3600 && !['ERT', 'İPT'].includes(e.lbl)).sort((a, b) => a.t - b.t)[0];
  }
  const cdTxt = (t) => { const x = Math.max(0, Math.round(t - nowS())), h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), s2 = x % 60; return `${h ? h + ':' : ''}${two(m)}:${two(s2)}`; };
  function whenTxt(t){
    if(dayKey(t) === dayKey(nowS())) return ist(t).getHours() >= 17 ? 'BU AKŞAM' : 'BUGÜN';
    if(dayKey(t) === dayKey(nowS() + 86400)) return 'YARIN';
    return GUN[ist(t).getDay()].toLocaleUpperCase('tr-TR');
  }
  function macHTML(){
    const e = nextBig4(); if(!e) return '';
    const l = league(e.lg), live = isLive(e);
    return `<div class="og-b og-mc ${live ? 'is-live' : ''}" style="--c:${live ? '#e3262c' : '#2fa45f'}">` +
      `<span class="og-br">${live ? '● CANLI' : '⚽ ' + whenTxt(e.t)}</span>` +
      `<span class="og-mc-t">${kit(e.h)}<b class="og-mc-v" data-e="${esc(e.id)}">${live ? score(e) : 'v'}</b>${kit(e.a)}</span>` +
      `<span class="og-mc-i"><b>${live ? esc(status(e)) : hm(e.t)}</b><small>${esc(l.ulke)} ${esc(l.ad)}</small></span>` +
      (live ? '' : e.t - nowS() < 24 * 3600 ? `<span class="og-mc-cd" data-t="${e.t}">⏳ ${cdTxt(e.t)}</span>` : '') + `</div>`;
  }
  if(MAC) setInterval(() => {
    root.querySelectorAll('.og-mc-cd[data-t]').forEach(el => { el.textContent = '⏳ ' + cdTxt(Number(el.dataset.t)); });
    root.querySelectorAll('.og-mc-v[data-e]').forEach(el => { const e = evs().find(x => x.id === el.dataset.e); if(e && isLive(e)) el.textContent = score(e); });
  }, 1000);
  function nextSlide(){
    const el = $('#ogSlide'); if(!el) return;
    el.innerHTML = `<div class="og-card">${slideHTML()}</div>`;
  }
  function clock(){
    const el = $('#ogDt'); if(!el) return;
    const d = ist(); el.innerHTML = `<small>${d.getDate()} ${MONTHS[d.getMonth()]} ${GUN[d.getDay()]}</small><b>${hm()}</b>`;
  }

  // ═════════ veri ═════════
  const S = { market:null, mOk:0, scores:null, sOk:0 };
  async function getJSON(url){ const r = await fetch(url, { cache:'no-store' }); if(!r.ok) throw new Error(r.status); return r.json(); }
  async function loadMarket(){ try { S.market = await getJSON(BASE.borsa + '/api/market'); S.mOk = Date.now(); } catch(e){} renderBand(); }
  async function loadScores(){ try { S.scores = await getJSON(BASE.futbol + '/api/scores'); S.sOk = Date.now(); } catch(e){} renderBand(); detectGoals(); }
  const isFreshT = (t) => t && Date.now() - t < 3 * 60 * 1000;
  const up = { borsa: () => isFreshT(S.mOk) && S.market && (S.market.stocks || []).length > 0,
               futbol: () => isFreshT(S.sOk) && S.scores && (S.scores.events || []).length > 0 };

  const tatilMi = () => { const d = ist(); return (C.tatiller || []).includes(`${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`); };
  function seansAcik(){
    if(tatilMi()) return false;
    if(isFreshT(S.mOk) && S.market && S.market.session) return !!S.market.session.open;
    const d = ist(), wd = d.getDay(), m = d.getHours() * 60 + d.getMinutes();
    return wd >= 1 && wd <= 5 && m >= 9 * 60 + 40 && m < 18 * 60 + 10;
  }
  let manual = null;
  const FORCED = ['borsa', 'futbol'].includes(qs.get('mod')) ? qs.get('mod') : null;
  const wantKind = () => manual || FORCED || (seansAcik() ? 'borsa' : 'futbol');

  const NF = [0, 1, 2, 3, 4].map(d => new Intl.NumberFormat('tr-TR', { minimumFractionDigits:d, maximumFractionDigits:d }));
  const price = (p, d) => p == null ? '—' : NF[d ?? (p >= 1 ? 2 : 4)].format(p);
  const mprice = (s) => s.k === 'doviz' ? price(s.p, 4) : s.k === 'hisse' ? price(s.p) : price(s.p, 2);
  const pct = (x) => x == null ? '—' : `${x > 0 ? '+' : x < 0 ? '−' : ''}%${NF[2].format(Math.abs(x))}`;
  const arrow = (x) => x > 0 ? '▲' : x < 0 ? '▼' : '■';
  const dir = (x) => x > 0 ? 'up' : x < 0 ? 'down' : 'flat';
  const MK_NAME = { XU100:'BIST 100', XU050:'BIST 50', XU030:'BIST 30', XBANK:'BIST Banka', USDTRY:'💵 Dolar', EURTRY:'💶 Euro', GBPTRY:'💷 Sterlin', GRAM:'🥇 Gram altın', ONS:'🥇 Ons altın $', GRAMGUMUS:'🥈 Gram gümüş', GUMUS:'🥈 Ons gümüş $', BRENT:'🛢️ Brent $' };
  const bItem = (s) => `<span data-s="${esc(s.s)}"><b>${esc(s.k === 'hisse' ? s.s : (MK_NAME[s.s] || s.n))}</b><u>${mprice(s)}</u><em class="${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</em></span>`;

  const evs = () => (S.scores && S.scores.events) || [];
  const leagues = () => (S.scores && S.scores.leagues) || [];
  const league = (id) => leagues().find(l => l.id === id) || { id, ad:id, kisa:'?', ulke:'', renk:'#36505a', sira:99 };
  const isLive = (e) => e.st === 'in';
  const score = (e) => e.st === 'pre' ? '–' : `${e.h.sc ?? 0}–${e.a.sc ?? 0}`;
  const status = (e) => e.st === 'pre' ? (e.lbl && ['ERT','İPT'].includes(e.lbl) ? e.lbl : hm(e.t)) : (e.lbl || (e.st === 'post' ? 'MS' : 'CANLI'));
  const dayKey = (t) => { const d = ist(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
  const weight = (e) => (e.h.tr || e.a.tr ? 0 : 100) + league(e.lg).sira;
  const FOCUS = () => (S.scores && S.scores.focus) || ['Fenerbahçe', 'Beşiktaş', 'Galatasaray', 'Trabzonspor', 'Türkiye'];
  const BIG4 = (e) => { if(e.sport === 'basket') return false; const L = FOCUS(); return L.includes(e.h.n) || L.includes(e.a.n); };
  const lum = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if(!m) return .3; const v = parseInt(m[1], 16);
    return [v >> 16, (v >> 8) & 255, v & 255].map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }).reduce((a, x, i) => a + x * [.2126, .7152, .0722][i], 0); };
  const kit = (t) => `<span class="og-k" style="--a:${esc(t.c1 || '#36505a')};--b:${esc(t.c2 || '#fff')};--i:${lum(t.c1) > .45 ? '#10181a' : '#fff'}">${esc(t.ab || t.n.slice(0, 3).toUpperCase())}</span>`;
  function tkStatus(e){
    if(isLive(e)) return `<em class="lv"><i></i>${esc(status(e))}</em>`;
    if(e.st === 'post') return `<em class="ms">${esc(status(e))}</em>`;
    return `<em class="pre">${dayKey(e.t) === dayKey(nowS()) ? '' : esc(DAYS[ist(e.t).getDay()]) + ' '}${esc(status(e))}</em>`;
  }
  const fItem = (e) => `<span class="${isLive(e) ? 'live' : ''}" data-e="${esc(e.id)}">${tkStatus(e)}<b>${esc(e.h.n)}</b><u>${score(e)}</u><b>${esc(e.a.n)}</b></span>`;

  // ═════════ ALT: BORSA / SKOR ═════════
  const bot = () => $('#ogBot'), lab = () => $('#ogLab'), cnt = () => $('#ogCnt'), track = () => $('#ogTrack');
  let band, empty = null, trackKey = '';
  function setTrack(html, pxPerSec, minSecs){
    const tr = track(); tr.innerHTML = html + html;
    // Kayma süresi bandın gerçek uzunluğundan hesaplanır. Sayfa gizliyken (ör. birleşik yayında çerçeve henüz açılmamışken)
    // uzunluk 0 ölçülür ve süre en kısaya düşüp bant çok hızlı akıyordu (16.10): ölçülebilene kadar bekle.
    const apply = () => { const w = tr.scrollWidth; if(!w){ setTimeout(apply, 500); return; } tr.style.setProperty('--D', Math.max(minSecs, Math.round(w / 2 / pxPerSec)) + 's'); };
    requestAnimationFrame(apply);
  }
  function bandBorsa(){
    const M = S.market, all = (M.stocks || []).slice();
    const x100 = all.filter(s => s.x100), lst = (x100.length ? x100 : all).sort((a, b) => a.s.localeCompare(b.s, 'tr'));
    const mk = M.markets || [], ses = M.session || {};
    cnt().innerHTML = '';   // sabit BIST 100 kutusu kaldırıldı: endeksler zaten akışta
    lab().innerHTML = `${ses.open ? '<i></i>' : ''}`;
    const key = 'b:' + lst.map(s => s.s).join() + '|' + mk.map(s => s.s).join();
    if(key !== trackKey){
      trackKey = key;
      const idx = mk.filter(m => m.k === 'endeks'), fx = mk.filter(m => m.k !== 'endeks');
      let html = `<span class="og-note">⏱ ${M.delayMin ? M.delayMin + ' dk gecikmeli · ' : ''}yatırım tavsiyesi değildir</span><span class="og-ltr">📊</span>` + idx.map(bItem).join('');
      if(fx.length) html += `<span class="og-ltr">₺</span>` + fx.map(bItem).join('');
      let letter = '';
      for(const s of lst){ const L = s.s[0]; if(L !== letter){ letter = L; html += `<span class="og-ltr">${esc(L)}</span>`; } html += bItem(s); }
      setTrack(html, 85, 60);
    } else {
      const by = Object.fromEntries([...all, ...mk].map(s => [s.s, s]));
      track().querySelectorAll('[data-s]').forEach(el => { const s = by[el.dataset.s]; if(!s) return;
        el.querySelector('u').textContent = mprice(s); const em = el.querySelector('em'); em.className = dir(s.chp); em.textContent = `${arrow(s.chp)} ${pct(s.chp)}`; });
    }
  }
  function bandFutbol(){
    const t = nowS();
    let w = evs().filter(e => e.t > t - 30 * 3600 && e.t < t + 30 * 3600 && e.lbl !== 'İPT');
    if(w.length < 6) w = evs().filter(e => e.t > t - 4 * 86400 && e.t < t + 5 * 86400);
    if(w.length > 120) w = w.filter(e => isLive(e) || (e.t > t - 6 * 3600 && e.t < t + 12 * 3600));
    const gr = {}; w.forEach(e => (gr[e.lg] = gr[e.lg] || []).push(e));
    const groups = Object.keys(gr).sort((a, b) => league(a).sira - league(b).sira).map(lid => [lid, gr[lid].sort((a, b) => (isLive(b) - isLive(a)) || a.t - b.t)]);
    const L = evs().filter(isLive), nx = evs().filter(e => e.st === 'pre' && e.t > t).sort((a, b) => a.t - b.t || weight(a) - weight(b))[0];
    cnt().innerHTML = L.length ? `<span>${L.length}</span> CANLI MAÇ` : nx ? `Sıradaki <span>${dayKey(nx.t) === dayKey(t) ? '' : esc(DAYS[ist(nx.t).getDay()]) + ' '}${hm(nx.t)}</span>` : '⚽';
    lab().innerHTML = `${L.length ? '<i></i>' : ''}`;
    if(!groups.length){ track().innerHTML = '<span>Önümüzdeki günlerde maç bulunamadı</span>'; trackKey = ''; return; }
    const key = 'f:' + groups.map(([l, gg]) => l + ':' + gg.map(e => e.id).join()).join('|');
    if(key !== trackKey){
      trackKey = key;
      setTrack(groups.map(([lid, gg]) => { const l = league(lid); return `<span class="og-grp" style="--l:${esc(l.renk)}">${esc(l.ulke)} ${esc(l.ad)}</span>` + gg.map(fItem).join(''); }).join(''), 90, 50);
    } else {
      const by = Object.fromEntries(evs().map(e => [e.id, e]));
      track().querySelectorAll('[data-e]').forEach(el => { const e = by[el.dataset.e]; if(!e) return;
        el.querySelector('u').textContent = score(e); el.querySelector('em').outerHTML = tkStatus(e); el.classList.toggle('live', isLive(e)); });
    }
  }
  function renderBand(){
    if(!ALT || !bot()) return;
    const w = wantKind(), o = w === 'borsa' ? 'futbol' : 'borsa';
    const m = up[w]() ? w : up[o]() ? o : null;
    const shown = m || w, isEmpty = !m;
    if(shown !== band || isEmpty !== empty){
      band = shown; empty = isEmpty; trackKey = '';
      bot().classList.toggle('og-borsa', shown === 'borsa'); bot().classList.toggle('og-futbol', shown === 'futbol'); bot().dataset.bant = shown;
    }
    if(isEmpty){ lab().innerHTML = ''; cnt().innerHTML = ''; if(!trackKey){ trackKey = 'x'; track().innerHTML = '<span>Veri bekleniyor…</span>'; } return; }
    if(band === 'borsa') bandBorsa(); else bandFutbol();
  }

  // ═════════ ORTA: anlık ekranlar ═════════
  let cur = null; const pq = [];
  function showNext(){
    if(cur || !pq.length) return;
    cur = pq.shift();
    const el = $('#ogPop');
    el.className = `og-pop og-${cur.kind}`; el.style.setProperty('--d', cur.ms + 'ms'); el.innerHTML = cur.html; el.hidden = false;
    void el.offsetWidth; el.classList.add('go');
    cur.timer = setTimeout(endPop, cur.ms);
  }
  function endPop(){
    if(cur) clearTimeout(cur.timer);
    const el = $('#ogPop'); el.hidden = true; el.classList.remove('go'); el.innerHTML = ''; cur = null;
    setTimeout(showNext, 500);
  }
  function pushPop(kind, html, ms, urgent){
    const it = { kind, html, ms };
    if(urgent){ pq.unshift(it); if(cur && cur.kind !== 'gol') endPop(); else showNext(); }
    else { pq.push(it); showNext(); }
  }

  function doSkor(){
    const all = evs().filter(isLive); if(!all.length) return;
    const rank = (e) => (BIG4(e) ? 0 : 1000) + weight(e);
    const L = all.slice().sort((a, b) => rank(a) - rank(b)).slice(0, 7);
    const rows = L.map(e => { const l = league(e.lg);
      return `<div class="og-sr ${e.h.tr || e.a.tr ? 'tr' : ''}"><span class="lg" style="--l:${esc(l.renk)}">${esc(l.kisa)}</span><span class="mn">${esc(status(e))}</span><span class="h">${esc(e.h.n)}</span><b class="sc">${score(e)}</b><span class="a">${esc(e.a.n)}</span></div>`; }).join('');
    pushPop('skor', `<div class="og-sk"><h2><i></i>CANLI SKORLAR<small>${all.length} maç sürüyor</small></h2>${rows}</div>`, 12000);
  }
  function doTakip(){
    const H = C.hesaplar || []; if(!H.length) return;
    pushPop('takip', `<div class="og-tk"><h3>Mr. Anduv!</h3><p>şu hesaplardan takip edebilirsiniz</p><div class="ch">${H.map(h => `<span style="--pc:${esc(h.c || '#ffd23f')}"><b>${esc(h.p)}</b>${esc(h.ad || '')}</span>`).join('')}</div></div>`, 12000);
  }
  const prev = {}; let primed = false;
  const goalOK = (e) => GOL === 'buyuk' ? BIG4(e) : (!!league(e.lg).ana || BIG4(e));
  function pushGoal(e, side){
    const t = e[side], l = league(e.lg), g = [...(e.g || [])].reverse().find(x => x.s === side);
    pushPop('gol', `<div class="og-g" style="--a:${esc(t.c1 || '#36505a')};--b:${esc(t.c2 || '#fff')};--i:${lum(t.c1) > .45 ? '#10181a' : '#fff'}"><div class="og-gw">GOOOL!</div>` +
      `<div class="og-gb"><span class="og-lgb" style="--l:${esc(l.renk)}">${esc(l.kisa)}</span>${kit(e.h)}<b>${score(e)}</b>${kit(e.a)}<em>${esc(status(e))}</em></div>` +
      `<div class="og-gp">⚽ ${esc(t.n)}${g && g.p ? ' · ' + esc(g.p) : ''}</div></div>`, 7000, true);
  }
  function detectGoals(){
    if(GOL === '0') return;
    for(const e of evs()){
      if(e.sport === 'basket') continue;
      const sc = `${e.h.sc ?? 0}-${e.a.sc ?? 0}`, p = prev[e.id];
      prev[e.id] = { sc };
      if(!primed || !p || nowS() - e.t > 4 * 3600) continue;
      if(p.sc !== sc && e.st !== 'pre'){
        const [ph, pa] = p.sc.split('-').map(Number), side = (e.h.sc ?? 0) > ph ? 'h' : (e.a.sc ?? 0) > pa ? 'a' : null;
        if(side && goalOK(e)) pushGoal(e, side);
      }
    }
    primed = true;
  }

  // ═════════ döngü ═════════
  new MutationObserver(() => { rebuild(); renderBand(); }).observe(document.querySelector('#updateTime') || document.body, { childList:true, characterData:true, subtree:true });
  rebuild(); renderBand();
  if(UST){ nextSlide(); setInterval(nextSlide, SURE * 1000); }
  clock(); setInterval(clock, 10000);
  setInterval(renderBand, 5000);
  loadMarket(); loadScores();
  setInterval(loadMarket, 60000);
  setInterval(loadScores, 15000);
  if(SKOR) setTimeout(() => { doSkor(); setInterval(doSkor, SKOR * 1000); }, Math.min(45000, SKOR * 1000));
  if(TAKIP) setTimeout(() => { doTakip(); setInterval(doTakip, TAKIP * 1000); }, Math.min(90000, TAKIP * 1000));
  try { FA_IMZA.render(); } catch(e){}

  const BOOT = Date.now(); let errs = 0;
  addEventListener('error', () => { if(++errs > 25) location.reload(); });
  setInterval(() => { errs = Math.max(0, errs - 5); }, 120000);
  setInterval(() => { if(Date.now() - BOOT > 6 * 3600 * 1000 && !cur && !pq.length) location.reload(); }, 60000);

  addEventListener('keydown', (e) => {
    if(e.key === 'b'){ manual = manual === null ? 'borsa' : manual === 'borsa' ? 'futbol' : null; renderBand(); }
    if(e.key === 'g'){ const x = evs().find(isLive) || evs().find(q => q.sport !== 'basket'); if(x) pushGoal(x, 'h'); }
    if(e.key === 's') doSkor();
    if(e.key === 't') doTakip();
  });
  window.OYUN = {
    ver: (m, sc) => { if(m){ S.market = m; S.mOk = Date.now(); } if(sc){ S.scores = sc; S.sOk = Date.now(); } renderBand(); if(sc) detectGoals(); },
    tani: () => ({ bant: band, bos: empty, seansAcik: seansAcik(), tatil: tatilMi(), borsa: up.borsa(), futbol: up.futbol(), firsat: list.length, kart: n, olay: evs().length, canli: evs().filter(isLive).length, pop: cur ? cur.kind : null, sira: pq.length })
  };
})();
