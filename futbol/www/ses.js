// Futbol Vitrini — yayın sesleri. Hepsi tarayıcıda anında üretilir (kayıt yok → telif sorunu yok).
//   FA_SES.gol(buyuk)   stadyum kornası + tribün uğultusu (büyük maç) ya da kısa gong (diğer maçlar)
//   FA_SES.duduk(n)     hakem düdüğü: 1 = başlama, 2 = devre arası, 3 = maç sonu
//   FA_SES.zil()        yumuşak bildirim (geri sayım son dakika vb.)
// Ses düzeyi: ?ses=0 (kapalı) … 100, varsayılan 70.
// OBS: Tarayıcı kaynağında "Sesi OBS üzerinden kontrol et" işaretli olsun; ses miksere ayrı kanal olarak gelir.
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
  function noise(c, secs){
    const b = c.createBuffer(1, Math.ceil(c.sampleRate * secs), c.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for(let i = 0; i < d.length; i++){ last = last * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = last * 6; }   // kahverengi gürültü: kalabalık uğultusu
    const s = c.createBufferSource(); s.buffer = b; return s;
  }
  // Stadyum kornası: üç testere dalgası (akor) + alçak geçiren süzgeç, iki uzun basış
  function horn(c, t, len){
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 2;
    const g = c.createGain(); lp.connect(g); g.connect(master);
    env(g, t, 0.04, 0.32, len, 0.25);
    [233.1, 293.7, 349.2].forEach((f, i) => {
      const o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * 0.94, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.12);
      o.detune.value = (i - 1) * 6; o.connect(lp); o.start(t); o.stop(t + len + 0.35);
    });
  }
  function crowd(c, t, len, peak){
    const s = noise(c, len + 0.5);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6;
    const g = c.createGain(); s.connect(bp); bp.connect(g); g.connect(master);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.6);
    g.gain.setValueAtTime(peak, t + len * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.start(t); s.stop(t + len + 0.1);
  }
  function gong(c, t){
    [[880, 0.22], [1320, 0.12], [1760, 0.06]].forEach(([f, p]) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f;
      o.connect(g); g.connect(master); env(g, t, 0.01, p, 0.05, 1.2); o.start(t); o.stop(t + 1.4);
    });
  }
  // Hakem düdüğü: ~2,9 kHz, hızlı titreşim (bezelye düdüğü etkisi)
  function whistle(c, t, len){
    const o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = 2900; lfo.frequency.value = 32; lg.gain.value = 160;
    lfo.connect(lg); lg.connect(o.frequency); o.connect(g); g.connect(master);
    env(g, t, 0.02, 0.42, len, 0.08);
    o.start(t); lfo.start(t); o.stop(t + len + 0.15); lfo.stop(t + len + 0.15);
  }

  const last = {};
  const calm = (k, ms) => { const n = Date.now(); if(last[k] && n - last[k] < ms) return false; last[k] = n; return true; };
  return {
    acik: () => !!VOL,
    gol(buyuk){
      const c = ac(); if(!c) return;
      const t = c.currentTime + 0.05;
      if(buyuk){
        if(!calm('gol', 4000)) return;
        horn(c, t, 0.9); horn(c, t + 1.25, 1.4); crowd(c, t, 6, 0.5);
      } else {
        if(!calm('gong', 2500)) return;
        gong(c, t);
      }
    },
    duduk(n){
      const c = ac(); if(!c || !calm('duduk', 3000)) return;
      let t = c.currentTime + 0.05;
      const parts = n === 1 ? [0.9] : n === 2 ? [0.35, 0.9] : [0.35, 0.35, 1.3];
      parts.forEach(len => { whistle(c, t, len); t += len + 0.22; });
    },
    zil(){ const c = ac(); if(c && calm('zil', 1500)) gong(c, c.currentTime + 0.05); },
    // Önizleme: sesi dosyaya çizer (Float32 örnekler) — araclar/ses-onizle ile WAV yapılır
    async ciz(tur, sn){
      const oc = new OfflineAudioContext(1, Math.ceil(44100 * (sn || 7)), 44100), keep = [ctx, master];
      master = oc.createDynamicsCompressor(); const g = oc.createGain(); g.gain.value = 0.8; master.connect(g); g.connect(oc.destination);
      const t = 0.05;
      if(tur === 'gol'){ horn(oc, t, 0.9); horn(oc, t + 1.25, 1.4); crowd(oc, t, 6, 0.5); }
      else if(tur === 'gong') gong(oc, t);
      else { let x = t; (tur === 'duduk1' ? [0.9] : tur === 'duduk2' ? [0.35, 0.9] : [0.35, 0.35, 1.3]).forEach(l => { whistle(oc, x, l); x += l + 0.22; }); }
      [ctx, master] = keep;
      return Array.from((await oc.startRendering()).getChannelData(0));
    },
  };
})();
