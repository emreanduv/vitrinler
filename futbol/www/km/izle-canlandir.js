/* Futbol Vitrini × Champion Battle Manager izleme modu — gerçek maç verisinden canlandırma.
   Champion Battle'ın izleme modu motoru (izle.html, araclar/cbm-izle-kopyala.py ile alınır) bir senaryo yönetmeniyle çalışır:
   · goller gerçek dakikasında, gerçek golcünün adıyla; senaryoda olmayan şut gol olmaz (kaleci son anda kornere çeler)
   · gol sırası gelen takım ataklarını şutla bitirmeye yönelir; atak çıkmazsa motorun kendi duran topu (frikik / penaltı) kurulur
   · kartlar dakikasında gerçek oyuncunun adıyla; ilk 11'ler gerçek kadrodan
   · canlı: maç saati gerçek dakikaya yumuşakça bağlanır (geride kalırsa hızlanır, öne geçerse yavaşlar), devre arasında istatistik ekranı
   · özet: 90 dakika ?sure saniyede; gol tekrarları motorun kendi ağır çekimiyle
   Adres: /km/izle.html?id=<maç no>&mod=ozet|canli&sure=270&ses=0 · deneme: ?demo=1
   Bu bir canlandırmadır; maçın gerçek görüntüsü değildir. Bir Mr. Anduv! yapımıdır. */
(function(){
  const Q = new URLSearchParams(location.search);
  if(['basket', 'voleybol'].includes(Q.get('spor'))) return;          // basketbol / voleybol: salon-cbm.js
  const ID = Q.get('id'), DEMO = Q.get('demo') === '1', MOD = Q.get('mod') === 'canli' ? 'canli' : 'ozet', LIVE = MOD === 'canli' && !DEMO;
  const SURE = Math.max(120, Math.min(900, +Q.get('sure') || 270));
  const post = (o) => { try { (window.parent !== window ? window.parent : window).postMessage(Object.assign({ km:1 }, o), '*'); } catch(e){} };
  const st = document.createElement('style');
  st.textContent = `.mac .ctrls,.mac button,.mac .ov .row,.mac .dv-not,.mac .devre .row{display:none!important}
    .mac .ov{pointer-events:none}
    #kmTag{position:fixed;right:10px;bottom:12px;z-index:60;padding:4px 9px;border-radius:6px;background:#000a;color:#ffd23f;font:800 12px/1.2 system-ui,Arial,sans-serif;pointer-events:none}`;
  document.head.appendChild(st);

  // ───────── veri ─────────
  const minOf = (s) => { const m = /(\d+)'?(?:\s*\+\s*(\d+))?/.exec(s || ''); if(!m) return null; const b = +m[1], x = +(m[2] || 0); return { b, x, v:b + x / 100, half:b <= 45 ? 1 : 2 }; };
  const plain = (s) => (s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').trim();
  const lastName = (s) => plain(s).split(/\s+/).pop() || '';
  const short = (n) => { const p = String(n || '').trim().split(/\s+/); return p.length > 1 ? p.slice(1).join(' ') : p[0] || ''; };
  async function load(){
    const r = await fetch('/api/scores', { cache:'no-store' });
    const S = await r.json();
    const e = (S.events || []).find(x => String(x.id) === String(ID));
    return { e, d:(S.details || {})[ID] || null };
  }
  // ───────── kadro: gerçek diziliş, mevkiye göre nitelikler, duran top görevlileri, yedek kulübesi ─────────
  // Champion Battle'ın dizilişleri (rol, derinlik, en: küçük = sağ kanat)
  const WA = {
    '4-4-2':[['KL',4,34],['SĞB',17,10],['STP',15,26],['STP',15,42],['SLB',17,58],['SĞO',32,12],['MOS',30,29],['MOS',30,39],['SLO',32,56],['SF',45,31],['SF',46,39]],
    '4-3-3':[['KL',4,34],['SĞB',17,10],['STP',15,26],['STP',15,42],['SLB',17,58],['DOS',27,34],['MOS',33,25],['MOS',33,43],['SĞK',44,11],['SLK',44,57],['SF',47,34]],
    '4-2-3-1':[['KL',4,34],['SĞB',17,10],['STP',15,26],['STP',15,42],['SLB',17,58],['DOS',27,29],['DOS',27,39],['SĞK',40,11],['OOS',39,34],['SLK',40,57],['SF',47,34]],
    '4-1-4-1':[['KL',4,34],['SĞB',17,10],['STP',15,26],['STP',15,42],['SLB',17,58],['DOS',25,34],['SĞO',34,11],['MOS',34,28],['MOS',34,40],['SLO',34,57],['SF',46,34]],
    '3-5-2':[['KL',4,34],['STP',15,22],['STP',14,34],['STP',15,46],['SĞO',31,7],['DOS',27,34],['MOS',33,26],['MOS',33,42],['SLO',31,61],['SF',45,30],['SF',46,38]],
    '5-3-2':[['KL',4,34],['SĞB',20,7],['STP',14,22],['STP',13,34],['STP',14,46],['SLB',20,61],['MOS',30,25],['DOS',28,34],['MOS',30,43],['SF',44,30],['SF',45,38]],
    '3-4-3':[['KL',4,34],['STP',15,22],['STP',14,34],['STP',15,46],['SĞO',32,8],['MOS',30,28],['MOS',30,40],['SLO',32,60],['SĞK',44,14],['SF',47,34],['SLK',44,54]],
    '5-4-1':[['KL',4,34],['SĞB',20,7],['STP',14,22],['STP',13,34],['STP',14,46],['SLB',20,61],['SĞO',31,12],['MOS',29,28],['MOS',29,40],['SLO',31,56],['SF',45,34]] };
  // Gerçek dizilişi Champion Battle'ınkine eşle (4-4-1-1 → 4-4-2, 3-4-2-1 → 3-4-3 …)
  function formOf(f){
    f = String(f || '').trim(); if(WA[f]) return f;
    const n = f.split('-').map(Number).filter(x => x > 0); if(n.length < 2) return '4-2-3-1';
    const d = n[0], fw = n[n.length - 1];
    if(d === 3) return fw >= 2 && n.length === 3 && n[1] >= 5 ? '3-5-2' : n.join('').startsWith('352') || n[1] === 5 ? '3-5-2' : '3-4-3';
    if(d === 5) return fw >= 2 ? '5-3-2' : '5-4-1';
    if(f === '4-5-1' || f === '4-1-2-2-1') return '4-1-4-1';
    if(f.startsWith('4-2-') || f === '4-3-2-1') return '4-2-3-1';
    if(fw >= 3 || f === '4-1-2-3') return '4-3-3';
    if(fw === 2 || f === '4-4-1-1' || f === '4-1-3-2') return '4-4-2';
    return '4-2-3-1';
  }
  // ESPN mevki kodları → rol tercihleri (en: by < 30 sağ, > 38 sol)
  function prefOf(rol, by){
    const R = by < 30, L = by > 38;
    switch(rol){
      case 'KL': return ['G','GK'];
      case 'SĞB': return ['RB','RWB','CD-R','RM','D'];
      case 'SLB': return ['LB','LWB','CD-L','LM','D'];
      case 'STP': return R ? ['CD-R','CD','CD-L','RB','D'] : L ? ['CD-L','CD','CD-R','LB','D'] : ['CD','CD-R','CD-L','D'];
      case 'DOS': return R ? ['DM-R','DM','CM-R','CM'] : L ? ['DM-L','DM','CM-L','CM'] : ['DM','CM','DM-R','DM-L','M'];
      case 'MOS': return R ? ['CM-R','CM','DM-R','AM-R'] : L ? ['CM-L','CM','DM-L','AM-L'] : ['CM','AM','DM','M'];
      case 'OOS': return ['AM','AM-R','AM-L','CF','CM','M'];
      case 'SĞO': return ['RM','RW','AM-R','RWB','CM-R','M'];
      case 'SLO': return ['LM','LW','AM-L','LWB','CM-L','M'];
      case 'SĞK': return ['RW','RM','AM-R','CF-R','F','M'];
      case 'SLK': return ['LW','LM','AM-L','CF-L','F','M'];
      default: return R ? ['CF-R','F','CF','ST','CF-L','AM'] : L ? ['CF-L','F','CF','ST','CF-R','AM'] : ['F','CF','ST','CF-R','CF-L','AM'];
    }
  }
  const ROLE_OF = { G:'KL', GK:'KL', D:'STP', M:'MOS', RB:'SĞB', RWB:'SĞB', LB:'SLB', LWB:'SLB', 'CD-R':'STP', 'CD-L':'STP', CD:'STP', DM:'DOS', 'DM-R':'DOS', 'DM-L':'DOS', CM:'MOS', 'CM-R':'MOS', 'CM-L':'MOS',
    AM:'OOS', 'AM-R':'SĞK', 'AM-L':'SLK', RM:'SĞO', LM:'SLO', RW:'SĞK', LW:'SLK', F:'SF', CF:'SF', 'CF-R':'SF', 'CF-L':'SF', ST:'SF' };
  // Mevki profilleri (1-20 ölçeğinde takım düzeyine eklenen fark): Champion Battle'ın hücum setleri, duran toplar ve savunma
  // davranışları bu niteliklerle karar verir (kanat ortası, hedef santrfor kafası, ön libero kesmesi, kaleci refleksi …)
  const PROF = {
    KL:{ ref:5, elk:4, bir:4, hav:4, cev:3, poz:2, kaf:-4, bit:-7, srm:-5, hiz:-3, sgk:2 },
    STP:{ mrk:4, kap:4, kaf:4, guc:3, poz:3, cev:1, sgk:1, bit:-4, srm:-3, tek:-2, hzl:-1 },
    SĞB:{ hiz:3, hzl:3, ort:3, day:3, kap:2, mrk:1, srm:1, bit:-3 }, SLB:{ hiz:3, hzl:3, ort:3, day:3, kap:2, mrk:1, srm:1, bit:-3 },
    DOS:{ kap:4, poz:3, mrk:2, pas:2, day:3, agr:2, guc:2, sgk:1, srm:-1 },
    MOS:{ pas:3, viz:2, day:3, tek:2, ilk:2, uzs:1, kap:1 },
    OOS:{ viz:4, pas:3, tek:4, srm:3, ilk:3, uzs:3, sgk:2, ons:2, dur:2, kap:-3, mrk:-3, guc:-1 },
    SĞO:{ hiz:3, hzl:3, ort:3, srm:2, day:2, tek:2 }, SLO:{ hiz:3, hzl:3, ort:3, srm:2, day:2, tek:2 },
    SĞK:{ hiz:4, hzl:4, srm:4, tek:3, ort:2, bit:2, ons:2, kap:-3, mrk:-3 }, SLK:{ hiz:4, hzl:4, srm:4, tek:3, ort:2, bit:2, ons:2, kap:-3, mrk:-3 },
    SF:{ bit:5, sgk:4, ons:4, kaf:3, ilk:3, guc:2, hzl:2, kap:-4, mrk:-4, poz:-2 } };
  const ATTR = ['hiz','hzl','srm','pas','bit','uzs','kap','mrk','kaf','ref','elk','bir','hav','krr','viz','tsz','poz','ons','day','guc','ort','tek','ilk','dur','agr','sgk','cik','ayk','zip','den','cev'];
  const cl = (x) => Math.max(1, Math.min(20, Math.round(x)));
  function player(id, n, no, rol, lv, ab){
    const oz = {}, pf = PROF[rol] || {};
    for(const k of ATTR) oz[k] = cl(lv + (pf[k] || 0) + (Math.random() - .5) * 3);
    const ad = n ? short(n) : `${ab} ${no || ''}`.trim();
    return { id, ad:n || ad, soyad:ad, mevki:rol, oz, kondisyon:100, ca:Math.round(lv * 9), no };
  }
  function squad(e, d, side){
    const T = e[side], ab = (T.ab || T.n.slice(0, 3)).toUpperCase(), lu = d && d.lineups && d.lineups[side];
    const poss = d && d.stats && d.stats[side] ? d.stats[side].possessionPct : null;
    const lv = 13 + (poss != null ? Math.max(-1.2, Math.min(1.2, (poss - 50) / 12)) : 0) + (side === 'h' ? .2 : 0);
    const dz = formOf(lu && lu.f), W = WA[dz];
    const starters = lu && lu.p ? lu.p.filter(p => p.st).sort((a, b) => (a.fp || 99) - (b.fp || 99)).slice(0, 11) : [];
    let xi;
    if(starters.length === 11){
      const used = new Set(), out = new Array(11).fill(null);
      // önce yer tutan kodlar (kaleci, bekler, kanatlar), sonra merkez
      const order = W.map((w, i) => i).sort((a, b) => (['STP','MOS','DOS','OOS','SF'].includes(W[a][0]) ? 1 : 0) - (['STP','MOS','DOS','OOS','SF'].includes(W[b][0]) ? 1 : 0));
      for(const i of order){ for(const code of prefOf(W[i][0], W[i][2])){ const q = starters.find(x => !used.has(x) && (x.pos || '').toUpperCase() === code); if(q){ out[i] = q; used.add(q); break; } } }
      const rest = starters.filter(x => !used.has(x)); for(let i = 0; i < 11; i++) if(!out[i]) out[i] = rest.shift();
      xi = out.map((q, i) => player(`${side}${i}`, q.n, +q.no || 0, W[i][0], lv, ab));
    } else {
      const g = guessNames(e, side), slot = [10, 8, 9, 7, 6, 5];
      xi = W.map((w, i) => player(`${side}${i}`, null, 0, w[0], lv, ab));
      g.slice(0, slot.length).forEach((n, k) => { const p = xi[slot[k]]; if(p){ p.ad = n; p.soyad = short(n); } });
    }
    const bench = lu && lu.p ? lu.p.filter(p => !p.st).map((q, i) => player(`${side}y${i}`, q.n, +q.no || 0, ROLE_OF[(q.pos || '').toUpperCase()] || (i === 0 ? 'KL' : 'MOS'), lv - .5, ab)) : [];
    // duran top görevlileri: penaltıyı en iyi bitirici, korner ve frikiği en iyi ortacı / duran topçu kullanır; kaptan stoperlerden
    const best = (f, ok = () => true) => xi.filter(p => p.mevki !== 'KL' && ok(p)).sort((a, b) => f(b) - f(a))[0];
    const pen = best(p => p.oz.bit + p.oz.sgk + p.oz.dur * .5), kor = best(p => p.oz.ort + p.oz.dur + p.oz.tek * .5), ser = best(p => p.oz.dur + p.oz.uzs + p.oz.tek * .5);
    if(kor) kor.oz.dur = cl(kor.oz.dur + 3); if(ser) ser.oz.dur = cl(ser.oz.dur + 3);
    const kap = best(p => p.oz.krr + p.oz.ayk, p => p.mevki === 'STP') || xi[1];
    return { xi, bench, dizilis:dz, gorev:{ kaptan:kap && kap.id, penalti:pen && pen.id, korner:kor && kor.id, serbest:ser && ser.id } };
  }
  function guessNames(e, side){ return [...new Set([...(e.g || []).filter(g => g.s === side && !g.og).map(g => g.p), ...(e.c || []).filter(c => c.s === side).map(c => c.p)].filter(Boolean))]; }
  const clubOf = (e, side) => { const T = e[side]; return { id:'r' + side, ad:T.n, kisa:(T.ab || T.n.slice(0, 3)).toUpperCase(), renk1:T.c1 || '#888888', renk2:T.c2 || '#ffffff' }; };

  // ───────── senaryo ─────────
  const SC = { goals:[], cards:[], subs:[], seenS:new Set(), bench:[[], []], seenG:0, seenC:0, force:null, target:null, ht:false, ft:false, done:false, team:[null, null] };
  function scriptFrom(e, d){
    const subs = ((d && d.feed) || []).filter(l => l.k === 'degisiklik').map(l => { const m = /\):\s*(.+?) oyuna girdi,\s*(.+?) çıktı/.exec(l.x || ''); return m ? { t:minOf(l.m), team:l.s === 'h' ? 0 : 1, inn:m[1], out:m[2], key:l.m + l.x } : null; }).filter(x => x && x.t)
      .sort((a, b) => (a.t.half - b.t.half) || (a.t.v - b.t.v));
    const goals = (e.g || []).map(g => ({ ...g, t:minOf(g.m), team:g.s === 'h' ? 0 : 1 })).filter(g => g.t).sort((a, b) => (a.t.half - b.t.half) || (a.t.v - b.t.v));
    const cards = (e.c || []).map(c => ({ ...c, t:minOf(c.m), team:c.s === 'h' ? 0 : 1 })).filter(c => c.t).sort((a, b) => (a.t.half - b.t.half) || (a.t.v - b.t.v));
    return { goals, cards, subs };
  }
  const evMin = (t) => t.half === 1 ? Math.min(t.b, 44.6) : Math.min(t.b, 89.6);
  let M = null;
  const simMin = () => M ? M.clock / 60 : 0;
  const halfOf = () => M ? (M.half >= 2 ? 2 : 1) : 1;
  const pending = (h) => (SC.force && SC.force.g.t.half === h) || SC.goals.some(g => g.t.half === h);

  // motor kancaları
  const I0 = 5400 / SURE;
  window.__KMh = {
    gol(team){ const F = SC.force; return !!(F && F.team === team); },
    // son çare (şut çizgiye ulaştıysa): kaleci topu kucaklar — korner yerine oyun kaleciden sürer
    red(team){ try { const gk = M.players.find(p => p.gk && p.team !== team); if(gk){ Object.assign(M.ball, { x:gk.x, y:gk.y, z:0, vx:0, vy:0, vz:0 }); M.ucus = null; M.__take(gk); M.__ea(`${gk.ad} son anda topu kucakladı!`, 'kurtaris'); } else M.__hn(team); } catch(e){} },
    // gerçekte gol atmamış takımın şutları: bir kısmı auta, kalanı kaleci / savunma kurtarır
    engel(team){ const F = SC.force; return !(F && F.team === team); },
    zorla(team){ const F = SC.force; return !!(F && F.team === team && (performance.now() - F.at) > 900); },
    istek(team, p){ const F = SC.force; if(!F) return 1; if(team !== F.team) return .75; const sc = F.g.p && lastName(F.g.p); return (sc && p && lastName(p.o && p.o.ad || p.ad) === sc) ? 5 : 1.8; },
    dk(team){ const F = SC.force; return F && F.team === team ? Math.min(F.g.t.b, F.g.t.half === 1 ? 45 : 90) : null; },
    ek(team){ const F = SC.force; return F && F.g.t.x ? F.g.t.x : (F && F.g.t.b > (F.g.t.half === 1 ? 45 : 90) ? F.g.t.b - (F.g.t.half === 1 ? 45 : 90) : undefined); },
    ad(team){
      const F = SC.force; if(!F || F.team !== team) return null;
      SC.force = null; if(SC.tuned != null){ if(SC.gorev && M.T && M.T[SC.tuned]) M.T[SC.tuned].gorev = SC.gorev; SC.gorev = null; tune(SC.tuned, -1); SC.tuned = null; } unstar(); const g = F.g, who = g.og ? `${g.p || ''} (k.k.)` : g.p || '';
      setTimeout(() => post({ olay:'gol', takim:team, m:g.m, p:g.p, skor:M.skor.slice() }), 50);
      return who.trim() || null;
    },
    hiz(i, m){
      if(!M) M = m;
      const h = m.half >= 2 ? 2 : 1, end = (h === 1 ? 45 : 90) * 60;
      // bu yarının golleri atılmadan yarı bitmesin: saat yarının son saniyelerinde bekler (oyun sürer)
      if(pending(h) && m.clock > end - 25) return 0;
      if(m.clock > end) return Math.min(i, LIVE ? 1 : 5);   // uzatma dakikaları gerçekçi aksın
      if(LIVE){
        const T = SC.target; if(!T) return 1;
        if(T.half > h) return 10;
        const diff = T.sec + 30 - m.clock;              // dakikanın ortasını hedefle
        return Math.max(0, Math.min(7, 1 + diff / 25));
      }
      const F = SC.force, g = F ? F.g : SC.goals[0];
      // gol sırası gelen atak: saat yavaşlar, atak kendi doğal akışında gelişir; gol dakikasına gelindiyse saat atak bitene kadar bekler
      if(F) return m.clock / 60 >= evMin(F.g.t) ? 0 : I0 * .3;
      if(g && m.clock / 60 > evMin(g.t) + .6) return I0 * .25;
      return I0;
    },
    kart(){ return !!SC.allowCard; },                   // kartlar yalnız gerçek veriden
    // yayın kamerası: Maç Kanalı'nın geniş kutusunda daha yakın (oyuncular büyük, tribün kadrajda); varsayılan Champion Battle'ın kendi uzaklığı (?yakin= ?egim= ile değişir)
    R:+Q.get('yakin') || 44, tilt:+Q.get('egim') || .6
  };

  // gol sırası gelen takım bir süre daha keskin, rakip savunma bir tık gevşek (gol atılınca geri alınır)
  const UP = { bit:.25, sgk:.2, srm:.2, tek:.2, pas:.15, viz:.15, ilk:.15, tsz:.15 }, DOWN = { mrk:-.2, poz:-.2, ons:-.15 };
  function tune(team, k){
    if(!M) return;
    for(const p of M.players){ const t = p.team === team ? UP : p.team === 1 - team ? DOWN : null; if(!t || !p.a) continue; for(const x in t) p.a[x] = (p.a[x] || 0) + t[x] * k; }
  }
  function startForce(g){
    SC.force = { g, team:g.team, at:performance.now(), staged:false };
    tune(g.team, 1); SC.tuned = g.team;
    // golü atan oyuncu atağın oyuncusu olur: bir süre daha keskin, şut ve duran top onda (gol sonrası geri alınır)
    const sc = scorerOf(g); if(sc && sc.a){ SC.star = { p:sc, add:{ bit:.5, sgk:.4, srm:.35, hiz:.25, hzl:.25, ons:.4, kaf:.3 } }; for(const x in SC.star.add) sc.a[x] = (sc.a[x] || 0) + SC.star.add[x];
      const T = M.T && M.T[g.team]; if(T && sc.o){ SC.gorev = { ...T.gorev }; T.gorev = { ...T.gorev, serbest:sc.o.id, penalti:sc.o.id }; } }
  }
  function scorerOf(g){ const ln = g && g.p && lastName(g.p); return ln ? M.players.find(p => p.team === g.team && !p.gk && lastName(p.o && p.o.ad || p.ad) === ln) : null; }
  function unstar(){ const S = SC.star; if(S){ for(const x in S.add) S.p.a[x] -= S.add[x]; SC.star = null; } if(SC.gorev && SC.tunedTeam != null){} }
  function taker(team, pen){
    const P = M.__C(team).filter(p => !p.gk && !p.atildi);
    const sc = SC.force && SC.force.g.p && lastName(SC.force.g.p);
    return (sc && P.find(p => lastName(p.o && p.o.ad || p.ad) === sc)) || P.sort((a, b) => (b.rol === 'SF') - (a.rol === 'SF'))[0];
  }
  // atak kendiliğinden çıkmazsa motorun kendi duran topu: ceza sahası önünde frikik ya da penaltı
  function stage(pen){
    const F = SC.force; if(!F || !M || M.duran || M.bekle)return;
    F.staged = true; F.at = performance.now();
    const t = taker(F.team, pen);
    try {
      if(pen){ const [x, y] = M.__c(F.team, 105 - 11, 34); M.__ea('PENALTI! Hakem beyaz noktayı gösterdi', 'penalti'); M.__dn('penalti', F.team, x, y, t, 2.6); }
      else { const [x, y] = M.__c(F.team, 105 - 21 - Math.random() * 4, 34 + (Math.random() < .5 ? -1 : 1) * (2 + Math.random() * 7)); M.__ea('Faul · ceza sahası önünde tehlikeli frikik', 'kart'); M.__dn('serbest', F.team, x, y, t, 1.6); }
    } catch(e){}
  }

  function director(){
    if(!M || M.bitti) return;
    const mm = simMin(), h = halfOf();
    // kartlar
    while(SC.cards.length && (LIVE || evMin(SC.cards[0].t) <= mm) && SC.cards[0].t.half <= h){
      const c = SC.cards.shift(), ln = lastName(c.p), p = ln && M.players.find(q => q.team === c.team && lastName(q.o && q.o.ad || q.ad) === ln);
      // motorun kendi kartı: oyuncunun sarısı işaretlenir, kırmızıda takım gerçekten 10 kişi kalır ve motor dizilişi yeniden kurar
      if(p){ SC.allowCard = true; try { M.__yo(p, c.red ? (p.sari ? 'S' : 'K') : 'S'); } catch(e){} SC.allowCard = false; }
      else if(!(ln && (M.atilanlar || []).some(q => q.team === c.team && lastName(q.o && q.o.ad || q.ad) === ln))) { try { M.__ea(`${c.red ? '🟥' : '🟨'} ${c.p || ''} ${c.red ? 'kırmızı' : 'sarı'} kart gördü`, c.red ? 'kirmizi' : 'kart'); } catch(e){} }
      post({ olay:'kart', c });
    }
    // oyuncu değişiklikleri: gerçek dakikasında, gerçek yedekle (motorun kendi değişiklik işlevi; bench yalnız o an açılır, motor kendi başına değişiklik yapamaz)
    while(SC.subs.length && (LIVE || evMin(SC.subs[0].t) <= mm) && SC.subs[0].t.half <= h && !M.duran){
      const x = SC.subs.shift(), lo = lastName(x.out), li = lastName(x.inn);
      const p = M.players.find(q => q.team === x.team && lastName(q.o && q.o.ad || q.ad) === lo);
      let L = SC.bench[x.team].find(q => lastName(q.ad) === li);
      if(!L) L = { id:`s${x.team}${Math.random().toString(36).slice(2, 7)}`, ad:x.inn, soyad:short(x.inn), mevki:p ? p.rol : 'MOS', oz:p && p.o ? { ...p.o.oz } : {}, kondisyon:100, ca:110 };
      if(p){ try { M.yedek[x.team] = [L]; M.degistir(x.team, p, L, false, ''); M.yedek[x.team] = []; } catch(e){} }
    }
    // gol zorlaması: gerçek dakikadan biraz önce (özet), canlıda veri gelince hemen
    if(!SC.force && SC.goals.length){
      const g = SC.goals[0];
      if(g.t.half <= h && (LIVE || mm >= evMin(g.t) - 4)){ SC.goals.shift(); startForce(g); }
    }
    const F = SC.force;
    if(F && !M.duran && !M.bekle){
      const age = (performance.now() - F.at) / 1000;
      if(F.g.pen && !F.staged && age > 8) stage(true);            // penaltı: atak gelişir, ceza sahasında faul
      else if(age > (LIVE ? 55 : 45) * (F.staged ? 1.4 : 1)) stage(F.g.pen);
    }
    // devre arası: özet 4 sn istatistik ekranı, canlı gerçek ikinci yarıya kadar
    if(M.devreArasi && !M.penaltilar){
      if(!SC.htAt) SC.htAt = performance.now();
      const ok = LIVE ? !SC.ht && (!SC.target || SC.target.half === 2) : performance.now() - SC.htAt > 4500;
      if(ok){ SC.htAt = 0; M.devreDevam(); const b = document.querySelector('[data-m="ikinciYari"]'); if(b) b.click(); }
    }
  }

  // gerçek maçın gidişatı takımların oyununa yansır: topa sahiplik → pres, skor ve dakika → zihniyet (geride kalan takım hücuma çıkar, öndeki savunmaya çekilir)
  function tactics(){
    if(!M || !M.T) return;
    const st = SC.d && SC.d.stats, mm = simMin();
    for(let k = 0; k < 2; k++){
      const T = M.T[k], sd = k ? 'a' : 'h', pos = st && st[sd] ? st[sd].possessionPct : null, diff = M.skor[k] - M.skor[1 - k];
      if(pos != null) T.pres = pos >= 57 ? 'yuksek' : pos <= 43 ? 'dusuk' : 'orta';
      T.zihniyet = diff < 0 && mm > 60 ? 'hucum' : diff > 0 && mm > 75 ? 'savunma' : pos != null && pos >= 60 ? 'hucum' : pos != null && pos <= 40 ? 'savunma' : 'dengeli';
    }
  }
  function finished(){
    if(SC.done) return; SC.done = true;
    const sk = M.skor.slice();
    post({ durum:{ m:'MS', skor:sk } });
    setTimeout(() => post({ olay:'bitti', skor:sk }), 6000);
  }

  // ───────── canlı veri takibi ─────────
  function applyLive(e, d){
    const lb = e.lbl || '', mt = minOf(e.clk || lb);
    SC.ht = lb === 'İY'; SC.ft = e.st === 'post';
    if(SC.ht) SC.target = { sec:45 * 60, half:2 };
    else if(mt){ const sec = ((mt.half === 1 ? Math.min(mt.b, 45) : Math.min(mt.b, 90)) - 1) * 60; if(!SC.target || SC.target.sec !== sec || SC.target.half !== mt.half) SC.target = { sec:Math.max(0, sec), half:mt.half }; }
    const s = scriptFrom(e, d);
    s.goals.slice(SC.seenG).forEach(g => SC.goals.push(g)); SC.seenG = s.goals.length;
    s.cards.slice(SC.seenC).forEach(c => SC.cards.push(c)); SC.seenC = s.cards.length;
    s.subs.forEach(x => { if(!SC.seenS.has(x.key)){ SC.seenS.add(x.key); SC.subs.push(x); } });
  }

  // ───────── başlat ─────────
  function demoData(){
    const e = { id:'demo', sport:'futbol', st:'post', lbl:'MS', h:{ n:'Liverpool', ab:'LIV', c1:'#c8102e', c2:'#ffffff', sc:2 }, a:{ n:'Villarreal', ab:'VIL', c1:'#ffe600', c2:'#005187', sc:1 },
      g:[{ s:'h', m:"12'", p:'Mohamed Salah' }, { s:'a', m:"38'", p:'Gerard Moreno', pen:true }, { s:'h', m:"77'", p:'Virgil van Dijk' }], c:[{ s:'a', m:"55'", p:'Dani Parejo' }] };
    return { e, d:null };
  }
  async function run(){
    let D;
    try { D = DEMO ? demoData() : await load(); } catch(err){ post({ olay:'hata', x:String(err) }); return; }
    const e = D.e, d = D.d;
    if(!e){ post({ olay:'hata', x:'maç bulunamadı' }); return; }
    if(e.sport && e.sport !== 'futbol'){ post({ olay:'hata', x:'yalnız futbol maçları canlandırılır' }); return; }
    const ev = clubOf(e, 'h'), dep = clubOf(e, 'a'), SH = squad(e, d, 'h'), SA = squad(e, d, 'a'), xh = SH.xi, xa = SA.xi;
    SC.bench = [SH.bench, SA.bench];
    // Champion Battle kariyer maçındaki takım ayarları: diziliş, görevler, zihniyet, pres, yardımcı antrenör (taktik değişiklikleri)
    const tk = (S) => ({ xi:S.xi, dizilis:S.dizilis, yedek:[], gorev:S.gorev, zihniyet:'dengeli', pres:'orta', risk:0, yardimci:15 });
    const kok = document.getElementById('app'); kok.style.display = 'block'; kok.hidden = false;
    window.CBM.it({ kok, ev, dep, evXI:xh, depXI:xa, takimlar:[tk(SH), tk(SA)], yonetici:0, mod:'izle', bitince:() => {}, cikis:() => {} });
    M = window.__KMm;
    try { M.asistan = [false, false]; } catch(err){}
    if(Q.get('ses') === '0'){ const b = document.querySelector('.ses-d'); if(b && /🔊/.test(b.textContent)) b.click(); }
    const s = scriptFrom(e, d);
    // başlama düğmesine basılır (motorun kendi başlangıcı)
    const go = document.querySelector('[data-m="basla"]'); if(go) go.click();
    M = window.__KMm || M;
    if(LIVE){
      const mt = minOf(e.clk || e.lbl) || { half:1, b:0 }, now = e.lbl === 'İY' ? 45 : mt.b;
      SC.seenG = s.goals.length; SC.seenC = s.cards.length;
      if(now > 1){
        M.skor = [e.h.sc || 0, e.a.sc || 0];
        if(mt.half === 2 || e.lbl === 'İY'){ M.half = 2; M.__flip(); try { M.__ko(1); } catch(err){} M.clock = Math.max(45 * 60, (Math.min(now, 90) - 1) * 60 + 30); }   // ikinci yarıya bağlanınca herkes kendi yarısına dizilir
        else M.clock = (Math.min(now, 45) - 1) * 60 + 30;
      }
      scriptFrom(e, d).subs.forEach(x => SC.seenS.add(x.key));     // bağlanmadan önceki değişiklikler zaten kadroda
      applyLive(e, d);
      setInterval(async () => { try { const N = await load(); if(N.e){ applyLive(N.e, N.d); if(N.d) SC.d = N.d; } } catch(err){} }, 10000);
    } else { SC.goals = s.goals; SC.cards = s.cards; SC.subs = s.subs; }
    setInterval(director, 100);
    SC.d = d; tactics(); setInterval(tactics, 5000);
    setInterval(() => { if(!M) return; if(M.bitti){ finished(); return; } post({ durum:{ m:Math.min(M.half >= 2 ? 90 : 45, Math.floor(M.clock / 60) + 1), skor:M.skor.slice(), half:M.half } }); }, 1000);
    post({ kamera:'Yayın' });
    post({ olay:'basladi', mod:MOD, h:ev.ad, a:dep.ad });
  }
  if(window.CBM) run(); else window.addEventListener('cbm', run, { once:true });
})();
