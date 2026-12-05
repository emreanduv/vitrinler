// Bilgi Vitrini — uygulama görünümü (telefon / tablet / masaüstü): oynanabilir bilgi yarışması. Yayın görünümü için yayin.js.
// Oyna: 15 soruluk Bilgi Merdiveni (%50 · Seyirci · Pas jokerleri, 5. ve 10. soruda baraj) · Çark: kategori çevir, rozet topla
// Hızlı Tur: 10 ifade, doğru mu yanlış mı · Keşfet: kelime tahmini, kronolojik sıralama, tarihte bugün · Skorlarım (yalnız bu cihazda).
(function(){
  if(BA.qs.get('yayin') === '1') return;
  const { esc, kindChip, kindColor, kindIcon, num, HARF } = BA;
  const $ = (s) => document.querySelector(s);
  const OWL = `<svg class="owl" viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="62" rx="30" ry="32" fill="#8a5a2b" stroke="#2a1608" stroke-width="3.5"/><ellipse cx="50" cy="70" rx="18" ry="20" fill="#e9cfa3"/><circle cx="37" cy="46" r="13" fill="#fff" stroke="#2a1608" stroke-width="3"/><circle cx="63" cy="46" r="13" fill="#fff" stroke="#2a1608" stroke-width="3"/><circle cx="38" cy="47" r="6" fill="#1a1a2e"/><circle cx="62" cy="47" r="6" fill="#1a1a2e"/><path d="M46 54l4 7 4-7z" fill="#f59e0b" stroke="#2a1608" stroke-width="2"/><path d="M22 26l28-12 28 12-28 11z" fill="#1a1a2e"/><path d="M36 30v9q14 7 28 0v-9" fill="#1a1a2e"/></svg>`;
  $('#crest').innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="72" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="66" fill="#ffd23f">?</text></svg>`;

  // ── istatistikler (yalnız bu cihazda) ──
  let S = { oyun:0, enIyi:0, dogru:0, cevap:0, rozet:{}, gecmis:[], hizliEn:0, gunluk:{} };
  try { S = { ...S, ...JSON.parse(localStorage.getItem('ba_stats') || '{}') }; } catch(e){}
  const save = () => { try { localStorage.setItem('ba_stats', JSON.stringify(S)); } catch(e){} };
  function toast(t){ const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 1800); }
  const count = (q, ok) => { S.cevap++; if(ok){ S.dogru++; S.rozet[q.kat] = (S.rozet[q.kat] || 0) + 1; } save(); };

  // ── sekmeler ──
  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]'); if(!b) return;
    document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + b.dataset.tab));
    scrollTo({ top:0 });
    if(b.dataset.tab === 'skor') renderStats();
  });
  function header(){
    const n = BA.ist(), c = BA.state.corpus;
    $('#clock').textContent = `${BA.two(n.getHours())}:${BA.two(n.getMinutes())}`;
    $('#subline').textContent = `Bilgi Yarışması · ${n.getDate()} ${BA.MONTHS_LONG[n.getMonth()]} ${BA.DAYS_LONG[n.getDay()]}`;
    $('#demo').hidden = !(c && c.demo);
    $('#sess').textContent = c ? `❓ ${BA.havuz().length} SORU` : BA.state.corpusError ? 'SUNUCUYA ULAŞILAMADI' : 'BAĞLANIYOR';
  }

  // ── ortak soru kutusu ──
  const qHTML = (q) => `<div class="qbox">${q.ek || ''}<h2>${esc(q.soru)}</h2></div>`;
  const opsHTML = (q, gone = []) => `<div class="ops">${q.secenekler.map((o, i) => `<button class="op ${gone.includes(i) ? 'gone' : ''}" data-op="${i}"><b>${HARF[i]}</b><span>${esc(o)}</span><em></em></button>`).join('')}</div>`;
  function markOps(box, q, pick){
    box.querySelectorAll('.op').forEach(el => { const i = +el.dataset.op; el.disabled = true; el.classList.add(i === q.d ? 'ok' : 'no'); if(i === pick) el.classList.add('pick'); });
  }

  // ═════════ Oyna: Bilgi Merdiveni ═════════
  let G = null;
  const L = () => BA.merdiven(), B = () => BA.baraj();
  function renderHome(){
    const lad = L();
    const d = gunlukSoru();
    const done = d && S.gunluk[BA.dayKey()];
    $('#game').innerHTML = `<div class="hero"><h2>🎮 Bilgi Merdiveni</h2><p>15 soru, 3 joker. 5. ve 10. sorular <b>baraj</b>: oraya ulaştığın puan garanti. Yanlış cevapta son baraja düşersin, istersen çekilip puanını alırsın.</p>
        <div class="ladder-mini">${lad.map((v, i) => `<span class="${B().includes(i + 1) ? 'bj' : ''}">${i + 1}. ${num(v)}</span>`).join('')}</div>
        <button class="btn go big" data-act="start" ${BA.havuz().length < 15 ? 'disabled' : ''}>${BA.havuz().length < 15 ? 'Sorular yükleniyor…' : '▶ Yarışmaya başla'}</button></div>
      <div class="statrow"><div><b>${num(S.enIyi)}</b><small>en iyi puan</small></div><div><b>${S.oyun}</b><small>oyun</small></div><div><b>${S.cevap ? Math.round(S.dogru / S.cevap * 100) : 0}%</b><small>isabet</small></div></div>
      ${d ? `<div class="card daily"><h3 class="sec" style="margin-top:0">📅 Günün sorusu</h3>${qHTML(d)}<div id="dailyBox">${done ? `<p class="hint">Bugünün sorusunu cevapladın: ${done === 'ok' ? '✅ doğru' : '❌ yanlış'}. Yarın yeni soru!</p>` : opsHTML(d)}</div></div>` : ''}`;
  }
  function gunlukSoru(){ const H = BA.havuz().filter(q => !q.en && q.kat !== 'Tarihte Bugün'); return H.length ? H[BA.hash('gunluk' + BA.dayKey()) % H.length] : null; }
  function startGame(){
    G = { q:BA.siraliTurlar('app' + Date.now(), BA.havuz().filter(q => !q.en)).slice(0, 15), s:0, jk:{ yari:true, sey:true, pas:true }, gone:[], over:false, timer:null };
    G.yedek = BA.shuffle(BA.havuz().filter(q => !G.q.includes(q) && !q.en), BA.rng(Date.now()));
    S.oyun++; save();
    renderQ();
  }
  function renderQ(){
    const q = G.q[G.s], secs = 30 + (q.z === 3 ? 15 : 0) + (q.kat === 'Tarihte Bugün' ? 10 : 0);
    G.gone = []; G.locked = false;
    const bj = B().includes(G.s + 1);
    $('#game').innerHTML = `<div class="g-top">${kindChip(q.kat)}<b>Soru ${G.s + 1}/15</b><span class="chip ${bj ? 'bj' : ''}">${num(L()[G.s])} puan${bj ? ' · baraj' : ''}</span></div>
      <div class="lad">${L().map((_, i) => `<span class="${i < G.s ? 'done' : i === G.s ? 'on' : ''} ${B().includes(i + 1) ? 'bj' : ''}"></span>`).join('')}</div>
      <div class="timer" id="tm" style="--T:${secs}s"><i></i></div>
      ${qHTML(q)}<div id="opsBox">${opsHTML(q)}</div>
      <div class="jokers"><button data-jk="yari" ${G.jk.yari ? '' : 'disabled'}>50:50</button><button data-jk="sey" ${G.jk.sey ? '' : 'disabled'}>📊 Seyirci</button><button data-jk="pas" ${G.jk.pas ? '' : 'disabled'}>⏭️ Pas</button><button class="quit" data-act="quit">🏳️ Çekil</button></div>
      <div id="resBox"></div>`;
    clearTimeout(G.timer); G.timer = setTimeout(() => answer(-1), secs * 1000);
  }
  function earnedOnFail(){ const b = B().filter(x => x <= G.s).pop(); return b ? L()[b - 1] : 0; }
  function answer(i){
    if(!G || G.locked) return;
    G.locked = true; clearTimeout(G.timer); $('#tm') && $('#tm').classList.add('stop');
    const q = G.q[G.s], ok = i === q.d;
    const box = $('#opsBox');
    if(i >= 0) box.querySelector(`[data-op="${i}"]`).classList.add('pick');
    document.querySelectorAll('.jokers button').forEach(b => b.disabled = true);
    setTimeout(() => {
      markOps(box, q, i); count(q, ok);
      const last = G.s === 14;
      $('#resBox').innerHTML = `<div class="result ${ok ? 'ok' : 'no'}"><h3>${ok ? (last ? '🏆 Bir milyon puan!' : '✅ Doğru!') : i < 0 ? '⏰ Süre doldu!' : '❌ Yanlış!'}</h3><p>${OWL}<b>Doğru cevap ${HARF[q.d]}: ${esc(q.secenekler[q.d])}.</b> ${esc(q.bilgi)}</p>
        <button class="btn go big" data-act="${ok && !last ? 'next' : 'end'}" data-earn="${ok ? L()[G.s] : earnedOnFail()}">${ok && !last ? `▶ ${G.s + 2}. soru: ${num(L()[G.s + 1])} puan` : 'Sonucu gör'}</button></div>`;
      $('#resBox').scrollIntoView({ behavior:'smooth', block:'nearest' });
    }, 1100);
  }
  function endGame(earn, why){
    clearTimeout(G && G.timer);
    const reached = G ? G.s + (why === 'win' ? 1 : 0) : 0;
    S.enIyi = Math.max(S.enIyi, earn); S.gecmis = [{ t:Date.now(), puan:earn, basamak:reached }, ...S.gecmis].slice(0, 30); save();
    $('#game').innerHTML = `<div class="over"><div style="font-size:54px">${earn >= 1000000 ? '🏆' : earn >= 32000 ? '🥇' : earn >= 1000 ? '🎉' : '🦉'}</div><p>${why === 'quit' ? 'Çekildin, puanını aldın!' : why === 'win' ? 'Merdivenin zirvesindesin!' : 'Yarışma bitti.'}</p>
      <div class="big">${num(earn)} puan</div><p>${reached}. basamağa kadar çıktın · en iyi skorun ${num(S.enIyi)}</p><button class="btn go big" data-act="start">▶ Yeniden oyna</button><p style="margin-top:12px"><button class="btn" data-act="home">Ana ekran</button></p></div>`;
    G = null;
  }
  function joker(k){
    if(!G || G.locked || !G.jk[k]) return;
    const q = G.q[G.s]; G.jk[k] = false;
    const btn = document.querySelector(`[data-jk="${k}"]`); if(btn) btn.disabled = true;
    if(k === 'yari'){
      G.gone = BA.shuffle([0, 1, 2, 3].filter(i => i !== q.d), BA.rng(q.id + 'app50')).slice(0, 2);
      G.gone.forEach(i => document.querySelector(`[data-op="${i}"]`).classList.add('gone'));
    }
    if(k === 'sey'){ // seyirci: kolay soruda çoğunluk doğruyu bilir, zor soruda kararsızdır
      const r = BA.rng(q.id + 'sey' + Date.now()), alive = [0, 1, 2, 3].filter(i => !G.gone.includes(i));
      const w = alive.map(i => i === q.d ? [0, 60, 42, 30][q.z] + r() * 25 : 8 + r() * 22), tot = w.reduce((a, b) => a + b, 0);
      alive.forEach((i, k2) => { document.querySelector(`[data-op="${i}"] em`).textContent = '%' + Math.round(w[k2] / tot * 100); });
    }
    if(k === 'pas'){
      const alt = G.yedek.findIndex(x => x.z === q.z) ; const pick = alt >= 0 ? G.yedek.splice(alt, 1)[0] : G.yedek.shift();
      if(pick){ G.q[G.s] = pick; clearTimeout(G.timer); renderQ(); }
    }
  }

  // ═════════ Çark ═════════
  let wheelRot = 0, wheelQ = null;
  function wheelSVG(K){
    const seg = 360 / K.length, R = 190, c = 200, pt = (a, rr = R) => [c + rr * Math.sin(a * Math.PI / 180), c - rr * Math.cos(a * Math.PI / 180)];
    return `<svg viewBox="0 0 400 400" id="wh" style="transform:rotate(${wheelRot}deg)">${K.map((k, i) => { const [x1, y1] = pt(i * seg), [x2, y2] = pt((i + 1) * seg), [tx, ty] = pt(i * seg + seg / 2, 128);
      return `<path d="M${c} ${c}L${x1.toFixed(1)} ${y1.toFixed(1)}A${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}Z" fill="${kindColor(k)}" stroke="#fff" stroke-width="3"/><g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${i * seg + seg / 2})"><text class="ck-i" y="-6">${kindIcon(k)}</text><text class="ck-t" y="20">${esc(k)}</text></g>`; }).join('')}
      <circle cx="200" cy="200" r="32" fill="#1c2a44" stroke="#ffd23f" stroke-width="5"/><text x="200" y="214" text-anchor="middle" class="ck-q">?</text></svg>`;
  }
  function renderWheel(){
    const K = BA.kategoriler();
    if(!K.length){ $('#wheel').innerHTML = '<div class="empty">Kategoriler yükleniyor…</div>'; return; }
    if(wheelQ) return;
    const full = K.filter(k => (S.rozet[k] || 0) >= 5).length;
    $('#wheel').innerHTML = `<div class="wheel-wrap"><div class="wheel-pin">▼</div>${wheelSVG(K)}</div>
      <button class="btn go big" data-act="spin">🎡 Çarkı çevir!</button><div id="whQ"></div>
      <h3 class="sec">🏅 Kategori rozetleri <small class="hint">· her kategoride 5 doğru = taç · ${full}/${K.length}</small></h3>
      <div class="badges">${K.map(k => { const n = S.rozet[k] || 0; return `<div class="${n >= 5 ? 'full' : ''}" style="--k:${kindColor(k)}"><i>${n >= 5 ? '👑' : kindIcon(k)}</i>${esc(k)}<b>${Math.min(n, 5)}/5</b></div>`; }).join('')}</div>`;
  }
  function spin(){
    const K = BA.kategoriler(), seg = 360 / K.length, win = Math.floor(Math.random() * K.length);
    wheelRot = wheelRot - (wheelRot % 360) + 360 * 5 + (360 - (win * seg + seg / 2));
    const w = $('#wh'); w.style.transform = `rotate(${wheelRot}deg)`;
    document.querySelector('[data-act="spin"]').disabled = true;
    setTimeout(() => {
      const H = BA.havuz().filter(q => q.kat === K[win]); wheelQ = BA.pick(H, Math.random);
      $('#whQ').innerHTML = `<div class="card" style="margin-top:12px"><div class="g-top">${kindChip(K[win])}<b>${BA.yildiz(wheelQ.z)}</b></div>${qHTML(wheelQ)}<div id="whOps">${opsHTML(wheelQ)}</div><div id="whRes"></div></div>`;
      $('#whQ').scrollIntoView({ behavior:'smooth', block:'nearest' });
    }, 4700);
  }
  function wheelAnswer(i){
    const q = wheelQ; if(!q || q.done) return; q.done = true;
    const ok = i === q.d; markOps($('#whOps'), q, i); count(q, ok);
    if(ok && S.rozet[q.kat] === 5) toast(`👑 ${q.kat} tacını kazandın!`);
    $('#whRes').innerHTML = `<div class="result ${ok ? 'ok' : 'no'}"><h3>${ok ? '✅ Doğru! Rozet +1' : '❌ Yanlış'}</h3><p>${OWL}<b>${HARF[q.d]}: ${esc(q.secenekler[q.d])}.</b> ${esc(q.bilgi)}</p><button class="btn go big" data-act="wheelAgain">🎡 Tekrar çevir</button></div>`;
  }

  // ═════════ Hızlı Tur ═════════
  let Q = null;
  function renderQuickHome(){
    $('#quick').innerHTML = `<div class="hero"><h2>⚡ Hızlı Tur</h2><p>10 ifade, her biri için 6 saniye: <b>doğru mu, yanlış mı?</b></p><button class="btn go big" data-act="quick">▶ Başla</button></div>
      <div class="statrow"><div><b>${S.hizliEn}/10</b><small>en iyi</small></div><div><b>${(BA.ekler().dogruyanlis || []).length}</b><small>ifade</small></div><div><b>6 sn</b><small>süre</small></div></div>`;
  }
  function quickStart(){ Q = { L:BA.shuffle(BA.ekler().dogruyanlis || [], BA.rng(Date.now())).slice(0, 10), i:0, puan:0 }; quickShow(); }
  function quickShow(){
    const f = Q.L[Q.i];
    $('#quick').innerHTML = `<div class="g-top"><b>⚡ ${Q.i + 1}/10</b><span class="chip">${Q.puan} doğru</span></div><div class="timer" id="qtm" style="--T:6s"><i></i></div>
      <div class="stmt">${esc(f.ifade)}</div><div class="tf"><button class="d" data-tf="1">✅ Doğru</button><button class="y" data-tf="0">❌ Yanlış</button></div><div id="qRes"></div>`;
    clearTimeout(Q.t); Q.t = setTimeout(() => quickAnswer(null), 6000);
  }
  function quickAnswer(v){
    if(!Q || Q.lock) return; Q.lock = true; clearTimeout(Q.t); $('#qtm').classList.add('stop');
    const f = Q.L[Q.i], ok = v !== null && (v === 1) === f.dogru; if(ok) Q.puan++;
    document.querySelectorAll('[data-tf]').forEach(b => b.disabled = true);
    $('#qRes').innerHTML = `<div class="result ${ok ? 'ok' : 'no'}"><h3>${ok ? '✅ Bildin!' : v === null ? '⏰ Süre doldu' : '❌ Olmadı'} · Cevap: ${f.dogru ? 'DOĞRU' : 'YANLIŞ'}</h3><p>${esc(f.not)}</p></div>`;
    setTimeout(() => { Q.lock = false; Q.i++; if(Q.i < Q.L.length) quickShow(); else { S.hizliEn = Math.max(S.hizliEn, Q.puan); save(); $('#quick').innerHTML = `<div class="over"><div style="font-size:54px">⚡</div><div class="big">${Q.puan}/10</div><p>En iyi skorun: ${S.hizliEn}/10</p><button class="btn go big" data-act="quick">▶ Tekrar</button></div>`; Q = null; } }, 2600);
  }

  // ═════════ Keşfet: kelime + sıralama + tarihte bugün ═════════
  let W = null, O = null;
  function newWord(){ const K = BA.ekler().kelimeler || []; if(!K.length) return; const w = BA.pick(K, Math.random); W = { w, open:new Set([0]) }; renderWord(); }
  function renderWord(){
    if(!W){ newWord(); if(!W){ $('#word').innerHTML = '<div class="empty">Yükleniyor…</div>'; return; } }
    const L2 = [...W.w.k], solved = W.solved;
    $('#word').innerHTML = `<div class="card"><div class="wd-def"><small>TANIM · ${L2.length} harf</small>${esc(W.w.t)}</div>
      <div class="wd-boxes">${L2.map((ch, i) => `<span>${solved || W.open.has(i) ? esc(ch) : ''}</span>`).join('')}</div>
      ${solved ? `<p class="hint" style="text-align:center">${solved === 'ok' ? '🎉 Bildin!' : 'Cevap: ' + esc(W.w.k)}</p><button class="btn go big" data-act="word">🔤 Yeni kelime</button>`
        : `<div class="wd-row"><input id="wdIn" maxlength="14" placeholder="Tahminin…" autocomplete="off"><button class="btn go" data-act="guess">Tahmin</button></div><p style="display:flex;gap:8px;margin:8px 0 0"><button class="btn" data-act="letter">🔡 Harf aç</button><button class="btn" data-act="giveup">Pes</button></p>`}</div>`;
  }
  function guess(){
    const v = ($('#wdIn').value || '').trim().toLocaleUpperCase('tr');
    if(!v) return;
    if(v === W.w.k){ W.solved = 'ok'; count({ kat:'Dil' }, true); } else { toast('Olmadı, bir daha dene!'); return; }
    renderWord();
  }
  function newOrder(){
    const K = BA.kronoloji(); if(K.length < 8) return;
    const r = BA.rng(Date.now()); let set = [];
    for(let g = 0; g < 40 && set.length < 4; g++){ const k = BA.pick(K, r); if(!set.includes(k) && set.every(s => Math.abs(s.yil - k.yil) >= 40)) set.push(k); }
    O = { set:BA.shuffle(set, r), pick:[], done:false }; renderOrder();
  }
  function renderOrder(){
    if(!O){ newOrder(); if(!O){ $('#order').innerHTML = '<div class="empty">Yükleniyor…</div>'; return; } }
    const sorted = [...O.set].sort((a, b) => a.yil - b.yil);
    $('#order').innerHTML = `<div class="card"><p class="hint" style="margin-top:0">Olaylara en eskiden en yeniye doğru sırayla dokun.</p><div class="ord">${O.set.map((k, i) => { const p = O.pick.indexOf(i); const cls = O.done ? (sorted.indexOf(k) === p ? 'ok' : 'no') : p >= 0 ? 'sel' : '';
      return `<button data-ord="${i}" class="${cls}"><i>${p >= 0 ? p + 1 : ''}</i><span><b>${esc(k.b)}</b><small>${esc(k.m)}</small></span>${O.done ? `<em>${esc(BA.yilLabel(k.yil))}</em>` : ''}</button>`; }).join('')}</div>
      ${O.done ? `<p class="hint">${O.ok ? '🎉 Kusursuz sıralama!' : 'Doğru sıra yılları görünce belli oldu.'}</p><button class="btn go big" data-act="order">⏳ Yeni sıralama</button>` : ''}</div>`;
  }
  function renderKesfet(){
    if(!W) renderWord(); if(!O) renderOrder();
    const TB = BA.tarihteBugun();
    $('#bugunBox').innerHTML = TB.items.length ? TB.items.slice(0, 10).map(r => `<div><b>${esc(BA.yilLabel(r.yil))}</b><span>${esc(r.metin)}</span></div>`).join('') + (TB.url ? `<p class="hint">Kaynak: <a href="${esc(TB.url)}" target="_blank" rel="noopener">Vikipedi · ${esc(TB.gun)}</a></p>` : '') : '<div class="empty">Bugünün olayları yükleniyor ya da kaynak kapalı.</div>';
    $('#facts').innerHTML = (BA.ekler().biliyormu || []).map(t => `<div>💡 ${esc(t)}</div>`).join('');
    const N = BA.news();
    $('#news').innerHTML = N.slice(0, 12).map(n => `<article class="art"><div class="k"><span class="au">${esc(n.source)}</span> · ${esc(BA.ago(n.time))}</div><h3>${n.link ? `<a href="${esc(n.link)}" target="_blank" rel="noopener">${esc(n.title)}</a>` : esc(n.title)}</h3></article>`).join('') || `<div class="empty">${BA.state.news ? 'Son günlerde bilim ve kültür haberi bulunamadı.' : 'Haberler yükleniyor…'}</div>`;
    const H = (BA.state.news && BA.state.news.health) || [], K = (BA.state.corpus && BA.state.corpus.kaynak) || {};
    $('#health').innerHTML = [...Object.entries(K).map(([n, v]) => `<div><span>${v.ok ? '🟢' : '🔴'} ${esc(n)}</span><span>${esc(v.not || '')}</span></div>`), ...H.map(h => `<div><span>${h.ok ? '🟢' : '🔴'} ${esc(h.name)}</span><span>${h.ok ? h.count + ' ilgili başlık' : esc(h.err || 'hata')}</span></div>`)].join('');
  }

  // ═════════ Skorlarım ═════════
  function renderStats(){
    const K = BA.kategoriler();
    $('#stats').innerHTML = `<div class="statrow"><div><b>${num(S.enIyi)}</b><small>en iyi merdiven</small></div><div><b>${S.dogru}/${S.cevap}</b><small>doğru cevap</small></div><div><b>${S.hizliEn}/10</b><small>hızlı tur rekoru</small></div></div>
      <h3 class="sec">🏅 Rozetler</h3><div class="badges">${K.map(k => { const n = S.rozet[k] || 0; return `<div class="${n >= 5 ? 'full' : ''}" style="--k:${kindColor(k)}"><i>${n >= 5 ? '👑' : kindIcon(k)}</i>${esc(k)}<b>${n} doğru</b></div>`; }).join('')}</div>
      <h3 class="sec">🗂️ Son oyunlar</h3><div class="hist">${S.gecmis.map(g => { const d = new Date(g.t); return `<div><span>${d.toLocaleDateString('tr-TR')} ${BA.two(d.getHours())}:${BA.two(d.getMinutes())} · ${g.basamak}. basamak</span><b>${num(g.puan)} puan</b></div>`; }).join('') || '<p class="hint">Henüz oyun yok. Oyna sekmesinden başla!</p>'}</div>
      <p class="hint" style="margin-top:16px">Skorlar yalnız bu cihazda saklanır. <button class="btn" data-act="reset" style="padding:6px 12px;font-size:13px">Sıfırla</button></p>`;
  }

  // ── tıklamalar ──
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]');
    if(a){
      const k = a.dataset.act;
      if(k === 'start') startGame();
      else if(k === 'home') renderHome();
      else if(k === 'next'){ G.s++; renderQ(); }
      else if(k === 'end') endGame(Number(a.dataset.earn) || 0, G && G.s === 14 && a.dataset.earn == L()[14] ? 'win' : 'lose');
      else if(k === 'quit' && G && !G.locked){ endGame(G.s ? L()[G.s - 1] : 0, 'quit'); }
      else if(k === 'spin') spin();
      else if(k === 'wheelAgain'){ wheelQ = null; renderWheel(); }
      else if(k === 'quick') quickStart();
      else if(k === 'word') newWord();
      else if(k === 'guess') guess();
      else if(k === 'letter'){ const hid = [...W.w.k].map((_, i) => i).filter(i => !W.open.has(i)); if(hid.length > 1){ W.open.add(BA.pick(hid, Math.random)); renderWord(); } }
      else if(k === 'giveup'){ W.solved = 'no'; renderWord(); }
      else if(k === 'order') newOrder();
      else if(k === 'reset'){ S = { oyun:0, enIyi:0, dogru:0, cevap:0, rozet:{}, gecmis:[], hizliEn:0, gunluk:{} }; save(); renderStats(); }
      return;
    }
    const op = e.target.closest('[data-op]');
    if(op){
      const i = +op.dataset.op;
      if(op.closest('#opsBox')) answer(i);
      else if(op.closest('#whOps')) wheelAnswer(i);
      else if(op.closest('#dailyBox')){ const q = gunlukSoru(), ok = i === q.d; markOps($('#dailyBox'), q, i); count(q, ok); S.gunluk[BA.dayKey()] = ok ? 'ok' : 'no'; save();
        $('#dailyBox').insertAdjacentHTML('beforeend', `<div class="result ${ok ? 'ok' : 'no'}"><h3>${ok ? '✅ Doğru!' : '❌ Yanlış'}</h3><p>${OWL}${esc(q.bilgi)}</p></div>`); }
      return;
    }
    const jk = e.target.closest('[data-jk]'); if(jk){ joker(jk.dataset.jk); return; }
    const tf = e.target.closest('[data-tf]'); if(tf){ quickAnswer(+tf.dataset.tf); return; }
    const od = e.target.closest('[data-ord]');
    if(od && O && !O.done){
      const i = +od.dataset.ord, p = O.pick.indexOf(i);
      if(p >= 0) O.pick.splice(p, 1); else O.pick.push(i);
      if(O.pick.length === 4){ const sorted = [...O.set].sort((a, b) => a.yil - b.yil); O.done = true; O.ok = O.pick.every((ix, k) => O.set[ix] === sorted[k]); count({ kat:'Tarih' }, O.ok); }
      renderOrder();
    }
  });
  document.addEventListener('keydown', (e) => { if(e.key === 'Enter' && e.target.id === 'wdIn') guess(); });

  // ── alt yazı ──
  let tkKey = '';
  function renderTicker(){
    const K = BA.kronoloji(), I = BA.ekler().biliyormu || [];
    const key = K.length + ':' + I.length; if(key === tkKey || !K.length) return; tkKey = key;
    let ii = 0;
    const html = K.map((k, i) => `<span><em>${esc(BA.yilLabel(k.yil))}</em><b>${esc(k.b)}</b> ${esc(k.m)}</span>` + ((i + 1) % 3 === 0 && I.length ? `<span class="ilk">💡 ${esc(I[ii++ % I.length])}</span>` : '')).join('');
    const tr = $('#track'); tr.innerHTML = html + html;
    requestAnimationFrame(() => tr.style.setProperty('--D', Math.max(60, tr.scrollWidth / 2 / 60) + 's'));
  }

  let ready = false;
  BA.onUpdate(() => {
    header(); renderTicker(); renderKesfet();
    if(!G && !ready){ if(BA.state.corpus) ready = true; renderHome(); }
    if(!wheelQ) renderWheel();
    if(!Q && !document.querySelector('#quick .over')) renderQuickHome();
  });
  setInterval(header, 20000);
})();
