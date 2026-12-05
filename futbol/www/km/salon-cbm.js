/* Futbol Vitrini · Salon canlandırması — basketbol ve voleybol, Champion Battle Manager izleme modunun çizim diliyle.
   Champion Battle'ın kendi işlevleri kullanılır (izle.html içinden, araclar/cbm-izle-kopyala.py ile dışa açılır):
     CBM.salon  – stadyum / tribün / LED pano çizimi (salon ölçülerine göre kurulur)
     CBM.ses    – tribün sesi ve düdükler · CBM.kit – forma renkleri · CBM.reklam – pano havuzu (yalnız Mr. Anduv!)
   Kamera, oyuncu, top çizimi, skor kutusu, anlatım şeridi, zaman çubuğu, devre / maç sonu ekranları ve "R" tekrar
   Champion Battle'ın izleme ekranıyla birebir aynı düzendedir.
   Adres: /km/izle.html?spor=basket|voleybol&id=<maç no>&mod=ozet|canli&sure=270&ses=0 · deneme: &demo=1
   Bu bir canlandırmadır; maçın gerçek görüntüsü değildir. Bir Mr. Anduv! yapımıdır. */
(function(){
  const Q = new URLSearchParams(location.search), SPOR = Q.get('spor');
  if(SPOR !== 'basket' && SPOR !== 'voleybol') return;
  window.__SALON_SPOR = SPOR;
  const ID = Q.get('id'), DEMO = Q.get('demo') === '1', MOD = Q.get('mod') === 'canli' && !DEMO ? 'canli' : 'ozet', LIVE = MOD === 'canli';
  const SURE = Math.max(90, Math.min(900, +Q.get('sure') || 270));
  const post = (o) => { try { (window.parent !== window ? window.parent : window).postMessage(Object.assign({ km:1 }, o), '*'); } catch(e){} };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rand = (a, b) => a + Math.random() * (b - a);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
  const plain = (s) => (s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').trim();
  const lastName = (s) => plain(s).split(/\s+/).pop() || '';
  const short = (n) => { const p = String(n || '').trim().split(/\s+/); return p.length > 1 ? p.slice(1).join(' ') : p[0] || ''; };
  const st = document.createElement('style');
  st.textContent = `.mac .ctrls,.mac button,.mac .ov .row,.mac .dv-not,.mac .devre .row{display:none!important}.mac .ov{pointer-events:none}`;
  document.head.appendChild(st);
  async function load(){
    const r = await fetch('/api/scores', { cache:'no-store' }), S = await r.json();
    return { e:(S.events || []).find(x => String(x.id) === String(ID)), d:(S.details || {})[ID] || null };
  }

  // ═════════════ görünüm: Champion Battle izleme ekranı ═════════════
  function makeView(kok, ev, dep, cfg){
    const kit = CBM.kit(ev, dep), yazi = CBM.yazi;
    kok.innerHTML = `<div class="mac">
      <canvas></canvas><div class="vig"></div>
      <div class="top"><div class="skor" aria-label="Skor"><div class="clk">${esc(cfg.clk0)}</div>
        <div class="t" style="background:${kit[0].shirt};color:${yazi(kit[0].shirt)}"><b>${esc(ev.kisa)}</b><span class="s1">0</span></div>
        <div class="t" style="background:${kit[1].shirt};color:${yazi(kit[1].shirt)}"><span class="s2">0</span><b>${esc(dep.kisa)}</b></div></div></div>
      <div class="bot"><div class="tl"><div class="fill"></div>${cfg.tl.map(([t, l]) => `<span style="${l}">${t}</span>`).join('')}</div>
        <div class="strip">Maç başlamak üzere</div></div>
      <div class="tekrar-r" hidden aria-label="Tekrar">R</div>
      <div class="tekrar" hidden><span>TEKRAR</span><b></b></div>
      <div class="devre ov2" hidden></div>
      <div class="ov" hidden></div>
    </div>`;
    const p = (s) => kok.querySelector(s), cv = p('canvas'), h = cv.getContext('2d');
    document.documentElement.classList.add('arena-on');
    let B = 0, T = 0, O = 1, E = 1;
    function F(){ E = Math.min(2, window.devicePixelRatio || 1); B = cv.clientWidth; T = cv.clientHeight; cv.width = Math.round(B * E); cv.height = Math.round(T * E); O = Math.max(B, T * 1.35) * .82; }
    addEventListener('resize', () => { F(); setTimeout(F, 150); }); F(); setTimeout(F, 200);
    const OX = cfg.Lc / 2, OY = cfg.Wc / 2;                           // simülasyon merkez koordinatında (0,0 saha ortası)
    const N = { tx:OX, ty:OY, yaw:.42, tilt:.6, R:cfg.R0 };
    function W(){ const S = Math.cos(N.yaw), x = Math.sin(N.yaw), A = Math.cos(N.tilt), D = Math.sin(N.tilt); N.fx = x * A; N.fy = S * A; N.fz = -D; N.rx = S; N.ry = -x; N.ux = x * D; N.uy = S * D; N.uz = A; N.px = N.tx - N.fx * N.R; N.py = N.ty - N.fy * N.R; N.pz = -N.fz * N.R; }
    function q(S, x, A){ const D = S - N.px, j = x - N.py, I = A - N.pz, C = D * N.fx + j * N.fy + I * N.fz; if(C < .5) return null; const Y = D * N.rx + j * N.ry, H = D * N.ux + j * N.uy + I * N.uz, J = O / C; return { x:B / 2 + Y * J, y:T * .52 - H * J, s:J, d:C }; }
    const P = (x, y, z) => q(x + OX, y + OY, z || 0);
    function poly(pts, col, stroke, lw){ const A = pts.map(t => P(t[0], t[1], t[2] || 0)); if(A.some(t => !t)) return; h.beginPath(); h.moveTo(A[0].x, A[0].y); for(let i = 1; i < A.length; i++) h.lineTo(A[i].x, A[i].y); h.closePath(); if(col){ h.fillStyle = col; h.fill(); } if(stroke){ h.strokeStyle = stroke; h.lineWidth = lw || 1; h.stroke(); } }
    function line(a, b, col, w){ const A = P(a[0], a[1], a[2] || 0), C = P(b[0], b[1], b[2] || 0); if(!A || !C) return; h.strokeStyle = col; h.lineWidth = Math.max(1, w * (A.s + C.s) / 2); h.beginPath(); h.moveTo(A.x, A.y); h.lineTo(C.x, C.y); h.stroke(); }
    function path(pts, col, w){ h.strokeStyle = col; let a = P(pts[0][0], pts[0][1], pts[0][2] || 0); for(let i = 1; i < pts.length; i++){ const b = P(pts[i][0], pts[i][1], pts[i][2] || 0); if(a && b){ h.lineWidth = Math.max(1, w * (a.s + b.s) / 2); h.beginPath(); h.moveTo(a.x, a.y); h.lineTo(b.x, b.y); h.stroke(); } a = b; } }
    const arcPts = (cx, cy, r, a0, a1, n = 40, z = 0) => { const o = []; for(let i = 0; i <= n; i++){ const a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]); } return o; };
    const seg = (pts, step = 1.2) => { const o = []; for(let i = 0; i < pts.length - 1; i++){ const [a, b] = [pts[i], pts[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for(let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, 0]); } o.push(pts[pts.length - 1]); return o; };

    // Champion Battle'ın stadyumu, salon ölçüsünde: tribün tabanı saha çizgisine EX/EY metre
    const AR = CBM.salon(cfg.Lc, cfg.Wc, cfg.EX, cfg.EY), stad = AR.stadyum(ev, dep), ads = AR.havuz(CBM.reklam());
    const boards = [], bx0 = -cfg.EX * .55, bx1 = cfg.Lc + cfg.EX * .55, by1 = cfg.Wc + cfg.EY * .5, L = 4.6;
    for(let s = bx0; s < bx1 - .1; s += L) boards.push({ tl:[s, by1, .95], tr:[Math.min(bx1, s + L), by1, .95], bl:[s, by1, 0], len:Math.min(L, bx1 - s) });
    for(let s = by1; s > -.5; s -= L) boards.push({ tl:[bx1, s, .95], tr:[bx1, Math.max(-.5, s - L), .95], bl:[bx1, s, 0], len:Math.min(L, s + .5) });
    for(let s = -.5; s < by1 - .1; s += L) boards.push({ tl:[bx0, s, .95], tr:[bx0, Math.min(by1, s + L), .95], bl:[bx0, s, 0], len:Math.min(L, by1 - s) });
    function board(S, i, info){
      const D = q(...S.tl), j = q(...S.tr), I = q(...S.bl);
      if(!D || !j || !I || D.d < 2 || j.d < 2 || Math.max(D.x, j.x) < -20 || Math.min(D.x, j.x) > B + 20) return;
      const C = AR.pano(ads, i, info); AR.panoCiz(ads, i, info);
      const Hh = S.len * 100, J = 95;
      h.setTransform(E * (j.x - D.x) / Hh, E * (j.y - D.y) / Hh, E * (I.x - D.x) / J, E * (I.y - D.y) / J, E * D.x, E * D.y); h.drawImage(C, 0, 0, Hh, J); h.setTransform(E, 0, 0, E, 0, 0);
    }

    // oyuncu: Champion Battle'ın izleme modu çizimi (gölge, bacak salınımı, şort, forma, kollar, baş, saç; topu süren oyuncunun adı)
    function drawP(S){
      const k = (S.h || 1.8) / 1.8, z = S.z || 0, x = P(S.x, S.y, z), A = P(S.x, S.y, z + 1.8 * k); if(!x || !A) return;
      const D = (A.x - x.x) / 1.8, j = (A.y - x.y) / 1.8, I = x.s, C = S.team === 2 ? kit[0].hakem : kit[S.team], Y = S.lib ? C.gk : C.shirt;
      const g0 = P(S.x, S.y, 0), Hs = P(S.x + .55, S.y + .4, 0), sk = 1 / (1 + z * .6);
      if(g0){ h.fillStyle = `rgba(0,0,0,${.3 * sk})`; h.beginPath(); h.ellipse(Hs ? Hs.x * .6 + g0.x * .4 : g0.x, Hs ? Hs.y * .6 + g0.y * .4 : g0.y, .6 * g0.s * k * sk, .24 * g0.s * k * sk, 0, 0, 6.283); h.fill(); }
      const J = Math.hypot(S.vx || 0, S.vy || 0), Qp = z > .05 ? .35 : Math.sin(S.ph || 0) * Math.min(1, J / 2.5);
      const X = (fa, Da) => [x.x + D * fa + Da * I, x.y + j * fa], ra = (fa, Da, Fa, wa) => { h.strokeStyle = Fa; h.lineWidth = Math.max(1, wa * I); h.beginPath(); h.moveTo(fa[0], fa[1]); h.lineTo(Da[0], Da[1]); h.stroke(); };
      h.lineCap = 'round';
      const hip = X(.88, 0), sock = cfg.sock ? cfg.sock(S, C) : C.sock;
      ra(hip, X(.02, .2 * Qp), S.skin, .15); ra(hip, X(.02, -.2 * Qp), S.skin, .15);                     // bacaklar
      ra(X(.36, .2 * Qp * .4), X(.04, .2 * Qp), sock, .155); ra(X(.36, -.2 * Qp * .4), X(.04, -.2 * Qp), sock, .155);
      ra(X(.08, .2 * Qp), X(.02, .2 * Qp), S.shoe || '#f2f2f2', .17); ra(X(.08, -.2 * Qp), X(.02, -.2 * Qp), S.shoe || '#f2f2f2', .17);
      ra(X(.72, 0), X(.98, 0), C.shorts, cfg.shortsW || .36);
      const up = clamp(S.up || 0, 0, 1);
      for(const sd of [1, -1]){
        const sh = X(1.38, .17 * sd), hand = up > 0 ? X(lerp(.98, 2.02, up), lerp(.24 - .12 * Qp * sd, .1, up) * sd) : X(.98, (.24 - .12 * Qp * sd) * sd);
        if(cfg.sleeve === 'yok'){ ra(sh, hand, S.skin, .1); ra(sh, X(1.3, .19 * sd), Y, .13); }
        else if(cfg.sleeve === 'kisa'){ ra(sh, hand, S.skin, .1); ra(sh, [sh[0] + (hand[0] - sh[0]) * .4, sh[1] + (hand[1] - sh[1]) * .4], Y, .13); }
        else ra(sh, hand, Y, .12);
      }
      ra(X(1.02, 0), X(1.4, 0), Y, .44);
      if(S.no && I > 9){ h.fillStyle = CBM.yazi(Y); h.font = `800 ${Math.max(7, Math.round(.2 * I))}px "Barlow Condensed",Arial,sans-serif`; h.textAlign = 'center'; h.textBaseline = 'middle'; const m = X(1.2, 0); h.fillText(S.no, m[0], m[1]); }
      const ma = X(1.62, 0);
      h.fillStyle = S.skin; h.beginPath(); h.arc(ma[0], ma[1], Math.max(1, .13 * I), 0, 6.283); h.fill();
      h.fillStyle = S.hair || 'rgba(20,14,10,.75)'; h.beginPath(); h.arc(ma[0], ma[1] - .04 * I, Math.max(.8, .12 * I), Math.PI, 0); h.fill();
      if(S.pony){ h.beginPath(); h.ellipse(ma[0] + .1 * I, ma[1] + .02 * I, .05 * I, .12 * I, -.4, 0, 6.283); h.fill(); }
      if(S.label){
        h.font = `600 ${Math.max(11, Math.min(15, .5 * I))}px "Barlow Condensed",Arial,sans-serif`; h.textAlign = 'center'; h.textBaseline = 'bottom'; h.fillStyle = 'rgba(0,0,0,.55)';
        const fa = h.measureText(S.ad).width + 8; h.fillRect(ma[0] - fa / 2, ma[1] - .25 * I - 16, fa, 16); h.fillStyle = '#fff'; h.fillText(S.ad, ma[0], ma[1] - .25 * I - 1);
      }
    }
    function drawBall(b){
      const S = P(b.x, b.y, 0), x = P(b.x, b.y, b.z + cfg.ballR); if(!S || !x) return;
      const k = 1 / (1 + b.z * .25);
      h.fillStyle = `rgba(0,0,0,${.35 * k})`; h.beginPath(); h.ellipse(S.x + .1 * S.s, S.y, Math.max(1.4, cfg.ballR * 1.4 * S.s * k), Math.max(.8, cfg.ballR * .6 * S.s * k), 0, 0, 6.283); h.fill();
      const r = Math.max(2, cfg.ballR * 1.35 * x.s), rot = b.spin || 0;
      const gr = h.createRadialGradient(x.x - r * .35, x.y - r * .35, r * .1, x.x, x.y, r);
      if(SPOR === 'basket'){ gr.addColorStop(0, '#ffb070'); gr.addColorStop(.65, '#e8701c'); gr.addColorStop(1, '#8a3a08'); }
      else { gr.addColorStop(0, '#fff8c8'); gr.addColorStop(.7, '#f4d21c'); gr.addColorStop(1, '#a88a08'); }
      h.fillStyle = gr; h.beginPath(); h.arc(x.x, x.y, r, 0, 6.283); h.fill();
      if(r > 2.5){
        h.save(); h.beginPath(); h.arc(x.x, x.y, r, 0, 6.283); h.clip();
        if(SPOR === 'basket'){ h.strokeStyle = 'rgba(20,10,5,.75)'; h.lineWidth = Math.max(.7, r * .12); h.beginPath(); h.moveTo(x.x + Math.cos(rot) * r, x.y + Math.sin(rot) * r); h.lineTo(x.x - Math.cos(rot) * r, x.y - Math.sin(rot) * r); h.stroke(); h.beginPath(); h.ellipse(x.x, x.y, r * .45, r, rot, 0, 6.283); h.stroke(); }
        else { h.strokeStyle = '#1f4fb4'; h.lineWidth = r * .38; for(let i = 0; i < 3; i++){ const a = rot + i * 2.1; h.beginPath(); h.arc(x.x + Math.cos(a) * r * 1.15, x.y + Math.sin(a) * r * 1.15, r * 1.15, 0, 6.283); h.stroke(); } }
        h.restore();
      }
    }

    // ───── kare: arka plan, zemin, tribünler, panolar, derinliğe göre oyuncular / top / sahne nesneleri ─────
    const view = { P, q, h, poly, line, path, arcPts, seg, kit, N, W, B:() => B, T:() => T, flash:0, flashText:'', skor:[0, 0], clk:cfg.clk0, cheer:0, players:[], ball:null, props:() => [] };
    function render(){
      h.setTransform(E, 0, 0, E, 0, 0);
      const g = h.createLinearGradient(0, 0, 0, T * .5); g.addColorStop(0, '#0e1013'); g.addColorStop(1, '#23272c'); h.fillStyle = g; h.fillRect(0, 0, B, T);
      cfg.floor(view);
      AR.tribun(h, stad, q, B, T, [N.px, N.py], view.cheer > 0);
      const info = { gol:view.flash > 0, golYazi:view.flashText, skor:view.skor, dk:view.clk, ev:{ kisa:ev.kisa, renk1:kit[0].shirt, renk2:kit[0].shorts }, dep:{ kisa:dep.kisa, renk1:kit[1].shirt, renk2:kit[1].shorts } };
      boards.forEach((S, i) => board(S, i, info));
      const C = [];
      for(const S of view.players){ const J = P(S.x, S.y, 0); if(J) C.push([J.d, () => drawP(S)]); }
      if(view.ball){ const J = P(view.ball.x, view.ball.y, 0); if(J) C.push([J.d - .3, () => drawBall(view.ball)]); }
      for(const pr of view.props()){ const J = P(pr.x, pr.y, pr.z || 0); if(J) C.push([J.d + (pr.bias || 0), pr.draw]); }
      C.sort((a, b) => b[0] - a[0]); for(const c of C) c[1]();
      const Y = h.createLinearGradient(0, 0, 0, T * .35); Y.addColorStop(0, 'rgba(255,245,220,.06)'); Y.addColorStop(1, 'rgba(255,245,220,0)'); h.fillStyle = Y; h.fillRect(0, 0, B, T * .35);
    }
    // kamera: Champion Battle gibi topu yumuşakça izler; ölü topta / molada geniş açı
    let V = 1;
    function camera(dt, tx, ty, wide, quick){
      V += ((wide ? 1 : 0) - V) * Math.min(1, dt * (wide ? 1.2 : .75));
      const Y = clamp(tx, -cfg.Lc / 2 + cfg.camPad, cfg.Lc / 2 - cfg.camPad) * (1 - V), H = (ty * .75 - cfg.Wc * .09) * (1 - V) + cfg.camY * V;
      const A = Math.min(1, dt * (quick ? 3.5 : 1.8));
      N.tx += (Y + OX - N.tx) * A; N.ty += (H + OY - N.ty) * A;
      N.R = cfg.R0 + V * cfg.R0 * 1.25; N.tilt = .6 - V * .2; W();
    }
    // ekran öğeleri
    const strip = p('.strip'), s1 = p('.s1'), s2 = p('.s2'), clk = p('.clk'), fill = p('.fill');
    view.strip = (t, kind = '') => { strip.textContent = t; strip.classList.toggle('goal', kind === 'gol'); for(const a of ['kart', 'kirmizi', 'var', 'ofsayt', 'penalti']) strip.classList.toggle(a, kind === a); };
    view.score = (a, b, c, f) => { s1.textContent = a; s2.textContent = b; clk.textContent = c; view.skor = [a, b]; view.clk = c; if(f != null) fill.style.width = clamp(f, 0, 1) * 100 + '%'; };
    view.render = render; view.camera = camera; view.$ = p;
    // tekrar: son ~4,5 sn yarı hızda, köşede kırmızı R
    const REC = [], RN = 330; let rec = 0, rp = null;
    view.record = (snap) => { if(rp) return; REC[rec % RN] = snap(); rec++; };
    view.replay = (label, apply, done) => {
      const n = Math.min(rec, 270); if(n < 40) return false;
      const fr = []; for(let i = rec - n; i < rec; i++) fr.push(REC[i % RN]);
      rp = { fr, i:0, apply, done }; p('.tekrar').hidden = false; p('.tekrar-r').hidden = false; p('.tekrar b').textContent = label || ''; return true;
    };
    view.replaying = () => !!rp;
    view.stepReplay = (dt) => { if(!rp) return false; rp.i += dt * 60 * .5; const k = Math.floor(rp.i); if(k >= rp.fr.length){ const d = rp.done; rp = null; p('.tekrar').hidden = true; p('.tekrar-r').hidden = true; rec = 0; if(d) d(); return false; } rp.apply(rp.fr[k]); return true; };
    // devre / maç sonu ekranları (Champion Battle'ın istatistik tablosu)
    const row = (a, t, b) => `<tr><td>${a}</td><th>${t}</th><td>${b}</td></tr>`;
    view.devre = (title, sc, sub, rows) => { const d = p('.devre'); d.innerHTML = `<div class="dv-ic"><h2>${esc(title)}</h2><div class="sonskor"><span>${esc(ev.ad)}</span><b>${sc[0]} – ${sc[1]}</b><span>${esc(dep.ad)}</span></div><div class="sub">${sub}</div><table class="istat">${rows.map(r => row(...r)).join('')}</table></div>`; d.hidden = false; };
    view.devreKapat = () => { p('.devre').hidden = true; };
    view.son = (sc, sub, rows, extra) => { const o = p('.ov'); o.innerHTML = `<h1>Maç sona erdi</h1><div class="sonskor"><span>${esc(ev.ad)}</span><b>${sc[0]} – ${sc[1]}</b><span>${esc(dep.ad)}</span></div><div class="sub">${sub}</div><table class="istat">${rows.map(r => row(...r)).join('')}</table>${extra || ''}<div class="sig">Bir Mr. Anduv! yapımıdır.</div>`; o.hidden = false; };
    // tribün sesi (Champion Battle'ın sesi)
    const ses = CBM.ses(); view.ses = ses; if(Q.get('ses') !== '0') try { ses.baslat(); } catch(e){}
    W();
    return view;
  }
  const SKINS = ['#e2b48c', '#c48a62', '#8d5a3b', '#f0c9a4', '#a8714c'], HAIRS = ['rgba(20,14,10,.8)', '#2a1a10', '#4a2e1a', '#7a4a20', '#c8a050', '#1a1a1a'];
  const looks = (s) => { let h = 0; for(const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return { skin:SKINS[h % SKINS.length], hair:HAIRS[(h >> 3) % HAIRS.length] }; };
  const clubOf = (e, side) => { const T = e[side]; return { id:'r' + side, ad:T.n, kisa:(T.ab || T.n.slice(0, 3)).toUpperCase(), renk1:T.c1 || '#888888', renk2:T.c2 || '#ffffff' }; };

  // ═════════════════════════ BASKETBOL ═════════════════════════
  function basket(e, d){
    const Lh = 14, WD = 7.5, BX = 12.425, RIM = 3.05, R3 = 6.75;
    const ev = clubOf(e, 'h'), dep = clubOf(e, 'a'), T = [ev, dep];
    const kok = document.getElementById('app'); kok.style.display = 'block'; kok.hidden = false;
    const V = makeView(kok, ev, dep, { Lc:28, Wc:15, EX:4.2, EY:4.2, R0:23, camPad:4, camY:-1, clk0:'Ç1', sleeve:'yok', shortsW:.42, ballR:.12,
      tl:[['Ç1', 'left:6px'], ['Ç2', 'left:calc(25% - 6px)'], ['İY', 'left:calc(50% - 8px)'], ['Ç4', 'left:calc(75% - 6px)'], ['MS', 'right:6px']],
      sock:() => '#f2f2f2', floor:floorB });
    // ── zemin: parke (Champion Battle'ın çim şeritleri gibi tahta şeritler), boyalı alan, çizgiler ──
    function floorB(v){
      for(let x = -26; x < 26; x += 6) for(let y = -16; y < 16; y += 6) v.poly([[x, y], [x + 6.05, y], [x + 6.05, y + 6.05], [x, y + 6.05]], '#2b2621');
      v.poly([[-Lh - 2, -WD - 2], [Lh + 2, -WD - 2], [Lh + 2, WD + 2], [-Lh - 2, WD + 2]], v.kit[0].shirt + '');
      v.poly([[-Lh - 1.6, -WD - 1.6], [Lh + 1.6, -WD - 1.6], [Lh + 1.6, WD + 1.6], [-Lh - 1.6, WD + 1.6]], '#3a2c22');
      const n = 28, w = 28 / n; for(let i = 0; i < n; i++) v.poly([[-Lh + i * w, -WD], [-Lh + (i + 1) * w, -WD], [-Lh + (i + 1) * w, WD], [-Lh + i * w, WD]], ['#c98f55', '#cf975c', '#c4894f', '#d29b62'][i % 4]);
      for(const s of [-1, 1]){ const bx = s * Lh; v.poly([[bx, -2.45], [bx - s * 5.8, -2.45], [bx - s * 5.8, 2.45], [bx, 2.45]], v.kit[0].shirt); }
      v.poly(v.arcPts(0, 0, 1.8, 0, 6.283, 40), v.kit[0].shirt);
      v.h.lineCap = 'round'; const lc = 'rgba(250,250,245,.9)', lw = .07;
      v.path(v.seg([[-Lh, -WD], [Lh, -WD], [Lh, WD], [-Lh, WD], [-Lh, -WD]]), lc, lw);
      v.path(v.seg([[0, -WD], [0, WD]]), lc, lw); v.path(v.arcPts(0, 0, 1.8, 0, 6.283, 48), lc, lw);
      for(const s of [-1, 1]){
        const bx = s * Lh, cx = s * BX;
        v.path(v.seg([[bx, -2.45], [bx - s * 5.8, -2.45], [bx - s * 5.8, 2.45], [bx, 2.45]]), lc, lw);
        v.path(v.arcPts(bx - s * 5.8, 0, 1.8, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2, 24), lc, lw);
        const a = Math.asin(6.6 / R3), xc = Math.cos(a) * R3;
        v.path(v.seg([[bx, -6.6], [cx - s * xc, -6.6]]), lc, lw); v.path(v.seg([[bx, 6.6], [cx - s * xc, 6.6]]), lc, lw);
        v.path(v.arcPts(cx, 0, R3, s > 0 ? Math.PI - a : -a, s > 0 ? Math.PI + a : a, 40), lc, lw);
        v.path(v.arcPts(cx, 0, 1.25, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2, 16), lc, lw);
      }
    }
    // ── potalar: Champion Battle'ın kale çizimi gibi ince çizgiler, yarı saydam pano, turuncu çember, file ──
    let netT = 0;
    function hoop(s){
      const x0 = s * (Lh + 1.2), bb = s * (Lh - 1.2), rim = s * BX, sway = netT > 0 ? Math.sin(netT * 20) * .04 : 0;
      V.poly([[x0 - .35, -.5, 0], [x0 + .35, -.5, 0], [x0 + .35, .5, 0], [x0 - .35, .5, 0]], '#1b1d20');
      V.poly([[x0 - .3, -.4, 0], [x0 + .3, -.4, 0], [x0 + .3, -.4, 1.05], [x0 - .3, -.4, 1.05]], V.kit[0].shirt);
      V.line([x0, 0, 1], [x0, 0, 3.7], '#3b4248', .12); V.line([x0, 0, 3.6], [bb, 0, 3.6], '#3b4248', .09);
      V.poly([[bb, -.9, 2.9], [bb, .9, 2.9], [bb, .9, 3.95], [bb, -.9, 3.95]], 'rgba(225,238,245,.45)', 'rgba(255,255,255,.9)', 1.5);
      V.poly([[bb, -.3, 3], [bb, .3, 3], [bb, .3, 3.45], [bb, -.3, 3.45]], null, '#e23a2a', 1.5);
      V.line([bb, 0, RIM], [rim + s * .23, 0, RIM], '#ff6a1a', .04);
      const ring = V.arcPts(rim, 0, .23, 0, 6.283, 20, RIM);
      for(let i = 0; i < 12; i++){ const a = i / 12 * 6.283, b = (i + 1.5) / 12 * 6.283; V.line([rim + Math.cos(a) * .23, Math.sin(a) * .23, RIM], [rim + Math.cos(b) * .14 + sway, Math.sin(b) * .14, RIM - .45], 'rgba(235,235,230,.7)', .015); }
      V.path(V.arcPts(rim, 0, .14, 0, 6.283, 14, RIM - .45).map(t => [t[0] + sway, t[1], t[2]]), 'rgba(235,235,230,.55)', .012);
      V.path(ring, '#ff6a1a', .045);
    }
    V.props = () => [{ x:-(Lh + 1.2), y:0, z:0, draw:() => hoop(-1) }, { x:Lh + 1.2, y:0, z:0, draw:() => hoop(1) }];

    // ── kadro: gerçek oyuncular (ilk 5 + yedekler), boy ve görünüm ──
    const ROLES = ['PG', 'SG', 'SF', 'PF', 'C'], HGT = { PG:1.88, SG:1.96, SF:2.02, PF:2.06, C:2.12 };
    const SPOT = { PG:[7.4, 0], SG:[9.6, -5.3], SF:[9.6, 5.3], PF:[11.6, -3.1], C:[11.3, 2.5] };
    let quarter = 1;
    const side = (ti) => (ti === 0 ? 1 : -1) * (quarter >= 3 ? -1 : 1);
    const POSR = { G:['PG', 'SG'], PG:['PG'], SG:['SG'], F:['SF', 'PF'], SF:['SF'], PF:['PF'], C:['C'], 'G-F':['SG', 'SF'], 'F-C':['PF', 'C'], 'F-G':['SF', 'SG'], 'C-F':['C', 'PF'] };
    function roster(sd){
      const lu = d && d.lineups && d.lineups[sd] && d.lineups[sd].p || [], st = lu.filter(p => p.st).slice(0, 5), out = {}, used = new Set();
      for(const r of ROLES) for(const p of st){ if(used.has(p) || out[r]) continue; if((POSR[(p.pos || '').toUpperCase()] || []).includes(r)){ out[r] = p; used.add(p); } }
      const rest = st.filter(p => !used.has(p)); for(const r of ROLES) if(!out[r] && rest.length) out[r] = rest.shift();
      return { st:out, bench:lu.filter(p => !p.st), all:lu };
    }
    const RS = [roster('h'), roster('a')];
    const PL = [];
    for(let ti = 0; ti < 2; ti++) ROLES.forEach((r, i) => {
      const rp = RS[ti].st[r], nm = rp ? rp.n : '', lk = looks(T[ti].ad + r);
      PL.push({ ti, team:ti, r, i, x:-side(ti) * (2 + i), y:(i - 2) * 2.5, tx:0, ty:0, z:0, jump:0, vx:0, vy:0, ph:Math.random() * 6, up:0, pose:0,
        h:HGT[r] + rand(-.04, .04), skin:lk.skin, hair:lk.hair, shoe:ti ? '#1d1d1d' : '#f2f2f2', no:rp && rp.no ? String(rp.no) : String([4, 7, 11, 14, 33][i] + ti * 10), ad:nm ? short(nm) : `${T[ti].kisa} ${[4, 7, 11, 14, 33][i] + ti * 10}`, full:nm, pts:0 });
    });
    const REF = [{ team:2, x:0, y:-WD - .8, tx:0, ty:-WD - .8, z:0, vx:0, vy:0, ph:0, skin:'#d9a882', up:0, ad:'Hakem' }, { team:2, x:6, y:WD + .8, tx:6, ty:WD + .8, z:0, vx:0, vy:0, ph:0, skin:'#c68a5a', up:0, ad:'Hakem' }];
    V.players = PL.concat(REF);
    const ball = { x:0, y:0, z:1, owner:null, fly:null, spin:0 }; V.ball = ball;
    const team = (ti) => PL.filter(p => p.ti === ti);
    const byRole = (ti, r) => PL.find(p => p.ti === ti && p.r === r);
    // veride geçen isim: o oyuncu sahada değilse ilgili mevkideki oyuncuya bu isim verilir (yedekten girmiş sayılır)
    function playerNamed(ti, who, roleHint){
      if(!who) return null; const ln = lastName(who);
      let p = team(ti).find(q => lastName(q.full || q.ad) === ln); if(p) return p;
      p = byRole(ti, roleHint) || team(ti)[0];
      const b = RS[ti].all.find(x => lastName(x.n) === ln);
      if(p.full && p.full !== who) V.strip(`🔁 ${T[ti].kisa}: ${short(who)} oyunda, ${p.ad} kenarda`);
      p.full = who; p.ad = short(who); if(b && b.no) p.no = String(b.no);
      return p;
    }
    const spotOf = (p, ti) => { const s = side(ti), sp = SPOT[p.r]; return [s * sp[0], sp[1] * (s > 0 ? 1 : -1)]; };
    const defSpot = (dd, a) => { const s = side(a.ti), bx = s * BX; return [a.x + (bx - a.x) * .34, a.y + (0 - a.y) * .3 + (a.y >= 0 ? -.5 : .5)]; };

    // ── senaryo: gerçek sayı akışından hücumlar ──
    const parseWho = (x) => { const m = /(?:!|:)\s*([^()·]+?)\s*\(/.exec(x || ''); return m ? m[1].trim() : ''; };
    const parseScore = (x) => { const m = /·\s*(\d+)\s*-\s*(\d+)/.exec(x || ''); return m ? [+m[1], +m[2]] : null; };
    const qOf = (m) => { const k = /Ç(\d)/.exec(m || ''); return k ? +k[1] : /UZ/.test(m || '') ? 5 : null; };
    function plansFrom(lines){
      const ev2 = [];
      for(const l of lines){
        const ti = l.s === 'h' ? 0 : l.s === 'a' ? 1 : null; if(ti === null) continue;
        if(l.k === 'uclu' || l.k === 'basket' || l.k === 'serbest'){
          const pts = l.k === 'uclu' ? 3 : l.k === 'basket' ? 2 : 1, prev = ev2[ev2.length - 1];
          if(pts === 1 && prev && prev.type === 'ft' && prev.ti === ti && prev.m === l.m){ prev.n++; prev.after = parseScore(l.x) || prev.after; prev.o = l.o; continue; }
          ev2.push({ type:pts === 1 ? 'ft' : 'score', ti, pts, n:1, who:parseWho(l.x), after:parseScore(l.x), m:l.m, o:l.o });
        } else if(l.k === 'calma' || l.k === 'blok') ev2.push({ type:l.k === 'calma' ? 'steal' : 'block', ti, who:parseWho(l.x), m:l.m, o:l.o });
        else if(l.k === 'mola') ev2.push({ type:'timeout', ti, m:l.m, o:l.o });
      }
      const out = []; let last = null;
      for(const x of ev2){
        if(x.type === 'timeout'){ out.push(x); continue; }
        if(x.type === 'steal' || x.type === 'block'){ out.push({ type:x.type === 'steal' ? 'turnover' : 'blocked', ti:1 - x.ti, by:x.who, m:x.m, o:x.o }); last = x.ti; continue; }
        if(last === x.ti) out.push({ type:'miss', ti:1 - x.ti, m:x.m, o:x.o });
        out.push(x); last = x.ti;
      }
      return out;
    }
    // veri olmayan bölüm (özet): iki takımın sayıları ayrı ayrı dağıtılır; gösterilen hücumlar arası skor tabelası atlar
    function synth(from, to, n, q0, q1){
      const need = [Math.max(0, to[0] - from[0]), Math.max(0, to[1] - from[1])], tot = need[0] + need[1] || 1;
      const k = [Math.round(n * need[0] / tot), 0]; k[1] = Math.max(0, n - k[0]);
      const cnt = [0, 0], out = [];
      for(let i = 1; i <= n; i++){
        const rem = [k[0] - cnt[0], k[1] - cnt[1]];
        const fr = [k[0] ? cnt[0] / k[0] : 1, k[1] ? cnt[1] / k[1] : 1]; let ti = fr[0] <= fr[1] ? 0 : 1; if(Math.random() < .3) ti = 1 - ti; if(rem[ti] <= 0) ti = 1 - ti; if(rem[ti] <= 0) break;
        cnt[ti]++;
        const after = [0, 1].map(t => Math.round(from[t] + need[t] * (k[t] ? cnt[t] / k[t] : 0)));
        const q = Math.min(4, Math.max(1, Math.round(lerp(q0, q1, i / n))));
        const r = Math.random(), type = r < .12 ? 'miss' : 'score', pts = r < .45 ? 2 : r < .75 ? 3 : 2;
        if(type === 'miss') out.push({ type:'miss', ti, m:`Ç${q}`, syn:true });
        out.push({ type:'score', ti, pts, who:'', after, m:`Ç${q}`, syn:true });
      }
      return out;
    }
    function buildOzet(){
      const fin = [e.h.sc || 0, e.a.sc || 0], N2 = Math.max(16, Math.floor(SURE / 7.2));
      let kn = plansFrom(((d && d.feed) || []).slice());
      if(kn.length > N2 - 6) kn = kn.slice(kn.length - (N2 - 6));
      const f = kn.find(x => x.after);
      let s0 = f ? [f.after[0] - (f.ti === 0 ? (f.pts || 0) * (f.n || 1) : 0), f.after[1] - (f.ti === 1 ? (f.pts || 0) * (f.n || 1) : 0)] : fin;
      s0 = [Math.max(0, s0[0]), Math.max(0, s0[1])];
      let plans = [...synth([0, 0], s0, Math.max(4, N2 - kn.length), 1, f ? (qOf(f.m) || 4) : 4), ...kn];
      let lastA = null; for(const x of plans) if(x.after) lastA = x.after;
      if(!lastA || lastA[0] !== fin[0] || lastA[1] !== fin[1]) plans = plans.concat(synth(lastA || [0, 0], fin, 3, 4, 4));
      return plans;
    }

    // ── maç durumu ve istatistik ──
    let score = [0, 0], clock = 'Ç1 10:00', poss = null, queue = [], over = false, liveHold = false, tt = 0, FIN = [e.h.sc || 0, e.a.sc || 0], htShown = false, pauseUntil = 0;
    const ST = [0, 1].map(() => ({ f2:0, a2:0, f3:0, a3:0, ft:0, fta:0, reb:0, ast:0, stl:0, blk:0, foul:0, to:0 }));
    const fillOf = () => { const k = /Ç(\d)\s*(\d+):(\d+)/.exec(clock); if(!k) return quarter >= 5 ? 1 : (quarter - 1) / 4; return clamp((+k[1] - 1 + (1 - (+k[2] * 60 + +k[3]) / 600)) / 4, 0, 1); };
    const hud = () => V.score(score[0], score[1], clock.replace(/Ç(\d)/, '$1Ç'), fillOf());
    function give(p){ ball.owner = p; ball.fly = null; }
    function throwBall(to, dur, apex, then){ ball.owner = null; ball.fly = { x0:ball.x, y0:ball.y, z0:ball.z, x1:to[0], y1:to[1], z1:to[2], t:0, d:dur, ap:apex, then }; }
    function pickShooter(plan){
      const ti = plan.ti, hint = plan.pts === 3 ? ['SG', 'SF', 'PG'][Math.random() * 3 | 0] : plan.pts === 2 ? ['PF', 'C', 'SF', 'SG'][Math.random() * 4 | 0] : ROLES[Math.random() * 5 | 0];
      return (plan.who && playerNamed(ti, plan.who, hint)) || byRole(ti, hint);
    }
    function quarterBreak(q){
      if(q === 3 && !htShown){
        htShown = true; PL.forEach(p => { p.x = -p.x; });
        V.devre('Devre arası', score, `${esc(T[0].kisa)} ${score[0]} – ${score[1]} ${esc(T[1].kisa)} · ilk yarı bitti`, statRows(2));
        try { V.ses.olay('devre'); } catch(err){}
        pauseUntil = performance.now() + (LIVE ? 9e9 : 4500);
      } else { V.strip(q === 5 ? 'Uzatma başlıyor' : `${q}. çeyrek başladı`); try { V.ses.olay('devre2'); } catch(err){} }
    }
    function nextPossession(){
      let plan = queue.shift();
      if(!plan){
        if(!LIVE){ finish(); return; }
        if(liveHold){ poss = null; return; }
        plan = { type:'miss', ti:poss ? 1 - poss.ti : 0, filler:true };
      }
      const q = qOf(plan.m); if(q && q !== quarter){ const was = quarter; quarter = q; if(q === 3 && was < 3) quarterBreak(3); else quarterBreak(q); }
      if(plan.m) clock = plan.m;
      hud();
      if(plan.type === 'timeout'){ V.strip(`⏱ Mola · ${T[plan.ti].ad}`); poss = { plan, ti:plan.ti, ph:'end', t:-1.5 }; return; }
      const ti = plan.ti, s = side(ti);
      poss = { plan, ti, ph:'bring', t:0, passes:plan.type === 'ft' ? 0 : (Math.random() * 3 | 0) + 1, handler:byRole(ti, 'PG') };
      const hd = poss.handler; hd.x = -s * 3; hd.y = rand(-2, 2); give(hd);
      team(ti).forEach(p => { if(p !== hd){ p.x = -s * rand(0, 5); p.y = rand(-6, 6); } });
      team(1 - ti).forEach(p => { p.x = s * rand(3, 9); p.y = rand(-5, 5); });
      V.strip(`${hd.ad} topu getiriyor`);
      if(plan.type === 'ft') setupFT();
    }
    function setupFT(){
      const pp = poss, s = side(pp.ti), bx = s * BX, sh = pickShooter({ ti:pp.ti, pts:1, who:pp.plan.who });
      pp.shooter = sh; pp.ftLeft = pp.plan.n || 1; pp.ftMade = 0; pp.ph = 'ft'; pp.t = -1.2;
      sh.x = bx - s * 4.6; sh.y = 0; give(sh);
      const lane = [[1.75, 2.5], [1.75, -2.5], [2.85, 2.5], [2.85, -2.5], [3.95, 2.5], [3.95, -2.5], [5.6, 4.5], [5.6, -4.5]];
      let k = 0; PL.forEach(q => { if(q === sh) return; const l = lane[k++ % lane.length]; q.x = bx - s * l[0]; q.y = l[1]; });
      const fouler = team(1 - pp.ti)[Math.random() * 5 | 0]; ST[1 - pp.ti].foul++;
      V.strip(`Faul · ${fouler.ad} · ${sh.ad} serbest atış çizgisinde (${pp.plan.n || 1} atış)`, 'kart'); try { V.ses.olay('faul'); } catch(err){}
    }
    function step(dt){
      tt += dt; netT = Math.max(0, netT - dt); V.flash = Math.max(0, V.flash - dt); V.cheer = Math.max(0, V.cheer - dt);
      if(performance.now() < pauseUntil){ moveAll(dt); updBall(dt); return; }
      if(htShown && !V.$('.devre').hidden) V.devreKapat();
      if(!poss){ if(!over && !liveHold) nextPossession(); moveAll(dt); updBall(dt); return; }
      const pp = poss, s = side(pp.ti), bx = s * BX, plan = pp.plan; pp.t += dt;
      if(plan.type === 'timeout'){ if(pp.t > 1.2) poss = null; moveAll(dt); updBall(dt); return; }
      team(pp.ti).forEach(q => { if(q === ball.owner && pp.ph !== 'ft') return; const sp = spotOf(q, pp.ti); if(pp.ph === 'bring'){ q.tx = lerp(-s * 2, sp[0], Math.min(1, pp.t / 2.2)); q.ty = sp[1]; } else if(pp.ph !== 'ft'){ q.tx = sp[0] + Math.sin(tt * .8 + q.i) * .8; q.ty = sp[1] + Math.cos(tt * .7 + q.i) * .6; } });
      if(pp.ph !== 'ft') team(1 - pp.ti).forEach((dd, i) => { const a = team(pp.ti)[i]; const ds = defSpot(dd, a); dd.tx = ds[0]; dd.ty = ds[1]; });
      else PL.forEach(q => { q.tx = q.x; q.ty = q.y; });
      REF[0].tx = clamp(ball.x * .8, -10, 10); REF[1].tx = clamp(ball.x * .8 + s * 3, -11, 11);
      if(pp.ph === 'bring'){ const hd = ball.owner; if(hd){ hd.tx = s * 6.8; hd.ty = hd.y * .9; } if(pp.t > 2.4){ pp.ph = 'pass'; pp.t = 0; } }
      else if(pp.ph === 'pass'){
        if(!ball.fly && pp.t > .45){
          if(pp.passes > 0){
            const from = ball.owner, mates = team(pp.ti).filter(q => q !== from), to = mates[Math.random() * mates.length | 0]; pp.passes--;
            if(pp.passes === 0 && plan.type === 'turnover'){
              const thief = (plan.by && playerNamed(1 - pp.ti, plan.by, to.r)) || team(1 - pp.ti)[to.i];
              throwBall([lerp(from.x, to.x, .55), lerp(from.y, to.y, .55), 1.1], .35, .2, () => { give(thief); ST[1 - pp.ti].stl++; ST[pp.ti].to++; V.strip(`Top çalma! ${thief.ad} · ${T[1 - pp.ti].kisa}`, 'kart'); try { V.ses.olay('kurtaris'); } catch(err){} pp.ph = 'end'; pp.t = 0; });
            } else { throwBall([to.x, to.y, 1.2], .55, .5, () => { give(to); }); if(Math.random() < .5) V.strip(`${from.ad} ➜ ${to.ad}`); }
            pp.t = 0;
          } else {
            pp.ph = 'move'; pp.t = 0; pp.three = plan.type === 'score' ? plan.pts === 3 : Math.random() < .4;
            pp.shooter = plan.type === 'score' ? pickShooter(plan) : byRole(pp.ti, pp.three ? ['SG', 'SF'][Math.random() * 2 | 0] : ['PF', 'C', 'SF'][Math.random() * 3 | 0]);
            pp.assist = ball.owner !== pp.shooter ? ball.owner : null;
            if(ball.owner !== pp.shooter) throwBall([pp.shooter.x, pp.shooter.y, 1.2], .5, .5, () => give(pp.shooter));
          }
        }
      } else if(pp.ph === 'move'){
        const sh = pp.shooter;
        if(pp.dunk == null) pp.dunk = !pp.three && plan.type === 'score' && Math.random() < .35;
        if(pp.three){ const a = Math.atan2(sh.y, -(sh.x - bx) * s) || .3; sh.tx = bx - s * Math.cos(a) * (R3 + .5); sh.ty = clamp(Math.sin(a) * (R3 + .5), -6.3, 6.3); }
        else { sh.tx = bx - s * (pp.dunk ? .6 : 1.4); sh.ty = sh.y > 0 ? .7 : -.7; }
        if(ball.owner === sh && pp.t > (pp.three ? .7 : 1.1) && Math.hypot(sh.x - sh.tx, sh.y - sh.ty) < (pp.three ? 1.2 : .9)){ pp.ph = 'shot'; pp.t = 0; shoot(); }
        if(pp.t > 3 && ball.owner === sh){ pp.ph = 'shot'; pp.t = 0; shoot(); }
      } else if(pp.ph === 'ft'){
        if(pp.t > 1.3 && !ball.fly && ball.owner === pp.shooter){
          const made = pp.ftMade < (plan.n || 1); pp.ftLeft--; pp.t = 0; pp.shooter.pose = 3; ST[pp.ti].fta++;
          throwBall([bx, 0, RIM + .02], .9, 1.2, () => { pp.shooter.pose = 0; if(made){ pp.ftMade++; ST[pp.ti].ft++; addScore(pp.ti, 1, plan, pp.shooter); V.strip(`Serbest atış: ${pp.shooter.ad} (${pp.ftMade}/${plan.n || 1}) · ${score[0]}-${score[1]}`); } netDrop(bx, () => { if(pp.ftLeft > 0) give(pp.shooter); else { pp.ph = 'end'; pp.t = 0; } }); });
        }
      } else if(pp.ph === 'end'){ if(pp.t > (plan.type === 'score' ? 1.4 : .9) && !V.replaying()) poss = null; }
      moveAll(dt); updBall(dt);
    }
    function shoot(){
      const pp = poss, s = side(pp.ti), bx = s * BX, plan = pp.plan, sh = pp.shooter, make = plan.type === 'score';
      sh.jump = pp.dunk ? .9 : .45; sh.pose = 3;
      if(pp.three) ST[pp.ti].a3++; else ST[pp.ti].a2++;
      V.strip(pp.three ? `${sh.ad} üçlük denedi!` : pp.dunk ? `${sh.ad} potaya uçuyor!` : `${sh.ad} şut çekti!`); try { V.ses.olay('sut'); } catch(err){}
      if(plan.type === 'blocked'){
        const bl = (plan.by && playerNamed(1 - pp.ti, plan.by, 'C')) || team(1 - pp.ti)[sh.i]; bl.tx = sh.x + (bx - sh.x) * .2; bl.ty = sh.y; bl.jump = .8; bl.pose = 3; setTimeout(() => { bl.pose = 0; }, 500);
        throwBall([sh.x + (bx - sh.x) * .3, sh.y + rand(-3, 3), 2.6], .35, .3, () => { ST[1 - pp.ti].blk++; V.strip(`BLOK! ${bl.ad} · ${T[1 - pp.ti].kisa}`, 'kart'); try { V.ses.olay('kurtaris'); } catch(err){} const reb = team(1 - pp.ti)[Math.random() * 5 | 0]; throwBall([reb.x, reb.y, 1], .6, .3, () => { give(reb); ST[1 - pp.ti].reb++; pp.ph = 'end'; pp.t = 0; }); });
        return;
      }
      const dist = Math.hypot(sh.x - bx, sh.y), dur = pp.dunk ? .45 : clamp(.6 + dist * .07, .7, 1.25), apex = pp.dunk ? .25 : clamp(1 + dist * .22, 1, 2.6);
      throwBall([bx, 0, RIM + .05], dur, apex, () => {
        sh.pose = 0;
        if(make){
          if(pp.three) ST[pp.ti].f3++; else ST[pp.ti].f2++; if(pp.assist) ST[pp.ti].ast++;
          addScore(pp.ti, plan.pts, plan, sh); V.cheer = 2.5;
          const big = plan.pts === 3 || pp.dunk;
          V.flash = big ? 2.4 : 0; V.flashText = plan.pts === 3 ? 'ÜÇLÜK!' : 'SMAÇ!';
          V.strip(`${plan.pts === 3 ? 'ÜÇLÜK!' : pp.dunk ? 'SMAÇ!' : 'SAYI!'} ${sh.ad}${pp.assist ? ' · asist ' + pp.assist.ad : ''} · ${T[0].kisa} ${score[0]}-${score[1]} ${T[1].kisa}`, 'gol');
          try { V.ses.olay(big ? 'gol' : 'korner', { ev:pp.ti === 0 }); } catch(err){}
          netDrop(bx, () => { pp.ph = 'end'; pp.t = 0; if(big && performance.now() - lastRep > 25000 && (pp.dunk || Math.random() < .4)){ lastRep = performance.now(); setTimeout(() => replay(plan.pts === 3 ? `ÜÇLÜK · ${sh.ad}` : `SMAÇ · ${sh.ad}`), 900); } });
        } else {
          const reb = team(1 - pp.ti).find(q => q.r === 'C') || team(1 - pp.ti)[0]; reb.tx = bx - s * 1.6; reb.ty = rand(-1.5, 1.5); reb.jump = .5;
          V.strip(`${sh.ad} kaçırdı, top çemberden döndü`);
          throwBall([bx - s * rand(1.2, 2.2), rand(-1.8, 1.8), 1.8], .55, .7, () => { give(reb); ST[1 - pp.ti].reb++; V.strip(`Ribaund: ${reb.ad}`); pp.ph = 'end'; pp.t = 0; });
        }
      });
    }
    function netDrop(bx, then){ netT = .7; ball.owner = null; ball.fly = { x0:bx, y0:0, z0:RIM, x1:bx, y1:0, z1:.3, t:0, d:.45, ap:0, then }; }
    function addScore(ti, pts, plan, who){
      if(plan.after && (plan.type === 'score' || (plan.type === 'ft' && poss && poss.ftLeft === 0))) score = plan.after.slice(); else score[ti] += pts;
      if(who) who.pts += pts; hud();
      post({ durum:{ skor:score.slice(), m:clock, o:plan.o != null ? plan.o : null } });
    }
    function moveAll(dt){
      for(const p of V.players){
        const dx = p.tx - p.x, dy = p.ty - p.y, dd = Math.hypot(dx, dy), sp = ball.owner === p ? 5.2 : 6.4;
        let vx = 0, vy = 0; if(dd > .05 && isFinite(dx)){ const k = Math.min(1, sp * dt / dd); vx = dx * k / dt; vy = dy * k / dt; p.x += dx * k; p.y += dy * k; }
        p.vx = lerp(p.vx, vx, Math.min(1, dt * 10)); p.vy = lerp(p.vy, vy, Math.min(1, dt * 10)); p.ph += Math.hypot(p.vx, p.vy) * dt * 3.2;
        if(p.jump != null){ p.jump = Math.max(0, p.jump - dt * 1.4); p.z = p.jump > 0 ? Math.sin(Math.min(1, p.jump / .9) * Math.PI) * .62 : 0; }
        p.up = lerp(p.up || 0, p.pose === 3 ? 1 : 0, Math.min(1, dt * 12));
        p.label = ball.owner === p && p.team !== 2;
      }
    }
    function updBall(dt){
      if(ball.owner){
        const o = ball.owner, drib = poss && (poss.ph === 'bring' || poss.ph === 'move') && o.pose !== 3;
        ball.x = o.x + .3; ball.y = o.y - .25; ball.z = drib ? Math.abs(Math.sin(tt * 9)) * .85 + .05 : (o.z || 0) + (o.pose === 3 ? o.h + .25 : 1.0); ball.spin += dt * 4; return;
      }
      const f = ball.fly; if(!f){ ball.z = Math.max(0, ball.z - dt * 3); return; }
      f.t += dt; const k = Math.min(1, f.t / f.d);
      ball.x = lerp(f.x0, f.x1, k); ball.y = lerp(f.y0, f.y1, k); ball.z = lerp(f.z0, f.z1, k) + Math.sin(k * Math.PI) * f.ap; ball.spin += dt * 9;
      if(k >= 1){ ball.fly = null; const t = f.then; f.then = null; if(t) t(); }
    }
    // ekran tabloları yalnız gerçek veriden: skor, çeyrek skorları, en skorerler (canlandırmanın kendi sayımları gösterilmez)
    function statRows(upto){
      const qh = e.h.q || [], qa = e.a.q || [], per = (d && d.periods) || [], rows = [[score[0], 'Sayı', score[1]]], n = Math.max(qh.length, qa.length, per.length);
      for(let i = 0; i < Math.min(n, upto || 9); i++){ const a = qh[i] != null ? qh[i] : per[i] && per[i][0], b = qa[i] != null ? qa[i] : per[i] && per[i][1]; if(a == null && b == null) continue; rows.push([a ?? '–', i < 4 ? `${i + 1}. çeyrek` : `${i - 3}. uzatma`, b ?? '–']); }
      return rows;
    }
    function finish(){
      if(over) return; over = true; poss = null;
      score = [Number.isFinite(FIN[0]) ? FIN[0] : score[0], Number.isFinite(FIN[1]) ? FIN[1] : score[1]]; clock = 'MS'; hud(); V.score(score[0], score[1], 'MS', 1);
      try { V.ses.olay('bitti', { evKazandi:score[0] > score[1] }); } catch(err){}
      const top = (ti) => { const lu = RS[ti].all.filter(x => x.pts).sort((a, b) => b.pts - a.pts)[0]; if(lu) return [short(lu.n), lu.pts]; const p = team(ti).slice().sort((a, b) => b.pts - a.pts)[0]; return p && p.pts ? [p.ad, p.pts] : null; };
      const sub = [0, 1].map(ti => { const t = top(ti); return t ? `⭐ ${esc(t[0])} ${t[1]} sayı <small>(${esc(T[ti].kisa)})</small>` : ''; }).filter(Boolean).join(' · ') || 'Maç sona erdi.';
      V.son(score, sub, statRows());
      post({ durum:{ skor:score.slice(), m:'MS' } });
      setTimeout(() => post({ olay:'bitti', skor:score.slice() }), 6500);
    }
    // tekrar
    const snap = () => ({ p:V.players.map(p => [p.x, p.y, p.z || 0, p.vx, p.vy, p.ph, p.up || 0]), b:[ball.x, ball.y, ball.z] });
    const apply = (f) => { f.p.forEach((a, i) => { const p = V.players[i]; [p.x, p.y, p.z, p.vx, p.vy, p.ph, p.up] = a; }); [ball.x, ball.y, ball.z] = f.b; };
    let live0 = null, lastRep = 0;
    function replay(label){ live0 = snap(); const ok = V.replay(label, apply, () => { apply(live0); }); }
    // döngü
    let last = performance.now();
    function loop(now){
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if(!V.stepReplay(dt)){ step(dt); V.record(snap); }
      const wide = !poss || poss.ph === 'ft' || performance.now() < pauseUntil || over;
      const tx = V.replaying() ? ball.x : poss ? ball.x + side(poss.ti) * 2.5 : ball.x;
      V.camera(dt, tx, ball.y, wide, !!(poss && poss.ph === 'shot'));
      try { V.ses.guncelle(dt, over ? 0 : clamp(Math.abs(ball.x) / Lh, 0, 1), poss ? poss.ti === 0 : true, V.replaying()); } catch(err){}
      V.render(); requestAnimationFrame(loop);
    }
    setInterval(() => { if(!over) post({ durum:{ skor:score.slice(), m:clock, o:poss && poss.plan && poss.plan.o } }); }, 1000);
    // başlat
    if(!LIVE || e.st === 'post'){ queue = buildOzet(); V.strip(`${T[0].ad} – ${T[1].ad} · maç özeti`); }
    else {
      score = [e.h.sc || 0, e.a.sc || 0]; clock = e.lbl || 'CANLI'; quarter = qOf(e.lbl) || 1; if(quarter >= 3) htShown = true;
      const seen = new Set(((d && d.feed) || []).map(l => l.o + '|' + l.m + '|' + l.x));
      V.strip(`Canlı · ${T[0].ad} – ${T[1].ad} · ${clock}`);
      setInterval(async () => {
        try {
          const D = await load(); if(!D.e) return;
          const half = D.e.lbl === 'İY' || /DA|ARA/.test(D.e.lbl || '');
          liveHold = half || D.e.st === 'post';
          if(htShown && pauseUntil > performance.now() + 1e8 && !half) pauseUntil = 0;     // canlı: devre arası ekranı ikinci yarı başlayınca kalkar
          if(half && !htShown && quarter >= 2){ quarterBreak(3); quarter = 3; }
          const fresh = ((D.d && D.d.feed) || []).filter(l => !seen.has(l.o + '|' + l.m + '|' + l.x)); fresh.forEach(l => seen.add(l.o + '|' + l.m + '|' + l.x));
          if(D.d) d = D.d; e = D.e;
          queue.push(...plansFrom(fresh)); if(queue.length > 6) queue = queue.slice(-6);
          if(D.e.st === 'post' && !queue.length && !over){ FIN = [D.e.h.sc || 0, D.e.a.sc || 0]; finish(); }
          if(!queue.length && !poss) { clock = D.e.lbl || clock; hud(); }
        } catch(err){}
      }, 8000);
    }
    hud();
    try { V.ses.olay('basla'); } catch(err){}
    post({ kamera:'Yayın' }); post({ olay:'basladi', mod:MOD, h:T[0].ad, a:T[1].ad });
    requestAnimationFrame(loop);
  }

  // ═════════════════════════ VOLEYBOL ═════════════════════════
  function voley(e, d){
    const KADIN = Q.get('erkek') !== '1', LX = 9, LY = 4.5, NET = KADIN ? 2.24 : 2.43;
    const ev = clubOf(e, 'h'), dep = clubOf(e, 'a'), T = [ev, dep];
    const kok = document.getElementById('app'); kok.style.display = 'block'; kok.hidden = false;
    const V = makeView(kok, ev, dep, { Lc:18, Wc:9, EX:5.2, EY:4.4, R0:17.5, camPad:3, camY:-.5, clk0:'1. SET', sleeve:'kisa', shortsW:.3, ballR:.105,
      tl:[['1.S', 'left:6px'], ['2.S', 'left:calc(25% - 8px)'], ['3.S', 'left:calc(50% - 8px)'], ['4.S', 'left:calc(75% - 8px)'], ['5.S', 'right:6px']],
      sock:() => '#f2f2f2', floor:floorV });
    function floorV(v){
      for(let x = -22; x < 22; x += 6) for(let y = -14; y < 14; y += 6) v.poly([[x, y], [x + 6.05, y], [x + 6.05, y + 6.05], [x, y + 6.05]], '#1d2a36');
      const n = 16, x0 = -LX - 5, w = (2 * LX + 10) / n;
      for(let i = 0; i < n; i++) v.poly([[x0 + i * w, -LY - 3.6], [x0 + (i + 1) * w, -LY - 3.6], [x0 + (i + 1) * w, LY + 3.6], [x0 + i * w, LY + 3.6]], i % 2 ? '#1f64a0' : '#226aa8');
      for(let i = 0; i < 12; i++){ const w2 = 2 * LX / 12; v.poly([[-LX + i * w2, -LY], [-LX + (i + 1) * w2, -LY], [-LX + (i + 1) * w2, LY], [-LX + i * w2, LY]], i % 2 ? '#d9772e' : '#de7d33'); }
      v.poly([[-3, -LY], [3, -LY], [3, LY], [-3, LY]], 'rgba(255,170,90,.18)');
      v.h.lineCap = 'round'; const lc = 'rgba(250,250,245,.9)', lw = .07;
      v.path(v.seg([[-LX, -LY], [LX, -LY], [LX, LY], [-LX, LY], [-LX, -LY]]), lc, lw);
      v.path(v.seg([[0, -LY], [0, LY]]), lc, lw); v.path(v.seg([[-3, -LY], [-3, LY]]), lc, lw); v.path(v.seg([[3, -LY], [3, LY]]), lc, lw);
    }
    // file: Champion Battle'ın kale ağı gibi ince çizgilerle; direkler, beyaz üst bant, kırmızı-beyaz antenler
    function netSeg(y0, y1){
      const c = 'rgba(235,235,230,.32)';
      for(let y = y0; y <= y1 + .001; y += .25) V.line([0, y, NET - 1], [0, y, NET], c, .012);
      for(let z = NET - 1; z <= NET + .001; z += .2) V.line([0, y0, z], [0, y1, z], c, .012);
      V.line([0, y0, NET], [0, y1, NET], '#fff', .06); V.line([0, y0, NET - 1], [0, y1, NET - 1], 'rgba(255,255,255,.7)', .03);
      for(const ay of [-LY, LY]) if(ay >= y0 - .01 && ay <= y1 + .01) for(let z = NET - 1, j = 0; z < NET + .8; z += .1, j++) V.line([0, ay, z], [0, ay, Math.min(NET + .8, z + .1)], j % 2 ? '#fff' : '#e30a17', .03);
    }
    function post2(sy){
      const y = sy * (LY + 1);
      V.line([0, y, 0], [0, y, NET + .2], '#c7ccd1', .1); V.poly([[-.16, y, 0], [.16, y, 0], [.16, y, 1.9], [-.16, y, 1.9]], V.kit[0].shirt);
      V.line([0, sy * (LY + .5), NET], [0, y, NET + .1], '#d0d0d0', .02);
    }
    function refStand(){ const y = LY + 1.6; V.poly([[-.4, y - .4, 1.3], [.4, y - .4, 1.3], [.4, y + .4, 1.3], [-.4, y + .4, 1.3]], '#3b4248'); for(const [ax, ay] of [[-.35, -.35], [.35, -.35], [-.35, .35], [.35, .35]]) V.line([ax, y + ay, 0], [ax, y + ay, 1.3], '#8a9096', .04); }
    const SEGN = 6, NW = LY + .5;
    V.props = () => { const o = []; for(let k = 0; k < SEGN; k++){ const y0 = -NW + 2 * NW * k / SEGN, y1 = -NW + 2 * NW * (k + 1) / SEGN; o.push({ x:0, y:(y0 + y1) / 2, z:0, bias:.05, draw:() => netSeg(y0, y1) }); }
      for(const sy of [-1, 1]) o.push({ x:0, y:sy * (LY + 1), z:0, draw:() => post2(sy) }); o.push({ x:0, y:LY + 1.6, z:0, bias:.2, draw:refStand }); return o; };

    const SLOTS = [[2, -3], [1.6, 0], [2, 3], [6.2, -3], [6.6, 0], [6.2, 3]];
    let setNo = 1, pts = [0, 0], sets = [0, 0], server = 0, tt = 0, rally = null, queue = [], over = false, liveHold = false, FIN = null, pauseUntil = 0;
    const ST = [0, 1].map(() => ({ sm:0, blk:0, as:0, hata:0, sayi:0 }));
    const sideOf = (ti) => (ti === 0 ? -1 : 1) * (setNo % 2 === 0 ? -1 : 1);
    const PL = [];
    for(let ti = 0; ti < 2; ti++) SLOTS.forEach((sl, i) => { const lk = looks(T[ti].ad + i); PL.push({ ti, team:ti, i, x:sideOf(ti) * sl[0], y:sl[1], tx:sideOf(ti) * sl[0], ty:sl[1], z:0, jump:0, vx:0, vy:0, ph:Math.random() * 6, up:0, pose:0,
      h:(i === 1 ? 1.93 : i === 4 ? 1.72 : 1.86) * (KADIN ? .97 : 1.05), skin:lk.skin, hair:lk.hair, pony:KADIN && (i + ti) % 3 !== 1, lib:i === 4, no:String([7, 18, 10, 3, 2, 99][i]), ad:`${T[ti].kisa} ${[7, 18, 10, 3, 2, 99][i]}` }); });
    const REFV = { team:2, x:0, y:LY + 1.6, z:1.3, tx:0, ty:LY + 1.6, vx:0, vy:0, ph:0, skin:'#e0ac7e', ad:'Hakem' };
    V.players = PL.concat([REFV]);
    const ball = { x:0, y:0, z:1, owner:null, fly:null, spin:0 }; V.ball = ball;
    const team = (ti) => PL.filter(p => p.ti === ti);
    const home = (p) => { const s = sideOf(p.ti), sl = SLOTS[p.i]; return [s * sl[0], sl[1]]; };
    const fillOf = () => over ? 1 : clamp((sets[0] + sets[1] + (pts[0] + pts[1]) / 45) / 5, 0, 1);
    const hud = () => V.score(pts[0], pts[1], over ? 'MS' : `${setNo}. SET · ${sets[0]}-${sets[1]}`, fillOf());
    function seqFor(h, a){ const win = h > a ? 0 : 1, arr = []; let x = h - (win === 0 ? 1 : 0), y = a - (win === 1 ? 1 : 0); while(x + y > 0){ const pk = Math.random() < x / (x + y) ? 0 : 1; if(pk === 0) x--; else y--; arr.push(pk); } arr.push(win); return arr; }
    function buildOzet(){
      const S = e.sets || [], Nn = Math.max(12, Math.floor(SURE / 7)), per = Math.max(3, Math.floor(Nn / Math.max(1, S.length))), out = [];
      S.forEach(([hh, aa], si) => { const seq = seqFor(hh, aa), run = [0, 0], marks = []; seq.forEach(w => { run[w]++; marks.push({ w, after:run.slice() }); });
        const pick = new Set([0, seq.length - 1, seq.length - 2, seq.length - 3].filter(i => i >= 0)); while(pick.size < Math.min(per, seq.length)) pick.add(Math.floor(Math.random() * seq.length));
        [...pick].sort((a, b) => a - b).forEach(i => out.push({ set:si + 1, ti:marks[i].w, after:marks[i].after, setEnd:i === seq.length - 1 })); });
      return out;
    }
    function fly(to, dur, apex, then){ ball.owner = null; ball.fly = { x0:ball.x, y0:ball.y, z0:ball.z, x1:to[0], y1:to[1], z1:to[2], t:0, d:dur, ap:apex, then }; }
    function nearest(ti, x, y, not){ let b = null, bd = 1e9; for(const p of team(ti)){ if(p === not) continue; const dd = Math.hypot(p.x - x, p.y - y); if(dd < bd){ bd = dd; b = p; } } return b; }
    function nextRally(){
      const plan = queue.shift();
      if(!plan){ if(!LIVE){ finish(); return; } rally = null; return; }
      if(plan.set !== setNo){ setNo = plan.set; PL.forEach(p => { const h = home(p); p.x = p.tx = h[0]; p.y = p.ty = h[1]; }); pts = [0, 0]; hud(); V.strip(`${setNo}. set başladı · setler ${sets[0]}-${sets[1]}`); try { V.ses.olay('devre2'); } catch(err){} }
      const exch = Math.random() < .5 ? 0 : (Math.random() * 3 | 0) + 1;
      rally = { plan, ph:'serve', t:0, att:server, exch };
      PL.forEach(p => { const h = home(p); p.tx = h[0]; p.ty = h[1]; });
      const sv = team(server).find(p => p.i === 5) || team(server)[0];
      rally.sv = sv; sv.x = sv.tx = sideOf(server) * (LX + 1.2); sv.y = sv.ty = rand(-2, 2);
      ball.owner = sv; ball.fly = null;
      V.strip(`Servis: ${sv.ad} · ${T[server].kisa}`);
    }
    function step(dt){
      tt += dt; V.flash = Math.max(0, V.flash - dt); V.cheer = Math.max(0, V.cheer - dt);
      if(performance.now() < pauseUntil){ moveAll(dt); updBall(dt); return; }
      if(!V.$('.devre').hidden) V.devreKapat();
      if(!rally){ if(!over && !liveHold && queue.length) nextRally(); else if(!over && !LIVE && !queue.length) finish(); moveAll(dt); updBall(dt); return; }
      const r = rally; r.t += dt;
      if(r.ph === 'serve' && r.t > 1.4){
        const recv = 1 - r.att, s = sideOf(recv), tx = s * rand(4.5, 7.5), ty = rand(-3.5, 3.5);
        r.sv.jump = .7; r.sv.pose = 3; setTimeout(() => { r.sv.pose = 0; }, 350);
        const ace = r.plan.ti === r.att && r.exch === 0 && Math.random() < .18;
        const rc = nearest(recv, tx, ty); rc.tx = tx; rc.ty = ty;
        r.ph = 'air';
        fly([tx, ty, ace ? 0 : .9], 1.1, 3.1, () => { if(ace){ ST[r.att].as++; point(r.att, `AS! ${r.sv.ad}`); return; } V.strip(`Karşılama: ${rc.ad}`); dig(rc); });
      }
      moveAll(dt); updBall(dt);
    }
    function dig(p){
      const ti = p.ti, s = sideOf(ti), setter = team(ti).find(q => q.i === 1);
      setter.tx = s * 1.2; setter.ty = .8;
      fly([s * 1.2, .8, 2.2], .85, 1.6, () => {
        setter.pose = 3; setTimeout(() => { setter.pose = 0; }, 300);
        const want = Math.random() < .5 ? 0 : 2, atk = team(ti).find(q => q.i === want) || team(ti)[0], ay = atk.ty;
        V.strip(`Pasör ${setter.ad} ➜ ${atk.ad}`);
        atk.tx = s * 2.2; atk.ty = ay;
        fly([s * 1.8, ay * .9, 3.1], .8, 1.4, () => spike(atk));
      });
    }
    function spike(atk){
      const r = rally, ti = atk.ti, s = sideOf(ti), def = 1 - ti, wins = r.plan.ti === ti;
      atk.jump = .9; atk.pose = 3; setTimeout(() => { atk.pose = 0; }, 400);
      V.strip(`${atk.ad} smaça kalktı!`); try { V.ses.olay('sut'); } catch(err){}
      team(def).filter(q => q.i <= 2).forEach(q => { q.tx = -s * .6; q.ty = clamp(atk.y + (q.i - 1) * .9, -4, 4); q.jump = .75; q.pose = 3; setTimeout(() => { q.pose = 0; }, 600); });
      const final = r.exch <= 0;
      if(final && wins){ const tx = -s * rand(3, 8), ty = rand(-4, 4); fly([tx, ty, 0], .45, .1, () => { ST[ti].sm++; point(ti, `SMAÇ! ${atk.ad}`); }); }
      else if(final && !wins){
        if(Math.random() < .5){ const bl = team(def).find(q => q.i === 1) || team(def)[0]; fly([s * rand(1, 3), atk.y + rand(-1, 1), 0], .45, .4, () => { ST[def].blk++; point(def, `BLOK! ${bl.ad}`); }); }
        else { const tx = -s * (LX + rand(.8, 2)), ty = rand(-5.5, 5.5); fly([tx, ty, 0], .5, .2, () => { ST[ti].hata++; point(def, `Aut · ${atk.ad}'in smaçı dışarıda`); }); }
      } else { r.exch--; const tx = -s * rand(4, 7), ty = rand(-3.5, 3.5), dg = nearest(def, tx, ty); dg.tx = tx; dg.ty = ty; fly([tx, ty, .7], .5, .2, () => { V.strip(`${dg.ad} savunmada çıkardı!`); dig(dg); }); }
    }
    function point(ti, msg){
      const r = rally, plan = r.plan; V.cheer = 2;
      pts = plan.after ? plan.after.slice() : (pts[ti]++, pts); ST[ti].sayi++; server = ti; r.ph = 'done';
      const setEnd = plan.setEnd;
      if(setEnd) sets[ti]++;
      hud();
      V.strip(`${msg} · ${T[0].kisa} ${pts[0]}-${pts[1]} ${T[1].kisa}`, setEnd ? 'gol' : '');
      try { V.ses.olay(setEnd ? 'gol' : 'korner', { ev:ti === 0 }); } catch(err){}
      if(setEnd){ V.flash = 2.6; V.flashText = `${setNo}. SET`; }
      post({ durum:{ skor:sets.slice(), set:setNo, sayi:pts.slice(), m:`${setNo}. set` } });
      const big = setEnd || /SMAÇ|BLOK|AS/.test(msg) && Math.random() < .35;
      const after = () => {
        if(setEnd && (queue.length || LIVE)){
          V.devre(`${setNo}. set bitti`, sets, `${esc(T[ti].ad)} seti ${pts[0]}-${pts[1]} aldı`, statRows());
          try { V.ses.olay('devre'); } catch(err){}
          pauseUntil = performance.now() + 4500;
        }
        rally = null;
      };
      setTimeout(() => { if(big && V.replay(setEnd ? `SET · ${T[ti].kisa}` : msg.split(' ·')[0], apply, () => { apply(live0); after(); })) live0 = snap(); else after(); }, 1100);
    }
    const statRows = () => { const S = e.sets || [], rows = [[sets[0], 'Set', sets[1]]]; S.slice(0, sets[0] + sets[1]).forEach((x, i) => rows.push([x[0], `${i + 1}. set`, x[1]])); return rows; };
    function moveAll(dt){
      for(const p of PL){
        const dx = p.tx - p.x, dy = p.ty - p.y, dd = Math.hypot(dx, dy), sp = 5.5;
        let vx = 0, vy = 0; if(dd > .05){ const k = Math.min(1, sp * dt / dd); vx = dx * k / dt; vy = dy * k / dt; p.x += dx * k; p.y += dy * k; }
        p.vx = lerp(p.vx, vx, Math.min(1, dt * 10)); p.vy = lerp(p.vy, vy, Math.min(1, dt * 10)); p.ph += Math.hypot(p.vx, p.vy) * dt * 3.2;
        p.jump = Math.max(0, p.jump - dt * 1.5); p.z = p.jump > 0 ? Math.sin(Math.min(1, p.jump / .9) * Math.PI) * (KADIN ? .62 : .78) : 0;
        p.up = lerp(p.up, p.pose === 3 ? 1 : 0, Math.min(1, dt * 12)); p.label = ball.owner === p;
      }
    }
    function updBall(dt){
      if(ball.owner){ const o = ball.owner; ball.x = o.x + .2; ball.y = o.y - .1; ball.z = rally && rally.ph === 'serve' && rally.t > .8 ? 1.2 + Math.sin(clamp((rally.t - .8) / .6, 0, 1) * Math.PI) * 2 : 1.1; return; }
      const f = ball.fly; if(!f) return;
      f.t += dt; const k = Math.min(1, f.t / f.d);
      ball.x = lerp(f.x0, f.x1, k); ball.y = lerp(f.y0, f.y1, k); ball.z = Math.max(0, lerp(f.z0, f.z1, k) + Math.sin(k * Math.PI) * f.ap); ball.spin += dt * 7;
      if(k >= 1){ ball.fly = null; const t = f.then; f.then = null; if(t) t(); }
    }
    function finish(){
      if(over) return; over = true; rally = null;
      const fs = FIN || sets; sets = fs.slice(); hud();
      try { V.ses.olay('bitti', { evKazandi:fs[0] > fs[1] }); } catch(err){}
      const S = e.sets || [];
      V.son(fs, S.length ? S.map((x, i) => `${i + 1}. set <b>${x[0]}-${x[1]}</b>`).join(' · ') : 'Maç sona erdi.', statRows());
      post({ durum:{ skor:fs.slice(), m:'MS' } });
      setTimeout(() => post({ olay:'bitti', skor:fs.slice() }), 6500);
    }
    const snap = () => ({ p:V.players.map(p => [p.x, p.y, p.z || 0, p.vx, p.vy, p.ph, p.up || 0]), b:[ball.x, ball.y, ball.z] });
    const apply = (f) => { f.p.forEach((a, i) => { const p = V.players[i]; [p.x, p.y, p.z, p.vx, p.vy, p.ph, p.up] = a; }); [ball.x, ball.y, ball.z] = f.b; };
    let live0 = null, last = performance.now();
    function loop(now){
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if(!V.stepReplay(dt)){ step(dt); V.record(snap); }
      V.camera(dt, ball.x * .7, ball.y, !rally || performance.now() < pauseUntil || over, false);
      try { V.ses.guncelle(dt, over ? 0 : clamp(Math.abs(ball.x) / LX, 0, 1) * .6, true, V.replaying()); } catch(err){}
      V.render(); requestAnimationFrame(loop);
    }
    if(!LIVE || e.st === 'post'){ FIN = [e.h.sc || 0, e.a.sc || 0]; queue = buildOzet(); V.strip(`${T[0].ad} – ${T[1].ad} · maç özeti`); }
    else {
      const S0 = e.sets || []; setNo = Math.max(1, S0.length); sets = [e.h.sc || 0, e.a.sc || 0]; pts = (S0[S0.length - 1] || [0, 0]).slice();
      PL.forEach(p => { const h = home(p); p.x = p.tx = h[0]; p.y = p.ty = h[1]; });
      let lastKey = JSON.stringify(S0);
      V.strip(`Canlı · ${T[0].ad} – ${T[1].ad} · ${setNo}. set`);
      setInterval(async () => {
        try {
          const D = await load(); if(!D.e) return;
          const S = D.e.sets || [], key = JSON.stringify(S); liveHold = D.e.st === 'post'; e = D.e;
          if(key !== lastKey){
            lastKey = key; const cur = S[S.length - 1] || [0, 0], n = S.length;
            if(n > setNo) queue.push({ set:setNo, ti:(S[setNo - 1][0] > S[setNo - 1][1]) ? 0 : 1, after:S[setNo - 1].slice(), setEnd:true });
            const base = n > setNo ? [0, 0] : pts, dh = cur[0] - base[0], da = cur[1] - base[1], add = [];
            for(let i = 0; i < Math.max(0, dh); i++) add.push(0); for(let i = 0; i < Math.max(0, da); i++) add.push(1);
            const run = base.slice(); add.slice(-4).forEach(w => { run[w]++; queue.push({ set:n, ti:w, after:run.slice() }); });
          }
          if(D.e.st === 'post' && !queue.length && !over){ FIN = [D.e.h.sc || 0, D.e.a.sc || 0]; finish(); }
        } catch(err){}
      }, 8000);
    }
    hud(); try { V.ses.olay('basla'); } catch(err){}
    post({ kamera:'Yayın' }); post({ olay:'basladi', mod:MOD, h:T[0].ad, a:T[1].ad });
    requestAnimationFrame(loop);
  }

  // ───────── başlat ─────────
  function demo(){
    if(SPOR === 'basket') return { e:{ id:'demo', sport:'basket', st:'post', lbl:'MS', h:{ n:'Fenerbahçe Beko', ab:'FB', c1:'#0b2a6b', c2:'#ffd200', sc:84 }, a:{ n:'Anadolu Efes', ab:'EFS', c1:'#002f6c', c2:'#e30613', sc:79 } },
      d:{ feed:[{ m:'Ç4 2:10', k:'uclu', s:'h', x:'Üçlük! Wade Baldwin (Fenerbahçe Beko) · 80-77' }, { m:'Ç4 1:20', k:'basket', s:'a', x:'İki sayı: Shane Larkin (Anadolu Efes) · 80-79' }, { m:'Ç4 0:30', k:'serbest', s:'h', x:'Serbest atış: Nigel Hayes-Davis (Fenerbahçe Beko) · 81-79' }, { m:'Ç4 0:30', k:'serbest', s:'h', x:'Serbest atış: Nigel Hayes-Davis (Fenerbahçe Beko) · 82-79' }, { m:'Ç4 0:05', k:'basket', s:'h', x:'İki sayı: Tarik Biberovic (Fenerbahçe Beko) · 84-79' }],
        lineups:{ h:{ p:[{ n:'Wade Baldwin', no:'4', pos:'G', st:true, pts:21 }, { n:'Marko Guduric', no:'23', pos:'G', st:true, pts:12 }, { n:'Tarik Biberovic', no:'10', pos:'F', st:true, pts:14 }, { n:'Nigel Hayes-Davis', no:'11', pos:'F', st:true, pts:18 }, { n:'Khem Birch', no:'24', pos:'C', st:true, pts:8 }] },
          a:{ p:[{ n:'Shane Larkin', no:'0', pos:'G', st:true, pts:22 }, { n:'Rodrigue Beaubois', no:'1', pos:'G', st:true, pts:11 }, { n:'Elijah Bryant', no:'3', pos:'F', st:true, pts:13 }, { n:'Will Clyburn', no:'21', pos:'F', st:true, pts:15 }, { n:'Bryant Dunston', no:'42', pos:'C', st:true, pts:8 }] } } } };
    return { e:{ id:'demo', sport:'voleybol', st:'post', h:{ n:'Türkiye', ab:'TÜR', c1:'#e30a17', c2:'#ffffff', sc:3 }, a:{ n:'İtalya', ab:'İTA', c1:'#1d4f9c', c2:'#ffffff', sc:1 }, sets:[[25, 21], [22, 25], [25, 18], [25, 20]] }, d:null };
  }
  async function run(){
    let D;
    try { D = DEMO ? demo() : await load(); } catch(err){ post({ olay:'hata', x:String(err) }); return; }
    if(!D.e){ post({ olay:'hata', x:'maç bulunamadı' }); return; }
    if(D.e.sport !== SPOR){ post({ olay:'hata', x:`${SPOR} maçı değil` }); return; }
    (SPOR === 'basket' ? basket : voley)(D.e, D.d);
  }
  if(window.CBM && window.CBM.salon) run(); else window.addEventListener('cbm', run, { once:true });
})();
