// Futbol Vitrini — yayın katmanları (kamerayla yayın) ve dikey ekran (Shorts / TikTok / Kick mobil).
// Arka plan şeffaftır: OBS'de tarayıcı kaynağı olarak kameranın üstüne konur.
//   ?katman=hepsi   skor kutusu (sol üst) + kayan skor bandı (alt) + gol / düdük uyarıları   1920×1080
//   ?katman=skor    yalnız skor kutusu
//   ?katman=bant    yalnız kayan skor bandı
//   ?katman=gol     yalnız gol / düdük / geri sayım uyarıları
//   ?katman=dikey   tam dikey yayın ekranı 1080×1920 (şeffaf değil)
//   &mac=ID         skor kutusunda hep bu maç · &ses=0..100 ses düzeyi
(function(){
  const qs = FA.qs, MODE = qs.get('katman');
  if(!MODE || qs.get('yayin') === '1') return;
  const { esc, hm, kit, kitAb, score, status, isLive, league } = FA;
  const V = MODE === 'dikey', W = V ? 1080 : 1920, H = V ? 1920 : 1080;
  const has = (p) => MODE === 'hepsi' || MODE === p || (V && p !== 'skor');
  document.body.classList.add('katman', V ? 'k-dikey' : 'k-yatay');

  const root = document.createElement('div');
  root.id = 'kat';
  root.style.width = W + 'px'; root.style.height = H + 'px';
  root.innerHTML = V ? `
    <div class="kd-band"><div class="kd-logo"><h1>Futbol <em>Vitrini</em></h1><small id="kSub">Canlı Skor Merkezi</small><div class="kd-sig"><em>♫</em><b id="kPf"></b><span>/</span>Mr. Anduv!</div></div><div class="kd-r"><span class="kd-live" id="kLive"></span><time id="kClock">--:--</time></div></div>
    <div class="kd-feat" id="kFeat"></div>
    <div class="kd-sec"><h2 id="kListT">⚽ Canlı Skorlar</h2><div id="kList"></div></div>
    <div class="kd-news" id="kNews"></div>
    <div class="kd-foot">Skorlar gecikmeli olabilir · Haberler yayıncılarına aittir · Bahis içermez</div>` : `<div class="k-bug" id="kFeat" hidden></div>`;
  root.innerHTML += `<div class="k-wh" id="kWh" hidden></div><div class="k-goal" id="kGoal" hidden></div>
    <div class="k-tk" id="kTk" ${has('bant') ? '' : 'hidden'}><b class="k-tk-l"><i></i>CANLI SKORLAR</b><div class="k-tk-w"><div class="k-tk-t" id="kTrack"></div></div></div>`;
  document.body.appendChild(root);
  const $k = (s) => root.querySelector(s);
  function fit(){
    const k = Math.min(innerWidth / W, innerHeight / H);
    root.style.transform = `translate(${(innerWidth - W * k) / 2}px, ${(innerHeight - H * k) / 2}px) scale(${k})`;
  }
  addEventListener('resize', fit); fit();

  const S = () => FA.state.scores, evs = () => FA.events(), now = () => Date.now() / 1000;
  const DET = () => (S() && S().details) || {};
  const BIG = () => new Set((S() && S().focus) || []);
  const isBig = (e) => e.sport !== 'basket' && (BIG().has(e.h.n) || BIG().has(e.a.n));
  const isMain = (e) => !!league(e.lg).ana || isBig(e);
  const rank = (e) => (isBig(e) ? 0 : 1000) + (e.lg === 'tur.1' ? 0 : 100) + FA.weight(e);
  const cdText = (t) => { const d = Math.max(0, Math.round(t - now())), h = Math.floor(d / 3600), m = Math.floor(d % 3600 / 60), s = d % 60;
    return d >= 86400 ? `${Math.floor(d / 86400)} gün ${h % 24} sa` : `${h ? h + ':' : ''}${FA.two(m)}:${FA.two(s)}`; };
  const cd = (t) => `<span class="cd" data-t="${t}">${cdText(t)}</span>`;
  setInterval(() => root.querySelectorAll('.cd[data-t]').forEach(el => { el.textContent = cdText(Number(el.dataset.t)); }), 1000);
  const ICO = { gol:'⚽', sari:'🟨', kirmizi:'🟥', degisiklik:'🔁', duduk:'📣', korner:'🚩', sut:'🎯', ofsayt:'🏳️', kurtaris:'🧤', var:'📺', penalti:'🥅', uclu:'🏀', basket:'🏀', serbest:'🎯' };

  // ── öne çıkan maç: canlı büyük maçlar dönüşümlü (15 sn), yoksa sıradaki büyük maça geri sayım ──
  let fPtr = 0;
  function featured(){
    if(qs.get('mac')){ const e = evs().find(x => x.id === qs.get('mac')); if(e) return e; }
    const L = evs().filter(e => isLive(e) && isMain(e)).sort((a, b) => rank(a) - rank(b)).slice(0, 3);
    if(L.length) return L[fPtr % L.length];
    const t = now();
    return evs().filter(e => e.st === 'pre' && isBig(e) && e.t > t && e.t - t < 3 * 86400).sort((a, b) => a.t - b.t)[0]
      || evs().filter(e => e.st === 'post' && isBig(e) && t - e.t < 6 * 3600).sort((a, b) => b.t - a.t)[0] || null;
  }
  setInterval(() => { fPtr++; renderFeat(); }, 15000);
  function clockOf(e){ return e.st === 'pre' ? (e.t - now() < 6 * 3600 ? cd(e.t) : `${esc(FA.dayLabel(e.t))} ${hm(e.t)}`) : esc(status(e)); }
  function renderFeat(){
    const el = $k('#kFeat'); if(!el) return;
    if(!V && !has('skor')){ el.hidden = true; return; }
    const e = featured();
    if(!e){ el.hidden = true; return; }
    el.hidden = false;
    const l = league(e.lg), feed = ((DET()[e.id] || {}).feed || []).slice(-(V ? 5 : 1)).reverse();
    const lab = isLive(e) ? '<i></i>CANLI' : e.st === 'pre' ? 'BAŞLAMAYA' : 'MAÇ SONU';
    if(!V){
      el.innerHTML = `<div class="kb-top"><span class="lgb" style="--l:${l.renk}">${esc(l.kisa)}</span><span class="kb-lab ${isLive(e) ? 'on' : ''}">${lab}</span><span class="kb-clk">${clockOf(e)}</span></div>
        <div class="kb-sc">${kit(e.h)}<b>${e.st === 'pre' ? '–' : `${e.h.sc ?? 0}<em>–</em>${e.a.sc ?? 0}`}</b>${kit(e.a)}</div>
        ${feed[0] ? `<div class="kb-fd"><span>${esc(feed[0].m)}</span>${ICO[feed[0].k] || '•'} ${esc(feed[0].x)}</div>` : ''}`;
      return;
    }
    const sc = (side) => (e.g || []).filter(g => g.s === side).map(g => `${esc(g.m)} ${esc((g.p || '').split(' ').pop())}${g.pen ? ' (p)' : ''}`).join(' · ');
    el.innerHTML = `<div class="kf-lg"><span class="lgb" style="--l:${l.renk}">${esc(l.kisa)}</span>${esc(l.ad)}<span class="kb-lab ${isLive(e) ? 'on' : ''}">${lab}</span></div>
      <div class="kf-row"><div class="kf-t" style="--a:${e.h.c1};--b:${e.h.c2};--i:${FA.ink(e.h.c1)}"><span>${esc(e.h.n)}</span></div>
        <div class="kf-sc">${e.st === 'pre' ? '<b class="vs">v</b>' : `<b>${e.h.sc ?? 0}</b><b class="dash">–</b><b>${e.a.sc ?? 0}</b>`}<span class="kf-clk">${clockOf(e)}</span></div>
        <div class="kf-t" style="--a:${e.a.c1};--b:${e.a.c2};--i:${FA.ink(e.a.c1)}"><span>${esc(e.a.n)}</span></div></div>
      <div class="kf-gs"><span>${sc('h')}</span><span>${sc('a')}</span></div>
      <div class="kf-feed">${feed.length ? feed.map(f => `<div><b>${esc(f.m)}</b><i>${ICO[f.k] || '•'}</i><span>${esc(f.x)}</span></div>`).join('') : `<div class="none">${e.st === 'pre' ? `${esc(FA.dayLabel(e.t, true))} ${hm(e.t)}${e.v ? ' · ' + esc(e.v) : ''}` : 'Canlı anlatım bekleniyor…'}</div>`}</div>`;
  }

  // ── dikey: skor listesi + haber kartı ──
  let listPage = 0, newsIdx = 0;
  setInterval(() => { listPage++; renderList(); }, 10000);
  function renderList(){
    if(!V) return;
    const t = now(), fe = featured();
    let L = evs().filter(e => isLive(e) && (!fe || e.id !== fe.id)).sort((a, b) => rank(a) - rank(b));
    let title = `⚽ Canlı Skorlar · ${evs().filter(isLive).length} maç`;
    if(!L.length){ L = evs().filter(e => FA.dayKey(e.t) === FA.todayKey() && (!fe || e.id !== fe.id)).sort((a, b) => rank(a) - rank(b)); title = '📅 Bugünün maçları'; }
    if(!L.length){ L = evs().filter(e => e.st === 'pre' && e.t > t && e.t - t < 3 * 86400).sort((a, b) => rank(a) - rank(b) || a.t - b.t); title = '📅 Sıradaki maçlar'; }
    const per = 8, pages = Math.max(1, Math.ceil(L.length / per)), p = listPage % pages;
    $k('#kListT').innerHTML = `${title}${pages > 1 ? `<small>${p + 1}/${pages}</small>` : ''}`;
    $k('#kList').innerHTML = L.slice(p * per, p * per + per).map((e, i) => {
      const l = league(e.lg);
      return `<div class="kl ${isLive(e) ? 'live' : ''}" style="--i:${i}"><span class="lgb" style="--l:${l.renk}">${esc(l.kisa)}</span><em>${e.st === 'pre' && FA.dayKey(e.t) !== FA.todayKey() ? FA.DAYS[FA.ist(e.t).getDay()] + ' ' : ''}${esc(status(e))}</em><span class="h">${kit(e.h)}</span><b>${score(e)}</b><span class="a">${kit(e.a)}</span></div>`;
    }).join('') || '<div class="kl none">Maç bulunamadı</div>';
  }
  // Mr. Anduv! imzası: platformlar sırayla (?platform=twitch,kick,youtube,instagram,x,tiktok,spotify,ytmuzik,applemuzik,amazonmuzik)
  const PF_ALL = { twitch:['Twitch', '#9146ff', '#fff'], kick:['Kick', '#53fc18', '#0b1e16'], youtube:['YouTube', '#ff0000', '#fff'], ytmuzik:['YouTube Music', '#ff0033', '#fff'], spotify:['Spotify', '#1db954', '#0b1e16'],
                   instagram:['Instagram', '#e1306c', '#fff'], x:['X (Twitter)', '#000000', '#fff'], twitter:['X (Twitter)', '#000000', '#fff'],
                   tiktok:['TikTok', '#000000', '#fff'], applemuzik:['Apple Music', '#fa243c', '#fff'], amazonmuzik:['Amazon Music', '#25d1da', '#0b1e16'] };
  const PF = (qs.get('platform') || 'twitch,kick,youtube,instagram,x,tiktok,spotify,ytmuzik,applemuzik,amazonmuzik').split(',').map(k => PF_ALL[k.trim().toLowerCase()]).filter(Boolean);
  let pfIdx = 0;
  function nextPf(){ const el = $k('#kPf'); if(!el || !PF.length) return; const [a, b, c] = PF[pfIdx++ % PF.length];
    el.textContent = a; el.style.background = b; el.style.color = c; el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip'); }
  nextPf();
  setInterval(() => { newsIdx++; renderNews(); nextPf(); }, 12000);
  function renderNews(){
    if(!V) return;
    const items = ((FA.state.news && FA.state.news.items) || []).filter(i => i.kind !== 'Köşe Yazısı').slice(0, 30);
    if(!items.length){ $k('#kNews').innerHTML = ''; return; }
    const it = items[newsIdx % items.length];
    $k('#kNews').innerHTML = `<div class="kn"><div class="kn-h"><span>📰 Gelen Kutusu</span><small>${newsIdx % items.length + 1}/${items.length}</small></div>
      <div class="kn-k">${esc(it.kind)} · ${esc(it.source)} · ${FA.ago(it.time)}</div><h3>${esc(it.title)}</h3>${it.summary ? `<p>${esc(it.summary.slice(0, 180))}${it.summary.length > 180 ? '…' : ''}</p>` : ''}</div>`;
  }
  function renderHead(){
    if(!V) return;
    const n = FA.ist(), L = evs().filter(isLive).length;
    $k('#kClock').textContent = `${FA.two(n.getHours())}:${FA.two(n.getMinutes())}`;
    $k('#kSub').textContent = `Canlı Skor Merkezi · ${n.getDate()} ${FA.MONTHS_LONG[n.getMonth()]} ${FA.DAYS_LONG[n.getDay()]}`;
    $k('#kLive').innerHTML = FA.state.scoresError ? '⚠ BAĞLANTI' : L ? `<i></i>${L} CANLI` : 'CANLI SKOR';
  }
  setInterval(renderHead, 10000);

  // ── kayan bant ──
  let tkKey = '';
  function renderTicker(){
    if(!has('bant')) return;
    const t = now();
    let w = evs().filter(e => isLive(e) || (e.t > t - 6 * 3600 && e.t < t + 12 * 3600));
    if(w.length < 6) w = evs().filter(e => e.t > t - 2 * 86400 && e.t < t + 3 * 86400);
    w.sort((a, b) => (isLive(b) - isLive(a)) || league(a.lg).sira - league(b.lg).sira || a.t - b.t);
    const key = w.map(e => e.id + score(e) + status(e)).join();
    if(key === tkKey) return; tkKey = key;
    const html = w.map(e => `<span class="${isLive(e) ? 'live' : ''}"><i class="lgb" style="--l:${league(e.lg).renk}">${esc(league(e.lg).kisa)}</i><em>${esc(status(e))}</em><b>${esc(e.h.n)}</b><u>${score(e)}</u><b>${esc(e.a.n)}</b></span>`).join('') || '<span>Yakın saatlerde maç yok</span>';
    const tr = $k('#kTrack'); tr.innerHTML = html + html;
    requestAnimationFrame(function hz(){ if(!tr.scrollWidth) return setTimeout(hz, 500); tr.style.setProperty('--D', Math.max(40, tr.scrollWidth / 2 / 80) + 's'); });   // gizliyken ölçülen 0 uzunluk bandı hızlandırmasın
  }

  // ── gol + düdük uyarıları ──
  const prev = {}, q = [];
  let busy = false, primed = false;
  function detect(){
    if(!has('gol')) return;
    for(const e of evs()){
      if(e.sport === 'basket') continue;
      const sc = `${e.h.sc ?? 0}-${e.a.sc ?? 0}`, st = e.st === 'in' && e.lbl === 'İY' ? 'iy' : e.st, p = prev[e.id];
      prev[e.id] = { sc, st };
      if(!primed || !p || now() - e.t > 4 * 3600) continue;
      if(p.sc !== sc && e.st !== 'pre'){
        const [ph, pa] = p.sc.split('-').map(Number), side = (e.h.sc ?? 0) > ph ? 'h' : (e.a.sc ?? 0) > pa ? 'a' : null;
        if(side && (isMain(e) || MODE === 'gol' || V)) q.push({ type:'gol', e, side, g:[...(e.g || [])].reverse().find(x => x.s === side) });
      }
      if(p.st !== st && (isBig(e) || e.lg === 'tur.1')){
        const ev = p.st === 'pre' && st === 'in' ? [1, '📣 BAŞLAMA DÜDÜĞÜ'] : st === 'iy' ? [2, '⏸ DEVRE ARASI'] : p.st === 'iy' && st === 'in' ? [1, '▶ İKİNCİ YARI'] : st === 'post' ? [3, '🏁 MAÇ SONU'] : null;
        if(ev) q.push({ type:'duduk', e, n:ev[0], t:ev[1] });
      }
    }
    primed = true;
    if(!busy) pop();
  }
  function pop(){
    const it = q.shift();
    $k('#kGoal').hidden = $k('#kWh').hidden = true;
    if(!it){ busy = false; return; }
    busy = true;
    const l = league(it.e.lg);
    if(it.type === 'gol'){
      const t = it.e[it.side], el = $k('#kGoal');
      el.innerHTML = `<div class="kg" style="--a:${t.c1};--b:${t.c2};--i:${FA.ink(t.c1)}"><div class="kg-w">GOOOL!</div><div class="kg-b"><span class="lgb" style="--l:${l.renk}">${esc(l.kisa)}</span>${kit(it.e.h)}<b>${score(it.e)}</b>${kit(it.e.a)}<em>${esc(status(it.e))}</em></div><div class="kg-p">⚽ ${esc(t.n)}${it.g && it.g.p ? ' · ' + esc(it.g.p) : ''}</div></div>`;
      el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
      try { FA_SES.gol(isMain(it.e)); } catch(err){}
      setTimeout(pop, 7000);
    } else {
      const el = $k('#kWh');
      el.innerHTML = `<div class="kw n${it.n}"><b>${it.t}</b><span class="lgb" style="--l:${l.renk}">${esc(l.kisa)}</span>${kitAb(it.e.h)}<em>${it.e.st === 'pre' ? 'v' : score(it.e)}</em>${kitAb(it.e.a)}</div>`;
      el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
      try { FA_SES.duduk(it.n); } catch(err){}
      setTimeout(pop, 6000);
    }
  }
  addEventListener('keydown', (k) => {   // deneme: g = gol, d = düdük
    const e = evs().find(isLive) || evs()[0]; if(!e) return;
    if(k.key === 'g') q.push({ type:'gol', e, side:'h' });
    if(k.key === 'd') q.push({ type:'duduk', e, n:1, t:'📣 BAŞLAMA DÜDÜĞÜ' });
    if(!busy) pop();
  });

  // 6 saatte bir sakin anda tazelen (OBS bellek)
  const BOOT = Date.now();
  setInterval(() => { if(Date.now() - BOOT > 6 * 3600e3 && !busy && !evs().some(e => isLive(e) && isMain(e))) location.reload(); }, 60000);

  FA.onUpdate(() => { renderHead(); renderFeat(); renderList(); renderTicker(); detect(); if(V && !$k('#kNews').innerHTML) renderNews(); });
})();
