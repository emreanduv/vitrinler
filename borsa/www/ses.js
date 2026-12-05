// Borsa Vitrini — yayın sesleri. Hepsi tarayıcıda anında üretilir (kayıt yok → telif sorunu yok).
//   BA_SES.acilis()   seans açılış zili: borsa çanı, üç vuruş (10:00)
//   BA_SES.kapanis()  kapanış: iki çan vuruşu + derin gong (18:10)
//   BA_SES.flas()     🇹🇷 kurum flaşı / önemli duyuru: iki tonlu kısa uyarı
//   BA_SES.esik(yon)  BIST 100 eşik uyarısı: yükselişte çıkan, düşüşte inen üç nota
//   BA_SES.zil()      yumuşak bildirim (geri sayımın son dakikası vb.)
// Ses düzeyi: ?ses=0 (kapalı) … 100, varsayılan 70.
// OBS: Tarayıcı kaynağında "Sesi OBS üzerinden kontrol et" işaretli olsun; ses miksere ayrı kanal olarak gelir.
// Normal tarayıcıda ilk tıklamada açılır (tarayıcılar sesi kullanıcı etkileşimi olmadan başlatmaz).
window.BA_SES = (function(){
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
  // Çan: uyumsuz (inharmonik) kısmi tonlar, uzun sönüm — borsa açılış zili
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
    acilis(){ play('acilis', 8000, (c, t) => { bell(c, t, 880, 2.6); bell(c, t + 0.9, 880, 2.6); bell(c, t + 1.8, 880, 3.2); }); },
    kapanis(){ play('kapanis', 8000, (c, t) => { bell(c, t, 660, 2.4); bell(c, t + 1.1, 660, 2.4); gong(c, t + 2.3, 196); }); },
    flas(){ play('flas', 2500, (c, t) => { tone(c, t, 988, 0.12, 0.22); tone(c, t + 0.18, 1319, 0.22, 0.22); }); },
    esik(yon){ play('esik', 4000, (c, t) => { (yon > 0 ? [523, 659, 784] : [784, 659, 523]).forEach((f, i) => tone(c, t + i * 0.16, f, 0.14, 0.2, 'sine')); }); },
    zil(){ play('zil', 1500, (c, t) => gong(c, t, 880)); },
  };
})();
