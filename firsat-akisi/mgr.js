// Fırsat Akışı — “Menajer modu” yayın görünümü.
// Kampanyalar bir menajerlik oyununun haber merkezine düşen mesajlar gibi akar:
// takvim şeridi · gezinti çubuğu · başlık bandı · gelen kutusu · haber paneli + mağaza kartı · skor bandı.
// ?yayin=1 → menajer modu (varsayılan) · ?yayin=1&gorunum=klasik → eski kart düzeni.
(function(){
  const qs = new URLSearchParams(location.search);
  if(qs.get('yayin') !== '1' || qs.get('gorunum') === 'klasik') return;
  document.body.classList.add('mgr-mode');

  // Uygulamanın kendi yayın ara ekranını devre dışı bırak; menajer modu kendi akışını yönetir.
  window.showInterstitial = showInterstitial = function(){};
  window.hideInterstitial = hideInterstitial = function(){ interstitialOpen = false; };

  // Her ekran en az 5 sn kalır; ?sayfa=12 ile mesaj süresi (5–60 sn) değişir. Tablo dolu FM ekranları 1,5 kat uzun kalır.
  const SECS = Math.min(60, Math.max(5, Number(qs.get('sayfa')) || (typeof PAGE_SECONDS === 'number' ? PAGE_SECONDS : 12)));
  const esc = escapeHTML;
  const face = () => (window.PARS_SVG || '').replace('viewBox="0 0 200 150"', 'viewBox="104 2 78 80"');
  const DAYS = ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'];
  const DAYS_LONG = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  const MONTHS = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
  const CAT_COLOR = { 'Market':'#1f8a70','Teknoloji':'#3d6fd8','Giyim':'#c2417a','Spor':'#e8601c','Taraftar':'#0b2b6b','Oyun':'#6a3fc1','Eğlence':'#b5367a','Ev & Yaşam':'#a2672b','Beyaz Eşya':'#47708a','Kişisel Bakım':'#d0517a','Hobi & Oyuncak':'#e3a21a','Çocuk':'#f08a24','Anne & Bebek':'#e57aa0','Seyahat':'#1f8fb3','Oto & Mobilite':'#555d66','Banka':'#2c4a63','Akaryakıt':'#8a4b1f','Yemek':'#d9481c','Pazaryeri':'#7a4fd1','Evcil Hayvan':'#7d9a2e','Takı & Aksesuar':'#9b7b2a' };
  const CLUB = { fb:['#0b2b6b','#ffd200'], bjk:['#111','#fff'], gs:['#a90432','#fdb912'], ts:['#6d0b2a','#4fa3d8'] };

  // ───────────── iskelet ─────────────
  const root = document.createElement('div');
  root.id = 'mgr';
  root.innerHTML = `
    <div class="m-cal" id="mCal"></div>
    <div class="m-nav">
      <span class="m-btn m-back">◀ Geri</span><span class="m-btn m-dim">İleri ▶</span>
      <span class="m-btn m-ico">🏠</span><span class="m-btn">Fıstık ▾</span><span class="m-btn">Fırsatlar ▾</span><span class="m-btn">Türkiye ▾</span><span class="m-btn">Dünya ▾</span><span class="m-btn m-ico">?</span>
      <span class="m-search">🔍 <i id="mSearch"></i></span>
      <span class="m-btn m-fa">FA ▾</span>
    </div>
    <div class="m-continue" id="mContinue"><b>➜</b><span>Devam</span><i id="mContFill"></i></div>
    <div class="m-band">
      <div class="m-crest">${face()}</div>
      <div class="m-title"><h1>Fırsat Akışı</h1><span id="mSub">Haber Merkezi</span></div>
      <div class="m-right">
        <span class="music-badge m-music" aria-hidden="true"><em class="mb-note">♫</em><i></i><i></i><i></i><i></i><i></i><span class="m-sig">Mr. Anduv!</span></span>
        <span class="m-live"><i></i>CANLI</span>
        <time id="mClock">--:--</time>
      </div>
      <div class="m-tabs"><span data-t="genel">🏠 Genel Bakış</span><span data-t="mesaj" class="on">📰 Haberler ve Mesajlar</span><span data-t="lig">🏆 Fırsat Ligi</span><span data-t="yerli">🇹🇷 Yerli Vitrin</span><span data-t="takvim">📅 Takvim</span><span data-t="not">📒 Not Defteri</span></div>
    </div>
    <div class="m-sub"><span class="on">Gelen Kutusu</span><span>Haberler</span><span>Abonelikler</span><span>Basın Toplantısı</span><span>Takvim</span><span class="m-note" id="mNote"></span></div>
    <div class="m-main" id="mMain">
      <div class="m-inbox-head"><h2 id="mInboxTitle">Gelen Kutusu</h2><span class="m-filter-search">🔍</span><span class="m-btn">Filtre ▾</span></div>
      <div class="m-table">
        <div class="m-th"><span></span><span>Başlık</span><span>Tür</span><span>Tarih</span></div>
        <div class="m-rows" id="mRows"></div>
      </div>
      <div class="m-msg" id="mMsg"></div>
      <div class="interstitial m-ix" id="mIx" hidden></div>
      <div class="m-modal" id="mModal" hidden></div>
    </div>
    <div class="m-ticker"><div class="m-tk-label"><i></i>FIRSAT SKORLARI</div><div class="m-tk-win"><div class="m-tk-track" id="mTrack"></div></div><div class="m-tk-count" id="mCount"></div></div>`;
  document.body.appendChild(root);
  const $m = (s) => root.querySelector(s);

  // 1920×1080 tuval: pencere ne olursa olsun orantılı ölçeklenir (OBS’de birebir).
  function fit(){
    const k = Math.min(innerWidth / 1920, innerHeight / 1080);
    root.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px, ${(innerHeight - 1080 * k) / 2}px) scale(${k})`;
  }
  addEventListener('resize', fit); fit();

  // ───────────── yardımcılar ─────────────
  const hash = (s) => { let h = 0; for(const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  const pick = (arr, seed) => arr[hash(seed) % arr.length];
  const pctOf = (d) => Number(((d.offer || '').match(/%\s?(\d{2,3})/) || [])[1] || 0);
  const ek = (store) => { // Türkçe ek uyumu (app.js · trEk): “n11’de”, “Nike’ta”, “BİM’den”
    const s = merchantKey(store).replace(/\s+×\s.*$/, '');
    return { name:s, loc: trEk(s, 'loc'), abl: trEk(s, 'abl') };
  };
  function headline(d){
    if(d.headline) return d.headline;
    const n = daysLeft(d), s = ek(d.store), free = /bedava|ücretsiz|hediye/i.test(`${d.offer} ${d.title}`), p = pctOf(d);
    if(d.club) return pick([`${s.abl} taraftara özel fırsat`, `${s.name} taraftarı sevindirdi`], d.id);
    if(typeof isFresh === 'function' && isFresh(d)) return pick([`${s.name} yeni fırsatını açıkladı`, `Son dakika: ${s.loc} ${offerText(d)}`, `${s.name} fırsat bombasını patlattı`, `${s.name} sürprizi: ${offerText(d)}`, `${s.loc} yeni kampanya başladı`, `Sıcak gelişme: ${s.name} ${offerText(d)}`], d.id + d.title);
    if(n === 0) return `${s.loc} son gün: kampanya bu gece bitiyor`;
    if(n === 1) return `${s.loc} kampanya yarın sona eriyor`;
    if(d.oldPrice && d.newPrice) return `${s.loc} fiyat düştü: ${tl(d.newPrice)}`;
    if(free) return pick([`${s.abl} hediyeli kampanya`, `${s.name} “bedava” dedi`], d.id);
    if(p >= 40) return `${s.loc} ${trEk('%' + p, 'dat')} varan indirim`;
    if(d.friend) return `Dost vitrini: ${s.name} sahneye çıktı`;
    if(d.category === 'Market') return pick([`${s.name} kataloğunu yayımladı`, `Market cephesinde ${s.name} hamlesi`], d.id);
    return pick([`${s.name} kampanyasını duyurdu`, `${s.abl} yeni fırsat`, `${s.name}: ${offerText(d)}`, `${s.loc} ${offerText(d)}`, `${s.name} sahaya iddialı çıktı`], d.id + d.title);
  }
  const typeOf = (d) => d.club ? 'Taraftar' : d.live ? 'Canlı tarama' : (d.category || 'Fırsat');
  const dateOf = (d) => { const t = new Date(freshness(d)); const now = new Date(); const sameDay = t.toDateString() === now.toDateString();
    return `${DAYS[t.getDay()]} ${t.getDate()} ${MONTHS[t.getMonth()]} ${sameDay ? (t.getHours() < 12 ? 'ÖÖ' : 'ÖS') : ''}`.trim(); };
  const origin = (d) => isYerli(d) ? '🇹🇷 Yerli' : isYabanci(d) ? '🌍 Yabancı' : '—';

  // ───────────── akış verisi ─────────────
  let list = [], idx = 0, step = 0, seen = new Set(), ixTimer = null;
  function rebuild(){
    const pool = activeDeals().filter(d => concrete(d) && !d.stale);
    const prev = list[idx] && list[idx].id;
    // İzleyici isteği: yerli ve milli öne çıksın → her 3 haberden 2’si yerli (yerli varken), tazelik sırası kendi içinde korunur.
    // TROY (yerli ödeme sistemi) kampanyaları her turda yerli kuyruğun başında
    const troyFirst = (a) => [...a.filter(d => /^TROY\b/.test(d.store)), ...a.filter(d => !/^TROY\b/.test(d.store))];
    const ordered = freshOrder(pool), yq = troyFirst(ordered.filter(d => isYerli(d))), oq = ordered.filter(d => !isYerli(d));
    list = [];
    while(yq.length || oq.length){
      if(yq.length) list.push(yq.shift()); if(yq.length) list.push(yq.shift());
      if(oq.length) list.push(oq.shift());
    }
    const at = prev ? list.findIndex(d => d.id === prev) : -1;
    idx = at >= 0 ? at : Math.min(idx, Math.max(0, list.length - 1));
  }

  // ───────────── takvim şeridi ─────────────
  function renderCal(){
    const now = new Date(); const cells = [];
    for(let i = 0; i < 5; i++){
      const d = new Date(now); d.setDate(now.getDate() + i);
      const ending = list.filter(x => { const n = daysLeft(x); return n === i; }).length;
      const club = list.find(x => x.club && daysLeft(x) === i);
      const icon = club ? `<b class="m-shield" style="--a:${CLUB[club.club][0]};--b:${CLUB[club.club][1]}"></b>` : ending ? `<b class="m-end">⏰ ${ending}</b>` : '';
      cells.push(i === 0
        ? `<div class="m-day today"><span>📅</span><b>${now.getDate()} ${MONTHS[now.getMonth()]} ${DAYS[now.getDay()]}</b>${icon}${(() => { const ev = nextBell(); return ev ? `<span class="m-cdc">${ev.k === 'acilis' ? '10:00’A' : '00:00’A'} <b class="cd" data-t="${ev.t}">${cdText(ev.t)}</b></span>` : ''; })()}</div>`
        : `<div class="m-day"><b>${d.getDate()} ${DAYS[d.getDay()]}</b>${icon}</div>`);
    }
    $m('#mCal').innerHTML = cells.join('') + '<div class="m-day m-arrows">◀ ● ▶</div>';
    $m('#mClock').textContent = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    $m('#mSub').textContent = `Haber Merkezi · ${now.getDate()} ${['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'][now.getMonth()]} ${DAYS_LONG[now.getDay()]}`;
  }

  // ───────────── gelen kutusu ─────────────
  function renderInbox(){
    const unread = list.filter(d => !seen.has(d.id)).length;
    $m('#mInboxTitle').innerHTML = `Gelen Kutusu: <b>${list.length}</b> fırsat · <b class="m-yerli">🇹🇷 ${list.filter(isYerli).length} yerli</b> · <b class="m-unread">${unread}</b> okunmamış.`;
    const start = Math.max(0, Math.min(idx - 1, list.length - 6));
    $m('#mRows').innerHTML = list.slice(start, start + 6).map((d, i) => {
      const cur = start + i === idx, unr = !seen.has(d.id) && !cur;
      return `<div class="m-row ${cur ? 'cur' : ''} ${unr ? 'unread' : ''}"><span class="m-env">${unr ? '✉️' : '📨'}${isFresh(d) ? '<i class="m-dot"></i>' : ''}</span><span class="m-h">${esc(headline(d))}</span><span>${esc(typeOf(d))}</span><span>${esc(dateOf(d))}</span></div>`;
    }).join('');
  }

  // ───────────── haber paneli + mağaza kartı ─────────────
  function renderMsg(){
    const d = list[idx]; if(!d){ $m('#mMsg').innerHTML = ''; return; }
    seen.add(d.id);
    const n = daysLeft(d), up = isUpcoming(d);
    const when = d.end ? `${up ? 'Kampanya ' + fmtLong.format(parseDate(d.start)) + ' tarihinde başlıyor ve ' : 'Kampanya '}${fmtLong.format(parseDate(d.end))} tarihine kadar geçerli${n !== null && !up ? ` (${n === 0 ? 'bugün son gün' : n + ' gün kaldı'})` : ''}.` : 'Bitiş tarihi kaynakta belirtilmemiş; mağaza sayfasından teyit edilmeli.';
    const color = d.club ? CLUB[d.club][0] : (CAT_COLOR[d.category] || '#173b40');
    const accent = d.club ? CLUB[d.club][1] : '#ffd23f';
    const phrase = (window.parsPhrase ? window.parsPhrase(d).text : '🔥 Kaçırma!');
    const rows = [
      ['Menşei', origin(d)], ['Kategori', d.category || '—'],
      ['Bitiş', d.end ? fmtShort.format(parseDate(d.end)) + (n === null || up ? '' : n === 0 ? ' · SON GÜN' : ` · ${n} gün`) : 'Belirtilmemiş'],
      ['Kart', (d.cards || []).join(', ') || 'Kartsız']
    ];
    $m('#mMsg').innerHTML = `
      <article class="m-article">
        <h2>${esc(headline(d))}</h2>
        <p class="m-lead">${esc(d.title)}${/[.!?…]$/.test(d.title) ? '' : '.'}</p>
        ${d.detail ? `<p class="m-detail">${esc(d.detail)}</p>` : ''}
        <p>${esc(when)}</p>
        <div class="m-pars"><div class="m-bubble">${esc(phrase)}</div><div class="pars m-pars-sprite"><div class="pars-sprite">${window.PARS_SVG || ''}</div></div></div>
      </article>
      <aside class="m-card" style="--c:${color};--a:${accent}">
        <div class="m-card-name">${esc(merchantKey(d.store))}</div>
        <div class="m-card-art"><span>${d.emoji || '🛍️'}</span>${isFresh(d) ? '<em class="m-new">🆕 YENİ</em>' : ''}${d.yerliGundem ? '<em class="m-gundem">🇹🇷 YERLİ GÜNDEM</em>' : isYerli(d) ? '<em class="m-gundem">🇹🇷 YERLİ</em>' : ''}</div>
        <div class="m-card-offer">${offerHTML(d)}</div>
        <dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        <div class="m-card-src">Kaynak: ${esc(d.source || d.store)} · 🔗 Bağlantı açıklamada</div>
      </aside>`;
    walk();
    if(isFresh(d) || pctOf(d) >= 50 || /bedava|ücretsiz|hediye/i.test(d.offer || '')) setTimeout(confettiAt, 500);
  }
  // Fıstık haber panelinin alt şeridinde yürür: her haberde bir uçtan öbür uca, sonra durup yorum yapar.
  let walkDir = 1, walkTimers = [];
  function walk(){
    walkTimers.forEach(clearTimeout); walkTimers = [];
    const box = $m('.m-pars'), sp = $m('.m-pars-sprite'), art = $m('.m-article'); if(!box || !sp || !art) return;
    const range = Math.max(0, art.clientWidth - box.offsetWidth);
    const from = walkDir > 0 ? 0 : range, to = walkDir > 0 ? range : 0;
    const flip = sp.querySelector('.pars-sprite'); flip.classList.toggle('flip', walkDir < 0);
    box.classList.toggle('left', walkDir < 0);
    box.style.transition = 'none'; box.style.transform = `translateX(${from}px)`;
    sp.classList.add('jump');
    walkTimers.push(setTimeout(() => {
      sp.classList.remove('jump'); sp.classList.add('walking');
      box.style.transition = `transform ${Math.max(3, SECS * .6)}s cubic-bezier(.45,.05,.55,.95)`;
      box.style.transform = `translateX(${to}px)`;
    }, 650));
    walkTimers.push(setTimeout(() => { sp.classList.remove('walking'); sp.classList.add('jump'); }, 650 + SECS * 600));
    walkTimers.push(setTimeout(() => sp.classList.remove('jump'), 1300 + SECS * 600));
    walkDir *= -1;
  }
  function confettiAt(){
    const el = $m('.m-pars-sprite'); if(!el) return; const r = el.getBoundingClientRect(); const colors = ['#ffd23f','#e3262c','#1f8a70','#ed713c','#3d6fd8','#fff'];
    for(let i = 0; i < 28; i++){ const c = document.createElement('i'); c.className = 'pars-confetti';
      c.style.left = `${r.left + r.width * .5}px`; c.style.top = `${r.top + r.height * .2}px`; c.style.background = colors[i % colors.length];
      c.style.setProperty('--dx', `${(Math.random() - .5) * 420}px`); c.style.setProperty('--dy', `${80 + Math.random() * 260}px`); c.style.setProperty('--rot', `${Math.random() * 900 - 450}deg`);
      document.body.appendChild(c); setTimeout(() => c.remove(), 2400); }
  }

  // ───────────── skor bandı ─────────────
  let tickerSig = '';
  function renderTicker(){
    if(window.FA_BIRLESIK && FA_BIRLESIK.owns()) return;   // birleşik yayın: bandı Borsa / Futbol tutuyor (birlesik.js)
    const sig = list.map(d => d.id).join('|'); if(sig === tickerSig) return; tickerSig = sig;
    const groups = new Map(); list.forEach(d => { const k = d.club ? 'Taraftar' : (d.category || 'Diğer'); if(!groups.has(k)) groups.set(k, []); groups.get(k).push(d); });
    const parts = [];
    for(const [cat, ds] of groups){
      parts.push(`<span class="m-tk-cat" style="--c:${CAT_COLOR[cat] || '#173b40'}">${esc(cat.toLocaleUpperCase('tr-TR'))}</span>`);
      ds.slice().sort((a, b) => (isYerli(b) - isYerli(a))).slice(0, 8).forEach(d => parts.push(`<span class="m-tk-item">${isYerli(d) ? '🇹🇷 ' : isYabanci(d) ? '🌍 ' : ''}<b>${esc(merchantKey(d.store))}</b><em>${esc(offerText(d))}</em></span>`));
    }
    const html = parts.join('');
    const track = $m('#mTrack'); track.innerHTML = html + html;
    requestAnimationFrame(function hz(){ const half = track.scrollWidth / 2; if(!half) return setTimeout(hz, 500); track.style.animationDuration = `${Math.max(40, Math.round(half / 75))}s`; });   // gizliyken 0 ölçülmesin
    $m('#mCount').textContent = `${list.length} FIRSAT`;
  }

  // ───────────── ara ekranlar: İşleniyor + Fırsat Ligi ve sahneler ─────────────
  function ligTablosu(){
    const counts = new Map(); list.forEach(d => { const k = merchantKey(d.store).replace(/\s+×\s.*$/, ''); counts.set(k, (counts.get(k) || 0) + 1); });
    const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr')).slice(0, 8);
    const now = new Date();
    return `<div class="m-proc"><div class="m-proc-bar"><span>⚽ İşleniyor…</span><i><b></b></i></div>
      <div class="m-proc-box"><h3>İşleniyor…</h3>
        <div class="m-proc-body"><div class="m-proc-left"><div class="m-proc-pars pars walking"><div class="pars-sprite">${window.PARS_SVG || ''}</div></div>
          <p class="m-proc-step">🔎 Fırsatlar işleniyor…</p><ul class="m-proc-done">${PROC_DONE.map(t => `<li>${t}</li>`).join('')}</ul><div class="m-proc-date">${now.getDate()} ${['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'][now.getMonth()]} ${now.getFullYear()} ${DAYS_LONG[now.getDay()]}</div></div>
          <div class="m-proc-table"><div class="m-proc-th">🏆 FIRSAT LİGİ: en çok kampanya</div>${rows.map(([n, c], i) => `<div class="m-proc-tr" style="--i:${i}"><span>${i + 1}</span><b>${YERLI.some(b => !b.off && b.re.test(trLower(n))) ? '🇹🇷 ' : ''}${esc(n)}</b><em>${c}</em></div>`).join('')}</div>
        </div><span class="m-btn m-browse">⛔ Göz at</span></div></div>`;
  }
  // ───────────── FM2010 ek ekranlar (Futbol Akışı ile aynı çizgi) ─────────────
  // Genel Bakış · tek parça Fırsat Ligi · Fırsat İstatistikleri · Danışman Notları · Mağaza Kadrosu · Market Kupası · Kampanya Fikstürü
  // Hepsi yalnız eldeki kampanya verisinden kurulur; veri yetmezse o ekran atlanır.
  const MONTHS_LONG = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const sk = (d) => merchantKey(d.store).replace(/\s+×\s.*$/, '');
  const colorOf = (d) => d.club ? CLUB[d.club][0] : (CAT_COLOR[d.category] || '#36505a');
  const kitS = (d, name) => `<span class="kit" style="--a:${colorOf(d)}">${isYerli(d) ? '🇹🇷 ' : isYabanci(d) ? '🌍 ' : ''}${esc(name || sk(d))}</span>`;
  const shortDate = (iso) => { const t = parseDate(iso); return t ? `${t.getDate()} ${MONTHS[t.getMonth()]}` : '—'; };
  const longDay = (t) => `${DAYS_LONG[t.getDay()]} ${t.getDate()} ${MONTHS_LONG[t.getMonth()]} ${t.getFullYear()}`;
  const hhmm = (t) => `${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}`;
  const isFree = (d) => /bedava|ücretsiz|hediye/i.test(`${d.offer} ${d.title}`);
  const endTxt = (d) => { const n = daysLeft(d); if(isUpcoming(d)) return `${shortDate(d.start)}’te başlıyor`; return n === null ? 'Belirtilmemiş' : n === 0 ? 'SON GÜN' : n === 1 ? 'Yarın bitiyor' : `${shortDate(d.end)} · ${n} gün`; };
  // FM formu: Y = yeni, S = son gün/yarın, İ = %40+ indirim, A = aktif
  const formOf = (d) => isFresh(d) ? 'Y' : (daysLeft(d) !== null && daysLeft(d) <= 1) ? 'S' : pctOf(d) >= 40 ? 'İ' : 'A';
  const formHTML = (ds) => `<span class="fm-form">${ds.slice(0, 5).map(d => { const f = formOf(d); return `<i class="f-${f === 'İ' ? 'I' : f}">${f}</i>`; }).join('')}</span>`;
  function groups(ds, key = sk){
    const m = new Map(); (ds || list).forEach(d => { const k = key(d); if(!m.has(k)) m.set(k, []); m.get(k).push(d); });
    return [...m.entries()].map(([n, xs]) => ({ n, xs:freshOrder(xs), d:xs[0], yerli:xs.some(isYerli) }))
      .sort((a, b) => b.xs.length - a.xs.length || (b.yerli - a.yerli) || a.n.localeCompare(b.n, 'tr'));
  }
  const IX_SECS = Math.max(8, Math.round(SECS * 1.5));
  function fmProc(title, sub, body, tab){
    setTab(tab);
    return `<div class="m-proc fm" style="--T:${IX_SECS}s"><div class="m-proc-bar"><span>İşleniyor…</span><i><b></b></i><span class="pb-sub">${esc(sub)}</span></div>
      <div class="m-proc-box"><h3>${title}<small>${list.length} fırsat · 🇹🇷 ${list.filter(isYerli).length} yerli · ${hhmm(new Date())}</small></h3><div class="m-proc-body">${body}</div></div></div>`;
  }
  const panel = (head, color, inner, cls = '') => `<div class="lg ${cls}"><div class="lg-h" style="--hc:${color}">${head}</div><div class="lg-b">${inner || '<div class="fm-empty">Kayıt yok</div>'}</div></div>`;

  // 🏠 Genel Bakış (FM Overview)
  function genelBakis(){
    if(list.length < 6) return null;
    const ending = list.filter(d => daysLeft(d) !== null && daysLeft(d) >= 0 && !isUpcoming(d)).sort((a, b) => daysLeft(a) - daysLeft(b) || (isYerli(b) - isYerli(a)) || freshness(b) - freshness(a));
    const star = ending.find(isYerli) || ending[0] || list[0];
    const G = groups(), rank = G.findIndex(g => g.n === sk(star)) + 1;
    const n = daysLeft(star);
    const fx = ending.slice(0, 7).map((d, i) => `<div class="ov-fx ${d === star ? 'cur' : ''}" style="--i:${i}"><span class="d">${esc(shortDate(d.end))}</span><span class="o">${isYerli(d) ? '🇹🇷' : isYabanci(d) ? '🌍' : '·'}</span>${kitS(d)}<em>${esc(offerText(d))}</em></div>`).join('');
    const news = list.slice().sort((a, b) => freshness(b) - freshness(a)).slice(0, 4);
    const unread = list.filter(isFresh).length;
    const tbl = G.slice(0, 6).map((g, i) => `<div class="ov-tr" style="--i:${i}"><span>${i + 1}.</span>${kitS(g.d, g.n)}<b>${g.xs.length}</b></div>`).join('');
    const chip = (c, k, v) => v ? `<div class="ov-chip"><i style="--c:${c}">${k}</i><span>${v}</span></div>` : '';
    const nY = list.filter(isYerli).length, nYb = list.filter(isYabanci).length, nS = list.filter(d => daysLeft(d) !== null && daysLeft(d) <= 1).length, nH = list.filter(isFree).length, nK = list.filter(d => (d.cards || []).length).length;
    const status = [chip('#2fa45f', 'Yeni', `${unread} yeni kampanya`), chip('#e3262c', 'Son', `${nS} kampanya bugün/yarın bitiyor`), chip('#e30a17', 'Yerli', `${nY} yerli ve milli fırsat`), chip('#3d6fd8', 'Dünya', `${nYb} yabancı marka`), chip('#e3a21a', 'Hediye', `${nH} hediyeli / bedava`), chip('#6b7c82', 'Kart', `${nK} kart koşullu`)].join('');
    const drops = list.filter(d => d.oldPrice && d.newPrice).slice(0, 5);
    const up = list.filter(isUpcoming).slice(0, 5);
    const pend = drops.length ? drops.map((d, i) => `<div class="ov-pt" style="--i:${i}">${kitS(d)}<span>${tl(d.oldPrice)}</span><b>➜</b><em>${tl(d.newPrice)}</em></div>`).join('')
      : up.map((d, i) => `<div class="ov-pt" style="--i:${i}">${kitS(d)}<span>${esc(shortDate(d.start))}</span><b>➜</b><em>${esc(offerText(d))}</em></div>`).join('');
    const body = `<div class="ov">
      <div class="lg ov-next"><div class="lg-h" style="--hc:#173b40">⏰ Sıradaki Final: ${n === 0 ? 'Bugün' : n === 1 ? 'Yarın' : esc(DAYS_LONG[parseDate(star.end).getDay()])} ${esc(shortDate(star.end))}</div>
        <div class="ov-vs"><div class="ov-crest" style="--a:${colorOf(star)}"><span>${star.emoji || '🛍️'}</span></div><b>v</b><div class="ov-crest bad"><span>₺</span></div>
          <div class="ov-fxs">${fx}</div>
          <div class="ov-info"><div>${esc(star.category || 'Fırsat')} · ${esc(origin(star))}</div><div>${esc(sk(star))}${rank ? ` · ligde ${rank}.` : ''}</div><div>⏰ ${esc(endTxt(star))}</div></div></div></div>
      <div class="ov-side">${panel(`📰 Haberler <em class="ov-badge">${unread} yeni</em>`, '#a92a2a', `<div class="ov-news">${news.map((d, i) => `<div style="--i:${i}">${esc(headline(d))}</div>`).join('')}</div>`)}</div>
      ${panel('🏆 Fırsat Ligi', '#1f8a70', tbl, 'ov-t')}
      ${panel('📋 Kadro Durumu', '#47708a', status, 'ov-s')}
      ${panel(drops.length ? '💸 Fiyatı düşenler' : '⏭ Yaklaşan kampanyalar', '#7a4fd1', pend, 'ov-p')}
    </div>`;
    return fmProc(`🏠 Genel Bakış <span class="sq-sub">Mr. Anduv! · Fırsat Menajeri</span>`, 'Genel bakış hazırlanıyor', body, 'genel');
  }

  // 🏆 Tek parça Fırsat Ligi (FM League Table)
  function ligTam(){
    const G = groups().slice(0, 16); if(G.length < 6) return null;
    const rows = G.map((g, i) => {
      const best = Math.max(0, ...g.xs.map(pctOf)), nY = g.xs.filter(isFresh).length, nS = g.xs.filter(d => daysLeft(d) !== null && daysLeft(d) <= 1).length;
      const zone = i < 4 ? '#2fa45f' : i >= G.length - 3 ? '#e3a21a' : 'transparent';
      return `<div class="ft-tr ${g.yerli ? 'big' : ''}" style="--i:${i};--z:${zone}"><span class="r">${i + 1}.</span><span class="n">${kitS(g.d, g.n)}</span><span>${esc(g.d.category || '—')}</span><span>${g.xs.length}</span><span>${nY || '–'}</span><span>${nS || '–'}</span><span>${best ? '%' + best : '–'}</span><b>${g.xs.length * 3 + nY * 2 + (g.yerli ? 2 : 0)}</b>${formHTML(g.xs)}</div>`;
    }).join('');
    return fmProc('🏆 Fırsat Ligi · Puan Durumu <span class="sq-sub">puan = kampanya×3 + yeni×2 + yerli 2</span>', 'Puan durumu hesaplanıyor',
      `<div class="ft"><div class="ft-th"><span>Sıra</span><span>Mağaza</span><span>Kategori</span><span>K</span><span>Yeni</span><span>Son</span><span>En iyi</span><span>P</span><span>Form</span></div>${rows}
       <div class="fm-legend"><i class="f-Y">Y</i> yeni <i class="f-S">S</i> son gün/yarın <i class="f-I">İ</i> %40+ indirim <i class="f-A">A</i> aktif · 🟩 vitrin bölgesi</div></div>`, 'lig');
  }

  // 👑 Fırsat İstatistikleri (FM Player Stats - Overview)
  function istatistik(){
    if(list.length < 6) return null;
    const row = (d, i, right, extra = '') => `<div class="st-r" style="--i:${i}">${kitS(d)}<span class="t">${esc(extra || offerText(d))}</span><b>${right}</b></div>`;
    const byPct = list.filter(d => pctOf(d) > 0 && pctOf(d) < 100).sort((a, b) => pctOf(b) - pctOf(a)).slice(0, 6);
    const fresh = list.slice().sort((a, b) => freshness(b) - freshness(a)).slice(0, 6);
    const end = list.filter(d => daysLeft(d) !== null && daysLeft(d) >= 0 && !isUpcoming(d)).sort((a, b) => daysLeft(a) - daysLeft(b)).slice(0, 6);
    const cats = groups(list, d => d.category || 'Diğer').slice(0, 6), mx = Math.max(1, ...cats.map(c => c.xs.length));
    const yer = groups(list.filter(isYerli)).slice(0, 6);
    const drops = list.filter(d => d.oldPrice && d.newPrice && d.newPrice < d.oldPrice).sort((a, b) => (b.oldPrice - b.newPrice) / b.oldPrice - (a.oldPrice - a.newPrice) / a.oldPrice).slice(0, 6);
    const P = [
      panel('🔥 En yüksek indirim', '#e8601c', byPct.map((d, i) => row(d, i, '%' + pctOf(d))).join('')),
      panel('🆕 En yeni kampanyalar', '#2fa45f', fresh.map((d, i) => { const t = new Date(freshness(d)); return row(d, i, `${t.getDate()} ${MONTHS[t.getMonth()]}`); }).join('')),
      panel('⏰ Bitişe en yakın', '#e3262c', end.map((d, i) => row(d, i, daysLeft(d) === 0 ? 'BUGÜN' : daysLeft(d) + ' gün')).join('')),
      panel('🇹🇷 Yerli liderler', '#e30a17', yer.map((g, i) => row(g.d, i, g.xs.length, `${g.xs.length} kampanya · ${offerText(g.xs[0])}`)).join('')),
      drops.length ? panel('💸 En çok düşen fiyat', '#7a4fd1', drops.map((d, i) => row(d, i, '−%' + Math.round((d.oldPrice - d.newPrice) / d.oldPrice * 100), `${tl(d.oldPrice)} ➜ ${tl(d.newPrice)}`)).join(''))
        : panel('🎁 Hediyeli / bedava', '#e3a21a', list.filter(isFree).slice(0, 6).map((d, i) => row(d, i, '🎁')).join('')),
      panel('📊 Kategori dağılımı', '#3d6fd8', cats.map((c, i) => `<div class="st-r cat" style="--i:${i}"><span class="kit" style="--a:${CAT_COLOR[c.n] || '#36505a'}">${esc(c.n)}</span><span class="bar"><i style="width:${Math.max(6, c.xs.length / mx * 100)}%;background:${CAT_COLOR[c.n] || '#36505a'}"></i></span><b>${c.xs.length}</b></div>`).join(''))
    ];
    return fmProc('👑 Fırsat İstatistikleri · Genel Bakış', 'İstatistikler derleniyor', `<div class="st-grid">${P.join('')}</div>`, 'lig');
  }

  // 🧑‍💼 Danışman Notları (FM Backroom Advice) — yalnız veriden
  function danisman(){
    const out = [];
    for(const d of list){
      const n = daysLeft(d), p = pctOf(d);
      if(n === 0) out.push([d, 'man', '⏰', 'Son gün uyarısı', 'Takvim Masası', `${ek(d.store).loc} kampanya bu gece bitiyor`]);
      else if(n === 1) out.push([d, 'man', '⏰', 'Yarın bitiyor', 'Takvim Masası', `${ek(d.store).loc} kampanya yarın sona eriyor`]);
      if(d.oldPrice && d.newPrice && d.newPrice < d.oldPrice) out.push([d, 'adv', '⬆', 'Fiyat avantajı', 'Fiyat Masası', `${ek(d.store).loc} fiyat ${tl(d.oldPrice)} yerine ${tl(d.newPrice)}`]);
      else if(p >= 40 && p < 100) out.push([d, 'adv', '⬆', 'İndirim avantajı', 'Fiyat Masası', `${ek(d.store).loc} ${trEk('%' + p, 'dat')} varan indirim var`]);
      if(isFree(d)) out.push([d, 'adv', '🎁', 'Hediye avantajı', 'Fiyat Masası', `${ek(d.store).loc} hediyeli kampanya sürüyor`]);
      if(isYerli(d) && isFresh(d)) out.push([d, 'adv', '🇹🇷', 'Yerli ve yeni', 'Yerli Masası', `${sk(d)} yeni kampanyasıyla yerli vitrinde`]);
      if((d.cards || []).includes('TROY')) out.push([d, 'adv', '💳', 'TROY ile öde', 'Yerli Masası', `yerli ödeme sistemi TROY logolu kartla: ${offerText(d)}`]);
      else if((d.cards || []).length) out.push([d, 'dis', '⬇', 'Kart koşulu', 'Fiyat Masası', `${(d.cards || []).slice(0, 2).join(', ')} kartıyla geçerli`]);
      if(isUpcoming(d)) out.push([d, 'info', '📅', 'Yakında başlıyor', 'Takvim Masası', `${shortDate(d.start)} tarihinde başlıyor`]);
    }
    if(out.length < 4) return null;
    const rank = { man:0, adv:1, dis:3, info:2 };
    out.sort((a, b) => rank[a[1]] - rank[b[1]] || (a[1] === 'man' ? daysLeft(a[0]) - daysLeft(b[0]) : 0) || (isYerli(b[0]) - isYerli(a[0])) || freshness(b[0]) - freshness(a[0]));
    const seenS = new Set(), rows = out.filter(r => { const k = sk(r[0]) + r[3]; if(seenS.has(k)) return false; seenS.add(k); return true; }).slice(0, 8);
    const top = rows[0], d0 = top[0];
    const pctBar = (k, v, c) => `<div class="dn-b"><span>${k}</span><i><b style="width:${Math.round(v * 100)}%;background:${c}"></b></i><em>%${Math.round(v * 100)}</em></div>`;
    const N = Math.max(1, list.length);
    const bars = pctBar('Yerli oranı', list.filter(isYerli).length / N, '#e30a17') + pctBar('Yeni kampanya', list.filter(isFresh).length / N, '#2fa45f') + pctBar('Kartsız fırsat', list.filter(d => !(d.cards || []).length).length / N, '#1f8a70') + pctBar('Hediyeli', list.filter(isFree).length / N, '#e3a21a') + pctBar('Son 2 gün', list.filter(d => daysLeft(d) !== null && daysLeft(d) <= 1).length / N, '#e3262c');
    const tot = {}; out.forEach(r => tot[r[4]] = (tot[r[4]] || 0) + 1);
    const body = `<div class="dn">
      <div class="dn-main"><div class="dn-adv"><div class="dn-crest" style="--a:${colorOf(d0)}"><span>${d0.emoji || '🛍️'}</span></div>
        <p><b>Fıstık</b>: ${esc(top[5])}. ${top[1] === 'man' ? 'Kaçırmak istemeyenler acele etsin.' : top[1] === 'adv' ? 'Bu hafta öne çıkan fırsatlardan biri.' : 'Koşulları kaynak sayfadan kontrol edin.'}</p>
        <div class="pars dn-pars"><div class="pars-sprite">${window.PARS_SVG || ''}</div></div></div>
        <div class="dn-th"><span>Mağaza</span><span>Konu</span><span>Not</span><span>Danışman</span></div>
        ${rows.map((r, i) => `<div class="dn-r k-${r[1]} ${i === 0 ? 'cur' : ''}" style="--i:${i}">${kitS(r[0])}<span class="s"><i>${r[2]}</i>${esc(r[3])}</span><span class="x">${esc(r[5])}</span><span class="a">${esc(r[4])}</span></div>`).join('')}</div>
      <div class="dn-side">${panel('Baş Gözlemci · Fıstık', '#173b40', bars)}${panel('Masa', '#47708a', Object.entries(tot).map(([k, v], i) => `<div class="st-r two" style="--i:${i}"><span class="t">${esc(k)}</span><b>${v} not</b></div>`).join('') + `<div class="dn-2">Mr. Anduv! bu tavsiyeye katılıyor.</div>`)}</div></div>`;
    return fmProc('🧑‍💼 Danışman Notları <span class="sq-sub">yalnız kampanya verisinden</span>', 'Danışmanlar değerlendiriyor', body, 'not');
  }

  // 👕 Mağaza Kadrosu (FM Players · General Info): kategori kategori
  let rot = { cat:0, fx:0 };
  function kadro(){
    const cats = groups(list, d => d.category || 'Diğer').filter(c => c.xs.length >= 4 && c.n !== 'Diğer');
    if(!cats.length) return null;
    const c = cats[rot.cat++ % cats.length];
    const xs = c.xs.slice().sort((a, b) => (isYerli(b) - isYerli(a)) || freshness(b) - freshness(a)).slice(0, 13);
    const rows = xs.map((d, i) => `<div class="sq-tr" style="--i:${i}"><span class="no">${i + 1}</span><span class="n">${kitS(d)}</span><span class="tt">${esc(d.title)}</span><span class="nat">${isYerli(d) ? '🇹🇷 TÜR' : isYabanci(d) ? '🌍 YAB' : '—'}</span><span class="of">${esc(offerText(d))}</span><span>${esc((d.channels || []).join(', ') || '—')}</span><span class="en ${daysLeft(d) !== null && daysLeft(d) <= 1 ? 'hot' : ''}">${esc(endTxt(d))}</span></div>`).join('');
    return fmProc(`👕 ${esc(c.n)} · Kadro <span class="sq-sub">${c.xs.length} kampanya · 🇹🇷 ${c.xs.filter(isYerli).length} yerli</span>`, 'Kadro bilgisi',
      `<div class="lg"><div class="sq-th"><span>No</span><span>Mağaza</span><span>Kampanya</span><span>Uyruk</span><span>Teklif</span><span>Kanal</span><span>Bitiş</span></div>${rows}</div>`, 'lig');
  }

  // 🛒 Market Kupası (FM Champions Cup · grup + sonuçlar): her kesime hitap eden perakende
  function kupa(){
    const M = list.filter(d => d.category === 'Market');
    const G = groups(M).slice(0, 6); if(G.length < 3) return null;
    const rows = G.map((g, i) => { const nS = g.xs.filter(d => daysLeft(d) !== null && daysLeft(d) <= 1).length, near = g.xs.filter(d => d.end).sort((a, b) => parseDate(a.end) - parseDate(b.end))[0];
      return `<div class="kc-tr ${i < 2 ? 'q' : ''}" style="--i:${i}"><span>${i + 1}.</span><span class="q">${i < 2 ? 'Ç' : ''}</span>${kitS(g.d, g.n)}<span>${g.xs.length}</span><span>${g.xs.filter(isFresh).length || '–'}</span><span>${nS || '–'}</span><span>${near ? esc(shortDate(near.end)) : '–'}</span><b>${g.xs.length * 3 + g.xs.filter(isFresh).length}</b></div>`; }).join('');
    const byDay = new Map();
    M.filter(d => d.start).sort((a, b) => parseDate(b.start) - parseDate(a.start) || (isYerli(b) - isYerli(a))).slice(0, 9).forEach(d => { const k = d.start; if(!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(d); });
    const res = [...byDay.entries()].slice(0, 3).map(([k, ds]) => `<div class="kc-d">${esc(longDay(parseDate(k)))}</div>${ds.slice(0, 2).map(d => `<div class="kc-m"><span class="fl">${isYerli(d) ? '🇹🇷 TÜR' : isYabanci(d) ? '🌍 YAB' : ''}</span><span class="h">${kitS(d)}</span><b>${esc(offerText(d))}</b><span class="t">${esc(d.title)}</span></div>`).join('')}`).join('');
    return fmProc('🛒 Market Kupası · Grup A <span class="sq-sub">her kesime hitap eden perakende: zincirler ve kooperatifler</span>', 'Kataloglar taranıyor',
      `<div class="kc"><div class="lg kc-g"><div class="kc-th"><span>Sıra</span><span>Ç</span><span>Mağaza</span><span>K</span><span>Yeni</span><span>Son</span><span>Bitiş</span><span>P</span></div>${rows}</div>
       <div class="lg kc-r"><div class="lg-h" style="--hc:#173b40">📋 Sonuçlar · kataloglar</div>${res}</div></div>`, 'takvim');
  }

  // 📅 Kampanya Fikstürü (FM Fixtures): mağaza mağaza, yerli önde
  function fikstur(){
    const G = groups().filter(g => g.xs.length >= 2).sort((a, b) => (b.yerli - a.yerli) || b.xs.length - a.xs.length);
    if(!G.length) return null;
    const g = G[rot.fx++ % Math.min(G.length, 8)];
    const xs = g.xs.slice().sort((a, b) => (parseDate(a.start) || 0) - (parseDate(b.start) || 0)).slice(-10);
    const cur = xs.filter(d => daysLeft(d) !== null && daysLeft(d) >= 0).sort((a, b) => daysLeft(a) - daysLeft(b))[0] || xs[xs.length - 1];
    const rows = xs.map((d, i) => { const f = formOf(d); return `<div class="fx ${d === cur ? 'cur' : ''}" style="--i:${i}"><span class="d">${esc(d.start ? shortDate(d.start) : '—')}</span><span class="d">${esc(d.end ? shortDate(d.end) : '—')}</span><span class="o">${esc(d.title)}</span><span class="ch">${esc((d.channels || [])[0] || '—')}</span><span class="res">${esc(offerText(d))}</span><span class="fm-form"><i class="f-${f === 'İ' ? 'I' : f}">${f}</i></span></div>`; }).join('');
    const det = `<div class="lg fxd"><div class="lg-h" style="--hc:${colorOf(cur)}">📋 Kampanya ayrıntısı</div><dl><dt>Mağaza</dt><dd>${esc(sk(cur))}</dd><dt>Kategori</dt><dd>${esc(cur.category || '—')}</dd><dt>Menşei</dt><dd>${esc(origin(cur))}</dd><dt>Teklif</dt><dd>${esc(offerText(cur))}</dd><dt>Bitiş</dt><dd>${esc(endTxt(cur))}</dd><dt>Kart</dt><dd>${esc((cur.cards || []).join(', ') || 'Kartsız')}</dd><dt>Kaynak</dt><dd>${esc(cur.source || cur.store)}</dd></dl></div>`;
    return fmProc(`📅 ${esc(g.n)} · Kampanya Fikstürü <span class="sq-sub">${g.xs.length} kampanya${g.yerli ? ' · 🇹🇷 yerli' : ''}</span>`, 'Fikstür',
      `<div class="lg fxs"><div class="fx-th"><span>Başlangıç</span><span>Bitiş</span><span>Kampanya</span><span>Kanal</span><span>Teklif</span><span></span></div>${rows}</div>${det}`, 'takvim');
  }
  [genelBakis, ligTam, istatistik, danisman, kadro, kupa, fikstur].forEach(f => f.fm = true);
  function setTab(t){ root.querySelectorAll('.m-tabs span').forEach(el => el.classList.toggle('on', el.dataset.t === t)); }

  const scenes = (window.FA_SCENES || {});
  const base = INTERSTITIALS.filter(f => !Object.values(scenes).includes(f)); // sonGun, yerliVitrin, kartlar, taraftar, dostVitrini, cagri
  // base[1] = 🇹🇷 Yerli vitrin: rotasyonda üç kez (izleyici isteği)
  // FM2010 ek ekranları araya serpiştirildi; Yerli vitrin hâlâ üç kez.
  const ROTATION = [base[1], genelBakis, scenes.golSahnesi, ligTam, base[1], istatistik, scenes.yolculuk, danisman, base[3], kadro, scenes.labirent, kupa, base[1], fikstur, base[0], scenes.golSahnesi, ligTablosu, base[4], scenes.yolculuk, kadro, base[5], scenes.labirent, fikstur, base[2]].filter(Boolean);
  let ixIndex = 0;
  // “İşleniyor…” durum satırları: adım adım ilerler, biten adımlar ✓ ile listelenir.
  const PROC_STEPS = ['🔎 Mağaza kampanya sayfaları taranıyor…','📅 Bitiş tarihleri kontrol ediliyor…','💰 Fiyatlar ve indirim oranları doğrulanıyor…','🇹🇷 Yerli markalar işaretleniyor…','🏆 Fırsat Ligi güncelleniyor…'];
  const PROC_DONE = ['Kampanya sayfaları tarandı','Bitiş tarihleri kontrol edildi','Fiyatlar ve indirim oranları doğrulandı','🇹🇷 Yerli markalar öne alındı','🏆 Fırsat Ligi güncellendi'];
  function runProcSteps(){
    // Metin hiç değişmez (okunabilirlik: her satır ekranda tüm süre boyunca durur); yalnız ✓ işaretleri sırayla düşer.
    const items = root.querySelectorAll('.m-proc-done li'); if(!items.length) return;
    const per = Math.max(1200, (SECS * 1000 - 1500) / items.length);
    items.forEach((li, n) => setTimeout(() => li.classList.add('ok'), 700 + n * per));
  }
  function showIx(fn){
    const host = $m('#mIx');
    const html = fn();
    if(!html) return 0; // veri yetmezse ekran atlanır
    host.innerHTML = `<div class="ix-inner">${html}</div>`;
    host.hidden = false; host.classList.remove('show'); void host.offsetWidth; host.classList.add('show');
    root.classList.add('ix-on');
    if(fn === ligTablosu) runProcSteps();
    if(!fn.fm) setTab(fn === base[1] ? 'yerli' : fn === ligTablosu ? 'lig' : 'mesaj');
    return fn.fm ? IX_SECS : SECS;
  }
  function hideIx(){ const host = $m('#mIx'); host.hidden = true; host.innerHTML = ''; root.classList.remove('ix-on'); setTab('mesaj'); }

  // ───────────── “Devam” ilerleme ─────────────
  function restartFill(secs){ const f = $m('#mContFill'); f.style.animation = 'none'; void f.offsetWidth; f.style.animation = `mFill ${secs || SECS}s linear forwards`; $m('#mContinue').classList.remove('m-go'); void root.offsetWidth; $m('#mContinue').classList.add('m-go'); }

  // ───────────── ana döngü ─────────────
  const IX_EVERY = 4;
  let loopTimer = null;
  const BK = () => window.FA_BIRLESIK;   // birlesik.js: ana yayın Borsa / Futbol, Fırsat reklam arası
  function tick(first){
    rebuild();
    if(!first && !root.classList.contains('ix-on') && step > 0 && step % IX_EVERY === 0){
      for(let k = 0; k < ROTATION.length; k++){
        const secs = showIx(ROTATION[ixIndex++ % ROTATION.length]);
        if(secs){ step++; restartFill(secs); renderCal(); return secs; }
      }
    }
    if(root.classList.contains('ix-on')) hideIx();
    if(!first) idx = list.length ? (idx + 1) % list.length : 0;
    if(idx === 0 && !first) seen = new Set();
    step++;
    renderCal(); renderInbox(); renderMsg(); renderTicker(); restartFill(SECS);
    return SECS;
  }
  function loop(first){ clearTimeout(loopTimer); const secs = tick(first); try { if(!first) FA_IMZA.next(); else FA_IMZA.render(); } catch(e){} loopTimer = setTimeout(() => loop(false), secs * 1000); }
  loop(true);
  setInterval(() => { renderCal(); }, 30000);
  // → tuşu: sonraki ekrana geç (prova için)
  addEventListener('keydown', (e) => { if(e.key === 'ArrowRight' && !(BK() && BK().hostOn())) loop(false); });
  // canlı tarama gelince listeyi ve bandı tazele (aynı mesajda kal)
  new MutationObserver(() => { rebuild(); renderInbox(); renderTicker(); }).observe(document.querySelector('#updateTime') || document.body, { childList:true, characterData:true, subtree:true });


  // ───────────── mağaza zili + gece yarısı geri sayımı (Borsa Akışı'ndaki seans zilinin karşılığı) ─────────────
  // 10:00 “Mağazalar açıldı” zili · 00:00 “Gün bitti” (son gün kampanyaları kapanır).
  // Takvim şeridinde sıradakine geri sayım; son 10 dakikada sağda büyük sayaç, son dakikada zil.
  function nextBell(){
    const n = new Date();
    for(let i = 0; i < 2; i++){
      for(const [k, h] of [['acilis', 10], ['gece', 24]]){
        const d = new Date(n); d.setDate(n.getDate() + i); d.setHours(h, 0, 0, 0);
        if(d.getTime() > n.getTime()) return { k, t:d.getTime() / 1000 };
      }
    }
    return null;
  }
  function cdText(t){
    const d = Math.max(0, Math.round(t - Date.now() / 1000)), h = Math.floor(d / 3600), m = Math.floor(d % 3600 / 60), sec = d % 60, two = (n) => String(n).padStart(2, '0');
    return `${h ? h + ':' : ''}${two(m)}:${two(sec)}`;
  }
  const sonGun = () => list.filter(d => daysLeft(d) === 0);
  const down = document.createElement('div'); down.className = 'm-down'; down.hidden = true; root.appendChild(down);
  const flash = document.createElement('div'); flash.className = 'm-flash'; flash.hidden = true; root.appendChild(flash);
  let bellAt = nextBell(), downShown = false, endingCount = 0;
  setInterval(() => {
    root.querySelectorAll('.cd[data-t]').forEach(el => { el.textContent = cdText(Number(el.dataset.t)); });
    if(!bellAt){ bellAt = nextBell(); return; }
    const left = bellAt.t - Date.now() / 1000;
    if(bellAt.k === 'gece' && left > 0 && left < 120) endingCount = sonGun().length;
    const worth = bellAt.k === 'acilis' || sonGun().length > 0;
    if(left <= 600 && left > 0 && worth){
      if(!downShown){ downShown = true;
        down.innerHTML = bellAt.k === 'acilis' ? `<small>MAĞAZALAR AÇILIYOR</small><b class="cd" data-t="${bellAt.t}">${cdText(bellAt.t)}</b><span>10:00 · AVM ve mağazalar</span>`
          : `<small>SON GÜN KAMPANYALARI BİTİYOR</small><b class="cd" data-t="${bellAt.t}">${cdText(bellAt.t)}</b><span>⏰ ${sonGun().length} kampanya bu gece sona eriyor</span>`;
        down.hidden = false; }
      if(Math.round(left) === 60) try { FA_SES.zil(); } catch(err){}
    }
    if(left <= 0){
      const k = bellAt.k; downShown = false; down.hidden = true;
      if(Date.now() / 1000 - bellAt.t < 30) ringBell(k);   // bilgisayar uykudan yeni uyandıysa eski zili çalma
      bellAt = nextBell(); renderCal();
    }
  }, 1000);
  function ringBell(k){
    if(k === 'acilis'){ showFlash('🔔', 'MAĞAZALAR AÇILDI', `Bugün ${list.length} fırsat · 🇹🇷 ${list.filter(isYerli).length} yerli · ${sonGun().length} kampanyada son gün`, 'bell'); try { FA_SES.acilis(); } catch(e){} }
    else { showFlash('🔔', 'GÜN BİTTİ', `${endingCount ? endingCount + ' kampanya sona erdi · ' : ''}yeni günün fırsatları geliyor`, 'bell'); try { FA_SES.gece(); } catch(e){} }
  }

  // ───────────── flaş uyarılar (FM'deki “son dakika” kutusu) ─────────────
  // Yayın açıldıktan sonra canlı taramayla yeni kampanya gelince: 🇹🇷 yerli → kırmızı YERLİ FLAŞ · %50+ → 🔥 SÜPER FIRSAT · diğerleri → 🆕 YENİ KAMPANYA.
  // Her uyarı en az 7 sn ekranda kalır; birden çoksa sıraya girer; 45 sn'de en çok bir yeni kampanya flaşı.
  const fq = []; let fBusy = false;
  function showFlash(ic, head, text, kind){ fq.push([ic, head, text, kind]); if(!fBusy) nextFlash(); }
  function nextFlash(){
    const f = fq.shift();
    if(!f){ fBusy = false; flash.hidden = true; return; }
    fBusy = true;
    const [ic, head, text, kind] = f;
    flash.className = `m-flash k-${kind}`;
    flash.innerHTML = `<i>${ic}</i><div><b>${esc(head)}</b><span>${esc(text)}</span></div>`;
    flash.hidden = false; void flash.offsetWidth; flash.classList.add('go');
    setTimeout(nextFlash, 7500);
  }
  const knownIds = new Set(); let primed = false, lastFlashAt = 0;
  function flashFor(d){
    const p = pctOf(d);
    if(isYerli(d)){ showFlash('🇹🇷', `YERLİ FLAŞ · ${sk(d)}`, d.headline || d.title, 'kurum'); try { FA_SES.flas(); } catch(e){} }
    else if(p >= 50 && p < 100){ showFlash('🔥', `SÜPER FIRSAT · %${p}`, `${sk(d)}: ${d.title}`, 'up'); try { FA_SES.super(); } catch(e){} }
    else { showFlash('🆕', `YENİ KAMPANYA · ${sk(d)}`, d.headline || d.title, 'up'); try { FA_SES.flas(); } catch(e){} }
  }
  function detectNew(){
    if(!window.FA_LINK || !FA_LINK.checkedAt || !list.length) return;
    if(!primed){ list.forEach(d => knownIds.add(d.id)); primed = true; return; }
    const fresh = list.filter(d => !knownIds.has(d.id)); fresh.forEach(d => knownIds.add(d.id));
    if(!fresh.length || Date.now() - lastFlashAt < 45000) return;
    lastFlashAt = Date.now();
    flashFor(fresh.sort((a, b) => (isYerli(b) - isYerli(a)) || pctOf(b) - pctOf(a))[0]);
  }

  // ───────────── bağlantı notu + 7/24 bekçisi ─────────────
  // · Sunucuya ulaşılamazsa alt sekme şeridinde uyarı; uygulama 60 sn'de bir kendisi yeniden dener
  // · 6 saatte bir sakin anda sayfa tazelenir (OBS'de bellek şişmesin) · üst üste hata olursa sayfa kendini yeniler
  function renderNote(){
    const el = $m('#mNote'), L = window.FA_LINK || {};
    const t = L.checkedAt ? hhmm(new Date(L.checkedAt)) : '—';
    if(L.down){ el.className = 'm-note stale'; el.textContent = `⚠ Sunucu bağlantısı koptu · son tarama ${t} · yeniden deneniyor`; }
    else { el.className = 'm-note'; el.textContent = L.checkedAt ? `● Canlı tarama ${t}` : ''; }
  }
  setInterval(renderNote, 10000);
  const BOOT = Date.now(); let errs = 0;
  addEventListener('error', () => { if(++errs > 25) location.reload(); });
  setInterval(() => { errs = Math.max(0, errs - 5); }, 120000);
  setInterval(() => {
    const quiet = !fBusy && !downShown && !root.classList.contains('ix-on') && (!BK() || BK().calm());
    if(Date.now() - BOOT > 6 * 3600 * 1000 && quiet && !(window.FA_LINK && FA_LINK.down)) location.reload();
  }, 60000);
  new MutationObserver(() => { detectNew(); renderNote(); }).observe(document.querySelector('#updateTime') || document.body, { childList:true, characterData:true, subtree:true });
  addEventListener('keydown', (e) => {   // prova tuşları (yayın penceresi seçiliyken)
    if(e.key === 'f'){ const d = list.find(isYerli) || list[0]; if(d) flashFor(d); }
    if(e.key === 'z') ringBell((nextBell() || { k:'acilis' }).k);
    if(e.key === 'e'){ const d = list.filter(x => pctOf(x) >= 50 && pctOf(x) < 100)[0] || list[0]; if(d){ showFlash('🔥', `SÜPER FIRSAT · %${pctOf(d) || 50}`, `${sk(d)}: ${d.title} · prova`, 'up'); try { FA_SES.super(); } catch(err){} } }
  });
  renderCal(); renderNote();

  // birlesik.js'in kullandığı kapılar. Birleşik yayında ana ekran Borsa / Futbol'dur;
  // Fırsat döngüsü durur (pause) ve yalnız reklam arasında spot spot ilerler (spot). Kaynaklar düşerse döngü kaldığı yerden sürer (resume).
  window.FA_MGR = {
    flash: showFlash,
    ticker(){ tickerSig = ''; renderTicker(); },
    deals: () => list,
    secs: () => SECS,
    pause(){ clearTimeout(loopTimer); loopTimer = null; },
    resume(){ if(!loopTimer) loop(false); },
    spot(){   // reklam arası: sıradaki fırsat mesajı (ara ekran değil)
      clearTimeout(loopTimer); loopTimer = null;
      rebuild(); if(root.classList.contains('ix-on')) hideIx();
      idx = list.length ? (idx + 1) % list.length : 0;
      renderCal(); renderInbox(); renderMsg(); renderTicker(); restartFill(SECS);
      try { FA_IMZA.next(); } catch(e){}
      return SECS;
    },
    showcase(){   // reklam arasında ara sıra Fırsat'ın kendi vitrin ekranı (Yerli Vitrin, Fırsat Ligi, Genel Bakış…)
      clearTimeout(loopTimer); loopTimer = null; rebuild();
      for(let k = 0; k < ROTATION.length; k++){ const f = ROTATION[ixIndex++ % ROTATION.length]; if(f === scenes.golSahnesi || f === scenes.yolculuk || f === scenes.labirent) continue; const secs = showIx(f); if(secs){ restartFill(secs); renderCal(); return secs; } }
      return 0;
    }
  };

  // Kontrol adresi: ?yayin=1&sahne=gol | yol | labirent | lig | genel | puan | istatistik | danisman | kadro | kupa | fikstur
  const want = { gol: scenes.golSahnesi, yol: scenes.yolculuk, yolculuk: scenes.yolculuk, labirent: scenes.labirent, lig: ligTablosu,
    genel: genelBakis, puan: ligTam, istatistik, danisman, kadro, kupa, fikstur }[qs.get('sahne') || ''];
  if(want) setTimeout(() => { clearTimeout(loopTimer); const secs = showIx(want); restartFill(secs || SECS); }, 600);
})();
