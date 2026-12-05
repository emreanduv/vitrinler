// Futbol Vitrini — uygulama görünümü (telefon / tablet / masaüstü). Yayın görünümü için yayin.js.
(function(){
  if(FA.qs.get('yayin') === '1' || FA.qs.get('katman')) return;
  const { esc, hm, kit, kitAb, form, score, status, isLive, lgBadge, league } = FA;
  const $ = (s) => document.querySelector(s);
  const KIND = { 'Basketbol':'#f26522', 'Voleybol':'#2b6cb0', 'Maç Haberi':'#1d8a4a', 'Transfer':'#7a4fd1', 'Demeç':'#3d6fd8', 'Köşe Yazısı':'#a2672b', 'Resmî Açıklama':'#a92a2a', 'Futbol Haberi':'#36505a' };
  $('#crest').innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="40" fill="#fffdf6" stroke="#0b1e16" stroke-width="4"/><path d="M50 30l12 9-4.5 14h-15L38 39z" fill="#0b1e16"/><path d="M14 44l10-4 6 10-6 10-8-2M86 44l-10-4-6 10 6 10 8-2M36 86l2-10 12-2 12 2 2 10" fill="#0b1e16" opacity=".9"/><circle cx="41" cy="58" r="5" fill="#fff" stroke="#0b1e16" stroke-width="2"/><circle cx="59" cy="58" r="5" fill="#fff" stroke="#0b1e16" stroke-width="2"/><circle cx="42" cy="59" r="2.5" fill="#0b1e16"/><circle cx="60" cy="59" r="2.5" fill="#0b1e16"/><path d="M42 70q8 6 16 0" fill="none" stroke="#0b1e16" stroke-width="3" stroke-linecap="round"/></svg>`;

  // ── takımlarım (yalnız bu cihazda) ──
  let watch = [];
  try { watch = JSON.parse(localStorage.getItem('fa_watch') || '[]'); } catch(e){}
  const saveWatch = () => { try { localStorage.setItem('fa_watch', JSON.stringify(watch)); } catch(e){} };
  const watched = (id) => watch.some(w => w.id === id);
  function toggleWatch(t){
    watch = watched(t.id) ? watch.filter(w => w.id !== t.id) : [...watch, { id:t.id, n:t.n }];
    saveWatch(); toast(watched(t.id) ? `⭐ ${t.n} takımlarına eklendi` : `${t.n} çıkarıldı`); renderAll();
  }
  function toast(t, ms){ const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms || 1800); }

  // ── sekmeler ──
  let tab = 'maclar';
  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]'); if(!b) return;
    tab = b.dataset.tab;
    document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + tab));
    scrollTo({ top:0 });
  });

  const S = () => FA.state.scores;
  const evs = () => FA.events();

  function header(){
    const n = FA.ist(), s = S();
    $('#clock').textContent = `${FA.two(n.getHours())}:${FA.two(n.getMinutes())}`;
    $('#subline').textContent = `Canlı Skor Merkezi · ${n.getDate()} ${FA.MONTHS_LONG[n.getMonth()]} ${FA.DAYS_LONG[n.getDay()]}`;
    $('#demo').hidden = !(s && s.demo);
    const L = evs().filter(isLive).length;
    if(s){
      $('#sess').textContent = s.stale && s.updated ? `SON KONTROL ${hm(s.updated)}` : L ? `● ${L} MAÇ CANLI` : 'CANLI SKOR';
      $('#sess').classList.toggle('open', !!L && !s.stale);
    } else if(FA.state.scoresError){
      $('#sess').textContent = 'SUNUCUYA ULAŞILAMADI';
    }
  }

  // ── maçlar: gün şeridi + filtre + lig lig liste ──
  let day = FA.todayKey(), filter = 'tum';
  function dayList(){
    const keys = new Set(evs().map(e => FA.dayKey(e.t)));
    keys.add(FA.todayKey());
    return [...keys].sort();
  }
  function renderDays(){
    const ds = dayList();
    if(!ds.includes(day)) day = FA.todayKey();
    $('#days').innerHTML = ds.map(k => {
      const t = Date.parse(k + 'T12:00:00+03:00') / 1000, d = FA.ist(t);
      const n = evs().filter(e => FA.dayKey(e.t) === k), L = n.filter(isLive).length;
      return `<button class="${k === day ? 'on' : ''}" data-day="${k}"><b>${FA.dayLabel(t)}</b><small>${d.getDate()} ${FA.MONTHS[d.getMonth()]}</small><i>${L ? `● ${L}` : n.length || '–'}</i></button>`;
    }).join('');
    const on = $('#days .on'); if(on && !renderDays.done){ on.scrollIntoView({ inline:'center', block:'nearest' }); renderDays.done = true; }
  }
  $('#days').addEventListener('click', (e) => { const b = e.target.closest('[data-day]'); if(!b) return; day = b.dataset.day; renderMatches(); renderDays(); });
  const FILTERS = [['tum', 'Tümü'], ['canli', '● Canlı'], ['tr', '🇹🇷 Türkiye'], ['avrupa', '🇪🇺 Avrupa'], ['dunya', '🌍 Dünya']];
  function renderFilters(){
    $('#filters').innerHTML = FILTERS.map(([k, l]) => `<button class="${k === filter ? 'on' : ''}" data-f="${k}">${l}</button>`).join('');
  }
  $('#filters').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if(!b) return; filter = b.dataset.f; renderFilters(); renderMatches(); });
  function passes(e){
    const l = league(e.lg);
    if(filter === 'canli') return isLive(e);
    if(filter === 'tr') return l.tr || e.h.tr || e.a.tr;
    if(filter === 'avrupa') return e.lg.startsWith('uefa.');
    if(filter === 'dunya') return !l.tr && !e.lg.startsWith('uefa.');
    return true;
  }
  function matchRow(e){
    const star = watched(e.h.id) || watched(e.a.id);
    return `<button class="match ${isLive(e) ? 'live' : ''} ${star ? 'fav' : ''}" data-e="${e.id}">
      <span class="st">${isLive(e) ? '<i></i>' : ''}${esc(status(e))}</span>
      <span class="tm h">${kit(e.h)}</span><b class="sc">${score(e)}</b><span class="tm a">${kit(e.a)}</span>
      ${e.g && e.g.length ? `<span class="gs">${e.g.map(g => `${esc(g.m)} ${esc((g.p || '').split(' ').pop())}`).join(' · ')}</span>` : ''}</button>`;
  }
  function renderMatches(){
    if(!S()){ $('#matches').innerHTML = `<div class="empty">${FA.state.scoresError ? (FA.NATIVE ? 'Skor sunucusuna ulaşılamadı. İnternet bağlantını kontrol et; birkaç saniye içinde yeniden denenecek.' : 'Sunucuya ulaşılamadı. Bilgisayarda <b>start.command</b> çalışıyor mu?') : 'Skorlar yükleniyor…'}</div>`; return; }
    const list = evs().filter(e => (filter === 'canli' ? true : FA.dayKey(e.t) === day) && passes(e));
    if(!list.length){ $('#matches').innerHTML = `<div class="empty">${filter === 'canli' ? 'Şu an canlı maç yok.' : 'Bu gün için maç yok. Gün şeridinden başka bir güne bak.'}</div>`; return; }
    const g = {};
    list.forEach(e => (g[e.lg] = g[e.lg] || []).push(e));
    $('#matches').innerHTML = Object.keys(g).sort((a, b) => league(a).sira - league(b).sira).map(lid => {
      const l = league(lid);
      return `<section class="lgbox"><h3 style="--l:${l.renk}"><span>${esc(l.ulke)}</span>${esc(l.ad)}<small>${g[lid].length} maç</small>${l.tablo ? `<button class="mini" data-table="${lid}">Puan durumu ›</button>` : ''}</h3>${g[lid].sort((a, b) => (isLive(b) - isLive(a)) || a.t - b.t).map(matchRow).join('')}</section>`;
    }).join('');
  }

  // ── puan durumu ──
  let tl = 'tur.1';
  function renderStandings(){
    const tabs = (S() && S().tables) || {};
    const ids = Object.keys(tabs).sort((a, b) => league(a).sira - league(b).sira);
    if(!ids.includes(tl) && ids.length) tl = ids[0];
    $('#lgPick').innerHTML = ids.map(id => `<button class="${id === tl ? 'on' : ''}" data-lg="${id}">${esc(league(id).ulke)} ${esc(league(id).ad)}</button>`).join('');
    const t = tabs[tl];
    if(!t){ $('#standings').innerHTML = `<div class="empty">${S() ? 'Puan durumu henüz gelmedi.' : 'Yükleniyor…'}</div>`; return; }
    $('#standings').innerHTML = t.groups.map(gr => `<div class="ptable">${gr.name && t.groups.length > 1 ? `<h4>${esc(gr.name)}</h4>` : ''}
      <div class="pt-h"><span>#</span><span>Takım</span><span>O</span><span>G</span><span>B</span><span>M</span><span class="w">A:Y</span><span>Av</span><span>P</span></div>
      ${gr.rows.map(r => `<button class="pt-r ${watched(r.t.id) ? 'fav' : ''}" data-team="${esc(r.t.id)}" style="--z:${r.nc || 'transparent'}"><span class="r">${r.r}</span><span class="n">${kit(r.t)}</span><span>${r.o}</span><span>${r.g}</span><span>${r.b}</span><span>${r.m}</span><span class="w">${r.a}:${r.y}</span><span>${r.av > 0 ? '+' : ''}${r.av}</span><b>${r.p}</b></button>`).join('')}</div>`).join('')
      + legend(t.groups[0].rows) + (t.season ? `<p class="hint">${esc(t.season)}</p>` : '') + leadersHTML(tl);
  }
  function leadersHTML(lid){
    const L = ((S() && S().leaders) || {})[lid]; if(!L || !L.cats) return '';
    const box = (title, rows, k) => rows ? `<div class="ptable"><h4>${title}</h4>${rows.slice(0, 10).map((p, i) => `<div class="krow"><span>${i + 1}.</span><b>${esc(p.n)}</b>${kit(p.t)}<em>${p[k]}</em></div>`).join('')}</div>` : '';
    return box('⚽ Gol krallığı', L.cats.gol, 'g') + box('🅰️ Asist krallığı', L.cats.asist, 'a');
  }
  function legend(rows){
    const seen = {}; rows.forEach(r => { if(r.nt && r.nc) seen[r.nt] = r.nc; });
    const k = Object.entries(seen);
    return k.length ? `<div class="legend">${k.map(([a, c]) => `<span><i style="background:${c}"></i>${esc(a)}</span>`).join('')}</div>` : '';
  }
  $('#lgPick').addEventListener('click', (e) => { const b = e.target.closest('[data-lg]'); if(!b) return; tl = b.dataset.lg; renderStandings(); });

  // ── haberler ──
  let kind = '';
  function newsCard(i){
    return `<article class="art">
      <div class="k"><span class="kind" style="--k:${KIND[i.kind] || '#555'}">${esc(i.kind)}</span>${i.author ? `<span class="au">${esc(i.author)}</span>` : ''}<span>${esc(i.source)}</span><span>· ${FA.ago(i.time)}</span></div>
      <h3>${i.link ? `<a href="${esc(i.link)}" target="_blank" rel="noopener">${esc(i.title)}</a>` : esc(i.title)}</h3>
      ${i.summary ? `<p>${esc(i.summary)}</p>` : ''}
      ${i.teams && i.teams.length ? `<div class="tks">${i.teams.map(n => { const t = FA.teamByName(n); return t ? `<button class="tk" data-team="${esc(t.id)}">${kit(t)}</button>` : `<span class="tk">${esc(n)}</span>`; }).join('')}</div>` : ''}
    </article>`;
  }
  function renderNews(){
    const items = (FA.state.news && FA.state.news.items) || [];
    const kinds = ['', 'Maç Haberi', 'Transfer', 'Demeç', 'Köşe Yazısı', 'Resmî Açıklama', 'Futbol Haberi', 'Basketbol', 'Voleybol'];
    $('#kinds').innerHTML = kinds.map(k => `<button class="${k === kind ? 'on' : ''}" data-k="${k}">${k || 'Tümü'} <small>${(k ? items.filter(i => i.kind === k) : items).length}</small></button>`).join('');
    const list = items.filter(i => !kind || i.kind === kind);
    $('#news').innerHTML = list.length ? list.slice(0, 120).map(newsCard).join('') : `<div class="empty">${FA.state.news ? 'Bu türde içerik yok.' : 'Haberler yükleniyor…'}</div>`;
    const h = (FA.state.news && FA.state.news.health) || [], eh = (S() && S().health) || {};
    $('#health').innerHTML = h.map(x => `<div><span>${x.ok ? '🟢' : '🔴'} ${esc(x.name)}</span><span>${x.ok ? x.count + ' başlık' : esc(x.err || 'yanıt yok')}</span></div>`).join('')
      + Object.entries(eh).map(([lid, x]) => `<div><span>${x.ok ? '🟢' : '🔴'} Skor · ${esc(league(lid).ad)}</span><span>${x.ok ? 'tamam' : esc(x.err || 'yanıt yok')}</span></div>`).join('');
  }
  $('#kinds').addEventListener('click', (e) => { const b = e.target.closest('button'); if(!b) return; kind = b.dataset.k; renderNews(); });

  // ── takımlarım ──
  function renderWatch(){
    $('#watchHint').hidden = !!watch.length;
    $('#watch').innerHTML = watch.map(w => {
      const t = evs().map(e => e.h.id === w.id ? e.h : e.a.id === w.id ? e.a : null).find(Boolean) || (FA.teamRow(w.id) || {}).t || { id:w.id, n:w.n, ab:w.n.slice(0, 3), c1:'#36505a', c2:'#fff' };
      const r = FA.teamRow(w.id), ms = evs().filter(e => e.h.id === w.id || e.a.id === w.id).sort((a, b) => a.t - b.t);
      const news = ((FA.state.news && FA.state.news.items) || []).filter(i => (i.teams || []).includes(t.n)).slice(0, 3);
      return `<section class="lgbox"><h3 style="--l:${t.c1}"><button class="mini" data-team="${esc(w.id)}">${kit(t)}</button>${r ? `<small>${esc(league(r.lg).ad)} · ${r.r}. sıra · ${r.p} puan</small>` : ''}</h3>
        ${ms.map(matchRow).join('') || '<div class="empty">Yakın tarihte maç yok.</div>'}
        ${news.length ? `<div class="wnews">${news.map(i => `<a href="${esc(i.link || '#')}" target="_blank" rel="noopener">${esc(i.title)}<small>${esc(i.kind)} · ${esc(i.source)} · ${FA.ago(i.time)}</small></a>`).join('')}</div>` : ''}</section>`;
    }).join('');
  }

  // ── alt yazı (canlı + bugün) ──
  let tkKey = '';
  function renderTicker(){
    const t = Date.now() / 1000;
    const list = evs().filter(e => isLive(e) || (e.t > t - 20 * 3600 && e.t < t + 24 * 3600)).sort((a, b) => (isLive(b) - isLive(a)) || league(a.lg).sira - league(b.lg).sira || a.t - b.t);
    const key = list.map(e => e.id + score(e) + status(e)).join();
    if(key === tkKey) return; tkKey = key;
    const tr = $('#track');
    if(!list.length){ tr.innerHTML = '<span>Yakın saatlerde maç yok</span>'; return; }
    const html = list.map(e => `<span>${lgBadge(e.lg)}<em class="${isLive(e) ? 'live' : ''}">${esc(status(e))}</em><b>${esc(e.h.ab)}</b>${score(e)}<b>${esc(e.a.ab)}</b></span>`).join('');
    tr.innerHTML = html + html;
    (function hz(){ if(!tr.scrollWidth) return setTimeout(hz, 500); tr.style.setProperty('--D', Math.max(40, tr.scrollWidth / 2 / 60) + 's'); })();   // gizliyken ölçülen 0 uzunluk bandı hızlandırmasın
  }

  // ── maç detayı ──
  function sheet(html){ $('#sheetBody').innerHTML = html; const d = $('#sheet'); if(!d.open) d.showModal(); }
  function openMatch(id){
    const e = evs().find(x => x.id === id); if(!e) return;
    const l = league(e.lg), rh = FA.teamRow(e.h.id), ra = FA.teamRow(e.a.id);
    const tl = [...(e.g || []).map(g => ({ ...g, type:'g' })), ...(e.c || []).map(c => ({ ...c, type:'c' }))].sort((a, b) => parseInt(a.m) - parseInt(b.m));
    sheet(`<div class="sh-head" style="--c:${l.renk}"><small>${esc(l.ulke)} ${esc(l.ad)}${e.note ? ' · ' + esc(e.note) : ''}</small>
        <div class="sh-score"><button class="tm" data-team="${esc(e.h.id)}">${kit(e.h)}</button><strong>${score(e)}</strong><button class="tm" data-team="${esc(e.a.id)}">${kit(e.a)}</button></div>
        <div class="sh-st ${isLive(e) ? 'live' : ''}">${isLive(e) ? '● ' : ''}${esc(e.st === 'pre' ? `${FA.dayLabel(e.t, true)} · ${hm(e.t)}` : status(e))}${e.h.pen != null ? ` · Pen. ${e.h.pen}–${e.a.pen}` : ''}</div></div>
      <div class="sh-body">
        ${tl.length ? `<h4>Maç olayları</h4><div class="tline">${tl.map(x => `<div class="ev ${x.s}"><span class="m">${esc(x.m)}</span><span class="p">${x.type === 'g' ? '⚽' : x.red ? '🟥' : '🟨'} ${esc(x.p)}${x.pen ? ' (pen.)' : ''}${x.og ? ' (k.k.)' : ''}</span></div>`).join('')}</div>` : ''}
        ${detailHTML(e)}
        <dl>
          ${e.v ? `<dt>Stat</dt><dd>${esc(e.v)}${e.city ? ', ' + esc(e.city) : ''}</dd>` : ''}
          <dt>Başlama</dt><dd>${esc(FA.dayLabel(e.t, true))} ${hm(e.t)}</dd>
          ${rh ? `<dt>${esc(e.h.n)}</dt><dd>${rh.r}. sıra · ${rh.p} P</dd>` : ''}
          ${ra ? `<dt>${esc(e.a.n)}</dt><dd>${ra.r}. sıra · ${ra.p} P</dd>` : ''}
          ${e.h.form || e.a.form ? `<dt>Form</dt><dd><span class="form">${form(e.h.form)}</span> · <span class="form">${form(e.a.form)}</span></dd>` : ''}
        </dl>
        <div class="sh-actions">${[e.h, e.a].map(t => `<button data-star="${esc(t.id)}">${watched(t.id) ? '★' : '☆'} ${esc(t.n)}</button>`).join('')}</div>
        <p class="legal" style="margin:14px 0 0">Skor kaynağı: ${esc((S() && S().source) || '')} · gecikmeli olabilir.</p></div>`);
  }
  // büyük maçlarda (FB, GS, BJK, TS, Türkiye) sunucunun topladığı canlı anlatım ve istatistik
  const ST = [['Topla oynama', 'possessionPct', '%'], ['Şut', 'totalShots'], ['İsabetli şut', 'shotsOnTarget'], ['Korner', 'wonCorners'], ['Faul', 'foulsCommitted'], ['Ofsayt', 'offsides'], ['Kurtarış', 'saves']];
  function detailHTML(e){
    const d = ((S() && S().details) || {})[e.id]; if(!d) return '';
    const feed = [...(d.feed || [])].reverse().slice(0, 15), h = (d.stats || {}).h || {}, a = (d.stats || {}).a || {};
    const fmt = (v, u) => v == null ? '—' : u === '%' ? `%${Math.round(v)}` : Math.round(v);
    return `${feed.length ? `<h4>🎙️ Canlı anlatım</h4><div class="feed">${feed.map(l => `<div class="fl"><b>${esc(l.m)}</b><span>${esc(l.x)}</span></div>`).join('')}</div>` : ''}
      ${lineupHTML(e, d.lineups)}
      ${h.totalShots != null || a.totalShots != null ? `<h4>📊 İstatistik</h4><div class="stx">${ST.filter(([, k]) => h[k] != null || a[k] != null).map(([lb, k, u]) => `<div><b>${fmt(h[k], u)}</b><span>${lb}</span><b>${fmt(a[k], u)}</b></div>`).join('')}</div>` : ''}`;
  }
  function lineupHTML(e, L){
    if(!L || (!L.h && !L.a)) return '';
    const col = (s) => { const lu = L[s]; if(!lu) return '<div></div>';
      const row = (p) => `<li class="${p.out ? 'out' : ''}"><b>${esc(p.no)}</b> ${esc(p.n)}${p.g ? ' ⚽'.repeat(p.g) : ''}${p.r ? ' 🟥' : p.y ? ' 🟨' : ''}${p.in ? ' 🔼' : p.out ? ' 🔽' : ''}</li>`;
      const xi = lu.p.filter(p => p.st).sort((a, b) => (a.fp || 99) - (b.fp || 99)), bench = lu.p.filter(p => !p.st && p.in);
      return `<div><div class="lu-t">${kit(e[s], e[s].ab)} <small>${esc(lu.f || '')}</small></div><ol>${xi.map(row).join('')}</ol>${bench.length ? `<small class="lu-sub">Oyuna girenler</small><ol>${bench.map(row).join('')}</ol>` : ''}</div>`; };
    return `<h4>👕 İlk 11'ler</h4><div class="lu2">${col('h')}${col('a')}</div>`;
  }
  function openTeam(id){
    const r = FA.teamRow(id), g = FA.teamGames(id);
    const t = (r && r.t) || evs().map(e => e.h.id === id ? e.h : e.a.id === id ? e.a : null).find(Boolean);
    if(!t) return;
    const ms = evs().filter(e => e.h.id === id || e.a.id === id).sort((a, b) => a.t - b.t);
    const news = ((FA.state.news && FA.state.news.items) || []).filter(i => (i.teams || []).includes(t.n)).slice(0, 6);
    sheet(`<div class="sh-head team" style="--c:${t.c1};--b:${t.c2};--i:${FA.ink(t.c1)}"><h2>${esc(t.n)}</h2><small>${r ? `${esc(league(r.lg).ad)} · ${r.r}. sıra${r.nt ? ' · ' + esc(r.nt) : ''}` : esc(t.ab)}</small>
        ${r ? `<div class="sh-big"><strong>${r.p}</strong><span>puan</span></div>` : ''}</div>
      <div class="sh-body">
        ${r ? `<dl><dt>Oynanan</dt><dd>${r.o}</dd><dt>G · B · M</dt><dd>${r.g} · ${r.b} · ${r.m}</dd><dt>Atılan : Yenilen</dt><dd>${r.a} : ${r.y} (${r.av > 0 ? '+' : ''}${r.av})</dd><dt>Form</dt><dd><span class="form">${form(g.form) || '—'}</span></dd></dl>` : ''}
        ${ms.length ? `<h4>Maçlar</h4>${ms.map(matchRow).join('')}` : ''}
        ${news.length ? `<h4>Haberler</h4><div class="wnews">${news.map(i => `<a href="${esc(i.link || '#')}" target="_blank" rel="noopener">${esc(i.title)}<small>${esc(i.kind)} · ${esc(i.source)} · ${FA.ago(i.time)}</small></a>`).join('')}</div>` : ''}
        <div class="sh-actions"><button data-star="${esc(t.id)}">${watched(t.id) ? '★ Takımlarımdan çıkar' : '☆ Takımlarıma ekle'}</button></div></div>`);
  }
  function teamObj(id){ return (FA.teamRow(id) || {}).t || evs().map(e => e.h.id === id ? e.h : e.a.id === id ? e.a : null).find(Boolean); }
  document.addEventListener('click', (e) => {
    const st = e.target.closest('[data-star]');
    if(st){ const t = teamObj(st.dataset.star); if(t){ toggleWatch(t); if($('#sheet').open) openTeam(t.id); } return; }
    const tb = e.target.closest('[data-table]');
    if(tb){ tl = tb.dataset.table; $('#tabs [data-tab=puan]').click(); renderStandings(); return; }
    const tm = e.target.closest('[data-team]');
    if(tm && !e.target.closest('a')){ openTeam(tm.dataset.team); return; }
    const m = e.target.closest('[data-e]');
    if(m) openMatch(m.dataset.e);
  });

  // ── gol uyarısı: Takımlarım'daki takımlar + büyük maçlar (FB, GS, BJK, TS, A Milli) ──
  const lastSc = {};
  function goalAlerts(){
    const focus = new Set(((S() && S().focus) || []));
    for(const e of evs()){
      if(e.sport === 'basket') continue;
      const k = `${e.h.sc ?? 0}-${e.a.sc ?? 0}`, prev = lastSc[e.id];
      lastSc[e.id] = k;
      if(!prev || prev === k || !isLive(e)) continue;
      const mine = watched(e.h.id) || watched(e.a.id) || focus.has(e.h.n) || focus.has(e.a.n);
      if(!mine) continue;
      const [ph, pa] = prev.split('-').map(Number), side = (e.h.sc ?? 0) > ph ? e.h : (e.a.sc ?? 0) > pa ? e.a : null;
      if(!side) continue;                      // gol iptali (skor düştü) uyarı vermez
      toast(`⚽ GOL! ${side.n} · ${e.h.ab} ${score(e)} ${e.a.ab} ${status(e)}`, 6000);
      try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch(err){}
    }
  }
  FA.onUpdate(goalAlerts);

  function renderAll(){ header(); renderDays(); renderFilters(); renderMatches(); renderStandings(); renderNews(); renderWatch(); renderTicker(); }
  FA.onUpdate(renderAll);
  setInterval(header, 15000); header(); renderFilters();
})();
