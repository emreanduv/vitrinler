// Borsa Vitrini — yayın katmanları (kamerayla yayın) ve dikey ekran (Shorts / TikTok / Kick mobil).
// Arka plan şeffaftır: OBS'de tarayıcı kaynağı olarak kameranın üstüne konur.
//   ?katman=hepsi   endeks kutusu (sol üst) + kayan borsa bandı (alt) + flaş / zil uyarıları   1920×1080
//   ?katman=endeks  yalnız endeks kutusu (BIST 100 + dönüşümlü BIST 30, dolar, euro, gram altın)
//   ?katman=bant    yalnız kayan borsa bandı (BIST 100 alfabetik + döviz/emtia)
//   ?katman=flas    yalnız uyarılar: 🇹🇷 kurum flaşı, BIST 100 eşikleri, açılış/kapanış zili (sesli)
//   ?katman=dikey   tam dikey yayın ekranı 1080×1920 (şeffaf değil)
//   &ses=0..100 ses düzeyi
(function(){
  const qs = BA.qs, MODE = qs.get('katman');
  if(!MODE || qs.get('yayin') === '1') return;
  const { esc, price, mprice, pct, arrow, dir, spark } = BA;
  const V = MODE === 'dikey', W = V ? 1080 : 1920, H = V ? 1920 : 1080;
  const has = (p) => MODE === 'hepsi' || MODE === p || (V && p !== 'endeks');
  document.body.classList.add('katman', V ? 'k-dikey' : 'k-yatay');
  const BULL = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M24 40C9 36 5 19 13 9c3 13 11 19 22 21z" fill="#fff6e0" stroke="#0b1e22" stroke-width="3"/><path d="M76 40c15-4 19-21 11-31-3 13-11 19-22 21z" fill="#fff6e0" stroke="#0b1e22" stroke-width="3"/><path d="M30 30q20-9 40 0 9 18 3 36-6 21-23 22-17-1-23-22-6-18 3-36z" fill="#8a5530" stroke="#0b1e22" stroke-width="3"/><path d="M50 31l8 11h-5v9h-6v-9h-5z" fill="#7ee0c3" stroke="#0b1e22" stroke-width="2"/><circle cx="39" cy="54" r="5" fill="#fff"/><circle cx="61" cy="54" r="5" fill="#fff"/><circle cx="40" cy="55" r="2.6" fill="#0b1e22"/><circle cx="62" cy="55" r="2.6" fill="#0b1e22"/><ellipse cx="50" cy="74" rx="17" ry="12" fill="#e8b48a" stroke="#0b1e22" stroke-width="3"/><ellipse cx="44" cy="74" rx="2.6" ry="3.4" fill="#0b1e22"/><ellipse cx="56" cy="74" rx="2.6" ry="3.4" fill="#0b1e22"/></svg>`;
  const NAME = { XU100:'BIST 100', XU050:'BIST 50', XU030:'BIST 30', XBANK:'BIST Banka', USDTRY:'💵 Dolar', EURTRY:'💶 Euro', GBPTRY:'💷 Sterlin', GRAM:'🥇 Gram altın', ONS:'🥇 Ons altın $', GRAMGUMUS:'🥈 Gram gümüş', GUMUS:'🥈 Ons gümüş $', BRENT:'🛢️ Brent $' };

  const root = document.createElement('div');
  root.id = 'kat';
  root.style.width = W + 'px'; root.style.height = H + 'px';
  root.innerHTML = V ? `
    <div class="kd-band"><div class="kd-crest">${BULL}</div><div class="kd-logo"><h1>Borsa <em>Vitrini</em></h1><small id="kSub">BIST Haber Merkezi</small><div class="kd-sig"><em>♫</em><b id="kPf"></b><span>/</span>Mr. Anduv!</div></div><div class="kd-r"><span class="kd-live" id="kLive"></span><time id="kClock">--:--</time></div></div>
    <div class="kd-feat" id="kFeat"></div>
    <div class="kd-mk" id="kMk"></div>
    <div class="kd-sec"><h2 id="kListT">🏆 Borsa Ligi</h2><div id="kList"></div></div>
    <div class="kd-news" id="kNews"></div>
    <div class="kd-foot">Fiyatlar gecikmeli olabilir · Haberler yayıncılarına aittir · Yatırım tavsiyesi değildir</div>` : `<div class="k-bug" id="kFeat" hidden></div>`;
  root.innerHTML += `<div class="k-fl" id="kFl" hidden></div>
    <div class="k-tk" id="kTk" ${has('bant') ? '' : 'hidden'}><b class="k-tk-l"><i></i>BORSA SKORLARI</b><div class="k-tk-w"><div class="k-tk-t" id="kTrack"></div></div></div>`;
  document.body.appendChild(root);
  const $k = (s) => root.querySelector(s);
  function fit(){
    const k = Math.min(innerWidth / W, innerHeight / H);
    root.style.transform = `translate(${(innerWidth - W * k) / 2}px, ${(innerHeight - H * k) / 2}px) scale(${k})`;
  }
  addEventListener('resize', fit); fit();

  const M = () => BA.state.market, q = (c) => BA.stock(c), nowS = () => Date.now() / 1000;
  const stocks = () => (M() && M().stocks) || [];
  const x100 = () => stocks().filter(s => s.x100);
  const sessLab = () => { const m = M(); return !m ? 'BAĞLANIYOR' : BA.state.marketError ? '⚠ BAĞLANTI' : m.session.label; };
  const isKurum = (i) => (i.kurum && i.kurum.length) || i.yerli || i.kind === 'Resmî Açıklama' || i.kind === 'KAP Bildirimi';

  // ── endeks kutusu (yatay) / öne çıkan endeks kartı (dikey) ──
  const ROT = ['XU030', 'USDTRY', 'GRAM', 'EURTRY', 'XU050', 'BRENT'];
  let rot = 0;
  setInterval(() => { rot++; renderFeat(); }, 8000);
  function renderFeat(){
    const el = $k('#kFeat'); if(!el) return;
    if(!V && !has('endeks')){ el.hidden = true; return; }
    const x = q('XU100');
    if(!x){ el.hidden = true; return; }
    el.hidden = false;
    const sub = ROT.map(q).filter(Boolean);
    const s2 = sub.length ? sub[rot % sub.length] : null;
    const open = M() && M().session && M().session.open && !BA.state.marketError;
    if(!V){
      el.innerHTML = `<div class="kb-top"><span class="kb-crest">${BULL}</span><span class="kb-lab ${open ? 'on' : ''}">${open ? '<i></i>' : ''}${esc(sessLab())}</span><span class="kb-clk" id="kbClk"></span></div>
        <div class="kb-sc"><span class="kb-n">BIST 100</span><b>${mprice(x)}</b><em class="kb-chip ${dir(x.chp)}">${arrow(x.chp)} ${pct(x.chp)}</em></div>
        <div class="kb-sp">${spark(x.spark, 520, 54, { base:x.pc, upColor:'#1f8a70', downColor:'#e3262c', sw:3 })}</div>
        ${s2 ? `<div class="kb-fd"><span>${esc(NAME[s2.s] || s2.n)}</span><b>${mprice(s2)}</b><em class="${dir(s2.chp)}">${arrow(s2.chp)} ${pct(s2.chp)}</em></div>` : ''}`;
      clock();
      return;
    }
    el.innerHTML = `<div class="kf-h"><span class="kb-lab ${open ? 'on' : ''}">${open ? '<i></i>' : ''}${esc(sessLab())}</span><span>Borsa İstanbul · pay piyasası</span></div>
      <div class="kf-row"><div><small>BIST 100</small><strong>${mprice(x)}</strong></div><em class="kb-chip ${dir(x.chp)}">${arrow(x.chp)} ${pct(x.chp)}</em></div>
      <div class="kf-sp">${spark(x.spark, 960, 190, { base:x.pc, upColor:'#1f8a70', downColor:'#e3262c', sw:4 })}</div>
      <div class="kf-st"><span>Gün aralığı <b>${price(x.lo, 2)} – ${price(x.hi, 2)}</b></span><span>1 ay <b class="${dir(x.m1)}">${pct(x.m1)}</b></span></div>`;
  }
  function clock(){
    const n = BA.ist(), two = (v) => String(v).padStart(2, '0');
    const el = $k('#kbClk'); if(el) el.textContent = `${two(n.getHours())}:${two(n.getMinutes())}`;
    if(V){
      $k('#kClock').textContent = `${two(n.getHours())}:${two(n.getMinutes())}`;
      $k('#kSub').textContent = `${n.getDate()} ${BA.MONTHS_LONG[n.getMonth()]} ${BA.DAYS_LONG[n.getDay()]}`;
      const open = M() && M().session && M().session.open && !BA.state.marketError;
      $k('#kLive').innerHTML = `${open ? '<i></i>' : ''}${esc(sessLab())}`;
      $k('#kLive').classList.toggle('on', !!open);
    }
  }
  setInterval(clock, 10000);

  // ── dikey: piyasa kutuları + lig + haber ──
  function renderMk(){
    if(!V) return;
    const L = ['XU030', 'XBANK', 'USDTRY', 'EURTRY', 'GRAM', 'BRENT'].map(q).filter(Boolean);
    $k('#kMk').innerHTML = L.map((s, i) => `<div class="km-t" style="--i:${i}"><small>${esc(NAME[s.s] || s.n)}</small><b>${mprice(s)}</b><em class="${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</em></div>`).join('');
  }
  let page = 0;
  setInterval(() => { page++; renderList(); }, 10000);
  function renderList(){
    if(!V) return;
    const r = [...x100()].sort((a, b) => b.chp - a.chp);
    const views = [['⬆ Günün yükselenleri · BIST 100', r.slice(0, 6)], ['⬇ Günün düşenleri · BIST 100', r.slice(-6).reverse()],
      ['💰 Hacim liderleri', [...stocks()].filter(s => s.tv).sort((a, b) => b.tv - a.tv).slice(0, 6)]];
    const [title, rows] = views[page % views.length];
    $k('#kListT').innerHTML = `${title}<small>${page % views.length + 1}/${views.length}</small>`;
    $k('#kList').innerHTML = rows.map((s, i) => `<div class="kl" style="--i:${i}"><em>${i + 1}</em><b>${esc(s.s)}</b><span>${esc(s.n)}</span><u>${price(s.p)}</u><i class="${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</i></div>`).join('') || '<div class="kl none">Fiyatlar bekleniyor</div>';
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
  let nIdx = 0;
  setInterval(() => { nIdx++; renderNews(); nextPf(); }, 12000);
  function renderNews(){
    if(!V) return;
    const all = (BA.state.news && BA.state.news.items) || [];
    const items = [...all.filter(isKurum).slice(0, 15), ...all.filter(i => !isKurum(i)).slice(0, 15)];
    if(!items.length){ $k('#kNews').innerHTML = ''; return; }
    const it = items[nIdx % items.length];
    const tags = (it.kurum || []).slice(0, 2).map(k => `<i class="kn-tr">🇹🇷 ${esc(k)}</i>`).join('');
    $k('#kNews').innerHTML = `<div class="kn"><div class="kn-h"><span>📰 Gelen Kutusu</span><small>${nIdx % items.length + 1}/${items.length}</small></div>
      <div class="kn-k">${tags}${esc(it.kind)} · ${esc(it.source)} · ${BA.ago(it.time)}</div><h3>${esc(it.title)}</h3>${it.summary ? `<p>${esc(it.summary.slice(0, 170))}${it.summary.length > 170 ? '…' : ''}</p>` : ''}</div>`;
  }

  // ── kayan bant ──
  let tkKey = '';
  function renderTicker(){
    if(!has('bant')) return;
    const L = [...x100()].sort((a, b) => a.s.localeCompare(b.s)), mk = ((M() && M().markets) || []).filter(s => NAME[s.s]);
    const key = L.map(s => s.s + s.p).join() + mk.map(s => s.p).join();
    if(key === tkKey) return; tkKey = key;
    const item = (s) => `<span><b>${esc(s.k === 'hisse' ? s.s : NAME[s.s] || s.n)}</b><u>${mprice(s)}</u><em class="${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</em></span>`;
    const html = (mk.length ? `<span class="k-tk-c">₺</span>${mk.map(item).join('')}` : '') + L.map(item).join('') || '<span>Fiyatlar bekleniyor…</span>';
    const tr = $k('#kTrack'); tr.innerHTML = html + html;
    requestAnimationFrame(function hz(){ if(!tr.scrollWidth) return setTimeout(hz, 500); tr.style.setProperty('--D', Math.max(50, tr.scrollWidth / 2 / 75) + 's'); });   // gizliyken ölçülen 0 uzunluk bandı hızlandırmasın
  }

  // ── uyarılar: kurum flaşı, BIST 100 eşikleri, açılış/kapanış zili ──
  const fq = []; let fBusy = false;
  function alertBox(ic, head, text, kind, snd){
    if(!has('flas')) return;
    fq.push([ic, head, text, kind, snd]); if(!fBusy) nextAlert();
  }
  function nextAlert(){
    const f = fq.shift(), el = $k('#kFl');
    if(!f){ fBusy = false; el.hidden = true; return; }
    fBusy = true;
    const [ic, head, text, kind, snd] = f;
    el.className = `k-fl k-${kind}`;
    el.innerHTML = `<i>${ic}</i><div><b>${esc(head)}</b><span>${esc(text)}</span></div>`;
    el.hidden = false; void el.offsetWidth; el.classList.add('go');
    try { snd && snd(); } catch(e){}
    setTimeout(nextAlert, 7500);
  }
  const known = new Set(); let primed = false, lastK = 0, lvl = null;
  function detect(){
    const items = (BA.state.news && BA.state.news.items) || [];
    if(items.length){
      if(!primed){ items.forEach(i => known.add(i.id)); primed = true; }
      else {
        const fresh = items.filter(i => !known.has(i.id)); fresh.forEach(i => known.add(i.id));
        const k = fresh.filter(i => isKurum(i) && nowS() - i.time < 6 * 3600).sort((a, b) => b.time - a.time)[0];
        if(k && Date.now() - lastK > 45000){ lastK = Date.now(); alertBox('🇹🇷', `FLAŞ · ${(k.kurum && k.kurum[0]) || 'KAP'}`, k.title, 'kurum', () => BA_SES.flas()); }
      }
    }
    const x = q('XU100'), m = M();
    if(x && m && !m.demo){
      const L = Math.trunc(x.chp);
      if(lvl !== null && m.session.open && L !== 0 && Math.abs(L) > Math.abs(lvl))
        alertBox(L > 0 ? '📈' : '📉', `BIST 100 %${Math.abs(L)} ${L > 0 ? 'YÜKSELİŞTE' : 'DÜŞÜŞTE'}`, `Endeks ${mprice(x)} puan · günlük ${pct(x.chp)}`, L > 0 ? 'up' : 'down', () => BA_SES.esik(L));
      lvl = L;
    }
  }
  // zil: 10:00 açılış, 18:10 kapanış (hafta içi)
  let lastBell = '';
  setInterval(() => {
    const n = BA.ist(), d = n.getDay(), hm = n.getHours() * 60 + n.getMinutes(), key = `${n.toDateString()}-${hm}`;
    if(d === 0 || d === 6 || n.getSeconds() > 20 || key === lastBell) return;
    if(hm === 600){ lastBell = key; alertBox('🔔', 'SEANS AÇILDI', 'Borsa İstanbul pay piyasasında işlemler başladı', 'bell', () => BA_SES.acilis()); }
    if(hm === 1090){ lastBell = key; const x = q('XU100'); alertBox('🔔', 'SEANS KAPANDI', x ? `BIST 100 günü ${mprice(x)} puandan ${pct(x.chp)} ile kapattı` : 'İşlemler sona erdi', 'bell', () => BA_SES.kapanis()); }
  }, 5000);
  addEventListener('keydown', (e) => {
    if(e.key === 'f'){ const it = ((BA.state.news && BA.state.news.items) || []).find(isKurum); alertBox('🇹🇷', `FLAŞ · ${(it && it.kurum && it.kurum[0]) || 'KAP'}`, it ? it.title : 'Prova uyarısı', 'kurum', () => BA_SES.flas()); }
    if(e.key === 'z') alertBox('🔔', 'SEANS AÇILDI', 'Prova · açılış zili', 'bell', () => BA_SES.acilis());
  });

  // ── 7/24 bekçisi: 6 saatte bir sakin anda tazele, üst üste hatada yenile ──
  const BOOT = Date.now(); let errs = 0;
  addEventListener('error', () => { if(++errs > 25) location.reload(); });
  setInterval(() => { errs = Math.max(0, errs - 5); }, 120000);
  setInterval(() => { if(Date.now() - BOOT > 6 * 3600 * 1000 && !fBusy && !BA.state.marketError) location.reload(); }, 60000);

  BA.onUpdate(() => { renderFeat(); renderMk(); renderList(); renderNews(); renderTicker(); detect(); clock(); });
})();
