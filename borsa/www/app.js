// Borsa Vitrini — uygulama görünümü (telefon / tablet / masaüstü). Yayın görünümü için yayin.js.
(function(){
  if(BA.qs.get('yayin') === '1' || BA.qs.get('katman')) return;
  const { esc, price, mprice, pct, arrow, dir, big, spark, secColor } = BA;
  const $ = (s) => document.querySelector(s);
  const KIND = { 'Uzman Analizi':'#1f8a70', 'Uzman Görüşü':'#3d6fd8', 'Aracı Kurum':'#7a4fd1', 'Piyasa Haberi':'#a2672b', 'Resmî Açıklama':'#a92a2a', 'KAP Bildirimi':'#0b5cad' };
  $('#crest').innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M24 40C9 36 5 19 13 9c3 13 11 19 22 21z" fill="#fff6e0" stroke="#0b1e22" stroke-width="3"/><path d="M76 40c15-4 19-21 11-31-3 13-11 19-22 21z" fill="#fff6e0" stroke="#0b1e22" stroke-width="3"/><path d="M30 30q20-9 40 0 9 18 3 36-6 21-23 22-17-1-23-22-6-18 3-36z" fill="#8a5530" stroke="#0b1e22" stroke-width="3"/><path d="M50 31l8 11h-5v9h-6v-9h-5z" fill="#7ee0c3" stroke="#0b1e22" stroke-width="2"/><circle cx="39" cy="54" r="5" fill="#fff"/><circle cx="61" cy="54" r="5" fill="#fff"/><circle cx="40" cy="55" r="2.6" fill="#0b1e22"/><circle cx="62" cy="55" r="2.6" fill="#0b1e22"/><ellipse cx="50" cy="74" rx="17" ry="12" fill="#e8b48a" stroke="#0b1e22" stroke-width="3"/><ellipse cx="44" cy="74" rx="2.6" ry="3.4" fill="#0b1e22"/><ellipse cx="56" cy="74" rx="2.6" ry="3.4" fill="#0b1e22"/></svg>`;

  // ── takip listesi (yalnız bu cihazda) ──
  let watch = [];
  try { watch = JSON.parse(localStorage.getItem('ba_watch') || '[]'); } catch(e){}
  const saveWatch = () => { try { localStorage.setItem('ba_watch', JSON.stringify(watch)); } catch(e){} };
  function toggleWatch(code){
    watch = watch.includes(code) ? watch.filter(c => c !== code) : [...watch, code];
    saveWatch(); toast(watch.includes(code) ? `⭐ ${code} takipte` : `${code} takipten çıktı`); renderList(); renderWatch();
  }
  function toast(t){ const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 1800); }

  // ── sekmeler ──
  let tab = 'piyasa';
  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]'); if(!b) return;
    tab = b.dataset.tab;
    document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + tab));
    scrollTo({ top:0 });
  });

  const M = () => BA.state.market;
  const stocks = () => (M() && M().stocks) || [];

  function header(){
    const now = BA.ist(), two = (n) => String(n).padStart(2, '0'), m = M();
    $('#clock').textContent = `${two(now.getHours())}:${two(now.getMinutes())}`;
    $('#subline').textContent = `BIST Haber Merkezi · ${now.getDate()} ${BA.MONTHS_LONG[now.getMonth()]} ${BA.DAYS_LONG[now.getDay()]}`;
    if(m){
      $('#sess').textContent = m.demo ? 'DEMO VERİ · GERÇEK DEĞİL' : m.stale && m.updated ? `SON KONTROL ${BA.hm(m.updated)}` : m.session.label;
      $('#sess').classList.toggle('open', m.session.open && !m.stale);
      $('#delay').textContent = m.demo ? 'DEMO (gerçek değil)' : `~${m.delayMin} dk`;
    } else if(BA.state.marketError){
      $('#sess').textContent = BA.NATIVE ? 'BAĞLANTI YOK' : 'SUNUCUYA ULAŞILAMADI';
    }
  }

  // ── piyasa ──
  function renderTiles(){
    const mk = (M() && M().markets) || [];
    $('#tiles').innerHTML = mk.map(s => `<button class="tile" data-s="${s.s}"><b>${esc(s.n)}</b><strong>${mprice(s)}</strong><span class="pc ${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</span>${spark(s.spark, 200, 36, { base:s.pc, upColor:'#7ee0c3', downColor:'#ff8a80', sw:1.8 })}</button>`).join('');
  }
  function rowHTML(s){
    return `<div class="row" data-s="${s.s}" role="button" tabindex="0"><button class="star ${watch.includes(s.s) ? 'on' : ''}" data-star="${s.s}" aria-label="Takip et">${watch.includes(s.s) ? '★' : '☆'}</button>
      <span class="id"><b>${esc(s.s)}</b><small>${esc(s.n)} · ${esc(s.sec)}</small></span>${spark(s.spark, 90, 30, { base:s.pc })}
      <span class="pr">${price(s.p)}</span><span class="chip ${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</span></div>`;
  }
  const norm = (t) => t.toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '');
  function renderList(){
    const q = norm($('#q').value.trim());
    const all = stocks().filter(s => (scope === 'tum' || s.x100) && (!q || norm(s.s + ' ' + s.n + ' ' + s.sec).includes(q)));
    if(!M()){ $('#list').innerHTML = `<div class="empty">${BA.state.marketError ? (BA.NATIVE ? 'İnternet bağlantını kontrol et; veriler birazdan yeniden denenecek.' : 'Sunucuya ulaşılamadı. Bilgisayarda <b>start.command</b> çalışıyor mu?') : 'Fiyatlar yükleniyor…'}</div>`; return; }
    if(!all.length){ $('#list').innerHTML = `<div class="empty">${stocks().length ? 'Eşleşen hisse yok.' : 'Fiyat kaynağı henüz yanıt vermedi; birkaç saniye içinde yeniden denenecek.'}</div>`; return; }
    let html = '', L = '';
    for(const s of all){ if(s.s[0] !== L){ L = s.s[0]; html += `<span class="letter">${L}</span>`; } html += rowHTML(s); }
    $('#list').innerHTML = html;
  }
  function renderBreadth(){
    const s = stocks(), up = s.filter(x => x.chp > 0).length, dn = s.filter(x => x.chp < 0).length, n = s.length;
    $('#breadth').innerHTML = n ? `<span class="up">▲ ${up}</span><span class="b"><i style="width:${up / n * 100}%;background:var(--up)"></i><i style="width:${(n - up - dn) / n * 100}%;background:#aab4b5"></i><i style="width:${dn / n * 100}%;background:var(--down)"></i></span><span class="down">▼ ${dn}</span>` : '';
  }
  $('#q').addEventListener('input', renderList);
  // kapsam: BIST 100 / Tüm BIST (hem Piyasa hem Lig sekmesinde)
  let scope = 'tum';
  document.querySelectorAll('.scope').forEach(box => box.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if(!b) return;
    scope = b.dataset.sc;
    document.querySelectorAll('.scope button').forEach(x => x.classList.toggle('on', x.dataset.sc === scope));
    renderList(); renderLeague();
  }));
  function renderScope(){
    const s = stocks(), n100 = s.filter(x => x.x100).length;
    document.querySelectorAll('.scope').forEach(box => {
      box.hidden = n100 === s.length;  // geniş liste yoksa seçeneğe gerek yok
      box.querySelector('[data-sc=tum] small').textContent = s.length;
      box.querySelector('[data-sc=x100] small').textContent = n100;
    });
  }

  // ── analizler ──
  let kind = '';
  function renderNews(){
    const items = (BA.state.news && BA.state.news.items) || [];
    const kinds = ['', 'kurum', 'Uzman Analizi', 'Uzman Görüşü', 'Aracı Kurum', 'Resmî Açıklama', 'KAP Bildirimi', 'Piyasa Haberi'];
    const isK = (i) => (i.kurum && i.kurum.length) || i.yerli || i.kind === 'Resmî Açıklama' || i.kind === 'KAP Bildirimi';
    const match = (i, k) => !k || (k === 'kurum' ? isK(i) : i.kind === k);
    $('#kinds').innerHTML = kinds.map(k => `<button class="${k === kind ? 'on' : ''}" data-k="${k}">${k === 'kurum' ? '🇹🇷 Kurumlar' : k || 'Tümü'} <small>${items.filter(i => match(i, k)).length}</small></button>`).join('');
    const list = items.filter(i => match(i, kind)).sort((a, b) => kind ? 0 : (isK(b) ? 1 : 0) - (isK(a) ? 1 : 0) || b.time - a.time);
    $('#news').innerHTML = list.length ? list.map(i => `<article class="art">
        <div class="k"><span class="kind" style="--k:${KIND[i.kind]}">${esc(i.kind)}</span>${(i.kurum || []).slice(0, 3).map(k => `<span class="trk">🇹🇷 ${esc(k)}</span>`).join('') || (isK(i) ? '<span class="trk">🇹🇷 YERLİ</span>' : '')}${i.author ? `<span class="au">${esc(i.author)}</span>` : ''}<span>${esc(i.source)}</span><span>· ${BA.ago(i.time)}</span></div>
        <h3>${i.link ? `<a href="${esc(i.link)}" target="_blank" rel="noopener">${esc(i.title)}</a>` : esc(i.title)}</h3>
        ${i.summary ? `<p>${esc(i.summary)}</p>` : ''}
        ${i.tickers && i.tickers.length ? `<div class="tks">${i.tickers.map(c => { const s = BA.stock(c); return `<button class="tk" data-s="${c}">${c}${s ? `<em class="${dir(s.chp)}">${pct(s.chp)}</em>` : ''}</button>`; }).join('')}</div>` : ''}
      </article>`).join('') : `<div class="empty">${BA.state.news ? 'Bu türde içerik yok.' : 'Analizler yükleniyor…'}</div>`;
    const h = (BA.state.news && BA.state.news.health) || [];
    $('#health').innerHTML = h.map(x => `<div><span>${x.ok ? '🟢' : '🔴'} ${esc(x.name)}</span><span>${x.ok ? x.count + ' başlık' : esc(x.err || 'yanıt yok')}</span></div>`).join('');
  }
  $('#kinds').addEventListener('click', (e) => { const b = e.target.closest('button'); if(!b) return; kind = b.dataset.k; renderNews(); });

  // ── lig ──
  let lg = 'up';
  function renderLeague(){
    const s = scope === 'x100' ? stocks().filter(x => x.x100) : stocks();
    if(!s.length){ $('#league').innerHTML = '<div class="empty">Fiyatlar yükleniyor…</div>'; return; }
    if(lg === 'sec'){
      const g = {}; s.forEach(x => (g[x.sec] = g[x.sec] || []).push(x.chp));
      const rows = Object.entries(g).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length, v.length]).sort((a, b) => b[1] - a[1]);
      const mx = Math.max(1, ...rows.map(r => Math.abs(r[1])));
      $('#league').innerHTML = rows.map(([k, v, c]) => `<div class="secrow"><span>${esc(k)} <small style="color:var(--muted)">${c}</small></span><span class="t"><i style="${v >= 0 ? `left:50%;width:${Math.abs(v) / mx * 50}%;background:var(--up)` : `right:50%;width:${Math.abs(v) / mx * 50}%;background:var(--down)`}"></i></span><span class="x ${dir(v)}">${pct(Math.round(v * 100) / 100)}</span></div>`).join('');
      return;
    }
    let r = [...s].sort((a, b) => b.chp - a.chp);
    if(lg === 'down') r = r.reverse();
    if(lg === 'vol') r = s.filter(x => x.tv).sort((a, b) => b.tv - a.tv);
    $('#league').innerHTML = r.slice(0, 30).map((x, i) => `<button class="lrow ${i < 3 ? (lg === 'down' ? 'bot' : 'top') : ''}" data-s="${x.s}"><span class="r">${i + 1}</span><span class="c">${esc(x.s)}</span><span class="n">${esc(x.n)}</span><span class="p">${lg === 'vol' ? big(x.tv) + ' ₺' : price(x.p)}</span><span class="chip ${dir(x.chp)}">${arrow(x.chp)} ${pct(x.chp)}</span></button>`).join('');
  }
  $('#seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if(!b) return; lg = b.dataset.l; document.querySelectorAll('#seg button').forEach(x => x.classList.toggle('on', x === b)); renderLeague(); });

  // ── takip ──
  function renderWatch(){
    const w = stocks().filter(s => watch.includes(s.s));
    $('#watchHint').hidden = !!w.length;
    $('#watch').innerHTML = w.map(rowHTML).join('');
    $('#watch').hidden = !w.length;
  }

  // ── alt yazı (alfabetik) ──
  let tkKey = '';
  function renderTicker(){
    const s = stocks(); if(!s.length) return;
    const key = s.map(x => x.s + x.p).join();
    if(key === tkKey) return; tkKey = key;
    let html = '', L = '';
    for(const x of s){ if(x.s[0] !== L){ L = x.s[0]; html += `<span class="L">${L}</span>`; } html += `<span><b>${x.s}</b>${price(x.p)}<i class="${dir(x.chp)}">${arrow(x.chp)} ${pct(x.chp)}</i></span>`; }
    const tr = $('#track'); tr.innerHTML = html + html;
    (function hz(){ if(!tr.scrollWidth) return setTimeout(hz, 500); tr.style.setProperty('--D', Math.max(60, tr.scrollWidth / 2 / 70) + 's'); })();   // gizliyken ölçülen 0 uzunluk bandı hızlandırmasın
  }

  // ── hisse detayı ──
  async function openStock(code){
    const s = BA.stock(code); if(!s) return;
    const rel = ((BA.state.news && BA.state.news.items) || []).filter(i => (i.tickers || []).includes(code)).slice(0, 6);
    const isStock = s.k === 'hisse';
    $('#sheetBody').innerHTML = `<div class="sh-head" style="--c:${secColor(s.sec)}"><h2>${esc(s.s)}</h2><small>${esc(s.n)} · ${esc(s.sec)}</small>
        <div class="sh-price"><strong>${mprice(s)}${isStock ? ' ₺' : ''}</strong><span class="chip ${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</span></div></div>
      <div class="sh-rng"><button class="on" data-r="1g">1 gün</button><button data-r="1a">1 ay</button></div>
      <div class="sh-chart" id="shChart">${spark(s.spark, 600, 140, { base:s.pc, upColor:'#7ee0c3', downColor:'#ff8a80' })}</div>
      <div class="sh-body"><dl>
        <dt>Önceki kapanış</dt><dd>${price(s.pc)}</dd><dt>Gün aralığı</dt><dd>${s.lo != null ? price(s.lo) + ' – ' + price(s.hi) : '—'}</dd>
        ${isStock ? `<dt>İşlem hacmi</dt><dd>${s.tv ? big(s.tv) + ' ₺' : '—'}</dd>` : ''}<dt>1 ay</dt><dd class="${dir(s.m1)}">${pct(s.m1)}</dd>
        <dt>Form (5 gün)</dt><dd><span class="form">${(s.form || []).map(f => `<i class="${f}">${f}</i>`).join('') || '—'}</span></dd>
      </dl>
      ${rel.length ? `<h4>İlgili analiz ve haberler</h4><div class="sh-news">${rel.map(i => `<a href="${esc(i.link || '#')}" target="_blank" rel="noopener">${esc(i.title)}<small>${esc(i.kind)} · ${esc(i.author || i.source)} · ${BA.ago(i.time)}</small></a>`).join('')}</div>` : ''}
      <div class="sh-actions">${isStock ? `<button data-star="${s.s}">${watch.includes(s.s) ? '★ Takipten çıkar' : '☆ Takip et'}</button>` : ''}</div>
      <p class="legal" style="margin:14px 0 0">Yatırım tavsiyesi değildir. Fiyatlar gecikmeli olabilir.</p></div>`;
    const dlg = $('#sheet'); if(!dlg.open) dlg.showModal();
    $('#sheetBody .sh-rng').addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if(!b) return;
      $('#sheetBody .sh-rng').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      if(b.dataset.r === '1g'){ $('#shChart').innerHTML = spark(s.spark, 600, 140, { base:s.pc, upColor:'#7ee0c3', downColor:'#ff8a80' }); return; }
      $('#shChart').innerHTML = '<div class="empty" style="color:#9fc7c0">Yükleniyor…</div>';
      try { const r = await BA.getJSON('/api/chart?s=' + code); $('#shChart').innerHTML = spark(r.closes, 600, 140, { upColor:'#7ee0c3', downColor:'#ff8a80' }); }
      catch(err){ $('#shChart').innerHTML = '<div class="empty" style="color:#9fc7c0">Grafik alınamadı.</div>'; }
    });
  }
  document.addEventListener('click', (e) => {
    const st = e.target.closest('[data-star]');
    if(st){ e.stopPropagation(); toggleWatch(st.dataset.star); if($('#sheet').open) openStock(st.dataset.star); return; }
    const el = e.target.closest('[data-s]');
    if(el && !e.target.closest('a')) openStock(el.dataset.s);
  });
  document.addEventListener('keydown', (e) => { if(e.key === 'Enter' && e.target.matches('.row')) openStock(e.target.dataset.s); });

  BA.onUpdate(() => { header(); renderScope(); renderTiles(); renderBreadth(); renderList(); renderNews(); renderLeague(); renderWatch(); renderTicker(); });
  setInterval(header, 15000); header();
})();
