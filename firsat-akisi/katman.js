// Fırsat Akışı — yayın katmanları (kamerayla yayın) ve dikey ekran (Shorts / TikTok / Kick mobil). Borsa/Futbol Akışı ile aynı çizgi.
// Arka plan şeffaftır: OBS'de tarayıcı kaynağı olarak kameranın üstüne konur.
//   ?katman=hepsi   fırsat kutusu (sol üst) + kayan fırsat bandı (alt) + flaş / zil uyarıları   1920×1080
//   ?katman=kart    yalnız fırsat kutusu (8 sn'de bir sıradaki fırsat; 🇹🇷 yerli ve TROY önde)
//   ?katman=bant    yalnız kayan fırsat bandı
//   ?katman=flas    yalnız uyarılar: 🇹🇷 yerli flaş, 🔥 süper fırsat, 🆕 yeni kampanya, 10:00 / 00:00 zili (sesli)
//   ?katman=dikey   tam dikey yayın ekranı 1080×1920 (şeffaf değil)
//   &ses=0..100 ses düzeyi
(function(){
  const qs = new URLSearchParams(location.search), MODE = qs.get('katman');
  if(!MODE || MODE === 'oyun' || qs.get('yayin') === '1') return;
  const V = MODE === 'dikey', W = V ? 1080 : 1920, H = V ? 1920 : 1080;
  const has = (p) => MODE === 'hepsi' || MODE === p || (V && p !== 'kart');
  document.body.classList.add('katman', V ? 'k-dikey' : 'k-yatay');
  const esc = escapeHTML;
  const FACE = (window.PARS_SVG || '').replace('viewBox="0 0 200 150"', 'viewBox="104 2 78 80"');
  const MONTHS = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
  const MONTHS_LONG = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const DAYS_LONG = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  const CAT = { 'Market':'#1f8a70','Teknoloji':'#3d6fd8','Giyim':'#c2417a','Spor':'#e8601c','Taraftar':'#0b2b6b','Oyun':'#6a3fc1','Eğlence':'#b5367a','Ev & Yaşam':'#a2672b','Beyaz Eşya':'#47708a','Kişisel Bakım':'#d0517a','Hobi & Oyuncak':'#e3a21a','Çocuk':'#f08a24','Anne & Bebek':'#e57aa0','Seyahat':'#1f8fb3','Oto & Mobilite':'#555d66','Banka':'#2c4a63','Akaryakıt':'#8a4b1f','Yemek':'#d9481c','Pazaryeri':'#7a4fd1','Evcil Hayvan':'#7d9a2e','Takı & Aksesuar':'#9b7b2a' };
  const color = (d) => CAT[d.category] || '#173b40';
  const sk = (d) => merchantKey(d.store).replace(/\s+×\s.*$/, '');
  const pctOf = (d) => Number(((d.offer || '').match(/%\s?(\d{2,3})/) || [])[1] || 0);
  const flag = (d) => isYerli(d) ? '🇹🇷 ' : isYabanci(d) ? '🌍 ' : '';
  const two = (n) => String(n).padStart(2, '0');
  const endTxt = (d) => { const n = daysLeft(d); return n === null ? 'Bitiş belirtilmemiş' : n === 0 ? '⏰ SON GÜN' : n === 1 ? '⏰ Yarın bitiyor' : `${trEk(parseDate(d.end).getDate() + ' ' + MONTHS_LONG[parseDate(d.end).getMonth()], 'dat')} kadar · ${n} gün`; };

  // Mağaza başına tek sıra: TROY önde, sonra her 3 fırsattan 2'si yerli (yayınla aynı kural)
  let list = [];
  function rebuild(){
    const pool = activeDeals().filter(d => concrete(d) && !d.stale);
    const troy = (a) => [...a.filter(d => /^TROY\b/.test(d.store)), ...a.filter(d => !/^TROY\b/.test(d.store))];
    const o = freshOrder(pool), yq = troy(o.filter(isYerli)), oq = o.filter(d => !isYerli(d));
    list = [];
    while(yq.length || oq.length){ if(yq.length) list.push(yq.shift()); if(yq.length) list.push(yq.shift()); if(oq.length) list.push(oq.shift()); }
  }

  const root = document.createElement('div');
  root.id = 'kat';
  root.style.width = W + 'px'; root.style.height = H + 'px';
  root.innerHTML = V ? `
    <div class="kd-band"><div class="kd-crest">${FACE}</div><div class="kd-logo"><h1>Fırsat Akışı</h1><small id="kSub">Haber Merkezi</small></div><div class="kd-r"><span class="kd-live on"><i></i>CANLI</span><time id="kClock">--:--</time><span class="kd-note">♫</span><span class="kd-sig">Mr. Anduv!</span></div></div>
    <div class="kd-feat" id="kFeat"></div>
    <div class="kd-mk" id="kMk"></div>
    <div class="kd-sec"><h2 id="kListT">🏆 Fırsat Ligi</h2><div id="kList"></div></div>
    <div class="kd-news" id="kNews"></div>
    <div class="kd-foot">Fiyat ve koşullar mağazada değişebilir · kampanyanın kendi sayfasından doğrula · bağımsız yayın, ücretli iş birliği yok</div>` : `<div class="k-bug" id="kFeat" hidden></div>`;
  root.innerHTML += `<div class="k-fl" id="kFl" hidden></div>
    <div class="k-tk" id="kTk" ${has('bant') ? '' : 'hidden'}><b class="k-tk-l"><i></i>FIRSAT SKORLARI</b><div class="k-tk-w"><div class="k-tk-t" id="kTrack"></div></div><b class="k-tk-n" id="kCount"></b></div>`;
  document.body.appendChild(root);
  const $k = (s) => root.querySelector(s);
  function fit(){
    const k = Math.min(innerWidth / W, innerHeight / H);
    root.style.transform = `translate(${(innerWidth - W * k) / 2}px, ${(innerHeight - H * k) / 2}px) scale(${k})`;
  }
  addEventListener('resize', fit); fit();

  // ── fırsat kutusu (yatay) / öne çıkan fırsat kartı (dikey) ──
  let fi = 0;
  setInterval(() => { fi++; renderFeat(); }, 8000);
  function renderFeat(){
    const el = $k('#kFeat'); if(!el) return;
    if(!V && !has('kart')){ el.hidden = true; return; }
    const top = list.slice(0, 24); if(!top.length){ el.hidden = true; return; }
    const d = top[fi % top.length]; el.hidden = false;
    const tag = d.yerliGundem ? '🇹🇷 YERLİ GÜNDEM' : isYerli(d) ? '🇹🇷 YERLİ' : isYabanci(d) ? '🌍 YABANCI' : '';
    if(!V){
      el.innerHTML = `<div class="kb-top"><span class="kb-crest">${FACE}</span><b class="kb-brand">Fırsat Akışı</b><span class="kb-pg">${fi % top.length + 1}/${top.length}</span><span class="kb-clk" id="kbClk"></span></div>
        <div class="kb-store"><span class="kit" style="--a:${color(d)}">${esc(sk(d))}</span>${tag ? `<em class="kb-tag">${tag}</em>` : ''}${isFresh(d) ? '<em class="kb-new">🆕 YENİ</em>' : ''}</div>
        <div class="kb-title">${esc(d.title)}</div>
        <div class="kb-offer">${esc(offerText(d))}</div>
        <div class="kb-fd"><span>${esc(d.category || 'Fırsat')}</span><b class="${daysLeft(d) !== null && daysLeft(d) <= 1 ? 'hot' : ''}">${esc(endTxt(d))}</b></div>`;
      clock(); return;
    }
    el.style.setProperty('--c', color(d));
    el.innerHTML = `<div class="kf-h"><span class="kit" style="--a:${color(d)}">${esc(sk(d))}</span>${tag ? `<em class="kb-tag">${tag}</em>` : ''}${isFresh(d) ? '<em class="kb-new">🆕 YENİ</em>' : ''}<small>${fi % top.length + 1}/${top.length}</small></div>
      <div class="kf-row"><span class="kf-emo">${d.emoji || '🛍️'}</span><h3>${esc(d.headline || d.title)}</h3></div>
      <div class="kf-offer ${offerText(d).length > 16 ? 'long' : ''}">${esc(offerText(d))}</div>
      <div class="kf-st"><span>${esc(d.category || 'Fırsat')}${(d.cards || []).length ? ' · 💳 ' + esc(d.cards.slice(0, 2).join(', ')) : ''}</span><b class="${daysLeft(d) !== null && daysLeft(d) <= 1 ? 'hot' : ''}">${esc(endTxt(d))}</b></div>`;
  }
  function clock(){
    const n = new Date(), t = `${two(n.getHours())}:${two(n.getMinutes())}`;
    const el = $k('#kbClk'); if(el) el.textContent = t;
    if(V){ $k('#kClock').textContent = t; $k('#kSub').textContent = `${n.getDate()} ${MONTHS_LONG[n.getMonth()]} ${DAYS_LONG[n.getDay()]}`; }
  }
  setInterval(clock, 10000);

  // ── dikey: durum kutuları + sayfalı listeler + gelen kutusu ──
  function renderMk(){
    if(!V) return;
    const n = (f) => list.filter(f).length;
    const T = [['🆕 Yeni', n(isFresh), '#2fa45f'], ['⏰ Son gün', n(d => daysLeft(d) === 0), '#e3262c'], ['🇹🇷 Yerli', n(isYerli), '#e30a17'],
      ['🎁 Hediyeli', n(d => /bedava|ücretsiz|hediye/i.test(`${d.offer} ${d.title}`)), '#e3a21a'], ['💳 TROY', n(d => (d.cards || []).includes('TROY')), '#173b40'], ['🛍️ Toplam', list.length, '#3d6fd8']];
    $k('#kMk').innerHTML = T.map(([k, v, c], i) => `<div class="km-t" style="--i:${i};--c:${c}"><small>${k}</small><b>${v}</b></div>`).join('');
  }
  let page = 0;
  setInterval(() => { page++; renderList(); }, 10000);
  function renderList(){
    if(!V) return;
    const ending = list.filter(d => daysLeft(d) !== null && daysLeft(d) >= 0).sort((a, b) => daysLeft(a) - daysLeft(b) || (isYerli(b) - isYerli(a))).slice(0, 6);
    const best = list.filter(d => pctOf(d) > 0 && pctOf(d) < 100).sort((a, b) => pctOf(b) - pctOf(a)).slice(0, 6);
    const g = new Map(); list.forEach(d => { const k = sk(d); if(!g.has(k)) g.set(k, []); g.get(k).push(d); });
    const lig = [...g.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'tr')).slice(0, 6);
    const yer = list.filter(isYerli).slice(0, 6);
    const row = (d, i, right) => `<div class="kl" style="--i:${i}"><em>${i + 1}</em><b><span class="kit" style="--a:${color(d)}">${esc(flag(d) + sk(d))}</span></b><span>${esc(d.title)}</span><i>${right}</i></div>`;
    const views = [
      ['⏰ Bitişe en yakın', ending.map((d, i) => row(d, i, daysLeft(d) === 0 ? 'BUGÜN' : daysLeft(d) + ' gün'))],
      ['🇹🇷 Yerli vitrin', yer.map((d, i) => row(d, i, esc(offerText(d)).slice(0, 22)))],
      ['🔥 En yüksek indirim', best.map((d, i) => row(d, i, '%' + pctOf(d)))],
      ['🏆 Fırsat Ligi', lig.map(([n, xs], i) => row(xs[0], i, xs.length + ' kampanya'))]
    ].filter(v => v[1].length);
    if(!views.length){ $k('#kList').innerHTML = '<div class="kl none">Fırsatlar bekleniyor</div>'; return; }
    const [title, rows] = views[page % views.length];
    $k('#kListT').innerHTML = `${title}<small>${page % views.length + 1}/${views.length}</small>`;
    $k('#kList').innerHTML = rows.join('');
  }
  let nIdx = 0;
  setInterval(() => { nIdx++; renderNews(); }, 12000);
  function renderNews(){
    if(!V) return;
    const items = list.slice(0, 30); if(!items.length){ $k('#kNews').innerHTML = ''; return; }
    const d = items[(nIdx + 3) % items.length];
    $k('#kNews').innerHTML = `<div class="kn" style="--c:${color(d)}"><div class="kn-h"><span>📰 Gelen Kutusu</span><small>${(nIdx + 3) % items.length + 1}/${items.length}</small></div>
      <div class="kn-k">${isYerli(d) ? '<i class="kn-tr">🇹🇷 YERLİ</i>' : ''}${esc(sk(d))} · ${esc(d.category || 'Fırsat')} · ${esc(endTxt(d))}</div><h3>${esc(d.title)}</h3>${d.detail ? `<p>${esc(d.detail.slice(0, 170))}${d.detail.length > 170 ? '…' : ''}</p>` : ''}</div>`;
  }

  // ── kayan bant ──
  let tkKey = '';
  function renderTicker(){
    if(!has('bant')) return;
    const key = list.map(d => d.id).join('|'); if(key === tkKey) return; tkKey = key;
    const groups = new Map(); list.forEach(d => { const k = d.category || 'Diğer'; if(!groups.has(k)) groups.set(k, []); groups.get(k).push(d); });
    let html = '';
    for(const [cat, ds] of groups){
      html += `<span class="k-tk-c" style="--c:${CAT[cat] || '#173b40'}">${esc(cat.toLocaleUpperCase('tr-TR'))}</span>`;
      html += ds.slice().sort((a, b) => isYerli(b) - isYerli(a)).slice(0, 8).map(d => `<span>${flag(d)}<b>${esc(sk(d))}</b><em>${esc(offerText(d))}</em></span>`).join('');
    }
    if(!html) html = '<span>Fırsatlar bekleniyor…</span>';
    const tr = $k('#kTrack'); tr.innerHTML = html + html;
    requestAnimationFrame(function hz(){ if(!tr.scrollWidth) return setTimeout(hz, 500); tr.style.setProperty('--D', Math.max(50, tr.scrollWidth / 2 / 75) + 's'); });   // gizliyken ölçülen 0 uzunluk bandı hızlandırmasın
    $k('#kCount').textContent = `${list.length} FIRSAT`;
  }

  // ── uyarılar: 🇹🇷 yerli flaş, 🔥 süper fırsat, 🆕 yeni kampanya, 10:00 / 00:00 zili ──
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
  function flashFor(d){
    const p = pctOf(d);
    if(isYerli(d)) alertBox('🇹🇷', `YERLİ FLAŞ · ${sk(d)}`, `${d.headline || d.title}`, 'kurum', () => FA_SES.flas());
    else if(p >= 50 && p < 100) alertBox('🔥', `SÜPER FIRSAT · %${p}`, `${sk(d)}: ${d.title}`, 'up', () => FA_SES.super());
    else alertBox('🆕', `YENİ KAMPANYA · ${sk(d)}`, `${d.headline || d.title}`, 'up', () => FA_SES.flas());
  }
  const known = new Set(); let primed = false, lastNew = 0;
  function detect(){
    if(!window.FA_LINK || !FA_LINK.checkedAt || !list.length) return;
    if(!primed){ list.forEach(d => known.add(d.id)); primed = true; return; }
    const fresh = list.filter(d => !known.has(d.id)); fresh.forEach(d => known.add(d.id));
    if(fresh.length && Date.now() - lastNew > 45000){ lastNew = Date.now(); flashFor(fresh.sort((a, b) => (isYerli(b) - isYerli(a)) || pctOf(b) - pctOf(a))[0]); }
  }
  let lastBell = '', ending = 0;
  setInterval(() => {
    const n = new Date(), hm = n.getHours() * 60 + n.getMinutes(), key = `${n.toDateString()}-${hm}`;
    if(hm === 1439) ending = list.filter(d => daysLeft(d) === 0).length;
    if(n.getSeconds() > 20 || key === lastBell) return;
    if(hm === 600){ lastBell = key; alertBox('🔔', 'MAĞAZALAR AÇILDI', `Bugün ${list.length} fırsat · 🇹🇷 ${list.filter(isYerli).length} yerli`, 'bell', () => FA_SES.acilis()); }
    if(hm === 0){ lastBell = key; alertBox('🔔', 'GÜN BİTTİ', `${ending ? ending + ' kampanya sona erdi · ' : ''}yeni günün fırsatları geliyor`, 'bell', () => FA_SES.gece()); }
  }, 5000);
  addEventListener('keydown', (e) => {   // prova
    if(e.key === 'f'){ const d = list.find(isYerli) || list[0]; if(d) flashFor(d); }
    if(e.key === 'z') alertBox('🔔', 'MAĞAZALAR AÇILDI', 'Prova · açılış zili', 'bell', () => FA_SES.acilis());
    if(e.key === 'e'){ const d = list.find(x => pctOf(x) >= 50 && pctOf(x) < 100) || list[0]; if(d) alertBox('🔥', `SÜPER FIRSAT · %${pctOf(d) || 50}`, `${sk(d)}: ${d.title} · prova`, 'up', () => FA_SES.super()); }
  });

  // ── 7/24 bekçisi: 6 saatte bir sakin anda tazele, üst üste hatada yenile ──
  const BOOT = Date.now(); let errs = 0;
  addEventListener('error', () => { if(++errs > 25) location.reload(); });
  setInterval(() => { errs = Math.max(0, errs - 5); }, 120000);
  setInterval(() => { if(Date.now() - BOOT > 6 * 3600 * 1000 && !fBusy && !(window.FA_LINK && FA_LINK.down)) location.reload(); }, 60000);

  function all(){ rebuild(); renderFeat(); renderMk(); renderList(); renderNews(); renderTicker(); detect(); clock(); }
  new MutationObserver(all).observe(document.querySelector('#updateTime') || document.body, { childList:true, characterData:true, subtree:true });
  all();
  try { FA_IMZA.render(); } catch(e){}
})();
