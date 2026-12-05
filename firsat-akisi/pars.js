// Fırsat Akışı — yayın maskotu “Fıstık” (fındık = indirim kovalayan şapşal sincap) ve tam ekran canlandırmaları.
// Not: iç adlar (pars, PARS_SVG) geriye dönük uyumluluk için korunur.
// Yalnız yayın düzeninde (?yayin=1 / tam ekran) çalışır. Kampanya kartlarının üstündeki boş şeritte yürür,
// her sayfada ekrandaki fırsatı konuşma balonuyla gösterir; özel fırsatlarda konfeti atar.
(function(){
  const PARS_SVG = `
<svg class="pars-svg" viewBox="0 0 200 150" aria-hidden="true">
  <ellipse class="p-shadow" cx="100" cy="142" rx="56" ry="6" fill="#2b1a0d" opacity=".18"/>
  <g class="p-tail">
    <path d="M70 104 C40 112 14 96 12 66 C10 40 26 14 52 10 C76 6 92 24 86 42 C82 54 68 56 62 48 C56 40 64 32 70 36" fill="#d06a2c" stroke="#a94a18" stroke-width="3" stroke-linejoin="round"/>
    <path d="M34 92 C22 80 20 60 28 42 C34 28 48 20 60 22" fill="none" stroke="#ffd2a8" stroke-width="6" stroke-linecap="round" opacity=".7"/>
    <path d="M18 70 l-6 -2 M16 52 l-6 -4 M26 30 l-5 -6 M44 14 l-2 -7 M66 12 l3 -7" stroke="#a94a18" stroke-width="3" stroke-linecap="round"/>
  </g>
  <g class="p-leg p-leg-bb"><rect x="72" y="104" width="14" height="30" rx="7" fill="#b8541f"/><ellipse cx="79" cy="133" rx="10" ry="5.5" fill="#ffe7c9"/></g>
  <g class="p-leg p-leg-fb"><rect x="116" y="104" width="13" height="30" rx="6.5" fill="#b8541f"/><ellipse cx="122.5" cy="133" rx="9" ry="5.5" fill="#ffe7c9"/></g>
  <g class="p-body">
    <ellipse cx="100" cy="94" rx="36" ry="28" fill="#e07b39"/><ellipse cx="90" cy="80" rx="18" ry="8" fill="#f09a5c" opacity=".6"/>
    <ellipse cx="110" cy="100" rx="21" ry="20" fill="#ffe7c9"/>
  </g>
  <g class="p-leg p-leg-bf"><rect x="82" y="106" width="15" height="32" rx="7.5" fill="#e07b39"/><ellipse cx="89.5" cy="137" rx="11" ry="6" fill="#fff2df"/></g>
  <g class="p-leg p-leg-ff"><rect x="126" y="106" width="14" height="32" rx="7" fill="#e07b39"/><ellipse cx="133" cy="137" rx="10" ry="6" fill="#fff2df"/></g>
  <g class="p-nut">
    <ellipse cx="160" cy="104" rx="15" ry="17" fill="#a8652c" stroke="#6b3a12" stroke-width="2.5"/>
    <path d="M146 96 C150 84 170 84 174 96 C168 92 152 92 146 96Z" fill="#6b3a12"/>
    <path d="M160 82 v6" stroke="#6b3a12" stroke-width="3" stroke-linecap="round"/>
    <text x="160" y="112" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="15" fill="#fff4d6">%</text>
    <ellipse cx="146" cy="104" rx="7" ry="5" fill="#e3803e"/><ellipse cx="173" cy="106" rx="6" ry="5" fill="#e3803e"/>
  </g>
  <g class="p-scarf">
    <path d="M122 72 C134 80 152 80 164 72 L166 81 C152 90 132 90 120 81 Z" fill="#e3262c"/>
    <path class="p-scarf-tail" d="M128 82 L118 100 L130 96 L133 84 Z" fill="#c81c22"/>
    <path d="M144 79.5 l1.4 2.9 3.2.4 -2.3 2.2 .6 3.1 -2.9-1.5 -2.9 1.5 .6-3.1 -2.3-2.2 3.2-.4z" fill="#fff"/>
  </g>
  <g class="p-head">
    <path d="M118 30 L114 4 L136 22 Z" fill="#bf5a22"/><path d="M114 6 C110 -2 116 -6 118 0 C120 -6 124 0 120 8Z" fill="#7a3410"/><path d="M120 26 L118 13 L129 22 Z" fill="#ffc3a0"/>
    <path d="M168 30 L174 4 L152 22 Z" fill="#bf5a22"/><path d="M174 6 C178 -2 172 -6 170 0 C168 -6 164 0 168 8Z" fill="#7a3410"/><path d="M166 26 L169 13 L157 22 Z" fill="#ffc3a0"/>
    <circle cx="143" cy="44" r="31" fill="#e8843f"/><ellipse cx="134" cy="28" rx="14" ry="8" fill="#f6a96c" opacity=".7"/>
    <ellipse cx="122" cy="58" rx="12" ry="10" fill="#f39a5e"/><ellipse cx="164" cy="58" rx="12" ry="10" fill="#f39a5e"/>
    <ellipse cx="143" cy="60" rx="17" ry="13" fill="#ffe7c9"/>
    <ellipse cx="143" cy="53" rx="5.5" ry="4" fill="#7a3410"/>
    <path d="M143 57 v4 M143 61 q-6 5 -11 1 M143 61 q6 5 11 1" fill="none" stroke="#5a2a0c" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="138.5" y="62" width="4.5" height="8" rx="1.5" fill="#fff" stroke="#c9b8a0" stroke-width="1"/><rect x="143" y="62" width="4.5" height="8" rx="1.5" fill="#fff" stroke="#c9b8a0" stroke-width="1"/>
    <g stroke="#5a2a0c" stroke-width="1.3" stroke-linecap="round" opacity=".5"><path d="M128 56 l-13 -3"/><path d="M128 60 l-13 2"/><path d="M158 56 l13 -3"/><path d="M158 60 l13 2"/></g>
    <ellipse cx="122" cy="60" rx="5" ry="3" fill="#ff7b6b" opacity=".45"/><ellipse cx="164" cy="60" rx="5" ry="3" fill="#ff7b6b" opacity=".45"/>
    <g class="p-eyes">
      <ellipse cx="131" cy="38" rx="9" ry="10.5" fill="#fff" stroke="#5a2a0c" stroke-width="1.5"/><ellipse cx="156" cy="37" rx="10" ry="11.5" fill="#fff" stroke="#5a2a0c" stroke-width="1.5"/>
      <circle class="p-pupil" cx="134.5" cy="40" r="5" fill="#2a1a0c"/><circle class="p-pupil" cx="153" cy="41" r="5.5" fill="#2a1a0c"/>
      <circle cx="136" cy="37.5" r="1.8" fill="#fff"/><circle cx="155" cy="38.5" r="2" fill="#fff"/>
      <path d="M123 25 q7 -6 15 -2 M148 22 q8 -5 16 2" fill="none" stroke="#7a3410" stroke-width="2.6" stroke-linecap="round"/>
    </g>
  </g>
</svg>`;
  window.PARS_SVG = PARS_SVG;

  const isBroadcast = () => document.body.classList.contains('broadcast-mode');
  const stage = document.createElement('div');
  stage.id = 'parsStage'; stage.setAttribute('aria-hidden', 'true');
  stage.innerHTML = `<div class="pars" id="pars"><div class="pars-bubble" id="parsBubble"></div><div class="pars-sprite">${PARS_SVG}</div></div>`;
  document.body.appendChild(stage);
  const pars = stage.querySelector('#pars'), bubble = stage.querySelector('#parsBubble'), sprite = stage.querySelector('.pars-sprite');

  // Logo: yayında “F” yerine Pars’ın yüzü
  const brand = document.querySelector('.brand');
  if(brand && !brand.querySelector('.brand-pars')){
    const face = document.createElement('span');
    face.className = 'brand-pars'; face.setAttribute('aria-hidden', 'true');
    face.innerHTML = PARS_SVG.replace('viewBox="0 0 200 150"', 'viewBox="104 2 78 80"');
    brand.prepend(face);
  }

  // ───── Konuşma balonu metinleri ─────
  const hash = (s) => { let h = 0; for(const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  const pick = (arr, seed) => arr[hash(seed) % arr.length];
  const CLUB_LINE = { fb:'💛💙 Fenerbahçeliler, buraya!', bjk:'🦅 Kartallar, buraya!', gs:'❤️💛 Cimbomlular, buraya!', ts:'❤️💙 Bordo-mavililer, buraya!' };
  function phraseFor(d){
    if(!d) return { text:'🐿️ Fırsatlar geliyor!', party:false };
    const n = typeof daysLeft === 'function' ? daysLeft(d) : null;
    const pct = Number(((d.offer || '').match(/%\s?(\d{2,3})/) || [])[1] || 0);
    const free = /bedava|ücretsiz|hediye/i.test(`${d.offer} ${d.title}`);
    if(d.club && CLUB_LINE[d.club]) return { text:CLUB_LINE[d.club], party:true };
    if(typeof isFresh === 'function' && isFresh(d)) return { text:pick(['🆕 Yeni düştü, sıcak sıcak!','🆕 Taze fırsat, ilk sen gör!','🆕 Az önce geldi!'], d.id), party:true };
    if(n === 0) return { text:'⏰ Bugün son gün!', party:false };
    if(n === 1) return { text:'⏰ Yarın bitiyor, acele!', party:false };
    if(n !== null && n <= 3 && !(typeof isUpcoming === 'function' && isUpcoming(d))) return { text:`⏳ Son ${n} gün!`, party:false };
    if(d.friend) return { text:'🤝 Dost vitrini, bir bak!', party:false };
    if(free) return { text:pick(['🎁 Bedavaya kim hayır der?','🎁 Hediyeli fırsat!'], d.id), party:true };
    if(pct >= 50) return { text:`🔥 %${pct} indirim, kaçmaz!`, party:true };
    if(typeof isYerli === 'function' && isYerli(d)) return { text:pick(['🇹🇷 Yerli malı, yurdun malı!','🇹🇷 Yerli markadan fırsat!'], d.id), party:false };
    if((d.value || 0) >= 500 && typeof tl === 'function') return { text:`💰 ${trEk(tl(d.value), 'dat')} varan kazanç!`, party:false };
    const byCat = { 'Oyun':'🎮 Oyunculara müjde!', 'Eğlence':'🎭 Bu akşam ne yapsak?', 'Market':'🛒 Sepeti doldur!', 'Teknoloji':'📱 Teknoloji kurdu musun?', 'Giyim':'👕 Dolap yenileme vakti!', 'Spor':'👟 Hadi koşuya!', 'Seyahat':'✈️ Bavulu hazırla!', 'Kişisel Bakım':'💄 Kendine iyi bak!', 'Ev & Yaşam':'🏠 Evine bir güzellik!' };
    return { text:byCat[d.category] || pick(['🔥 Kaçırma!','👀 Şuna bir bak!','✨ Tam senlik!','🌰 Fındık buldum!','🐿️ Kaptım bunu!'], d.id), party:false };
  }

  window.parsPhrase = phraseFor;
  // ───── Sahne: başlık satırının sağındaki boş şerit ─────
  let dir = 1, timers = [];
  function clearTimers(){ timers.forEach(clearTimeout); timers = []; }
  function lane(){
    const heading = document.querySelector('.feed-heading');
    const card = document.querySelector('.feed .deal-card');
    if(!heading || !card) return null;
    const textRight = Math.max(...[...heading.querySelectorAll('h2, .page-indicator')].map(el => el.getBoundingClientRect().right));
    const top = heading.getBoundingClientRect().top - 4, bottom = card.getBoundingClientRect().top - 4;
    const h = Math.max(60, Math.min(150, bottom - top));
    const w = h * 200 / 150;
    return { left: textRight + 30, right: window.innerWidth - w - 40, top: bottom - h, h, w };
  }
  function say(text, side){
    bubble.textContent = text;
    bubble.classList.remove('pop', 'side-left', 'side-right'); void bubble.offsetWidth;
    bubble.classList.add('pop', side === 'left' ? 'side-left' : 'side-right');
  }
  function confetti(){
    const r = pars.getBoundingClientRect(); const colors = ['#ffd23f','#e3262c','#1f8a70','#ed713c','#3d6fd8','#fff'];
    for(let i = 0; i < 34; i++){
      const c = document.createElement('i'); c.className = 'pars-confetti';
      c.style.left = `${r.left + r.width * .6}px`; c.style.top = `${r.top + r.height * .25}px`;
      c.style.background = colors[i % colors.length];
      c.style.setProperty('--dx', `${(Math.random() - .5) * 520}px`);
      c.style.setProperty('--dy', `${120 + Math.random() * 360}px`);
      c.style.setProperty('--rot', `${Math.random() * 900 - 450}deg`);
      c.style.animationDelay = `${Math.random() * .25}s`;
      document.body.appendChild(c); setTimeout(() => c.remove(), 2600);
    }
  }
  function walkPage(){
    clearTimers();
    if(!isBroadcast()){ stage.hidden = true; return; }
    stage.hidden = false; pars.classList.remove('cheer');
    const L = lane(); if(!L || L.right - L.left < 260){ pars.style.opacity = 0; return; }
    pars.style.opacity = 1;
    pars.style.setProperty('--ph', `${L.h}px`);
    const from = dir > 0 ? L.left : L.right, to = dir > 0 ? L.right : L.left;
    const secs = (typeof PAGE_SECONDS === 'number' ? PAGE_SECONDS : 10);
    pars.style.transition = 'none';
    pars.style.transform = `translate(${from}px, ${L.top}px)`;
    sprite.classList.toggle('flip', dir < 0);
    pars.classList.add('jump'); void pars.offsetWidth;
    const shown = (typeof visibleDeals === 'function') ? visibleDeals().slice(broadcastPage * PAGE_SIZE, broadcastPage * PAGE_SIZE + PAGE_SIZE) : [];
    const p1 = phraseFor(shown[0]), p2 = phraseFor(shown[1] || shown[0]);
    say(p1.text, dir > 0 ? 'right' : 'left');
    if(p1.party) timers.push(setTimeout(confetti, 450));
    timers.push(setTimeout(() => {
      pars.classList.remove('jump'); pars.classList.add('walking');
      pars.style.transition = `transform ${Math.max(3, secs - 1.6)}s linear`;
      pars.style.transform = `translate(${to}px, ${L.top}px)`;
    }, 600));
    timers.push(setTimeout(() => { say(p2.text, dir > 0 ? 'left' : 'right'); if(p2.party && p2 !== p1) confetti(); }, secs * 500));
    timers.push(setTimeout(() => { pars.classList.remove('walking'); }, secs * 1000 - 900));
    dir *= -1;
  }
  function cheer(){
    clearTimers();
    if(!isBroadcast()){ stage.hidden = true; return; }
    // Sahne (gol / yolculuk) oynuyorsa Pars zaten sahnede: üstteki ikinci Pars gizlenir.
    if(document.querySelector('#interstitial .scene')){ pars.style.opacity = 0; return; }
    stage.hidden = false; pars.style.opacity = 1;
    // Ara ekranda Pars üst banda (logo ile müzik rozeti arasındaki boşluğa) çıkıp sevinir.
    const logo = document.querySelector('.brand'), head = document.querySelector('.masthead');
    const hb = head ? head.getBoundingClientRect() : { top:0, height:90 };
    const h = Math.max(60, hb.height - 6), x = (logo ? logo.getBoundingClientRect().right : 480) + 40;
    pars.style.setProperty('--ph', `${h}px`);
    pars.style.transition = 'transform .9s cubic-bezier(.3,1.4,.5,1)';
    pars.style.transform = `translate(${x}px, ${hb.top + 3}px)`;
    sprite.classList.remove('flip');
    pars.classList.remove('walking'); pars.classList.add('cheer');
    say(pick(['🔔 Abone olmayı unutma!','👍 Beğenmeyi unutma!','💬 Yorumlara mağaza öner!'], String(Date.now() >> 14)), 'right');
  }

  // Sayfa ilerleme çubuğu her sayfada yeniden başlatılır → Pars da yürüyüşe başlar.
  const baseRestart = window.restartProgress;
  if(typeof baseRestart === 'function'){
    window.restartProgress = restartProgress = function(){
      baseRestart();
      requestAnimationFrame(() => (typeof interstitialOpen !== 'undefined' && interstitialOpen) ? cheer() : walkPage());
    };
  }
  new MutationObserver(() => { if(!isBroadcast()){ clearTimers(); stage.hidden = true; } })
    .observe(document.body, { attributes:true, attributeFilter:['class'] });
  window.addEventListener('resize', () => isBroadcast() && walkPage());
  stage.hidden = !isBroadcast();
  if(isBroadcast()) setTimeout(walkPage, 400);
})();
