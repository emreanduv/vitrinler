/* Futbol Vitrini · Salon motoru — basketbol ve voleybol canlandırmalarının ortak çizim katmanı.
   Kaptan Mecit'in yayın motorunun salon (kapalı spor salonu) çatalı:
   · kamera hep yataya bakar, görüntü merceği kaydırılır (dikey çizgiler dik kalır: yayın kamerası görüntüsü)
   · parke / taraflex zemin önceden çizilmiş dokudan, üçgen üçgen perspektife oturtulur
   · alt ve üst tribün, loca camları, çatı fasyasında LED reklam halkası, tavanda dört yüzlü skor küpü
   · oyuncular Kaptan Mecit'in TV oyuncu çizimiyle: gölge, gövde ışığı, yürüyüş, arkadan forma numarası
   · panolarda yalnız Mr. Anduv! markası, oyunları, uygulamaları ve sosyal medya hesapları
   Bir Mr. Anduv! yapımıdır. */
window.SALON = (function(){
  const Q = new URLSearchParams(location.search);
  const cv = document.getElementById('cv'), g = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  function resize(){ DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.setTransform(DPR, 0, 0, DPR, 0, 0); }
  addEventListener('resize', resize); resize();
  const post = (o) => { try { (window.parent !== window ? window.parent : window).postMessage(Object.assign({ km:1 }, o), '*'); } catch(e){} };
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const PS = "'PS2P','Courier New',monospace";
  const hexRgb = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); const n = m ? parseInt(m[1], 16) : 0x888888; return [n >> 16, (n >> 8) & 255, n & 255]; };
  function shade(h, f){ const [r, gg, b] = hexRgb(h); const m = v => clamp(Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f), 0, 255); return '#' + [m(r), m(gg), m(b)].map(v => v.toString(16).padStart(2, '0')).join(''); }
  const lum = (h) => { const [r, gg, b] = hexRgb(h); return (r * 299 + gg * 587 + b * 114) / 1000; };

  // ───────── kamera: yataya bakar + mercek kaydırma ─────────
  const CAM = { c:[0, -18, 8], f:[0, 1, 0], r:[1, 0, 0], F:600, oy:300 };
  function setCam(c, t, fov, cy){
    let fx = t[0] - c[0], fy = t[1] - c[1]; const fl = Math.hypot(fx, fy) || 1; fx /= fl; fy /= fl;
    CAM.c = c; CAM.f = [fx, fy, 0]; CAM.r = [fy, -fx, 0];
    CAM.F = W / (2 * Math.tan((fov || 50) * Math.PI / 360));
    CAM.oy = H * (cy || .56) + CAM.F * (t[2] - c[2]) / fl;            // hedef noktası ekranın cy yüksekliğine gelsin
  }
  function P(x, y, z){
    const dx = x - CAM.c[0], dy = y - CAM.c[1], dz = (z || 0) - CAM.c[2];
    const zc = dx * CAM.f[0] + dy * CAM.f[1];
    if(zc < .4) return null;
    const k = CAM.F / zc;
    return [W / 2 + (dx * CAM.r[0] + dy * CAM.r[1]) * k, CAM.oy - dz * k, k, zc];
  }
  function poly(pts, fill, stroke, lw){
    const q = pts.map(p => P(p[0], p[1], p[2] || 0)); if(q.some(x => !x)) return false;
    g.beginPath(); q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
    if(fill){ g.fillStyle = fill; g.fill(); }
    if(stroke){ g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); }
    return true;
  }
  function line(pts, col, lw, close){
    let started = false; g.beginPath();
    for(const p of pts){ const q = P(p[0], p[1], p[2] || 0); if(!q){ started = false; continue; } if(started) g.lineTo(q[0], q[1]); else { g.moveTo(q[0], q[1]); started = true; } }
    if(close) g.closePath();
    g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.stroke();
  }
  const arc = (cx, cy, r, a0, a1, n, z) => { const o = []; for(let i = 0; i <= n; i++){ const a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z || 0]); } return o; };
  const depth = (x, y, z) => { const q = P(x, y, z); return q ? q[3] : 1e9; };

  // ───────── doku eşleme: dünya dörtgenini üçgen üçgen boya ─────────
  function tri(img, s0, s1, s2, d0, d1, d2){
    const cx = (d0[0] + d1[0] + d2[0]) / 3, cy = (d0[1] + d1[1] + d2[1]) / 3, grow = (p) => { const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * .7, p[1] + dy / l * .7]; };
    const a = grow(d0), b = grow(d1), c = grow(d2);
    const den = s0[0] * (s1[1] - s2[1]) + s1[0] * (s2[1] - s0[1]) + s2[0] * (s0[1] - s1[1]); if(Math.abs(den) < 1e-6) return;
    const m11 = (d0[0] * (s1[1] - s2[1]) + d1[0] * (s2[1] - s0[1]) + d2[0] * (s0[1] - s1[1])) / den;
    const m12 = (d0[0] * (s2[0] - s1[0]) + d1[0] * (s0[0] - s2[0]) + d2[0] * (s1[0] - s0[0])) / den;
    const m13 = (d0[0] * (s1[0] * s2[1] - s2[0] * s1[1]) + d1[0] * (s2[0] * s0[1] - s0[0] * s2[1]) + d2[0] * (s0[0] * s1[1] - s1[0] * s0[1])) / den;
    const m21 = (d0[1] * (s1[1] - s2[1]) + d1[1] * (s2[1] - s0[1]) + d2[1] * (s0[1] - s1[1])) / den;
    const m22 = (d0[1] * (s2[0] - s1[0]) + d1[1] * (s0[0] - s2[0]) + d2[1] * (s1[0] - s0[0])) / den;
    const m23 = (d0[1] * (s1[0] * s2[1] - s2[0] * s1[1]) + d1[1] * (s2[0] * s0[1] - s0[0] * s2[1]) + d2[1] * (s0[0] * s1[1] - s1[0] * s0[1])) / den;
    g.save(); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.closePath(); g.clip();
    g.transform(m11, m21, m12, m22, m13, m23);
    const sx = Math.max(0, Math.floor(Math.min(s0[0], s1[0], s2[0])) - 1), sy = Math.max(0, Math.floor(Math.min(s0[1], s1[1], s2[1])) - 1);
    const sw = Math.min(img.width - sx, Math.ceil(Math.max(s0[0], s1[0], s2[0])) - sx + 2), sh = Math.min(img.height - sy, Math.ceil(Math.max(s0[1], s1[1], s2[1])) - sy + 2);
    if(sw > 0 && sh > 0) g.drawImage(img, sx, sy, sw, sh, sx, sy, sw, sh);
    g.restore();
  }
  // img: üstten çizilmiş doku (sol üst = x0,y1); dünya: x0..x1, y0..y1, z yüksekliğinde; cell: hücre boyu (m)
  function texRect(img, x0, y0, x1, y1, z, cell){
    const nx = Math.max(1, Math.ceil((x1 - x0) / cell)), ny = Math.max(1, Math.ceil((y1 - y0) / cell)), pts = [];
    for(let j = 0; j <= ny; j++){ const row = []; for(let i = 0; i <= nx; i++){ const x = x0 + (x1 - x0) * i / nx, y = y0 + (y1 - y0) * j / ny; row.push({ s:[img.width * i / nx, img.height * (1 - j / ny)], d:P(x, y, z) }); } pts.push(row); }
    for(let j = 0; j < ny; j++) for(let i = 0; i < nx; i++){
      const A = pts[j][i], B = pts[j][i + 1], C = pts[j + 1][i + 1], D = pts[j + 1][i];
      if(!A.d || !B.d || !C.d || !D.d) continue;
      const minx = Math.min(A.d[0], B.d[0], C.d[0], D.d[0]), maxx = Math.max(A.d[0], B.d[0], C.d[0], D.d[0]), miny = Math.min(A.d[1], B.d[1], C.d[1], D.d[1]), maxy = Math.max(A.d[1], B.d[1], C.d[1], D.d[1]);
      if(maxx < -2 || minx > W + 2 || maxy < -2 || miny > H + 2) continue;
      tri(img, A.s, B.s, C.s, A.d, B.d, C.d); tri(img, A.s, C.s, D.s, A.d, C.d, D.d);
    }
  }
  // dikey dörtgene (a→b kenarı, z0..z1) doku
  function texWall(img, a, b, z0, z1, n){
    n = n || 1;
    for(let i = 0; i < n; i++){
      const t0 = i / n, t1 = (i + 1) / n;
      const x0 = lerp(a[0], b[0], t0), y0 = lerp(a[1], b[1], t0), x1 = lerp(a[0], b[0], t1), y1 = lerp(a[1], b[1], t1);
      const A = P(x0, y0, z1), B = P(x1, y1, z1), C = P(x1, y1, z0), D = P(x0, y0, z0); if(!A || !B || !C || !D) continue;
      const sA = [img.width * t0, 0], sB = [img.width * t1, 0], sC = [img.width * t1, img.height], sD = [img.width * t0, img.height];
      tri(img, sA, sB, sC, A, B, C); tri(img, sA, sC, sD, A, C, D);
    }
  }

  // ───────── kamera yönetmeni ─────────
  const DIR = { list:[], i:0, t:0, cur:null, cut:null, cutUntil:0, every:[14, 24] };
  function cams(list){ DIR.list = list; DIR.i = 0; DIR.t = 0; announce(); }
  function announce(){ const c = currentCam(); if(c){ post({ kamera:c.ad }); const el = document.getElementById('camTag'); if(el && window.parent === window) el.textContent = '📷 ' + c.ad; } }
  function currentCam(){ return DIR.cut != null ? DIR.list[DIR.cut] : DIR.list[DIR.i]; }
  function cutTo(i, secs){ if(i >= DIR.list.length || DIR.cut === i) return; DIR.cut = i; DIR.cutUntil = performance.now() + secs * 1000; DIR.cur = null; announce(); }
  function directCam(dt, S){
    if(DIR.cut != null && performance.now() > DIR.cutUntil){ DIR.cut = null; DIR.cur = null; announce(); }
    if(DIR.cut == null){ DIR.t += dt; if(DIR.t > DIR.every[0] + (DIR.i % 3) * (DIR.every[1] - DIR.every[0]) / 2){ DIR.t = 0; DIR.i = (DIR.i + 1) % DIR.list.length; DIR.cur = null; announce(); } }
    const cam = currentCam(); if(!cam) return;
    const [c, t, fov, cy] = cam.fn(S);
    if(!DIR.cur){ DIR.cur = { c:c.slice(), t:t.slice(), fov, cy }; }
    else { const k = Math.min(1, dt * 2.4); for(let i = 0; i < 3; i++){ DIR.cur.c[i] = lerp(DIR.cur.c[i], c[i], k); DIR.cur.t[i] = lerp(DIR.cur.t[i], t[i], k); } DIR.cur.fov = fov; DIR.cur.cy = cy; }
    setCam(DIR.cur.c, DIR.cur.t, DIR.cur.fov, DIR.cur.cy);
  }

  // ───────── LED panolar (Futbol Vitrini pano dili) ─────────
  const ADS = [['MR. ANDUV!', '#141414', '#f3d35a'], ['INSTAGRAM / MR. ANDUV!', '#c13584', '#ffffff'], ['TIKTOK / MR. ANDUV!', '#010101', '#25f4ee'], ['YOUTUBE / MR. ANDUV!', '#c4302b', '#ffffff'],
    ['X / MR. ANDUV!', '#0f1419', '#ffffff'], ['TWITCH / MR. ANDUV!', '#6441a5', '#ffffff'], ['KICK / MR. ANDUV!', '#0b0e0f', '#53fc18'], ['FACEBOOK / MR. ANDUV!', '#1877f2', '#ffffff'],
    ['LINKEDIN / MR. ANDUV!', '#0a66c2', '#ffffff'], ['SPOTIFY / MR. ANDUV!', '#1db954', '#0b0b0b'], ['APPLE MUSIC / MR. ANDUV!', '#fa2d48', '#ffffff'], ['AMAZON MUSIC / MR. ANDUV!', '#0b2a35', '#25d1da'],
    ['YOUTUBE MUSIC / MR. ANDUV!', '#ff0000', '#ffffff'], ['KURT YOLU', '#1d2b38', '#ffffff'], ['KIRMIZI YALI', '#b71c1c', '#ffffff'], ['CHAMPION BATTLE MANAGER', '#2e9e44', '#ffffff'],
    ['KAPTAN MECİT', '#c8102e', '#ffffff'], ['MALAZGİRT AKINCILARI', '#7a1f3d', '#f2c230'], ['HİSAR: KARA GECE', '#1a1a2e', '#e9b949'], ['LEGEND HEADS', '#ee7b30', '#ffffff'],
    ['TOPÇULAR', '#5b3a1e', '#f2c230'], ['EMREANDUV.GITHUB.IO', '#1d2b38', '#f3d35a'], ['FUTBOL VİTRİNİ', '#1f3b3c', '#86d36e'], ['BORSA VİTRİNİ', '#0d1b3e', '#f3d35a'],
    ['FIRSAT VİTRİNİ', '#ed713c', '#ffffff'], ['BİLGİ VİTRİNİ', '#2a4f8a', '#ffffff']];
  const MUST = ['MR. ANDUV!', 'INSTAGRAM / MR. ANDUV!', 'TIKTOK / MR. ANDUV!', 'YOUTUBE / MR. ANDUV!', 'X / MR. ANDUV!', 'TWITCH / MR. ANDUV!', 'KICK / MR. ANDUV!', 'FACEBOOK / MR. ANDUV!', 'LINKEDIN / MR. ANDUV!', 'SPOTIFY / MR. ANDUV!', 'APPLE MUSIC / MR. ANDUV!', 'AMAZON MUSIC / MR. ANDUV!', 'YOUTUBE MUSIC / MR. ANDUV!'];
  const POOL = (() => { const sh = a => a.sort(() => Math.random() - .5); const m = sh(ADS.filter(a => MUST.includes(a[0]))), r = sh(ADS.filter(a => !MUST.includes(a[0]))), o = []; let k = 0; m.forEach(x => { o.push(x); if(r[k]) o.push(r[k++]); }); while(k < r.length) o.push(r[k++]); return o; })();
  const ARENA = { goalT:0, goalTxt:'' };
  const LEDC = {};
  function led(i, score, wide){
    const now = performance.now() / 1000, k = Math.floor(now / 6 + i * .37), goal = ARENA.goalT > now, key = (goal ? 'g' + Math.floor(now * 3) % 2 : k) + '|' + (score || '');
    let c = LEDC[i]; if(!c){ c = LEDC[i] = document.createElement('canvas'); c.width = wide ? 640 : 320; c.height = 40; }
    if(c._k === key) return c; c._k = key;
    const x = c.getContext('2d'), w = c.width, h = c.height, F = "800 22px 'Arial Narrow','Roboto Condensed',system-ui,Arial,sans-serif";
    x.fillStyle = '#05100e'; x.fillRect(0, 0, w, h);
    if(goal){ x.fillStyle = Math.floor(now * 3) % 2 ? '#c3271c' : '#05100e'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd23f'; x.font = "16px " + PS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ARENA.goalTxt || 'SAYI!', w / 2, h / 2 + 1); }
    else {
      const n = POOL.length + 1, j = (i * 5 + k * 3) % n;
      if(j === POOL.length){ x.fillStyle = '#ffd23f'; x.shadowColor = 'rgba(255,210,63,.75)'; x.shadowBlur = 8; x.font = F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(score || 'FUTBOL VİTRİNİ', w / 2, h / 2 + 1); x.shadowBlur = 0; }
      else { const [ad, bg, fg] = POOL[j]; x.fillStyle = bg; x.fillRect(0, 0, 8, h); x.font = F; const bw = Math.min(w - 26, x.measureText(ad).width + 22); x.fillRect(16, 6, bw, h - 12); x.fillStyle = fg; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(ad, 27, h / 2 + 1);
        if(wide){ x.fillStyle = '#ffd23f'; x.shadowColor = 'rgba(255,210,63,.75)'; x.shadowBlur = 7; x.font = "700 17px 'Arial Narrow',system-ui,Arial,sans-serif"; x.fillText('FUTBOL VİTRİNİ · ' + (score || ''), 36 + bw, h / 2 + 1); x.shadowBlur = 0; } }
    }
    x.fillStyle = 'rgba(0,0,0,.28)'; for(let yy = 0; yy < h; yy += 3) x.fillRect(0, yy, w, 1); for(let xx = 0; xx < w; xx += 3) x.fillRect(xx, 0, 1, h);
    return c;
  }

  // ───────── salon: tribünler, localar, çatı, LED halkası, skor küpü ─────────
  // ix, iy: tribünün başladığı iç kenarın merkezden uzaklığı; fans: [ev c1, ev c2, dep c1, dep c2]
  function buildArena(ix, iy, fans){
    const skins = ['#f1c9a5', '#e0ac7e', '#c68a5a', '#8d5a3b'], hairs = ['#2a1a10', '#1a1a1a', '#4a2e1a', '#7a4a20', '#c8a050', '#9a9a9a'], extra = ['#d8d8d8', '#2a2a2a', '#5a6470', '#3b5b8c', '#8a6a4a', '#6d2a2a'];
    const pats = [];
    // seyirci sırası deseni: 20 px/m, her seyirci ~0.6 m; kafa, saç, omuz, kimi atkılı, kimi kollar havada
    for(let q = 0; q < 8; q++){ const c = document.createElement('canvas'); c.width = 1200; c.height = 26; const x = c.getContext('2d');
      x.fillStyle = '#2b3036'; x.fillRect(0, 18, 1200, 8);                                                   // koltuk sırası
      for(let px = 6; px < 1200; px += 12){ if(Math.random() > .93) continue; const hs = (px < 600) === (q % 2 === 0) ? 0 : 2;
        const team = Math.random() < .62, col = team ? fans[(Math.random() < .78 ? hs : 2 - hs) + (Math.random() < .25 ? 1 : 0)] : extra[Math.random() * extra.length | 0];
        const jx = px + rand(-2, 2), up = team && Math.random() < .12;
        x.fillStyle = col; x.beginPath(); if(x.roundRect) x.roundRect(jx - 5, 10, 10, 14, 3); else x.rect(jx - 5, 10, 10, 14); x.fill();
        x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(jx + 1, 10, 4, 14);
        if(team && Math.random() < .25){ x.fillStyle = fans[hs + 1]; x.fillRect(jx - 5, 11, 10, 2); }      // atkı
        const sk = skins[Math.random() * 4 | 0];
        if(up){ x.strokeStyle = sk; x.lineWidth = 2; x.beginPath(); x.moveTo(jx - 4, 12); x.lineTo(jx - 6, 3); x.moveTo(jx + 4, 12); x.lineTo(jx + 6, 3); x.stroke(); }
        x.fillStyle = sk; x.beginPath(); x.arc(jx, 6.5, 3.6, 0, Math.PI * 2); x.fill();
        x.fillStyle = hairs[Math.random() * hairs.length | 0]; x.beginPath(); x.arc(jx, 5.6, 3.7, Math.PI, Math.PI * 2); x.fill(); }
      pats.push(c); }
    Object.assign(ARENA, { ix, iy, pats, low:[.8, .4, 8, 4.8], up:[9, 7, 15.5, 12.2] });
  }
  // kenarlar: N (+y), S (−y), W (−x), E (+x); kamera bir kenarın arkasındaysa o kenar çizilmez
  function sidesVisible(){ const c = CAM.c, ix = ARENA.ix, iy = ARENA.iy, s = []; if(c[1] < iy + 1) s.push('N'); if(c[1] > -iy - 1) s.push('S'); if(c[0] > -ix - 1) s.push('W'); if(c[0] < ix + 1) s.push('E');
    return s.sort((a, b) => sideDepth(b) - sideDepth(a)); }
  function sideDepth(sd){ const [a, b] = ringSeg(sd, 6); return depth((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 3); }
  function ringSeg(side, o){ const ix = ARENA.ix + o, iy = ARENA.iy + o; return side === 'N' ? [[-ix, iy], [ix, iy]] : side === 'S' ? [[ix, -iy], [-ix, -iy]] : side === 'W' ? [[-ix, -iy], [-ix, iy]] : [[ix, iy], [ix, -iy]]; }
  function band(side, o1, h1, o2, h2, col){ const [a, b] = ringSeg(side, o1), [c, d] = ringSeg(side, o2); poly([[a[0], a[1], h1], [b[0], b[1], h1], [d[0], d[1], h2], [c[0], c[1], h2]], col); }
  function wall(side, o, z0, z1, col){ const [a, b] = ringSeg(side, o); poly([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], col); }
  function strips(side, o1, h1, o2, h2, cheer){
    const rows = Math.round((o2 - o1) / .95), tt = performance.now() / 1000;
    for(let r = rows - 1; r >= 0; r--){
      if(r % 6 === 5) continue;                                           // merdiven / ara yol
      g.globalAlpha = 1 - (h1 + (h2 - h1) * (r + .5) / rows) / 30;
      const f = (r + .5) / rows, o = o1 + (o2 - o1) * f, z = h1 + (h2 - h1) * f, [a, b] = ringSeg(side, o), len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(len / 6)), img = ARENA.pats[(r + side.charCodeAt(0)) % 8];
      for(let k = 0; k < n; k++){
        const t0 = k / n, t1 = (k + 1) / n;
        const A = P(lerp(a[0], b[0], t0), lerp(a[1], b[1], t0), z + .05), B = P(lerp(a[0], b[0], t1), lerp(a[1], b[1], t1), z + .05);
        if(!A || !B) continue; if(Math.max(A[0], B[0]) < 0 || Math.min(A[0], B[0]) > W) continue;
        const hh = .95 * (A[2] + B[2]) / 2, jump = cheer ? Math.max(0, Math.sin(tt * (6.5 + (k * 7 + r) % 5 * .4) + r * 1.3 + k * 2.1)) * .4 * hh : 0;
        const m = Math.min(8, Math.max(1, Math.ceil(Math.abs(B[1] - A[1]) / 3))), sw = img.width * (t1 - t0) / m, dx = (B[0] - A[0]) / m, dy = (B[1] - A[1]) / m;
        for(let j = 0; j < m; j++){ const x = A[0] + dx * (j + (dx < 0 ? 1 : 0)), y = A[1] + dy * (j + .5); g.drawImage(img, img.width * t0 + j * sw, 0, sw, 26, dx < 0 ? x - .3 : x, y - hh * 1.15 - jump, Math.abs(dx) + .6, hh * 1.15); }
      }
    }
  }
  function drawArenaInner(score, cheer){
    const S = sidesVisible(), L = ARENA.low, U = ARENA.up;
    g.fillStyle = '#0b0f13'; g.fillRect(0, 0, W, H);
    const top = P(CAM.c[0] + CAM.f[0] * 40, CAM.c[1] + CAM.f[1] * 40, 17);
    if(top){ const gr = g.createLinearGradient(0, 0, 0, Math.max(10, top[1] + 60)); gr.addColorStop(0, '#04070a'); gr.addColorStop(1, '#151c24'); g.fillStyle = gr; g.fillRect(0, 0, W, Math.max(0, top[1] + 60)); }
    for(const sd of S){ wall(sd, 16.2, 12, 20, '#161c22'); band(sd, 15.8, 14.2, 16.2, 15, '#262b31'); }
    for(const sd of S){ band(sd, U[0], U[1], U[2], U[3], '#3e444b'); strips(sd, U[0], U[1], U[2], U[3], cheer); }
    for(const sd of S){ const [a, b] = ringSeg(sd, 15.7), len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 9)); for(let i = 0; i < n; i++){ const t0 = i / n, t1 = (i + 1) / n; texWall(led(100 + i + sd.charCodeAt(0) * 3, score, true), [lerp(a[0], b[0], t0), lerp(a[1], b[1], t0)], [lerp(a[0], b[0], t1), lerp(a[1], b[1], t1)], 12.8, 14.2); } }
    for(const sd of S){ wall(sd, 8.5, 5, 6.6, '#18222b'); const [a, b] = ringSeg(sd, 8.45), len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(len / 2.2);
      for(let i = 0; i < n; i++){ if((i * 7 + sd.charCodeAt(0)) % 9 === 0) continue; const t0 = (i + .15) / n, t1 = (i + .85) / n; poly([[lerp(a[0], b[0], t0), lerp(a[1], b[1], t0), 5.3], [lerp(a[0], b[0], t1), lerp(a[1], b[1], t1), 5.3], [lerp(a[0], b[0], t1), lerp(a[1], b[1], t1), 6.3], [lerp(a[0], b[0], t0), lerp(a[1], b[1], t0), 6.3]], (i % 3) ? '#e9d79a' : '#c9b57a'); }
      band(sd, 8.6, 6.6, 9, 7, '#6d737a'); }
    for(const sd of S){ band(sd, L[0], L[1], L[2], L[3], '#575c62'); strips(sd, L[0], L[1], L[2], L[3], cheer); wall(sd, .8, 0, .4, '#7b8187'); }
    for(const sd of S){ const [a, b] = ringSeg(sd, 14), n = 8; for(let i = 0; i < n; i++){ const q = P(lerp(a[0], b[0], (i + .5) / n), lerp(a[1], b[1], (i + .5) / n), 16.5); if(!q) continue; const r = Math.max(1.5, .35 * q[2]); g.fillStyle = 'rgba(255,251,232,.9)'; g.fillRect(q[0] - r, q[1] - r * .4, r * 2, r * .8); } }
  }
  function drawArena(score, cheer){ drawArenaInner(score, cheer); g.globalAlpha = 1; }
  // saha kenarı LED panoları (ön yüz sahaya bakar); kamera tarafındakiler çizilmez
  function courtBoards(bx, by, score){
    const c = CAM.c, list = [];
    const add = (a, b, i) => list.push({ a, b, i, z:depth((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .5) });
    if(c[1] < by){ const n = 6; for(let i = 0; i < n; i++) add([lerp(-bx + 1, bx - 1, i / n), by], [lerp(-bx + 1, bx - 1, (i + .97) / n), by], i); }
    if(c[0] > -bx){ for(let i = 0; i < 3; i++) add([-bx, lerp(-by + 1, by - 1, i / 3)], [-bx, lerp(-by + 1, by - 1, (i + .96) / 3)], 10 + i); }
    if(c[0] < bx){ for(let i = 0; i < 3; i++) add([bx, lerp(by - 1, -by + 1, i / 3)], [bx, lerp(by - 1, -by + 1, (i + .96) / 3)], 20 + i); }
    list.sort((u, v) => v.z - u.z).forEach(b => { poly([[b.a[0], b.a[1], 0], [b.b[0], b.b[1], 0], [b.b[0], b.b[1], .95], [b.a[0], b.a[1], .95]], '#05100e'); texWall(led(b.i, score), b.a, b.b, .08, .9); });
  }
  // tavanda dört yüzlü skor küpü
  function jumbo(lines, cols){
    const z0 = 10.6, z1 = 12.8, s = 2.2, c = CAM.c;
    let cv2 = ARENA.jc; if(!cv2){ cv2 = ARENA.jc = document.createElement('canvas'); cv2.width = 220; cv2.height = 110; }
    const key = lines.join('|'); if(cv2._k !== key){ cv2._k = key; const x = cv2.getContext('2d'); x.fillStyle = '#05100e'; x.fillRect(0, 0, 220, 110); x.fillStyle = cols[0]; x.fillRect(0, 0, 110, 8); x.fillStyle = cols[1]; x.fillRect(110, 0, 110, 8);
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffd23f'; x.font = "24px " + PS; x.fillText(lines[0], 110, 48); x.fillStyle = '#ffffff'; x.font = "11px " + PS; x.fillText(lines[1] || '', 110, 86);
      x.fillStyle = 'rgba(0,0,0,.25)'; for(let yy = 0; yy < 110; yy += 3) x.fillRect(0, yy, 220, 1); }
    line([[-1, 0, z1], [-1, 0, 18]], '#2b3036', 2); line([[1, 0, z1], [1, 0, 18]], '#2b3036', 2);
    const faces = [[[-s, -s], [s, -s]], [[s, s], [-s, s]], [[-s, s], [-s, -s]], [[s, -s], [s, s]]];
    for(const [a, b] of faces){ const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if((c[0] - mx) * mx + (c[1] - my) * my <= 0) continue;
      poly([[a[0], a[1], z0 - .15], [b[0], b[1], z0 - .15], [b[0], b[1], z1 + .15], [a[0], a[1], z1 + .15]], '#1b2228');
      texWall(cv2, a, b, z0, z1); }
    poly([[-s, -s, z0 - .15], [s, -s, z0 - .15], [s, s, z0 - .15], [-s, s, z0 - .15]], '#11161b');
  }

  // ───────── oyuncu: Kaptan Mecit TV oyuncu çizimi ─────────
  function limb(x0, y0, x1, y1, w, col){ g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  // p: {x,y,z, h(boy m), dx,dy (bakış), vx,vy, anim, c1 (forma), c2 (şerit/şort), c2s (şort), socks, shoe, skin, hair, no, up (kollar yukarı 0..1), sleeve, pony, long}
  function drawPerson(p){
    const q0 = P(p.x, p.y, p.z || 0); if(!q0 || q0[3] < 1.2) return;
    const [X, Y, s] = q0; if(X < -3 * s || X > W + 3 * s || Y < -1 || Y > H + 3 * s) return;
    const U = s * (p.h || 1.9) / 1.66;
    const shirt = p.c1, shorts = p.c2s || p.c2, socks = p.socks || p.c1, trim = p.c2;
    const fx = (p.dx || 0) * CAM.r[0] + (p.dy || 0) * CAM.r[1], fy = -((p.dx || 0) * CAM.f[0] + (p.dy || 0) * CAM.f[1]);
    const side = Math.abs(fx) > .3 ? Math.sign(fx) : 0, back = fy < -.3 ? 1 : 0;
    const sh = P(p.x, p.y, 0); if(sh){ const k = 1 / (1 + (p.z || 0) * .8); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(sh[0], sh[1], .36 * sh[2] * k, .12 * sh[2] * k, 0, 0, Math.PI * 2); g.fill(); }
    const sp = Math.hypot(p.vx || 0, p.vy || 0), air = (p.z || 0) > .05, mv = sp > .6 && !air, ph = mv ? Math.sin((p.anim || 0) * 3.4) : 0, bob = mv ? Math.abs(Math.cos((p.anim || 0) * 3.4)) * .04 * U : 0;
    const hipY = Y - .92 * U - bob, shY = Y - 1.42 * U - bob, hx = .09 * U;
    const legs = []; for(const k of [-1, 1]){ let footX, footY = Y, kneeOff;
      if(side){ footX = X + side * k * ph * .34 * U; kneeOff = side * .07 * U; footY = Y - Math.max(0, -k * ph) * .12 * U - (air ? .1 * U : 0); }
      else { footX = X + k * hx * 1.2; footY = Y - Math.max(0, k * ph) * .14 * U - (air ? .1 * U * (k > 0 ? 1.4 : .6) : 0); kneeOff = 0; }
      legs.push({ k, hipX:X + k * hx * (side ? .4 : 1), footX, footY, kneeOff }); }
    legs.sort((a, b) => side ? (a.k * side * ph) - (b.k * side * ph) : 0);
    for(const Lg of legs){ const kx = (Lg.hipX + Lg.footX) / 2 + Lg.kneeOff, ky = (hipY + Lg.footY) / 2;
      limb(Lg.hipX, hipY, kx, ky, .15 * U, p.skin); limb(kx, ky, Lg.footX, Lg.footY - .08 * U, .14 * U, p.skin);
      limb(kx + (Lg.footX - kx) * .45, ky + (Lg.footY - ky) * .45, Lg.footX, Lg.footY - .1 * U, .155 * U, socks);
      g.fillStyle = p.shoe || '#f2f2f2'; g.beginPath(); g.ellipse(Lg.footX + side * .06 * U, Lg.footY - .05 * U, .11 * U, .065 * U, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(Lg.footX - .1 * U, Lg.footY - .03 * U, .2 * U, .02 * U); }
    const sl = p.long ? .33 : .25;
    g.fillStyle = shorts; g.beginPath(); if(g.roundRect) g.roundRect(X - .19 * U, hipY - .07 * U, .38 * U, sl * U, .05 * U); else g.rect(X - .19 * U, hipY - .07 * U, .38 * U, sl * U); g.fill();
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(X + .06 * U, hipY - .07 * U, .13 * U, sl * U);
    if(trim !== shorts){ g.fillStyle = trim; g.fillRect(X - .19 * U, hipY + (sl - .1) * U, .38 * U, .03 * U); }
    const up = clamp(p.up || 0, 0, 1);
    const arm = (k, front) => { const sx = X + k * .2 * U * (side ? .55 : 1), sy = shY + .04 * U, sw = side ? -side * k * ph * .26 * U : 0;
      let hx2 = sx + sw + k * (side ? 0 : .07 * U), hy = sy + .5 * U - (side ? 0 : Math.max(0, k * ph) * .08 * U);
      if(up > 0){ hx2 = lerp(hx2, sx + k * .04 * U + side * .1 * U, up); hy = lerp(hy, sy - .64 * U, up); }
      const ex = (sx + hx2) / 2, ey = (sy + hy) / 2, sk = front ? p.skin : shade(p.skin, -.18);
      limb(sx, sy, ex, ey, .11 * U, p.sleeve ? (front ? shirt : shade(shirt, -.25)) : sk); limb(ex, ey, hx2, hy, .09 * U, sk); };
    if(side) arm(side, 0);
    const tw = side ? .36 * U : .5 * U, ww = side ? .3 * U : .38 * U, tk = p.sleeve ? 1 : .8;
    const gr = g.createLinearGradient(X - tw / 2, 0, X + tw / 2, 0); gr.addColorStop(0, shade(shirt, .22)); gr.addColorStop(.45, shirt); gr.addColorStop(1, shade(shirt, -.38));
    g.fillStyle = gr; g.beginPath(); g.moveTo(X - tw / 2 * tk, shY); g.lineTo(X + tw / 2 * tk, shY); g.lineTo(X + ww / 2, hipY); g.lineTo(X - ww / 2, hipY); g.closePath(); g.fill();
    if(trim !== shirt){ g.fillStyle = trim; g.fillRect(X - ww / 2, hipY - .05 * U, ww, .05 * U); if(!back){ g.beginPath(); g.moveTo(X - .08 * U, shY); g.lineTo(X + .08 * U, shY); g.lineTo(X, shY + .1 * U); g.closePath(); g.fill(); } }
    if(p.no && U > 12){ g.fillStyle = lum(shirt) > 140 ? '#1d1d1d' : '#ffffff'; g.font = `900 ${Math.round((back ? .27 : .15) * U)}px system-ui,Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(p.no, back ? X : X + (side ? 0 : .09 * U), back ? (shY + hipY) / 2 + .02 * U : shY + .2 * U); }
    if(side) arm(-side, 1); else { arm(-1, 1); arm(1, 1); }
    g.fillStyle = shade(p.skin, -.15); g.fillRect(X - .05 * U, shY - .08 * U, .1 * U, .09 * U);
    const hx3 = X + side * .03 * U, hy = Y - 1.64 * U - bob, hr = .145 * U;
    if(p.pony){ g.fillStyle = p.hair; g.beginPath(); g.ellipse(hx3 - (side || 0) * hr * 1.05, hy + hr * .35, hr * .3, hr * .72, (side || 0) * .5, 0, Math.PI * 2); g.fill(); }
    if(back){ g.fillStyle = p.hair; g.beginPath(); g.arc(hx3, hy, hr, 0, Math.PI * 2); g.fill(); g.fillStyle = shade(p.skin, -.1); g.fillRect(hx3 - hr * .45, hy + hr * .55, hr * .9, hr * .45); if(p.band){ g.fillStyle = p.band; g.fillRect(hx3 - hr, hy - hr * .4, hr * 2, hr * .22); } return; }
    const hg = g.createRadialGradient(hx3 - hr * .4, hy - hr * .4, hr * .2, hx3, hy, hr); hg.addColorStop(0, shade(p.skin, .18)); hg.addColorStop(1, shade(p.skin, -.15));
    g.fillStyle = hg; g.beginPath(); g.arc(hx3, hy, hr, 0, Math.PI * 2); g.fill();
    g.fillStyle = p.hair; g.beginPath(); g.ellipse(hx3 - side * hr * .18, hy - hr * .32, hr * 1.02, hr * .72, 0, Math.PI, Math.PI * 2); g.fill();
    if(side){ g.beginPath(); g.arc(hx3, hy, hr * 1.01, side > 0 ? Math.PI * .55 : Math.PI * 1.45, side > 0 ? Math.PI * 1.1 : Math.PI * .45, side < 0); g.closePath(); g.fill(); }
    if(p.band){ g.fillStyle = p.band; g.fillRect(hx3 - hr, hy - hr * .45, hr * 2, hr * .22); }
    if(U > 16){ g.fillStyle = '#1d1d1d'; const e = Math.max(1, .035 * U); if(side) g.fillRect(hx3 + side * .08 * U - e / 2, hy - .01 * U, e, e); else { g.fillRect(hx3 - .06 * U, hy - .01 * U, e, e); g.fillRect(hx3 + .06 * U - e, hy - .01 * U, e, e); } }
  }
  // top: 'basket' (turuncu, siyah dikiş) · 'voley' (sarı-mavi dilimler)
  function drawBall(b, kind, r){
    const q = P(b.x, b.y, b.z), s = P(b.x, b.y, 0); if(!q) return;
    if(s){ const k = 1 / (1 + b.z * .25); g.fillStyle = `rgba(0,0,0,${.32 * k})`; g.beginPath(); g.ellipse(s[0], s[1], Math.max(1.5, r * s[2] * k), Math.max(1, r * s[2] * .32 * k), 0, 0, Math.PI * 2); g.fill(); }
    const rr = Math.min(16, Math.max(2.2, r * q[2])), X = q[0], Y = q[1], rot = b.spin || 0;
    if(kind === 'voley'){
      const gr = g.createRadialGradient(X - rr * .35, Y - rr * .35, rr * .1, X, Y, rr); gr.addColorStop(0, '#fff8c8'); gr.addColorStop(.7, '#f4d21c'); gr.addColorStop(1, '#a88a08');
      g.fillStyle = gr; g.beginPath(); g.arc(X, Y, rr, 0, Math.PI * 2); g.fill();
      if(rr > 3){ g.save(); g.beginPath(); g.arc(X, Y, rr, 0, Math.PI * 2); g.clip(); g.strokeStyle = '#1f4fb4'; g.lineWidth = rr * .4; for(let i = 0; i < 3; i++){ const a = rot + i * 2.1; g.beginPath(); g.arc(X + Math.cos(a) * rr * 1.15, Y + Math.sin(a) * rr * 1.15, rr * 1.15, 0, Math.PI * 2); g.stroke(); } g.restore(); }
    } else {
      const gr = g.createRadialGradient(X - rr * .35, Y - rr * .35, rr * .1, X, Y, rr); gr.addColorStop(0, '#ffb070'); gr.addColorStop(.65, '#e8701c'); gr.addColorStop(1, '#8a3a08');
      g.fillStyle = gr; g.beginPath(); g.arc(X, Y, rr, 0, Math.PI * 2); g.fill();
      if(rr > 3){ g.strokeStyle = 'rgba(20,10,5,.75)'; g.lineWidth = Math.max(.8, rr * .1); g.beginPath(); g.moveTo(X + Math.cos(rot) * rr, Y + Math.sin(rot) * rr); g.lineTo(X - Math.cos(rot) * rr, Y - Math.sin(rot) * rr); g.stroke(); g.beginPath(); g.ellipse(X, Y, rr * .45, rr, rot, 0, Math.PI * 2); g.stroke(); }
    }
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; g.beginPath(); g.arc(X, Y, rr, 0, Math.PI * 2); g.stroke();
  }
  function vignette(){ const gr = g.createRadialGradient(W / 2, H * .55, Math.min(W, H) * .35, W / 2, H * .55, Math.max(W, H) * .75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.36)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }

  // ───────── skor tabelası, afiş ─────────
  const hud = document.getElementById('hud'), ban = document.getElementById('ban');
  let hudKey = '';
  function setHud(h, a, hs, as, clock, extra){
    const key = [hs, as, clock, extra].join('|'); if(key === hudKey) return; hudKey = key;
    hud.innerHTML = `<span class="tk"><i style="background:${h.c1}"></i>${esc(h.short)}</span><span class="scr">${hs}-${as}</span><span class="tk">${esc(a.short)}<i style="background:${a.c1}"></i></span><span class="min">${esc(clock)}</span>${extra ? `<span class="ex">${esc(extra)}</span>` : ''}`;
  }
  let banT = null;
  function banner(t, s, col, ms){ ban.hidden = false; ban.innerHTML = `<div class="t">${esc(t)}</div>${s ? `<div class="s" style="--bc:${col || '#000c'}">${esc(s)}</div>` : ''}`; clearTimeout(banT); banT = setTimeout(() => { ban.hidden = true; }, ms || 2200); }
  function celebrate(txt, secs){ ARENA.goalT = performance.now() / 1000 + (secs || 2.5); ARENA.goalTxt = txt; }

  // ───────── ses (tarayıcıda üretilir) ─────────
  const SND = { ctx:null, on:Q.get('ses') !== '0',
    ok(){ if(!this.on) return false; if(!this.ctx){ try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); const n = this.ctx.sampleRate * 2, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0); for(let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.nb = b; } catch(e){ return false; } } if(this.ctx.state === 'suspended') this.ctx.resume(); return true; },
    tone(f, d, type, v, f2){ if(!this.ok()) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), gg = c.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if(f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); gg.gain.setValueAtTime(v || .06, t); gg.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(gg).connect(c.destination); o.start(t); o.stop(t + d + .02); },
    noise(d, v, ff, at){ if(!this.ok()) return; const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), gg = c.createGain(); s.buffer = this.nb; s.loop = true; f.type = 'bandpass'; f.frequency.value = ff; gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(v, t + (at || .02)); gg.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f).connect(gg).connect(c.destination); s.start(t, Math.random()); s.stop(t + d + .05); },
    amb(){ if(!this.ok() || this.ambN) return; const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), gg = c.createGain(); s.buffer = this.nb; s.loop = true; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = .5; gg.gain.value = .022; s.connect(f).connect(gg).connect(c.destination); s.start(); this.ambN = s; },
    bounce(){ this.tone(150, .07, 'triangle', .16, 80); }, swish(){ this.noise(.35, .14, 2600); }, rim(){ this.tone(640, .16, 'square', .05, 380); },
    roar(){ this.noise(2.4, .26, 650, .3); this.noise(1.8, .1, 1400, .35); }, whistle(n){ for(let i = 0; i < (n || 1); i++) setTimeout(() => this.tone(2850, i === (n || 1) - 1 ? .6 : .25, 'sine', .1), i * 380); },
    hit(v){ this.noise(.08, .3 * (v || 1), 900); this.tone(140, .08, 'sine', .2 * (v || 1), 60); }, buzzer(){ this.tone(220, .9, 'sawtooth', .07); } };
  ['click', 'keydown'].forEach(ev => addEventListener(ev, () => { SND.ok(); SND.amb(); }));
  setTimeout(() => { if(window.obsstudio || window.parent !== window) SND.amb(); }, 600);

  async function load(id){ const r = await fetch('/api/scores', { cache:'no-store' }); const S = await r.json(); return { e:(S.events || []).find(x => String(x.id) === String(id)), d:(S.details || {})[id] || null }; }
  function teamOf(t){ return { name:t.n, short:(t.ab || t.n.slice(0, 3)).toUpperCase(), c1:t.c1 || '#888888', c2:t.c2 || '#ffffff' }; }
  function kits(A, B){ const d = (a, b) => { const x = hexRgb(a), y = hexRgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
    if(d(A.c1, B.c1) < 110){ B = { ...B, c1:B.c2, c2:B.c1 }; if(d(A.c1, B.c1) < 110) B = { ...B, c1:'#f4f4f4', c2:'#222222' }; } return [A, B]; }
  const SKINS = ['#f1c9a5', '#e0ac7e', '#c68a5a', '#8d5a3b', '#5c3a24'], HAIRS = ['#2a1a10', '#1a1a1a', '#4a2e1a', '#c8a050', '#7a4a20'];
  function looks(seed){ let h = 0; for(const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) | 0; return { skin:SKINS[Math.abs(h) % SKINS.length], hair:HAIRS[Math.abs(h >> 3) % HAIRS.length] }; }

  return { Q, cv, g, get W(){ return W; }, get H(){ return H; }, CAM, post, rand, clamp, lerp, esc, PS, shade, lum, P, poly, line, arc, depth, texRect, texWall,
           setCam, cams, cutTo, directCam, currentCam, buildArena, drawArena, courtBoards, jumbo, drawPerson, drawBall, vignette, setHud, banner, celebrate, SND, load, teamOf, kits, looks };
})();
