// Bilgi Vitrini — "Menajer modu" yayın görünümü (FM2010) · bilgi yarışması.
// Sorular menajerlik oyununun gelen kutusuna düşen mesajlar gibi akar. Her soru açıldığında "7. SORU · 50.000 PUAN" alarmı çıkar,
// soru ve A/B/C/D şıkları teker teker iner, Soru Kartı'ndaki halka geri sayar. İzleyiciler sohbete A/B/C/D yazar;
// sürenin yarısında seyirci dağılımı açılır, zor sorularda %50 jokeri iki yanlışı siler. Süre dolunca doğru şık yanar,
// Baykuş Hoca bilgi notunu okur, sohbetten kimin bildiği yazılır. 15 soruluk merdiven: 1–5 kolay, 6–10 orta, 11–15 zor.
// Her 4 sorudan sonra ara ekran: Lig tablosu · Kategori çarkı · Hızlı tur · Tarihte bugün · Kelime · Kronolojik sıralama · Oylama ·
// Biliyor muydun? · Kronoloji · Gündem · Abone ol. Altta bilgi kronolojisi kayar; sorunun yılına en yakın olay altınla yanar.
// ?yayin=1 · ?yayin=1&sure=25 (düşünme süresi, sn) · ?yayin=1&soru=tr01 · ?yayin=1&sahne=cark
(function(){
  const qs = BA.qs;
  if(qs.get('yayin') !== '1') return;
  document.body.classList.add('yayin');
  const THINK = Math.min(60, Math.max(8, Number(qs.get('sure')) || 20));   // düşünme süresi (sn)
  const HOLD = 11;                                                          // cevap açıklandıktan sonra (bilgi notu + sohbet sonucu)
  const { esc, kindChip, kindColor, kindIcon, num, yilLabel, HARF } = BA;
  const LADDER = () => BA.merdiven(), BARAJ = () => BA.baraj();

  const CREST = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="#2e1065" stroke="#ffd23f" stroke-width="4"/><circle cx="50" cy="50" r="35" fill="none" stroke="#ffd23f55" stroke-width="2" stroke-dasharray="3 5"/><text x="50" y="71" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="62" fill="#ffd23f">?</text></svg>`;
  const OWL = `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="62" rx="30" ry="32" fill="#8a5a2b" stroke="#2a1608" stroke-width="3.5"/><ellipse cx="50" cy="70" rx="18" ry="20" fill="#e9cfa3"/><path d="M38 66q4 3 8 0M46 74q4 3 8 0M54 66q4 3 8 0" fill="none" stroke="#b08452" stroke-width="2.5" stroke-linecap="round"/><circle cx="37" cy="46" r="13" fill="#fff" stroke="#2a1608" stroke-width="3"/><circle cx="63" cy="46" r="13" fill="#fff" stroke="#2a1608" stroke-width="3"/><circle class="ow-p" cx="38" cy="47" r="6" fill="#1a1a2e"/><circle class="ow-p" cx="62" cy="47" r="6" fill="#1a1a2e"/><circle cx="40" cy="45" r="2" fill="#fff"/><circle cx="64" cy="45" r="2" fill="#fff"/><path d="M46 54l4 7 4-7z" fill="#f59e0b" stroke="#2a1608" stroke-width="2" stroke-linejoin="round"/><path d="M22 26l28-12 28 12-28 11z" fill="#1a1a2e" stroke="#2a1608" stroke-width="2"/><path d="M36 30v9q14 7 28 0v-9" fill="#1a1a2e"/><path d="M76 27v14" stroke="#ffd23f" stroke-width="3"/><circle cx="76" cy="43" r="3.5" fill="#ffd23f"/></svg>`;

  // ───────────── iskelet ─────────────
  const root = document.createElement('div');
  root.id = 'mgr';
  root.innerHTML = `
    <div class="m-cal" id="mCal"></div>
    <div class="m-nav">
      <span class="m-btn m-back">◀ Geri</span><span class="m-btn m-dim">İleri ▶</span>
      <span class="m-btn m-ico">🏠</span><span class="m-btn">Sorular ▾</span><span class="m-btn">Kategoriler ▾</span><span class="m-btn">Lig ▾</span><span class="m-btn">Jokerler ▾</span><span class="m-btn">Kronoloji ▾</span><span class="m-btn m-ico">?</span>
      <span class="m-search">🔍 <i id="mSearch"></i></span>
      <span class="m-btn m-fa">BA ▾</span>
    </div>
    <div class="m-continue" id="mContinue"><b>➜</b><span>Devam</span><i id="mContFill"></i></div>
    <div class="m-band">
      <div class="m-crest">${CREST}</div>
      <div class="m-title"><h1>Bilgi <em>Vitrini</em></h1><span id="mSub">Bilgi Yarışması · Canlı Yayın</span></div>
      <div class="m-demo" id="mDemo" hidden>DEMO · YEREL VERİ</div>
      <div class="m-right">
        <span class="m-music" aria-hidden="true"><em class="mb-note">♫</em><i></i><i></i><i></i><i></i><i></i><span class="m-sig">Mr. Anduv!</span></span>
        <span class="m-live"><i></i>CANLI</span>
        <time id="mClock">--:--</time>
      </div>
      <div class="m-tabs" id="mTabs"><span data-t="genel">🏠 Genel Bakış</span><span data-t="soru" class="on">❓ Sorular</span><span data-t="lig">🏆 Lig Tablosu</span><span data-t="cark">🎡 Çark</span><span data-t="hizli">⚡ Hızlı Tur</span><span data-t="kelime">🔤 Kelime</span><span data-t="kron">⏳ Kronoloji</span><span data-t="gundem">📰 Gündem</span></div>
    </div>
    <div class="m-sub" id="mSubTabs"></div>
    <div class="m-main" id="mMain">
      <div class="m-inbox-head"><h2 id="mInboxTitle">Gelen Kutusu</h2><span class="m-poll" id="mPoll" hidden></span><span class="m-players" id="mPlayers"></span><span class="m-btn">Filtre ▾</span></div>
      <div class="m-table">
        <div class="m-th"><span></span><span>Soru</span><span>Kategori</span><span>Zorluk</span><span>Ödül</span></div>
        <div class="m-rows" id="mRows"></div>
      </div>
      <div class="m-msg" id="mMsg"></div>
      <div class="m-ix" id="mIx" hidden></div>
    </div>
    <div class="m-goal" id="mRev" hidden></div>
    <div class="m-name" id="mName" hidden></div>
    <div class="m-ticker"><div class="m-tk-label"><i></i>⏳ BİLGİ KRONOLOJİSİ</div><div class="m-tk-win"><div class="m-tk-track" id="mTrack"></div></div><div class="m-tk-count" id="mCount"></div></div>`;
  document.body.appendChild(root);
  const $m = (s) => root.querySelector(s);

  function fit(){
    const k = Math.min(innerWidth / 1920, innerHeight / 1080);
    root.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px, ${(innerHeight - 1080 * k) / 2}px) scale(${k})`;
  }
  addEventListener('resize', fit); fit();

  // ───────────── akış sırası ─────────────
  // Soru havuzu 15'lik merdiven turlarına dizilir (her gün farklı sıra). Her 7 soruda bir bilim/kültür gündemi haberi araya girer.
  let list = [], idx = 0, step = 0, seen = new Set(), lastKey = '', asked = 0;
  function rebuild(){
    const P = BA.havuz(), N = BA.news().slice(0, 5);
    if(!P.length) return;
    const key = P.map(q => q.id).join() + '|' + N.map(n => n.id).join();
    if(key === lastKey) return;
    lastKey = key;
    const Q = BA.siraliTurlar('yayin' + BA.dayKey(), P);
    const items = Q.map(q => ({ type:'soru', id:q.id, q }));
    N.forEach((nw, i) => { const at = Math.min(items.length, (i + 1) * 7 + 3); items.splice(at, 0, { type:'news', id:'n:' + nw.id, n:nw }); });
    const prev = list[idx] && list[idx].id;
    const keepSeen = list.filter(x => seen.has(x.id) && x.type === 'soru').map(x => x.id);
    list = items;
    if(prev){ // daha önce sorulanları başa al ki merdiven numaraları bozulmasın
      const head = keepSeen.map(id => list.find(x => x.id === id)).filter(Boolean);
      list = [...head, ...list.filter(x => !head.includes(x))];
    }
    if(!prev){
      const w = qs.get('soru') ? list.findIndex(x => x.id === qs.get('soru')) : -1;
      if(w > 0){ const [it] = list.splice(w, 1); list.unshift(it); }
      idx = 0; return;
    }
    const at = list.findIndex(x => x.id === prev);
    idx = at > 0 ? at : 0;
  }
  // merdiven basamağı: listedeki konumuna göre (önceki soru sayısı mod 15)
  const slotOf = (i) => { let n = 0; for(let k = 0; k < i; k++) if(list[k].type === 'soru') n++; return n; };
  const kindOf = (x) => x.type === 'news' ? 'Gündem' : x.q.kat;
  const sideOf = (x) => x.q.en ? '🌐 World Quiz' : x.q.etiket ? x.q.etiket : 'Soru bankası';

  // ───────────── takvim şeridi ─────────────
  let calPage = 0;
  setInterval(() => { calPage++; renderCal(); }, 8000);
  function renderCal(){
    const n = BA.ist(), clock = `${BA.two(n.getHours())}:${BA.two(n.getMinutes())}`, L = BA.state.canli || {};
    const cur = list[idx], s = cur && cur.type === 'soru' ? slotOf(idx) % 15 + 1 : 0;
    const cells = [`<div class="m-day today"><span>📅</span><b>${n.getDate()} ${BA.MONTHS[n.getMonth()]} ${BA.DAYS[n.getDay()]}</b><span class="m-sess calm">❓ ${s ? s + '/15' : 'ARA'}</span><time>${clock}</time></div>`];
    if(calPage % 2 === 1 && list.length > 1){
      let k = 0;
      for(let j = 1; j < list.length && k < 4; j++){
        const x = list[(idx + j) % list.length]; if(x.type !== 'soru') continue; k++;
        cells.push(`<div class="m-day m-mk"><small>Sırada · ${k}</small><span><em style="color:${kindColor(x.q.kat)}">${kindIcon(x.q.kat)}</em><b class="m-mk-t">${esc(x.q.kat)}</b><em>${BA.yildiz(x.q.z)}</em></span></div>`);
      }
    } else {
      const lig = L.lig || [], son = L.son, TB = BA.tarihteBugun();
      const isabet = son && son.katilim ? `%${Math.round(son.bilenSayi / son.katilim * 100)}` : '—';
      cells.push(`<div class="m-day m-mk"><small>Bugün sorulan</small><span><b>❓ ${asked}</b><em>/ ${BA.havuz().length} soru</em></span></div>`);
      cells.push(`<div class="m-day m-mk"><small>Son sorunun isabeti</small><span><b>🎯 ${isabet}</b><em>${son ? son.katilim + ' cevap' : ''}</em></span></div>`);
      cells.push(`<div class="m-day m-mk"><small>Günün lideri</small><span><b>👑 ${lig[0] ? esc(lig[0].ad) : 'Sen ol!'}</b><em>${lig[0] ? num(lig[0].puan) : ''}</em></span></div>`);
      cells.push(`<div class="m-day m-mk"><small>Tarihte bugün</small><span><b>📌 ${TB.items.length ? esc(yilLabel(TB.items[0].yil)) + ' · ' + esc(TB.items[0].metin.replace(/^DEMO · /, '').slice(0, 40)) : esc(TB.gun)}</b></span></div>`);
    }
    $m('#mCal').innerHTML = cells.join('') + `<div class="m-day m-arrows">${[0, 1].map(i => i === calPage % 2 ? '●' : '○').join(' ')}</div>`;
    $m('#mClock').textContent = clock;
    $m('#mSub').textContent = `Bilgi Yarışması · ${n.getDate()} ${BA.MONTHS_LONG[n.getMonth()]} ${BA.DAYS_LONG[n.getDay()]}`;
  }

  function renderSubTabs(){
    const K = [...BA.kategoriler(), 'Tarihte Bugün', 'English', 'Gündem'];
    const c = BA.state.corpus, lc = (c && c.liveCount) || {};
    const note = !c ? (BA.state.corpusError ? 'Sunucuya ulaşılamıyor…' : 'Sorular yükleniyor…') : c.demo ? 'DEMO · yerel soru bankası' : `Havuz: ${BA.havuz().length} soru · Vikipedi ${lc.bugun || 0} · Wikidata ${lc.wikidata || 0} · OpenTDB ${lc.ingilizce || 0}`;
    const k = list[idx] ? kindOf(list[idx]) : '';
    $m('#mSubTabs').innerHTML = `<span data-k="" class="${k ? '' : 'on'}">Gelen Kutusu</span>` + K.map(x => `<span data-k="${esc(x)}" class="${x === k ? 'on' : ''}" style="--k:${kindColor(x)}">${kindIcon(x)} ${esc(x)}</span>`).join('') + `<span class="m-note ${c ? '' : 'stale'}">${esc(note)}</span>`;
    $m('#mDemo').hidden = !(c && c.demo);
  }

  // ───────────── gelen kutusu ─────────────
  function renderInbox(){
    const unread = list.filter(d => !seen.has(d.id)).length, nQ = list.filter(x => x.type === 'soru').length, nN = list.length - nQ;
    $m('#mInboxTitle').innerHTML = list.length ? `Gelen Kutusu: <b>${nQ}</b> soru${nN ? `, <b>${nN}</b> haber` : ''} · <b class="m-unread">${unread}</b> okunmamış` : 'Gelen Kutusu';
    if(!list.length){ $m('#mRows').innerHTML = ''; return; }
    const start = Math.max(0, Math.min(idx - 1, list.length - 3));
    $m('#mRows').innerHTML = list.slice(start, start + 3).map((x, i) => {
      const j = start + i, cur = j === idx, unr = !seen.has(x.id) && !cur;
      if(x.type === 'news') return `<div class="m-row ${cur ? 'cur' : ''} ${unr ? 'unread' : ''}"><span class="m-env">${unr ? '✉️' : '📨'}</span><span class="m-h">${esc(x.n.title)}</span><span>${kindChip('Gündem', 'm-kind')}</span><span>${esc(x.n.source)}</span><span>${esc(BA.ago(x.n.time))}</span></div>`;
      const s = slotOf(j) % 15, prize = LADDER()[s];
      const title = cur || seen.has(x.id) ? x.q.soru : `🔒 ${s + 1}. soru · ${x.q.kat}${x.q.etiket ? ' · ' + x.q.etiket : ''}`;
      return `<div class="m-row ${cur ? 'cur' : ''} ${unr ? 'unread' : ''}"><span class="m-env">${unr ? '✉️' : cur ? '❓' : '📨'}${x.secim ? '<i class="m-dot"></i>' : ''}</span><span class="m-h">${esc(title)}</span><span>${kindChip(x.q.kat, 'm-kind')}</span><span><b class="m-stars">${BA.yildiz(x.q.z)}</b> ${esc(sideOf(x))}</span><span><b>${s + 1}.</b> ${num(prize)} puan</span></div>`;
    }).join('');
    renderSubTabs();
  }

  // ───────────── Soru Kartı (FM'deki oyuncu kartı yerine) ─────────────
  const RING = 2 * Math.PI * 54;
  function soruCard(x, s){
    const q = x.q, L = LADDER(), B = BARAJ(), garanti = B.filter(b => b <= s).pop();
    return `<aside class="m-card">
      <div class="m-card-name">❓ Soru Kartı <small>Tur ${Math.floor(slotOf(idx) / 15) + 1} · ${esc(q.kat)}</small><span class="m-jk"><i id="jk50">50:50</i><i id="jkSey">📊</i></span></div>
      <div class="m-card-art">
        <div class="m-ring" id="mRing"><svg viewBox="0 0 128 128"><circle cx="64" cy="64" r="54" class="rg-bg"/><circle cx="64" cy="64" r="54" class="rg-fg" id="mRingFg" style="stroke-dasharray:${RING};stroke-dashoffset:0"/></svg><b id="mRingN">${THINK}</b><small id="mRingL">saniye</small></div>
        <div class="m-aud" id="mAud"><div class="au-h">📊 Seyirci <em id="mAudN"></em></div><div class="au-b">${HARF.map((h, i) => `<span><i style="height:0%" id="mAu${i}"></i><em id="mAuP${i}">–</em><b>${h}</b></span>`).join('')}</div><div class="au-lock">Sürenin yarısında açılır</div></div>
      </div>
      <div class="m-card-price"><strong>Soru ${s + 1} / 15</strong><span class="m-chip" style="--c:${B.includes(s + 1) ? '#b7791f' : s === 14 ? '#7c3aed' : '#1f4fa0'}">${num(L[s])} puan${B.includes(s + 1) ? ' · BARAJ' : ''}</span></div>
      <div class="sr">${L.map((v, i) => `<span class="${i === s ? 'on' : i < s ? 'done' : ''} ${B.includes(i + 1) ? 'bj' : ''}" title="${num(v)}">${i + 1}</span>`).join('')}</div>
      <dl><dt>Kategori</dt><dd>${kindIcon(q.kat)} ${esc(q.kat)}${q.etiket ? ' · ' + esc(q.etiket) : ''}</dd>
        <dt>Zorluk</dt><dd><b class="m-stars">${BA.yildiz(q.z)}</b> ${['', 'kolay', 'orta', 'zor'][q.z]}</dd>
        <dt>Garanti</dt><dd>${garanti ? `${num(L[garanti - 1])} puan <small>(${garanti}. baraj)</small>` : '— <small>ilk baraj 5. soruda</small>'}</dd>
        <dt>Dönem</dt><dd>${q.yil != null ? `${esc(yilLabel(q.yil))} <small>· ${esc(BA.yilOnce(q.yil))}</small>` : '<small>zamansız bilgi</small>'}</dd>
        <dt>Sohbet</dt><dd id="mChat">👥 <small>cevaplar bekleniyor</small></dd>
        <dt>Kaynak</dt><dd><small>${esc(q.kaynak)}</small></dd></dl>
    </aside>`;
  }
  function newsCard(){
    const N = BA.news().slice(0, 6);
    return `<aside class="m-card"><div class="m-card-name">📰 Gündem <small>bilim · keşif · kültür</small></div><div class="m-mini">${N.map(n => `<div class="mm"><span class="st">${esc(BA.ago(n.time))}</span><span class="t">${esc(n.title)}</span></div>`).join('') || '<p class="mm-empty">Haber bekleniyor…</p>'}</div></aside>`;
  }

  // ───────────── soru paneli: soru → şıklar → geri sayım → seyirci → joker → süre doldu → cevap ─────────────
  let T = [], tick = null, cur = null;   // cur: oynayan sorunun zamanlaması
  function clearT(){ T.forEach(clearTimeout); T = []; clearInterval(tick); tick = null; }
  const at = (secs, fn) => T.push(setTimeout(fn, secs * 1000));
  function plan(q){
    const read = Math.min(6.5, 1.6 + q.soru.length / 34);
    const think = THINK + (q.z === 3 ? 5 : 0) + (q.en || q.kat === 'Tarihte Bugün' ? 5 : 0);
    return { read, opts:read + .4, think, start:read + .4 + 4 * .75 + .3 };
  }
  function msgSecs(x){ if(x.type === 'news') return 18; const p = plan(x.q); return .6 + p.start + p.think + 2.4 + HOLD; }
  function bubble(html, cls = ''){ const b = $m('#mBubble'); if(!b) return; b.className = 'm-bubble ' + cls; b.innerHTML = html; void b.offsetWidth; b.classList.add('pop'); }
  function renderMsg(delay = 0){
    clearT();
    const x = list[idx];
    if(!x){
      $m('#mMsg').innerHTML = `<div class="m-empty">Soru bankası açılıyor…<div class="m-coach"><div class="m-coach-face">${OWL}</div><div class="m-bubble">${BA.state.corpusError ? 'Sunucuya ulaşılamadı: <b>start.command</b> çalışıyor mu?' : 'Baykuş Hoca soruları diziyor…'}</div></div></div>`;
      return;
    }
    seen.add(x.id);
    if(x.type === 'news'){
      const n = x.n, fresh = Date.now() / 1000 - n.time < 2 * 86400;
      typeSearch(n.key || 'bilim');
      $m('#mMsg').innerHTML = `<article class="m-article">
        <div class="m-kick">${kindChip('Gündem', 'm-kind')}${fresh ? '<i class="m-new">🆕 GÜNDEMDE</i>' : ''}<span class="m-author">${esc(n.source)}</span><span>· ${esc(BA.ago(n.time))}</span></div>
        <h2 class="m-h2-2">${esc(n.title)}</h2>
        ${n.summary ? `<p>${esc(n.summary)}</p>` : ''}
        <div class="m-coach"><div class="m-coach-face">${OWL}</div><div class="m-bubble" id="mBubble">Ara haber! Bilim ve kültür dünyasından yeni bir gelişme. <b>Belki bir gün soru olur…</b></div></div>
        <div class="m-src">Kaynak: <b>${esc(n.source)}</b>${n.link ? ' · Haberin tamamı kaynağın sitesinde' : ''}</div>
      </article>${newsCard()}`;
      return;
    }
    const q = x.q, s = slotOf(idx) % 15, p = plan(q), D = delay + .6;
    cur = { x, q, s, no:null, locked:null, done:false };
    typeSearch(`${q.kat.toLocaleLowerCase('tr')} · ${BA.yildiz(q.z)}`);
    if(q.yil != null) markNow(q.yil);
    const long = q.soru.length > 150 ? 'q-xl' : q.soru.length > 95 ? 'q-l' : '';
    const S = BA.ekler().sunucu || {}, think = S.dusun || ['Düşünme zamanı! Cevabını sohbete yaz: <b>!A !B !C !D</b>'];
    $m('#mMsg').innerHTML = `<article class="m-article m-quiz">
        <div class="m-kick">${x.secim ? `<i class="m-new">${esc(x.secim)}</i>` : ''}${kindChip(q.kat, 'm-kind')}<span class="m-author">${s + 1}. soru</span><span>· ${num(LADDER()[s])} puan</span><span>· ${BA.yildiz(q.z)}</span>${q.etiket ? `<span>· ${esc(q.etiket)}</span>` : ''}${q.en ? '<i class="m-en">🌐 ENGLISH ROUND</i>' : ''}</div>
        <div class="m-q ${long}" style="--d:${D}s">${q.ek ? `<div class="m-ek">${q.ek}</div>` : ''}<h2>${esc(q.soru)}</h2></div>
        <div class="m-ops" id="mOps">${q.secenekler.map((o, i) => `<div class="op" data-i="${i}" style="--d:${(D + p.opts + i * .75).toFixed(2)}s"><b>${HARF[i]}</b><span>${esc(o)}</span><em class="op-p"></em></div>`).join('')}</div>
        <div class="m-coach"><div class="m-coach-face">${OWL}</div><div class="m-bubble" id="mBubble">${q.en ? '<b>World Quiz!</b> İngilizce tur: soruyu oku, cevabı sohbete yaz: <b>!A !B !C !D</b>' : BA.pick(think, Math.random)}</div></div>
        <div class="m-src" id="mSrc">Cevabını sohbete yaz: <span class="m-key">A</span> <span class="m-key">B</span> <span class="m-key">C</span> <span class="m-key">D</span> · ilk doğru cevaba <b>+5 bonus</b> · lig tablosu her gün sıfırlanır</div>
      </article>${soruCard(x, s)}`;
    // sohbete soruyu aç (şıklar görünmeye başlayınca); süre = şıklar + düşünme
    at(D + p.opts, () => { BA.post('/api/aktif', { id:q.id, dogru:q.d, z:q.z, kat:q.kat, sure:(p.start - p.opts) + p.think }).then(r => { if(cur && cur.q === q && r && r.no) cur.no = r.no; }); });
    at(D + p.start, () => startRing(p.think));
    at(D + p.start + p.think * .5, () => { const a = $m('#mAud'); if(a){ a.classList.add('on'); $m('#jkSey').classList.add('used'); paintAudience(); } });
    if(q.z === 3 || s >= 10) at(D + p.start + p.think * .66, () => fifty(q));
    at(D + p.start + p.think, () => timeUp(q));
    at(D + p.start + p.think + 2.4, () => reveal(q));
  }
  function startRing(secs){
    const fg = $m('#mRingFg'), n = $m('#mRingN'); if(!fg) return;
    fg.style.transition = `stroke-dashoffset ${secs}s linear`; void fg.offsetWidth; fg.style.strokeDashoffset = RING;
    const t0 = Date.now();
    clearInterval(tick);
    tick = setInterval(() => {
      const left = Math.max(0, Math.ceil(secs - (Date.now() - t0) / 1000));
      if(n) n.textContent = left;
      const r = $m('#mRing'); if(r) r.classList.toggle('hot', left <= 5 && left > 0);
      if(left <= 0) clearInterval(tick);
    }, 200);
  }
  function fifty(q){
    const r = BA.rng(q.id + 'fifty'), wrong = BA.shuffle([0, 1, 2, 3].filter(i => i !== q.d), r).slice(0, 2);
    wrong.forEach(i => { const el = $m(`.op[data-i="${i}"]`); if(el) el.classList.add('gone'); });
    const j = $m('#jk50'); if(j) j.classList.add('used');
    bubble(`<b>%50 JOKERİ!</b> ${esc((BA.ekler().sunucu || {}).joker || 'İki yanlış şık gitti.')}`, 'jk');
  }
  function timeUp(q){
    const r = $m('#mRing'); if(r){ r.classList.remove('hot'); r.classList.add('up'); }
    const n = $m('#mRingN'); if(n) n.textContent = '0';
    const L = $m('#mRingL'); if(L) L.textContent = 'süre doldu';
    $m('#mOps') && $m('#mOps').classList.add('lock');
    // seyircinin çoğunluğu turuncu "kilitli" şık olur (Son cevabınız mı?)
    const C = BA.state.canli && BA.state.canli.soru, dag = C && cur && C.no === cur.no ? C.dagilim : null;
    if(dag && dag.some(v => v > 0)){ const m = dag.indexOf(Math.max(...dag)); const el = $m(`.op[data-i="${m}"]`); if(el && !el.classList.contains('gone')){ el.classList.add('pick'); cur.locked = m; } }
    bubble(`<b>Süre doldu!</b> ${cur && cur.locked != null ? `Seyircinin çoğunluğu <b>${HARF[cur.locked]}</b> dedi. ` : ''}${esc((BA.ekler().sunucu || {}).sure || 'Cevaplar kilitlendi…')}`);
  }
  function reveal(q){
    if(!cur || cur.q !== q) return;
    cur.done = true;
    root.querySelectorAll('.op').forEach(el => { const i = +el.dataset.i; el.classList.add(i === q.d ? 'ok' : 'no'); });
    const r = $m('#mRing'); if(r){ r.classList.remove('up'); r.classList.add('done'); }
    const n = $m('#mRingN'); if(n) n.textContent = HARF[q.d];
    const L = $m('#mRingL'); if(L) L.textContent = 'doğru cevap';
    const won = cur.locked == null ? '' : cur.locked === q.d ? '🎉 Seyirci bildi! ' : '😮 Seyirci yanıldı! ';
    bubble(`<b>${won}Doğru cevap ${HARF[q.d]}: ${esc(q.secenekler[q.d])}.</b> ${esc(q.bilgi)}`, 'ans');
    const card = $m('.m-card'); if(card) card.classList.add('solved');
    paintAudience(true);
  }
  // seyirci dağılımı + sohbet satırı (canlı)
  function paintAudience(force){
    if(!cur) return;
    const L = BA.state.canli || {}, C = L.soru;
    const mine = C && cur.no && C.no === cur.no;
    const dag = mine ? C.dagilim : [0, 0, 0, 0], tot = dag.reduce((a, b) => a + b, 0);
    const chat = $m('#mChat');
    if(chat) chat.innerHTML = mine ? `👥 ${tot} cevap` + (L.oyuncu ? ` <small>· ${L.oyuncu} yarışmacı</small>` : '') : '👥 <small>cevaplar bekleniyor</small>';
    const a = $m('#mAud');
    if(a && (a.classList.contains('on') || force)){
      a.classList.add('on');
      $m('#mAudN').textContent = tot ? `${tot} oy` : 'henüz oy yok';
      dag.forEach((v, i) => { const pc = tot ? Math.round(v / tot * 100) : 0; const b = $m('#mAu' + i), e = $m('#mAuP' + i); if(b) b.style.height = pc + '%'; if(e) e.textContent = tot ? '%' + pc : '–'; });
      root.querySelectorAll('.op').forEach(el => { const i = +el.dataset.i, e = el.querySelector('.op-p'); if(e) e.textContent = tot ? '%' + Math.round(dag[i] / tot * 100) : ''; });
    }
    // sunucu puanladıysa: kimler bildi
    const son = L.son;
    if(son && cur.done && son.no === cur.no && !cur.scored){
      cur.scored = true;
      const src = $m('#mSrc');
      if(src) src.innerHTML = son.katilim ? `Sohbet: <b>${son.katilim}</b> cevap · <b>${son.bilenSayi}</b> doğru (%${Math.round(son.bilenSayi / son.katilim * 100)})${son.ilk ? ` · 🥇 ilk doğru: <b>${esc(son.ilk)}</b>` : ''}${son.bilen.length > 1 ? ` · bilenler: ${son.bilen.slice(1, 7).map(esc).join(', ')}${son.bilenSayi > 7 ? '…' : ''}` : ''}` : 'Bu soruya sohbetten cevap gelmedi. Sıradaki soruda sen yaz: <span class="m-key">A</span> <span class="m-key">B</span> <span class="m-key">C</span> <span class="m-key">D</span>';
      if(src) src.classList.add('done');
      if(son.ilk) toast(`<small>🥇 İlk doğru cevap</small><b>${esc(son.ilk)}</b><em>${son.bilenSayi} kişi bildi · lig tablosu güncellendi</em>`);
    }
  }
  let typeT = null;
  function typeSearch(txt){
    clearInterval(typeT); const el = $m('#mSearch'); let i = 0; el.textContent = '';
    typeT = setInterval(() => { el.textContent = txt.slice(0, ++i); if(i >= txt.length) clearInterval(typeT); }, 80);
  }

  // ───────────── alarm: "7. SORU · 50.000 PUAN" (Futbol'daki GOL alarmının karşılığı) ─────────────
  function revelation(x){
    if(!x) return 0;
    const el = $m('#mRev');
    if(x.type === 'news'){
      if(Date.now() / 1000 - x.n.time > 2 * 86400) return 0;
      el.innerHTML = `<div class="gl rev dig"><div class="rev-cu">📰 · · · BİLİM · KEŞİF · KÜLTÜR · · ·</div><div class="gl-word">GÜNDEMDE!</div>
        <div class="gl-body">${kindChip('Gündem', 'gl-kind')}<b class="gl-t">${esc(x.n.title)}</b></div><div class="gl-who">${esc(x.n.source)} · ${esc(BA.ago(x.n.time))}</div></div>`;
    } else {
      const s = slotOf(idx) % 15, q = x.q, B = BARAJ().includes(s + 1), M = s === 14;
      const word = x.secim ? x.secim : M ? '🏆 BÜYÜK ÖDÜL SORUSU!' : B ? `🛡️ ${s + 1}. SORU · BARAJ!` : s === 0 ? '🎬 YENİ TUR BAŞLIYOR!' : `❓ ${s + 1}. SORU`;
      el.innerHTML = `<div class="gl rev ${M ? 'big' : B ? 'bj' : ''}"><div class="rev-cu">${LADDER().slice(Math.max(0, s - 2), s + 3).map((v, i) => `<span class="${Math.max(0, s - 2) + i === s ? 'on' : ''}">${num(v)}</span>`).join('')}</div><div class="gl-word">${esc(word)}</div>
        <div class="gl-body">${kindChip(q.kat, 'gl-kind')}<b class="gl-t">${num(LADDER()[s])} PUAN · ${BA.yildiz(q.z)}</b></div>
        <div class="gl-who">${q.en ? '🌐 English round · ' : ''}${esc(q.etiket || q.kat)} · Sohbete A / B / C / D yazmaya hazırlan!</div></div>`;
    }
    el.hidden = false;
    el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
    setTimeout(() => { el.hidden = true; }, 3600);
    return 2.6;
  }

  // ───────────── kronoloji alt yazısı ─────────────
  let trackKey = '';
  function renderTicker(){
    const K = BA.kronoloji(), I = BA.ekler().biliyormu || [];
    const c = list[idx];
    $m('#mCount').innerHTML = c && c.type === 'soru' ? `<i class="dot"></i>${slotOf(idx) % 15 + 1}/15 · ${num(LADDER()[slotOf(idx) % 15])}` : `❓ ${BA.havuz().length} SORU`;
    if(!K.length){ $m('#mTrack').innerHTML = `<span class="m-tk-item">${BA.state.corpus ? 'Kronoloji bulunamadı' : 'Kronoloji yükleniyor…'}</span>`; trackKey = ''; return; }
    const key = K.map(k => k.yil).join() + I.length;
    if(key === trackKey) return;
    trackKey = key;
    let ii = 0;
    const html = K.map((k, i) => `<span class="m-tk-item" data-y="${k.yil}"><em>${esc(yilLabel(k.yil))}</em><b>${esc(k.b)}</b><span>${esc(k.m)}</span></span>` + ((i + 1) % 3 === 0 && I.length ? `<span class="m-tk-ilk">💡 ${esc(I[ii++ % I.length])}</span>` : '')).join('');
    const tr = $m('#mTrack');
    tr.innerHTML = html + html;
    requestAnimationFrame(() => tr.style.setProperty('--D', Math.max(60, tr.scrollWidth / 2 / 105) + 's'));
  }
  function markNow(y){
    const k = BA.enYakin(y);
    root.querySelectorAll('#mTrack [data-y]').forEach(el => el.classList.toggle('is-now', !!k && Number(el.dataset.y) === k.yil));
  }

  // ───────────── ara ekranlar ─────────────
  const SCENES = ['lig', 'cark', 'hizli', 'bugun', 'kelime', 'siralama', 'oylama', 'biliyor', 'lig', 'kronoloji', 'cark', 'hizli', 'gundem', 'kelime', 'siralama', 'abone'];
  const SCENE_SECS = { lig:24, cark:17, hizli:40, bugun:24, kelime:30, siralama:28, oylama:26, biliyor:26, kronoloji:26, gundem:22, abone:18 };
  let sceneIdx = 0, ixTimer = null, curScene = '', sceneN = 0;
  function proc(title, sub, body, tab, secs){
    setTab(tab);
    return `<div class="m-proc" style="--T:${secs || 22}s"><div class="m-proc-bar">İşleniyor… <i><b></b></i><span>${esc(sub)}</span></div>
      <div class="m-proc-box"><h3>${title}<small>Bilgi Vitrini · canlı bilgi yarışması</small></h3><div class="m-proc-body">${body}</div></div></div>`;
  }
  // sıradaki soruyu belli bir kategoriden seç (çark / oylama)
  function forceKat(kat, label){
    let j = idx + 1, best = -1;
    const want = BA.hedefZ(slotOf(Math.min(idx + 1, list.length - 1)) % 15);
    for(let k = idx + 1; k < list.length; k++){ const x = list[k]; if(x.type === 'soru' && x.q.kat === kat && !seen.has(x.id)){ if(best < 0) best = k; if(x.q.z === want){ best = k; break; } } }
    if(best < 0) return false;
    const [it] = list.splice(best, 1); it.secim = label;
    while(list[j] && list[j].type === 'news') j++;
    list.splice(Math.min(j, list.length), 0, it);
    return true;
  }
  function pollOptions(){
    const K = BA.kategoriler(), r = BA.rng('poll' + Date.now());
    const next = list.slice(idx + 1).find(x => x.type === 'soru');
    return BA.shuffle(K.filter(k => !next || k !== next.q.kat), r).slice(0, 3);
  }
  function pollHTML(P){
    if(!P) return '';
    const tot = P.oy.reduce((a, b) => a + b, 0) || 0;
    return P.secenekler.map((k, i) => { const pc = tot ? Math.round(P.oy[i] / tot * 100) : 0; return `<div class="pl-o ${P.kazanan === i ? 'win' : ''}" style="--i:${i};--k:${kindColor(k)}"><b class="pl-k">!${i + 1}</b><span class="pl-t">${kindIcon(k)} ${esc(k)}</span><span class="pl-b"><i style="width:${pc}%"></i></span><em>${P.oy[i]} oy · %${pc}</em></div>`; }).join('');
  }
  const ERAS = [[-9600, -3200, 'Tarih öncesi', '#5d6b72'], [-3200, 476, 'İlk Çağ', '#a16207'], [476, 1453, 'Orta Çağ', '#7c3aed'], [1453, 1789, 'Yeni Çağ', '#1f6fd1'], [1789, 2026, 'Yakın Çağ', '#c8102e']];
  const KX = [[-9600, 0], [-3200, 9], [-500, 22], [476, 33], [1453, 50], [1789, 63], [1900, 76], [2026, 100]];
  function kx(y){ for(let i = 1; i < KX.length; i++){ const [y0, x0] = KX[i - 1], [y1, x1] = KX[i]; if(y <= y1) return x0 + (Math.max(y, y0) - y0) / (y1 - y0) * (x1 - x0); } return 100; }
  function scene(name){
    const E = BA.ekler(), r = BA.rng(name + BA.dayKey() + sceneN++);
    curScene = name;
    const SS = SCENE_SECS[name] || 22;
    if(name === 'lig'){
      const L = BA.state.canli || {}, lig = L.lig || [], demo = !lig.length;
      const rows = demo ? ['Ayşe', 'Mehmet', 'Zeynep', 'Can', 'Elif'].map((ad, i) => ({ ad, puan:120 - i * 20, cevap:8, dogru:6 - i, seri:3 - Math.min(i, 3), form:[1, 1, 0, 1, 1], ornek:true })) : lig.slice(0, 10);
      const son = L.son, tur = slotOf(idx) % 15 === 0 && asked > 0;
      const form = (f) => (f || []).map(v => `<i class="${v ? 'w' : 'l'}">${v ? 'D' : 'Y'}</i>`).join('');
      return proc(tur ? '🏁 Tur bitti! · Günün Lig Tablosu' : '🏆 Günün Lig Tablosu · sohbetin en bilgilileri', 'Puanlar hesaplanıyor', `<div class="lt">
        <div class="lt-t"><div class="lt-h"><span>#</span><span>Yarışmacı</span><span>O</span><span>D</span><span>%</span><span>Seri</span><span>Form</span><span>Puan</span></div>
          ${rows.map((p, i) => `<div class="lt-r ${i < 3 ? 'top' : ''}" style="--i:${i}"><span class="lt-n">${i + 1}</span><span class="lt-a">${['👑 ', '🥈 ', '🥉 '][i] || ''}${esc(p.ad)}${p.ornek ? ' <small>örnek</small>' : ''}</span><span>${p.cevap}</span><span>${p.dogru}</span><span>${p.cevap ? Math.round(p.dogru / p.cevap * 100) : 0}</span><span>${p.seri ? '🔥' + p.seri : '–'}</span><span class="lt-f">${form(p.form)}</span><b>${num(p.puan)}</b></div>`).join('')}</div>
        <div class="lt-s"><div class="lt-crown">👑</div><h4>${demo ? 'Liderlik koltuğu boş!' : esc(rows[0].ad)}</h4><p>${demo ? 'Sohbete <b>A, B, C ya da D</b> yaz, ilk puanını al, tabloya gir.' : `${num(rows[0].puan)} puan · ${rows[0].dogru} doğru${rows[0].seri ? ` · ${rows[0].seri} seri` : ''}`}</p>
          <dl><dt>Bugün yarışan</dt><dd>${L.oyuncu || 0}</dd><dt>Son soru</dt><dd>${son && son.katilim ? `${son.bilenSayi}/${son.katilim} doğru` : '—'}</dd><dt>İlk doğru</dt><dd>${son && son.ilk ? '🥇 ' + esc(son.ilk) : '—'}</dd><dt>Puanlama</dt><dd>kolay 10 · orta 20 · zor 30</dd><dt>Bonus</dt><dd>ilk doğru +5 · seri +2</dd></dl>
          <small>Tablo her gece sıfırlanır. ${demo ? 'Aşağıdakiler örnektir.' : ''}</small></div></div>`, 'lig', SS);
    }
    if(name === 'cark'){
      const K = BA.kategoriler(); if(K.length < 3) return scene('hizli');
      const seg = 360 / K.length, win = Math.floor(r() * K.length), rot = 360 * 6 + (360 - (win * seg + seg / 2));
      const R = 190, cx = 200, cy = 200, pt = (a, rr = R) => [cx + rr * Math.sin(a * Math.PI / 180), cy - rr * Math.cos(a * Math.PI / 180)];
      const slices = K.map((k, i) => { const [x1, y1] = pt(i * seg), [x2, y2] = pt((i + 1) * seg), [tx, ty] = pt(i * seg + seg / 2, 128);
        return `<path d="M${cx} ${cy}L${x1.toFixed(1)} ${y1.toFixed(1)}A${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}Z" fill="${kindColor(k)}" stroke="#fff" stroke-width="3"/><g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${i * seg + seg / 2})"><text class="ck-i" y="-6">${kindIcon(k)}</text><text class="ck-t" y="22">${esc(k)}</text></g>`; }).join('');
      const ok = forceKat(K[win], `🎡 ÇARK SEÇTİ: ${K[win].toLocaleUpperCase('tr')}`);
      setTimeout(() => { const w = $m('#ckW'); if(w) w.style.transform = `rotate(${rot}deg)`; }, 700);
      return proc('🎡 Kategori Çarkı · sıradaki soru nereden gelecek?', 'Çark dönüyor', `<div class="ck">
        <div class="ck-wrap"><div class="ck-pin">▼</div><svg viewBox="0 0 400 400" class="ck-w" id="ckW">${slices}<circle cx="200" cy="200" r="34" fill="#1c2a44" stroke="#ffd23f" stroke-width="5"/><text x="200" y="214" text-anchor="middle" class="ck-q">?</text></svg></div>
        <div class="ck-side"><div class="ck-res" style="--k:${kindColor(K[win])}"><small>ÇARKIN SEÇİMİ</small><b>${kindIcon(K[win])} ${esc(K[win])}</b><em>${ok ? 'Sıradaki soru bu kategoriden!' : 'Bu kategoride bugün soru kalmadı'}</em></div>
          <div class="ck-list">${K.map(k => `<span style="--k:${kindColor(k)}" class="${k === K[win] ? 'on' : ''}">${kindIcon(k)} ${esc(k)} <em>${BA.havuz().filter(q => q.kat === k).length}</em></span>`).join('')}</div></div></div>`, 'cark', SS);
    }
    if(name === 'hizli'){
      const F = BA.shuffle(E.dogruyanlis || [], r).slice(0, 5); if(F.length < 3) return scene('kelime');
      const W = 7.4;
      return proc('⚡ Hızlı Tur · Doğru mu, Yanlış mı?', 'Her ifadeye 5 saniye', `<div class="hz">${F.map((f, i) => `<div class="hz-r" style="--a:${(.4 + i * W).toFixed(1)}s;--v:${(.4 + i * W + 4.8).toFixed(1)}s"><span class="hz-n">${i + 1}</span><b>${esc(f.ifade)}</b><i class="hz-bar"><u></u></i><span class="hz-v ${f.dogru ? 'd' : 'y'}">${f.dogru ? '✅ DOĞRU' : '❌ YANLIŞ'}</span><small>${esc(f.not)}</small></div>`).join('')}
</div>`, 'hizli', SS);
    }
    if(name === 'kelime'){
      const Kl = E.kelimeler || []; if(!Kl.length) return scene('siralama');
      const w = BA.pick(Kl, r), letters = [...w.k], n = letters.length;
      const order = BA.shuffle(letters.map((_, i) => i), r), show = Math.max(1, n - 2), ann = 23;
      const when = {}; order.slice(0, show).forEach((li, k) => { when[li] = 5 + k * Math.min(3, 15 / show); });
      return proc('🔤 Kelime Tahmini · harfler tek tek açılıyor', 'Harfler geliyor', `<div class="kl-g">
        <div class="kl-def"><small>TANIM · ${n} harf</small><b>${esc(w.t)}</b></div>
        <div class="kl-boxes" style="--n:${n}">${letters.map((ch, i) => `<span style="--d:${(when[i] ?? ann).toFixed(1)}s" class="${when[i] == null ? 'last' : ''}"><b>${esc(ch)}</b></span>`).join('')}</div>
        <div class="kl-how">Harfler açıldıkça kelimeyi tahmin et, sohbete yaz! <em style="--d:${ann}s">Cevap: <b>${esc(w.k)}</b></em></div>
        <small class="kl-src">Tanımlar Türkçe sözlük anlamlarına göre bu yayın için yazıldı.</small></div>`, 'kelime', SS);
    }
    if(name === 'siralama'){
      const K = BA.kronoloji(); if(K.length < 8) return scene('biliyor');
      let set = [];
      for(let g = 0; g < 30 && set.length < 4; g++){ const k = BA.pick(K, r); if(!set.includes(k) && set.every(s => Math.abs(s.yil - k.yil) >= 40)) set.push(k); }
      if(set.length < 4) return scene('biliyor');
      const sorted = [...set].sort((a, b) => a.yil - b.yil), shown = BA.shuffle(set, r), turn = 14;
      setTimeout(() => { const s = $m('#srBox'); if(s) s.classList.add('sorted'); }, (turn + .4) * 1000);
      return proc('⏳ Kronolojik Sıralama · en eskiden en yeniye diz!', 'Yıllar karıştırıldı', `<div class="so">
        <div class="so-box" id="srBox" style="--turn:${turn}s">${shown.map((k, i) => `<div class="so-r" style="--from:${i};--to:${sorted.indexOf(k)};--i:${i}"><b class="so-l">${HARF[i]}</b><span><b>${esc(k.b)}</b><small>${esc(k.m)}</small></span><em>${esc(yilLabel(k.yil))}</em></div>`).join('')}</div>
        <div class="so-side"><h4>Sırala!</h4><p>Dört olayı en eskiden en yeniye diz. Cevabını harflerle sohbete yaz: ör. <b>C A D B</b></p><i class="so-bar"><u style="--turn:${turn}s"></u></i>
          <div class="so-ans" style="--turn:${turn}s"><small>DOĞRU SIRA</small><b>${sorted.map(k => HARF[shown.indexOf(k)]).join(' · ')}</b></div></div></div>`, 'kron', SS);
    }
    if(name === 'bugun'){
      const TB = BA.tarihteBugun(), n = BA.ist();
      const rows = BA.shuffle(TB.items, r).slice(0, 6).sort((a, b) => a.yil - b.yil);
      return proc(`📌 Tarihte Bugün · ${esc(TB.gun)}`, 'Arşiv takvimi açılıyor', `<div class="tb">
        <div class="tb-leaf"><small>${BA.DAYS_LONG[n.getDay()]}</small><b>${n.getDate()}</b><span>${BA.MONTHS_LONG[n.getMonth()]}</span><em>${n.getFullYear()}</em></div>
        <div class="tb-list">${rows.length ? rows.map((x, i) => `<div class="tb-r" style="--i:${i}"><b>${esc(yilLabel(x.yil))}</b><span>${esc(x.metin)}</span><small>${num(n.getFullYear() - x.yil)} yıl önce</small></div>`).join('')
          : BA.shuffle(BA.kronoloji(), r).slice(0, 5).map((k, i) => `<div class="tb-r yakin" style="--i:${i}"><b>${esc(yilLabel(k.yil))}</b><span>${esc(k.b)}: ${esc(k.m)}</span><small>kronolojiden</small></div>`).join('')}
        </div></div><small class="tb-src">${rows.length ? `Kaynak: Türkçe Vikipedi'nin "${esc(TB.gun)}" sayfası · bu olaylar gün içinde <b>“Hangi yılda?”</b> sorusu olarak da gelecek!` : 'Vikipedi bağlantısı yok; yerel kronolojiden seçildi.'}</small>`, 'kron', SS);
    }
    if(name === 'oylama'){
      const cp = BA.state.canli && BA.state.canli.oylama;
      const opts = pollOptions();
      if(!(cp && cp.kalan > 0) && opts.length < 2) return scene('biliyor');
      if(!(cp && cp.kalan > 0)) BA.post('/api/oylama', { secenekler:opts, sure:150 }).then(() => BA.loadCanli());
      const P = cp && cp.kalan > 0 ? cp : { secenekler:opts, oy:opts.map(() => 0), kazanan:null };
      return proc('🗳️ Sıradaki kategoriyi siz seçin!', 'Oylar sayılıyor', `<div class="pl">
        <div class="pl-how"><b>Sohbete yaz:</b> ${P.secenekler.map((_, i) => `<span class="nm-cmd">!${i + 1}</span>`).join(' ya da ')} <em>· Oylama birkaç dakika sürer, kazanan kategoriden soru hemen ardından gelir</em></div>
        <div class="pl-os" id="mPollBig">${pollHTML(P)}</div></div>`, 'genel', SS);
    }
    if(name === 'biliyor'){
      const I = BA.shuffle(E.biliyormu || [], r).slice(0, 6); if(!I.length) return scene('kronoloji');
      return proc('💡 Biliyor muydun? · Baykuş Hoca\'nın notları', 'Notlar açılıyor', `<div class="as">${I.map((t, i) => `<blockquote style="--i:${i}"><span class="as-o">${OWL}</span>${esc(t)}</blockquote>`).join('')}</div>`, 'genel', SS);
    }
    if(name === 'kronoloji'){
      const K = BA.kronoloji(); if(!K.length) return scene('gundem');
      const rows = [-Infinity, -Infinity, -Infinity, -Infinity], W = 1760, LW = 240, marks = [];
      for(const k of BA.shuffle(K, r)){
        const x = kx(k.yil) / 100 * W, L = Math.max(0, Math.min(x - 14, W - LW - 6));
        const rr = [0, 2, 1, 3].find(j => !marks.some(m => m.r === j && Math.abs(m.L - L) < LW + 8));
        if(rr == null || marks.length >= 18) continue;
        marks.push({ k, x, r:rr, L });
      }
      marks.sort((a, b) => a.k.yil - b.k.yil);
      return proc('⏳ Bilgi Kronolojisi · Göbeklitepe\'den James Webb\'e', 'Yıllar diziliyor', `<div class="kr">
        <div class="kr-axis">${ERAS.map(([a, b, n, c], i) => `<span class="kr-era" style="--i:${i};left:${kx(a)}%;width:${kx(b) - kx(a)}%;--c:${c}">${esc(n)}</span>`).join('')}
          ${[-9600, -3200, -500, 476, 1071, 1453, 1789, 1923, 2026].map(y => `<i class="kr-tick" style="left:${kx(y)}%"><b>${esc(yilLabel(y))}</b></i>`).join('')}</div>
        ${marks.map(({ k, x, r, L }, i) => `<div class="kr-m r${r}" style="--i:${i};left:${L}px;--dx:${x - L}px"><em>${esc(yilLabel(k.yil))}</em><b>${esc(k.b)}</b><span>${esc(k.m)}</span></div>`).join('')}</div>`, 'kron', SS);
    }
    if(name === 'gundem'){
      const N = BA.news().slice(0, 7);
      if(!N.length) return scene('abone');
      return proc('📰 Gündem · bilim, keşif ve kültür', 'Ajanslar taranıyor', `<div class="nw">${N.map((n, i) => `<div class="nw-r" style="--i:${i}"><span class="nw-s">${esc(n.source)}</span><b>${esc(n.title)}</b><small>${esc(BA.ago(n.time))}</small></div>`).join('')}</div>`, 'gundem', SS);
    }
    return proc('👍 Beğen · Abone ol · Yorum yaz', 'Yayın sürüyor', `<div class="ab"><div><h4>Bilgi Vitrini'ne abone ol!</h4>
      <div class="ab-row"><span style="--c:#c8102e;--i:0">👍 Beğen</span><span style="--c:#1f4fa0;--i:1">🔔 Abone ol</span><span style="--c:#7c3aed;--i:2">💬 Sohbete A / B / C / D yaz, lig tablosuna gir!</span></div>
      <p>Tarih, coğrafya, bilim, edebiyat, sanat, spor ve dil: her gün yeni sorular, 15 basamaklı merdiven, kategori çarkı ve hızlı turlar. Canlı.</p>
      <p class="ab-legal">Sorular bu yayın için yazıldı. Canlı kaynaklar: Vikipedi (CC BY-SA), Wikidata (CC0), Open Trivia DB (CC BY-SA 4.0).</p></div></div>`, 'genel', SS);
  }
  function setTab(t){ root.querySelectorAll('#mTabs span').forEach(el => el.classList.toggle('on', el.dataset.t === t)); }
  function showScene(name){ clearT(); stopAudio(); const ix = $m('#mIx'); ix.innerHTML = scene(name); ix.hidden = false; root.classList.add('ix-on'); return SCENE_SECS[curScene] || 22; }
  function hideScene(){ $m('#mIx').hidden = true; root.classList.remove('ix-on'); setTab('soru'); }

  // ───────────── akış ─────────────
  function fill(secs){
    const f = $m('#mContFill');
    f.style.animation = 'none'; void f.offsetWidth;
    f.style.animation = `mFill ${secs}s linear forwards`;
    $m('#mContinue').classList.remove('m-go'); void f.offsetWidth; $m('#mContinue').classList.add('m-go');
  }
  // Sesli soru: www/ses/<soru-kimliği>.mp3 varsa soru açılırken çalar (Emre'nin sesiyle sunuculuk).
  let audio = null;
  function stopAudio(){ if(audio){ try { audio.pause(); } catch(e){} audio = null; } }
  function play(){
    stopAudio();
    const x = list[idx];
    const d = x ? revelation(x) : 0;
    if(x && x.type === 'soru') asked++;
    renderInbox(); renderMsg(d); renderTicker(); renderCal();
    const secs = x ? msgSecs(x) + d : 10;
    fill(secs); clearTimeout(ixTimer); ixTimer = setTimeout(next, secs * 1000);
    const f = x && x.type === 'soru' ? `${x.id}.mp3` : '';
    if(f && BA.ses(f)){ audio = new Audio('ses/' + encodeURIComponent(f)); const a = audio; setTimeout(() => { if(a === audio) a.play().catch(() => {}); }, (d + .6) * 1000); }
  }
  function next(){
    step++;
    const prevSlot = list[idx] && list[idx].type === 'soru' ? slotOf(idx) % 15 : -1;
    if(step % 5 === 0 || (prevSlot === 14 && !root.classList.contains('ix-on'))){
      const secs = showScene(prevSlot === 14 ? 'lig' : SCENES[sceneIdx++ % SCENES.length]);
      if(prevSlot === 14) step = 0;
      if(list.length) idx = (idx + 1) % list.length;   // sahneden sonra sıradaki mesaj
      fill(secs); clearTimeout(ixTimer); ixTimer = setTimeout(() => { hideScene(); play(); }, secs * 1000);
      return;
    }
    hideScene();
    if(list.length) idx = (idx + 1) % list.length;
    if(idx === 0) seen.clear();
    play();
  }

  // ───────────── canlı etkileşim (panel + YouTube sohbeti) ─────────────
  let lastJoin = null, lastCmd = null, pollDone = null;
  const toastQ = []; let toastOn = false;
  function toast(html){ toastQ.push(html); if(!toastOn) nextToast(); }
  function nextToast(){
    const n = toastQ.shift(), el = $m('#mName');
    if(!n){ toastOn = false; el.hidden = true; return; }
    toastOn = true;
    el.innerHTML = `<div class="nt">${n}</div>`;
    el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
    setTimeout(nextToast, 5200);
  }
  function onCanli(L){
    if(!L) return;
    const J = L.yeni || [], maxId = J.reduce((m, n) => Math.max(m, n.id), 0);
    if(lastJoin === null) lastJoin = maxId;
    J.filter(n => n.id > lastJoin).slice(-3).forEach(n => toast(`<small>🎮 Yeni yarışmacı</small><b>${esc(n.ad)}</b><em>yarışmaya katıldı · iyi şanslar!</em>`));
    lastJoin = Math.max(lastJoin, maxId);
    $m('#mPlayers').innerHTML = L.oyuncu ? `👥 <b>${L.oyuncu}</b> yarışmacı${L.lig && L.lig[0] ? ` · 👑 ${esc(L.lig[0].ad)}` : ''}` : '👥 Sohbete <b>A B C D</b> yaz, yarış!';
    const K = L.komut;
    if(lastCmd === null) lastCmd = K ? K.id : 0;
    if(K && K.id > lastCmd){
      lastCmd = K.id;
      if(K.ad === 'sonraki'){ clearTimeout(ixTimer); next(); }
      else if(K.ad === 'alarm' && list[idx]) revelation(list[idx]);
      else if(K.ad.startsWith('sahne:')){ const secs = showScene(K.ad.slice(6)); fill(secs); clearTimeout(ixTimer); ixTimer = setTimeout(() => { hideScene(); if(list.length) idx = (idx + 1) % list.length; play(); }, secs * 1000); }
    }
    const P = L.oylama, w = $m('#mPoll');
    const big = $m('#mPollBig'); if(big && P) big.innerHTML = pollHTML(P);
    if(P && P.kalan > 0){
      w.hidden = false;
      w.innerHTML = `<b>🗳️</b>${P.secenekler.map((k, i) => `<span>!${i + 1} ${esc(k)} <em>${P.oy[i]}</em></span>`).join('')}<i>${Math.floor(P.kalan / 60)}:${BA.two(Math.floor(P.kalan % 60))}</i>`;
    } else w.hidden = true;
    if(P && P.kazanan != null && P.kalan === 0 && pollDone !== P.id){
      pollDone = P.id;
      if(P.oy.some(v => v > 0)) forceKat(P.secenekler[P.kazanan], `🗳️ İZLEYİCİLER SEÇTİ: ${P.secenekler[P.kazanan].toLocaleUpperCase('tr')}`);
    }
    paintAudience();
    // lig sahnesi örnek tabloyla açıldıysa ve gerçek veriler geldiyse tazele
    if(curScene === 'lig' && root.classList.contains('ix-on') && (L.lig || []).length && $m('.lt-a small')) $m('#mIx').innerHTML = scene('lig');
  }

  let started = false;
  BA.onUpdate(() => {
    onCanli(BA.state.canli);
    rebuild(); renderSubTabs(); renderTicker();
    if(!started && (BA.state.corpus || BA.state.corpusError) && (BA.state.news || BA.state.newsError)){
      started = true;
      renderCal(); renderTicker();
      const forced = qs.get('sahne');
      if(forced){ renderInbox(); renderMsg(); const secs = showScene(forced); fill(secs); clearTimeout(ixTimer); ixTimer = setTimeout(() => { hideScene(); play(); }, secs * 1000); return; }
      play();
    } else if(started && !root.classList.contains('ix-on') && !$m('.m-article')) play();
  });
  setInterval(renderCal, 20000);
  addEventListener('keydown', (e) => {
    if(e.key === 'ArrowRight'){ clearTimeout(ixTimer); next(); }
    if(e.key === 'v' && list[idx]) revelation(list[idx]);
    if(e.key === 'i') toast('<small>🎮 Yeni yarışmacı</small><b>Emre</b><em>yarışmaya katıldı · iyi şanslar!</em>');
  });
})();
