// Futbol Vitrini — "Menajer modu" yayın görünümü (FM2010).
// Futbol haberleri, demeçler ve köşe yazıları menajerlik oyununun gelen kutusuna düşen mesajlar gibi akar;
// her mesajın yanında ilgili takımın "kulüp kartı", altta Türkiye ve dünyadan canlı skorlar kayar,
// gol olunca ekranda GOL alarmı çıkar, her 4 mesajda bir ara ekran gelir:
// Canlı Skor Merkezi · Süper Lig Puan Durumu · Fikstür · Avrupa'nın zirvesi · Gol Krallığı · Dört Büyükler · Avrupa'da Türkler · A Milli · Abone ol.
// ?yayin=1 · ?yayin=1&sayfa=12 (saniye) · ?yayin=1&sahne=canli|puan|fikstur|avrupa|gol|derbi|kupa|milli|abone
(function(){
  const qs = FA.qs;
  if(qs.get('yayin') !== '1') return;
  document.body.classList.add('yayin');
  // ?kanal=1 → Maç Kanalı: haber yok; Kaptan Mecit motoruyla gerçek veriden canlı / özet canlandırma + fikstür, puan, krallık ara ekranları
  const KANAL = qs.get('kanal') === '1';
  // Her ekran en az 5 sn kalır (okunabilsin diye); varsayılan: mesaj 12 sn, ara ekran 18 sn, maç ekranı 14 sn.
  const SECS = Math.min(60, Math.max(5, Number(qs.get('sayfa')) || 12));
  const IX_SECS = Math.max(8, Math.round(SECS * 1.5));
  const { esc, hm, kit, kitAb, form, score, status, isLive, lgBadge, league } = FA;

  const BALL = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="40" fill="#fffdf6" stroke="#0b1e22" stroke-width="4"/><path d="M50 30l12 9-4.5 14h-15L38 39z" fill="#0b1e22"/><path d="M14 44l10-4 6 10-6 10-8-2M86 44l-10-4-6 10 6 10 8-2M36 86l2-10 12-2 12 2 2 10" fill="#0b1e22" opacity=".9"/><circle cx="41" cy="58" r="5" fill="#fff" stroke="#0b1e22" stroke-width="2"/><circle cx="59" cy="58" r="5" fill="#fff" stroke="#0b1e22" stroke-width="2"/><circle cx="42" cy="59" r="2.5" fill="#0b1e22"/><circle cx="60" cy="59" r="2.5" fill="#0b1e22"/><path d="M42 70q8 6 16 0" fill="none" stroke="#0b1e22" stroke-width="3" stroke-linecap="round"/><path d="M70 22l14-8 3 5-13 8z" fill="#ffd23f" stroke="#0b1e22" stroke-width="2.5" stroke-linejoin="round"/><circle cx="88" cy="14" r="5" fill="#ffd23f" stroke="#0b1e22" stroke-width="2.5"/></svg>`;
  const KIND = { 'Basketbol':['#f26522','🏀'], 'Voleybol':['#2b6cb0','🏐'], 'Maç Haberi':['#1d8a4a','⚽'], 'Transfer':['#7a4fd1','🔁'], 'Demeç':['#3d6fd8','🎙️'], 'Köşe Yazısı':['#a2672b','✍️'], 'Resmî Açıklama':['#a92a2a','🏛️'], 'Futbol Haberi':['#36505a','📰'] };
  const kindColor = (k) => (KIND[k] || ['#555'])[0];

  // ───────────── iskelet ─────────────
  const root = document.createElement('div');
  root.id = 'mgr';
  root.innerHTML = `
    <div class="m-cal" id="mCal"></div>
    <div class="m-nav">
      <span class="m-btn m-back">◀ Geri</span><span class="m-btn m-dim">İleri ▶</span>
      <span class="m-btn m-ico">🏠</span><span class="m-btn">Süper Lig ▾</span><span class="m-btn">1. Lig ▾</span><span class="m-btn">Avrupa ▾</span><span class="m-btn">Dünya ▾</span><span class="m-btn">Milli Takım ▾</span><span class="m-btn m-ico">?</span>
      <span class="m-search">🔍 <i id="mSearch"></i></span>
      <span class="m-btn m-fa">FA ▾</span>
    </div>
    <div class="m-continue" id="mContinue"><b>➜</b><span>Devam</span><i id="mContFill"></i></div>
    <div class="m-band">
      <div class="m-crest">${BALL}</div>
      <div class="m-title"><h1>Futbol <em>Vitrini</em></h1><span id="mSub">Canlı Skor Merkezi</span></div>
      <div class="m-demo" id="mDemo" hidden>DEMO VERİ · GERÇEK DEĞİL</div>
      <div class="m-right">
        <span class="m-music" aria-hidden="true"><em class="mb-note">♫</em><i></i><i></i><i></i><i></i><i></i><span class="m-sig"><b class="m-pf" id="mPf"></b><span class="m-sl">/</span>Mr. Anduv!</span></span>
        <span class="m-live"><i></i>CANLI</span>
        <time id="mClock">--:--</time>
      </div>
      <div class="m-tabs" id="mTabs"><span data-t="genel">🏠 Genel Bakış</span><span data-t="mesaj" class="on">📰 Haberler</span><span data-t="canli">⚽ Canlı Skor</span><span data-t="fikstur">📅 Fikstür</span><span data-t="puan">🏆 Puan Durumu</span><span data-t="taraftar">📣 Taraftar</span></div>
    </div>
    <div class="m-sub" id="mSubTabs"><span data-k="">Gelen Kutusu</span><span data-k="Maç Haberi">⚽ Maç</span><span data-k="Transfer">🔁 Transfer</span><span data-k="Demeç">🎙️ Demeç</span><span data-k="Köşe Yazısı">✍️ Köşe Yazısı</span><span data-k="Resmî Açıklama">🏛️ Resmî</span><span data-k="Futbol Haberi">📰 Haber</span><span data-k="Basketbol">🏀 Basketbol</span><span data-k="Voleybol">🏐 Sultanlar</span><span class="m-note" id="mNote"></span></div>
    <div class="m-main" id="mMain">
      <div class="m-inbox-head"><h2 id="mInboxTitle">Gelen Kutusu</h2><span class="m-livecount" id="mLiveCount"></span><span class="m-btn">Filtre ▾</span></div>
      <div class="m-table">
        <div class="m-th"><span></span><span>Başlık</span><span>Tür</span><span>Kaynak</span><span>Tarih</span></div>
        <div class="m-rows" id="mRows"></div>
      </div>
      <div class="m-msg" id="mMsg"></div>
      <div class="m-ix" id="mIx" hidden></div>
    </div>
    <div class="m-goal" id="mGoal" hidden></div>
    <div class="m-wh" id="mWh" hidden></div>
    <div class="m-down" id="mDown" hidden></div>
    <div class="m-ticker"><div class="m-tk-label"><i></i>CANLI SKORLAR</div><div class="m-tk-win"><div class="m-tk-track" id="mTrack"></div></div><div class="m-tk-count" id="mCount"></div></div>`;
  document.body.appendChild(root);
  const $m = (s) => root.querySelector(s);
  if(KANAL){
    root.classList.add('kanal');
    $m('#mTabs').innerHTML = '<span data-t="genel">🏠 Genel Bakış</span><span data-t="canli" class="on">⚽ Maç Kanalı</span><span data-t="fikstur">📅 Fikstür</span><span data-t="puan">🏆 Puan Durumu</span><span data-t="krallik">👑 Gol Krallığı</span>';
    $m('#mSubTabs').innerHTML = '<span class="k-lbl">🎮 Maç Kanalı</span><span class="k-chips" id="kChips"></span><span class="m-note" id="mNote"></span>';
    const w = document.createElement('div'); w.id = 'kmW'; w.className = 'km-w'; w.hidden = true;
    w.innerHTML = '<iframe id="kmF" scrolling="no" allow="autoplay"></iframe><div class="km-cam" id="kmCam">📷</div><div class="km-badge">Canlı veriden canlandırma · gerçek maç görüntüsü değildir</div><div class="km-mod" id="kmMod"></div>';
    root.appendChild(w);
  }

  function fit(){
    const k = Math.min(innerWidth / 1920, innerHeight / 1080);
    root.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px, ${(innerHeight - 1080 * k) / 2}px) scale(${k})`;
  }
  addEventListener('resize', fit); fit();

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

  // ───────────── veri yardımcıları ─────────────
  const SC = () => FA.state.scores;
  const evs = () => FA.events();
  const now = () => Date.now() / 1000;
  const live = () => evs().filter(isLive);
  const todays = () => evs().filter(e => FA.dayKey(e.t) === FA.todayKey());
  const byImportance = (a, b) => (isLive(b) - isLive(a)) || (FA.weight(a) - FA.weight(b)) || (a.t - b.t);

  // Mesaj sırası: haber · yorum/demeç · transfer/resmî havuzları dönüşümlü; her havuz kendi içinde en yeni üstte.
  let list = [], idx = 0, step = 0, seen = new Set(), lastIds = '';
  function rebuild(){
    const items = (FA.state.news && FA.state.news.items) || [];
    const ids = items.map(i => i.id).join();
    if(ids === lastIds) return;
    lastIds = ids;
    const pools = [
      items.filter(i => i.kind === 'Maç Haberi' || i.kind === 'Futbol Haberi'),
      items.filter(i => i.kind === 'Köşe Yazısı' || i.kind === 'Demeç'),
      items.filter(i => i.kind === 'Transfer' || i.kind === 'Resmî Açıklama'),
      items.filter(i => i.kind === 'Basketbol' || i.kind === 'Voleybol'),
    ];
    const out = [], n = Math.max(0, ...pools.map(p => p.length));
    for(let i = 0; i < n; i++) pools.forEach(p => { if(p[i]) out.push(p[i]); });
    const prev = list[idx] && list[idx].id;
    list = out;
    const at = prev ? list.findIndex(d => d.id === prev) : -1;
    idx = at >= 0 ? at : 0;
  }

  // ───────────── takvim şeridi (FM takvimi: günler ve maç sayıları · Süper Lig zirvesi) ─────────────
  let calPage = 0;
  setInterval(() => { calPage++; renderCal(); }, 10000);
  function renderCal(){
    const n = FA.ist(), L = live().length, T = todays();
    const clock = `${FA.two(n.getHours())}:${FA.two(n.getMinutes())}`;
    const pill = L ? `<span class="m-sess"><i></i>${L} MAÇ CANLI</span>` : T.length ? `<span class="m-sess calm">${T.length} MAÇ BUGÜN</span>` : `<span class="m-sess off">BUGÜN MAÇ YOK</span>`;
    const cells = [`<div class="m-day today ${L ? '' : 'closed'}"><span>📅</span><b>${n.getDate()} ${FA.MONTHS[n.getMonth()]} ${FA.DAYS[n.getDay()]}</b>${pill}<time>${clock}</time></div>`];
    const top = FA.table('tur.1');
    if(calPage % 2 === 1 && top.length){
      top.slice(0, 4).forEach(r => cells.push(`<div class="m-day m-mk"><small>${r.r}. sıra · ${r.o} maç</small><span>${kit(r.t)}<b>${r.p}</b><em>P</em></span></div>`));
    } else {
      const nb = nextBig(3 * 86400);
      for(let d = 1; d <= (nb ? 3 : 4); d++){
        const t = now() + d * 86400, k = FA.dayKey(t), dd = FA.ist(t);
        const day = evs().filter(e => FA.dayKey(e.t) === k), tr = day.filter(e => e.h.tr || e.a.tr).length;
        cells.push(`<div class="m-day m-mk ${day.length ? '' : 'off'}"><small>${d === 1 ? 'Yarın' : FA.DAYS_LONG[dd.getDay()]} · ${dd.getDate()} ${FA.MONTHS[dd.getMonth()]}</small><span><b>${day.length ? `⚽ ${day.length} maç` : 'Maç yok'}</b>${tr ? `<em class="trm">🇹🇷 ${tr}</em>` : ''}</span></div>`);
      }
    }
    if(calPage % 2 === 0){ const nb = nextBig(3 * 86400); if(nb) cells.push(`<div class="m-day m-mk m-cdc"><small>⏳ ${esc(FA.dayLabel(nb.t))} ${hm(nb.t)} · ${esc(league(nb.lg).kisa)}</small><span>${kitAb(nb.h)}${kitAb(nb.a)}${cdSpan(nb.t)}</span></div>`); }
    $m('#mCal').innerHTML = cells.join('') + `<div class="m-day m-arrows">${[0, 1].map(i => i === calPage % 2 ? '●' : '○').join(' ')}</div>`;
    $m('#mClock').textContent = clock;
    $m('#mSub').textContent = `Canlı Skor Merkezi · ${n.getDate()} ${FA.MONTHS_LONG[n.getMonth()]} ${FA.DAYS_LONG[n.getDay()]}`;
  }

  function renderNote(){
    const s = SC(), el = $m('#mNote');
    $m('#mDemo').hidden = !(s && s.demo);
    if(!s){ el.className = 'm-note stale'; el.innerHTML = FA.state.scoresError ? 'Sunucuya ulaşılamıyor…' : 'Skorlar bekleniyor…'; return; }
    if(FA.state.scoresError){ el.className = 'm-note stale'; el.innerHTML = `⚠ Sunucu bağlantısı koptu · son veri ${s.updated ? hm(s.updated) : '—'} · yeniden deneniyor`; return; }
    if(s.stale && s.updated){ el.className = 'm-note stale'; el.innerHTML = `⚠ Skorlar son kontrolde · ${hm(s.updated)}`; return; }
    el.className = 'm-note';
    el.innerHTML = s.demo ? 'DEMO verisi · gerçek değil' : `Skorlar: ${esc(s.source)} · ${s.updated ? hm(s.updated) : '—'} · Haberler kaynaklarına aittir`;
    const L = live().length;
    $m('#mLiveCount').innerHTML = L ? `<i></i>${L} maç canlı` : todays().length ? `⚽ Bugün ${todays().length} maç` : '';
  }

  // ───────────── gelen kutusu ─────────────
  const dateOf = (t) => FA.dayKey(t) === FA.todayKey() ? `Bugün ${hm(t)}` : FA.dayLabel(t);
  function renderInbox(){
    const unread = list.filter(d => !seen.has(d.id)).length;
    const nY = list.filter(d => d.kind === 'Köşe Yazısı').length, nT = list.filter(d => d.kind === 'Transfer').length;
    $m('#mInboxTitle').innerHTML = list.length ? `Gelen Kutusu: <b>${list.length - nY - nT}</b> haber, <b>${nT}</b> transfer, <b>${nY}</b> köşe yazısı · <b class="m-unread">${unread}</b> okunmamış` : 'Gelen Kutusu';
    if(!list.length){ $m('#mRows').innerHTML = ''; return; }
    const start = Math.max(0, Math.min(idx - 1, list.length - 6));
    $m('#mRows').innerHTML = list.slice(start, start + 6).map((d, i) => {
      const cur = start + i === idx, unr = !seen.has(d.id) && !cur, fresh = now() - d.time < 2 * 3600;
      const head = d.author && d.kind === 'Köşe Yazısı' ? `${d.author}: ${d.title}` : d.title;
      return `<div class="m-row ${cur ? 'cur' : ''} ${unr ? 'unread' : ''}"><span class="m-env">${unr ? '✉️' : '📨'}${fresh ? '<i class="m-dot"></i>' : ''}</span><span class="m-h">${esc(head)}</span><span><i class="m-kind" style="--k:${kindColor(d.kind)}">${esc(d.kind)}</i></span><span>${esc(d.source)}</span><span>${esc(dateOf(d.time))}</span></div>`;
    }).join('');
    root.querySelectorAll('#mSubTabs [data-k]').forEach(el => el.classList.toggle('on', el.dataset.k === (list[idx] ? list[idx].kind : '')));
  }

  // ───────────── mesaj paneli + kulüp kartı ─────────────
  const vs = (e, id) => e.h.id === id ? e.a : e.h;
  const ha = (e, id) => e.h.id === id ? 'İç saha' : 'Deplasman';
  function gameLine(e){ return `${kitAb(e.h)} <b class="sc">${score(e)}</b> ${kitAb(e.a)}`; }
  function coachLine(t){
    if(!t){
      const L = live(), T = todays();
      if(L.length){ const e = [...L].sort(byImportance)[0]; return `<b class="live">CANLI</b> ${status(e)} · ${esc(e.h.n)} <b>${score(e)}</b> ${esc(e.a.n)} · toplam <b>${L.length}</b> maç sürüyor`; }
      if(T.length) return `Bugün <b>${T.length}</b> maç var · ilk düdük <b>${hm(Math.min(...T.filter(e => e.st === 'pre').map(e => e.t).concat([T[0].t])))}</b>`;
      const nx = evs().filter(e => e.st === 'pre' && e.t > now()).sort((a, b) => FA.weight(a) - FA.weight(b) || a.t - b.t)[0];
      return nx ? `Sıradaki maç: <b>${esc(FA.dayLabel(nx.t))} ${hm(nx.t)}</b> · ${esc(nx.h.n)} – ${esc(nx.a.n)} (${esc(league(nx.lg).ad)})` : 'Skorlar kaynaktan bekleniyor…';
    }
    const r = FA.teamRow(t.id), g = FA.teamGames(t.id), parts = [`<b>${esc(t.n)}</b>`];
    if(g.live) return `<b class="live">CANLI</b> ${status(g.live)} · ${esc(g.live.h.n)} <b>${score(g.live)}</b> ${esc(g.live.a.n)}`;
    if(r) parts.push(`${esc(league(r.lg).ad)}'de <b>${r.r}.</b> sırada · <b>${r.p}</b> puan`);
    if(g.next) parts.push(`sıradaki maç <b>${esc(FA.dayLabel(g.next.t))} ${hm(g.next.t)}</b> ${esc(vs(g.next, t.id).n)}`);
    else if(g.last) parts.push(`son maç ${esc(g.last.h.n)} <b>${score(g.last)}</b> ${esc(g.last.a.n)}`);
    return parts.join(' · ');
  }
  function clubCard(t){
    if(!t) return todayCard();
    const r = FA.teamRow(t.id), g = FA.teamGames(t.id);
    const f = form(g.form) || '—';
    const rows = [
      ['O · G · B · M', r ? `${r.o} · ${r.g} · ${r.b} · ${r.m}` : '—'],
      ['Gol (A:Y)', r ? `${r.a}:${r.y} <small>(${r.av > 0 ? '+' : ''}${r.av})</small>` : '—'],
      ['Son maç', g.last ? `${esc(g.last.h.ab)} ${score(g.last)} ${esc(g.last.a.ab)}` : '—'],
      ['Sıradaki', g.next ? `${esc(FA.dayLabel(g.next.t))} ${hm(g.next.t)} · ${esc(vs(g.next, t.id).ab)} <small>(${ha(g.next, t.id) === 'İç saha' ? 'İ' : 'D'})</small>` : '—'],
      ['Form', `<span class="m-form">${f}</span>`],
    ];
    const big = g.live ? `<span class="m-chip live">● ${esc(status(g.live))}</span><strong>${score(g.live)}</strong>` : r ? `<strong>${r.r}.</strong><span class="m-chip">${r.p} puan</span>` : '';
    return `<aside class="m-card">
      <div class="m-card-name">${esc(t.n)} <small>${r && r.nt ? esc(r.nt) : esc(t.ab)}</small></div>
      <div class="m-card-art" style="--a:${t.c1};--b:${t.c2};--i:${FA.ink(t.c1)}"><span class="m-tick">${esc(t.ab)}</span><span class="m-shirt"><svg viewBox="0 0 100 90"><path d="M30 4l-26 14 10 22 12-6v52h48V34l12 6 10-22L70 4c-4 8-12 12-20 12S34 12 30 4z" fill="var(--a)" stroke="var(--b)" stroke-width="5" stroke-linejoin="round"/></svg></span><span class="m-secb">${r ? esc(league(r.lg).kisa) : ''}</span></div>
      <div class="m-card-price">${big}</div>
      <dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
    </aside>`;
  }
  function todayCard(){
    let pick = live().sort(byImportance), head = '⚽ Şu an sahada';
    if(!pick.length){ pick = todays().sort(byImportance); head = '📅 Bugünün maçları'; }
    if(!pick.length){ pick = evs().filter(e => e.st === 'pre' && e.t > now()).sort((a, b) => a.t - b.t || FA.weight(a) - FA.weight(b)); head = '📅 Sıradaki maçlar'; }
    pick = pick.slice(0, 7);
    return `<aside class="m-card"><div class="m-card-name">${head}</div><div class="m-mini">${pick.map(e => `<div class="mm">${lgBadge(e.lg)}<span class="st ${isLive(e) ? 'live' : ''}">${esc(e.st === 'pre' && FA.dayKey(e.t) !== FA.todayKey() ? FA.DAYS[FA.ist(e.t).getDay()] + ' ' + hm(e.t) : status(e))}</span>${kitAb(e.h)}<b>${score(e)}</b>${kitAb(e.a)}</div>`).join('') || '<p class="mm-empty">Maç bilgisi bekleniyor…</p>'}</div></aside>`;
  }
  function renderMsg(){
    const d = list[idx];
    if(!d){
      $m('#mMsg').innerHTML = `<div class="m-empty">Futbol haberleri ve köşe yazıları kaynaklardan toplanıyor…<div class="m-coach"><div class="m-coach-face">${BALL}</div><div class="m-bubble">${coachLine(null)}</div></div></div>${todayCard()}`;
      return;
    }
    seen.add(d.id);
    const t = (d.teams || []).map(FA.teamByName).find(Boolean) || null;
    typeSearch(t ? t.n : (d.teams && d.teams[0]) || 'Süper Lig');
    $m('#mMsg').innerHTML = `<article class="m-article">
        <div class="m-kick"><i class="m-kind" style="--k:${kindColor(d.kind)}">${(KIND[d.kind] || ['', ''])[1]} ${esc(d.kind)}</i>${d.author ? `<span class="m-author">${esc(d.author)}</span>` : ''}<span>· ${esc(d.source)}</span><span>· ${esc(FA.ago(d.time))}</span></div>
        <h2>${esc(d.title)}</h2>
        ${d.summary ? `<p>${esc(d.summary)}</p>` : ''}
        <div class="m-coach"><div class="m-coach-face">${BALL}</div><div class="m-bubble">${coachLine(t)}</div></div>
        <div class="m-src">Kaynak: <b>${esc(d.feed)}</b>${d.link ? ' · Haberin tamamı kaynağın sitesinde' : ''}</div>
      </article>${clubCard(t)}`;
  }
  let typeT = null;
  function typeSearch(txt){
    clearInterval(typeT); const el = $m('#mSearch'); let i = 0; el.textContent = '';
    typeT = setInterval(() => { el.textContent = txt.slice(0, ++i); if(i >= txt.length) clearInterval(typeT); }, 80);
  }

  // ───────────── canlı skor bandı (alt yazı) ─────────────
  // Lig lig: canlı maçlar dakikasıyla, biten maçlar MS, sıradakiler saatiyle. Son 30 saat + önümüzdeki 30 saat.
  let trackKey = '';
  function tkStatus(e){
    if(isLive(e)) return `<em class="live"><i></i>${esc(status(e))}</em>`;
    if(e.st === 'post') return `<em class="ms">${esc(status(e))}</em>`;
    return `<em class="pre">${FA.dayKey(e.t) === FA.todayKey() ? '' : esc(FA.DAYS[FA.ist(e.t).getDay()]) + ' '}${esc(status(e))}</em>`;
  }
  const tkItem = (e) => `<span class="m-tk-item ${isLive(e) ? 'is-live' : ''}" data-e="${e.id}">${tkStatus(e)}<b>${esc(e.h.n)}</b><span class="v">${score(e)}</span><b>${esc(e.a.n)}</b></span>`;
  function tickerEvents(){
    const t = now();
    let w = evs().filter(e => e.t > t - 30 * 3600 && e.t < t + 30 * 3600 && e.lbl !== 'İPT');
    if(w.length < 6) w = evs().filter(e => e.t > t - 4 * 86400 && e.t < t + 5 * 86400);
    // dünya liglerinin hepsi gelince bant çok uzar: kalabalıkta canlılar + son 6 saatin sonuçları + önümüzdeki 12 saat
    if(w.length > 120) w = w.filter(e => isLive(e) || (e.t > t - 6 * 3600 && e.t < t + 12 * 3600));
    const groups = {};
    w.forEach(e => (groups[e.lg] = groups[e.lg] || []).push(e));
    return Object.keys(groups).sort((a, b) => league(a).sira - league(b).sira).map(lid => [lid, groups[lid].sort((a, b) => (isLive(b) - isLive(a)) || a.t - b.t)]);
  }
  function renderTicker(){
    const groups = tickerEvents(), L = live();
    const nx = evs().filter(e => e.st === 'pre' && e.t > now()).sort((a, b) => a.t - b.t || FA.weight(a) - FA.weight(b))[0];
    $m('#mCount').innerHTML = L.length ? `<i class="dot"></i>${L.length} CANLI` : nx ? `Sıradaki <span>${esc(FA.dayLabel(nx.t) === 'Bugün' ? '' : FA.DAYS[FA.ist(nx.t).getDay()])} ${hm(nx.t)}</span>` : '⚽';
    if(!groups.length){ $m('#mTrack').innerHTML = `<span class="m-tk-item">${SC() ? 'Önümüzdeki günlerde maç bulunamadı · haberler akmaya devam ediyor' : 'Skorlar kaynaktan bekleniyor…'}</span>`; trackKey = ''; return; }
    const key = groups.map(([l, g]) => l + ':' + g.map(e => e.id).join()).join('|');
    if(key !== trackKey){
      trackKey = key;
      const html = groups.map(([lid, g]) => { const l = league(lid); return `<span class="m-tk-lg" style="--l:${l.renk}">${esc(l.ulke)} ${esc(l.ad)}</span>` + g.map(tkItem).join(''); }).join('');
      const tr = $m('#mTrack');
      tr.innerHTML = html + html;
      requestAnimationFrame(function hz(){ if(!tr.scrollWidth) return setTimeout(hz, 500); tr.style.setProperty('--D', Math.max(50, tr.scrollWidth / 2 / 80) + 's'); });   // gizliyken ölçülen 0 uzunluk bandı hızlandırmasın
    } else {
      const by = Object.fromEntries(evs().map(e => [e.id, e]));
      root.querySelectorAll('#mTrack [data-e]').forEach(el => {
        const e = by[el.dataset.e]; if(!e) return;
        el.querySelector('.v').textContent = score(e);
        el.querySelector('em').outerHTML = tkStatus(e);
        el.classList.toggle('is-live', isLive(e));
      });
    }
  }

  // ───────────── GOL alarmı ─────────────
  const prevScore = {};
  const goalQ = [];
  let goalOn = false;
  function detectGoals(){
    const first = !Object.keys(prevScore).length;
    for(const e of evs()){
      if(e.sport === 'basket') continue;   // basketbolda her sayıda GOL alarmı olmaz
      const k = `${e.h.sc ?? 0}-${e.a.sc ?? 0}`;
      const was = prevScore[e.id];
      prevScore[e.id] = k;
      if(first || was == null || e.st === 'pre' || was === k) continue;
      const [ph, pa] = was.split('-').map(Number);
      const side = (e.h.sc ?? 0) > ph ? 'h' : (e.a.sc ?? 0) > pa ? 'a' : null;
      if(!side || now() - e.t > 4 * 3600) continue;
      goalQ.push({ e, side, g: [...(e.g || [])].reverse().find(x => x.s === side) });
    }
    if(!goalOn) nextGoal();
  }
  function nextGoal(){
    const it = goalQ.shift(), el = $m('#mGoal');
    if(!it){ goalOn = false; el.hidden = true; return; }
    goalOn = true;
    const t = it.e[it.side], l = league(it.e.lg);
    el.innerHTML = `<div class="gl" style="--a:${t.c1};--b:${t.c2};--i:${FA.ink(t.c1)}"><div class="gl-word">GOOOL!</div>
      <div class="gl-body"><span class="lgb" style="--l:${l.renk}">${esc(l.kisa)}</span>${kit(it.e.h)}<b class="gl-sc">${score(it.e)}</b>${kit(it.e.a)}<span class="gl-min">${esc(status(it.e))}</span></div>
      <div class="gl-who">⚽ ${esc(t.n)}${it.g && it.g.p ? ` · ${esc(it.g.p)}${it.g.pen ? ' (pen.)' : ''}${it.g.og ? ' (k.k.)' : ''}` : ''}</div></div>`;
    el.hidden = false;
    el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
    try { FA_SES.gol(isMain(it.e)); } catch(err){}
    setTimeout(nextGoal, 8000);
  }

  // ───────────── hakem düdüğü: büyük maçlar + Süper Lig (başlama, devre arası, ikinci yarı, maç sonu) ─────────────
  const prevSt = {}, whQ = [];
  let whOn = false;
  const whWorthy = (e) => e.sport !== 'basket' && (isBigM(e) || e.lg === 'tur.1');
  function detectWhistles(){
    const first = !Object.keys(prevSt).length;
    for(const e of evs()){
      if(!whWorthy(e)) continue;
      const k = e.st === 'in' && e.lbl === 'İY' ? 'iy' : e.st, was = prevSt[e.id];
      prevSt[e.id] = k;
      if(first || !was || was === k || now() - e.t > 4 * 3600) continue;
      const ev = was === 'pre' && k === 'in' ? [1, '📣 BAŞLAMA DÜDÜĞÜ', 'Maç başladı']
        : k === 'iy' ? [2, '⏸ DEVRE ARASI', 'İlk yarı sona erdi']
        : was === 'iy' && k === 'in' ? [1, '▶ İKİNCİ YARI', 'İkinci yarı başladı']
        : k === 'post' && (was === 'in' || was === 'iy') ? [3, '🏁 MAÇ SONU', 'Son düdük çaldı'] : null;
      if(ev) whQ.push({ e, n:ev[0], t:ev[1], x:ev[2] });
    }
    if(!whOn) nextWhistle();
  }
  function nextWhistle(){
    const it = whQ.shift(), el = $m('#mWh');
    if(!it){ whOn = false; el.hidden = true; return; }
    whOn = true;
    const l = league(it.e.lg);
    el.innerHTML = `<div class="wh n${it.n}"><b>${it.t}</b><span class="lgb" style="--l:${l.renk}">${esc(l.kisa)}</span>${kit(it.e.h)}<em>${it.e.st === 'pre' ? 'v' : score(it.e)}</em>${kit(it.e.a)}<small>${esc(it.x)}</small></div>`;
    el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
    try { FA_SES.duduk(it.n); } catch(err){}
    setTimeout(nextWhistle, 7000);
  }

  // ───────────── geri sayım: sıradaki büyük maç (FB, GS, BJK, TS, A Milli) ─────────────
  function nextBig(within){
    const t = now();
    return evs().filter(e => e.st === 'pre' && e.sport !== 'basket' && isBigM(e) && e.t > t && e.t - t < within && !['ERT', 'İPT'].includes(e.lbl)).sort((a, b) => a.t - b.t || bigRank(a) - bigRank(b))[0];
  }
  const cdText = (t) => {
    const d = Math.max(0, Math.round(t - now())), h = Math.floor(d / 3600), m = Math.floor(d % 3600 / 60), sec = d % 60;
    return d >= 86400 ? `${Math.floor(d / 86400)} gün ${h % 24} sa` : `${h ? h + ':' : ''}${FA.two(m)}:${FA.two(sec)}`;
  };
  const cdSpan = (t) => `<span class="cd" data-t="${t}">${cdText(t)}</span>`;
  let downShown = null;
  setInterval(() => {
    root.querySelectorAll('.cd[data-t]').forEach(el => { el.textContent = cdText(Number(el.dataset.t)); });
    // son 10 dakika: ekranın köşesinde büyük geri sayım rozeti; son dakikada zil
    const e = nextBig(600), el = $m('#mDown');
    if(e){
      if(downShown !== e.id){ downShown = e.id; el.innerHTML = `<small>BAŞLAMAYA</small>${cdSpan(e.t)}<div>${kitAb(e.h)} ${kitAb(e.a)}</div>`; el.hidden = false; }
      if(Math.round(e.t - now()) === 60) try { FA_SES.zil(); } catch(err){}
    } else if(downShown){ downShown = null; el.hidden = true; }
  }, 1000);

  // ───────────── 7/24 bekçisi ─────────────
  // · Sunucuya 2 dk ulaşılamazsa bantta uyarı (renderNote) · 6 saatte bir sakin anda sayfa tazelenir (OBS'de bellek şişmesin)
  // · Üst üste hata olursa sayfa kendini yeniler
  const BOOT = Date.now();
  let errs = 0;
  addEventListener('error', () => { if(++errs > 25) location.reload(); });
  setInterval(() => { errs = Math.max(0, errs - 5); }, 120000);
  setInterval(() => {
    const quiet = !goalOn && !whOn && !curMatch && !downShown && !live().some(isMain);
    if(Date.now() - BOOT > 6 * 3600 * 1000 && quiet && !FA.state.scoresError) location.reload();
  }, 60000);

  // ───────────── ara ekranlar ─────────────
  const SCENES = ['canli', 'puan', 'krallik', 'teknik', 'fikstur', 'kupa', 'kadro', 'avrupa', 'kulupfikstur', 'derbi', 'gol', 'milli', 'abone'];
  const FALLBACK = { krallik:'gol', kadro:'derbi', kupa:'avrupa', kulupfikstur:'fikstur', teknik:'canli' };
  let sceneIdx = 0, ixTimer = null;
  function proc(title, sub, body, tab){
    setTab(tab);
    const s = SC();
    return `<div class="m-proc" style="--T:${IX_SECS}s"><div class="m-proc-bar">İşleniyor… <i><b></b></i><span>${esc(sub)}</span></div>
      <div class="m-proc-box"><h3>${title}<small>${s && s.updated ? (s.demo ? 'DEMO · gerçek değil' : 'Son güncelleme ' + hm(s.updated)) : ''}</small></h3><div class="m-proc-body">${body}</div></div></div>`;
  }
  function matchRow(e, i, opts = {}){
    const goals = (opts.goals === 'live' && !isLive(e)) ? '' : (e.g || []).slice(0, 6).map(g => `${esc(g.m)} ${esc((g.p || '').split(' ').pop())}`).join(' · ');
    const when = e.st === 'pre' && (opts.day || FA.dayKey(e.t) !== FA.todayKey()) ? `${FA.DAYS[FA.ist(e.t).getDay()]} ${hm(e.t)}` : status(e);
    return `<div class="mr ${isLive(e) ? 'live' : ''}" style="--i:${i}">${lgBadge(e.lg)}<span class="st">${isLive(e) ? '<i></i>' : ''}${esc(when)}</span><span class="tm h">${kit(e.h)}</span><b class="sc">${score(e)}</b><span class="tm a">${kit(e.a)}</span>${opts.goals !== false ? `<span class="gs">${goals}</span>` : ''}</div>`;
  }
  function col(head, color, rows){ return `<div class="lg"><div class="lg-h" style="--hc:${color}">${head}</div><div class="mrs">${rows || '<div class="mr-empty">Kayıt yok</div>'}</div></div>`; }
  function tableHTML(rows, from, color, head){
    return `<div class="lg"><div class="lg-h" style="--hc:${color}">${head}</div>
      <div class="pt-th"><span>#</span><span>Takım</span><span>O</span><span>G</span><span>B</span><span>M</span><span>A:Y</span><span>Av</span><span>P</span><span>Form</span></div>
      ${rows.map((r, i) => `<div class="pt-tr" style="--i:${i};--z:${r.nc || 'transparent'}"><span class="r">${r.r}</span><span class="n">${kit(r.t)}</span><span>${r.o}</span><span>${r.g}</span><span>${r.b}</span><span>${r.m}</span><span>${r.a}:${r.y}</span><span>${r.av > 0 ? '+' : ''}${r.av}</span><span class="p">${r.p}</span><span class="m-form">${form(FA.teamGames(r.t.id).form)}</span></div>`).join('')}</div>`;
  }
  function scene(name){
    const E = evs();
    const NEW = { krallik, kadro:rosterScene, kupa:kupaScene, kulupfikstur:clubFixtures, teknik:teknikScene };
    if(NEW[name]){ const h = NEW[name](); if(h) return h; return scene(FALLBACK[name] || 'abone'); }
    if(name === 'puan' && FA.table('tur.1').length){ const tb = SC().tables['tur.1']; return proc(`🏆 Süper Lig · Puan Durumu${tb.season ? ` <span class="sq-sub">${esc(tb.season.replace(/Turkish Super Lig/i, '').trim())}</span>` : ''}`, 'Puan durumu hesaplanıyor', fullTable('tur.1'), 'puan'); }
    if(name === 'canli'){
      let pick = E.filter(e => isLive(e) || (FA.dayKey(e.t) === FA.todayKey())).sort(byImportance);
      let title = `⚽ Canlı Skor Merkezi · Bugünün maçları`;
      if(!pick.length){ pick = E.filter(e => e.st === 'pre' && e.t > now()).sort((a, b) => a.t - b.t || FA.weight(a) - FA.weight(b)); title = '📅 Sıradaki maçlar · Türkiye ve dünya'; }
      if(!pick.length) return scene('puan');
      pick = pick.slice(0, 16);
      const half = Math.ceil(pick.length / 2);
      return proc(title, 'Skorlar güncelleniyor', col(`${live().length ? `🔴 ${live().length} maç canlı` : 'Maç programı'}`, '#1d8a4a', pick.slice(0, half).map((e, i) => matchRow(e, i, { day:true, goals:'live' })).join('')) + (pick.length > half ? col('&nbsp;', '#1d8a4a', pick.slice(half).map((e, i) => matchRow(e, i + half, { day:true, goals:'live' })).join('')) : ''), 'canli');
    }
    if(name === 'puan'){
      const t = FA.table('tur.1');
      if(!t.length) return scene('fikstur');
      const half = Math.ceil(t.length / 2);
      const tb = SC().tables['tur.1'];
      return proc(`🏆 Süper Lig Puan Durumu${tb.season ? ` · ${esc(tb.season.replace(/Turkish Super Lig/i, '').trim())}` : ''}`, 'Puan durumu hesaplanıyor', tableHTML(t.slice(0, half), 0, '#1d8a4a', '⬆ Zirve yarışı') + tableHTML(t.slice(half), half, '#a92a2a', '⬇ Alt sıralar'), 'puan');
    }
    if(name === 'fikstur'){
      const sl = E.filter(e => e.lg === 'tur.1');
      const past = sl.filter(e => e.st === 'post').sort((a, b) => b.t - a.t).slice(0, 10);
      const next = sl.filter(e => e.st !== 'post').sort((a, b) => a.t - b.t).slice(0, 10);
      if(!past.length && !next.length) return scene('avrupa');
      return proc('📅 Süper Lig Fikstürü · Sonuçlar ve sıradaki maçlar', 'Fikstür hazırlanıyor', col('✅ Son sonuçlar', '#36505a', past.map((e, i) => matchRow(e, i, { goals:false, day:true })).join('')) + col(next.some(isLive) ? '⏭ Canlı ve sıradaki maçlar' : '⏭ Sıradaki maçlar', '#1d8a4a', next.map((e, i) => matchRow(e, i, { goals:false, day:true })).join('')), 'fikstur');
    }
    if(name === 'kupa'){
      const k = E.filter(e => e.lg.startsWith('uefa.') && !league(e.lg).milli && (e.h.tr || e.a.tr)).sort((a, b) => Math.abs(a.t - now()) - Math.abs(b.t - now())).slice(0, 10).sort((a, b) => a.t - b.t);
      if(!k.length) return scene('avrupa');
      return proc('🇹🇷 Avrupa\'da Türk takımları · ŞL · AL · KL', 'Avrupa kupaları', col('Türk takımlarının Avrupa maçları', '#0b2a6b', k.map((e, i) => matchRow(e, i, { day:true })).join('')), 'fikstur');
    }
    if(name === 'avrupa'){
      const ids = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'tur.2'].filter(id => FA.table(id).length);
      if(!ids.length) return scene('derbi');
      return proc('🌍 Avrupa\'nın zirvesi · Liglerde ilk 5', 'Ligler taranıyor', `<div class="eu">${ids.map((id, k) => { const l = league(id); return `<div class="eu-t" style="--i:${k};--l:${l.renk}"><h4>${esc(l.ulke)} ${esc(l.ad)}</h4>${FA.table(id).slice(0, 5).map(r => `<div class="eu-r"><span class="r">${r.r}</span>${kit(r.t)}<span class="o">${r.o}</span><b>${r.p}</b></div>`).join('')}</div>`; }).join('')}</div>`, 'puan');
    }
    if(name === 'derbi'){
      const big = ['Fenerbahçe', 'Galatasaray', 'Beşiktaş', 'Trabzonspor'].map(FA.teamByName).filter(Boolean);
      if(!big.length) return scene('gol');
      big.sort((a, b) => ((FA.teamRow(a.id) || {}).r || 99) - ((FA.teamRow(b.id) || {}).r || 99));
      return proc('📣 Taraftar Köşesi · Dört büyükler', 'Derbi tablosu', `<div class="tf">${big.map((t, i) => { const r = FA.teamRow(t.id), g = FA.teamGames(t.id); return `<div class="tf-c" style="--i:${i};--a:${t.c1};--b:${t.c2};--ink:${FA.ink(t.c1)}"><span class="rank">${r ? r.r + '.' : ''}</span><h4>${esc(t.n)}</h4><h5>${r ? `${esc(league(r.lg).ad)} · ${r.o} maç` : ''}</h5><strong>${r ? r.p : '—'}<small> puan</small></strong>
        ${g.live ? `<div class="tf-x live">● CANLI ${esc(status(g.live))} · ${esc(g.live.h.ab)} ${score(g.live)} ${esc(g.live.a.ab)}</div>` : ''}
        <div class="tf-x">Son: ${g.last ? `${esc(g.last.h.ab)} <b>${score(g.last)}</b> ${esc(g.last.a.ab)}` : '—'}</div>
        <div class="tf-x">Sıradaki: ${g.next ? `${esc(FA.dayLabel(g.next.t))} ${hm(g.next.t)} · ${esc(vs(g.next, t.id).n)}` : '—'}</div>
        <div class="tf-f">Form <span class="m-form">${form(g.form) || '—'}</span>${r ? ` · Av ${r.av > 0 ? '+' : ''}${r.av}` : ''}</div></div>`; }).join('')}</div>`, 'taraftar');
    }
    if(name === 'gol'){
      const t = FA.table('tur.1');
      if(!t.length) return scene('abone');
      const att = [...t].sort((a, b) => b.a - a.a || b.p - a.p).slice(0, 8), def = [...t].sort((a, b) => a.y - b.y || b.p - a.p).slice(0, 8);
      const mx = Math.max(1, ...att.map(r => r.a));
      const bars = (rows, key, color, unit) => rows.map((r, i) => `<div class="gb" style="--i:${i}"><span class="r">${i + 1}</span><span class="n">${kit(r.t)}</span><span class="tr"><i style="width:${Math.max(4, (key === 'a' ? r.a / mx : 1 - r.y / Math.max(1, ...t.map(x => x.y)) * .9) * 100)}%;background:${color}"></i></span><b>${r[key]}</b><small>${unit}</small></div>`).join('');
      return proc('⚽ Gol Krallığı · Süper Lig\'in hücum ve savunma liderleri', 'Gol istatistikleri', col('🔥 En çok gol atanlar', '#e8601c', bars(att, 'a', '#e8601c', 'gol')) + col('🧱 En az gol yiyenler', '#2b6cb0', bars(def, 'y', '#2b6cb0', 'yenen')), 'puan');
    }
    if(name === 'milli'){
      const m = E.filter(e => league(e.lg).milli && (e.h.tr || e.a.tr)).sort((a, b) => a.t - b.t);
      if(!m.length) return scene('abone');
      return proc('🇹🇷 A Milli Takım · Uluslar Ligi', 'Milli maçlar', col('Ay-yıldızlıların maçları', '#e30a17', m.slice(-8).map((e, i) => matchRow(e, i, { day:true })).join('')), 'fikstur');
    }
    // abone
    return proc('👍 Beğen · Abone ol · Yorum yaz', 'Yayın sürüyor', `<div class="ab"><div><h4>Futbol Vitrini'ne abone ol!</h4>
      <div class="ab-row"><span style="--c:#e3262c;--i:0">👍 Beğen</span><span style="--c:#1d8a4a;--i:1">🔔 Abone ol</span><span style="--c:#3d6fd8;--i:2">💬 Bu haftanın maç tahminin ne?</span></div>
      <p>Süper Lig, Avrupa kupaları ve dünya liglerinden canlı skorlar, fikstür, puan durumu ve futbol gündemi her gün canlı.</p>
      <div class="ab-mr"><b>Mr. Anduv!</b> her yerde <b class="ab-h">@mranduv</b> · yayınlar, sosyal medya ve resmî parçalar:</div>
      <div class="ab-pf">${PF.map(([ad, bg, fg], i) => `<span style="--pc:${bg};--pt:${fg};--i:${i}">${ad}</span>`).join('')}</div>
      <p class="ab-legal">Skorlar ve haberler üçüncü taraf kaynaklardan gelir, gecikmeli olabilir. Haberlerin tamamı yayıncılarının sitesindedir.</p></div></div>`, 'genel');
  }
  function setTab(t){ root.querySelectorAll('#mTabs span').forEach(el => el.classList.toggle('on', el.dataset.t === t)); }
  function showScene(name){
    const ix = $m('#mIx');
    curMatch = null; ix.classList.remove('still');
    ix.innerHTML = scene(name);
    ix.hidden = false; root.classList.add('ix-on');
    return IX_SECS;
  }
  function hideScene(){ curMatch = null; $m('#mIx').hidden = true; $m('#mIx').classList.remove('still'); root.classList.remove('ix-on'); setTab('mesaj'); }

  // ───────────── FM2010 maç ekranı: büyük maçlarda canlı anlatım ─────────────
  // data/takimlar.json → "anlatim" takımları (FB, GS, BJK, TS, Türkiye) sahadayken akış maç ekranına döner:
  // skor bandı (takım renkleri) · golcüler · Türkçe canlı anlatım · kadrolar sahada · istatistik · canlı puan durumu · kırmızı anlatım çubuğu.
  const MATCH_SECS = Math.max(SECS, 14);
  const DET = () => (SC() && SC().details) || {};
  // Yayın seçimi: önce dört büyükler (FB, GS, BJK, TS) ve A Milli; onlar sahada değilse Süper Lig'in "günün maçı".
  // Kademe: canlı büyük maç (6) > canlı Süper Lig maçı (5) > büyük maçın maç önü (4) > büyük maçın maç sonu (3) > diğer maç önü (2) > diğer maç sonu (1)
  const BIGSET = () => new Set((SC() && SC().focus) || []);
  const isBigM = (e) => { if(e.sport === 'basket') return false; const B = BIGSET(); return B.has(e.h.n) || B.has(e.a.n); };
  const whyById = {};
  let featured = null;
  const isMain = (e) => !!league(e.lg).ana || isBigM(e);
  const bigRank = (e) => { const L = (SC() && SC().focus) || []; return Math.min(...['h', 'a'].map(k => { const i = L.indexOf(e[k].n); return i < 0 ? 99 : i; })); };
  function tierOf(e, t){
    if(['ERT', 'İPT'].includes(e.lbl) || !isMain(e)) return 0;
    const big = isBigM(e);
    if(isLive(e)) return big ? 6 : 5;
    if(!big && e.lg !== 'tur.1') return 0;    // maç önü / sonu yalnız büyük maçlar ve Süper Lig
    if(e.st === 'pre' && e.t - t < 75 * 60 && e.t - t > -1800) return big ? 4 : 2;
    if(e.st === 'post' && t - e.t > 0 && t - e.t < (big ? 3 : 2.25) * 3600) return big ? 3 : 1;
    return 0;
  }
  function interest(e){
    const rh = FA.teamRow(e.h.id), ra = FA.teamRow(e.a.id), why = [];
    let s = 0;
    if(rh && ra){
      const n = Math.max(rh.n || 18, ra.n || 18);
      s += (2 * n - rh.r - ra.r) * 2;
      if(rh.r <= 6 && ra.r <= 6){ s += 20; why.push(`Zirve maçı (${rh.r}. – ${ra.r}.)`); }
      else if(rh.r > n - 4 && ra.r > n - 4){ s += 12; why.push(`Düşme hattı maçı (${rh.r}. – ${ra.r}.)`); }
      else if(Math.abs(rh.r - ra.r) <= 2){ s += 6; why.push(`Puan tablosunda komşular (${rh.r}. – ${ra.r}.)`); }
    }
    if(e.sport === 'basket'){ if(e.h.tr || e.a.tr){ s += 60; why.unshift('Türk takımı sahada'); } return { s, why: why[0] || 'EuroLeague · günün maçı' }; }
    if(isLive(e)){
      const g = (e.h.sc || 0) + (e.a.sc || 0);
      s += g * 4 + (Math.abs((e.h.sc || 0) - (e.a.sc || 0)) <= 1 ? 8 : 0);
      if(g >= 3) why.unshift(`${g} gollü maç`);
    }
    return { s, why: why[0] || 'Günün maçı' };
  }
  // Yayın kuyruğu: canlı maç varsa hepsi sırayla — önce dört büyükler (FB, BJK, GS, TS; her biri bütün sekmeleriyle),
  // sonra Süper Lig ve Avrupa'nın büyük liglerindeki diğer canlı maçlar (büyük maç sürerken her turda 2'si, yoksa 4'ü).
  // Canlı maç yoksa: büyük maçların maç önü / maç sonu, yoksa Süper Lig'in maç önü / sonu (tek maç seçilir).
  let otherPtr = 0;
  function buildQueue(){
    const t = now(), c = evs().map(e => [e, tierOf(e, t)]).filter(x => x[1] > 0);
    if(!c.length){ featured = null; return []; }
    const q = [], live = c.filter(x => isLive(x[0])).map(x => x[0]);
    if(live.length){
      const bigs = live.filter(isBigM).sort((a, b) => bigRank(a) - bigRank(b) || a.t - b.t);
      const others = live.filter(e => !isBigM(e)).sort((a, b) => (league(a.lg).sira - league(b.lg).sira) || (interest(b).s - interest(a).s));
      bigs.forEach(e => { whyById[e.id] = 'Dört büyükler önceliği'; viewsFor(e).forEach(v => q.push([e.id, v])); });
      const n = Math.min(others.length, bigs.length ? 2 : 4);
      for(let i = 0; i < n; i++){
        const e = others[otherPtr++ % others.length];
        whyById[e.id] = `${league(e.lg).ad} · ${interest(e).why}`;
        (bigs.length ? ['anlatim'] : ['anlatim', 'istatistik']).forEach(v => q.push([e.id, v]));
      }
      return q;
    }
    const top = Math.max(...c.map(x => x[1]));
    let pool = c.filter(x => x[1] === top).map(x => x[0]);
    if(top === 4 || top === 3){ pool.sort((a, b) => bigRank(a) - bigRank(b)); pool.forEach(e => { whyById[e.id] = 'Dört büyükler önceliği'; }); }
    else {
      let pick = featured && pool.find(e => e.id === featured);
      if(!pick){ pick = pool.map(e => [e, interest(e).s]).sort((a, b) => b[1] - a[1])[0][0]; featured = pick.id; }
      whyById[pick.id] = `${league(pick.lg).ad} · ${interest(pick).why}`;
      pool = [pick];
    }
    pool.forEach(e => viewsFor(e).forEach(v => q.push([e.id, v])));
    return q;
  }
  function focusMatches(){ const seen = new Set(); return buildQueue().map(([id]) => id).filter(id => !seen.has(id) && seen.add(id)).map(id => evs().find(e => e.id === id)).filter(Boolean); }
  let mq = [];
  window.FA_YAYIN = { kuyruk: () => buildQueue().map(([id, v]) => { const e = evs().find(x => x.id === id); return `${e.h.n} - ${e.a.n} [${league(e.lg).kisa}] ${v} · ${whyById[id] || ''}`; }) };  // tanılama: konsolda FA_YAYIN.kuyruk()
  function periodsPanel(e){
    const d = DET()[e.id] || {}, ps = (d.periods && d.periods.length) ? d.periods : (e.h.q || []).map((x, i) => [x, (e.a.q || [])[i] ?? 0]);
    const n = Math.max(4, ps.length), cols = Array.from({ length:n }, (_, i) => i < 4 ? `Ç${i + 1}` : 'UZ');
    const row = (s, k) => `<div class="pq-r"><span class="n">${kit(e[s])}</span>${cols.map((_, i) => `<span>${ps[i] ? ps[i][k] : '–'}</span>`).join('')}<b>${e[s].sc ?? '–'}</b></div>`;
    return `<div class="mx-panel pq"><h4>🏀 Çeyrek skorları</h4><div class="pq-r th"><span class="n">Takım</span>${cols.map(c => `<span>${c}</span>`).join('')}<b>T</b></div>${row('h', 0)}${row('a', 1)}
      <dl class="pq-i"><dt>Lig</dt><dd>${esc(league(e.lg).ad)}${e.note ? ' · ' + esc(e.note) : ''}</dd><dt>Başlama</dt><dd>${esc(FA.dayLabel(e.t))} ${hm(e.t)}</dd>${e.v ? `<dt>Salon</dt><dd>${esc(e.v)}</dd>` : ''}${d.ref ? `<dt>Hakemler</dt><dd>${esc(d.ref)}</dd>` : ''}${d.fouls && d.fouls[0] != null ? `<dt>Faul</dt><dd>${esc(d.fouls[0])} – ${esc(d.fouls[1])}</dd>` : ''}</dl></div>`;
  }
  function otherScores(e){
    const os = evs().filter(x => x.id !== e.id && isMain(x) && (isLive(x) || (FA.dayKey(x.t) === FA.todayKey() && x.st !== 'post')))
      .sort((a, b) => (isLive(b) - isLive(a)) || (isBigM(b) - isBigM(a)) || (league(a.lg).sira - league(b.lg).sira) || a.t - b.t).slice(0, 8);
    return `<div class="mx-panel"><h4>📡 Diğer maçlar <small>${evs().filter(x => x.id !== e.id && isMain(x) && isLive(x)).length} canlı</small></h4>${os.map(x => `<div class="mt-o lg ${isLive(x) ? 'is-live' : ''}">${lgBadge(x.lg)}${kitAb(x.h)}<b>${score(x)}</b>${kitAb(x.a)}<span class="${isLive(x) ? 'live' : ''}">${esc(status(x))}</span></div>`).join('') || '<div class="mx-empty">Şu an başka maç yok.</div>'}</div>`;
  }

  const VIEWS = { in:['anlatim', 'kadro', 'istatistik'], pre:['maconu', 'bilgi', 'kadro'], post:['macsonu', 'istatistik'] };
  // canlıyken aynı anda başka Süper Lig maçı da oynanıyorsa FM'deki 'Latest Scores' sekmesi eklenir
  const viewsFor = (e) => e.sport === 'basket' ? (isLive(e) && evs().some(x => x.id !== e.id && isMain(x) && isLive(x)) ? ['anlatim', 'ceyrek', 'skorlar'] : isLive(e) ? ['anlatim', 'ceyrek'] : ['ceyrek']) : isLive(e) && evs().some(x => x.id !== e.id && isMain(x) && isLive(x)) ? [...VIEWS.in, 'skorlar'] : VIEWS[e.st];
  const ICO = { uclu:'🏀', basket:'🏀', serbest:'🎯', blok:'✋', calma:'🫳', gol:'⚽', sari:'🟨', kirmizi:'🟥', degisiklik:'🔁', duduk:'📣', korner:'🚩', sut:'🎯', ofsayt:'🏳️', kurtaris:'🧤', var:'📺', penalti:'🥅' };
  let mIdx = 0, mViewIdx = 0, curMatch = null;
  function bigClock(e){
    if(e.st === 'pre') return e.t - now() < 6 * 3600 && e.t > now() ? `<span class="mx-cd">${cdSpan(e.t)}</span>` : hm(e.t);
    if(e.st === 'post') return e.lbl || 'MS';
    const m = /^(\d+)'(?:\+(\d+)')?$/.exec(e.lbl || '');
    return m ? `${m[1]}:00${m[2] ? `<sup>+${m[2]}</sup>` : ''}` : esc(e.lbl || 'CANLI');
  }
  function scorers(e, side){
    const by = {};
    (e.g || []).filter(g => g.s === side).forEach(g => { const k = g.p || '—'; (by[k] = by[k] || []).push(g.m + (g.pen ? ' pen' : '') + (g.og ? ' k.k.' : '')); });
    return Object.entries(by).map(([p, ms]) => `<span>⚽ ${esc(p)} <small>(${esc(ms.join(', '))})</small></span>`).join('');
  }
  function feedOf(e){ const d = DET()[e.id]; return d && d.feed ? [...d.feed].reverse() : []; }
  function feedHTML(e, n){
    const f = feedOf(e).slice(0, n);
    if(!f.length) return `<div class="mx-empty">${e.st === 'pre' ? 'Maç başlayınca canlı anlatım burada akacak.' : 'Anlatım verisi bekleniyor… Skor ve goller canlı güncelleniyor.'}</div>`;
    return f.map((l, i) => `<div class="fl k-${l.k} ${i === 0 ? 'new' : ''}" style="--i:${i}"><span class="m">${esc(l.m)}</span><i>${ICO[l.k] || '•'}</i><span class="x">${esc(l.x)}</span>${l.s ? kitAb(e[l.s]) : ''}</div>`).join('');
  }
  function miniTable(e){
    const rows = FA.table(e.lg);
    if(!rows.length){
      const others = evs().filter(x => x.id !== e.id && x.lg === e.lg && (isLive(x) || FA.dayKey(x.t) === FA.todayKey())).slice(0, 8);
      return `<div class="mx-panel"><h4>⚽ ${esc(league(e.lg).ad)} · diğer maçlar</h4>${others.map(x => `<div class="mt-o">${kitAb(x.h)}<b>${score(x)}</b>${kitAb(x.a)}<span class="${isLive(x) ? 'live' : ''}">${esc(status(x))}</span></div>`).join('') || '<div class="mx-empty">Aynı anda başka maç yok.</div>'}</div>`;
    }
    const ids = new Set([e.h.id, e.a.id]);
    let pick = rows.slice(0, 8);
    const out = rows.filter(r => ids.has(r.t.id) && !pick.includes(r));
    if(out.length) pick = rows.slice(0, 8 - out.length).concat(out);
    return `<div class="mx-panel"><h4>🏆 Puan Durumu <small>${isLive(e) ? 'maç öncesi' : ''}</small></h4><div class="mt-th"><span>#</span><span>Takım</span><span>O</span><span>A:Y</span><span>P</span></div>
      ${pick.map(r => `<div class="mt-tr ${ids.has(r.t.id) ? 'me' : ''}" style="--z:${r.nc || 'transparent'}"><span class="r">${r.r}</span><span class="n">${kit(r.t)}</span><span>${r.o}</span><span>${r.a}:${r.y}</span><b>${r.p}</b></div>`).join('')}</div>`;
  }
  const STATS = [['Topla oynama', 'possessionPct', '%'], ['Şut', 'totalShots'], ['İsabetli şut', 'shotsOnTarget'], ['Korner', 'wonCorners'], ['Faul', 'foulsCommitted'],
                 ['Ofsayt', 'offsides'], ['Sarı kart', 'yellowCards'], ['Kırmızı kart', 'redCards'], ['Kurtarış', 'saves'], ['Pas isabeti', 'passPct', 'pp']];
  function statsPanel(e, wide){
    const st = (DET()[e.id] || {}).stats || {}, h = st.h || {}, a = st.a || {};
    const rows = STATS.filter(([, k]) => (h[k] != null || a[k] != null) && (k === 'possessionPct' || (h[k] || 0) + (a[k] || 0) > 0)).slice(0, 7);
    if(!rows.length) return `<div class="mx-panel"><h4>📊 İstatistik</h4><div class="mx-empty">İstatistik verisi bekleniyor…</div></div>`;
    const fmt = (v, u) => v == null ? '—' : u === 'pp' ? `%${Math.round(v * (v <= 1 ? 100 : 1))}` : u === '%' ? `%${Math.round(v)}` : Math.round(v);
    return `<div class="mx-panel ${wide ? 'wide' : ''}"><h4>📊 Maç istatistikleri</h4>${rows.map(([lb, k, u], i) => {
      const x = h[k] || 0, y = a[k] || 0, tot = x + y || 1;
      return `<div class="sr" style="--i:${i}"><b>${fmt(h[k], u)}</b><span class="bar"><i style="width:${x / tot * 100}%;background:${e.h.c1};box-shadow:inset 0 -3px 0 ${e.h.c2}"></i><i style="width:${y / tot * 100}%;background:${e.a.c1};box-shadow:inset 0 -3px 0 ${e.a.c2}"></i></span><b>${fmt(a[k], u)}</b><em>${lb}</em></div>`;
    }).join('')}</div>`;
  }
  // kadro: ESPN mevki kodundan (G, RB, CD-L, DM, AM, LW, F…) sahadaki yer
  function rowOf(p){ p = (p || '').toUpperCase(); if(p === 'G' || p === 'GK') return 0; if(/^(CD|CB|SW|D$|LB|RB|LWB|RWB|WB)/.test(p)) return 1; if(/^DM/.test(p)) return 2;
    if(/^(CM|M$|LM|RM|M-)/.test(p)) return 3; if(/^(AM|LW|RW|W$|SS)/.test(p)) return 4; if(/^(F|CF|ST|S$)/.test(p)) return 5; return 3; }
  function xOf(p){ p = (p || '').toUpperCase(); if(/^L/.test(p)) return -2; if(/-L$/.test(p)) return -1; if(/^R/.test(p)) return 2; if(/-R$/.test(p)) return 1; return 0; }
  const SHIRT = `<svg viewBox="0 0 100 90"><path d="M30 4l-26 14 10 22 12-6v52h48V34l12 6 10-22L70 4c-4 8-12 12-20 12S34 12 30 4z" fill="var(--a)" stroke="var(--b)" stroke-width="6" stroke-linejoin="round"/></svg>`;
  function pins(e, side){
    const lu = ((DET()[e.id] || {}).lineups || {})[side], t = e[side];
    if(!lu) return '';
    const xi = lu.p.filter(p => p.st).slice(0, 11), rows = {};
    xi.forEach(p => (rows[rowOf(p.pos)] = rows[rowOf(p.pos)] || []).push(p));
    const levels = Object.keys(rows).map(Number).sort((a, b) => a - b);
    const home = side === 'h';
    return levels.flatMap((lv, li) => {
      // ev sahibi soldan sağa hücum eder (kale solda), deplasman sağdan sola
      const depth = levels.length === 1 ? 20 : 5 + li * (40 / (levels.length - 1));
      const x = home ? depth : 100 - depth;
      const r = rows[lv].sort((a, b) => xOf(a.pos) - xOf(b.pos) || a.fp - b.fp);
      return r.map((p, k) => {
        const f = r.length === 1 ? 50 : 12 + k * (76 / (r.length - 1));
        const y = home ? f : 100 - f;   // takımın solu: ev sahibinde üstte, deplasmanda altta
        return `<div class="pl" style="left:${x}%;top:${y}%;--a:${lv === 0 ? '#1b1b1b' : t.c1};--b:${lv === 0 ? '#666' : t.c2};--i:${lv === 0 ? '#fff' : FA.ink(t.c1)}"><span class="sh">${SHIRT}<b>${esc(p.no)}</b></span><em>${esc(p.n)}${p.g ? ' ⚽'.repeat(Math.min(3, p.g)) : ''}${p.r ? ' 🟥' : p.y ? ' 🟨' : ''}${p.out ? ' 🔽' : ''}</em></div>`;
      });
    }).join('');
  }
  function lineups(e){
    const L = (DET()[e.id] || {}).lineups || {};
    const subs = (s) => { const lu = L[s]; return lu ? lu.p.filter(p => !p.st).map(p => `<span class="${p.in ? 'in' : ''}">${p.in ? '🔼 ' : ''}${esc(p.no)} ${esc(p.n)}</span>`).join(' · ') : ''; };
    const none = !L.h && !L.a;
    return `<div class="lu"><div class="lu-head"><span>${kit(e.h)}<small>${esc((L.h || {}).f || '')}</small></span><span><small>${esc((L.a || {}).f || '')}</small>${kit(e.a)}</span></div>
      <div class="pitch wide"><i class="ln"></i><i class="pc"></i><i class="pbl"></i><i class="pbr"></i><i class="pgl"></i><i class="pgr"></i>${none ? `<div class="pt-wait">İlk 11'ler henüz açıklanmadı · genelde maçtan ~1 saat önce gelir</div>` : pins(e, 'h') + pins(e, 'a')}</div>
      <div class="lu-subs"><div>${L.h ? 'Yedekler: ' + (subs('h') || '—') : ''}</div><div>${L.a ? 'Yedekler: ' + (subs('a') || '—') : ''}</div></div></div>`;
  }
  function compare(e){
    const side = (s) => { const t = e[s], r = FA.teamRow(t.id), g = FA.teamGames(t.id); return { r, g, t }; };
    const H = side('h'), A = side('a');
    let ci = 0; const row = (lb, f) => `<div class="cr" style="--i:${ci++}"><span class="h">${f(H)}</span><em>${lb}</em><span class="a">${f(A)}</span></div>`;
    const last = (X) => X.g.last && X.g.last.id !== e.id ? `${esc(X.g.last.h.ab)} ${score(X.g.last)} ${esc(X.g.last.a.ab)}` : '—';
    return `<div class="mx-panel wide cmp"><h4>⚔️ Maç önü karşılaştırma</h4>
      ${row('Lig sırası', X => X.r ? `<b>${X.r.r}.</b>` : '—')}${row('Puan', X => X.r ? `<b>${X.r.p}</b>` : '—')}${row('O · G · B · M', X => X.r ? `${X.r.o} · ${X.r.g} · ${X.r.b} · ${X.r.m}` : '—')}
      ${row('Atılan : Yenilen', X => X.r ? `${X.r.a} : ${X.r.y}` : '—')}${row('Form', X => `<span class="m-form">${form(X.g.form) || '—'}</span>`)}${row('Son maç', last)}</div>`;
  }
  function matchInfo(e){
    const d = DET()[e.id] || {}, mins = Math.round((e.t - now()) / 60);
    return `<div class="mx-panel info"><h4>ℹ️ Maç bilgisi</h4><dl>
      <dt>Lig</dt><dd>${esc(league(e.lg).ad)}</dd><dt>Başlama</dt><dd>${esc(FA.dayLabel(e.t))} ${hm(e.t)}${e.st === 'pre' && mins > 0 ? ` <small>(${mins} dk sonra)</small>` : ''}</dd>
      ${e.v ? `<dt>Stat</dt><dd>${esc(e.v)}</dd>` : ''}${d.ref ? `<dt>Hakem</dt><dd>${esc(d.ref)}</dd>` : ''}${d.att ? `<dt>Seyirci</dt><dd>${Number(d.att).toLocaleString('tr-TR')}</dd>` : ''}</dl></div>`;
  }
  function overview(e){
    return `<div class="ov">${['h', 'a'].map(s => `<div class="ov-t" style="--a:${e[s].c1};--b:${e[s].c2}"><span class="ov-sh">${SHIRT}</span><h5>${esc(e[s].n)}</h5><strong>${e[s].sc ?? 0}</strong><div class="ov-g">${scorers(e, s) || '<span class="no">Gol yok</span>'}</div></div>`).join('')}</div>`;
  }
  function matchScreen(e, view){
    const tabs = [['maconu', '🧑‍💼 Maç Önü'], ['bilgi', 'ℹ️ Maç Bilgisi'], ['anlatim', '🎙️ Canlı Anlatım'], ['kadro', '👕 Kadrolar'], ['istatistik', '📊 İstatistik'], ['ceyrek', '🏀 Çeyrekler'], ['skorlar', '📡 Diğer Skorlar'], ['macsonu', '🏁 Maç Sonu']]
      .filter(([k]) => viewsFor(e).includes(k) || (k === 'anlatim' && e.st !== 'pre'));
    let body;
    if(view === 'oyun') return kanalScreen(e);
    if(view === 'anlatim') body = `<div class="mx-feed">${feedHTML(e, 8)}</div>${miniTable(e)}`;
    else if(view === 'skorlar') body = `<div class="mx-feed">${feedHTML(e, 8)}</div>${otherScores(e)}`;
    else if(view === 'ceyrek') body = `<div class="mx-feed">${feedHTML(e, 8)}</div>${periodsPanel(e)}`;
    else if(view === 'istatistik') body = `<div class="mx-feed">${feedHTML(e, 8)}</div>${statsPanel(e)}`;
    else if(view === 'kadro') body = lineups(e);
    else if(view === 'maconu') body = `${compare(e)}${notesPanel(e, 7)}`;
    else if(view === 'bilgi') body = `${compare(e)}${matchInfo(e)}`;
    else body = `${overview(e)}${statsPanel(e)}`;
    const latest = feedOf(e)[0];
    const bar = e.st === 'pre' ? `⏱ ${esc(e.h.n)} – ${esc(e.a.n)} · ${esc(FA.dayLabel(e.t))} ${hm(e.t)} · ${esc(league(e.lg).ad)}` : latest ? `${esc(latest.m)} · ${esc(latest.x)}` : `${esc(status(e))} · ${esc(e.h.n)} ${score(e)} ${esc(e.a.n)}`;
    return `<div class="mx v-${view} st-${e.st} ${e.sport === 'basket' ? 'bsk' : ''}">
      <div class="mx-head" style="--ha:${e.h.c1};--hb:${e.h.c2};--hi:${FA.ink(e.h.c1)};--aa:${e.a.c1};--ab:${e.a.c2};--ai:${FA.ink(e.a.c1)}">
        <div class="mx-h"><span class="mx-sh">${SHIRT.replace('var(--a)', 'var(--ha)').replace('var(--b)', 'var(--hb)')}</span><span class="mx-n">${esc(e.h.n)}</span></div>
        <div class="mx-box ${isLive(e) ? 'live' : ''}"><b>${e.st === 'pre' ? '' : e.h.sc ?? 0}</b><span class="mx-clk">${bigClock(e)}</span><b>${e.st === 'pre' ? '' : e.a.sc ?? 0}</b></div>
        <div class="mx-a"><span class="mx-n">${esc(e.a.n)}</span><span class="mx-sh">${SHIRT.replace('var(--a)', 'var(--aa)').replace('var(--b)', 'var(--ab)')}</span></div>
      </div>
      <div class="mx-tabs">${lgBadge(e.lg)}${tabs.map(([k, l]) => `<span class="${k === view ? 'on' : ''}">${l}</span>`).join('')}${whyById[e.id] ? `<span class="mx-why">⭐ ${esc(whyById[e.id])}</span>` : ''}<span class="mx-live">${isLive(e) ? '<i></i>CANLI' : e.st === 'pre' ? 'MAÇ ÖNÜ' : 'MAÇ SONU'}</span></div>
      <div class="mx-goals"><div class="h">${scorers(e, 'h')}</div><div class="a">${scorers(e, 'a')}</div></div>
      <div class="mx-body">${body}</div>
      <div class="mx-bar"><span>${bar}</span></div></div>`;
  }
  function showMatch(e, view, still){
    curMatch = { id:e.id, view };
    const ix = $m('#mIx');
    ix.innerHTML = matchScreen(e, view);
    ix.classList.toggle('still', !!still);
    ix.hidden = false; root.classList.add('ix-on');
    setTab('canli');
    if(!still) typeSearch(`${e.h.n} – ${e.a.n}`);
    return MATCH_SECS;
  }
  function refreshMatch(){
    if(!curMatch || $m('#mIx').hidden) return;
    const e = evs().find(x => x.id === curMatch.id);
    if(e) showMatch(e, curMatch.view, true);
  }

  // ───────────── FM2010'dan ek ekranlar: tek parça puan tablosu · krallık · kadro · Avrupa kupaları · kulüp fikstürü · teknik ekip notları ─────────────
  const BIG4 = ['Fenerbahçe', 'Galatasaray', 'Beşiktaş', 'Trabzonspor'];
  let rot = { kadro:0, fik:0 };
  const leaders = (lid) => ((SC() && SC().leaders) || {})[lid];
  const one = (x) => (Math.round(x * 10) / 10).toLocaleString('tr-TR');
  function fullTable(lid){
    const rows = FA.table(lid), tb = SC().tables[lid];
    return `<div class="ft"><div class="ft-th"><span>Sıra</span><span>Takım</span><span>O</span><span>G</span><span>B</span><span>M</span><span>A</span><span>Y</span><span>Av</span><span>P</span><span>Form</span></div>
      ${rows.map((r, i) => `<div class="ft-tr ${r.nt && /düşme/i.test(r.nt) ? 'rel' : ''} ${BIG4.includes(r.t.n) ? 'big' : ''}" style="--i:${i};--z:${r.nc || 'transparent'}"><span class="r">${r.r}.</span><span class="n">${kit(r.t)}${r.nt ? `<small>${esc(r.nt)}</small>` : ''}</span><span>${r.o}</span><span>${r.g}</span><span>${r.b}</span><span>${r.m}</span><span>${r.a}</span><span>${r.y}</span><span>${r.av > 0 ? '+' : ''}${r.av}</span><b>${r.p}</b><span class="m-form">${form(FA.teamGames(r.t.id).form)}</span></div>`).join('')}</div>`;
  }
  function leaderRows(list, key, n){
    return list.slice(0, n).map((p, i) => `<div class="kr" style="--i:${i}"><span class="r">${i + 1}.</span><span class="p">${esc(p.n)}</span><span class="t">${kit(p.t)}</span><span class="o">${p.o || '—'}</span><b>${p[key]}</b><span class="x">${key === 'g' ? (p.a ? p.a + ' asist' : '') : (p.g ? p.g + ' gol' : '')}</span></div>`).join('');
  }
  function krallik(){
    const L = leaders('tur.1');
    if(!L || !L.cats.gol) return null;
    const gol = col('⚽ Gol Krallığı · Süper Lig', '#e8601c', `<div class="kr-th"><span>#</span><span>Oyuncu</span><span>Takım</span><span>Maç</span><span>Gol</span><span></span></div>${leaderRows(L.cats.gol, 'g', 10)}`);
    let right;
    if(L.cats.asist) right = col('🅰️ Asist Krallığı · Süper Lig', '#3d6fd8', `<div class="kr-th"><span>#</span><span>Oyuncu</span><span>Takım</span><span>Maç</span><span>Asist</span><span></span></div>${leaderRows(L.cats.asist, 'a', 10)}`);
    else {
      const eu = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'].map(id => [id, leaders(id)]).filter(([, x]) => x && x.cats.gol);
      right = col('🌍 Avrupa liglerinin golcüleri', '#3d6fd8', eu.map(([id, x], k) => `<div class="kr eu" style="--i:${k}"><span class="r">${lgBadge(id)}</span><span class="p">${esc(x.cats.gol[0].n)}</span><span class="t">${kit(x.cats.gol[0].t)}</span><span class="o">${x.cats.gol[0].o || '—'}</span><b>${x.cats.gol[0].g}</b><span class="x"></span></div>`).join('') || '<div class="mr-empty">Veri bekleniyor</div>');
    }
    return proc('👑 Krallık Yarışı · Oyuncu istatistikleri', 'Oyuncu istatistikleri', gol + right, 'puan');
  }
  function rosterScene(){
    const R = (SC() && SC().rosters) || {}, ids = Object.keys(R).filter(id => BIG4.includes(R[id].t.n));
    if(!ids.length) return null;
    const r = R[ids[rot.kadro++ % ids.length]], t = r.t, row = FA.teamRow(t.id);
    const ps = r.p.slice(0, 30), half = Math.ceil(ps.length / 2);
    const tbl = (arr, off) => `<div class="lg"><div class="sq-th"><span>No</span><span>Oyuncu</span><span>Mevki</span><span>Uyruk</span><span>Yaş</span><span>Boy</span><span>Kilo</span></div>${arr.map((p, i) => `<div class="sq-tr p-${p.pos}" style="--i:${i}"><span class="no">${esc(p.no)}</span><span class="n">${esc(p.n)}</span><span class="pos">${esc(p.posn)}</span><span class="nat">${esc(p.nab)}</span><span>${p.age ?? '—'}</span><span>${p.h ? p.h + ' cm' : '—'}</span><span>${p.w ? p.w + ' kg' : '—'}</span></div>`).join('')}</div>`;
    return proc(`👕 ${esc(t.n)} · Kadro <span class="sq-sub">${row ? `${esc(league(row.lg).ad)}'de ${row.r}. sırada` : ''} · ${r.p.length} oyuncu</span>`, 'Kadro bilgisi', tbl(ps.slice(0, half), 0) + tbl(ps.slice(half), half), 'taraftar');
  }
  function kupaScene(){
    const comps = ['uefa.champions', 'uefa.europa', 'uefa.europa.conf'];
    const cols = comps.map(lid => {
      const rows = FA.table(lid), trs = rows.filter(r => r.t.tr);
      const ms = evs().filter(e => e.lg === lid && (e.h.tr || e.a.tr)).sort((a, b) => a.t - b.t);
      if(!trs.length && !ms.length) return '';
      const l = league(lid);
      return `<div class="kp" style="--l:${l.renk}"><h4>${esc(l.ad)}</h4>
        ${trs.map(r => `<div class="kp-r"><span class="r">${r.r}.</span>${kit(r.t)}<span class="s">${r.o} maç · ${r.g}G ${r.b}B ${r.m}M · ${r.a}:${r.y}</span><b>${r.p} P</b></div>`).join('')}
        ${rows.length && trs.length ? `<div class="kp-n">${rows.length} takımlık lig aşaması${trs[0].nt ? ' · ' + esc(trs[0].nt) : ''}</div>` : ''}
        <div class="kp-ms">${ms.slice(-6).map(e => `<div class="kp-m ${isLive(e) ? 'live' : ''}"><span class="d">${esc(FA.DAYS[FA.ist(e.t).getDay()])} ${FA.ist(e.t).getDate()} ${esc(FA.MONTHS[FA.ist(e.t).getMonth()])}</span>${kitAb(e.h)}<b>${e.st === 'pre' ? hm(e.t) : score(e)}</b>${kitAb(e.a)}</div>`).join('')}</div></div>`;
    }).filter(Boolean);
    if(!cols.length) return null;
    return proc('🇪🇺 Avrupa Kupaları · Türk takımları', 'Avrupa kupaları', `<div class="kps">${cols.join('')}</div>`, 'fikstur');
  }
  function clubFixtures(){
    const ts = BIG4.map(FA.teamByName).filter(Boolean);
    if(!ts.length) return null;
    const t = ts[rot.fik++ % ts.length];
    const ms = evs().filter(e => e.h.id === t.id || e.a.id === t.id).sort((a, b) => a.t - b.t).slice(-11);
    if(!ms.length) return null;
    const nx = ms.find(e => e.st !== 'post') || ms[ms.length - 1];
    const rows = ms.map((e, i) => { const home = e.h.id === t.id, o = home ? e.a : e.h;
      const res = e.st === 'pre' ? '–' : `${home ? e.h.sc : e.a.sc} - ${home ? e.a.sc : e.h.sc}`;
      const w = e.st === 'post' ? ((home ? e.h.sc - e.a.sc : e.a.sc - e.h.sc) > 0 ? 'G' : (e.h.sc === e.a.sc ? 'B' : 'M')) : '';
      return `<div class="fx ${e === nx ? 'cur' : ''} ${isLive(e) ? 'live' : ''}" style="--i:${i}"><span class="d">${esc(FA.DAYS[FA.ist(e.t).getDay()])}, ${FA.ist(e.t).getDate()}.${FA.ist(e.t).getMonth() + 1}</span><span class="h">${hm(e.t)}</span><span class="o">${kit(o)}</span><span class="ha">${home ? 'İ' : 'D'}</span><span class="res">${isLive(e) ? '● ' : ''}${res}</span><span class="m-form">${w ? `<i class="${w}">${w}</i>` : ''}</span><span class="c">${esc(league(e.lg).ad)}</span></div>`; }).join('');
    const d = DET()[nx.id] || {};
    const det = `<div class="mx-panel fxd"><h4>📋 Maç ayrıntısı</h4><dl><dt>Tarih</dt><dd>${esc(FA.dayLabel(nx.t, true))} · ${hm(nx.t)}</dd><dt>Turnuva</dt><dd>${esc(league(nx.lg).ad)}</dd>${nx.v ? `<dt>Stat</dt><dd>${esc(nx.v)}</dd>` : ''}${d.ref ? `<dt>Hakem</dt><dd>${esc(d.ref)}</dd>` : ''}<dt>Rakip</dt><dd>${kit(nx.h.id === t.id ? nx.a : nx.h)} ${(() => { const r = FA.teamRow((nx.h.id === t.id ? nx.a : nx.h).id); return r ? `· ${r.r}. sırada, ${r.p} P` : ''; })()}</dd></dl></div>`;
    return proc(`📅 ${esc(t.n)} · Fikstür`, 'Fikstür', `<div class="lg fxs"><div class="fx-th"><span>Tarih</span><span>Saat</span><span>Rakip</span><span>İ/D</span><span>Skor</span><span></span><span>Turnuva</span></div>${rows}</div>${det}`, 'fikstur');
  }
  // Teknik ekip notları: yalnız sayılardan kurulan cümleler (form, gol ortalaması, sıra, golcü)
  function techNotes(e){
    const out = [], side = (s) => { const t = e[s], r = FA.teamRow(t.id), g = FA.teamGames(t.id); return { t, r, g, f:(g.form || '').slice(-5) }; };
    const H = side('h'), A = side('a');
    for(const [X, Y] of [[H, A], [A, H]]){
      const w = (X.f.match(/W/g) || []).length, l = (X.f.match(/L/g) || []).length;
      if(X.f.length >= 4 && w >= 4) out.push([X.t, 'adv', 'Form avantajı', `Son ${X.f.length} maçta ${w} galibiyet`]);
      else if(X.f.length >= 4 && l >= 3) out.push([X.t, 'dis', 'Form dezavantajı', `Son ${X.f.length} maçta ${l} yenilgi`]);
      if(X.r && Y.r && X.r.o && Y.r.o){
        const ga = X.r.a / X.r.o, gb = Y.r.a / Y.r.o, ya = X.r.y / X.r.o;
        if(ga >= 1.6 && ga > gb * 1.3) out.push([X.t, 'adv', 'Hücum avantajı', `Maç başına ${one(ga)} gol atıyor (rakip ${one(gb)})`]);
        if(ya <= 0.8 && X.r.o >= 3) out.push([X.t, 'adv', 'Savunma avantajı', `Maç başına ${one(ya)} gol yiyor`]);
        if(ya >= 1.8) out.push([X.t, 'dis', 'Savunma zaafı', `Maç başına ${one(ya)} gol yiyor`]);
        if(Y.r.r - X.r.r >= 5) out.push([X.t, 'adv', 'Sıralama avantajı', `Puan tablosunda ${Y.r.r - X.r.r} sıra yukarıda (${X.r.r}. ve ${Y.r.r}.)`]);
      }
      if(X.r && X.r.o) out.push([X.t, 'info', 'Puan ortalaması', `Maç başına ${one(X.r.p / X.r.o)} puan · ${X.r.r}. sırada`]);
      const L = leaders(e.lg) || leaders('tur.1');
      const top = L && L.cats.gol && L.cats.gol.find(p => p.t.id === X.t.id);
      if(top) out.push([X.t, 'man', 'Tehlikeli oyuncu', `${top.n}: ${top.g} gol${top.a ? `, ${top.a} asist` : ''} (${top.o} maç)`]);
    }
    out.push([H.t, 'info', 'İç saha', `${e.h.n} maça kendi sahasında çıkıyor`]);
    const rank = { man:0, adv:1, dis:2, info:3 };
    return out.sort((a, b) => rank[a[1]] - rank[b[1]]);
  }
  function notesPanel(e, n){
    const ns = techNotes(e).slice(0, n || 8);
    const ico = { adv:'⬆', dis:'⬇', man:'🎯', info:'🏟️' };
    return `<div class="mx-panel tn"><h4>🧑‍💼 Teknik Ekip Notları <small>veriden</small></h4>${ns.length ? ns.map(([t, k, s, x], i) => `<div class="tn-r k-${k}" style="--i:${i}"><span class="tn-t">${kitAb(t)}</span><span class="tn-s"><i>${s === 'Puan ortalaması' ? '📈' : ico[k]}</i>${esc(s)}</span><span class="tn-x">${esc(x)}</span></div>`).join('') : '<div class="mx-empty">Not çıkaracak kadar veri yok.</div>'}</div>`;
  }
  function teknikScene(){
    const F = new Set((SC() && SC().focus) || []), t = now();
    const e = evs().filter(x => x.st === 'pre' && (F.has(x.h.n) || F.has(x.a.n)) && x.t > t && x.t - t < 4 * 86400).sort((a, b) => a.t - b.t)[0];
    if(!e) return null;
    return proc(`🧑‍💼 Teknik Ekip · ${esc(e.h.n)} – ${esc(e.a.n)} <span class="sq-sub">${esc(FA.dayLabel(e.t))} ${hm(e.t)} · ${esc(league(e.lg).ad)}</span>`, 'Rakip analizi', `${compare(e)}${notesPanel(e, 9)}`, 'genel');
  }

  // ───────────── akış ─────────────
  function fill(secs){
    const f = $m('#mContFill');
    f.style.animation = 'none'; void f.offsetWidth;
    f.style.animation = `mFill ${secs}s linear forwards`;
    $m('#mContinue').classList.remove('m-go'); void f.offsetWidth; $m('#mContinue').classList.add('m-go');
  }
  function renderAll(){ renderCal(); renderNote(); renderInbox(); renderMsg(); renderTicker(); }
  function next(){
    step++;
    nextPlatform();
    // büyük maç canlıyken 4 adımın 3'ü maç ekranı; maç önü/sonu her 3 adımda bir
    const liveF = evs().some(e => isLive(e) && isMain(e));
    if(!mq.length || !mq.some(([id]) => evs().find(e => e.id === id))) mq = buildQueue();
    if(mq.length && (liveF ? step % 4 !== 0 : step % 3 === 1)){
      let item = null;
      while(mq.length && !item){ const [id, v] = mq.shift(); const e = evs().find(x => x.id === id); if(e) item = [e, viewsFor(e).includes(v) ? v : viewsFor(e)[0]]; }
      if(item){
        const secs = showMatch(item[0], item[1]);
        fill(secs); clearTimeout(ixTimer); ixTimer = setTimeout(next, secs * 1000);
        return;
      }
    }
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

  // ───────────── MAÇ KANALI (?kanal=1) ─────────────
  // Haber yok. Canlı büyük maç varsa Kaptan Mecit motoru o maçı gerçek dakikayla canlandırır (gol gelince sahada atılır);
  // canlı maç yoksa günün biten maçlarının özetleri oynar. Aralarda fikstür, puan durumu, gol krallığı ekranları.
  const K = { mode:null, id:null, src:'', since:0, ozetPtr:0, side:0, sim:null, lastEv:'', timer:null, sideT:null };
  const KSCENES = ['puan', 'fikstur', 'krallik', 'canli', 'kupa', 'avrupa', 'gol', 'kulupfikstur', 'milli'];
  const K_LIVE_SEG = 240, K_SCENE = 22, K_SURE = Math.max(120, Number(qs.get('ozet')) || 270);
  let kScene = 0;
  // Her spor kendi motoruyla canlandırılır: futbol → Kaptan Mecit, basketbol → salon (pota), voleybol → salon (file).
  // Sıra: dört büyükler / A Milli futbolda > Türk takımlı basketbol-voleybol (EuroLeague, Filenin Sultanları) > diğer futbol > diğer basketbol
  const kSport = (e) => e.sport === 'basket' ? 'basket' : e.sport === 'voleybol' ? 'voleybol' : 'futbol';
  const KMOTOR = { futbol:'/km/izle.html?', basket:'/km/izle.html?spor=basket&', voleybol:'/km/izle.html?spor=voleybol&' };
  const kBreak = (e) => kSport(e) === 'futbol' ? e.lbl === 'İY' : /DA|ARA|İY/.test(e.lbl || '');
  const kRank = (e) => { const sp = kSport(e), tr = e.h.tr || e.a.tr; if(sp === 'futbol') return isBigM(e) ? bigRank(e) : 1000 - interest(e).s; return (tr ? 100 : 3000) - interest(e).s; };
  const sadece = (qs.get('spor') || '').split(',').filter(Boolean);           // ?spor=futbol,basket … yalnız bu sporlar
  const kOk = (e) => (!sadece.length || sadece.includes(kSport(e))) && isMain(e);
  function kLive(){ if(qs.get('sadece') === 'ozet') return []; return evs().filter(e => isLive(e) && kOk(e)).sort((a, b) => kRank(a) - kRank(b)); }
  function kOzet(){
    const t = now();
    return evs().filter(e => e.st === 'post' && kOk(e) && t - e.t < 30 * 3600 && !['ERT', 'İPT'].includes(e.lbl))
      .sort((a, b) => kRank(a) - kRank(b) || (((b.h.sc || 0) + (b.a.sc || 0)) - ((a.h.sc || 0) + (a.a.sc || 0)))).slice(0, 12);
  }
  function kChips(){
    const el = $m('#kChips'); if(!el) return;
    const L = kLive(), O = L.length ? [] : kOzet();
    const list = [...L.slice(0, 5), ...O.slice(0, 5 - Math.min(5, L.length))];
    el.innerHTML = list.map(e => `<span class="kc ${e.id === K.id ? 'on' : ''} ${isLive(e) ? 'live' : ''}">${lgBadge(e.lg)}<b>${esc(e.h.ab)}</b>${score(e)}<b>${esc(e.a.ab)}</b><em>${isLive(e) ? esc(status(e)) : 'ÖZET'}</em></span>`).join('');
  }
  function kFeedLines(e){
    let f = feedOf(e);
    if(K.mode === 'ozet'){
      if(kSport(e) !== 'futbol'){ const so = K.sim && K.sim.o != null ? K.sim.o : -1; f = f.filter(l => l.o != null && l.o <= so); }
      else { const sm = K.sim ? K.sim.m : 0; f = f.filter(l => (parseInt(l.m) || 0) <= sm && !(sm < 90 && /son düdük/i.test(l.x || ''))); }
    }
    return f.slice(0, 6);
  }
  function kSide(e){
    const k = K.side % 3, d = DET()[e.id] || {};
    if(k === 0){
      const f = kFeedLines(e);
      return `<div class="mx-panel ks"><h4>🎙️ Gerçek maç olayları</h4>${f.length ? f.map((l, i) => `<div class="fl k-${l.k} ${i === 0 ? 'new' : ''}" style="--i:${i}"><span class="m">${esc(l.m)}</span><i>${ICO[l.k] || '•'}</i><span class="x">${esc(l.x)}</span></div>`).join('') : '<div class="mx-empty">Olaylar maç ilerledikçe burada.</div>'}</div>`;
    }
    if(k === 1){
      if(K.mode === 'canli' && (d.stats || {}).h) return statsPanel(e);
      const L = d.lineups || {}, col = (s) => { const lu = L[s]; return lu ? lu.p.filter(p => p.st).map(p => `<li><b>${esc(p.no)}</b> ${esc(p.n)}</li>`).join('') : ''; };
      if(L.h || L.a) return `<div class="mx-panel ks"><h4>👕 İlk 11'ler</h4><div class="ks-lu"><div>${kitAb(e.h)}<small>${esc((L.h || {}).f || '')}</small><ol>${col('h')}</ol></div><div>${kitAb(e.a)}<small>${esc((L.a || {}).f || '')}</small><ol>${col('a')}</ol></div></div></div>`;
      return miniTable(e);
    }
    return K.mode === 'canli' ? otherScores(e) : miniTable(e);
  }
  function kanalScreen(e){
    const ozet = K.mode === 'ozet', S2 = ozet && K.sim ? K.sim : null;
    const hs = S2 ? S2.skor[0] : (e.h.sc ?? 0), as = S2 ? S2.skor[1] : (e.a.sc ?? 0);
    const clk = S2 ? (S2.sayi ? `${S2.set}. SET ${S2.sayi[0]}-${S2.sayi[1]}` : typeof S2.m === 'number' ? `${S2.m}'` : esc(String(S2.m || '').replace(/Ç(\d)/, '$1Ç'))) : bigClock(e);
    const latest = feedOf(e)[0];
    const bar = ozet ? (K.lastEv || `🎮 Maç özeti · ${esc(league(e.lg).ad)} · ${kSport(e) === 'basket' ? 'gerçek skor ve sayı yapan oyuncularla canlandırma' : kSport(e) === 'voleybol' ? 'gerçek set skorlarıyla canlandırma' : 'gerçek sonuç ve golcüler, Kaptan Mecit motoruyla'}`) : latest ? `${esc(latest.m)} · ${esc(latest.x)}` : `${esc(status(e))} · ${esc(e.h.n)} ${score(e)} ${esc(e.a.n)}`;
    const tabs = ['🎮 Maç', K.side % 3 === 0 ? '🎙️ Olaylar' : K.side % 3 === 1 ? (K.mode === 'canli' ? '📊 İstatistik' : '👕 Kadrolar') : (K.mode === 'canli' ? '📡 Diğer Skorlar' : '🏆 Puan Durumu')];
    return `<div class="mx v-oyun st-${ozet ? 'post' : e.st}">
      <div class="mx-head" style="--ha:${e.h.c1};--hb:${e.h.c2};--hi:${FA.ink(e.h.c1)};--aa:${e.a.c1};--ab:${e.a.c2};--ai:${FA.ink(e.a.c1)}">
        <div class="mx-h"><span class="mx-sh">${SHIRT.replace('var(--a)', 'var(--ha)').replace('var(--b)', 'var(--hb)')}</span><span class="mx-n">${esc(e.h.n)}</span></div>
        <div class="mx-box ${ozet || isLive(e) ? 'live' : ''}"><b id="kHs">${hs}</b><span class="mx-clk" id="kClk">${clk}</span><b id="kAs">${as}</b></div>
        <div class="mx-a"><span class="mx-n">${esc(e.a.n)}</span><span class="mx-sh">${SHIRT.replace('var(--a)', 'var(--aa)').replace('var(--b)', 'var(--ab)')}</span></div>
      </div>
      <div class="mx-tabs">${lgBadge(e.lg)}${tabs.map((l, i) => `<span class="${i === 0 ? 'on' : 'on2'}">${l}</span>`).join('')}${whyById[e.id] ? `<span class="mx-why">⭐ ${esc(whyById[e.id])}</span>` : ''}<span class="mx-live">${ozet ? '🎬 MAÇ ÖZETİ' : '<i></i>CANLI'}</span></div>
      <div class="mx-body"><div class="mx-game" id="mxGame"></div><div class="mx-side">${kSide(e)}</div></div>
      <div class="mx-bar"><span id="kBar">${bar}</span></div></div>`;
  }
  function kPlace(){
    const w = $m('#kmW'), g = $m('#mxGame');
    if(!w) return;
    if(!g || !curMatch || curMatch.view !== 'oyun'){ w.hidden = true; return; }
    const rr = root.getBoundingClientRect(), gr = g.getBoundingClientRect(), k = rr.width / 1920;
    Object.assign(w.style, { left:(gr.left - rr.left) / k + 'px', top:(gr.top - rr.top) / k + 'px', width:gr.width / k + 'px', height:gr.height / k + 'px' });
    w.hidden = false;
  }
  function kPlay(e, mod){
    clearTimeout(K.timer);
    const changed = K.id !== e.id || K.mode !== mod;
    K.mode = mod; K.id = e.id;
    if(changed){ K.sim = null; K.lastEv = ''; K.side = 0; K.since = now(); }
    const sesQ = qs.get('ses') === '0' ? '&ses=0' : '';
    const src = `${KMOTOR[kSport(e)]}id=${encodeURIComponent(e.id)}&mod=${mod}&sure=${K_SURE}${sesQ}${qs.get('kameralar') ? '&kameralar=' + encodeURIComponent(qs.get('kameralar')) : ''}`;
    const f = $m('#kmF');
    if(changed || K.src !== src){ K.src = src; f.src = src; }
    $m('#kmMod').textContent = mod === 'canli' ? '● CANLI · gerçek dakikayla' : '🎬 MAÇ ÖZETİ';
    showMatch(e, 'oyun');
    requestAnimationFrame(kPlace);
    kChips();
    if(mod === 'canli') K.timer = setTimeout(() => kInterlude(), K_LIVE_SEG * 1000);
    else K.timer = setTimeout(() => kInterlude(), (K_SURE + 120) * 1000);   // emniyet: özet bitti mesajı gelmezse
  }
  function kInterlude(){
    clearTimeout(K.timer);
    $m('#kmW').hidden = true;
    let tries = 0, secs = 0;
    while(tries++ < KSCENES.length){ const n = KSCENES[kScene++ % KSCENES.length]; secs = showScene(n); if($m('#mIx').innerHTML.trim()) break; }
    fill(K_SCENE);
    K.timer = setTimeout(kanalNext, K_SCENE * 1000);
  }
  function kanalNext(){
    clearTimeout(K.timer);
    nextPlatform();
    const L = kLive().filter(e => !kBreak(e));
    if(L.length){
      // büyük maç sahadaysa ondan ayrılmaz; değilse ilk üç canlı maç arasında döner
      const big = L.filter(e => isBigM(e) || (kSport(e) !== 'futbol' && (e.h.tr || e.a.tr) && !L.some(isBigM)));
      let e = big[0];
      if(!e){ const top = L.slice(0, 3), i = top.findIndex(x => x.id === K.id); e = top[(i + 1) % top.length]; }
      return kPlay(e, 'canli');
    }
    const O = kOzet();
    if(O.length){ const e = O[K.ozetPtr++ % O.length]; return kPlay(e, 'ozet'); }
    kInterlude();
  }
  addEventListener('message', (ev) => {
    const d = ev.data; if(!KANAL || !d || !d.km) return;
    if(d.kamera){ const c = $m('#kmCam'); if(c) c.textContent = '📷 ' + d.kamera; }
    if(d.durum && K.mode === 'ozet'){
      K.sim = d.durum;
      const a = $m('#kHs'), b = $m('#kAs'), c = $m('#kClk');
      if(a){ a.textContent = d.durum.skor[0]; b.textContent = d.durum.skor[1]; c.textContent = d.durum.sayi ? `${d.durum.set}. SET ${d.durum.sayi[0]}-${d.durum.sayi[1]}` : typeof d.durum.m === 'number' ? d.durum.m + "'" : String(d.durum.m || '').replace(/Ç(\d)/, '$1Ç'); }
    }
    if(d.olay === 'gol' || d.olay === 'kart'){
      const e = evs().find(x => x.id === K.id);
      K.lastEv = d.olay === 'gol' ? `⚽ ${esc(d.m)} · GOL! ${esc(d.p || '')} · ${e ? esc(e[d.takim === 0 ? 'h' : 'a'].n) : ''}` : `${d.c.red ? '🟥' : '🟨'} ${esc(d.c.m)} · ${d.c.red ? 'Kırmızı' : 'Sarı'} kart: ${esc(d.c.p || '')}`;
      if(K.mode === 'ozet'){ const bar = $m('#kBar'); if(bar) bar.innerHTML = K.lastEv; }
    }
    if(d.olay === 'bitti' && K.mode === 'ozet') setTimeout(kInterlude, 3000);
    if(d.olay === 'hata'){ clearTimeout(K.timer); K.timer = setTimeout(kanalNext, 3000); }
  });
  function kanalStart(){
    K.sideT = setInterval(() => { K.side++; if(curMatch && curMatch.view === 'oyun') refreshMatch(); }, 12000);
    addEventListener('resize', () => setTimeout(kPlace, 50));
    kanalNext();
  }
  function kanalUpdate(){
    kChips();
    // özet oynarken büyük maç başladıysa (ya da ikinci yarı başladıysa) hemen canlıya geç
    if(K.mode !== 'canli' && kLive().some(e => isBigM(e) && !kBreak(e))) return kanalNext();
    // izlenen canlı maç devre arasına girdiyse ara ekranlara geç
    if(K.mode === 'canli' && curMatch){ const e = evs().find(x => x.id === K.id); if(e && (kBreak(e) || e.st === 'post')){ K.mode = null; return kInterlude(); } }
    if(curMatch && curMatch.view === 'oyun'){ refreshMatch(); requestAnimationFrame(kPlace); }
  }

  let started = false;
  FA.onUpdate(() => {
    rebuild();
    renderNote(); renderTicker(); renderCal(); detectGoals(); detectWhistles();
    if(!started && (FA.state.scores || FA.state.scoresError) && (FA.state.news || FA.state.newsError)){
      started = true;
      renderAll();
      if(KANAL){ kanalStart(); return; }
      const forced = qs.get('sahne');
      if(forced === 'mac'){ const F = focusMatches(), e = (qs.get('mac') && evs().find(x => x.id === qs.get('mac'))) || F[0] || live()[0] || evs()[0]; if(e){ showMatch(e, qs.get('gorunum') || viewsFor(e)[0]); fill(MATCH_SECS); } return; }
      if(forced){ showScene(forced); fill(IX_SECS); return; }
      fill(SECS); ixTimer = setTimeout(next, SECS * 1000);
    } else if(started && KANAL){
      kanalUpdate();
    } else if(started && curMatch){
      refreshMatch();
    } else if(started && !root.classList.contains('ix-on')){
      renderInbox();
      if(!$m('.m-article')) renderMsg();
    }
  });
  setInterval(renderCal, 15000);
  addEventListener('keydown', (e) => { if(e.key === 'ArrowRight'){ clearTimeout(ixTimer); if(KANAL) kanalNext(); else next(); } if(e.key === 'd' && evs()[0]){ whQ.push({ e:live()[0] || evs()[0], n:1, t:'📣 BAŞLAMA DÜDÜĞÜ', x:'Deneme' }); if(!whOn) nextWhistle(); } if(e.key === 'g' && evs()[0]){ goalQ.push({ e:live()[0] || evs()[0], side:'h' }); if(!goalOn) nextGoal(); } });
})();
