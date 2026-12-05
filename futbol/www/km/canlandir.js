/* Futbol Vitrini × Kaptan Mecit — gerçek maç verisinden canlandırma.
   Kaptan Mecit'in maç motoru (iki takımı da bilgisayar oynar) bir "senaryo yönetmeni" ile çalışır:
   · goller gerçek dakikasında, gerçek golcünün adıyla atılır; senaryoda olmayan şut gol olmaz (direk / kaleci)
   · kartlar ve oyuncu değişiklikleri dakikasında ekrana gelir; ilk 11'ler gerçek forma numaraları ve adlarla
   · kamera yönetmeni Tele / TV / Dinamik / Stadyum / Klasik arasında geçer, golden sonra başka açıdan tekrar
   Adres: /km/index.html?canlandir=1&id=<maç no>&mod=ozet|canli&sure=270&ses=1
   Bu bir canlandırmadır; maçın gerçek görüntüsü değildir. Bir Mr. Anduv! yapımıdır. */
(function(){
  const Q = new URLSearchParams(location.search);
  if(Q.get('canlandir') !== '1') return;
  const ID = Q.get('id'), MOD = Q.get('mod') === 'canli' ? 'canli' : 'ozet';
  const SURE = Math.max(120, Math.min(900, +Q.get('sure') || 270));      // özet: 90 dakika kaç saniyede oynansın
  const post = (o) => { try { (window.parent !== window ? window.parent : window).postMessage(Object.assign({ km:1 }, o), '*'); } catch(e){} };
  if(Q.get('ses') === '0') SND.on = false;
  document.documentElement.classList.add('canlandir');
  const st = document.createElement('style');
  st.textContent = `.canlandir #pauseBtn,.canlandir .btns,.canlandir #ctl,.canlandir #joy,.canlandir #kbhint{display:none!important}
    .canlandir body{background:#05100e}
    #kmTag{position:fixed;right:10px;top:10px;z-index:30;padding:4px 9px;border-radius:6px;background:#000a;color:#ffd23f;font:800 13px/1.2 system-ui,Arial,sans-serif;letter-spacing:.5px;pointer-events:none}
    #kmRep{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:31;padding:6px 16px;border-radius:8px;background:#c3271c;color:#fff;font:900 18px/1 system-ui,Arial,sans-serif;letter-spacing:3px;pointer-events:none}
    #kmRep[hidden],#kmTag[hidden]{display:none}`;
  document.head.appendChild(st);
  const tag = document.createElement('div'); tag.id = 'kmTag'; tag.hidden = true; document.body.appendChild(tag);
  const rep = document.createElement('div'); rep.id = 'kmRep'; rep.hidden = true; rep.textContent = '⟲ TEKRAR'; document.body.appendChild(rep);

  // ───────── veri ─────────
  const minOf = (s) => { const m = /(\d+)'?(?:\s*\+\s*(\d+))?/.exec(s || ''); if(!m) return null; const b = +m[1], x = +(m[2] || 0); return { b, x, v:b + x / 100, half:b <= 45 ? 1 : 2 }; };
  const plain = (s) => (s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').trim();
  const lastName = (s) => plain(s).split(/\s+/).pop() || '';
  async function load(){
    const r = await fetch('/api/scores', { cache:'no-store' });
    const S = await r.json();
    const e = (S.events || []).find(x => String(x.id) === String(ID));
    return { e, d:(S.details || {})[ID] || null, focus:S.focus || [] };
  }

  // İlk 11'i Kaptan Mecit'in 4-2-3-1 yerlerine oturt: 0 KL · 1 SLB · 2 SLS · 3 SĞS · 4 SĞB · 5 sol kanat · 6 ÖN LİBERO · 7 MERKEZ · 8 sağ kanat · 9 10 numara · 10 santrfor
  const PREF = [['G'], ['LB','LWB','CD-L','LM'], ['CD-L','CD','CD-R','LB'], ['CD-R','CD','CD-L','RB'], ['RB','RWB','CD-R','RM'],
    ['LM','LW','AM-L','CM-L','CF-L','F'], ['DM','CM-L','DM-L','CM','DM-R'], ['CM','CM-R','CM-L','DM-R','DM'], ['RM','RW','AM-R','CM-R','CF-R'],
    ['AM','AM-L','AM-R','CF','F'], ['F','CF','CF-L','CF-R','ST','AM']];
  function slots(lu){
    if(!lu || !lu.p) return null;
    const xi = lu.p.filter(p => p.st).slice(0, 11);
    if(xi.length < 11) return null;
    const out = new Array(11).fill(null), used = new Set();
    PREF.forEach((pref, i) => { for(const code of pref){ const p = xi.find(q => !used.has(q) && (q.pos || '').toUpperCase() === code); if(p){ out[i] = p; used.add(p); break; } } });
    const rest = xi.filter(p => !used.has(p));
    for(let i = 0; i < 11; i++) if(!out[i]) out[i] = rest.shift();
    return out.map(p => p ? { no:+p.no || 0, n:p.n } : null);
  }
  // Kadro bilinmiyorsa golcüler ve kart görenler hücum / orta saha yerlerine yazılır (kalanlar boş isimle numara taşır)
  function guessXI(e, side){
    const names = [...new Set([...(e.g || []).filter(g => g.s === side && !g.og).map(g => g.p), ...(e.c || []).filter(c => c.s === side).map(c => c.p)].filter(Boolean))];
    const order = [10, 9, 5, 8, 7, 6, 4, 1, 3, 2];
    const out = new Array(11).fill(null);
    names.slice(0, 10).forEach((n, i) => { out[order[i]] = { no:0, n }; });
    return out;
  }
  const _squad = squad;
  squad = function(t){ const out = _squad(t); if(t.real) t.real.forEach((r, i) => { if(!r){ out[i].n = ''; return; } if(r.n) out[i].n = r.n; if(r.no) out[i].no = r.no; }); return out; };

  function teamOf(e, side, d, other){
    const t = e[side], poss = d && d.stats && d.stats[side] ? d.stats[side].possessionPct : null;
    const str = poss != null ? Math.max(4, Math.min(9, Math.round(6.5 + (poss - 50) / 8))) : 7;
    const real = slots(d && d.lineups && d.lineups[side]) || guessXI(e, side);
    return { lg:'tr', id:'r' + side + (t.id || ''), name:t.n, short:(t.ab || t.n.slice(0, 3)).toUpperCase(), c1:t.c1 || '#888', c2:t.c2 || '#fff', str, city:'', real };
  }

  // ───────── senaryo ─────────
  const SC = { goals:[], cards:[], subs:[], seenG:0, seenC:0, seenS:0, live:MOD === 'canli', target:null, ht:false, ft:false, force:null, lastData:0 };
  function scriptFrom(e, d){
    const goals = (e.g || []).map(g => ({ ...g, t:minOf(g.m), team:g.s === 'h' ? 0 : 1 })).filter(g => g.t).sort((a, b) => (a.t.half - b.t.half) || (a.t.v - b.t.v));
    const cards = (e.c || []).map(c => ({ ...c, t:minOf(c.m), team:c.s === 'h' ? 0 : 1 })).filter(c => c.t).sort((a, b) => (a.t.half - b.t.half) || (a.t.v - b.t.v));
    const subs = ((d && d.feed) || []).filter(l => l.k === 'degisiklik').map(l => { const m = /\):\s*(.+?) oyuna girdi,\s*(.+?) çıktı/.exec(l.x || ''); return m ? { t:minOf(l.m), team:l.s === 'h' ? 0 : 1, inn:m[1], out:m[2] } : null; }).filter(s => s && s.t);
    return { goals, cards, subs };
  }
  // sim dakikası: özet modunda saat/süre, canlıda gerçek dakika
  const simMin = () => M ? M.clock / M.dur * 90 : 0;
  const evMin = (t) => t.half === 1 ? Math.min(t.b, 44.6) : Math.min(t.b, 89.6);

  // ───────── motor kancaları ─────────
  const _thinkCarrier = thinkCarrier, _doShoot = doShoot, _scoreGoal = scoreGoal, _step = step, _endMatch = endMatch, _minute = minute;
  minute = function(){ if(!M) return 0; const m = Math.floor(simMin()); return Math.max(0, Math.min(90, m)); };

  thinkCarrier = function(p, dt){
    const F = SC.force;
    if(F && !F.shot && p.team === F.team && p.role !== 'G'){
      const gy = goalYOf(p.team), dG = Math.hypot(PW / 2 - p.x, gy - p.y);
      if(F.staging) return;
      const sp = M.setPiece && M.setPiece.p === p;
      if(sp && M.setPiece.t < .2){ p.mx = 0; p.my = 0; return; }                 // duran top: baraj kurulur, kamera oturur, sonra vuruş
      if(sp || dG < (F.pen ? 13 : 24)){ forcedShot(p, sp && !F.pen); return; }
    }
    return _thinkCarrier(p, dt);
  };
  function forcedShot(p, fk){
    const F = SC.force, gy = goalYOf(p.team), b = M.ball;
    // frikik: barajın üstünden aşırtıp köşeye düşen vuruş · normal: köşeye sert şut
    const side = fk ? (p.x < PW / 2 ? 1 : -1) * (Math.random() < .75 ? 1 : -1) : Math.random() < .5 ? -1 : 1;
    const ax = PW / 2 + side * (fk ? 2.4 + Math.random() * .9 : 1.1 + Math.random() * 2), tz = fk ? 1.65 + Math.random() * .5 : .25 + Math.random() * 1.3;
    const dx = ax - p.x, dy = gy - p.y, d = Math.hypot(dx, dy), v = fk ? 21 + Math.random() * 2 : 23 + Math.random() * 3, t = d / v, vz = (tz + 9 * t * t) / t;
    p.dx = dx / d; p.dy = dy / d;
    release(p, dx / d * v, dy / d * v, Math.max(.6, Math.min(8, vz)));
    b.shot = { team:p.team, t:0 };
    for(const q of M.P) q.cd = Math.max(q.cd, q.role === 'G' ? 1.6 : .9);     // kimse yolda kesmesin, kaleci yetişemesin
    F.shot = true; F.shotAt = performance.now();
    SND.kick(1.2);
    if(!SC.live || Math.random() < .5) cutTo(1, 3.5);                      // şut anında kale arkası kamera
  }
  doShoot = function(p, aimX, pow){ const F = SC.force; if(F && !F.shot && p.team === F.team && Math.hypot(PW / 2 - p.x, goalYOf(p.team) - p.y) < 30) return forcedShot(p); return _doShoot(p, aimX, pow); };

  const DENY = ['DİREK!', 'ÜST DİREK!', 'KALECİ ÇIKARDI!', 'ÇİZGİDEN DÖNDÜ!'];
  scoreGoal = function(ti, scorer, silent, own){
    const F = SC.force;
    if(!(F && F.shot && ti === F.team)){
      // senaryoda yok: top direkten / çizgiden döner
      const b = M.ball, onTop = b.y < PL / 2;
      b.y = onTop ? .6 : PL - .6; b.x = Math.max(GX0 + .3, Math.min(GX1 - .3, b.x));
      b.vy = (onTop ? 1 : -1) * Math.max(4, Math.abs(b.vy) * .45); b.vx = b.vx * .5 + (Math.random() - .5) * 6; b.vz = 1.5 + Math.random() * 2;
      b.shot = null; b.intended = null; b.owner = null; b.lastTeam = 1 - ti;
      flash(DENY[Math.floor(Math.random() * DENY.length)]); SND.ooh();
      return;
    }
    const g = F.g; SC.force = null;
    const T = M.T[ti]; T.score++;
    M.events.push({ side:ti === 0 ? 'h' : 'a', min:g.t.b, n:g.p || '', team:ti });
    hud();
    M.state = 'goal'; M.stateT = 3.2;
    SND.net(); SND.roar();
    const who = (g.og ? `${g.p} (k.k.)` : g.p || T.t.name) + (g.pen ? ' (pen.)' : '');
    $('#banner').style.top = '30%';
    banner('GOOOL!', `${esc(g.m)} · ${esc(who)} · ${esc(T.t.short)} ${M.T[0].score}-${M.T[1].score}`, T.kit.c1);
    M.ball.vx *= .2; M.ball.vy *= .2;
    restoreSkill();
    post({ olay:'gol', takim:ti, m:g.m, p:g.p, skor:[M.T[0].score, M.T[1].score] });
    REP.at = performance.now() + 1700;   // 1,7 sn sonra başka açıdan tekrar
    M.after = () => { hideBanner(); kickoff(1 - ti); M.state = 'pre'; M.stateT = .8; SND.whistle(1); };
  };

  function restoreSkill(){ if(SC.saved){ M.T.forEach((T, i) => { T.skill = SC.saved[i]; }); SC.saved = null; } }
  function startForce(g){
    SC.force = { g, team:g.team, shot:false, at:performance.now(), pen:!!g.pen };
    SC.saved = M.T.map(T => T.skill);
    const def = M.T[1 - g.team]; def.skill = Math.max(.3, def.skill * .55);      // savunma bir an gevşer
    if(g.pen){ stageSetPiece(g.team, true); }
  }
  // ───────── duran top sahnesi ─────────
  // Gerçek akışta pozisyon kendiliğinden çıkmazsa: önce faul anı (düdük, yerde kalan oyuncu), sonra TV'deki gibi
  // kısa bir kesme ile herkes duran top dizilişine geçer: baraj 9,15 m'de, kaleci çizgide, hücumcular ceza sahasında.
  const fade = document.createElement('div');
  fade.style.cssText = 'position:fixed;inset:0;background:#05080a;opacity:0;pointer-events:none;transition:opacity .32s ease;z-index:40';
  document.body.appendChild(fade);
  function fadeCut(mid){ fade.style.opacity = '1'; setTimeout(() => { try { mid(); } catch(e){} setTimeout(() => { fade.style.opacity = '0'; }, 120); }, 360); }
  function stageSetPiece(ti, pen){
    const F = SC.force; if(F){ if(F.staging) return; F.staging = true; }
    const gy = goalYOf(ti), f = fwdOf(ti), b = M.ball, bx = b.owner ? b.owner.x : b.x, by = b.owner ? b.owner.y : b.y;
    // faul: topun yakınındaki hücumcu yere düşer, en yakın savunmacı kayarak girmiş olur
    const victim = nearestOf(ti, bx, by), foul = nearestOf(1 - ti, bx, by);
    if(victim){ victim.stun = 1.4; victim.vx *= .3; victim.vy *= .3; }
    if(foul){ foul.slide = Math.max(foul.slide || 0, .5); }
    b.owner = null; b.vx *= .2; b.vy *= .2; b.shot = null; b.intended = null;
    SND.whistle(1); flash(pen ? 'PENALTI!' : 'FAUL');
    M.state = 'pre'; M.stateT = 9; M.after = null;                    // düdük: oyun durur
    if(F) F.fk = !pen;
    // frikik yeri: faulün olduğu kanat, kaleye 19-26 m (gerçekçi frikik mesafesi)
    let x, y;
    if(pen){ x = PW / 2; y = gy - f * 11; }
    else { x = clamp(PW / 2 + (bx - PW / 2) * .6, PW / 2 - 13, PW / 2 + 13); y = gy - f * clamp(Math.abs(gy - by), 18, 23); }
    setTimeout(() => fadeCut(() => {
      if(!M) return;
      restart(ti, x, y); layout(ti, x, y, pen); M.state = 'pre'; M.stateT = pen ? 2.2 : 2.6;      // herkes yerinde bekler, düdükle vuruş
      REP.buf = [];                                              // tekrarda kesme görünmesin
      flash(pen ? 'PENALTI!' : 'FRİKİK'); if(SC.live || Math.random() < .6) cutTo(pen ? 1 : 2, 6);
      if(SC.force) { SC.force.staging = false; SC.force.at = performance.now(); }
    }), pen ? 900 : 1300);
  }
  function nearestOf(ti, x, y){ let r = null, bd = 1e9; for(const q of M.P){ if(q.team !== ti || q.role === 'G') continue; const d = Math.hypot(q.x - x, q.y - y); if(d < bd){ bd = d; r = q; } } return r; }
  function place(q, x, y, fx, fy){ q.x = clamp(x, .6, PW - .6); q.y = clamp(y, .4, PL - .4); q.vx = q.vy = 0; q.slide = 0; q.stun = 0; q.cd = .6; q.hold = 0; const d = Math.hypot(fx, fy) || 1; q.dx = fx / d; q.dy = fy / d; }
  function layout(ti, x, y, pen){
    const gy = goalYOf(ti), f = fwdOf(ti), taker = M.ball.owner, gcx = PW / 2;
    const att = M.P.filter(q => q.team === ti && q !== taker && q.role !== 'G'), def = M.P.filter(q => q.team !== ti && q.role !== 'G');
    const gk = M.P.find(q => q.team !== ti && q.role === 'G'), ownGk = M.P.find(q => q.team === ti && q.role === 'G');
    const toGoal = (qx, qy) => [gcx - qx, gy - qy];
    // kaleciler
    place(gk, gcx + (pen ? 0 : (x - gcx) * .12), gy - f * (pen ? .15 : .9), 0, -f);
    if(ownGk){ const h = home(ownGk); place(ownGk, h.x, h.y, 0, f); }
    if(taker){ const [ux, uy] = toGoal(taker.x, taker.y); const d = Math.hypot(ux, uy) || 1; taker.x = x - ux / d * .45; taker.y = y - uy / d * .45; taker.dx = ux / d; taker.dy = uy / d; taker.vx = taker.vy = 0; }
    if(pen){
      // herkes ceza sahası ve yay dışında, vuruşu bekler
      att.concat(def).forEach((q, i) => { const k = i % 2 ? 1 : -1; place(q, gcx + k * (4 + (i >> 1) * 2.3), gy - f * (17.5 + Math.random() * 3), 0, f); });
      return;
    }
    const [ux0, uy0] = toGoal(x, y), dl = Math.hypot(ux0, uy0) || 1, ux = ux0 / dl, uy = uy0 / dl, nx = -uy, ny = ux;
    // baraj: 4 savunmacı, topa 9,15 m, yakın direği kapatacak şekilde hafif kayık
    const defS = def.slice().sort((a, b) => (a.role === 'F') - (b.role === 'F')), wallN = Math.min(4, defS.length);
    const wcx = x + ux * 9.15, wcy = y + uy * 9.15, shift = (x < gcx ? -1 : 1) * -.6;
    const wall = defS.splice(defS.length - wallN - 2, wallN);
    wall.forEach((q, k) => place(q, wcx + nx * ((k - (wallN - 1) / 2) * .62 + shift), wcy + ny * ((k - (wallN - 1) / 2) * .62 + shift), -ux, -uy));
    // hücumcular: 5'i ceza sahasında, kalanı geride (kontra güvenliği)
    const front = att.slice().sort((a, b) => ['F', 'M', 'D'].indexOf(a.role) - ['F', 'M', 'D'].indexOf(b.role));
    const inBox = front.slice(0, 5), back = front.slice(5);
    inBox.forEach((q, i) => place(q, gcx + (i - 2) * 3.3 + (Math.random() - .5), gy - f * (7 + Math.random() * 6), 0, f));
    back.forEach((q, i) => place(q, gcx + (i - (back.length - 1) / 2) * 12, gy - f * (36 + Math.random() * 6), 0, f));
    // kalan savunmacılar ceza sahasındaki hücumcuları adam adama tutar, 1-2 forvet orta sahada kontra bekler
    const rest = defS.filter(q => !wall.includes(q));
    rest.forEach((q, i) => { const m = inBox[i]; if(m) place(q, m.x + (Math.random() - .5) * .8, m.y + f * .9, 0, -f); else place(q, gcx + (i % 2 ? 9 : -9), gy - f * 44, 0, -f); });
  }

  // ───────── tekrar (son 6 sn başka kameradan) ─────────
  const REP = { buf:[], at:0, on:null };
  function record(){
    if(!M || REP.on) return;
    REP.buf.push({ p:M.P.map(p => [p.x, p.y, p.dx, p.dy, p.anim, p.vx, p.vy, p.slide]), b:[M.ball.x, M.ball.y, M.ball.z] });
    if(REP.buf.length > 420) REP.buf.shift();
  }
  function applyFrame(f){ f.p.forEach((a, i) => { const p = M.P[i]; [p.x, p.y, p.dx, p.dy, p.anim, p.vx, p.vy, p.slide] = a; }); [M.ball.x, M.ball.y, M.ball.z] = f.b; }
  function startReplay(){
    const frames = REP.buf.slice(-372, -66);
    if(frames.length < 60) return;
    REP.on = { frames, i:0, snap:{ p:M.P.map(p => [p.x, p.y, p.dx, p.dy, p.anim, p.vx, p.vy, p.slide]), b:[M.ball.x, M.ball.y, M.ball.z] }, cam:camMode() };
    hideBanner(); rep.hidden = false;
    setCamQuiet([2, 1, 3, 4].find(c => c !== REP.on.cam) ?? 1);
  }
  function endReplay(){
    const R = REP.on; REP.on = null; rep.hidden = true;
    applyFrame(R.snap); setCamQuiet(R.cam); REP.buf = [];
  }

  // ───────── kamera yönetmeni ─────────
  const CAM_AD = ['Klasik', 'Dinamik', 'Tele', 'Stadyum', 'TV'];
  const ROT = (Q.get('kameralar') || '2,4,1,3,0').split(',').map(Number).filter(n => n >= 0 && n <= 4);
  let camIdx = 0, camT = 0, cutBack = null;
  function setCamQuiet(v){ if(!M || camMode() === v) { showCam(); return; } M.camMode = v; M.tv = null; M.bc = null; resize(); buildPitch(); showCam(); }
  function showCam(){ tag.hidden = window.parent !== window; tag.textContent = `📷 ${CAM_AD[camMode()]}`; post({ kamera:CAM_AD[camMode()] }); }
  function cutTo(v, secs){ if(camMode() === v) return; cutBack = { cam:camMode(), t:performance.now() + secs * 1000 }; setCamQuiet(v); }
  function directCamera(dt){
    if(REP.on || !M) return;
    if(cutBack && performance.now() > cutBack.t && M.state === 'play'){ setCamQuiet(cutBack.cam); cutBack = null; camT = 0; return; }
    if(cutBack) return;
    camT += dt;
    if(camT > 16 + (camIdx % 3) * 6 && M.state === 'play' && !SC.force){ camT = 0; camIdx = (camIdx + 1) % ROT.length; setCamQuiet(ROT[camIdx]); }
  }

  // ───────── adım ─────────
  step = function(dt){
    if(!M) return;
    if(REP.on){
      const R = REP.on; R.i += .55;                                // ağır çekim
      const f = R.frames[Math.floor(R.i)];
      if(!f){ endReplay(); return; }
      applyFrame(f); camera(dt); return;
    }
    if(REP.at && performance.now() > REP.at && M.state === 'goal'){ REP.at = 0; startReplay(); if(REP.on) return; }
    if(REP.at && M.state !== 'goal') REP.at = 0;
    director(dt);
    _step(dt);
    if(!M) return;
    record(); directCamera(dt);
  };

  function director(dt){
    if(M.state !== 'play') return;
    const mm = simMin();
    // kartlar ve değişiklikler
    while(SC.cards.length && evMin(SC.cards[0].t) <= mm && SC.cards[0].t.half <= M.half){ const c = SC.cards.shift(); banner(c.red ? 'KIRMIZI KART' : 'SARI KART', `${esc(c.m)} · ${esc(c.p || '')} · ${esc(M.T[c.team].t.short)}`, c.red ? '#c3271c' : '#d9a400', true); post({ olay:'kart', c }); }
    while(SC.subs.length && evMin(SC.subs[0].t) <= mm && SC.subs[0].t.half <= M.half){
      const s = SC.subs.shift(), out = lastName(s.out), p = M.P.find(q => q.team === s.team && q.n && lastName(q.n) === out);
      if(p){ const lu = SC.lineups && SC.lineups[s.team]; const np = lu && lu.find(x => lastName(x.n) === lastName(s.inn)); p.n = np ? np.n : s.inn; if(np && +np.no) p.no = +np.no; }
      flash(`🔁 ${s.inn}`);
    }
    // gol zorlaması: gerçek dakikadan biraz önce başlar (özet), canlıda veri gelince hemen
    if(!SC.force && SC.goals.length){
      const g = SC.goals[0];
      if(g.t.half <= M.half && (mm >= evMin(g.t) - (SC.live ? 0 : 3) || (Q.get('fk') === '1' && mm > .5))){ SC.goals.shift(); startForce(g); }
    }
    const F = SC.force;
    if(F){
      const age = (performance.now() - F.at) / 1000;
      if(F.shot && performance.now() - F.shotAt > 3500){ F.shot = false; F.at = performance.now() - 6000; }        // şut bir yere çarptıysa yeniden dene
      // top rakipteyse: en yakın oyuncu doğal bir müdahaleyle topu kazanır (pres), atak kendiliğinden gelişsin
      const own = M.ball.owner;
      if(!F.shot && !F.staging && own && own.team !== F.team && age > 2.2 && (F.won || 0) < 3 && Math.random() < dt * 1.6){
        const q = nearestOf(F.team, own.x, own.y);
        if(q && Math.hypot(q.x - own.x, q.y - own.y) < 3.2){ M.ball.owner = q; q.hold = 0; own.stun = .45; own.cd = .8; M.ball.intended = null; M.setPiece = null; M.ball.lastTeam = q.team; SND.kick(.4); F.won = (F.won || 0) + 1; }
      }
      if(!F.shot && !F.staging && age > (Q.get('fk') === '1' && !F.fk ? 1.5 : SC.live ? 16 : 11) && M.state === 'play' && !(M.setPiece)) stageSetPiece(F.team, false);   // atak yine çıkmadıysa faul → frikik
    }
    // devre / maç sonu bekletmesi: o yarının golleri atılmadan düdük çalmasın
    const pendHalf = (h) => (SC.force && SC.force.g.t.half === h) || SC.goals.some(g => g.t.half === h);
    if(M.half === 1 && M.clock >= M.dur / 2 - .05 && pendHalf(1)) M.clock = M.dur / 2 - .06;
    if(M.half === 2 && M.clock >= M.dur - .05 && pendHalf(2)) M.clock = M.dur - .06;
    // canlı: saat gerçek dakikaya bağlı — veri dakikasının gerisinde kalırsa ileri atlar, 90 sn'den fazla öne geçerse bekler
    if(SC.live && SC.target){
      const T = SC.target, lo = T.sec, hi = T.sec + 90;
      if(T.half === 2 && M.half === 1){ M.clock = M.dur / 2; }
      else if(T.half === M.half){
        if(M.clock < lo - 5) M.clock = lo;
        if(M.clock > hi) M.clock = hi;
        if(M.half === 1) M.clock = Math.min(M.clock, SC.ht ? M.dur / 2 : M.dur / 2 - .06);
        else M.clock = SC.ft ? Math.max(M.clock, M.dur) : Math.min(M.clock, M.dur - .06);
      }
    }
  }

  // canlı: devre arasında görüntü durur (gerçek devre arası 15 dk)
  setInterval(() => { if(!M || !SC.live) return; const hold = SC.ht && M.half === 2 && M.state !== 'over'; if(hold && !M.paused){ M.paused = true; banner('DEVRE ARASI', `${esc(M.T[0].t.short)} ${M.T[0].score}-${M.T[1].score} ${esc(M.T[1].t.short)}`, null, false); } else if(!hold && M.paused && !SC.ht){ M.paused = false; M.lastT = performance.now(); hideBanner(); } }, 500);

  endMatch = function(quit){ post({ olay:'bitti', skor:M ? [M.T[0].score, M.T[1].score] : null }); const m = M; M = null; SND.ambStop(); try { if(m) { $('#banner').hidden = true; } } catch(e){} };

  // ───────── canlı veri takibi ─────────
  function applyLive(e, d){
    const lb = e.lbl || '', mt = minOf(e.clk || lb);
    SC.ht = lb === 'İY'; SC.ft = e.st === 'post';
    if(SC.ht) SC.target = { sec:45 * 60, half:2 };
    else if(mt){ const sec = (mt.half === 1 ? Math.min(mt.b, 45) : Math.min(mt.b, 90)) * 60; if(!SC.target || SC.target.sec !== sec || SC.target.half !== mt.half) SC.target = { sec, half:mt.half }; }
    const s = scriptFrom(e, d);
    s.goals.slice(SC.seenG).forEach(g => SC.goals.push(g)); SC.seenG = s.goals.length;
    s.cards.slice(SC.seenC).forEach(c => SC.cards.push(c)); SC.seenC = s.cards.length;
    s.subs.slice(SC.seenS).forEach(x => SC.subs.push(x)); SC.seenS = s.subs.length;
  }

  setInterval(() => { if(M) post({ durum:{ m:minute(), skor:[M.T[0].score, M.T[1].score], half:M.half } }); }, 1000);

  // ───────── başlat ─────────
  (async function(){
    let D;
    try { D = await load(); } catch(err){ post({ olay:'hata', x:String(err) }); return; }
    const e = D.e;
    if(!e){ post({ olay:'hata', x:'maç bulunamadı' }); return; }
    if(e.sport && e.sport !== 'futbol'){ post({ olay:'hata', x:'yalnız futbol maçları canlandırılır' }); return; }   // basketbol / voleybol: futbol sahası çizilmez
    const d = D.d;
    const H = teamOf(e, 'h', d), A = teamOf(e, 'a', d);
    SC.lineups = [d && d.lineups && d.lineups.h && d.lineups.h.p, d && d.lineups && d.lineups.a && d.lineups.a.p];
    startMatch(H, A, null, true);
    M.dur = SC.live ? 90 * 60 : SURE;
    const s = scriptFrom(e, d);
    if(SC.live){
      // maça ortasından bağlanıldıysa: o ana kadarki skor yazılır, olaylar tekrar oynanmaz
      const mt = minOf(e.clk || e.lbl) || { half:1, b:0 };
      const now = e.lbl === 'İY' ? 45 : mt.b;
      M.T[0].score = e.h.sc || 0; M.T[1].score = e.a.sc || 0; hud();
      SC.seenG = s.goals.length; SC.seenC = s.cards.length; SC.seenS = s.subs.length;
      if(now > 1){
        if(mt.half === 2 || e.lbl === 'İY'){ M.half = 2; M.flip = true; kickoff(1); }
        M.clock = Math.min(now, 89) * 60;
      }
      applyLive(e, d);
      banner(`${esc(H.short)} - ${esc(A.short)}`, now > 1 ? `CANLI · ${now}'` : 'BAŞLAMA VURUŞU', null, true);
      setInterval(async () => { try { const N = await load(); if(N.e) applyLive(N.e, N.d); } catch(err){} }, 10000);
    } else {
      SC.goals = s.goals; SC.cards = s.cards; SC.subs = s.subs;
    }
    camIdx = 0; setCamQuiet(ROT[0]);
    post({ olay:'basladi', mod:MOD, h:H.name, a:A.name });
  })();
})();
