// Fırsat Akışı — müzik rozetindeki imza: “Spotify / Mr. Anduv!”, “Twitch / Mr. Anduv!” …
// Her ekran geçişinde sıradaki platforma döner (menajer modunda mgr.js her geçişte FA_IMZA.next() çağırır;
// klasik düzende ve katmanlarda ?sayfa= süresinde kendisi döner).
//   &platform=twitch   yalnız o platformu gösterir (ör. Twitch'te yayındayken). Değerler: spotify, youtube, ytmusic, apple, amazon, instagram, x (twitter), tiktok, twitch, kick
// Logo kullanılmaz (marka hakkı); yalnız platform adı, kendi renginde.
window.FA_IMZA = (function(){
  const qs = new URLSearchParams(location.search);
  const ALL = [
    ['spotify', 'Spotify', '#1ed760'],
    ['youtube', 'YouTube', '#ff3b3b'],
    ['ytmusic', 'YouTube Music', '#ff5a5a'],
    ['apple', 'Apple Music', '#fc5c74'],
    ['amazon', 'Amazon Music', '#25d1da'],
    ['instagram', 'Instagram', '#ff5fa2'],
    ['x', 'X (Twitter)', '#e7e9ea'],
    ['tiktok', 'TikTok', '#25f4ee'],
    ['twitch', 'Twitch', '#b18cff'],
    ['kick', 'Kick', '#53fc18'],
  ];
  const pin = ((qs.get('platform') || '').toLowerCase()).replace(/^twitter$/, 'x');
  const P = ALL.filter(p => !pin || p[0] === pin).length ? ALL.filter(p => !pin || p[0] === pin) : ALL;
  const SECS = Math.min(60, Math.max(5, Number(qs.get('sayfa')) || 12));
  let i = 0, driven = false;
  function render(){
    const [, name, color] = P[i % P.length];
    document.querySelectorAll('.m-sig, .kd-sig').forEach(el => {
      el.innerHTML = `<span class="sig-p" style="--pc:${color}">${name}</span><span class="sig-s">/</span><span class="sig-n">Mr. Anduv!</span>`;
      el.classList.remove('sw'); void el.offsetWidth; el.classList.add('sw');
    });
  }
  function step(){ i = (i + 1) % P.length; render(); }
  setInterval(() => { if(!driven) step(); }, SECS * 1000);
  if(document.readyState === 'loading') addEventListener('DOMContentLoaded', render); else render();
  return {
    next(){ driven = true; step(); },   // menajer modu: her ekran geçişinde
    render,
    current: () => P[i % P.length][1],
  };
})();
