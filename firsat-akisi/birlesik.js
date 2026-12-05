// Birleşik yayın — “yönetmen masası”. 31.10'dan beri ana ekran Saat Vitrini (saat.html); Borsa/Futbol bandı altta, Fırsat panosu üstte.
//   &ana=klasik → eski düzen: ana ekran Borsa Akışı (seans) × Futbol Akışı (diğer saatler)
//   Saat vitrini boşsa ya da Fırsat sunucusundaki /api/saat yanıt vermezse kendiliğinden eski düzene düşer.
// OBS'de tek kaynak: http://127.0.0.1:8765/?yayin=1 (Fırsat sunucusu yönetir, ekrana kardeşleri koyar)
//
//   · Hafta içi seans (09:40–18:10)  → ANA YAYIN Borsa Akışı (kendi ekranı, kendi bandı, kendi sesleri)
//                                      canlı büyük maç varsa arada Futbol maç ekranına geçiş; büyük maçta gol olursa hemen o maça
//   · Seans kapalı / hafta sonu      → ANA YAYIN Futbol Akışı
//   · Fırsatlar reklam gibi gömülü:
//       – Stadyum LED panosu: ana yayının üst menü şeridinde dönen marka panoları (hiç durmaz)
//       – Reklam arası: birkaç dakikada bir kısa ara; Fırsat ekranında 2 fırsat (ara sıra vitrin ekranı), sonra ana yayına dönüş
//   · Borsa / Futbol sunucusu düşerse diğerine, ikisi de yoksa Fırsat Akışı tek başına sürer; yayın kararmaz.
//
// Adres ekleri (?yayin=1&…):
//   &birlesik=0        eski tek başına Fırsat yayını
//   &mod=borsa|futbol  saati yok say, ana yayını sabitle (prova)
//   &reklam=150        reklam arası kaç saniyede bir (60–1800, varsayılan 150)
//   &spot=2            reklam arasında kaç fırsat (1–5, varsayılan 2)
//   &macara=240        seansta canlı büyük maç varken kaç saniyede bir maça geçilsin (0 = yalnız golde)
//   &pano=0            LED panosunu kapat
//   &borsa=http://…  &futbol=http://…   sunucu adresleri (varsayılan aynı bilgisayar 8766 / 8767)
// Prova tuşları: r reklam arası · m maça geç · b ana yayını borsa ↔ futbol çevir
(function(){
  const qs = new URLSearchParams(location.search);
  if(qs.get('yayin') !== '1' || qs.get('gorunum') === 'klasik' || qs.get('birlesik') === '0' || qs.has('sahne')) return;
  const root = document.getElementById('mgr'); if(!root) return;

  const host = location.hostname || '127.0.0.1', proto = location.protocol === 'https:' ? 'https:' : 'http:';
  const BASE = {
    borsa:  (qs.get('borsa')  || `${proto}//${host}:8766`).replace(/\/$/, ''),
    futbol: (qs.get('futbol') || `${proto}//${host}:8767`).replace(/\/$/, '')
  };
  const num = (k, def, lo, hi) => { const v = Number(qs.get(k)); return qs.has(k) && !isNaN(v) ? Math.min(hi, Math.max(lo, v)) : def; };
  const FORCED = ['borsa', 'futbol'].includes(qs.get('mod')) ? qs.get('mod') : null;
  let ANA_SAAT = qs.get('ana') !== 'klasik';
  const REKLAM = num('reklam', ANA_SAAT ? 300 : 150, 60, 1800), SPOT = num('spot', 2, 1, 5), MACARA = num('macara', 240, 0, 3600);
  const PANO = qs.get('pano') !== '0';
  // Çerçeve (16.10): üstte 144 px LED pano + altta 144 px BORSA/SKOR bandı — Oyun üstü bantla (?katman=oyun) birebir aynı;
  // Borsa/Futbol ekranı aradaki alana %89 boyutta sığar (hiçbir satır kapanmaz). &cerceve=0 → eski ince pano (menü şeridinde).
  const CERCEVE = PANO && qs.get('cerceve') !== '0';
  // ana yayına geçen ayarlar (mesaj süresi, platform imzası, ses düzeyi)
  const PASS = ['sayfa', 'platform', 'ses'].filter(k => qs.has(k)).map(k => `&${k}=${encodeURIComponent(qs.get(k))}`).join('');

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const two = (n) => String(n).padStart(2, '0');
  const nowS = () => Date.now() / 1000;
  const ist = (t) => { const d = t != null ? new Date(t * 1000) : new Date(); return new Date(d.getTime() + (d.getTimezoneOffset() + 180) * 60000); };
  const hm = (t) => { const d = ist(t); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
  const DAYS = ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'];

  // ───────────── veri (Borsa /api/market · Futbol /api/scores) ─────────────
  const S = { market:null, mOk:0, scores:null, sOk:0, saat:null, saOk:0 };
  async function getJSON(url){ const r = await fetch(url, { cache:'no-store' }); if(!r.ok) throw new Error(r.status); return r.json(); }
  async function loadMarket(){ try { S.market = await getJSON(BASE.borsa + '/api/market'); S.mOk = Date.now(); } catch(e){} renderBand(); }
  async function loadScores(){ try { S.scores = await getJSON(BASE.futbol + '/api/scores'); S.sOk = Date.now(); } catch(e){} renderBand(); detectGoals(); }
  async function loadSaat(){ try { S.saat = await getJSON('/api/saat'); S.saOk = Date.now(); } catch(e){} }
  const fresh = (t) => t && Date.now() - t < 3 * 60 * 1000;
  const up = { borsa: () => fresh(S.mOk) && S.market && (S.market.stocks || []).length > 0,
               futbol: () => fresh(S.sOk) && S.scores && (S.scores.events || []).length > 0,
               saat: () => fresh(S.saOk) && S.saat && (S.saat.items || []).length > 0 };

  // seans: Borsa Akışı sunucusundaki session() ile aynı kural (resmî tatiller hariç)
  function seansAcik(){
    if(fresh(S.mOk) && S.market && S.market.session) return !!S.market.session.open;
    const d = ist(), wd = d.getDay(), m = d.getHours() * 60 + d.getMinutes();
    return wd >= 1 && wd <= 5 && m >= 9 * 60 + 40 && m < 18 * 60 + 10;
  }
  let manual = null;
  const wantMode = () => manual || FORCED || (seansAcik() ? 'borsa' : 'futbol');
  function bandKind(){ const w = wantMode(), o = w === 'borsa' ? 'futbol' : 'borsa'; return up[w]() ? w : up[o]() ? o : null; }
  let saatBozuk = 0;   // saat.html bu tarayıcıda çalışmadıysa (zaman damgası) bir süre eski düzen
  function liveKind(){ return ANA_SAAT && up.saat() && Date.now() - saatBozuk > 10 * 60 * 1000 ? 'saat' : bandKind(); }   // ana ekran
  // Saat vitrini açıldıktan 20 sn sonra hâlâ kart göstermiyorsa (sayfa çalışmadı) ekranda boş "hazırlanıyor" kalmasın: eski düzene dön, 10 dk sonra yeniden dene
  function saatSaglik(f){
    setTimeout(() => {
      if(hostFrame !== f && !(pending && pending.f === f)) return;
      let ok = false, why = '';
      try { const w = f.contentWindow; ok = !!(w.SAAT_VITRIN && w.SAAT_VITRIN.durum().toplam > 0); why = w.SAAT_VITRIN ? 'kart yok' : 'betik çalışmadı'; } catch(e){ why = String(e); }
      if(!ok){ saatBozuk = Date.now(); try { (new Image()).src = '/api/hata?k=birlesik&m=' + encodeURIComponent('saat vitrini açılmadı: ' + why + ' · ' + navigator.userAgent); } catch(e){} }
    }, 20000);
  }

  // Futbol yardımcıları (Futbol Akışı common.js ile aynı)
  const evs = () => (S.scores && S.scores.events) || [];
  const leagues = () => (S.scores && S.scores.leagues) || [];
  const league = (id) => leagues().find(l => l.id === id) || { id, ad:id, kisa:'?', ulke:'', renk:'#36505a', sira:99 };
  const isLive = (e) => e.st === 'in';
  const score = (e) => e.st === 'pre' ? '–' : `${e.h.sc ?? 0}–${e.a.sc ?? 0}`;
  const status = (e) => e.st === 'pre' ? (e.lbl && ['ERT','İPT'].includes(e.lbl) ? e.lbl : hm(e.t)) : (e.lbl || (e.st === 'post' ? 'MS' : 'CANLI'));
  const dayKey = (t) => { const d = ist(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
  const weight = (e) => (e.h.tr || e.a.tr ? 0 : 100) + league(e.lg).sira;
  const BIG = (e) => e.sport !== 'basket' && (e.h.tr || e.a.tr || league(e.lg).ana);
  // Öncelik: dört büyükler (FB, BJK, GS, TS) ve A Milli — liste Futbol sunucusundan (data/takimlar.json → "anlatim")
  const FOCUS = () => (S.scores && S.scores.focus) || ['Fenerbahçe', 'Beşiktaş', 'Galatasaray', 'Trabzonspor', 'Türkiye'];
  const big4Rank = (e) => { const L = FOCUS(); return Math.min(...['h', 'a'].map(k => { const i = L.indexOf(e[k].n); return i < 0 ? 99 : i; })); };
  const BIG4 = (e) => e.sport !== 'basket' && big4Rank(e) < 99;
  const inPlay = (e) => isLive(e) && e.lbl !== 'İY';
  const bigLive = () => evs().filter(e => isLive(e) && BIG(e)).sort((a, b) => (BIG4(b) - BIG4(a)) || big4Rank(a) - big4Rank(b) || (inPlay(b) - inPlay(a)) || weight(a) - weight(b));
  const big4Live = () => bigLive().filter(BIG4);

  // ═════════════ Fırsat ekranının alt bandı (reklam arasında ve yedek modda görünür) ═════════════
  // Ana yayınla aynı bant: seansta BORSA SKORLARI, değilse CANLI SKORLAR; kaynak yoksa Fırsat'ın kendi bandı.
  const ticker = root.querySelector('.m-ticker'), label = ticker.querySelector('.m-tk-label'), track = root.querySelector('#mTrack'), count = root.querySelector('#mCount');
  const FIRSAT_LABEL = label.innerHTML;
  let band = undefined, trackKey = '';
  const NF = [0, 1, 2, 3, 4].map(d => new Intl.NumberFormat('tr-TR', { minimumFractionDigits:d, maximumFractionDigits:d }));
  const price = (p, d) => p == null ? '—' : NF[d ?? (p >= 1 ? 2 : 4)].format(p);
  const mprice = (s) => s.k === 'doviz' ? price(s.p, 4) : s.k === 'hisse' ? price(s.p) : price(s.p, 2);
  const pct = (x) => x == null ? '—' : `${x > 0 ? '+' : x < 0 ? '−' : ''}%${NF[2].format(Math.abs(x))}`;
  const arrow = (x) => x > 0 ? '▲' : x < 0 ? '▼' : '■';
  const dir = (x) => x > 0 ? 'up' : x < 0 ? 'down' : 'flat';
  const MK_NAME = { XU100:'BIST 100', XU050:'BIST 50', XU030:'BIST 30', XBANK:'BIST Banka', USDTRY:'💵 Dolar', EURTRY:'💶 Euro', GBPTRY:'💷 Sterlin', GRAM:'🥇 Gram altın', ONS:'🥇 Ons altın $', GRAMGUMUS:'🥈 Gram gümüş', GUMUS:'🥈 Ons gümüş $', BRENT:'🛢️ Brent $' };
  const bItem = (s) => `<span class="m-tk-item" data-s="${esc(s.s)}"><b>${esc(s.k === 'hisse' ? s.s : (MK_NAME[s.s] || s.n))}</b><span class="v">${mprice(s)}</span><em class="${dir(s.chp)}">${arrow(s.chp)} ${pct(s.chp)}</em></span>`;
  function setTrack(html, pxPerSec, minSecs){
    track.innerHTML = html + html;
    requestAnimationFrame(function hz(){ if(!track.scrollWidth) return setTimeout(hz, 500); track.style.animationDuration = `${Math.max(minSecs, Math.round(track.scrollWidth / 2 / pxPerSec))}s`; });   // gizliyken 0 ölçülmesin
  }
  function bandBorsa(){
    const M = S.market, list = (M.stocks || []).slice().sort((a, b) => a.s.localeCompare(b.s, 'tr'));
    const mk = M.markets || [], x = mk.find(m => m.s === 'XU100'), ses = M.session || {};
    count.innerHTML = x ? `BIST 100 <span>${price(x.p, 2)}</span><em class="${dir(x.chp)}">${arrow(x.chp)} ${pct(x.chp)}</em>` : 'BIST 100 —';
    label.innerHTML = `<i></i><span class="bk-l">BORSA SKORLARI${ses.label ? `<small>${esc(ses.label)}${M.delayMin ? ` · ${M.delayMin} dk gecikmeli` : ''}</small>` : ''}</span>`;
    const key = 'b:' + list.map(s => s.s).join() + '|' + mk.map(s => s.s).join();
    if(key !== trackKey){
      trackKey = key;
      const idx = mk.filter(m => m.k === 'endeks'), fx = mk.filter(m => m.k !== 'endeks');
      let html = `<span class="m-tk-letter bk-ix">📊</span>` + idx.map(bItem).join('');
      if(fx.length) html += `<span class="m-tk-letter bk-fx">₺</span>` + fx.map(bItem).join('');
      let letter = '';
      for(const s of list){ const L = s.s[0]; if(L !== letter){ letter = L; html += `<span class="m-tk-letter">${esc(L)}</span>`; } html += bItem(s); }
      setTrack(html, 75, 60);
    } else {
      const by = Object.fromEntries([...list, ...mk].map(s => [s.s, s]));
      track.querySelectorAll('[data-s]').forEach(el => { const s = by[el.dataset.s]; if(!s) return;
        el.querySelector('.v').textContent = mprice(s); const em = el.querySelector('em'); em.className = dir(s.chp); em.textContent = `${arrow(s.chp)} ${pct(s.chp)}`; });
    }
  }
  function tkStatus(e){
    if(isLive(e)) return `<em class="live"><i></i>${esc(status(e))}</em>`;
    if(e.st === 'post') return `<em class="ms">${esc(status(e))}</em>`;
    return `<em class="pre">${dayKey(e.t) === dayKey(nowS()) ? '' : esc(DAYS[ist(e.t).getDay()]) + ' '}${esc(status(e))}</em>`;
  }
  const fItem = (e) => `<span class="m-tk-item ${isLive(e) ? 'is-live' : ''}" data-e="${esc(e.id)}">${tkStatus(e)}<b>${esc(e.h.n)}</b><span class="v">${score(e)}</span><b>${esc(e.a.n)}</b></span>`;
  function bandFutbol(){
    const t = nowS();
    let w = evs().filter(e => e.t > t - 30 * 3600 && e.t < t + 30 * 3600 && e.lbl !== 'İPT');
    if(w.length < 6) w = evs().filter(e => e.t > t - 4 * 86400 && e.t < t + 5 * 86400);
    if(w.length > 120) w = w.filter(e => isLive(e) || (e.t > t - 6 * 3600 && e.t < t + 12 * 3600));
    const g = {}; w.forEach(e => (g[e.lg] = g[e.lg] || []).push(e));
    const groups = Object.keys(g).sort((a, b) => league(a).sira - league(b).sira).map(lid => [lid, g[lid].sort((a, b) => (isLive(b) - isLive(a)) || a.t - b.t)]);
    const L = evs().filter(isLive), nx = evs().filter(e => e.st === 'pre' && e.t > t).sort((a, b) => a.t - b.t || weight(a) - weight(b))[0];
    count.innerHTML = L.length ? `<i class="dot"></i>${L.length} CANLI` : nx ? `Sıradaki <span>${dayKey(nx.t) === dayKey(t) ? '' : esc(DAYS[ist(nx.t).getDay()])} ${hm(nx.t)}</span>` : '⚽';
    label.innerHTML = `<i></i><span class="bk-l">CANLI SKORLAR<small>${seansAcik() ? 'Seans açık · maçlar sürüyor' : 'Seans kapalı · sahadayız'}</small></span>`;
    if(!groups.length){ track.innerHTML = '<span class="m-tk-item">Önümüzdeki günlerde maç bulunamadı</span>'; trackKey = ''; return; }
    const key = 'f:' + groups.map(([l, gg]) => l + ':' + gg.map(e => e.id).join()).join('|');
    if(key !== trackKey){
      trackKey = key;
      setTrack(groups.map(([lid, gg]) => { const l = league(lid); return `<span class="m-tk-lg" style="--l:${esc(l.renk)}">${esc(l.ulke)} ${esc(l.ad)}</span>` + gg.map(fItem).join(''); }).join(''), 80, 50);
    } else {
      const by = Object.fromEntries(evs().map(e => [e.id, e]));
      track.querySelectorAll('[data-e]').forEach(el => { const e = by[el.dataset.e]; if(!e) return;
        el.querySelector('.v').textContent = score(e); el.querySelector('em').outerHTML = tkStatus(e); el.classList.toggle('is-live', isLive(e)); });
    }
  }
  function renderBand(){
    const m = bandKind();
    if(m !== band){
      band = m; trackKey = '';
      ticker.classList.toggle('bk-borsa', m === 'borsa'); ticker.classList.toggle('bk-futbol', m === 'futbol');
      root.dataset.bant = m || 'firsat';
      if(!m){ label.innerHTML = FIRSAT_LABEL; if(window.FA_MGR) FA_MGR.ticker(); }
    }
    if(band === 'borsa') bandBorsa(); else if(band === 'futbol') bandFutbol();
  }

  // ═════════════ katmanlar ═════════════
  const stage = document.createElement('div'); stage.className = 'bk-stage'; stage.hidden = true;     // ana yayın (Borsa / Futbol)
  const cut = document.createElement('div'); cut.className = 'bk-cut'; cut.hidden = true;             // seansta maça geçiş
  const pano = document.createElement('div'); pano.className = 'bk-pano'; pano.hidden = true;          // stadyum LED panosu
  const wipe = document.createElement('div'); wipe.className = 'bk-wipe'; wipe.hidden = true;          // geçiş perdesi
  const badge = document.createElement('div'); badge.className = 'bk-rk'; badge.hidden = true;     // reklam arası rozeti
  wipe.innerHTML = '<b></b><span></span>';
  root.append(stage, cut, pano, wipe, badge);
  // Çerçeve katmanı: Oyun üstü bandın kendisi (aynı sayfa, şeffaf) — pano ve bant ölçüleri, görünümü, verisi ortak
  let ov = null;
  if(CERCEVE){
    root.classList.add('bk-cerceve');
    const pass = ['borsa', 'futbol', 'sure', 'yerli'].filter(k => qs.has(k)).map(k => `&${k}=${encodeURIComponent(qs.get(k))}`).join('');
    ov = document.createElement('iframe');
    ov.className = 'bk-og'; ov.setAttribute('scrolling', 'no'); ov.setAttribute('tabindex', '-1'); ov.hidden = true;
    // ortadaki anlık ekranlar kapalı (skor / takip / gol): onları yönetmen yapıyor (maça geçiş, GOL perdesi); panoda maç kartı açık
    ov.src = `${location.pathname}?katman=oyun&skor=0&takip=0&gol=0&mac=1${FORCED ? '&mod=' + FORCED : ''}${pass}`;
    root.appendChild(ov);
  }
  function hidePano(){ pano.hidden = true; if(ov) ov.hidden = true; }

  // Geçiş perdesi: ekranı kapatır, kapalıyken (≈0,6 sn) altını değiştirir, sonra açılır.
  const WIPE = { borsa:'#1f8a70', futbol:'#c3271c', reklam:'#e8601c', mac:'#c3271c' };
  let wipeT = [];
  function curtain(kind, head, sub, swap, sure){   // sure: perdenin toplam süresi (ms); verilmezse 1,5 sn geçiş perdesi
    wipeT.forEach(clearTimeout); wipeT = [];
    const uzun = sure && sure > 1550;
    wipe.classList.toggle('uzun', !!uzun); wipe.style.setProperty('--wd', (uzun ? sure : 1500) + 'ms');
    wipe.style.setProperty('--w1', WIPE[kind] || '#173b40');
    wipe.querySelector('b').textContent = head; wipe.querySelector('span').textContent = sub;
    wipe.hidden = false; wipe.classList.remove('go'); void wipe.offsetWidth; wipe.classList.add('go');
    wipeT.push(setTimeout(() => { try { swap && swap(); } catch(e){ console.error(e); } }, 650));
    wipeT.push(setTimeout(() => { wipe.hidden = true; wipe.classList.remove('go', 'uzun'); }, (uzun ? sure : 1500) + 50));
  }

  // ───────────── ana yayın (kalıcı iframe; yalnız kaynak değişince yeniden yüklenir) ─────────────
  let hostK = null, hostFrame = null, pending = null;
  let view = 'firsat';          // 'host' · 'reklam' · 'mac' · 'firsat' (yedek)
  function frame(url){
    const f = document.createElement('iframe');
    f.className = 'bk-frame'; f.setAttribute('scrolling', 'no'); f.setAttribute('tabindex', '-1'); f.setAttribute('allow', 'autoplay');
    f.src = url; return f;
  }
  const FIRSATDK = [15, 20, 30, 60].includes(Number(qs.get('firsatdk'))) ? Number(qs.get('firsatdk')) : 60;
  const hostURL = (k) => k === 'saat' ? `/saat.html?yayin=1&firsatdk=${FIRSATDK}${qs.has('saatsure') ? '&sure=' + encodeURIComponent(qs.get('saatsure')) : ''}`
                                       : `${BASE[k]}/?yayin=1&cerceve=0${PASS}`;   // kardeşin kendi çerçevesi kapalı: büyük pano/bandı burada yönetmen koyar
  const HOST_LBL = {
    borsa:  ['📈 BORSA AKIŞI', 'Seans açık · piyasalara bağlanıyoruz'],
    futbol: ['⚽ FUTBOL AKIŞI', 'Seans kapalı · sahalara bağlanıyoruz'],
    saat:   ['⌚ SAAT VİTRİNİ', 'Kol saatleri · güncel fiyatlar']
  };
  function setHost(k){
    if(!k){   // iki kaynak da yok → Fırsat Akışı tek başına
      if(hostFrame){ hostFrame.remove(); hostFrame = null; } hostK = null; pending = null;
      stage.hidden = true; cut.hidden = true; cut.innerHTML = ''; hidePano();
      view = 'firsat'; root.classList.remove('bk-on'); FA_MGR.resume(); return;
    }
    if(pending && pending.k === k) return;
    if(pending) pending.f.remove();
    const f = frame(hostURL(k)); f.classList.add('bk-wait'); if(k === 'saat'){ f.classList.add('bk-saat'); saatSaglik(f); }
    const it = pending = { k, f, loaded:false, at:Date.now() };
    f.addEventListener('load', () => { it.loaded = true; });
    stage.appendChild(f); stage.hidden = false;
  }
  function promote(){   // yeni ana yayın yüklendiyse perdeyle öne al
    const it = pending; if(!it || !it.loaded || Date.now() - it.at < 3000) return;
    pending = null;
    const first = hostK === null && view === 'firsat';
    const swap = () => {
      if(hostFrame) hostFrame.remove();
      hostFrame = it.f; hostFrame.classList.remove('bk-wait'); hostK = it.k;
      if(view !== 'reklam'){ goHost(); }
    };
    if(first && !booted){ swap(); return; }
    const [h, s] = HOST_LBL[it.k];
    curtain(it.k, it.k === 'borsa' && seansAcik() ? '🔔 SEANS AÇILDI' : !seansAcik() && it.k === 'futbol' && hostK === 'borsa' ? '🔔 SEANS KAPANDI' : h,
            it.k === 'borsa' && seansAcik() ? 'Borsa Akışı · piyasalar ana yayında' : it.k === 'futbol' && hostK === 'borsa' ? 'Futbol Akışı · sahalara dönüyoruz' : s, swap);
  }
  let hostSecs = 0, cutSecs = 0, booted = false;
  function goHost(){
    view = 'host'; hostSecs = 0;
    stage.hidden = false; stage.classList.remove('off'); cut.hidden = true; cut.innerHTML = '';
    root.classList.add('bk-on'); FA_MGR.pause(); showPano();
  }

  // ───────────── reklam arası ─────────────
  let breakNo = 0, spotsLeft = 0, spotT = null, breakEnd = 0, badgeT = null;
  function renderBadge(){
    if(view !== 'reklam' || !hostK){ badge.hidden = true; clearInterval(badgeT); return; }
    const left = Math.max(0, Math.ceil((breakEnd - Date.now()) / 1000));
    const half = hostK === 'futbol' && big4Live().length && !big4Live().some(inPlay);
    badge.innerHTML = `<b>📺 REKLAM ARASI</b><span>${half ? '⚽ ikinci yarıya' : hostK === 'futbol' ? '⚽ maçlara' : hostK === 'saat' ? '⌚ vitrine' : '📈 piyasalara'} <i>${left} sn</i></span>`;
    badge.hidden = false;
  }
  const BACK = { borsa:['📈 PİYASALARA DÖNÜYORUZ', 'Borsa Akışı'], futbol:['⚽ MAÇLARA DÖNÜYORUZ', 'Futbol Akışı'], saat:['⌚ VİTRİNE DÖNÜYORUZ', 'Saat Vitrini'] };
  // Maça geçiş yalnız Borsa ana ekranındayken. Saat vitrininde maça geçilmez (31.10): skorlar altta akıyor, golde yalnız kısa GOL perdesi
  const GOL_SURE = num('golsure', 4, 2, 10) * 1000;   // saat vitrininde GOL perdesi ekranda kalma süresi (31.10: 4 sn; okunaklı ekran ≈3 sn)
  const CUTHOST = () => hostK === 'borsa' || (hostK === 'saat' && qs.get('macagec') === '1');
  function startBreak(n){
    if(view !== 'host' || !hostK) return;
    breakNo++; spotsLeft = n || SPOT;
    curtain('reklam', '📺 REKLAM ARASI', 'Fırsat Akışı · günün kampanyaları', () => {
      view = 'reklam'; stage.classList.add('off'); hidePano(); root.classList.remove('bk-on');
      nextSpot(true);
    });
  }
  function nextSpot(first){
    clearTimeout(spotT);
    if(view !== 'reklam') return;
    if(spotsLeft-- <= 0) return endBreak();
    // her 3. reklam arasının ilk spotu Fırsat vitrin ekranı (Yerli Vitrin, Fırsat Ligi, Genel Bakış…)
    let secs = first && breakNo % 3 === 0 ? FA_MGR.showcase() : 0;
    if(!secs) secs = FA_MGR.spot();
    if(first){ breakEnd = Date.now() + (secs + spotsLeft * (FA_MGR.secs ? FA_MGR.secs() : secs)) * 1000; clearInterval(badgeT); badgeT = setInterval(renderBadge, 1000); renderBadge(); }
    spotT = setTimeout(() => nextSpot(false), secs * 1000);
  }
  function endBreak(){
    clearTimeout(spotT);
    if(view !== 'reklam') return;
    badge.hidden = true; clearInterval(badgeT);
    if(!hostK){ view = 'firsat'; FA_MGR.resume(); return; }
    const [h, s] = BACK[hostK];
    curtain(hostK, h, s, goHost);
  }

  // ───────────── seansta maça geçiş ─────────────
  let cutT = null, cutPending = null;
  function startCut(e, why){
    if(!up.futbol() || !CUTHOST() || view !== 'host' || cutPending) return;
    const target = e || bigLive().filter(inPlay)[0]; if(!target) return;
    const f = frame(`${BASE.futbol}/?yayin=1&sahne=mac&mac=${encodeURIComponent(target.id)}&cerceve=0&sayfa=60${PASS.replace(/&sayfa=[^&]*/, '')}`);
    f.classList.add('bk-wait');
    const it = cutPending = { f, e:target, why, loaded:false, at:Date.now() };
    f.addEventListener('load', () => { it.loaded = true; });
    cut.innerHTML = ''; cut.appendChild(f); cut.hidden = false;
    const go = () => {
      if(cutPending !== it) return;
      if(view !== 'host'){ cutPending = null; cut.hidden = true; cut.innerHTML = ''; return; }
      if(!it.loaded || Date.now() - it.at < 2500){ if(Date.now() - it.at > 15000){ cutPending = null; cut.hidden = true; cut.innerHTML = ''; return; } return setTimeout(go, 400); }
      const t = it.e, l = league(t.lg);
      curtain('mac', it.why === 'gol' ? `⚽ GOOOL! · ${score(t)}` : it.why === 'maconu' ? `⚽ MAÇ ÖNÜ · ${hm(t.t)}` : '⚽ CANLI MAÇ', `${l.ulke} ${l.ad} · ${t.h.n} – ${t.a.n} · ${status(t)}`, () => {
        cutPending = null; view = 'mac'; f.classList.remove('bk-wait');
        clearTimeout(cutT); cutT = setTimeout(endCut, 22000);
      });
    };
    go();
  }
  function endCut(){
    clearTimeout(cutT);
    if(view !== 'mac') return;
    cutSecs = 0;
    const [h, s] = BACK[hostK] || BACK.borsa;
    curtain(hostK === 'saat' ? 'reklam' : 'borsa', h, s, () => { view = 'host'; cut.hidden = true; cut.innerHTML = ''; });
  }

  // ───────────── gol: seansta maça geç · reklam arasında maça dön · Fırsat ekranında flaş ─────────────
  const prev = {}; let primed = false, lastGoalCut = 0;
  function detectGoals(){
    const first = !primed; if(evs().length) primed = true;
    for(const e of evs()){
      if(e.sport === 'basket') continue;
      const k = `${e.h.sc ?? 0}-${e.a.sc ?? 0}`, was = prev[e.id]; prev[e.id] = k;
      if(first || was == null || e.st === 'pre' || was === k || nowS() - e.t > 4 * 3600 || !BIG(e)) continue;
      const [ph] = was.split('-').map(Number), side = (e.h.sc ?? 0) > ph ? 'h' : 'a', l = league(e.lg);
      if(view === 'host' && hostK === 'saat' && !CUTHOST()){   // vitrin ekranda kalır; perde üstünden geçer (≈1,5 sn)
        if(BIG4(e) || Date.now() - lastGoalCut > 60000){ lastGoalCut = Date.now(); curtain('mac', `⚽ GOOOL! · ${e[side].n}`, `${l.ulke} ${l.ad} · ${e.h.n} ${score(e)} ${e.a.n} · ${status(e)}`, null, GOL_SURE); }
      }
      else if(view === 'host' && CUTHOST() && (BIG4(e) || Date.now() - lastGoalCut > 60000)){ lastGoalCut = Date.now(); startCut(e, 'gol'); }   // dört büyüklerin golünde hiç bekleme yok
      else if(view === 'reklam' && hostK === 'futbol'){ spotsLeft = 0; endBreak(); }   // maç bekletilmez
      else if(view === 'reklam' || view === 'firsat'){ flash('⚽', `GOOOL! · ${e[side].n}`, `${l.ulke} ${l.ad} · ${e.h.n} ${score(e)} ${e.a.n} · ${status(e)}`, 'gol'); }
    }
  }
  function flash(ic, head, text, kind){ if(window.FA_MGR && FA_MGR.flash){ FA_MGR.flash(ic, head, text, kind); try { SES.flas(); } catch(e){} } }

  // ───────────── Fırsat sesleri yalnız Fırsat ekranı görünürken ─────────────
  // (ana yayının kendi sesleri — seans zili, gol kornası, düdük — kendi sayfasından gelir)
  const SES = {};
  if(window.FA_SES) for(const k of Object.keys(FA_SES)){
    if(typeof FA_SES[k] !== 'function') continue;
    const orig = FA_SES[k]; SES[k] = orig;
    FA_SES[k] = function(){ if(view === 'host' || view === 'mac') return; return orig.apply(this, arguments); };
  }

  // ═════════════ stadyum LED panosu ═════════════
  // Ana yayının üst menü şeridi (1560×62) saha kenarı reklam panosuna döner: tek geniş pano, 6 sn'de bir döner.
  const FACE = (window.PARS_SVG || '').replace('viewBox="0 0 200 150"', 'viewBox="104 2 78 80"');
  const CAT_COLOR = { 'Market':'#1f8a70','Teknoloji':'#3d6fd8','Giyim':'#c2417a','Spor':'#e8601c','Taraftar':'#0b2b6b','Oyun':'#6a3fc1','Eğlence':'#b5367a','Ev & Yaşam':'#a2672b','Beyaz Eşya':'#47708a','Kişisel Bakım':'#d0517a','Hobi & Oyuncak':'#e3a21a','Çocuk':'#f08a24','Anne & Bebek':'#e57aa0','Seyahat':'#1f8fb3','Oto & Mobilite':'#555d66','Banka':'#2c4a63','Akaryakıt':'#8a4b1f','Yemek':'#d9481c','Pazaryeri':'#7a4fd1','Evcil Hayvan':'#7d9a2e','Takı & Aksesuar':'#9b7b2a' };
  let panoQ = [], panoAt = 0, panoT = null;
  function panoList(){
    const ds = (window.FA_MGR && FA_MGR.deals()) || [];
    const ok = ds.filter(d => d.store && d.offer && (typeof offerText !== 'function' || offerText(d) !== 'KAMPANYA'));
    // önce son günler ve yeniler, sonra yerli, sonra diğerleri — mağaza tekrarını azalt
    const score2 = (d) => { const n = typeof daysLeft === 'function' ? daysLeft(d) : null; return (n !== null && n <= 1 ? 4 : 0) + (typeof isFresh === 'function' && isFresh(d) ? 3 : 0) + (typeof isYerli === 'function' && isYerli(d) ? 2 : 0); };
    const seen = new Set();
    return ok.slice().sort((a, b) => score2(b) - score2(a)).filter(d => { const k = brand(d); if(seen.has(k)) return false; seen.add(k); return true; }).slice(0, 30);
  }
  const brand = (d) => (typeof merchantKey === 'function' ? merchantKey(d.store) : d.store).replace(/\s+×\s.*$/, '');
  function boardHTML(d){
    const n = typeof daysLeft === 'function' ? daysLeft(d) : null;
    const tag = n === 0 ? '<em class="hot">SON GÜN</em>' : n === 1 ? '<em class="hot">YARIN BİTİYOR</em>' : (typeof isFresh === 'function' && isFresh(d)) ? '<em class="new">YENİ</em>' : '';
    const y = typeof isYerli === 'function' && isYerli(d) ? '🇹🇷 ' : '';
    const off = typeof offerText === 'function' ? offerText(d) : d.offer;
    return `<div class="bp-b" style="--c:${CAT_COLOR[d.category] || '#173b40'}"><span class="bp-br">${d.emoji || '🛍️'} ${esc(y + brand(d))}</span><span class="bp-of">${esc(off)}</span>${tag}</div>`;
  }
  function renderPano(){
    pano.innerHTML = `<div class="bp-own"><span class="bp-face">${FACE}</span><span>FIRSAT<br>AKIŞI</span></div>` +
      [0].map(i => `<div class="bp-slot" data-i="${i}"><div class="bp-card"></div></div>`).join('') + `<div class="bp-mac" hidden></div>`;
    renderMatchCorner();
    rotatePano(true);
  }
  function rotatePano(first){
    clearTimeout(panoT);
    if(!panoQ.length || panoAt >= panoQ.length){ panoQ = panoList(); panoAt = 0; }
    if(!panoQ.length){ pano.hidden = true; return; }
    pano.querySelectorAll('.bp-slot').forEach((slot, i) => {
      const d = panoQ[(panoAt + i) % panoQ.length];
      const go = () => {
        const card = slot.querySelector('.bp-card');
        card.classList.remove('flip'); void card.offsetWidth;
        card.innerHTML = boardHTML(d); card.classList.add('flip');
      };
      if(first) go(); else setTimeout(go, i * 450);   // panolar sırayla döner, saha kenarı gibi
    });
    panoAt += 1;
    panoT = setTimeout(() => rotatePano(false), 6000);   // tek geniş pano, 6 sn'de bir döner (okunaklılık için iki küçük pano yerine)
  }
  // ───── maç köşesi: dört büyüklerin (FB, BJK, GS, TS, A Milli) sıradaki maçı · canlıysa skor ─────
  // Seans boyunca ekranda Borsa var; başlamamış büyük maçlar başka hiçbir yerde görünmüyordu (14.10 Aston Villa–Fenerbahçe).
  const DAYS_LONG = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  function nextBig4(){
    const live = big4Live()[0]; if(live) return live;
    const t = nowS();
    return evs().filter(e => e.st === 'pre' && BIG4(e) && e.t > t && e.t - t < 36 * 3600 && !['ERT', 'İPT'].includes(e.lbl))
      .sort((a, b) => a.t - b.t || big4Rank(a) - big4Rank(b))[0];
  }
  const lum = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if(!m) return .3; const n = parseInt(m[1], 16);
    return [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0); };
  const kit = (t) => `<span class="bp-k" style="--a:${esc(t.c1 || '#36505a')};--b:${esc(t.c2 || '#fff')};--i:${lum(t.c1) > .45 ? '#10181a' : '#fff'}">${esc(t.ab || t.n.slice(0, 3).toUpperCase())}</span>`;
  function whenLabel(t){
    const d = ist(t), n = ist(), k = dayKey(t);
    if(k === dayKey(nowS())) return d.getHours() >= 17 ? 'Bu akşam' : 'Bugün';
    if(k === dayKey(nowS() + 86400)) return 'Yarın';
    return DAYS_LONG[d.getDay()];
  }
  function cd(t){ const s = Math.max(0, Math.round(t - nowS())), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return `${h ? h + ':' : ''}${two(m)}:${two(x)}`; }
  function renderMatchCorner(){
    const el = pano.querySelector('.bp-mac'); if(!el) return;
    const e = nextBig4();
    if(!e){ el.hidden = true; return; }
    const l = league(e.lg);
    el.innerHTML = isLive(e)
      ? `<em class="lv"><i></i>${esc(status(e))}</em>${kit(e.h)}<b class="sc">${score(e)}</b>${kit(e.a)}<small>${esc(l.kisa)}</small>`
      : `<span class="wh">⚽ ${esc(whenLabel(e.t))} <b>${hm(e.t)}</b> · ${esc(l.kisa)}</span>${kit(e.h)}<b class="v">v</b>${kit(e.a)}${e.t - nowS() < 24 * 3600 ? `<span class="cd">⏳ ${cd(e.t)}</span>` : ''}`;
    el.classList.toggle('is-live', isLive(e));
    el.hidden = false;
  }
  setInterval(() => { if(!pano.hidden) renderMatchCorner(); }, 1000);

  function showPano(){
    if(!PANO) return;
    if(ov){ ov.hidden = false; return; }     // çerçeve modu: büyük pano + büyük bant (oyun.js)
    if(!pano.firstChild) renderPano();
    pano.hidden = false;
  }

  // ═════════════ saat · kaynak denetimi ═════════════
  const preDone = new Set();
  function everySecond(){
    const k = liveKind();
    if(k !== hostK && !(pending && pending.k === k)) setHost(k);
    promote();
    if(view === 'host'){
      hostSecs++; cutSecs++;
      const b4 = big4Live(), b4Play = b4.some(inPlay), b4Half = b4.length && !b4Play;
      // Dört büyükler sahadayken (Futbol ana yayında) reklam arası maçın ortasında girmez: devre arasına kayar (televizyondaki gibi), devre arası biraz uzun
      // Saatin Fırsatı (saat başı, 45 sn) reklam arasına ya da periyodik maç geçişine denk gelmesin: 2 dk önce / 1 dk sonra tutulur
      const dk = (() => { const d = ist(); return (d.getHours() * 60 + d.getMinutes()) % FIRSATDK; })();
      const hotHold = hostK === 'saat' && (dk >= FIRSATDK - 2 || dk === 0);
      const holdAds = (hostK === 'futbol' && b4Play) || hotHold;
      // Saat vitrininde reklam arası yok (31.10, Emre): fırsatlar zaten üstteki LED panoda; ancak &reklam= verilirse açılır
      if(hostSecs >= REKLAM && !holdAds && (hostK !== 'saat' || qs.has('reklam'))) startBreak(b4Half ? SPOT + 1 : SPOT);
      // Seansta dört büyükler oynuyorsa maça 2 dakikada bir, diğer büyük maçlarda &macara (4 dk) bir geçilir
      else if(CUTHOST() && !hotHold && MACARA > 0 && cutSecs >= (b4Play ? Math.min(MACARA, 120) : MACARA) && bigLive().some(inPlay)) { cutSecs = 0; startCut(null, 'periyot'); }
      // Seansta dört büyüklerin maçı başlamak üzereyse (10 dk kala) bir kez maç önü ekranına geçilir: kadrolar, maç bilgisi
      else if(CUTHOST() && up.futbol()){
        const pre = evs().find(e => e.st === 'pre' && BIG4(e) && e.t - nowS() < 600 && e.t - nowS() > 60 && !preDone.has(e.id));
        if(pre){ preDone.add(pre.id); cutSecs = 0; startCut(pre, 'maconu'); }
      }
    }
  }
  window.FA_BIRLESIK = { tani: () => ({ ana: ANA_SAAT ? 'saat' : 'klasik', saat: (S.saat && (S.saat.items || []).length) || 0, hostK, view, hostSecs, cutSecs, buyukler: big4Live().map(e => `${e.h.n}–${e.a.n} ${e.lbl}${inPlay(e) ? '' : ' (devre arası)'}`) }), owns: () => !!band, hostOn: () => view === 'host' || view === 'mac', view: () => view, state:S,
    // 6 saatlik bellek tazelemesi için sakin an: reklam arası / maç geçişi / ana yayında canlı büyük maç yokken
    calm: () => view !== 'reklam' && view !== 'mac' && !wipe.classList.contains('go') && !(hostK === 'futbol' && bigLive().length) };

  loadMarket(); loadScores(); loadSaat();
  setInterval(loadSaat, 60000);
  setInterval(loadMarket, 60000);
  setInterval(loadScores, 15000);
  setInterval(everySecond, 1000);
  setTimeout(() => { booted = true; }, 15000);   // açılışta ilk ana yayın perdesiz gelir
  addEventListener('keydown', (e) => {
    if(e.key === 'r'){ startBreak(); }
    if(e.key === 'm'){ if(view === 'host' && CUTHOST()) startCut(null, 'periyot'); }
    if(e.key === 's'){ ANA_SAAT = !ANA_SAAT; }
    if(e.key === 'g'){ const t = big4Live()[0] || bigLive()[0]; curtain('mac', `⚽ GOOOL! · ${t ? t.h.n : 'Prova'}`, t ? `${league(t.lg).ulke} ${league(t.lg).ad} · ${t.h.n} ${score(t)} ${t.a.n} · ${status(t)}` : 'GOL perdesi provası', null, GOL_SURE); }   // prova   // ana ekran: saat vitrini ↔ borsa/futbol
    if(e.key === 'b'){ manual = wantMode() === 'borsa' ? 'futbol' : 'borsa'; }
  });
})();
