// Fırsat Akışı — yayın sesleri. Hepsi tarayıcıda anında üretilir (kayıt yok → telif sorunu yok).
//   FA_SES.acilis()   10:00 “mağazalar açıldı”: üç vuruşlu çan
//   FA_SES.gece()     00:00 “gün bitti, son gün kampanyaları kapandı”: iki çan + derin gong
//   FA_SES.flas()     🇹🇷 yerli flaş / yeni kampanya: iki tonlu kısa uyarı
//   FA_SES.super()    🔥 %50 ve üstü süper fırsat: yükselen üç nota
//   FA_SES.zil()      yumuşak bildirim (geri sayımın son dakikası)
// Ses düzeyi: ?ses=0 (kapalı) … 100, varsayılan 70.
// OBS: Tarayıcı kaynağında "Sesi OBS üzerinden kontrol et" işaretli olsun; ses miksere ayrı kanal olarak gelir (müzikten ayrı ayarlanır).
// Normal tarayıcıda ilk tıklamada açılır (tarayıcılar sesi kullanıcı etkileşimi olmadan başlatmaz).
window.FA_SES = (function(){
  const qs = new URLSearchParams(location.search);
  const VOL = Math.max(0, Math.min(100, qs.has('ses') ? Number(qs.get('ses')) : 70)) / 100;
  let ctx = null, master = null;
  function ac(){
    if(!VOL) return null;
    if(!ctx){
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createDynamicsCompressor();
        const g = ctx.createGain(); g.gain.value = VOL;
        master.connect(g); g.connect(ctx.destination);
      } catch(e){ return null; }
    }
    if(ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  ['click', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => ac(), { passive:true }));
  if(window.obsstudio) setTimeout(ac, 300);   // OBS tarayıcı kaynağı: otomatik açılır

  function env(g, t, a, peak, hold, rel){
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
  }
  function bell(c, t, f0, len){
    [[1, 0.30], [2.0, 0.16], [2.4, 0.12], [3.0, 0.08], [4.2, 0.05], [5.4, 0.03]].forEach(([r, p], i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f0 * r; o.detune.value = (i % 2 ? 4 : -4);
      o.connect(g); g.connect(master);
      env(g, t, 0.004, p, 0.02, len * (1 - i * 0.12));
      o.start(t); o.stop(t + len + 0.1);
    });
  }
  function gong(c, t, f){
    [[f, 0.22], [f * 1.5, 0.12], [f * 2, 0.06]].forEach(([fr, p]) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = fr;
      o.connect(g); g.connect(master); env(g, t, 0.01, p, 0.05, 1.4); o.start(t); o.stop(t + 1.6);
    });
  }
  function tone(c, t, f, len, p, type){
    const o = c.createOscillator(), g = c.createGain(); o.type = type || 'triangle'; o.frequency.value = f;
    o.connect(g); g.connect(master); env(g, t, 0.01, p, len, 0.25); o.start(t); o.stop(t + len + 0.35);
  }
  const last = {};
  const calm = (k, ms) => { const n = Date.now(); if(last[k] && n - last[k] < ms) return false; last[k] = n; return true; };
  const play = (k, ms, fn) => { const c = ac(); if(!c || !calm(k, ms)) return; fn(c, c.currentTime + 0.05); };
  return {
    acik: () => !!VOL,
    acilis(){ play('acilis', 8000, (c, t) => { bell(c, t, 880, 2.6); bell(c, t + 0.9, 880, 2.6); bell(c, t + 1.8, 1046, 3.2); }); },
    gece(){ play('gece', 8000, (c, t) => { bell(c, t, 660, 2.4); bell(c, t + 1.1, 660, 2.4); gong(c, t + 2.3, 196); }); },
    flas(){ play('flas', 2500, (c, t) => { tone(c, t, 988, 0.12, 0.22); tone(c, t + 0.18, 1319, 0.22, 0.22); }); },
    super(){ play('super', 4000, (c, t) => { [523, 659, 784, 1046].forEach((f, i) => tone(c, t + i * 0.14, f, 0.13, 0.2, 'sine')); }); },
    zil(){ play('zil', 1500, (c, t) => gong(c, t, 880)); },
  };
})();
