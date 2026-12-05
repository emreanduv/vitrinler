// Sümer Vitrini — uygulama görünümü (telefon / tablet / masaüstü). Yayın görünümü için yayin.js.
(function(){
  if(SA.qs.get('yayin') === '1') return;
  const { esc, kindChip, kindColor, kindIcon, yearLabel, num } = SA;
  const $ = (s) => document.querySelector(s);
  $('#crest').innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6l3.2 7.6 8.2.6-6.3 5.3 2 8-7.1-4.4-7.1 4.4 2-8-6.3-5.3 8.2-.6z" fill="#ffe08a" stroke="#5a3a12" stroke-width="1.6"/><path d="M14 90h72v-12H14zM22 78h56V66H22zM31 66h38V54H31zM39 54h22V44H39z" fill="#f2e3c0" stroke="#3b2410" stroke-width="3" stroke-linejoin="round"/><path d="M46 90V70h8v20" fill="#3b2410"/></svg>`;

  // ── kaydedilenler (yalnız bu cihazda) ──
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem('sa_saved') || '[]'); } catch(e){}
  const persist = () => { try { localStorage.setItem('sa_saved', JSON.stringify(saved)); } catch(e){} };
  const isSaved = (id) => saved.includes(id);
  function toggleSave(id){
    saved = isSaved(id) ? saved.filter(x => x !== id) : [...saved, id];
    persist(); toast(isSaved(id) ? '⭐ Kaydedildi' : 'Kayıttan çıkarıldı'); renderAll();
  }
  function toast(t){ const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 1800); }

  // ── sekmeler ──
  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]'); if(!b) return;
    document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + b.dataset.tab));
    scrollTo({ top:0 });
  });

  function header(){
    const n = SA.ist(), c = SA.state.corpus, mo = SA.moon();
    $('#clock').textContent = `${SA.two(n.getHours())}:${SA.two(n.getMinutes())}`;
    const bab = SA.babMonth(SA.ekler().aylar);
    $('#subline').textContent = `Kil Tabletler · ${mo.icon} ${mo.name}${bab ? ` · ${bab} ayı ≈` : ''}`;
    $('#demo').hidden = !(c && c.demo);
    $('#sess').textContent = c ? `📜 ${c.tablets.length} TABLET` : SA.state.corpusError ? 'SUNUCUYA ULAŞILAMADI' : 'BAĞLANIYOR';
  }

  // ── tabletler ──
  let kind = '', q = '';
  const norm = (s) => (s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
  function matches(t){
    if(kind && t.tur !== kind && !(kind === 'Akadca' && t.dil === 'Akadca')) return false;
    if(!q) return true;
    return norm([t.baslik, t.ne, t.bilgi, t.yer, t.muze, ...(t.kisiler || []), ...(t.satirlar || [])].join(' ')).includes(norm(q));
  }
  function card(t){
    return `<button class="tcard" data-t="${esc(t.id)}" style="--k:${kindColor(t.tur)}">
      <span class="tc-top">${kindChip(t.tur)}<small>${esc(yearLabel(t.yil))} · ${esc(t.yer.split(',')[0])}</small>${isSaved(t.id) ? '<b class="star">★</b>' : ''}</span>
      <b class="tc-t">${esc(t.baslik)}</b>
      <span class="tc-l"><i class="cun">${esc(t.isaret || '𒀭')}</i>${esc(t.satirlar[0] || '')}</span>
      <small class="tc-n">${esc(t.ne)}</small></button>`;
  }
  function renderDaily(){
    const t = SA.daily();
    if(!t){ $('#daily').innerHTML = ''; return; }
    $('#daily').innerHTML = `<button class="daily" data-t="${esc(t.id)}"><span class="d-k">✨ Günün tableti</span><b>${esc(t.baslik)}</b>
      <span class="d-l">“${esc(t.satirlar[0])}”</span><span class="d-m">${kindChip(t.tur)} <small>${esc(t.yer)} · ${esc(t.donem)}</small></span><i class="d-cu cun">${esc(SA.glyphs(t.id, 7))}</i></button>`;
  }
  function renderKinds(){
    const T = SA.tablets(), K = [...new Set(T.map(t => t.tur))];
    $('#kinds').innerHTML = [['', 'Tümü'], ...K.map(k => [k, `${kindIcon(k)} ${k}`]), ['Akadca', '🏺 Akadca']].map(([k, l]) => `<button class="${k === kind ? 'on' : ''}" data-k="${esc(k)}">${l}</button>`).join('');
  }
  $('#kinds').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if(!b) return; kind = b.dataset.k; renderKinds(); renderList(); });
  $('#q').addEventListener('input', (e) => { q = e.target.value.trim(); renderList(); });
  function renderList(){
    if(!SA.state.corpus){ $('#list').innerHTML = `<div class="empty">${SA.state.corpusError ? 'Sunucuya ulaşılamadı. Bilgisayarda <b>start.command</b> çalışıyor mu?' : 'Tabletler yükleniyor…'}</div>`; return; }
    const L = SA.tablets().filter(matches).sort((a, b) => a.yil - b.yil);
    $('#list').innerHTML = L.map(card).join('') || '<div class="empty">Bu aramaya uyan tablet yok.</div>';
  }

  // ── tablet okuyucu ──
  function openTablet(id){
    const t = SA.tablet(id); if(!t) return;
    const w = t.live && t.live.wiki, e = t.live && t.live.etcsl, G = SA.godsIn(t);
    $('#sheetBody').innerHTML = `
      <div class="sh-head" style="--c:${kindColor(t.tur)}"><small>${kindIcon(t.tur)} ${esc(t.tur)} · ${esc(t.dil)} · ${esc(t.donem)}</small><h2>${esc(t.baslik)}</h2>${t.ozgun && t.ozgun !== '—' ? `<em class="sh-oz">${esc(t.ozgun)}</em>` : ''}<i class="sh-cu cun">${esc(SA.glyphs(t.id, 10))}</i></div>
      <div class="sh-body">
        <p class="sh-ne">${esc(t.ne)}</p>
        <ol class="reader">${t.satirlar.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        <p class="note">Serbest Türkçe anlatım (kısaltılmış).</p>
        <div class="know"><b>💡 Biliyor muydun?</b> ${esc(t.bilgi)}</div>
        <dl><dt>Buluntu yeri</dt><dd>${esc(t.yer)}</dd><dt>Bugün nerede</dt><dd>${esc(t.muze)}</dd><dt>Dönem</dt><dd>${esc(t.donem)}</dd><dt>Kişiler</dt><dd>${esc((t.kisiler || []).join(', '))}</dd>${e && e.lines ? `<dt>Uzunluk</dt><dd>~${num(e.lines)} satır</dd>` : ''}</dl>
        ${G.length ? `<h4>🏛️ Geçen tanrılar</h4><div class="gchips">${G.map(g => `<button class="gchip" data-g="${esc(g.id)}" style="--g:${g.renk}"><i class="cun">${esc(g.isaret)}</i>${esc(g.ad)}</button>`).join('')}</div>` : ''}
        ${e && e.excerpt ? `<h4>🇬🇧 ETCSL çevirisinden (satır ${esc(e.range)})</h4><blockquote class="en">“${esc(e.excerpt)}”</blockquote>` : ''}
        ${w ? `<h4>📖 Wikipedia (${w.lang === 'tr' ? 'Türkçe' : 'İngilizce'})</h4><div class="wk">${w.thumb ? `<img src="${esc(w.thumb)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<p>${esc(w.extract)}</p></div>` : ''}
        <div class="sh-actions">
          <button data-save="${esc(t.id)}">${isSaved(t.id) ? '★ Kayıtlı' : '☆ Kaydet'}</button>
          ${t.link ? `<a class="btn" href="${esc(t.link)}" target="_blank" rel="noopener">Tam metin · ETCSL ↗</a>` : ''}
          ${w && w.url ? `<a class="btn" href="${esc(w.url)}" target="_blank" rel="noopener">Wikipedia ↗</a>` : ''}
          <button data-share="${esc(t.id)}">📤 Paylaş</button>
        </div>
      </div>`;
    { const d = $('#sheet'); if(!d.open) d.showModal(); d.scrollTop = 0; }
  }
  function openGod(id){
    const g = SA.gods().find(x => x.id === id); if(!g) return;
    const w = g.live && g.live.wiki, T = SA.tablets().filter(t => SA.godsIn(t).some(x => x.id === id));
    $('#sheetBody').innerHTML = `
      <div class="sh-head god" style="--c:${g.renk}"><small>🏛️ ${esc(g.sehir)} · ${esc(g.tapinak)}</small><h2>${esc(g.ad)}${g.akad !== g.ad ? ` <span>· ${esc(g.akad)}</span>` : ''}</h2><i class="sh-cu cun">${esc(g.isaret)}</i></div>
      <div class="sh-body">
        <dl><dt>Alanı</dt><dd>${esc(g.alan)}</dd><dt>Şehri</dt><dd>${esc(g.sehir)}</dd><dt>Tapınağı</dt><dd>${esc(g.tapinak)}</dd><dt>Simgesi</dt><dd>${esc(g.simge)}</dd></dl>
        ${w ? `<div class="wk">${w.thumb ? `<img src="${esc(w.thumb)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<p>${esc(w.extract)}</p></div>${w.url ? `<p><a href="${esc(w.url)}" target="_blank" rel="noopener">Wikipedia'da oku ↗</a></p>` : ''}` : ''}
        <h4>📜 Geçtiği tabletler (${T.length})</h4><div class="cards">${T.map(card).join('') || '<p class="hint">Arşivde henüz yok.</p>'}</div>
      </div>`;
    { const d = $('#sheet'); if(!d.open) d.showModal(); d.scrollTop = 0; }
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-t]'); if(t){ e.preventDefault(); openTablet(t.dataset.t); return; }
    const g = e.target.closest('[data-g]'); if(g){ openGod(g.dataset.g); return; }
    const s = e.target.closest('[data-save]'); if(s){ toggleSave(s.dataset.save); openTablet(s.dataset.save); return; }
    const sh = e.target.closest('[data-share]');
    if(sh){
      const t = SA.tablet(sh.dataset.share);
      const text = `${t.baslik}\n\n“${t.satirlar.slice(0, 3).join(' ')}”\n\n· Sümer Vitrini`;
      if(navigator.share) navigator.share({ title:t.baslik, text }).catch(() => {});
      else if(navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast('📋 Panoya kopyalandı'), () => {});
    }
  });

  // ── tanrılar ──
  function renderGods(){
    const G = SA.gods();
    $('#gods').innerHTML = G.map(g => `<button class="god" data-g="${esc(g.id)}" style="--g:${g.renk}"><i class="cun">${esc(g.isaret)}</i><b>${esc(g.ad)}</b><small>${g.akad !== g.ad ? esc(g.akad) + ' · ' : ''}${esc(g.sehir)}</small><span>${esc(g.alan)}</span></button>`).join('') || '<div class="empty">Yükleniyor…</div>';
  }

  // ── kronoloji + haberler ──
  function renderTimeline(){
    const K = [...(SA.ekler().kronoloji || [])].sort((a, b) => a.y - b.y);
    const near = (y) => SA.tablets().filter(t => Math.abs(t.yil - y) < 60).slice(0, 2);
    $('#timeline').innerHTML = `<ol class="tl">${K.map(k => `<li class="${k.y > 1800 ? 'mod' : ''}"><em>${esc(k.t)}</em><b>${esc(k.b)}</b><span>${esc(k.m)}</span>${near(k.y).map(t => `<button class="tl-t" data-t="${esc(t.id)}">📜 ${esc(t.baslik)}</button>`).join('')}</li>`).join('')}</ol>`;
  }
  function renderNews(){
    const N = SA.news();
    $('#news').innerHTML = N.slice(0, 20).map(n => `<article class="art"><div class="k"><span class="au">${esc(n.source)}</span> · ${esc(SA.ago(n.time))}${n.lang === 'en' ? ' · 🇬🇧' : ''}</div><h3>${n.link ? `<a href="${esc(n.link)}" target="_blank" rel="noopener">${esc(n.title)}</a>` : esc(n.title)}</h3>${n.summary ? `<p>${esc(n.summary)}</p>` : ''}</article>`).join('') || `<div class="empty">${SA.state.news ? 'Son günlerde Mezopotamya ile ilgili haber bulunamadı.' : 'Haberler yükleniyor…'}</div>`;
    const H = (SA.state.news && SA.state.news.health) || [];
    $('#health').innerHTML = H.map(h => `<div><span>${h.ok ? '🟢' : '🔴'} ${esc(h.name)}</span><span>${h.ok ? h.count + ' ilgili başlık' : esc(h.err || 'hata')}</span></div>`).join('');
  }
  function renderSaved(){
    const L = saved.map(SA.tablet).filter(Boolean);
    $('#saved').innerHTML = L.map(card).join('');
    $('#saveHint').hidden = !!L.length;
  }

  // ── alt yazı ──
  let tkKey = '';
  function renderTicker(){
    const K = [...(SA.ekler().kronoloji || [])].sort((a, b) => a.y - b.y), I = SA.ekler().ilkler || [];
    const key = K.length + ':' + I.length; if(key === tkKey) return; tkKey = key;
    let ii = 0;
    const html = K.map((k, i) => `<span><em>${esc(k.t)}</em><b>${esc(k.b)}</b> ${esc(k.m)}</span>` + ((i + 1) % 3 === 0 && I.length ? `<span class="ilk">✨ ${esc(I[ii++ % I.length])}</span>` : '')).join('');
    const tr = $('#track'); tr.innerHTML = html + html;
    requestAnimationFrame(() => tr.style.setProperty('--D', Math.max(60, tr.scrollWidth / 2 / 60) + 's'));
  }

  // ── keşfet ──
  function renderMyName(){
    const v = $('#myName').value.trim(), c = SA.cuneName(v || 'Gılgamış');
    $('#myTab').innerHTML = `<b class="cun">${esc(c.glyphs)}</b><span>${esc(c.hece)}</span><em>${esc(v || 'Gılgamış')}${v ? '' : ' · örnek'}</em>`;
  }
  $('#myName').addEventListener('input', renderMyName);
  let openEp = null;
  function renderSeries(){
    const B = (SA.gilgamis().bolumler || []), cur = SA.weekEpisode();
    if(openEp == null && cur) openEp = cur.no;
    $('#series').innerHTML = B.map(b => `<details class="ep ${cur && b.no === cur.no ? 'now' : ''}" ${b.no === openEp ? 'open' : ''} data-ep="${b.no}"><summary><b>${['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'][b.no - 1]}</b> ${esc(b.baslik)}${cur && b.no === cur.no ? ' <i>bu hafta</i>' : ''}</summary><ol class="reader">${b.satirlar.map(l => `<li>${esc(l)}</li>`).join('')}</ol></details>`).join('') || '<div class="empty">Yükleniyor…</div>';
  }
  $('#series').addEventListener('toggle', (e) => { const d = e.target.closest('[data-ep]'); if(d && d.open) openEp = Number(d.dataset.ep); }, true);
  function renderSky(){
    const G = SA.gok(); if(!G.burclar){ $('#skyBox').innerHTML = ''; return; }
    const K = SA.sky(), B = G.burclar, P = G.gezegenler || {}, mo = K.moon;
    const V = { aksam:'🌆 akşam', sabah:'🌅 şafak', kayip:'☀️ görünmez' };
    $('#skyBox').innerHTML = `<div class="sky"><div class="sky-m">${mo.icon}<b>${esc(mo.name)} · %${mo.ill}</b><small>Ay, Babil burcu ${esc(B[K.burc(mo.lon)].bab)} (“${esc(B[K.burc(mo.lon)].anlam)}”) içinde</small></div>
      ${['venus', 'jupiter', 'mars', 'saturn', 'mercury'].map(p => { const q = K.planets[p], m = P[p] || {}; return `<div class="sky-p ${q.vis}"><b>${esc(m.ad || p)}</b><span>${esc(m.bab || '')}</span><em>${V[q.vis]}</em></div>`; }).join('')}
      <p class="note">Konumlar yaklaşıktır (±2°). Babil burçları yıldızlara göredir.</p></div>`;
  }
  function renderEsle(){
    const E = SA.esle().filter(e => SA.tablet(e.tablet));
    $('#esleList').innerHTML = E.map(e => { const t = SA.tablet(e.tablet); return `<button class="tcard bo-c" data-t="${esc(t.id)}" style="--k:#0f766e"><small class="tc-n">📰 ${esc(e.haber.source)} · ${esc(SA.ago(e.haber.time))}</small><b class="tc-t">${esc(e.haber.title)}</b><span class="tc-l"><i class="cun">${esc(t.isaret)}</i>“${esc(t.satirlar[e.satir] || t.satirlar[0])}”</span><small class="tc-n">${esc(t.baslik)} · ${esc(yearLabel(t.yil))}</small></button>`; }).join('') || '<div class="empty">Bugünün başlıklarıyla eşleşme bekleniyor…</div>';
  }
  function renderMyths(){
    const H = { efsane:['❌ Efsane', '#c0262d'], kismen:['🟡 Kısmen doğru', '#c98a12'], gercek:['✅ Gerçek', '#1f8a4c'] };
    $('#mythList').innerHTML = SA.efsaneler().map(f => `<details class="myth" style="--h:${(H[f.hukum] || H.kismen)[1]}"><summary><b>“${esc(f.iddia)}”</b><span class="mh">${(H[f.hukum] || H.kismen)[0]}</span></summary><p><b>📜 Tabletler:</b> ${esc(f.tablet)}</p><p><b>🔬 Bilim:</b> ${esc(f.bilim)}</p><p class="mk">${esc(f.kisaca)}</p><small class="tc-n">İddia: ${esc(f.kim)}</small></details>`).join('');
  }

  function renderAll(){ header(); renderDaily(); renderKinds(); renderList(); renderGods(); renderTimeline(); renderNews(); renderSaved(); renderTicker(); renderMyName(); renderSeries(); renderSky(); renderEsle(); renderMyths(); }
  SA.onUpdate(renderAll);
  setInterval(header, 20000);
})();
