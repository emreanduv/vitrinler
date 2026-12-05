// Fırsat Akışı — yayın sahneleri: “Fırsat Golü” ve “Pars Yolculukta”.
// Ara ekran sırasına dönüşümlü girer; her sahne bir sayfa süresi (varsayılan 10 sn) oynar ve gerçek kampanyaları gösterir.
(function(){
  if(typeof INTERSTITIALS === 'undefined') return;
  const svg = () => window.PARS_SVG || '';
  const face = () => svg().replace('viewBox="0 0 200 150"', 'viewBox="104 2 78 80"');
  const esc = (s) => (typeof escapeHTML === 'function' ? escapeHTML(s) : String(s));
  const offer = (d) => (typeof offerHTML === 'function' ? offerHTML(d) : esc(d.offer));

  // Sahnelerde gösterilecek fırsatlar: en yeniden başlayarak sırayla, her sahnede farklıları.
  let cursor = 0, kidCursor = 0;
  function pickDeals(n, preferKids){
    const pool = activeDeals().filter(d => (typeof concrete !== 'function' || concrete(d)) && !d.stale);
    const fresh = typeof freshOrder === 'function' ? freshOrder(pool) : pool;
    // Yerli ve milli fırsatlar sahnelerde önce gelir (izleyici isteği)
    const ordered = typeof isYerli === 'function' ? [...fresh.filter(isYerli), ...fresh.filter(d => !isYerli(d))] : fresh;
    const out = [], used = new Set();
    if(preferKids){
      const kids = ordered.filter(d => d.kids || /Oyuncak|Çocuk|Anne & Bebek/.test(d.category));
      if(kids.length){ const k = kids[kidCursor++ % kids.length]; out.push(k); used.add(k.id); }
    }
    for(let tries = 0; out.length < n && tries < ordered.length; tries++){
      const d = ordered[cursor++ % ordered.length];
      if(!used.has(d.id) && !out.some(x => merchantKey(x.store) === merchantKey(d.store))){ out.push(d); used.add(d.id); }
    }
    return out;
  }
  const after = (ms, fn) => setTimeout(() => { const s = document.querySelector('.interstitial:not([hidden]) .scene'); if(s) fn(s); }, ms);
  const secs = () => (typeof PAGE_SECONDS === 'number' ? PAGE_SECONDS : 10);

  // ───────────── ⚽ FIRSAT GOLÜ ─────────────
  let golCount = 0;
  function golSahnesi(){
    const [d] = pickDeals(1, golCount++ % 2 === 1);
    if(!d) return INTERSTITIALS[0]();
    const club = d.club || 'neutral';
    const crowd = Array.from({ length: 240 }, (_, i) => `<i style="--d:${(i * 37 % 100) / 100}s;--c:${['#ffd23f','#173b40','#e3262c','#ffffff','#1f8a70','#ed713c'][i % 6]}"></i>`).join('');
    const T = secs();
    after(T * 220, (s) => { s.querySelector('.sg-pars').classList.remove('walking'); s.classList.add('kicked'); });
    after(T * 280, (s) => { s.classList.add('goal'); s.querySelector('.sg-score-1').textContent = '1'; });
    return `<div class="scene scene-gol club-${club}" style="--T:${T}s">
      <div class="sg-sky"></div>
      <div class="sg-crowd">${crowd}</div>
      <div class="sg-board"><b>FISTIK</b><span><em class="sg-score-1">0</em><i>–</i><em>0</em></span><b>PAHALILIK</b></div>
      <div class="sg-pitch"><div class="sg-line"></div></div>
      <div class="sg-goal"><div class="sg-net"></div></div>
      <div class="sg-ball"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#fff" stroke="#222" stroke-width="2"/><path d="M20 11l7 5-3 8h-8l-3-8z" fill="#222"/><path d="M20 2v9M27 16l9-3M24 24l6 8M16 24l-6 8M13 16l-9-3" stroke="#222" stroke-width="2"/></svg></div>
      <div class="sg-pars pars walking"><div class="pars-sprite">${svg()}</div></div>
      <div class="sg-gool">GOOOL!</div>
      <div class="sg-banner">
        <small>⚽ FIRSAT GOLÜ · ${esc(d.store)}</small>
        <strong>${offer(d)}</strong>
        <p>${esc(d.title)}</p>
      </div>
    </div>`;
  }

  // ───────────── 🚗 PARS YOLCULUKTA ─────────────
  let yolCount = 0;
  const SKYLINE = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='1400' height='220' viewBox='0 0 1400 220'><g fill='#9fb7bb'><rect x='0' y='170' width='1400' height='50'/><path d='M60 170v-60h10v-20l5-12 5 12v20h10v60z'/><path d='M150 170a70 55 0 0 1 140 0z'/><rect x='214' y='90' width='12' height='30'/><path d='M120 170v-120l4-14 4 14v120z'/><path d='M312 170v-120l4-14 4 14v120z'/><path d='M180 120a40 30 0 0 1 80 0z'/><rect x='420' y='120' width='70' height='50'/><rect x='500' y='100' width='50' height='70'/><path d='M640 170v-110l18-40 18 40v110z'/><rect x='652' y='40' width='12' height='14' fill='#b8cdd0'/><path d='M760 170a55 42 0 0 1 110 0z'/><path d='M740 170v-95l3-10 3 10v95z'/><path d='M884 170v-95l3-10 3 10v95z'/><rect x='960' y='130' width='90' height='40'/><rect x='1060' y='110' width='40' height='60'/><path d='M1150 170a60 46 0 0 1 120 0z'/><path d='M1300 170v-70h14v70z'/></g></svg>`);
  const HILLS = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='200' viewBox='0 0 1200 200'><path d='M0 200V120C120 60 220 60 340 110S560 40 700 90 940 150 1060 80 1200 100 1200 100V200z' fill='#c9dfc3'/><path d='M0 200V160C160 120 300 130 420 150S700 110 860 140 1100 170 1200 150V200z' fill='#a9cf9f'/></svg>`);
  function yolculuk(){
    const deals = pickDeals(1, yolCount++ % 2 === 0);  // tek pano: en az 5 sn okunabilsin
    if(!deals.length) return INTERSTITIALS[0]();
    const T = secs();
    const bill = (d, i) => `<div class="sy-bill sy-bill-${i}" style="--bd:${i === 0 ? .4 : T * .5}s">
        <div class="sy-board"><small>${d.kids ? '🧸 ' : ''}${esc(d.store)}</small><strong>${offer(d)}</strong><p>${esc(d.title)}</p></div>
        <div class="sy-posts"><i></i><i></i></div></div>`;
    return `<div class="scene scene-yol" style="--T:${T}s">
      <div class="sy-sky"><span class="sy-sun"></span>
        <span class="sy-balloon b1"><i></i></span><span class="sy-balloon b2"><i></i></span><span class="sy-balloon b3"><i></i></span>
      </div>
      <div class="sy-skyline" style="background-image:url(&quot;${SKYLINE}&quot;)"></div>
      <div class="sy-hills" style="background-image:url(&quot;${HILLS}&quot;)"></div>
      <div class="sy-ribbon">🚗 FISTIK YOLCULUKTA · <b>yol üstündeki fırsatlar</b></div>
      ${deals.map(bill).join('')}
      <div class="sy-road"><div class="sy-dash"></div></div>
      <div class="sy-car">
        <div class="sy-driver">${face()}</div>
        <svg class="sy-body" viewBox="0 0 300 150">
          <path d="M20 96 C22 70 40 62 70 60 L102 30 C110 22 120 20 134 20 L196 20 C210 20 220 26 228 36 L254 62 C276 64 290 74 290 96 L290 108 C290 114 286 118 280 118 L28 118 C22 118 18 114 18 108 Z" fill="#e3262c"/>
          <path d="M112 34 L132 30 L132 60 L84 60 Z" fill="#bfe6ee"/><path d="M146 30 L196 30 C206 30 212 34 218 42 L236 60 L146 60 Z" fill="#bfe6ee" opacity=".35"/>
          <rect x="24" y="84" width="22" height="10" rx="4" fill="#ffd23f"/><rect x="266" y="84" width="20" height="10" rx="4" fill="#ffefc2"/>
          <path d="M150 72 h40" stroke="#a51a1f" stroke-width="4" stroke-linecap="round"/>
          <text x="196" y="102" font-family="Arial Black,Arial" font-weight="900" font-size="20" fill="#fff">FIRSAT</text>
        </svg>
        <svg class="sy-wheel w1" viewBox="0 0 60 60"><circle cx="30" cy="30" r="27" fill="#222"/><circle cx="30" cy="30" r="14" fill="#ddd"/><path d="M30 16v28M16 30h28M20 20l20 20M40 20L20 40" stroke="#888" stroke-width="3"/></svg>
        <svg class="sy-wheel w2" viewBox="0 0 60 60"><circle cx="30" cy="30" r="27" fill="#222"/><circle cx="30" cy="30" r="14" fill="#ddd"/><path d="M30 16v28M16 30h28M20 20l20 20M40 20L20 40" stroke="#888" stroke-width="3"/></svg>
        <span class="sy-puff"></span><span class="sy-puff p2"></span>
      </div>
      <div class="sy-sign">ANADOLU ➜</div>
    </div>`;
  }


  // ───────────── 🐆 FİYAT AVI (labirent) ─────────────
  // Pars labirentte ₺ toplar, “PAHALI” canavarlarını yakaladıkça içlerinden fırsat çıkar.
  const ROUTE = [[70,630],[420,630],[420,430],[170,430],[170,210],[600,210],[600,80],[930,80],[930,370],[690,370],[690,630],[930,630]];
  const DECOYS = 'M70 630V80H420M300 80V210M300 430V630M600 210V430H420M690 370V210H780M800 80V210M930 370V520M540 630V520H690';
  const MONSTER_COLORS = ['#e3262c','#8e3bd1','#ed713c'];
  function monster(i, x, y){
    const c = MONSTER_COLORS[i % 3];
    return `<g class="mz-mon" transform="translate(${x} ${y})"><g class="mz-mon-body">
      <path d="M-34 -30 h52 l20 30 l-20 30 h-52 a8 8 0 0 1 -8 -8 v-44 a8 8 0 0 1 8 -8z" fill="${c}" stroke="#2a0d0d" stroke-width="4"/>
      <circle cx="26" cy="0" r="6" fill="#0f2a30"/>
      <path d="M-30 -14 l14 6 M-2 -14 l-14 6" stroke="#2a0d0d" stroke-width="4" stroke-linecap="round"/>
      <circle cx="-22" cy="-2" r="5" fill="#fff"/><circle cx="-8" cy="-2" r="5" fill="#fff"/><circle cx="-21" cy="-1" r="2.5" fill="#000"/><circle cx="-9" cy="-1" r="2.5" fill="#000"/>
      <path d="M-30 14 l5 -6 l5 6 l5 -6 l5 6 l5 -6 l5 6" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
      <text x="-14" y="-38" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="20" fill="#ffd6d6">PAHALI</text>
    </g></g>`;
  }
  function labirent(){
    const deals = pickDeals(3, true);
    if(!deals.length) return INTERSTITIALS[0]();
    const T = secs(), move = T * .82, start = .5;
    // yol uzunluğu ve noktaların zamanı
    const segs = []; let total = 0;
    for(let i = 1; i < ROUTE.length; i++){ const [x1,y1] = ROUTE[i-1], [x2,y2] = ROUTE[i]; const len = Math.abs(x2-x1) + Math.abs(y2-y1); segs.push({ x1, y1, x2, y2, from: total, len }); total += len; }
    const at = (dist) => { const s = segs.find(g => dist <= g.from + g.len) || segs[segs.length-1]; const k = (dist - s.from) / s.len; return [s.x1 + (s.x2 - s.x1) * k, s.y1 + (s.y2 - s.y1) * k]; };
    const tAt = (dist) => start + move * dist / total;
    const coins = []; for(let d = 40; d < total; d += 44){ const [x,y] = at(d); coins.push(`<g class="mz-coin" transform="translate(${x} ${y})"><set attributeName="opacity" to="0" begin="${tAt(d).toFixed(2)}s" fill="freeze"/><ellipse rx="8" ry="9" cy="2" fill="#b8742f"/><path d="M-8 -1 C-6 -9 6 -9 8 -1 C4 -4 -4 -4 -8 -1Z" fill="#6b3a12"/></g>`); }
    const catchAt = [.3, .62, .9].slice(0, deals.length).map(f => f * total);
    const mons = catchAt.map((d, i) => { const [x,y] = at(d); const t = tAt(d); return monster(i, x, y).replace('<g class="mz-mon-body">', `<g class="mz-mon-body"><animateTransform attributeName="transform" type="scale" values="1;1.5;0" keyTimes="0;.4;1" dur=".5s" begin="${t.toFixed(2)}s" fill="freeze"/>`)
      + `<g transform="translate(${x} ${y})" opacity="0"><set attributeName="opacity" to="1" begin="${t.toFixed(2)}s" fill="freeze"/><set attributeName="opacity" to="0" begin="${(t+.9).toFixed(2)}s" fill="freeze"/><path d="M0 -60 L14 -18 L58 -18 L22 8 L36 50 L0 24 L-36 50 L-22 8 L-58 -18 L-14 -18Z" fill="#ffd23f" stroke="#fff" stroke-width="4"/><text y="8" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="22" fill="#173b40">%</text></g>`; }).join('');
    const path = 'M' + ROUTE.map(p => p.join(' ')).join(' L');
    const counter = (n) => after(n, (s) => { const el = s.querySelector('.mz-count b'); if(el) el.textContent = String(+el.textContent + 1); });
    catchAt.forEach(d => counter(tAt(d) * 1000 + 150));
    const rows = deals.map((d, i) => `<div class="mz-row" style="--rt:${(tAt(catchAt[i]) + .15).toFixed(2)}s"><span class="mz-tag" style="background:${MONSTER_COLORS[i % 3]}">YAKALANDI!</span><small>${d.kids ? '🧸 ' : ''}${esc(d.store)}</small><strong>${offer(d)}</strong><p>${esc(d.title)}</p></div>`).join('');
    return `<div class="scene scene-maze" style="--T:${T}s">
      <div class="mz-board">
        <svg class="mz-svg" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid meet">
          <rect width="1000" height="700" rx="28" fill="#1f8a70"/>
          <rect x="10" y="10" width="980" height="680" rx="22" fill="none" stroke="#7ee0c3" stroke-width="6" stroke-dasharray="2 14" stroke-linecap="round"/>
          <path d="${DECOYS}" fill="none" stroke="#0f2a30" stroke-width="78" stroke-linecap="square" stroke-linejoin="round"/>
          <path d="${path}" fill="none" stroke="#0f2a30" stroke-width="78" stroke-linecap="square" stroke-linejoin="round"/>
          <path d="${path}" fill="none" stroke="#ffd23f" stroke-width="5" stroke-dasharray="${total}" stroke-dashoffset="${total}" opacity=".55"><animate attributeName="stroke-dashoffset" from="${total}" to="0" begin="${start}s" dur="${move}s" fill="freeze"/></path>
          <g fill="#ffd23f">${coins.join('')}</g>
          ${mons}
          <g class="mz-pars"><animateMotion path="${path}" begin="${start}s" dur="${move}s" fill="freeze" calcMode="linear"/>
            <g transform="translate(-46 -50)"><svg width="92" height="94" viewBox="104 2 78 80" overflow="hidden">${svg().replace(/<svg[^>]*>/, '').replace('</svg>', '')}</svg></g>
          </g>
        </svg>
      </div>
      <div class="mz-side">
        <div class="mz-head">🌰 FINDIK AVI<small>Fıstık fındık toplarken pahalılık canavarlarını yakalıyor</small></div>
        <div class="mz-count">Yakalanan: <b>0</b> / ${deals.length}</div>
        ${rows}
      </div>
    </div>`;
  }

  // Ara ekran sırasına dönüşümlü ekle: son günler, GOL, yerli, YOLCULUK, kartlar, GOL, taraftar, YOLCULUK, dost, çağrı
  const base = INTERSTITIALS.slice();
  // base: sonGun, yerliVitrin, kartlar, taraftar, dostVitrini, cagri
  const order = [base[0], golSahnesi, base[1], yolculuk, base[2], labirent, base[3], golSahnesi, base[4], yolculuk, base[5], labirent];
  INTERSTITIALS.splice(0, INTERSTITIALS.length, ...order);
  // Ara ekran (sahne dahil) her 4 sayfada bir gelsin: daha hareketli bir yayın
  window.FA_SCENES = { golSahnesi, yolculuk, labirent };
  // Kontrol adresi: ?yayin=1&sahne=gol | yol | labirent → sahne sayfa açılır açılmaz oynar.
  const want = { gol: golSahnesi, yol: yolculuk, yolculuk, labirent, maze: labirent }[new URLSearchParams(location.search).get('sahne') || ''];
  if(want) setTimeout(() => { if(!document.body.classList.contains('broadcast-mode') || document.body.classList.contains('mgr-mode')) return; interstitialIndex = INTERSTITIALS.indexOf(want); showInterstitial(); restartProgress(); }, 900);
})();
