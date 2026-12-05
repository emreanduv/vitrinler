// Sümer Vitrini — "Menajer modu" yayın görünümü (FM2010).
// Kil tabletler menajerlik oyununun gelen kutusuna düşen mesajlar gibi akar; her tablet açıldığında satırları
// önce çivi yazısı olarak belirir, sonra Türkçeye "çözülür" (vahiy hissi). Yanında tablet kartı, altta kronoloji
// alt yazısı kayar; her 4 mesajda bir ara ekran gelir:
// Tanrılar Meclisi · Kronoloji · Kral Listesi · Şehirler haritası · Atasözleri · Kâtip Okulu · İlk'ler · Arkeoloji gündemi · Abone ol.
// ?yayin=1 · ?yayin=1&sayfa=4.5 (satır başına saniye) · ?yayin=1&sahne=panteon|kronoloji|krallistesi|sehirler|atasozu|isaret|ilkler|arkeoloji|abone
// ?yayin=1&tablet=inanna-inis (o tabletle başla)
// Yeni (v2): Bugün ve O Gün · Gılgamış haftalık dizisi · Efsane mi Gerçek mi · Babil Göğü · Adını çivi yazısıyla yaz · İzleyici oylaması · CDLI'den günün gerçek tableti · sesli okuma (www/ses/)
(function(){
  const qs = SA.qs;
  if(qs.get('yayin') !== '1') return;
  document.body.classList.add('yayin');
  const LINE = Math.min(8, Math.max(1.5, Number(qs.get('sayfa')) || 4.5));   // satır başına saniye (sakin okuma)
  const HOLD = 10;                                                              // son satırdan sonra bekleme
  const IX_SECS = 22;
  const { esc, kindChip, kindColor, kindIcon, yearLabel, num } = SA;

  const ZIG = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6l3.2 7.6 8.2.6-6.3 5.3 2 8-7.1-4.4-7.1 4.4 2-8-6.3-5.3 8.2-.6z" fill="#ffe08a" stroke="#5a3a12" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 90h72v-12H14zM22 78h56V66H22zM31 66h38V54H31zM39 54h22V44H39z" fill="#f2e3c0" stroke="#3b2410" stroke-width="3" stroke-linejoin="round"/><path d="M46 90V70h8v20" fill="#3b2410"/><path d="M50 44v-8" stroke="#3b2410" stroke-width="3"/></svg>`;
  const SCRIBE = `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="16" y="12" width="64" height="78" rx="14" fill="#d9a46a" stroke="#3b2410" stroke-width="4"/><path d="M26 26h14M44 26h8M56 26h14M26 34h22M52 34h18" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/><circle cx="38" cy="54" r="7" fill="#fff" stroke="#3b2410" stroke-width="2.5"/><circle cx="60" cy="54" r="7" fill="#fff" stroke="#3b2410" stroke-width="2.5"/><circle cx="39" cy="55" r="3.2" fill="#3b2410"/><circle cx="61" cy="55" r="3.2" fill="#3b2410"/><path d="M38 70q11 8 22 0" fill="none" stroke="#3b2410" stroke-width="3.5" stroke-linecap="round"/><path d="M78 84L96 48" stroke="#3b2410" stroke-width="7" stroke-linecap="round"/><path d="M78 84L96 48" stroke="#e0b04a" stroke-width="3.5" stroke-linecap="round"/><path d="M76 88l2-4" stroke="#3b2410" stroke-width="3" stroke-linecap="round"/></svg>`;

  // ───────────── iskelet ─────────────
  const root = document.createElement('div');
  root.id = 'mgr';
  root.innerHTML = `
    <div class="m-cal" id="mCal"></div>
    <div class="m-nav">
      <span class="m-btn m-back">◀ Geri</span><span class="m-btn m-dim">İleri ▶</span>
      <span class="m-btn m-ico">🏠</span><span class="m-btn">Mitler ▾</span><span class="m-btn">Destanlar ▾</span><span class="m-btn">İlahiler ▾</span><span class="m-btn">Bilgelik ▾</span><span class="m-btn">Akad ▾</span><span class="m-btn m-ico">?</span>
      <span class="m-search">🔍 <i id="mSearch"></i></span>
      <span class="m-btn m-fa">SA ▾</span>
    </div>
    <div class="m-continue" id="mContinue"><b>➜</b><span>Devam</span><i id="mContFill"></i></div>
    <div class="m-band">
      <div class="m-crest">${ZIG}</div>
      <div class="m-title"><h1>Sümer <em>Vitrini</em></h1><span id="mSub">Kil Tabletler Yayını</span></div>
      <div class="m-demo" id="mDemo" hidden>DEMO · YEREL VERİ</div>
      <div class="m-right">
        <span class="m-music" aria-hidden="true"><em class="mb-note">♫</em><i></i><i></i><i></i><i></i><i></i><span class="m-sig">Mr. Anduv!</span></span>
        <span class="m-live"><i></i>CANLI</span>
        <time id="mClock">--:--</time>
      </div>
      <div class="m-tabs" id="mTabs"><span data-t="genel">🏠 Genel Bakış</span><span data-t="mesaj" class="on">📜 Tabletler</span><span data-t="tanri">🏛️ Tanrılar</span><span data-t="kron">⏳ Kronoloji</span><span data-t="kral">👑 Kral Listesi</span><span data-t="harita">🗺️ Şehirler</span><span data-t="ark">⛏️ Arkeoloji</span></div>
    </div>
    <div class="m-sub" id="mSubTabs"><span data-k="">Gelen Kutusu</span>${['Mit','Destan','İlahi','Ağıt','Bilgelik','Yasa','Mektup','Bugün ve O Gün','Dizi','Arkeoloji Haberi'].map(k => `<span data-k="${k}">${kindIcon(k)} ${k === 'Arkeoloji Haberi' ? 'Haber' : k === 'Bugün ve O Gün' ? 'Bugün↔O Gün' : k}</span>`).join('')}<span class="m-note" id="mNote"></span></div>
    <div class="m-main" id="mMain">
      <div class="m-inbox-head"><h2 id="mInboxTitle">Gelen Kutusu</h2><span class="m-livecount" id="mLiveCount"></span><span class="m-poll" id="mPoll" hidden></span><span class="m-btn">Filtre ▾</span></div>
      <div class="m-table">
        <div class="m-th"><span></span><span>Tablet</span><span>Tür</span><span>Buluntu yeri</span><span>Dönem</span></div>
        <div class="m-rows" id="mRows"></div>
      </div>
      <div class="m-msg" id="mMsg"></div>
      <div class="m-ix" id="mIx" hidden></div>
    </div>
    <div class="m-goal" id="mRev" hidden></div>
    <div class="m-name" id="mName" hidden></div>
    <div class="m-ticker"><div class="m-tk-label"><i></i>⏳ KRONOLOJİ</div><div class="m-tk-win"><div class="m-tk-track" id="mTrack"></div></div><div class="m-tk-count" id="mCount"></div></div>`;
  document.body.appendChild(root);
  const $m = (s) => root.querySelector(s);

  function fit(){
    const k = Math.min(innerWidth / 1920, innerHeight / 1080);
    root.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px, ${(innerHeight - 1080 * k) / 2}px) scale(${k})`;
  }
  addEventListener('resize', fit); fit();

  // ───────────── akış sırası ─────────────
  // Üç havuz dönüşümlü: (mit + destan) · (ilahi, ağıt, bilgelik, tartışma) · (yasa, mektup, liste, belge).
  // Havuzların içi her gün farklı (tarihe göre karıştırılır); her 5 tabletten sonra bir arkeoloji haberi.
  let list = [], idx = 0, step = 0, seen = new Set(), lastKey = '';
  function shuffle(a, s){ const r = (() => { let h = s; return () => ((h = (h * 1103515245 + 12345) >>> 0) % 10000) / 10000; })(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function rebuild(){
    const T = SA.tablets(), N = SA.news().slice(0, 6);
    if(!T.length) return;
    const lc = (SA.state.corpus && SA.state.corpus.liveCount) || {};
    const ES = SA.esle().filter(e => SA.tablet(e.tablet)).slice(0, 8), EP = SA.weekEpisode();
    const key = T.map(t => t.id + t.satirlar.join('').length).join() + '|' + N.map(n => n.id).join() + '|' + lc.etcsl + '/' + lc.wiki + '|' + ES.map(e => e.id).join() + '|' + (EP ? EP.no : '');
    if(key === lastKey) return;
    lastKey = key;
    const d = SA.ist(), daySeed = d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate();
    const pools = [
      T.filter(t => ['Mit', 'Destan'].includes(t.tur)),
      T.filter(t => ['İlahi', 'Ağıt', 'Bilgelik', 'Tartışma'].includes(t.tur)),
      T.filter(t => !['Mit', 'Destan', 'İlahi', 'Ağıt', 'Bilgelik', 'Tartışma'].includes(t.tur)),
    ].map((p, i) => shuffle([...p], daySeed + i * 7));
    // mit/destan havuzu en kalabalık: her turda ondan iki tane (A · B · A · C)
    const out = [], ptr = [0, 0, 0], total = pools.reduce((s, p) => s + p.length, 0);
    for(let guard = 0; out.length < total && guard < 500; guard++){
      for(const pi of [0, 1, 0, 2]){ const v = pools[pi][ptr[pi]++]; if(v) out.push(v); }
    }
    const items = out.map(t => ({ type:'tablet', id:t.id, t }));
    N.forEach((nw, i) => { const at = Math.min(items.length, (i + 1) * 6 - 1); items.splice(at, 0, { type:'news', id:'n:' + nw.id, n:nw }); });
    ES.forEach((e, i) => { const at = Math.min(items.length, 2 + i * 5); items.splice(at, 0, { type:'esle', id:'e:' + e.id, e, t:SA.tablet(e.tablet) }); });
    if(EP) items.splice(Math.min(items.length, 1), 0, { type:'dizi', id:'d:' + EP.no, b:EP });
    const prev = list[idx] && list[idx].id;
    list = items;
    const want = !prev && qs.get('tablet') ? list.findIndex(x => x.id === qs.get('tablet')) : -1;
    const at = prev ? list.findIndex(x => x.id === prev) : want;
    idx = at >= 0 ? at : 0;
  }
  const kindOf = (x) => x.type === 'news' ? 'Arkeoloji Haberi' : x.type === 'esle' ? 'Bugün ve O Gün' : x.type === 'dizi' ? 'Dizi' : x.t.tur;
  const titleOf = (x) => x.type === 'news' ? x.n.title : x.type === 'esle' ? x.e.haber.title : x.type === 'dizi' ? `Gılgamış Destanı · Bölüm ${x.b.no}: ${x.b.baslik}` : x.t.baslik;

  // ───────────── takvim şeridi ─────────────
  let calPage = 0;
  setInterval(() => { calPage++; renderCal(); }, 8000);
  function renderCal(){
    const n = SA.ist(), mo = SA.moon(), bab = SA.babMonth((SA.ekler().aylar) || []);
    const clock = `${SA.two(n.getHours())}:${SA.two(n.getMinutes())}`;
    const cells = [`<div class="m-day today"><span>📅</span><b>${n.getDate()} ${SA.MONTHS[n.getMonth()]} ${SA.DAYS[n.getDay()]}</b>${bab ? `<span class="m-sess calm" title="Yaklaşık Babil ayı">𒌗 ${esc(bab)} ≈</span>` : ''}<time>${clock}</time></div>`];
    if(calPage % 2 === 1 && list.length > 1){
      for(let k = 1; k <= 4; k++){
        const x = list[(idx + k) % list.length]; if(!x) break;
        const title = titleOf(x).replace(/^Gılgamış Destanı · /, 'Gılgamış · ');
        cells.push(`<div class="m-day m-mk"><small>Sırada · ${k}</small><span><em style="color:${kindColor(kindOf(x))}">${kindIcon(kindOf(x))}</em><b class="m-mk-t">${esc(title.split(':')[0])}</b></span></div>`);
      }
    } else {
      const T = SA.tablets(), tur = new Set(T.map(t => t.tur)).size, G = SA.gods().length;
      const old = Math.min(...T.map(t => t.yil)), K = (SA.ekler().kronoloji || []);
      cells.push(`<div class="m-day m-mk"><small>Nanna'nın yüzü · Ay</small><span><b>${mo.icon} ${esc(mo.name)}</b><em>%${mo.ill}</em></span></div>`);
      cells.push(`<div class="m-day m-mk"><small>Tablet arşivi</small><span><b>📜 ${T.length} tablet</b><em>${tur} tür</em></span></div>`);
      cells.push(`<div class="m-day m-mk"><small>Tanrılar meclisi</small><span><b>🏛️ ${G} tanrı</b><em>${(SA.ekler().sehirler || []).length} şehir</em></span></div>`);
      cells.push(`<div class="m-day m-mk"><small>En eski tablet</small><span><b>⏳ ${isFinite(old) ? yearLabel(old) : '—'}</b></span></div>`);
    }
    $m('#mCal').innerHTML = cells.join('') + `<div class="m-day m-arrows">${[0, 1].map(i => i === calPage % 2 ? '●' : '○').join(' ')}</div>`;
    $m('#mClock').textContent = clock;
    $m('#mSub').textContent = `Kil Tabletler Yayını · ${n.getDate()} ${SA.MONTHS_LONG[n.getMonth()]} ${SA.DAYS_LONG[n.getDay()]}`;
  }

  function renderNote(){
    const c = SA.state.corpus, el = $m('#mNote');
    $m('#mDemo').hidden = !(c && c.demo);
    if(!c){ el.className = 'm-note stale'; el.textContent = SA.state.corpusError ? 'Sunucuya ulaşılamıyor…' : 'Tabletler yükleniyor…'; return; }
    el.className = 'm-note';
    const lc = c.liveCount || {};
    el.innerHTML = c.demo ? 'DEMO · yalnız yerel arşiv' : `Arşiv: ${c.tablets.length} tablet · ETCSL ${lc.etcsl || 0} metin · Wikipedia ${lc.wiki || 0} sayfa`;
  }

  // ───────────── gelen kutusu ─────────────
  function renderInbox(){
    const unread = list.filter(d => !seen.has(d.id)).length, nT = list.filter(x => x.type === 'tablet').length; let nN = list.length - nT;
    const nE = list.filter(x => x.type === 'esle').length; nN -= nE + list.filter(x => x.type === 'dizi').length;
    $m('#mInboxTitle').innerHTML = list.length ? `Gelen Kutusu: <b>${nT}</b> tablet${nE ? `, <b>${nE}</b> bugün↔o gün` : ''}${nN ? `, <b>${nN}</b> haber` : ''} · <b class="m-unread">${unread}</b> okunmamış` : 'Gelen Kutusu';
    if(!list.length){ $m('#mRows').innerHTML = ''; return; }
    const start = Math.max(0, Math.min(idx - 1, list.length - 4));
    $m('#mRows').innerHTML = list.slice(start, start + 4).map((x, i) => {
      const cur = start + i === idx, unr = !seen.has(x.id) && !cur;
      const title = titleOf(x);
      const place = x.type === 'news' ? x.n.source : x.type === 'esle' ? `${x.e.haber.source} ↔ ${x.t.yer}` : x.type === 'dizi' ? 'Ninova · 12 tablet' : x.t.yer;
      const when = x.type === 'news' ? SA.ago(x.n.time) : x.type === 'esle' ? `Bugün ↔ ${yearLabel(x.t.yil)}` : x.type === 'dizi' ? 'Bu haftanın bölümü' : `${yearLabel(x.t.yil)} civarı`;
      return `<div class="m-row ${cur ? 'cur' : ''} ${unr ? 'unread' : ''}"><span class="m-env">${unr ? '✉️' : '📨'}${x.type !== 'tablet' || x.secim ? '<i class="m-dot"></i>' : ''}</span><span class="m-h">${esc(title)}</span><span>${kindChip(kindOf(x), 'm-kind')}</span><span>${esc(place)}</span><span>${esc(when)}</span></div>`;
    }).join('');
    const k = list[idx] ? kindOf(list[idx]) : '';
    root.querySelectorAll('#mSubTabs [data-k]').forEach(el => el.classList.toggle('on', el.dataset.k === k || (k === 'Tartışma' && el.dataset.k === 'Bilgelik') || (k === 'Belge' && el.dataset.k === 'Mektup')));
  }

  // ───────────── tablet kartı ─────────────
  function tabletArt(t){
    const rows = [0, 1, 2, 3, 4].map(r => `<span>${SA.glyphs(t.id + r, 9 - (r % 2))}</span>`).join('');
    const w = t.live && t.live.wiki;
    return `<div class="m-card-art"><div class="m-clay"><div class="m-clay-rows">${rows}</div><b class="m-clay-big">${esc(t.isaret || '𒀭')}</b></div>
      ${w && w.thumb ? `<figure class="m-photo"><img src="${esc(w.thumb)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"><figcaption>📷 Wikipedia</figcaption></figure>` : ''}</div>`;
  }
  function tabletCard(t){
    const e = t.live && t.live.etcsl;
    const rows = [
      ['Tür', `${kindIcon(t.tur)} ${esc(t.tur)}`],
      ['Buluntu', esc(t.yer)],
      ['Bugün', esc(t.muze)],
      ['Dönem', esc(t.donem)],
      ['Kişiler', esc((t.kisiler || []).slice(0, 4).join(', '))],
      [e && e.lines ? 'Satır' : 'Kaynak', e && e.lines ? `~${num(e.lines)} satır <small>(ETCSL)</small>` : t.etcsl ? `ETCSL ${esc(t.etcsl)}` : esc((t.muze.match(/\(([^)]+)\)/) || [])[1] || 'müze kaydı')],
    ];
    return `<aside class="m-card">
      <div class="m-card-name">📜 Tablet Kartı <small>${t.etcsl ? 'ETCSL ' + esc(t.etcsl) : esc(t.dil)}</small></div>
      ${tabletArt(t)}
      <div class="m-card-price"><strong>${esc(yearLabel(t.yil))}</strong><span class="m-chip" style="--c:${kindColor(t.tur)}">${esc(t.dil)}</span></div>
      <dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
    </aside>`;
  }
  function newsCard(){
    const N = SA.news().slice(0, 6);
    return `<aside class="m-card"><div class="m-card-name">⛏️ Arkeoloji gündemi</div><div class="m-mini">${N.map(n => `<div class="mm"><span class="st">${esc(SA.ago(n.time))}</span><span class="t">${esc(n.title)}</span></div>`).join('') || '<p class="mm-empty">Haber bekleniyor…</p>'}</div></aside>`;
  }

  // ───────────── mesaj paneli: satırların "inişi" ─────────────
  let lineTimers = [], msgTimer = null;
  function clearLines(){ lineTimers.forEach(clearTimeout); lineTimers = []; }
  function msgSecs(x){
    if(x.type === 'news') return 18;
    if(x.type === 'esle') return 6 + 2 * LINE + HOLD;
    if(x.type === 'dizi') return 1.6 + x.b.satirlar.length * LINE + HOLD;
    return 1.6 + x.t.satirlar.length * LINE + HOLD;
  }
  function renderMsg(delay = 0){
    clearLines();
    const x = list[idx];
    if(!x){
      $m('#mMsg').innerHTML = `<div class="m-empty">Tablet arşivi açılıyor…<div class="m-coach"><div class="m-coach-face">${SCRIBE}</div><div class="m-bubble">${SA.state.corpusError ? 'Sunucuya ulaşılamadı: <b>start.command</b> çalışıyor mu?' : 'Kâtipler kil tabletleri rafa diziyor…'}</div></div></div>`;
      return;
    }
    seen.add(x.id);
    if(x.type === 'esle'){
      const t = x.t, h = x.e.haber, ln = t.satirlar[x.e.satir] || t.satirlar[0];
      typeSearch('bugün ↔ ' + yearLabel(t.yil));
      markNow(t.yil);
      $m('#mMsg').innerHTML = `<article class="m-article">
        <div class="m-kick">${kindChip('Bugün ve O Gün', 'm-kind')}<span class="m-author">${esc(h.source)}</span><span>· ${esc(SA.ago(h.time))}</span><span>↔ ${esc(t.baslik)}</span></div>
        <h2>${esc(x.e.kopru || 'Bugün ve 4.000 yıl önce')}</h2>
        <div class="bo">
          <div class="bo-l"><small>📰 BUGÜN · ${esc(h.source)}</small><b>${esc(h.title)}</b></div>
          <div class="bo-mid"><span>4.000<br>yıl</span></div>
          <div class="bo-r"><small>𒀭 O GÜN · ${esc(yearLabel(t.yil))} · ${esc(t.yer.split(',')[0])}</small><b>“${esc(ln.replace(/^['“]|['”]$/g, ''))}”</b></div>
        </div>
        <div class="m-coach"><div class="m-coach-face">${SCRIBE}</div><div class="m-bubble"><b>${esc(t.baslik)}:</b> ${esc(t.ne)}</div></div>
        <div class="m-src">Haber: <b>${esc(h.source)}</b> · başlık ve bağlantı yayıncısına aittir · Satır: serbest Türkçe anlatım</div>
      </article>${tabletCard(t)}`;
      return;
    }
    if(x.type === 'dizi'){
      const b = x.b, B = (SA.gilgamis().bolumler || []);
      typeSearch('Gılgamış · Bölüm ' + b.no);
      markNow(-1200);
      $m('#mMsg').innerHTML = `<article class="m-article">
        <div class="m-kick">${kindChip('Dizi', 'm-kind')}<span class="m-author">Gılgamış Destanı</span><span>· Tablet ${b.no} / ${B.length}</span><span>· Bu haftanın bölümü</span>${SA.ses(sesName(x)) ? '<span>· 🔊 Sesli</span>' : ''}</div>
        <h2>Bölüm ${b.no}: ${esc(b.baslik)}</h2>
        <div class="m-lines" id="mLines"><div class="m-lines-in" id="mLinesIn"></div><div class="m-ray"></div></div>
        <div class="m-coach"><div class="m-coach-face">${SCRIBE}</div><div class="m-bubble"><b>📺 ${esc(b.gelecek || '')}</b> Her hafta yeni bölüm: kaçırma!</div></div>
        <div class="m-src">Standart Babil sürümü (Sin-leqi-unninni, MÖ 1200 civarı) · serbest Türkçe anlatım</div>
      </article>${seriesCard(b, B)}`;
      runLines(b.satirlar, delay);
      return;
    }
    if(x.type === 'news'){
      const n = x.n, fresh = Date.now() / 1000 - n.time < 2 * 86400;
      typeSearch(n.key || 'arkeoloji');
      $m('#mMsg').innerHTML = `<article class="m-article">
        <div class="m-kick">${kindChip('Arkeoloji Haberi', 'm-kind')}${fresh ? '<i class="m-new">🆕 YENİ BULUNDU</i>' : ''}<span class="m-author">${esc(n.source)}</span><span>· ${esc(SA.ago(n.time))}</span>${n.lang === 'en' ? '<span>· 🇬🇧 İngilizce kaynak</span>' : ''}</div>
        <h2 class="m-h2-2">${esc(n.title)}</h2>
        ${n.summary ? `<p>${esc(n.summary)}</p>` : ''}
        <div class="m-coach"><div class="m-coach-face">${SCRIBE}</div><div class="m-bubble">Kazı başında yeni bir haber var! Toprağın altından çıkan her tablet, <b>5.000 yıllık</b> bir sesi geri getiriyor.</div></div>
        <div class="m-src">Kaynak: <b>${esc(n.source)}</b>${n.link ? ' · Haberin tamamı kaynağın sitesinde' : ''}</div>
      </article>${newsCard()}`;
      return;
    }
    const t = x.t, e = t.live && t.live.etcsl;
    typeSearch((t.kisiler && t.kisiler[0]) || t.baslik);
    markNow(t.yil);
    $m('#mMsg').innerHTML = `<article class="m-article">
        <div class="m-kick">${x.secim ? '<i class="m-new">🗳️ İZLEYİCİLERİN SEÇİMİ</i>' : ''}${kindChip(t.tur, 'm-kind')}<span class="m-author">${esc(t.yer)}</span><span>· ${esc(t.donem)}</span><span>· ${esc(t.dil)}</span>${SA.ses(sesName(x)) ? '<span>· 🔊 Sesli</span>' : ''}</div>
        <h2>${esc(t.baslik)}</h2>
        <div class="m-lines" id="mLines"><div class="m-lines-in" id="mLinesIn"></div><div class="m-ray"></div></div>
        <div class="m-coach"><div class="m-coach-face">${SCRIBE}</div><div class="m-bubble"><b>Biliyor muydun?</b> ${esc(t.bilgi || t.ne)}</div></div>
        <div class="m-src">${e && e.excerpt ? `<span class="m-en" title="ETCSL İngilizce çevirisinden">🇬🇧 ETCSL ${esc(e.range || '')}: “${esc(e.excerpt)}”</span>` : `Serbest Türkçe anlatım · <b>${esc(t.ne)}</b>`}</div>
      </article>${tabletCard(t)}`;
    runLines(t.satirlar, delay);
  }
  function runLines(lines, delay){
    const box = $m('#mLinesIn');
    lines.forEach((ln, i) => { lineTimers.push(setTimeout(() => revealLine(box, ln, i), (delay + 1.2 + i * LINE) * 1000)); });
    lineTimers.push(setTimeout(() => { const s = $m('.m-src'); if(s) s.classList.add('done'); }, (delay + 1.2 + lines.length * LINE) * 1000));
  }
  function seriesCard(b, B){
    return `<aside class="m-card"><div class="m-card-name">📺 Dizi Kartı <small>12 tablet · 12 hafta</small></div>
      <div class="sr">${B.map(x => `<span class="${x.no === b.no ? 'on' : x.no < b.no ? 'done' : ''}">${['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'][x.no - 1] || x.no}</span>`).join('')}</div>
      <div class="m-card-price"><strong>Tablet ${['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'][b.no - 1] || b.no}</strong><span class="m-chip" style="--c:#9b3b2a">Akadca</span></div>
      <dl><dt>Destan</dt><dd>Gılgamış</dd><dt>Sürüm</dt><dd>Standart Babil</dd><dt>Derleyen</dt><dd>Sin-leqi-unninni</dd><dt>Buluntu</dt><dd>Ninova</dd><dt>Bugün</dt><dd>British Museum</dd><dt>Gelecek</dt><dd>${esc((b.gelecek || '').replace(/^Gelecek hafta:\s*/, ''))}</dd></dl></aside>`;
  }
  const sesName = (x) => x.type === 'dizi' ? `gilgamis-${String(x.b.no).padStart(2, '0')}.mp3` : x.type === 'tablet' ? `${x.t.id}.mp3` : '';
  function revealLine(box, text, i){
    if(!box.isConnected) return;
    box.querySelectorAll('.ln.now').forEach(el => el.classList.remove('now'));
    const el = document.createElement('div');
    el.className = 'ln now';
    const n = Math.max(6, Math.min(22, Math.round(text.length / 4)));
    el.innerHTML = `<span class="no">${i + 1}</span><span class="body"><span class="cu">${SA.randGlyphs(n)}</span><span class="tx">${esc(text)}</span></span>`;
    box.appendChild(el);
    const wrap = box.parentNode, ray = wrap.querySelector('.m-ray');
    ray.classList.remove('go'); void ray.offsetWidth; ray.classList.add('go');
    requestAnimationFrame(() => { wrap.scrollTo({ top:wrap.scrollHeight, behavior:'smooth' }); });
  }
  let typeT = null;
  function typeSearch(txt){
    clearInterval(typeT); const el = $m('#mSearch'); let i = 0; el.textContent = '';
    typeT = setInterval(() => { el.textContent = txt.slice(0, ++i); if(i >= txt.length) clearInterval(typeT); }, 80);
  }

  // ───────────── "Yeni tablet indi" alarmı (Futbol'daki GOL alarmının karşılığı) ─────────────
  function revelation(x){
    if(!x) return 0;
    const el = $m('#mRev');
    if(x.type === 'news'){
      if(Date.now() / 1000 - x.n.time > 2 * 86400) return 0;
      el.innerHTML = `<div class="gl rev dig"><div class="rev-cu">⛏️ ${SA.glyphs(x.id, 8)}</div><div class="gl-word">YENİ BULUNDU!</div>
        <div class="gl-body">${kindChip('Arkeoloji Haberi', 'gl-kind')}<b class="gl-t">${esc(x.n.title)}</b></div><div class="gl-who">${esc(x.n.source)} · ${esc(SA.ago(x.n.time))}</div></div>`;
    } else if(x.type === 'dizi'){
      el.innerHTML = `<div class="gl rev"><div class="rev-cu">${SA.glyphs('gilgamis' + x.b.no, 12)}</div><div class="gl-word">GILGAMIŞ · BÖLÜM ${x.b.no}</div>
        <div class="gl-body">${kindChip('Dizi', 'gl-kind')}<b class="gl-t">${esc(x.b.baslik)}</b></div><div class="gl-who">📺 Bu haftanın bölümü · Standart Babil sürümü</div></div>`;
    } else if(x.type === 'tablet'){
      const t = x.t;
      el.innerHTML = `<div class="gl rev"><div class="rev-cu">${SA.glyphs(t.id, 12)}</div><div class="gl-word">${x.secim ? 'İZLEYİCİLER SEÇTİ' : 'YENİ TABLET İNDİ'}</div>
      <div class="gl-body">${kindChip(t.tur, 'gl-kind')}<b class="gl-t">${esc(t.baslik)}</b></div>
      <div class="gl-who">📍 ${esc(t.yer)} · ${esc(yearLabel(t.yil))} civarı · ${esc(t.dil)}</div></div>`;
    } else return 0;
    el.hidden = false;
    el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
    setTimeout(() => { el.hidden = true; }, 3600);
    return 2.6;
  }

  // ───────────── kronoloji alt yazısı ─────────────
  let trackKey = '';
  function renderTicker(){
    const K = [...(SA.ekler().kronoloji || [])].sort((a, b) => a.y - b.y), I = SA.ekler().ilkler || [];
    const cur = list[idx];
    $m('#mCount').innerHTML = cur && cur.type === 'tablet' ? `<i class="dot"></i>${esc(yearLabel(cur.t.yil))}` : `📜 ${SA.tablets().length} TABLET`;
    if(!K.length){ $m('#mTrack').innerHTML = `<span class="m-tk-item">${SA.state.corpus ? 'Kronoloji bulunamadı' : 'Kronoloji yükleniyor…'}</span>`; trackKey = ''; return; }
    const key = K.map(k => k.y).join() + I.length;
    if(key === trackKey) return;
    trackKey = key;
    let ii = 0;
    const html = K.map((k, i) => `<span class="m-tk-item" data-y="${k.y}"><em>${esc(k.t)}</em><b>${esc(k.b)}</b><span>${esc(k.m)}</span></span>` + ((i + 1) % 3 === 0 && I.length ? `<span class="m-tk-ilk">✨ ${esc(I[ii++ % I.length])}</span>` : '')).join('');
    const tr = $m('#mTrack');
    tr.innerHTML = html + html;
    requestAnimationFrame(() => tr.style.setProperty('--D', Math.max(60, tr.scrollWidth / 2 / 105) + 's'));
  }
  function markNow(y){
    let best = null, d = 1e9;
    root.querySelectorAll('#mTrack [data-y]').forEach(el => { const v = Math.abs(Number(el.dataset.y) - y); if(v < d){ d = v; best = el.dataset.y; } });
    root.querySelectorAll('#mTrack [data-y]').forEach(el => el.classList.toggle('is-now', el.dataset.y === best));
  }

  // ───────────── ara ekranlar ─────────────
  const SCENES = ['efsane', 'gok', 'panteon', 'isim', 'kronoloji', 'oylama', 'atasozu', 'cdli', 'efsane', 'krallistesi', 'isim', 'sehirler', 'isaret', 'oylama', 'arkeoloji', 'ilkler', 'abone'];
  const SCENE_SECS = { efsane:34, gok:28, isim:22, oylama:26, cdli:26 };
  let sceneIdx = 0, ixTimer = null, efIdx = 0, curScene = '';
  const ROMAN = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
  const HUKUM = { efsane:['❌', 'EFSANE', '#c0262d'], kismen:['🟡', 'KISMEN DOĞRU', '#c98a12'], gercek:['✅', 'GERÇEK', '#1f8a4c'] };
  function moonSVG(age){
    const SYN = 29.530588853, f = age / SYN, r = 90, k = Math.cos(2 * Math.PI * f), rx = Math.abs(k) * r, wax = f < .5;
    const outer = wax ? `M0 ${-r} A${r} ${r} 0 0 1 0 ${r}` : `M0 ${-r} A${r} ${r} 0 0 0 0 ${r}`;
    const sweep = wax ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
    return `<svg viewBox="-100 -100 200 200" class="gk-moon"><defs><radialGradient id="mg" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff6d8"/><stop offset="1" stop-color="#e6c873"/></radialGradient></defs>
      <circle r="${r}" fill="#1b2a4a" stroke="#41598d" stroke-width="2"/><path d="${outer} A${rx.toFixed(1)} ${r} 0 0 ${sweep} 0 ${-r}Z" fill="url(#mg)"/></svg>`;
  }
  function moonKey(name){ return /Dolunay/.test(name) ? 'dolunay' : /Yeni/.test(name) ? 'yeniay' : /Küçülen hilal/.test(name) ? 'hilal_son' : /hilal/.test(name) ? 'hilal' : /dördün/.test(name) ? 'dordun' : 'genel'; }
  function pollOptions(){
    const used = new Set(list.slice(Math.max(0, idx - 3), idx + 3).map(x => x.id));
    const C = list.filter(x => x.type === 'tablet' && !used.has(x.id) && ['Mit', 'Destan'].includes(x.t.tur));
    const d = SA.ist(); const o = (d.getHours() * 7 + d.getMinutes()) % Math.max(1, C.length);
    return [C[o], C[(o + 3) % C.length]].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).map(x => x.id);
  }
  function pollHTML(P){
    if(!P) return '';
    const tot = P.oy.reduce((a, b) => a + b, 0) || 0;
    return P.secenekler.map((id, i) => { const t = SA.tablet(id); const pc = tot ? Math.round(P.oy[i] / tot * 100) : 0; return `<div class="pl-o ${P.kazanan === i ? 'win' : ''}" style="--i:${i}"><b class="pl-k">!${i + 1}</b><span class="pl-t">${t ? kindIcon(t.tur) + ' ' + esc(t.baslik) : esc(id)}</span><span class="pl-b"><i style="width:${pc}%"></i></span><em>${P.oy[i]} oy · %${pc}</em></div>`; }).join('');
  }
  function proc(title, sub, body, tab){
    setTab(tab);
    return `<div class="m-proc" style="--T:${IX_SECS}s"><div class="m-proc-bar">İşleniyor… <i><b></b></i><span>${esc(sub)}</span></div>
      <div class="m-proc-box"><h3>${title}<small>Sümer Vitrini · kil tablet arşivi</small></h3><div class="m-proc-body">${body}</div></div></div>`;
  }
  function scene(name){
    const E = SA.ekler();
    curScene = name;
    if(name === 'efsane'){
      const F = SA.efsaneler(); if(!F.length) return scene('gok');
      const f = F[efIdx++ % F.length], H = HUKUM[f.hukum] || HUKUM.kismen, T = SCENE_SECS.efsane;
      return proc('🔍 Efsane mi, Gerçek mi? · Tabletler ve bilim ne diyor', 'Kanıtlar tartılıyor', `<div class="ef">
        <div class="ef-q"><small>İDDİA · ${esc(f.kim)}</small><b>“${esc(f.iddia)}”</b></div>
        <div class="ef-c" style="--i:0"><h4>📜 Tabletler ne diyor?</h4><p>${esc(f.tablet)}</p></div>
        <div class="ef-c" style="--i:1"><h4>🔬 Arkeoloji ve bilim ne diyor?</h4><p>${esc(f.bilim)}</p></div>
        <div class="ef-v" style="--d:${(T * .58).toFixed(1)}s;--h:${H[2]}"><span class="ef-cd">Hüküm geliyor…</span><div class="ef-stamp">${H[0]} ${H[1]}</div><em>${esc(f.kisaca)}</em></div></div>`, 'genel');
    }
    if(name === 'gok'){
      const G = SA.gok(); if(!G.burclar) return scene('panteon');
      const K = SA.sky(), mo = K.moon, B = G.burclar, PL = G.gezegenler || {};
      const mb = B[K.burc(mo.lon)], omens = G.kehanetler || [], day = SA.ist().getDate();
      const keys = [moonKey(mo.name), 'venus_' + K.planets.venus.vis, ...['jupiter', 'mars', 'saturn'].filter(p => K.planets[p].vis !== 'kayip'), 'genel'];
      const pick = []; keys.forEach((k, j) => { const c = omens.filter(o => o.k === k); if(c.length && pick.length < 3) pick.push(c[(day + j) % c.length]); });
      const VIS = { aksam:'🌆 Akşam göğünde', sabah:'🌅 Şafak göğünde', kayip:'☀️ Güneş\'in ışığında, görünmez' };
      const rows = ['venus', 'jupiter', 'mars', 'saturn', 'mercury'].map((p, i) => { const q = K.planets[p], m = PL[p] || { ad:p, bab:'', tanri:'' }, bz = B[K.burc(q.lon)]; return `<div class="gk-p ${q.vis}" style="--i:${i}"><b>${esc(m.ad)}</b><span>${esc(m.bab)} · ${esc(m.tanri)}</span><em>${VIS[q.vis]}</em><small>${q.vis === 'kayip' ? '' : `${esc(bz.tr)} · ${esc(bz.bab)}`}</small></div>`; }).join('');
      return proc('🌙 Babil Göğü Bu Gece · Kâhinler ne yazardı?', 'Gök gözleniyor', `<div class="gk">
        <div class="gk-l">${moonSVG(mo.age)}<h4>${esc(mo.icon)} ${esc(mo.name)} · %${mo.ill}</h4><p>Ay tanrısı <b>Nanna (Sin)</b>, Babil burcu <b>${esc(mb.bab)}</b> (“${esc(mb.anlam)}”) içinde</p><small>Babil ayı ≈ ${esc(SA.babMonth(E.aylar))}</small></div>
        <div class="gk-m"><h4>✨ Gökte bu gece</h4>${rows}</div>
        <div class="gk-r"><h4>📜 Kâhinlerin tableti</h4>${pick.map((o, i) => `<p style="--i:${i}">${esc(o.m)}</p>`).join('')}<small>Babil gök kehaneti derlemelerinin (Enuma Anu Enlil) kalıbında serbest örnekler · eğlence içindir, gerçek tahmin değildir</small></div></div>`, 'genel');
    }
    if(name === 'isim'){
      const L = ((SA.state.canli && SA.state.canli.isimler) || []).slice(-8).reverse();
      const demo = !L.length, N = demo ? ['Emre', 'Ayşe', 'Mehmet', 'Zeynep'].map(ad => ({ ad, demo:true })) : L;
      return proc('✍️ Adını çivi yazısıyla yaz · 4.000 yıllık yazıyla adın', 'Kâtipler kazıyor', `<div class="nm">
        <div class="nm-how"><b>Sohbete yaz:</b><span class="nm-cmd">!isim Adın</span><em>Adın Akadca hece işaretleriyle bir kil tablete kazınsın${demo ? ' · aşağıdakiler örnek' : ''}</em></div>
        <div class="nm-g">${N.map((n, i) => { const c = SA.cuneName(n.ad); return `<div class="nm-t ${i === 0 && !demo ? 'big' : ''} ${[...c.glyphs].length > 4 ? 'long' : ''}" style="--i:${i}"><b class="cun">${esc(c.glyphs)}</b><span>${esc(c.hece)}</span><em>${esc(n.ad)}${n.demo ? ' · örnek' : ''}</em></div>`; }).join('')}</div>
        <small class="nm-not">Okunuş yaklaşıktır: Türkçe sesler Eski Babil hece değerlerine uyarlanır (o, ö, ü → u; ç, ş → š).</small></div>`, 'genel');
    }
    if(name === 'oylama'){
      const cur = SA.state.canli && SA.state.canli.oylama;
      const opts = pollOptions();
      if(!(cur && cur.kalan > 0) && opts.length < 2) return scene('atasozu');
      if(!(cur && cur.kalan > 0)) SA.post('/api/oylama', { secenekler:opts, sure:150 }).then(() => SA.loadCanli());
      const P = cur && cur.kalan > 0 ? cur : { secenekler:opts, oy:opts.map(() => 0), kazanan:null };
      return proc('🗳️ Sıradaki tableti siz seçin!', 'Oylar sayılıyor', `<div class="pl">
        <div class="pl-how"><b>Sohbete yaz:</b> ${P.secenekler.map((_, i) => `<span class="nm-cmd">!${i + 1}</span>`).join(' ya da ')} <em>· Oylama birkaç dakika sürer, kazanan tablet hemen ardından yayına girer</em></div>
        <div class="pl-os" id="mPollBig">${pollHTML(P)}</div></div>`, 'genel');
    }
    if(name === 'cdli'){
      const c = SA.cdli()[0]; if(!c) return scene('krallistesi');
      return proc('🎲 Günün gerçek tableti · Rastgele seçildi', 'Müze arşivi açılıyor', `<div class="cd">
        <figure class="cd-ph"><img src="${esc(c.photo)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('nophoto')"><figcaption>📷 CDLI · ${esc(c.p)}</figcaption></figure>
        <div class="cd-i"><h4>${esc(c.ad || c.p)}</h4>
          <dl><dt>Dönem</dt><dd>${esc(c.donem || '—')}</dd><dt>Yer</dt><dd>${esc(c.yer || '—')}</dd><dt>Tür</dt><dd>${esc(c.tur || '—')}</dd><dt>Dil</dt><dd>${esc(c.dil || '—')}</dd><dt>Bugün</dt><dd>${esc(c.muze || '—')}</dd></dl>
          <div class="cd-atf">${c.satirlar.map(l => `<span>${esc(l)}</span>`).join('')}</div>
          <p class="cd-not">Bu satırları ${c.yil ? `yaklaşık <b>${num(Math.abs(c.yil) + 2026)} yıl önce</b>` : 'binlerce yıl önce'} bir kâtip ıslak kile kamış kalemiyle bastırdı. Okuduğunuz, uzmanların Latin harfleriyle çeviriyazısıdır.</p></div></div>`, 'genel');
    }
    if(name === 'panteon'){
      const G = SA.gods().slice(0, 12);
      if(!G.length) return scene('kronoloji');
      const count = (g) => SA.tablets().filter(t => SA.godsIn(t).some(x => x.id === g.id)).length;
      return proc('🏛️ Tanrılar Meclisi · Sümer ve Akad panteonu', 'Anunnaki toplanıyor', `<div class="pn">${G.map((g, i) => `<div class="pn-c" style="--i:${i};--g:${g.renk}"><b class="pn-s">${esc(g.isaret)}</b><h4>${esc(g.ad)}<small>${g.akad && g.akad !== g.ad ? ' · ' + esc(g.akad) : ''}</small></h4><p>${esc(g.alan)}</p><div class="pn-f"><span>🏛 ${esc(g.sehir)}</span><span>✶ ${esc(g.simge)}</span></div><em class="pn-n">${count(g)} tablet</em></div>`).join('')}</div>`, 'tanri');
    }
    if(name === 'kronoloji'){
      const K = (E.kronoloji || []).filter(k => k.y >= -3500 && k.y <= -500).sort((a, b) => a.y - b.y);
      if(!K.length) return scene('atasozu');
      const X = (y) => (y + 3500) / 3000 * 100;
      const ERAS = [[-4000, -3100, 'Uruk', '#6b7f3a'], [-2900, -2334, 'Erken Hanedanlar', '#2c6b8f'], [-2334, -2154, 'Akad', '#9b3b2a'], [-2112, -2004, 'Ur III', '#1f4fa0'], [-1894, -1595, 'Eski Babil', '#7a4fd1'], [-1595, -1155, 'Kassit', '#8a5a2b'], [-911, -612, 'Yeni Asur', '#4b2d5c'], [-626, -539, 'Yeni Babil', '#b0306a']];
      const rows = [-Infinity, -Infinity, -Infinity, -Infinity], W = 1760, LW = 250;
      const marks = [];
      for(const k of K){
        const x = X(k.y) / 100 * W, L = Math.max(0, Math.min(x - 14, W - LW - 6));
        const r = [0, 2, 1, 3].find(j => rows[j] < L - 8);
        if(r == null) continue;
        rows[r] = L + LW; marks.push({ k, x, r });
      }
      const M = (E.kronoloji || []).filter(k => k.y > 1800);
      return proc('⏳ Kronoloji · Yazının doğuşundan Babil\'in düşüşüne', 'Çağlar diziliyor', `<div class="kr">
        <div class="kr-axis">${ERAS.map(([a, b, n, c], i) => `<span class="kr-era" style="--i:${i};left:${Math.max(0, X(a))}%;width:${X(Math.min(b, -500)) - Math.max(0, X(a))}%;--c:${c}">${esc(n)}</span>`).join('')}
          ${[-3500, -3000, -2500, -2000, -1500, -1000, -500].map(y => `<i class="kr-tick" style="left:${X(y)}%"><b>${yearLabel(y)}</b></i>`).join('')}</div>
        ${marks.map(({ k, x, r }, i) => { const L = Math.max(0, Math.min(x - 14, W - LW - 6)); return `<div class="kr-m r${r}" style="--i:${i};left:${L}px;--dx:${x - L}px"><em>${esc(k.t)}</em><b>${esc(k.b)}</b><span>${esc(k.m)}</span></div>`; }).join('')}
        <div class="kr-mod"><b>⛏️ Yeniden keşif</b>${M.map((k, i) => `<span style="--i:${i}"><em>${esc(k.t)}</em> ${esc(k.b)}</span>`).join('')}</div></div>`, 'kron');
    }
    if(name === 'krallistesi'){
      const L = E.kral_listesi; if(!L) return scene('sehirler');
      const all = [...L.tufan_oncesi, ...L.tufan_sonrasi], mx = Math.max(...all.map(k => k.yil));
      const total = L.tufan_oncesi.reduce((s, k) => s + k.yil, 0);
      const bar = (k, i, c) => `<div class="kl" style="--i:${i}"><span class="kl-k">${esc(k.kral)}</span><span class="kl-s">${esc(k.sehir)}</span><span class="kl-b"><i style="width:${Math.max(.6, k.yil / mx * 100)}%;background:${c}"></i></span><b>${num(k.yil)}</b><small>yıl</small></div>`;
      return proc('👑 Sümer Kral Listesi · "Krallık gökten indiğinde…"', 'Hükümdarlık yılları hesaplanıyor', `
        <div class="lg"><div class="lg-h" style="--hc:#7a4fd1">🌌 Tufandan önce · ${L.tufan_oncesi.length} kral · ${num(total)} yıl</div><div class="kls">${L.tufan_oncesi.map((k, i) => bar(k, i, '#7a4fd1')).join('')}</div></div>
        <div class="lg"><div class="lg-h" style="--hc:#9b3b2a">🌊 Tufandan sonra · ömürler kısalıyor</div><div class="kls">${L.tufan_sonrasi.map((k, i) => bar(k, i + 8, '#c4683a')).join('')}</div><p class="kl-not">${esc(L.not)} Aynı ölçek: Gılgamış'ın 126 yılı neredeyse görünmüyor.</p></div>`, 'kral');
    }
    if(name === 'sehirler'){
      const S = E.sehirler || [], R = E.nehirler || {};
      if(!S.length) return scene('isaret');
      const B = { la0:30.3, la1:33.5, lo0:43.6, lo1:47.9 }, W = 860, H = 500;
      const P = ([la, lo]) => [((lo - B.lo0) / (B.lo1 - B.lo0) * W).toFixed(1), ((B.la1 - la) / (B.la1 - B.la0) * H).toFixed(1)];
      const path = (pts) => 'M' + pts.map(p => P(p).join(' ')).join(' L');
      const K = R['Körfez'] || [];
      const sea = K.length ? `<path d="${path([...K, [B.la0 - .2, B.lo1 + .2], [B.la0 - .2, K[0][1] - .3]])} Z" class="mp-sea"/>` : '';
      const svg = `<svg class="mp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
        <defs><pattern id="sand" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.2" fill="#e2cfa8"/></pattern></defs>
        <rect width="${W}" height="${H}" fill="#f3e6c8"/><rect width="${W}" height="${H}" fill="url(#sand)"/>${sea}
        ${['Fırat', 'Dicle'].filter(k => R[k]).map(k => `<path d="${path(R[k])}" class="mp-river"/><text class="mp-rl" x="${P(R[k][2])[0]}" y="${P(R[k][2])[1]}" dx="${k === 'Dicle' ? 18 : -18}" dy="${k === 'Dicle' ? -10 : 4}" text-anchor="${k === 'Dicle' ? 'start' : 'end'}">${k}</text>`).join('')}
        <text class="mp-sl" x="${W * .84}" y="${H * .94}">Basra Körfezi</text>
        ${S.map((c, i) => { const [x, y] = P([c.lat, c.lon]); return `<g class="mp-c" style="--i:${i}"><circle cx="${x}" cy="${y}" r="9"/><text x="${x}" y="${y}" dx="${c.yon === 'sol' ? -13 : 13}" dy="7" text-anchor="${c.yon === 'sol' ? 'end' : 'start'}">${esc(c.ad)}</text></g>`; }).join('')}
      </svg>`;
      return proc('🗺️ Sümer Şehirleri · İki nehrin arasında', 'Harita çiziliyor', `<div class="mp-wrap">${svg}</div><div class="mp-list">${S.map((c, i) => `<div class="mp-r" style="--i:${i}"><b>${esc(c.ad)}</b><span>${esc(c.tanri)}</span><small>${esc(c.not)}</small></div>`).join('')}</div>`, 'harita');
    }
    if(name === 'atasozu'){
      const A = [...((SA.tablet('atasozleri') || {}).satirlar || []), ...((SA.tablet('suruppak-ogutleri') || {}).satirlar || []).slice(3)];
      if(!A.length) return scene('krallistesi');
      return proc('🦉 Sümer Atasözleri · 4.000 yıllık öğütler', 'Kâtip okulundan', `<div class="as">${A.slice(0, 9).map((s, i) => `<blockquote style="--i:${i}"><b>${SA.glyphs('as' + i, 3)}</b>${esc(s.replace(/^'|'$/g, ''))}</blockquote>`).join('')}</div>`, 'genel');
    }
    if(name === 'isaret'){
      const I = E.isaretler || [];
      if(!I.length) return scene('arkeoloji');
      return proc('✍️ Kâtip Okulu · Bugünün çivi yazısı dersi', 'Kalemler sivriltiliyor', `<div class="is">${I.slice(0, 10).map((s, i) => `<div class="is-c" style="--i:${i}"><b>${esc(s.c)}</b><h4>${esc(s.o)}</h4><em>${esc(s.m)}</em><p>${esc(s.n)}</p></div>`).join('')}</div>`, 'genel');
    }
    if(name === 'arkeoloji'){
      const N = SA.news().slice(0, 7);
      if(!N.length) return scene('ilkler');
      return proc('⛏️ Arkeoloji Gündemi · Mezopotamya\'dan son haberler', 'Kazı raporları', `<div class="nw">${N.map((n, i) => `<div class="nw-r" style="--i:${i}"><span class="nw-s">${esc(n.source)}</span><b>${esc(n.title)}</b><small>${esc(SA.ago(n.time))}${n.lang === 'en' ? ' · 🇬🇧' : ''}</small></div>`).join('')}</div>`, 'ark');
    }
    if(name === 'ilkler'){
      const I = E.ilkler || [];
      if(!I.length) return scene('abone');
      const pick = I.slice(0, 10);
      return proc('✨ Sümerlerin İlk\'leri · Bugün hâlâ kullandıklarımız', 'Arşiv taranıyor', `<div class="il">${pick.map((s, i) => { const m = s.match(/^(\S+)\s+(.*)$/u) || [0, '✨', s]; return `<div class="il-r" style="--i:${i}"><span>${m[1]}</span><b>${esc(m[2])}</b></div>`; }).join('')}</div>`, 'genel');
    }
    return proc('👍 Beğen · Abone ol · Yorum yaz', 'Yayın sürüyor', `<div class="ab"><div><h4>Sümer Vitrini'ne abone ol!</h4>
      <div class="ab-row"><span style="--c:#e3262c;--i:0">👍 Beğen</span><span style="--c:#1f4fa0;--i:1">🔔 Abone ol</span><span style="--c:#c4683a;--i:2">💬 En sevdiğin Sümer tanrısı hangisi?</span></div>
      <p>Sümer, Akad ve Babil'den mitler, destanlar, ilahiler, yasalar ve mektuplar: 5.000 yıllık kil tabletler her gün canlı.</p>
      <p class="ab-legal">Tablet satırları serbest Türkçe anlatımdır. Bilimsel çeviriler: ETCSL (Oxford Üniversitesi) ve müze yayınları.</p></div></div>`, 'genel');
  }
  function setTab(t){ root.querySelectorAll('#mTabs span').forEach(el => el.classList.toggle('on', el.dataset.t === t)); }
  function showScene(name){ clearLines(); stopAudio(); const ix = $m('#mIx'); ix.innerHTML = scene(name); ix.hidden = false; root.classList.add('ix-on'); return SCENE_SECS[curScene] || IX_SECS; }
  function hideScene(){ $m('#mIx').hidden = true; root.classList.remove('ix-on'); setTab('mesaj'); }

  // ───────────── akış ─────────────
  function fill(secs){
    const f = $m('#mContFill');
    f.style.animation = 'none'; void f.offsetWidth;
    f.style.animation = `mFill ${secs}s linear forwards`;
    $m('#mContinue').classList.remove('m-go'); void f.offsetWidth; $m('#mContinue').classList.add('m-go');
  }
  // Sesli okuma: www/ses/<tablet-kimliği>.mp3 ya da gilgamis-01.mp3 … varsa çalar; süre sesin uzunluğuna göre uzar.
  let audio = null;
  function stopAudio(){ if(audio){ try { audio.pause(); } catch(e){} audio = null; } }
  function play(fromScene){
    stopAudio();
    const x = list[idx];
    const d = fromScene || (x && x.type === 'news') ? revelation(x) : 0;
    renderInbox(); renderMsg(d); renderTicker(); renderCal();
    const secs = x ? msgSecs(x) + d : 10;
    fill(secs); clearTimeout(ixTimer); ixTimer = setTimeout(next, secs * 1000);
    const f = x && sesName(x);
    if(f && SA.ses(f)){
      audio = new Audio('ses/' + encodeURIComponent(f));
      const a = audio, t0 = Date.now();
      a.addEventListener('loadedmetadata', () => {
        const need = d + 1.2 + a.duration + 3, left = need - (Date.now() - t0) / 1000;
        if(a === audio && need > secs){ clearTimeout(ixTimer); ixTimer = setTimeout(next, left * 1000); fill(left); }
      });
      setTimeout(() => { if(a === audio) a.play().catch(() => {}); }, (d + 1.2) * 1000);
    }
  }
  function next(){
    step++;
    const wasScene = root.classList.contains('ix-on');
    if(step % 5 === 0){
      const secs = showScene(SCENES[sceneIdx++ % SCENES.length]);
      fill(secs); clearTimeout(ixTimer); ixTimer = setTimeout(next, secs * 1000);
      return;
    }
    hideScene();
    if(list.length) idx = (idx + 1) % list.length;
    play(wasScene);
  }

  // ───────────── canlı etkileşim (panel + YouTube sohbeti) ─────────────
  let lastName = null, lastCmd = null, pollDone = null;
  const toastQ = []; let toastOn = false;
  function nameToast(){
    const n = toastQ.shift(), el = $m('#mName');
    if(!n){ toastOn = false; el.hidden = true; return; }
    toastOn = true;
    const c = SA.cuneName(n.ad);
    el.innerHTML = `<div class="nt ${[...c.glyphs].length > 4 ? 'long' : ''}"><small>✍️ Kâtip kazıdı</small><b class="cun">${esc(c.glyphs)}</b><span>${esc(c.hece)}</span><em>${esc(n.ad)}</em></div>`;
    el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
    setTimeout(nameToast, 8000);
  }
  function onCanli(L){
    if(!L) return;
    const names = L.isimler || [];
    const maxId = names.reduce((m, n) => Math.max(m, n.id), 0);
    if(lastName === null) lastName = maxId;
    names.filter(n => n.id > lastName).forEach(n => toastQ.push(n));
    lastName = Math.max(lastName, maxId);
    if(toastQ.length && !toastOn) nameToast();
    const K = L.komut;
    if(lastCmd === null) lastCmd = K ? K.id : 0;
    if(K && K.id > lastCmd){
      lastCmd = K.id;
      if(K.ad === 'sonraki'){ clearTimeout(ixTimer); next(); }
      else if(K.ad === 'alarm' && list[idx]) revelation(list[idx]);
      else if(K.ad.startsWith('sahne:')){ const secs = showScene(K.ad.slice(6)); fill(secs); clearTimeout(ixTimer); ixTimer = setTimeout(next, secs * 1000); }
    }
    const P = L.oylama, w = $m('#mPoll');
    const big = $m('#mPollBig'); if(big && P) big.innerHTML = pollHTML(P);
    if(P && P.kalan > 0){
      w.hidden = false;
      w.innerHTML = `<b>🗳️</b>${P.secenekler.map((id, i) => { const t = SA.tablet(id); return `<span>!${i + 1} ${esc(t ? t.baslik.split(':')[0].slice(0, 22) : id)} <em>${P.oy[i]}</em></span>`; }).join('')}<i>${Math.floor(P.kalan / 60)}:${SA.two(Math.floor(P.kalan % 60))}</i>`;
    } else w.hidden = true;
    if(P && P.kazanan != null && P.kalan === 0 && pollDone !== P.id){
      pollDone = P.id;
      const id = P.secenekler[P.kazanan], at = list.findIndex(x => x.id === id);
      if(at >= 0 && P.oy.some(v => v > 0)){
        const [it] = list.splice(at, 1); if(at <= idx) idx = Math.max(0, idx - 1);
        it.secim = true; list.splice(idx + 1, 0, it);
      }
    }
  }

  let started = false;
  SA.onUpdate(() => {
    onCanli(SA.state.canli);
    rebuild(); renderNote(); renderTicker();
    if(!started && (SA.state.corpus || SA.state.corpusError) && (SA.state.news || SA.state.newsError)){
      started = true;
      renderCal(); renderTicker();
      const forced = qs.get('sahne');
      if(forced){ renderInbox(); renderMsg(); showScene(forced); fill(IX_SECS); return; }
      play(true);
    } else if(started && !root.classList.contains('ix-on')){
      renderInbox();
      if(!$m('.m-article')) play(false);
    }
  });
  setInterval(renderCal, 20000);
  addEventListener('keydown', (e) => {
    if(e.key === 'ArrowRight'){ clearTimeout(ixTimer); next(); }
    if(e.key === 'v' && list[idx]) revelation(list[idx]);
    if(e.key === 'i'){ toastQ.push({ ad:'Emre' }); if(!toastOn) nameToast(); }
  });
})();
