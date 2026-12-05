// Borsa Vitrini — "Menajer modu" yayın görünümü (FM2010).
// Uzman analizleri ve piyasa haberleri bir menajerlik oyununun gelen kutusuna düşen mesajlar gibi akar;
// her mesajın yanında ilgili hissenin "oyuncu kartı", altta alfabetik borsa skorları kayar,
// her 4 mesajda bir ara ekran: Borsa Ligi · Skorbord · Gol Krallığı · Sektörler · Taraftar · Abone ol.
// ?yayin=1 · ?yayin=1&sayfa=12 (saniye) · ?yayin=1&sahne=genel|lig|puan|kadro|istatistik|danisman|kupa|resmi|endeks|ligtum|golcu|sektor|taraftar|abone
(function(){
  const qs = BA.qs;
  if(qs.get('yayin') !== '1') return;
  document.body.classList.add('yayin');
  // İzleyici geri bildirimi (10.10.2026): hiçbir ekran 5 sn'den kısa kalmaz.
  // Mesaj başına 12 sn (?sayfa= ile 5–60), ara ekranlar 1,5 kat, büyük FM tabloları 2 kat.
  const SECS = Math.min(60, Math.max(5, Number(qs.get('sayfa')) || 12));
  const IX_SECS = Math.max(8, Math.round(SECS * 1.5));
  const BIG_SECS = Math.max(10, Math.round(SECS * 2));
  const BIG_SCENES = new Set(['genel', 'puan', 'kadro', 'istatistik', 'danisman', 'kupa', 'kurum']);
  const TICKER_PX = 75;   // alt yazı hızı (piksel/sn) — okunabilirlik için yavaş
  const MK_SECS = 8;      // üst şeritteki piyasa panosu sayfa süresi
  const { esc, price, mprice, pct, arrow, dir, big, spark, secColor } = BA;

  const BULL = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M24 40C9 36 5 19 13 9c3 13 11 19 22 21z" fill="#fff6e0" stroke="#0b1e22" stroke-width="3" stroke-linejoin="round"/><path d="M76 40c15-4 19-21 11-31-3 13-11 19-22 21z" fill="#fff6e0" stroke="#0b1e22" stroke-width="3" stroke-linejoin="round"/><ellipse cx="19" cy="46" rx="11" ry="6" transform="rotate(-22 19 46)" fill="#7a4a2a" stroke="#0b1e22" stroke-width="3"/><ellipse cx="81" cy="46" rx="11" ry="6" transform="rotate(22 81 46)" fill="#7a4a2a" stroke="#0b1e22" stroke-width="3"/><path d="M30 30q20-9 40 0 9 18 3 36-6 21-23 22-17-1-23-22-6-18 3-36z" fill="#8a5530" stroke="#0b1e22" stroke-width="3" stroke-linejoin="round"/><path d="M50 31l8 11h-5v9h-6v-9h-5z" fill="#7ee0c3" stroke="#0b1e22" stroke-width="2" stroke-linejoin="round"/><circle cx="39" cy="54" r="5" fill="#fff"/><circle cx="61" cy="54" r="5" fill="#fff"/><circle cx="40" cy="55" r="2.6" fill="#0b1e22"/><circle cx="62" cy="55" r="2.6" fill="#0b1e22"/><ellipse cx="50" cy="74" rx="17" ry="12" fill="#e8b48a" stroke="#0b1e22" stroke-width="3"/><ellipse cx="44" cy="74" rx="2.6" ry="3.4" fill="#0b1e22"/><ellipse cx="56" cy="74" rx="2.6" ry="3.4" fill="#0b1e22"/><path d="M46 81q4 3 8 0" fill="none" stroke="#0b1e22" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  const KIND = { 'Uzman Analizi':['#1f8a70','🎓'], 'Uzman Görüşü':['#3d6fd8','💬'], 'Aracı Kurum':['#7a4fd1','🏦'], 'Piyasa Haberi':['#a2672b','📰'], 'Resmî Açıklama':['#a92a2a','🏛️'], 'KAP Bildirimi':['#0b5cad','📜'] };
  const OFFICIAL = new Set(['Resmî Açıklama', 'KAP Bildirimi']);
  const kindColor = (k) => (KIND[k] || ['#555'])[0];
  const isKurum = (i) => (i.kurum && i.kurum.length) || i.yerli || OFFICIAL.has(i.kind);
  const kurumChips = (i) => (i.kurum || []).slice(0, 3).map(k => `<i class="m-tr">🇹🇷 ${esc(k)}</i>`).join('') || (isKurum(i) ? '<i class="m-tr">🇹🇷 YERLİ</i>' : '');

  // ───────────── iskelet ─────────────
  const root = document.createElement('div');
  root.id = 'mgr';
  root.innerHTML = `
    <div class="m-cal" id="mCal"></div>
    <div class="m-nav">
      <span class="m-btn m-back">◀ Geri</span><span class="m-btn m-dim">İleri ▶</span>
      <span class="m-btn m-ico">🏠</span><span class="m-btn">Borsa ▾</span><span class="m-btn">Hisseler ▾</span><span class="m-btn">Endeksler ▾</span><span class="m-btn">Döviz ▾</span><span class="m-btn">Analizler ▾</span><span class="m-btn m-ico">?</span>
      <span class="m-search">🔍 <i id="mSearch"></i></span>
      <span class="m-btn m-fa">BA ▾</span>
    </div>
    <div class="m-continue" id="mContinue"><b>➜</b><span>Devam</span><i id="mContFill"></i></div>
    <div class="m-band">
      <div class="m-crest">${BULL}</div>
      <div class="m-title"><h1>Borsa <em>Vitrini</em></h1><span id="mSub">BIST Haber Merkezi</span></div>
      <div class="m-demo" id="mDemo" hidden>DEMO VERİ · GERÇEK DEĞİL</div>
      <div class="m-right">
        <span class="m-music" aria-hidden="true"><em class="mb-note">♫</em><i></i><i></i><i></i><i></i><i></i><span class="m-sig"><b class="m-pf" id="mPf"></b><span class="m-sl">/</span>Mr. Anduv!</span></span>
        <span class="m-live"><i></i>CANLI</span>
        <time id="mClock">--:--</time>
      </div>
      <div class="m-tabs" id="mTabs"><span data-t="genel">🏠 Genel Bakış</span><span data-t="mesaj" class="on">📰 Haberler</span><span data-t="lig">🏆 Lig</span><span data-t="kadro">👕 Kadro</span><span data-t="endeks">📊 Endeksler</span><span data-t="istatistik">👑 İstatistik</span><span data-t="danisman">🧑‍💼 Danışman</span><span data-t="basin">🇹🇷 Kurumlar</span><span data-t="taraftar">⚽ Taraftar</span></div>
    </div>
    <div class="m-sub" id="mSubTabs"><span data-k="">Gelen Kutusu</span><span data-k="kurum" class="m-trtab">🇹🇷 Kurumlar</span><span data-k="Uzman Analizi">🎓 Analizler</span><span data-k="Uzman Görüşü">💬 Görüşler</span><span data-k="Aracı Kurum">🏦 Aracı Kurum</span><span data-k="Piyasa Haberi">📰 Piyasa</span><span data-k="KAP Bildirimi">📜 KAP</span><span class="m-note" id="mNote"></span></div>
    <div class="m-main" id="mMain">
      <div class="m-inbox-head"><h2 id="mInboxTitle">Gelen Kutusu</h2><span class="m-breadth" id="mBreadth"></span><span class="m-btn">Filtre ▾</span></div>
      <div class="m-table">
        <div class="m-th"><span></span><span>Başlık</span><span>Tür</span><span>Kaynak</span><span>Tarih</span></div>
        <div class="m-rows" id="mRows"></div>
      </div>
      <div class="m-msg" id="mMsg"></div>
      <div class="m-ix" id="mIx" hidden></div>
    </div>
    <div class="m-ticker"><div class="m-tk-label"><i></i>BORSA SKORLARI</div><div class="m-tk-win"><div class="m-tk-track" id="mTrack"></div></div><div class="m-tk-count" id="mCount"></div></div>`;
  document.body.appendChild(root);
  const $m = (s) => root.querySelector(s);

  // ───────────── Mr. Anduv! platformları: imza her ekran geçişinde sıradaki platformu gösterir ─────────────
  // ?platform=twitch,kick,youtube,instagram,x,tiktok,spotify,ytmuzik,applemuzik,amazonmuzik ile sıra / seçim değiştirilir.
  const PF_ALL = { twitch:['Twitch', '#9146ff', '#fff'], kick:['Kick', '#53fc18', '#0b1e16'], youtube:['YouTube', '#ff0000', '#fff'],
                   ytmuzik:['YouTube Music', '#ff0033', '#fff'], spotify:['Spotify', '#1db954', '#0b1e16'],
                   instagram:['Instagram', '#e1306c', '#fff'], x:['X (Twitter)', '#000000', '#fff'], twitter:['X (Twitter)', '#000000', '#fff'],
                   tiktok:['TikTok', '#000000', '#fff'], applemuzik:['Apple Music', '#fa243c', '#fff'], amazonmuzik:['Amazon Music', '#25d1da', '#0b1e16'] };
  const PF = (qs.get('platform') || 'twitch,kick,youtube,instagram,x,tiktok,spotify,ytmuzik,applemuzik,amazonmuzik').split(',').map(k => PF_ALL[k.trim().toLowerCase()]).filter(Boolean);
  let pfIdx = 0;
  function nextPlatform(){
    const el = $m('#mPf'); if(!el || !PF.length) return;
    const [ad, bg, fg] = PF[pfIdx++ % PF.length];
    el.textContent = ad; el.style.setProperty('--pc', bg); el.style.setProperty('--pt', fg);
    el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip');
  }
  nextPlatform();

  function fit(){
    const k = Math.min(innerWidth / 1920, innerHeight / 1080);
    root.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px, ${(innerHeight - 1080 * k) / 2}px) scale(${k})`;
  }
  addEventListener('resize', fit); fit();

  // ───────────── veri yardımcıları ─────────────
  const M = () => BA.state.market;
  const stocks = () => (M() && M().stocks) || [];
  const quote = (c) => BA.stock(c);
  // Borsa Ligi = BIST 100 (hızlı katman) · Tüm BIST = geniş liste dahil
  const x100 = () => stocks().filter(s => s.x100);
  const hasWide = () => stocks().some(s => !s.x100);
  function ranked(all){ return [...(all ? stocks() : x100())].sort((a, b) => b.chp - a.chp); }
  function rankOf(code){ const st = quote(code); const all = !(st && st.x100); const r = ranked(all); const i = r.findIndex(s => s.s === code); return i < 0 ? null : [i + 1, r.length, all]; }
  function breadth(){ const s = stocks(); return { up:s.filter(x => x.chp > 0).length, down:s.filter(x => x.chp < 0).length, flat:s.filter(x => !x.chp).length, n:s.length }; }

  // Mesaj sırası: uzman içeriği ile piyasa haberi dönüşümlü; her havuz kendi içinde en yeni üstte.
  let list = [], idx = 0, step = 0, seen = new Set(), lastIds = '';
  function rebuild(){
    const items = (BA.state.news && BA.state.news.items) || [];
    const ids = items.map(i => i.id).join();
    if(ids === lastIds) return;
    lastIds = ids;
    // 🇹🇷 Resmî ve yerli-milli kurum haberleri öncelikli: her 4 mesajın 2'si kurum havuzundan (varsa),
    // 1'i uzman içeriği, 1'i piyasa haberi. Kurum havuzunda resmî/KAP kayıtları son 7 günle sınırlı.
    const week = Date.now() / 1000 - 7 * 86400;
    const isK = (i) => isKurum(i) && (!OFFICIAL.has(i.kind) || i.time > week);
    const K = items.filter(isK);
    const U = items.filter(i => !isK(i) && !OFFICIAL.has(i.kind) && i.kind !== 'Piyasa Haberi');
    const H = items.filter(i => !isK(i) && i.kind === 'Piyasa Haberi');
    const out = [], P = [K, U, K, H], ptr = [0, 0, 0];
    const take = (p) => { const k = p === K ? 0 : p === U ? 1 : 2; return p[ptr[k]++]; };
    for(let guard = 0; out.length < K.length + U.length + H.length && guard < 4000; guard++){
      const it = take(P[guard % 4]); if(it) out.push(it);
    }
    const prev = list[idx] && list[idx].id;
    list = out;
    const at = prev ? list.findIndex(d => d.id === prev) : -1;
    idx = at >= 0 ? at : 0;
  }

  // ───────────── takvim şeridi + saat ─────────────
  const MK_PAGES = [['XU100', 'XU050', 'XU030', 'XBANK'], ['USDTRY', 'EURTRY', 'GBPTRY', 'GRAM'], ['ONS', 'GRAMGUMUS', 'GUMUS', 'BRENT']];
  const MK_NAME = { XU100:'BIST 100', XU050:'BIST 50', XU030:'BIST 30', XBANK:'BIST Banka', USDTRY:'💵 Dolar', EURTRY:'💶 Euro', GBPTRY:'💷 Sterlin', GRAM:'🥇 Gram altın', ONS:'🥇 Ons altın $', GRAMGUMUS:'🥈 Gram gümüş', GUMUS:'🥈 Ons gümüş $', BRENT:'🛢️ Brent $' };
  let mkPage = 0;
  setInterval(() => { mkPage++; renderCal(); }, MK_SECS * 1000);
  function renderCal(){
    const now = BA.ist(), m = M(), sess = m ? m.session : null;
    const two = (n) => String(n).padStart(2, '0');
    const open = sess && sess.open;
    const cells = [`<div class="m-day today ${open ? '' : 'closed'}"><span>📅</span><b>${now.getDate()} ${BA.MONTHS[now.getMonth()]} ${BA.DAYS[now.getDay()]}</b><span class="m-sess"><i></i>${esc(sess ? sess.label : 'BAĞLANIYOR')}</span>${(() => { const ev = nextBell(); return ev ? `<span class="m-cdc">${ev.k === 'acilis' ? 'AÇILIŞA' : 'KAPANIŞA'} <b class="cd" data-t="${ev.t}">${cdText(ev.t)}</b></span>` : ''; })()}</div>`];
    // piyasa panosu: 4'lü sayfalar halinde döner (endeksler · döviz · değerli metaller)
    const page = MK_PAGES[mkPage % MK_PAGES.length];
    for(const code of page){
      const s = quote(code);
      cells.push(s ? `<div class="m-day m-mk"><small>${esc(MK_NAME[code] || s.n)}</small><span><b>${mprice(s)}</b><em class="${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</em></span></div>`
                   : `<div class="m-day m-mk"><small>${esc(MK_NAME[code] || code)}</small><span><b>—</b></span></div>`);
    }
    $m('#mCal').innerHTML = cells.join('') + `<div class="m-day m-arrows">${MK_PAGES.map((_, i) => i === mkPage % MK_PAGES.length ? '●' : '○').join(' ')}</div>`;
    $m('#mClock').textContent = `${two(now.getHours())}:${two(now.getMinutes())}`;
    $m('#mSub').textContent = `BIST Haber Merkezi · ${now.getDate()} ${BA.MONTHS_LONG[now.getMonth()]} ${BA.DAYS_LONG[now.getDay()]}`;
  }

  function renderNote(){
    const m = M(), el = $m('#mNote');
    $m('#mDemo').hidden = !(m && m.demo);
    if(!m){ el.innerHTML = BA.state.marketError ? '⚠ Sunucuya ulaşılamıyor · yeniden deneniyor' : 'Fiyatlar bekleniyor…'; return; }
    if(BA.state.marketError){ el.className = 'm-note stale'; el.innerHTML = `⚠ Sunucu bağlantısı koptu · son veri ${m.updated ? BA.hm(m.updated) : '—'} · yeniden deneniyor`; return; }
    if(!m.updated && !m.demo){ el.className = 'm-note stale'; el.innerHTML = `Fiyat kaynağına bağlanılıyor… · <b>Yatırım tavsiyesi değildir</b>`; return; }
    if(m.stale && m.updated){ el.className = 'm-note stale'; el.innerHTML = `⚠ Son kontrolde · ${BA.hm(m.updated)} · <b>Yatırım tavsiyesi değildir</b>`; return; }
    el.className = 'm-note';
    el.innerHTML = `${m.demo ? 'DEMO verisi' : `Fiyatlar ~${m.delayMin} dk gecikmeli · ${esc(m.source)}`} · <b>Yatırım tavsiyesi değildir</b>`;
  }

  function renderBreadth(){
    const b = breadth(); if(!b.n){ $m('#mBreadth').innerHTML = ''; return; }
    $m('#mBreadth').innerHTML = `<span class="up">▲ ${b.up}</span><span class="bar"><i style="width:${b.up / b.n * 100}%;background:var(--up)"></i><i style="width:${b.flat / b.n * 100}%;background:#aab4b5"></i><i style="width:${b.down / b.n * 100}%;background:var(--down)"></i></span><span class="down">▼ ${b.down}</span>`;
  }

  // ───────────── gelen kutusu ─────────────
  const dateOf = (t) => { const d = new Date(t * 1000), now = new Date(); const same = d.toDateString() === now.toDateString();
    return same ? `Bugün ${BA.hm(t)}` : `${BA.DAYS[d.getDay()]} ${d.getDate()} ${BA.MONTHS[d.getMonth()]}`; };
  function renderInbox(){
    const unread = list.filter(d => !seen.has(d.id)).length;
    const nK = list.filter(isKurum).length, nEx = list.filter(d => !isKurum(d) && d.kind !== 'Piyasa Haberi' && !OFFICIAL.has(d.kind)).length;
    $m('#mInboxTitle').innerHTML = list.length ? `Gelen Kutusu: <b class="m-trc">🇹🇷 ${nK}</b> kurum, <b>${nEx}</b> uzman, <b>${list.length - nK - nEx}</b> haber · <b class="m-unread">${unread}</b> okunmamış` : 'Gelen Kutusu';
    if(!list.length){ $m('#mRows').innerHTML = ''; return; }
    const start = Math.max(0, Math.min(idx - 1, list.length - 6));
    $m('#mRows').innerHTML = list.slice(start, start + 6).map((d, i) => {
      const cur = start + i === idx, unr = !seen.has(d.id) && !cur, fresh = Date.now() / 1000 - d.time < 3 * 3600;
      const head = d.author && d.kind !== 'Piyasa Haberi' ? `${d.author}: ${d.title}` : d.title;
      return `<div class="m-row ${cur ? 'cur' : ''} ${unr ? 'unread' : ''}"><span class="m-env">${unr ? '✉️' : '📨'}${fresh ? '<i class="m-dot"></i>' : ''}</span><span class="m-h">${isKurum(d) ? '<i class="m-flag">🇹🇷</i>' : ''}${esc(head)}</span><span><i class="m-kind" style="--k:${kindColor(d.kind)}">${esc(d.kind)}</i></span><span>${esc(d.source)}</span><span>${esc(dateOf(d.time))}</span></div>`;
    }).join('');
    const cur = list[idx];
    root.querySelectorAll('#mSubTabs [data-k]').forEach(el => el.classList.toggle('on', cur ? (el.dataset.k === 'kurum' ? !!isKurum(cur) : !isKurum(cur) && el.dataset.k === cur.kind) : false));
  }

  // ───────────── mesaj paneli + hisse kartı ─────────────
  function coachLine(d, s){
    const b = breadth();
    if(s && s.k === 'hisse'){
      const r = rankOf(s.s), parts = [`<b>${s.s}</b> bugün <span class="${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</span>`];
      if(r) parts.push(r[2] ? `Tüm BIST'te <b>${r[0]}.</b> sırada` : `Borsa Ligi'nde <b>${r[0]}.</b> sırada`);
      if(s.m1 != null) parts.push(`1 ayda ${pct(s.m1)}`);
      return parts.join(' · ');
    }
    if(s && b.n) return `<b>BIST 100</b> <span class="${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</span> · ${b.n} hisse: <b class="up">▲ ${b.up}</b> artıda, <b class="down">▼ ${b.down}</b> ekside`;
    return 'Piyasa verileri bekleniyor…';
  }
  function card(s, label){
    if(!s) return `<aside class="m-card"><div class="m-card-name">${esc(label)}</div><p style="font-size:22px;color:#7a8a8c">Fiyat verisi bekleniyor…</p></aside>`;
    const r = s.k === 'hisse' ? rankOf(s.s) : null;
    const form = (s.form || []).map(f => `<i class="${f}">${f}</i>`).join('') || '—';
    const rows = [
      ['Gün aralığı', s.lo != null ? `${price(s.lo)} – ${price(s.hi)}` : '—'],
      s.k === 'hisse' ? ['İşlem hacmi', s.tv ? big(s.tv) + ' ₺' : '—'] : ['Önceki kapanış', price(s.pc)],
      ['1 ay', s.m1 != null ? `<span class="${dir(s.m1)}">${pct(s.m1)}</span>` : '—'],
      r ? ['Lig sırası', `${r[0]} / ${r[1]}`] : ['Tür', esc(s.sec)],
      ['Form (5 gün)', `<span class="m-form">${form}</span>`],
    ];
    return `<aside class="m-card">
      <div class="m-card-name">${esc(s.s)} <small>${esc(s.n)}</small></div>
      <div class="m-card-art" style="--c:${secColor(s.sec)}">${spark(s.spark, 400, 88, { base:s.pc, upColor:'#7ee0c3', downColor:'#ff8a80', sw:3 })}<span class="m-tick">${esc(s.s)}</span><span class="m-secb">${esc((s.sec || '').toUpperCase())}</span></div>
      <div class="m-card-price"><strong>${mprice(s)}${s.k === 'hisse' ? ' ₺' : ''}</strong><span class="m-chip ${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</span></div>
      <dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
    </aside>`;
  }
  function renderMsg(){
    const d = list[idx];
    if(!d){
      $m('#mMsg').innerHTML = `<div class="m-empty">Uzman analizleri ve piyasa haberleri kaynaklardan toplanıyor…</div>${card(quote('XU100'), 'BIST 100')}`;
      return;
    }
    seen.add(d.id);
    const code = (d.tickers || []).find(c => quote(c)) || 'XU100';
    const s = quote(code);
    typeSearch(code);
    $m('#mMsg').innerHTML = `<article class="m-article">
        <div class="m-kick"><i class="m-kind" style="--k:${kindColor(d.kind)}">${(KIND[d.kind] || ['', ''])[1]} ${esc(d.kind)}</i>${kurumChips(d)}${d.author ? `<span class="m-author">${esc(d.author)}</span>` : ''}<span>· ${esc(d.source)}</span><span>· ${esc(BA.ago(d.time))}</span></div>
        <h2>${esc(d.title)}</h2>
        ${d.summary ? `<p>${esc(d.summary)}</p>` : ''}
        <div class="m-coach"><div class="m-coach-face">${BULL}</div><div class="m-bubble">${coachLine(d, s)}</div></div>
        <div class="m-src">Kaynak: <b>${esc(d.feed)}</b>${d.link ? ' · Yazının tamamı kaynağın sitesinde' : ''} · Bu bir yatırım tavsiyesi değildir.</div>
      </article>${card(s, code)}`;
  }
  let typeT = null;
  function typeSearch(txt){
    clearInterval(typeT); const el = $m('#mSearch'); let i = 0; el.textContent = '';
    typeT = setInterval(() => { el.textContent = txt.slice(0, ++i); if(i >= txt.length) clearInterval(typeT); }, 90);
  }

  // ───────────── skor bandı (alfabetik) ─────────────
  let trackKey = '';
  function itemHTML(s){ return `<span class="m-tk-item" data-s="${s.s}"><b>${esc(s.k === 'hisse' ? s.s : (MK_NAME[s.s] || s.n))}</b><span class="v">${mprice(s)}</span><em class="${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</em></span>`; }
  function renderTicker(){
    const list = stocks();
    const x = quote('XU100');
    $m('#mCount').innerHTML = x ? `BIST 100 <span>${price(x.p, 2)}</span><em class="${dir(x.chp)}">${arrow(x.chp)} ${pct(x.chp)}</em>` : 'BIST 100 —';
    if(!list.length){ $m('#mTrack').innerHTML = '<span class="m-tk-item">Hisse fiyatları kaynaktan bekleniyor…</span>'; trackKey = ''; return; }
    const key = list.map(s => s.s).join();
    if(key !== trackKey){
      trackKey = key;
      let html = '', letter = '';
      const fx = (M().markets || []).filter(m => m.s !== 'XU100');
      for(const s of list){
        const L = s.s[0];
        if(L !== letter){ letter = L; html += `<span class="m-tk-letter">${L}</span>`; }
        html += itemHTML(s);
      }
      html += `<span class="m-tk-letter" style="background:#2f63c4">₺</span>` + fx.map(itemHTML).join('');
      const tr = $m('#mTrack');
      tr.innerHTML = html + html;
      requestAnimationFrame(function hz(){ if(!tr.scrollWidth) return setTimeout(hz, 500); tr.style.setProperty('--D', Math.max(60, tr.scrollWidth / 2 / TICKER_PX) + 's'); });   // gizliyken ölçülen 0 uzunluk bandı hızlandırmasın
    } else {
      const all = [...list, ...(M().markets || [])];
      const by = Object.fromEntries(all.map(s => [s.s, s]));
      root.querySelectorAll('#mTrack [data-s]').forEach(el => {
        const s = by[el.dataset.s]; if(!s) return;
        el.querySelector('.v').textContent = mprice(s);
        const em = el.querySelector('em'); em.className = dir(s.chp); em.textContent = `${arrow(s.chp)} ${pct(s.chp)}`;
      });
    }
  }

  // ───────────── ara ekranlar ─────────────
  // 🇹🇷 Kurumlar Masası turda 3 kez, Basın (TCMB + KAP) 2 kez
  const SCENES = ['genel', 'kurum', 'lig', 'resmi', 'puan', 'endeks', 'kurum', 'danisman', 'ligtum', 'istatistik', 'resmi', 'golcu', 'kurum', 'kadro', 'sektor', 'kupa', 'taraftar', 'abone'];
  let sceneIdx = 0, ixTimer = null;
  function proc(title, sub, body, tab){
    setTab(tab);
    return `<div class="m-proc" style="--T:${IX_SECS}s"><div class="m-proc-bar">İşleniyor… <i><b></b></i><span>${esc(sub)}</span></div>
      <div class="m-proc-box"><h3>${title}<small>${M() && M().updated ? 'Son güncelleme ' + BA.hm(M().updated) : ''} · Yatırım tavsiyesi değildir</small></h3><div class="m-proc-body">${body}</div></div></div>`;
  }
  function leagueTable(rows, head, color, zone){
    return `<div class="lg"><div class="lg-h" style="--hc:${color}">${head}</div>
      <div class="lg-th"><span>#</span><span>Kod</span><span>Şirket</span><span style="text-align:right">Fiyat</span><span style="text-align:right">Değişim</span><span style="text-align:right">Form</span></div>
      ${rows.map((s, i) => `<div class="lg-tr ${i < 3 ? zone : ''}" style="--i:${i}"><span class="r">${s.rank || i + 1}</span><span class="c">${esc(s.s)}</span><span class="n">${esc(s.n)}</span><span class="p">${price(s.p)}</span><span class="x ${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</span><span class="m-form">${(s.form || []).map(f => `<i class="${f}">${f}</i>`).join('')}</span></div>`).join('')}</div>`;
  }
  // ───────────── FM2010 ek ekranlar (Futbol/Fırsat Vitrini ile aynı çizgi) ─────────────
  const formHTML = (f) => (f || []).map(x => `<i class="${x}">${x}</i>`).join('');
  const streak = (s) => { let k = 0; for(const x of [...(s.form || [])].reverse()){ if(x === 'Y') k++; else break; } return k; };
  const avg = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  // genel tablo: cols = [[başlık, genişlik, hizalama]], rows = [[hücre HTML…]]
  function grid(head, color, cols, rows, opts = {}){
    const gt = cols.map(c => c[1]).join(' ');
    return `<div class="lg ${opts.cls || ''}"><div class="lg-h" style="--hc:${color}">${head}</div>
      <div class="lg-th" style="grid-template-columns:${gt}">${cols.map(c => `<span style="text-align:${c[2] || 'left'}">${c[0]}</span>`).join('')}</div>
      ${rows.map((r, i) => `<div class="lg-tr ${opts.dense ? 'dense' : ''} ${(opts.zone && opts.zone(i)) || ''}" style="--i:${i};grid-template-columns:${gt}">${r.map((c, k) => `<span style="text-align:${cols[k][2] || 'left'}">${c}</span>`).join('')}</div>`).join('') || '<div class="lg-tr"><span></span><span>Veri bekleniyor</span></div>'}</div>`;
  }
  const codeCell = (s) => `<b class="c">${esc(s.s)}</b>`;
  const chg = (x) => `<b class="${dir(x)}">${x == null ? '—' : arrow(x) + ' ' + pct(x)}</b>`;
  const squad = () => { const a = stocks().filter(s => s.x30); return (a.length >= 10 ? a : [...x100()].sort((p, q) => (q.tv || 0) - (p.tv || 0))).slice(0, 30); };

  function fmScene(name){
    const r = ranked(), x = quote('XU100');
    if(name === 'genel'){
      const items = [...list.filter(isKurum).slice(0, 4), ...list.filter(d => !isKurum(d))].slice(0, 7);
      const b = breadth(), tavan = stocks().filter(s => s.chp >= 9.5).length, taban = stocks().filter(s => s.chp <= -9.5).length;
      const fx = ['USDTRY', 'EURTRY', 'GRAM', 'BRENT'].map(quote).filter(Boolean);
      const box = (h, body, cls = '') => `<div class="ov-box ${cls}"><h4>${h}</h4>${body}</div>`;
      return proc('🏠 Genel Bakış · Piyasanın özeti', 'Genel bakış hazırlanıyor', `<div class="ov">
        ${box('🎯 Günün Maçı · BIST 100', x ? `<div class="ov-big"><strong>${mprice(x)}</strong><span class="m-chip ${dir(x.chp)}">${arrow(x.chp)} ${pct(x.chp)}</span></div>${spark(x.spark, 520, 120, { base:x.pc, upColor:'#2fa45f', downColor:'#e3262c', sw:3 })}<div class="ov-row"><span>Gün aralığı</span><b>${price(x.lo, 2)} – ${price(x.hi, 2)}</b></div><div class="ov-row"><span>1 ay</span>${chg(x.m1)}</div>${fx.map(s => `<div class="ov-row"><span>${esc(MK_NAME[s.s] || s.n)}</span><span><b>${mprice(s)}</b> ${chg(s.chp)}</span></div>`).join('')}` : '<p>Veri bekleniyor</p>', 'ov-main')}
        ${box('📰 Son gelişmeler', items.map((d, i) => `<div class="ov-news" style="--i:${i}"><i class="m-kind" style="--k:${kindColor(d.kind)}">${isKurum(d) ? '🇹🇷' : (KIND[d.kind] || ['', ''])[1]}</i><span>${esc(d.title)}</span></div>`).join('') || '<p>Haber bekleniyor</p>')}
        ${box('🏆 Borsa Ligi · ilk 5', r.slice(0, 5).map((s, i) => `<div class="ov-row" style="--i:${i}"><span><em>${i + 1}.</em> <b class="c">${esc(s.s)}</b></span>${chg(s.chp)}</div>`).join(''))}
        ${box('🩺 Kadro Durumu', `<div class="ov-row"><span>Artıda</span><b class="up">▲ ${b.up}</b></div><div class="ov-row"><span>Ekside</span><b class="down">▼ ${b.down}</b></div><div class="ov-row"><span>Tavana yakın (≥ %9,5)</span><b class="up">${tavan}</b></div><div class="ov-row"><span>Tabana yakın (≤ −%9,5)</span><b class="down">${taban}</b></div>`)}
      </div>`, 'genel');
    }
    if(name === 'puan'){
      const sq = [...squad()].sort((a, b) => (b.m1 ?? -999) - (a.m1 ?? -999));
      if(sq.length < 6) return null;
      const half = Math.ceil(sq.length / 2);
      const cols = [['#', '40px', 'center'], ['Kod', '100px'], ['Şirket', '1fr'], ['Fiyat', '110px', 'right'], ['Gün', '110px', 'right'], ['1 Ay (Puan)', '130px', 'right'], ['Form', '128px', 'right']];
      const row = (s, i) => [`<em>${i + 1}</em>`, codeCell(s), `<span class="n">${esc(s.n)}</span>`, price(s.p), chg(s.chp), chg(s.m1), `<span class="m-form">${formHTML(s.form)}</span>`];
      const z = (off) => (i) => i + off < 3 ? 'zone-up' : i + off >= sq.length - 3 ? 'zone-down' : '';
      return proc(`🏆 Sezon Tablosu · ${stocks().some(s => s.x30) ? 'BIST 30' : 'en hacimli 30'} · son 1 ayın puan durumu`, 'Puan durumu hesaplanıyor',
        grid('Sıra 1–' + half, '#1f8a70', cols, sq.slice(0, half).map((s, i) => row(s, i)), { dense:true, zone:z(0) }) +
        grid('Sıra ' + (half + 1) + '–' + sq.length, '#244a50', cols, sq.slice(half).map((s, i) => row(s, i + half)), { dense:true, zone:z(half) }), 'lig');
    }
    if(name === 'kadro'){
      const sq = [...squad()].sort((a, b) => (a.sec || '').localeCompare(b.sec || '', 'tr') || a.s.localeCompare(b.s));
      if(sq.length < 6) return null;
      const half = Math.ceil(sq.length / 2);
      const cols = [['Kod', '96px'], ['Şirket', '1fr'], ['Mevki (sektör)', '170px'], ['Fiyat', '105px', 'right'], ['Gün', '105px', 'right'], ['Hacim', '110px', 'right']];
      const row = (s) => [codeCell(s), `<span class="n">${esc(s.n)}</span>`, `<span class="pos" style="--c:${secColor(s.sec)}">${esc(s.sec)}</span>`, price(s.p), chg(s.chp), s.tv ? big(s.tv) : '—'];
      return proc(`👕 Kadro · ${stocks().some(s => s.x30) ? 'BIST 30' : 'en hacimli 30'} hisse, mevkilerine göre`, 'Kadro listesi açılıyor',
        grid('Kadro 1/2', '#3d6fd8', cols, sq.slice(0, half).map(row), { dense:true }) + grid('Kadro 2/2', '#3d6fd8', cols, sq.slice(half).map(row), { dense:true }), 'kadro');
    }
    if(name === 'istatistik'){
      const all = stocks();
      const top3 = (arr, val, fmt) => arr.slice(0, 3).map((s, i) => `<div class="ov-row" style="--i:${i}"><span><em>${i + 1}.</em> <b class="c">${esc(s.s)}</b> <small>${esc(s.n)}</small></span>${fmt(s)}</div>`).join('') || '<p>—</p>';
      const by = (f) => [...all].filter(s => f(s) != null && isFinite(f(s)));
      const boxes = [
        ['⬆ Günün en çok yükseleni', top3(by(s => s.chp).sort((a, b) => b.chp - a.chp), 0, s => chg(s.chp))],
        ['⬇ Günün en çok düşeni', top3(by(s => s.chp).sort((a, b) => a.chp - b.chp), 0, s => chg(s.chp))],
        ['⚽ Hacim lideri', top3(by(s => s.tv).sort((a, b) => b.tv - a.tv), 0, s => `<b>${big(s.tv)} ₺</b>`)],
        ['🌟 1 ayın yıldızı', top3(by(s => s.m1).sort((a, b) => b.m1 - a.m1), 0, s => chg(s.m1))],
        ['🥶 1 ayın en kötüsü', top3(by(s => s.m1).sort((a, b) => a.m1 - b.m1), 0, s => chg(s.m1))],
        ['🔥 Yükseliş serisi (gün)', top3([...all].filter(s => streak(s) >= 2).sort((a, b) => streak(b) - streak(a) || b.chp - a.chp), 0, s => `<span class="m-form">${formHTML(s.form)}</span>`)],
      ];
      return proc('👑 Borsa İstatistikleri · günün ve ayın liderleri', 'İstatistikler derleniyor', `<div class="stg">${boxes.map(([h, b], i) => `<div class="ov-box" style="--i:${i}"><h4>${h}</h4>${b}</div>`).join('')}</div>`, 'istatistik');
    }
    if(name === 'danisman'){
      const notes = [];
      const b = breadth();
      if(x) notes.push(['📊', `BIST 100 bugün <b class="${dir(x.chp)}">${pct(x.chp)}</b>${x.m1 != null ? `; son 1 ayda <b class="${dir(x.m1)}">${pct(x.m1)}</b>` : ''}.`]);
      if(b.n) notes.push(['🩺', `${b.n} hisse: <b class="up">▲ ${b.up}</b> artıda, <b class="down">▼ ${b.down}</b> ekside — piyasa geneli ${b.up > b.down * 1.3 ? '<b class="up">alıcılı</b>' : b.down > b.up * 1.3 ? '<b class="down">satıcılı</b>' : 'dengeli'}.`]);
      const st = [...x100()].filter(s => streak(s) >= 4).sort((a, c) => streak(c) - streak(a));
      if(st.length) notes.push(['🔥', `<b>${st.slice(0, 3).map(s => s.s).join(', ')}</b> son ${streak(st[0])} işlem gününün hepsinde yükseldi.`]);
      const v = [...stocks()].filter(s => s.tv).sort((a, c) => c.tv - a.tv)[0];
      if(v) notes.push(['⚽', `Günün hacim lideri <b>${v.s}</b>: ${big(v.tv)} ₺ işlem gördü, ${pct(v.chp)}.`]);
      const g = {}; x100().forEach(s => (g[s.sec] = g[s.sec] || []).push(s.chp));
      const secs = Object.entries(g).filter(([, a]) => a.length >= 3).map(([k, a]) => [k, avg(a)]).sort((a, c) => c[1] - a[1]);
      if(secs.length >= 2) notes.push(['🏟️', `En güçlü sektör <b>${esc(secs[0][0])}</b> (<b class="${dir(secs[0][1])}">${pct(Math.round(secs[0][1] * 100) / 100)}</b>), en zayıfı <b>${esc(secs.at(-1)[0])}</b> (<b class="${dir(secs.at(-1)[1])}">${pct(Math.round(secs.at(-1)[1] * 100) / 100)}</b>).`]);
      const m1 = [...x100()].filter(s => s.m1 != null).sort((a, c) => c.m1 - a.m1)[0];
      if(m1) notes.push(['🌟', `BIST 100'de son 1 ayın en çok kazandıranı <b>${m1.s}</b> (<b class="${dir(m1.m1)}">${pct(m1.m1)}</b>).`]);
      const u = quote('USDTRY'), gr = quote('GRAM');
      if(u || gr) notes.push(['💱', [u && `Dolar <b>${mprice(u)}</b> (${pct(u.chp)})`, gr && `gram altın <b>${mprice(gr)} ₺</b> (${pct(gr.chp)})`].filter(Boolean).join(', ') + '.']);
      if(notes.length < 3) return null;
      return proc('🧑‍💼 Danışman Notları · Baş Analist Boğa', 'Notlar hazırlanıyor', `<div class="dn"><div class="dn-face">${BULL}<b>Baş Analist Boğa</b><small>Notlar yalnız fiyat verisinden üretilir · yatırım tavsiyesi değildir</small></div><div class="dn-list">${notes.slice(0, 7).map(([ic, t], i) => `<div class="dn-n" style="--i:${i}"><span>${ic}</span><p>${t}</p></div>`).join('')}</div></div>`, 'danisman');
    }
    if(name === 'kurum'){
      const items = ((BA.state.news && BA.state.news.items) || []).filter(isKurum);
      const ORDER = ['TCMB', 'SPK', 'BDDK', 'KAP', 'BIST', 'TSPB', 'TVF', 'Eximbank', 'TÜİK', 'Hazine', 'Ticaret Bak.', 'Sanayi Bak.', 'Enerji', 'Savunma', 'TOGG', 'TMSF', 'Rekabet', 'Takasbank', 'TİM', 'TOBB', 'KGF', 'Kalkınma B.', 'Kamu Bankası', 'Yatırım Ofisi', 'TOKİ', 'THY'];
      const by = {};
      items.forEach(i => (i.kurum && i.kurum.length ? i.kurum : ['Yerli']).forEach(k => (by[k] = by[k] || []).push(i)));
      const ks = Object.keys(by).sort((a, c) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(c) + 1 || 99)).slice(0, 9);
      if(!ks.length) return null;
      return proc('🇹🇷 Kurumlar Masası · resmî ve yerli-milli kurumlardan son gelişmeler', 'Kurum duyuruları derleniyor', `<div class="km">${ks.map((k, n) => { const a = by[k].sort((p, q) => q.time - p.time); return `<div class="km-c" style="--i:${n}"><div class="km-h"><b>🇹🇷 ${esc(k)}</b><small>${a.length} kayıt</small></div>${a.slice(0, 2).map(i => `<p><span>${esc(i.title)}</span><small>${esc(i.source)} · ${esc(dateOf(i.time))}</small></p>`).join('')}</div>`; }).join('')}</div>`, 'basin');
    }
    if(name === 'kupa'){
      const grp = (sec) => stocks().filter(s => s.sec === sec || (sec === 'Holding' && /Holding/i.test(s.sec))).sort((a, b) => b.chp - a.chp).slice(0, 12);
      const A = grp('Banka'), B = grp('Holding');
      if(A.length < 3 && B.length < 3) return null;
      const cols = [['#', '40px', 'center'], ['Kod', '100px'], ['Şirket', '1fr'], ['Fiyat', '110px', 'right'], ['Gün', '110px', 'right'], ['1 Ay', '110px', 'right'], ['Form', '128px', 'right']];
      const row = (s, i) => [`<em>${i + 1}</em>`, codeCell(s), `<span class="n">${esc(s.n)}</span>`, price(s.p), chg(s.chp), chg(s.m1), `<span class="m-form">${formHTML(s.form)}</span>`];
      const z = (i) => i < 2 ? 'zone-up' : '';
      const xb = quote('XBANK');
      return proc(`🏆 Borsa Kupası · Grup aşaması${xb ? ` <span class="sq-sub">BIST Banka ${mprice(xb)} ${arrow(xb.chp)} ${pct(xb.chp)}</span>` : ''}`, 'Grup tabloları hesaplanıyor',
        grid('A Grubu · Bankalar', '#2c4a63', cols, A.map(row), { dense:true, zone:z }) + grid('B Grubu · Holdingler', '#7a4fd1', cols, B.map(row), { dense:true, zone:z }), 'lig');
    }
    return undefined;
  }

  function scene(name){
    if(BIG_SCENES.has(name)){ const h = fmScene(name); if(h) return h; name = 'lig'; }
    const r = ranked(), n = r.length;
    if(name === 'resmi'){
      const items = (BA.state.news && BA.state.news.items) || [];
      const tc = items.filter(i => i.kind === 'Resmî Açıklama').slice(0, 7), kap = items.filter(i => i.kind === 'KAP Bildirimi').slice(0, 9);
      if(tc.length || kap.length){
        const col = (arr, head, color) => `<div class="lg"><div class="lg-h" style="--hc:${color}">${head}</div>${arr.map((i, k) => `<div class="lg-tr rs" style="--i:${k}"><span class="r">${k + 1}</span><span class="t">${esc(i.title)}</span><span class="d">${esc(dateOf(i.time))}</span></div>`).join('') || '<div class="lg-tr rs" style="--i:0"><span></span><span class="t">Kayıt yok</span></div>'}</div>`;
        return proc('🎙️ Basın Toplantısı · Resmî açıklamalar', 'Açıklamalar derleniyor', col(tc, '🏛️ Resmî kurumlar · TCMB, SPK, BDDK ve diğerleri', '#a92a2a') + col(kap, '📜 KAP · son şirket bildirimleri', '#0b5cad'), 'basin');
      }
      name = 'lig';
    }
    if(!n && name !== 'abone') name = 'abone';
    if(name === 'ligtum'){
      if(!hasWide()) return scene('golcu');
      const all = ranked(true), N = all.length;
      const top = all.slice(0, 10).map((s, i) => ({ ...s, rank:i + 1 }));
      const bottom = all.slice(-10).reverse().map((s, i) => ({ ...s, rank:N - i }));
      return proc(`🌍 Tüm BIST · ${N} hissenin puan durumu`, 'Bütün hisseler sıralanıyor', leagueTable(top, '⬆ Günün en çok yükselenleri · tüm BIST', '#1f8a70', 'zone-up') + leagueTable(bottom, '⬇ Günün en çok düşenleri · tüm BIST', '#a92a2a', 'zone-down'), 'lig');
    }
    if(name === 'lig'){
      const top = r.slice(0, 10).map((s, i) => ({ ...s, rank:i + 1 }));
      const bottom = r.slice(-10).reverse().map((s, i) => ({ ...s, rank:n - i }));
      return proc('🏆 Borsa Ligi · BIST 100 Puan Durumu', 'Puan durumu hesaplanıyor', leagueTable(top, '⬆ Şampiyonluk yarışı · günün yükselenleri', '#1f8a70', 'zone-up') + leagueTable(bottom, '⬇ Küme düşme hattı · günün düşenleri', '#a92a2a', 'zone-down'), 'lig');
    }
    if(name === 'golcu'){
      const v = [...stocks()].filter(s => s.tv).sort((a, b) => b.tv - a.tv).slice(0, 10);
      const rows = v.map((s, i) => `<div class="lg-tr" style="--i:${i};grid-template-columns:44px 120px 1fr 200px 160px 140px"><span class="r">${i + 1}</span><span class="c">${esc(s.s)}</span><span class="n">${esc(s.n)} · ${esc(s.sec)}</span><span class="p">⚽ ${big(s.tv)} ₺</span><span class="p">${price(s.p)}</span><span class="x ${dir(s.chp)}">${pct(s.chp)}</span></div>`).join('');
      return proc('⚽ Gol Krallığı · En yüksek işlem hacmi', 'Hacim istatistikleri', `<div class="lg"><div class="lg-h" style="--hc:#e8601c">Günün golcüleri: en çok para dönen hisseler</div><div class="lg-th" style="grid-template-columns:44px 120px 1fr 200px 160px 140px"><span>#</span><span>Kod</span><span>Şirket</span><span style="text-align:right">Hacim</span><span style="text-align:right">Fiyat</span><span style="text-align:right">Değişim</span></div>${rows}</div>`, 'istatistik');
    }
    if(name === 'endeks'){
      const mk = (M().markets || []).filter(s => s.s !== 'BTC').slice(0, 12);
      return proc('📊 Skorbord · Endeksler, döviz ve emtia', 'Skorlar güncelleniyor', `<div class="sb">${mk.map((s, i) => `<div class="sb-t" style="--i:${i}"><b>${esc(s.n)}</b><strong>${mprice(s)}</strong><span class="m-chip ${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</span>${spark(s.spark, 300, 80, { base:s.pc, upColor:'#7ee0c3', downColor:'#ff8a80' })}</div>`).join('')}</div>`, 'endeks');
    }
    if(name === 'sektor'){
      const g = {};
      stocks().forEach(s => { (g[s.sec] = g[s.sec] || []).push(s.chp); });
      const rows = Object.entries(g).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length, v.length]).sort((a, b) => b[1] - a[1]).slice(0, 14);
      const mx = Math.max(1, ...rows.map(r => Math.abs(r[1])));
      return proc('🏟️ Sektör Puan Durumu · ortalama günlük değişim', 'Sektörler sıralanıyor', `<div class="sec">${rows.map(([k, v, c], i) => { const w = Math.abs(v) / mx * 50; return `<div class="sec-r" style="--i:${i}"><span>${esc(k)} <small>${c} hisse</small></span><span class="tr"><i style="${v >= 0 ? `left:50%;width:${w}%;background:var(--up)` : `right:50%;width:${w}%;background:var(--down)`}"></i></span><span class="x ${dir(v)}">${pct(Math.round(v * 100) / 100)}</span><span></span></div>`; }).join('')}</div>`, 'lig');
    }
    if(name === 'taraftar'){
      const clubs = M().clubs || {};
      const cs = Object.keys(clubs).map(c => quote(c)).filter(Boolean).sort((a, b) => b.chp - a.chp);
      if(!cs.length) return scene('abone');
      const nm = { FENER:'Fenerbahçe', BJKAS:'Beşiktaş', GSRAY:'Galatasaray', TSPOR:'Trabzonspor' };
      return proc('⚽ Taraftar Köşesi · Spor hisseleri derbisi', 'Derbi tablosu', `<div class="tf">${cs.map((s, i) => `<div class="tf-c" style="--i:${i};--a:${clubs[s.s][0]};--b:${clubs[s.s][1]}"><span class="rank">${i + 1}.</span><h4>${esc(s.s)}</h4><h5>${esc(nm[s.s] || s.n)}</h5><strong>${price(s.p)} ₺</strong><span class="m-chip ${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</span>${spark(s.spark, 300, 160, { base:s.pc, upColor:'#ffffff', downColor:'#ffd0d0' })}<div class="tf-f">Form <span class="m-form">${(s.form || []).map(f => `<i class="${f}">${f}</i>`).join('')}</span>${s.m1 != null ? ` · 1 ay ${pct(s.m1)}` : ''}</div></div>`).join('')}</div>`, 'taraftar');
    }
    // abone
    return proc('👍 Beğen · Abone ol · Yorum yaz', 'Yayın sürüyor', `<div class="ab"><div><h4>Borsa Vitrini'ne abone ol!</h4>
      <div class="ab-row"><span style="--c:#e3262c;--i:0">👍 Beğen</span><span style="--c:#1f8a70;--i:1">🔔 Abone ol</span><span style="--c:#3d6fd8;--i:2">💬 Hangi hisseyi takip edelim?</span></div>
      <p>Uzman analizleri, piyasa haberleri ve BIST hisselerinin skorları her gün canlı.</p>
      <div class="ab-mr"><b>Mr. Anduv!</b> her yerde <b class="ab-h">@mranduv</b> · yayınlar, sosyal medya ve resmî parçalar:</div>
      <div class="ab-pf">${PF.map(([ad, bg, fg], i) => `<span style="--pc:${bg};--pt:${fg};--i:${i}">${ad}</span>`).join('')}</div>
      <p class="ab-legal">Burada yer alan bilgi, yorum ve analizler yatırım danışmanlığı kapsamında değildir; yatırım tavsiyesi niteliği taşımaz. Fiyatlar gecikmeli olabilir.</p></div></div>`, '');
  }
  function setTab(t){ root.querySelectorAll('#mTabs span').forEach(el => el.classList.toggle('on', el.dataset.t === t)); }
  function showScene(name){
    const ix = $m('#mIx');
    ix.innerHTML = scene(name);
    ix.hidden = false; root.classList.add('ix-on');
    return BIG_SCENES.has(name) ? BIG_SECS : IX_SECS;
  }
  function hideScene(){ $m('#mIx').hidden = true; root.classList.remove('ix-on'); setTab('mesaj'); }

  // ───────────── akış ─────────────
  function fill(secs){
    const f = $m('#mContFill');
    f.style.animation = 'none'; void f.offsetWidth;
    f.style.animation = `mFill ${secs}s linear forwards`;
    $m('#mContinue').classList.remove('m-go'); void f.offsetWidth; $m('#mContinue').classList.add('m-go');
  }
  function renderAll(){ renderCal(); renderNote(); renderBreadth(); renderInbox(); renderMsg(); renderTicker(); }
  function next(){
    step++;
    nextPlatform();
    if(step % 5 === 0){
      const secs = showScene(SCENES[sceneIdx++ % SCENES.length]);
      fill(secs); clearTimeout(ixTimer); ixTimer = setTimeout(next, secs * 1000);
      return;
    }
    hideScene();
    if(list.length) idx = (idx + 1) % list.length;
    renderInbox(); renderMsg(); fill(SECS);
    clearTimeout(ixTimer); ixTimer = setTimeout(next, SECS * 1000);
  }

  let started = false;
  BA.onUpdate(() => {
    rebuild();
    renderNote(); renderBreadth(); renderTicker(); renderCal();
    if(!started && (BA.state.market || BA.state.marketError) && (BA.state.news || BA.state.newsError)){
      started = true;
      renderAll();
      const forced = qs.get('sahne');
      if(forced){ fill(showScene(forced)); return; }
      fill(SECS); ixTimer = setTimeout(next, SECS * 1000);
    } else if(started && !root.classList.contains('ix-on')){
      renderInbox();
      if(!$m('.m-article')) renderMsg();
    }
  });
  setInterval(renderCal, 15000);

  // ───────────── seans zili + geri sayım ─────────────
  // BIST pay piyasası: 10:00 açılış zili, 18:10 kapanış (resmî tatiller hesaba katılmaz).
  // Takvim şeridinde sıradaki zile geri sayım; son 10 dakikada sağ üstte büyük geri sayım, son dakikada zil.
  const nowS = () => Date.now() / 1000;
  function istAt(daysAhead, h, m){   // Türkiye saatiyle (UTC+3) belirli gün/saat → Unix zamanı
    const d = BA.ist(); d.setDate(d.getDate() + daysAhead); d.setHours(h, m, 0, 0);
    return nowS() + (d.getTime() - BA.ist().getTime()) / 1000;
  }
  function nextBell(){
    for(let i = 0; i < 8; i++){
      const d = BA.ist(); d.setDate(d.getDate() + i);
      if(d.getDay() === 0 || d.getDay() === 6) continue;
      for(const [k, h, m] of [['acilis', 10, 0], ['kapanis', 18, 10]]){
        const t = istAt(i, h, m);
        if(t > nowS()) return { k, t };
      }
    }
    return null;
  }
  const cdText = (t) => {
    const d = Math.max(0, Math.round(t - nowS())), h = Math.floor(d / 3600), m = Math.floor(d % 3600 / 60), sec = d % 60, two = (n) => String(n).padStart(2, '0');
    return d >= 86400 ? `${Math.floor(d / 86400)} gün ${h % 24} sa` : `${h ? h + ':' : ''}${two(m)}:${two(sec)}`;
  };
  const down = document.createElement('div'); down.className = 'm-down'; down.hidden = true; root.appendChild(down);
  const flash = document.createElement('div'); flash.className = 'm-flash'; flash.hidden = true; root.appendChild(flash);
  let bellAt = nextBell(), downShown = false;
  setInterval(() => {
    root.querySelectorAll('.cd[data-t]').forEach(el => { el.textContent = cdText(Number(el.dataset.t)); });
    if(!bellAt) { bellAt = nextBell(); return; }
    const left = bellAt.t - nowS();
    if(left <= 600 && left > 0){
      if(!downShown){ downShown = true; down.innerHTML = `<small>${bellAt.k === 'acilis' ? 'SEANS AÇILIŞINA' : 'SEANS KAPANIŞINA'}</small><b class="cd" data-t="${bellAt.t}">${cdText(bellAt.t)}</b><span>Borsa İstanbul · pay piyasası</span>`; down.hidden = false; }
      if(Math.round(left) === 60) try { BA_SES.zil(); } catch(err){}
    }
    if(left <= 0){
      const k = bellAt.k; downShown = false; down.hidden = true;
      if(nowS() - bellAt.t < 30) ringBell(k);   // bilgisayar uykudan yeni uyandıysa eski zili çalma
      bellAt = nextBell(); renderCal();
    }
  }, 1000);
  function ringBell(k){
    const x = quote('XU100');
    if(k === 'acilis'){ showFlash('🔔', 'SEANS AÇILDI', 'Borsa İstanbul pay piyasasında işlemler başladı · iyi seanslar', 'bell'); try { BA_SES.acilis(); } catch(e){} }
    else { showFlash('🔔', 'SEANS KAPANDI', x ? `BIST 100 günü ${mprice(x)} puandan ${pct(x.chp)} ile kapattı` : 'Borsa İstanbul pay piyasasında işlemler sona erdi', 'bell'); try { BA_SES.kapanis(); } catch(e){} }
  }

  // ───────────── flaş uyarılar (FM'deki "son dakika" kutusu) ─────────────
  // · 🇹🇷 yeni kurum / KAP / resmî açıklama gelince (yayın açıldıktan sonra gelenler) · BIST 100 ±%1/2/3 eşiğini geçince
  // Her uyarı en az 7 sn ekranda kalır; birden çoksa sıraya girer.
  const fq = []; let fBusy = false;
  function showFlash(ic, head, text, kind){
    fq.push([ic, head, text, kind]);
    if(!fBusy) nextFlash();
  }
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
  BA.onUpdate(() => {
    const items = (BA.state.news && BA.state.news.items) || [];
    if(!items.length) return;
    if(!primed){ items.forEach(i => knownIds.add(i.id)); primed = true; return; }
    const fresh = items.filter(i => !knownIds.has(i.id));
    fresh.forEach(i => knownIds.add(i.id));
    const k = fresh.filter(i => isKurum(i) && nowS() - i.time < 6 * 3600).sort((a, b) => b.time - a.time)[0];
    if(k && Date.now() - lastFlashAt > 45000){
      lastFlashAt = Date.now();
      const tag = (k.kurum && k.kurum[0]) || (k.kind === 'KAP Bildirimi' ? 'KAP' : 'YERLİ');
      showFlash('🇹🇷', `FLAŞ · ${tag}`, k.title, 'kurum');
      try { BA_SES.flas(); } catch(e){}
    }
  });
  let lvl = null;
  BA.onUpdate(() => {
    const x = quote('XU100'), m = M();
    if(!x || !m || m.demo && !qs.get('esik')) return;
    const L = Math.trunc(x.chp);   // ±1, ±2, ±3 … tam yüzde eşikleri
    if(lvl === null || !(m.session && m.session.open)){ lvl = L; return; }
    if(Math.abs(L) > Math.abs(lvl) && Math.sign(L) === Math.sign(x.chp) && L !== 0){
      showFlash(L > 0 ? '📈' : '📉', `BIST 100 %${Math.abs(L)} ${L > 0 ? 'YÜKSELİŞTE' : 'DÜŞÜŞTE'}`, `Endeks ${mprice(x)} puan · günlük değişim ${pct(x.chp)}`, L > 0 ? 'up' : 'down');
      try { BA_SES.esik(L); } catch(e){}
    }
    lvl = L;
  });

  // ───────────── 7/24 bekçisi ─────────────
  // · Sunucuya ulaşılamazsa bantta uyarı (renderNote) ve 20 sn'de bir yeniden deneme
  // · 6 saatte bir sakin anda sayfa tazelenir (OBS'de bellek şişmesin) · üst üste hata olursa sayfa kendini yeniler
  const BOOT = Date.now();
  let errs = 0;
  addEventListener('error', () => { if(++errs > 25) location.reload(); });
  setInterval(() => { errs = Math.max(0, errs - 5); }, 120000);
  setInterval(() => {
    const quiet = !fBusy && !downShown && !root.classList.contains('ix-on');
    if(Date.now() - BOOT > 6 * 3600 * 1000 && quiet && !BA.state.marketError) location.reload();
  }, 60000);

  addEventListener('keydown', (e) => {
    if(e.key === 'ArrowRight'){ clearTimeout(ixTimer); next(); }
    if(e.key === 'f'){ const k = list.find(isKurum) || list[0]; if(k){ showFlash('🇹🇷', `FLAŞ · ${(k.kurum && k.kurum[0]) || 'KURUM'}`, k.title, 'kurum'); try { BA_SES.flas(); } catch(err){} } }   // prova
    if(e.key === 'z') ringBell(nextBell() ? nextBell().k : 'acilis');   // prova
    if(e.key === 'e'){ const x = quote('XU100'); if(x){ showFlash('📈', 'BIST 100 %2 YÜKSELİŞTE', `Endeks ${mprice(x)} puan · prova`, 'up'); try { BA_SES.esik(1); } catch(err){} } }
  });
})();
