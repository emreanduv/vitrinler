/* Fırsat Akışı — arayüz mantığı
 * Seçilmiş kayıtlar deals.js'ten, canlı başlıklar yerel servisten (/api/deals) gelir.
 * Tarihler her açılışta bugüne göre yeniden hesaplanır: biten kampanya kendiliğinden düşer,
 * “son 3 gün” gibi etiketler elle yazılmaz.
 */
const deals = (window.FIRSAT_DEALS || []).filter(d => !d.paused);
deals.forEach(d => { if(typeof saneOffer === 'function') d.offer = saneOffer(d.offer); });
const $ = (selector) => document.querySelector(selector);
const PAGE_SIZE = 2; // yayın modunda sayfa başına dev kutu (2 adet, alt alta)
const GENERIC_OFFER = /FIRSAT\s*·\s*KOŞULLARI AÇ/i;
// Güvenlik ağı: %91 ve üstü “indirim” (çoğu zaman “%100 pamuk” gibi ürün özelliği) yayına çıkmaz; genel ifade gösterilir.
function saneOffer(offer){
  const o = String(offer || ''); const m = o.match(/%\s?(\d{1,3})/);
  if(m && +m[1] > 90 && !/bedava|ücretsiz|hediye/i.test(o)) return 'Seçili ürünlerde fırsat';
  if(/%\s?\d{1,3}\s*(pamuk|koton|cotton|keten|yün|ipek|organik|yerli|deri|doğal|garanti|memnuniyet)/i.test(o)) return 'Seçili ürünlerde fırsat';
  return o;
}

// ───── Türkçe ek uyumu: “n11’de”, “A101’de”, “Nike’ta”, “%40’a”, “%50’si” ─────
// Ek, adın yazılışına değil okunuşuna göre seçilir: sayılar okunuşuyla, yabancı markalar Türkçe söylenişiyle.
const TR_SPOKEN = { 'toyzz shop':'şop','bitmeden al shop':'şop','ikea':'ikea','mediamarkt':'markt','nike':'nayk','adidas':'adidas','puma':'puma','steam':'stim','epic games':'geyms',
  'geforce now':'nau','geforce now · game+':'nau','watsons':'vatsıns','sephora':'sefora','decathlon':'dekatlon','rossmann':'rosman','shell':'şel','converse':'konvörs','levi’s':'livays',"levi's":'livays',
  'new balance':'belıns','columbia':'kolambiya','lacoste':'lakost','vans':'vens','dockers':'dakırs','tchibo':'çibo','domino’s':'dominos',"domino's":'dominos','superstep':'süpırstep',
  'lc waikiki':'vaykiki','carrefoursa':'sa','english home':'hom','happy center':'sentır','hakmar express':'ekspres','paribu cineverse':'sinevörs','worldcard':'kart','biletix':'biletiks',
  'gs store':'stor','puhutv':'tivi','world':'vörld','casper':'kaspır','enza home':'hom','english home':'hom','ecrou':'ekru','miniso':'miniso','pandora':'pandora','amazon':'amazon','tedi':'tedi','hummel':'hummel','flormar':'flormar' };
const TR_LETTER = { a:'a',b:'be',c:'ce',ç:'çe',d:'de',e:'e',f:'ef',g:'ge',ğ:'yumuşak ge',h:'he',ı:'ı',i:'i',j:'je',k:'ka',l:'le',m:'me',n:'ne',o:'o',ö:'ö',p:'pe',q:'kü',r:'re',s:'se',ş:'şe',t:'te',u:'u',ü:'ü',v:'ve',w:'ve',x:'iks',y:'ye',z:'ze' };
function trNumberTail(n){
  n = Math.abs(Math.round(n));
  if(n === 0) return 'sıfır';
  const ones = ['','bir','iki','üç','dört','beş','altı','yedi','sekiz','dokuz'], tens = ['','on','yirmi','otuz','kırk','elli','altmış','yetmiş','seksen','doksan'];
  if(n % 10) return ones[n % 10];
  if(n % 100) return tens[(n % 100) / 10];
  if(n % 1000) return 'yüz';
  if(n % 1e6) return 'bin';
  return 'milyon';
}
function trSpoken(word){
  const w = String(word).trim().replace(/[’'.,:;!?)\]]+$/, '');
  const key = w.toLocaleLowerCase('tr-TR');
  if(TR_SPOKEN[key]) return TR_SPOKEN[key];
  const tok = (w.match(/[\d.,:]*\d$/) || [''])[0];
  if(tok){
    const time = tok.match(/^(\d{1,2})[.:](\d{2})$/);          // 18.00 → on sekiz, 18.30 → otuz
    if(time) return trNumberTail(+time[2] ? +time[2] : +time[1]);
    const intPart = tok.split(',')[0].replace(/\./g, '');     // 2.000 → 2000 → bin
    return trNumberTail(+intPart);
  }
  const last = w.split(/[\s\-]+/).pop();
  if(/^[A-ZÇĞİÖŞÜ]{2,5}$/.test(last) && !/[AEIİOÖUÜ]/.test(last)) return TR_LETTER[last.slice(-1).toLocaleLowerCase('tr-TR')] || last;
  return last.toLocaleLowerCase('tr-TR');
}
function trEk(word, kind){
  const s = trSpoken(word);
  const v = (s.match(/[aeıioöuü](?=[^aeıioöuü]*$)/) || ['a'])[0];
  const front = 'eiöü'.includes(v), endsVowel = /[aeıioöuü]$/.test(s), hard = /[çfhkpsşt]$/.test(s);
  const i4 = { a:'ı', ı:'ı', e:'i', i:'i', o:'u', u:'u', ö:'ü', ü:'ü' }[v];
  const ae = front ? 'e' : 'a';
  // “Türk Hava Yolları’nda”, “Kartal Yuvası’nda”: iyelik ekli ad tamlamalarında araya “n” girer.
  const compound = /\s/.test(String(word).trim()) && (/(s[ıiuü]|l[ae]r[ıi])$/.test(s) || /^(festivali|merkezi|evi|pazarı|çarşısı|kulübü|tiyatrosu)$/.test(s));
  const sfx = compound
    ? { loc: 'nd' + ae, abl: 'nd' + ae + 'n', dat: 'n' + ae, poss: '', acc: 'n' + i4 }[kind] || ''
    : { loc: (hard ? 't' : 'd') + ae, abl: (hard ? 't' : 'd') + ae + 'n', dat: (endsVowel ? 'y' : '') + ae, poss: (endsVowel ? 's' : '') + i4, acc: (endsVowel ? 'y' : '') + i4 }[kind] || '';
  return `${word}’${sfx}`;
}
// Canlı başlık güvenlik ağı (sunucuyla aynı kurallar): bozuk afiş yazıları elenir, teklif metni toparlanır.
const ORPHAN_SUFFIX = /(?:^|\s)['’][a-zçğıöşü]{1,4}(?=[\s.,!]|$)/i;
const REPEATED_SUFFIX = /['’]([a-zçğıöşü]{1,4})\b.*['’]\1\b.*['’]\1\b/i;
const garbledTitle = (t) => ORPHAN_SUFFIX.test(t || '') || REPEATED_SUFFIX.test(t || '');
function niceOffer(o){
  const low = { 'İNDİRİM':'indirim','İndirim':'indirim','HEDİYE':'hediye','Hediye':'hediye','BEDAVA':'bedava','Bedava':'bedava','VARAN':'varan','Varan':'varan' };
  let t = String(o || '').replace(/(^|\s)(İNDİRİM|İndirim|HEDİYE|Hediye|BEDAVA|Bedava|VARAN|Varan)(?=\s|$)/g, (m, sp, w) => sp + low[w]);
  if(!/(?:^|\s)(?:al|alana|öde)\s+\d{1,3}$/i.test(t)) t = t.replace(/(?<![%\d.,])\s+\d{1,3}$/, '');
  return t.replace(/\s+(?:ve|ile|için)$/i, '').trim();
}

function offerText(item){ return GENERIC_OFFER.test(item.offer || '') ? 'KAMPANYA' : item.offer; }
const DAY = 864e5;
const CARD_PROGRAMS = [
  { id:'Bonus', bank:'Garanti BBVA', mark:'B' },
  { id:'Maximum', bank:'İş Bankası', mark:'M' },
  { id:'World', bank:'Yapı Kredi', mark:'W' },
  { id:'Axess', bank:'Akbank', mark:'A' },
  { id:'Bankkart', bank:'Ziraat Bankası', mark:'Z' },
  { id:'Paraf', bank:'Halkbank', mark:'P' },
  { id:'VakıfBank', bank:'VakıfBank', mark:'V' }
];
/* ───── Yerli markalar ───── */
const YERLI = (window.YERLI_MARKALAR || []).flatMap(g => g.brands.filter(b => b && b.n).map(b => ({ ...b, cat:g.cat, icon:g.icon })));
const trLower = (s) => String(s || '').toLocaleLowerCase('tr-TR');
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for(const b of YERLI){
  const names = [b.n, ...(b.a || [])].map(trLower).sort((x,y) => y.length - x.length);
  b.re = new RegExp(`(^|[^\\p{L}\\p{N}])(${names.map(escRe).join('|')})(?=$|[^\\p{L}\\p{N}])`, 'u');
}
const CARD_TO_BANK = { Maximum:'Türkiye İş Bankası', World:'Yapı Kredi', Axess:'Akbank', Bankkart:'Ziraat Bankası', Paraf:'Halkbank', VakıfBank:'VakıfBank' };
const yerliCache = new Map();
function yerliBrands(item){
  const key = item.id + '|' + item.store;
  if(yerliCache.has(key)) return yerliCache.get(key);
  const store = trLower(item.store), title = trLower(item.title);
  const viaCard = new Set((item.cards || []).map(c => CARD_TO_BANK[c]).filter(Boolean));
  const found = YERLI.filter(b => !b.off && (viaCard.has(b.n) || b.re.test(store) || (b.t && b.re.test(title))));
  yerliCache.set(key, found); return found;
}
const isYerli = (item) => yerliBrands(item).length > 0;
// 🌍 Yabancı menşeli markalar: yalnız mağaza adında ve bilinen markalar. Ortaklık/karışık sahiplikte (CarrefourSA, Garanti BBVA, Yemeksepeti…) işaret konmaz.
const YABANCI = ['MediaMarkt','Watsons','Shell','Amazon','IKEA','Tchibo','Decathlon','Nike','adidas','Sephora','Rossmann',"Domino's",'Domino’s','Miniso','Pandora','Steam','GeForce NOW','Epic Games','Dockers','Converse','Levi’s',"Levi's",'New Balance','PUMA','Columbia','Lacoste','Vans','Hummel','Metro','TEDi'];
const YABANCI_RE = new RegExp(`(^|[^\\p{L}\\p{N}])(${YABANCI.map(n=>escRe(trLower(n))).join('|')})(?=$|[^\\p{L}\\p{N}])`, 'u');
const isYabanci = (item) => !isYerli(item) && YABANCI_RE.test(trLower(item.store));
const originBadge = (item) => isYerli(item) ? '🇹🇷 ' : isYabanci(item) ? '🌍 ' : '';
let brandFilter = null;
/* ───── Boykot listeleri (üçüncü taraf; doğrulanmaz, yalnız kaynak gösterilir) ───── */
const BOYKOT_TITLE_STOP = new Set(['clear','simple','prima','flora','damla','monster','champion','diesel','linens','derby','sting','magnum','bounty','halls','maestro','colorado','windsor','threads','moovit','twitter','remax','coffy','bizim','regal','glade','lider']);
const BOYKOT = (window.BOYKOT_KAYNAKLARI || []).flatMap(src => [...new Set(src.brands)].map(n => {
  const l = trLower(n);
  return { n, src, title: l.replace(/[^\p{L}\p{N}]/gu,'').length >= 5 && !BOYKOT_TITLE_STOP.has(l),
    re: new RegExp(`(^|[^\\p{L}\\p{N}])${l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^\\p{L}\\p{N}])`, 'u') };
}));
const boykotCache = new Map();
function boykotHits(item){
  const key = item.id + '|' + item.store;
  if(boykotCache.has(key)) return boykotCache.get(key);
  const store = trLower(item.store), title = trLower(item.title);
  const hits = [];
  for(const b of BOYKOT){ if(b.re.test(store) || (b.title && b.re.test(title))){ if(!hits.some(h => h.src.id === b.src.id && h.n === b.n)) hits.push(b); } }
  boykotCache.set(key, hits); return hits;
}
const BOYKOT_MODE = new URLSearchParams(location.search).get('boykot'); // gizle | goster | null
const QUICK_FILTERS = [
  { id:'noboykot', label:'🚫 Boykot listesindekileri gizle', test:(d)=>!boykotHits(d).length },
  { id:'yerli', label:'🇹🇷 Yerli marka', test:(d)=>isYerli(d) },
  { id:'mine', label:'Kartıma uygun', test:(d)=>fitsMyCards(d) },
  { id:'cardless', label:'Kartsız', test:(d)=>!(d.cards||[]).length },
  { id:'soon', label:'3 gün içinde bitiyor', test:(d)=>{const n=daysLeft(d);return n!==null&&n<=2;} },
  { id:'gift', label:'Hediye · bedava', test:(d)=>d.type==='gift'&&/hediye|bedava|2 al 1/i.test(`${d.offer} ${d.title}`) },
  { id:'points', label:'Puan · para iade', test:(d)=>/puan|bonus|chip-para|iade|tk para/i.test(d.offer) },
  { id:'app', label:'Uygulamaya özel', test:(d)=>(d.channels||[]).length===1&&d.channels[0]==='Uygulama' },
  { id:'watch', label:'☆ Takip listem', test:(d)=>watchlist.has(d.id) }
];

let category = 'Tümü';
let storeFilter = 'Tüm mağazalar';
let sortMode = 'yeni';
let broadcastPage = 0;
let featureQueue = [];
let featureIndex = 0;
let activeDialogId = null;
const quick = new Set();
const watchlist = new Set(readStore('fa.watch', []));
const myCards = new Set(readStore('fa.cards', []));

/* ───── yardımcılar ───── */
function readStore(key, fallback){ try{ const v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : fallback; }catch{ return fallback; } }
function writeStore(key, value){ try{ localStorage.setItem(key, JSON.stringify([...value])); }catch{} }
function escapeHTML(value){ return String(value ?? '').replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function today(){ const d = new Date(); d.setHours(0,0,0,0); return d; }
function parseDate(iso){ if(!iso) return null; const [y,m,d] = iso.split('-').map(Number); return new Date(y, m-1, d); }
function daysLeft(item){ const end = parseDate(item.end); return end ? Math.round((end - today()) / DAY) : null; }
function daysUntilStart(item){ const s = parseDate(item.start); return s ? Math.round((s - today()) / DAY) : null; }
function isUpcoming(item){ const n = daysUntilStart(item); return n !== null && n > 0; }
function isExpired(item){ const n = daysLeft(item); return n !== null && n < 0; }
const fmtLong = new Intl.DateTimeFormat('tr-TR',{ day:'numeric', month:'long', year:'numeric' });
const fmtShort = new Intl.DateTimeFormat('tr-TR',{ day:'numeric', month:'short' });
const fmtDay = new Intl.DateTimeFormat('tr-TR',{ weekday:'short' });
const fmtTL = new Intl.NumberFormat('tr-TR',{ maximumFractionDigits:2 });
function tl(n){ return `${fmtTL.format(n)} TL`; }
function merchantKey(store){ return String(store).replace(/\s+Ekim kataloğu$/i,'').replace(/^Amazon Günün Fırsatları$/,'Amazon').replace(/^Shell ClubSmart$/,'Shell'); }
function fitsMyCards(item){ const need = item.cards || []; return !need.length || need.some(c => myCards.has(c)); }
function needsMissingCard(item){ return myCards.size > 0 && !fitsMyCards(item); }

function urgencyLabel(item){
  if(item.live) return item.stale ? 'SON KONTROLDE' : (item.urgency || 'CANLI KAMPANYA');
  if(isUpcoming(item)){ const n = daysUntilStart(item); return n === 1 ? 'YARIN BAŞLIYOR' : `${fmtShort.format(parseDate(item.start)).toLocaleUpperCase('tr-TR')} BAŞLIYOR`; }
  const n = daysLeft(item);
  if(n === null) return item.urgency || (/stok/i.test((item.conditions||[]).join(' ')) ? 'STOKLA SINIRLI' : 'SÜRESİ BELİRTİLMEMİŞ');
  if(n === 0) return 'BUGÜN SON GÜN';
  if(n === 1) return 'YARIN BİTİYOR';
  return `BİTİŞ ${fmtShort.format(parseDate(item.end)).toLocaleUpperCase('tr-TR')}`;
}
function urgencyLevel(item){
  if(item.live) return 'live';
  if(isUpcoming(item)) return 'upcoming';
  const n = daysLeft(item);
  if(n === null) return 'open';
  if(n <= 2) return 'hot';
  if(n <= 7) return 'warm';
  return 'calm';
}
function endingText(item){
  if(item.live) return item.verified || '';
  if(item.end) return fmtLong.format(parseDate(item.end));
  return item.ending || 'Kaynakta belirtilmemiş';
}
function progress(item){
  const s = parseDate(item.start), e = parseDate(item.end);
  if(!s || !e || e <= s) return null;
  return Math.min(1, Math.max(0, (today() - s) / (e - s + DAY)));
}
function checkedText(item){
  if(item.live) return item.verified || '';
  const d = parseDate(item.checked);
  return d ? fmtShort.format(d) : (item.verified || '');
}
function offerHTML(item){
  if(item.oldPrice && item.newPrice){
    const pct = Math.round((1 - item.newPrice / item.oldPrice) * 100);
    return `<s>${tl(item.oldPrice)}</s> ${tl(item.newPrice)} <em>%${pct}</em>`;
  }
  if(GENERIC_OFFER.test(item.offer || '')) return '<span class="offer-generic">Kampanya<br><small>koşullar sayfada</small></span>';
  return escapeHTML(item.offer);
}
function dealScore(item){
  const pct = Number((String(item.offer + ' ' + item.title).match(/%\s*(\d{1,3})/) || [])[1] || 0);
  const n = daysLeft(item);
  const soon = n === null ? 0 : n <= 2 ? 160 : n <= 7 ? 80 : 0;
  return pct * 3 + Math.min(item.value || 0, 3000) / 8 + soon + (item.end ? 60 : 0) + (item.calc ? 30 : 0)
    + (/bedava|hediye/i.test(item.offer) ? 70 : 0) + (item.live ? 20 : 0)
    + (fitsMyCards(item) && (item.cards||[]).length && myCards.size ? 140 : 0)
    + (watchlist.has(item.id) ? 60 : 0);
}
// ───── “En yeni en üstte”: kampanyanın yayınlandığı / ilk görüldüğü an ─────
// Canlı başlık: sunucunun ilk gördüğü an (firstSeen). Seçilmiş kayıt: eklendiği an (added) → başlangıç tarihi → kontrol tarihi.
// Kulüp sırası (yayıncının tercihi): Fenerbahçe, Beşiktaş, Galatasaray, Trabzonspor
const CLUB_ORDER = ['fb','bjk','gs','ts'];
const clubRank = (d) => { const i = CLUB_ORDER.indexOf(d.club); return i < 0 ? 99 : i; };
const dealOrder = new Map();
function freshness(d){
  const t = Date.parse(d.firstSeen || d.added || '');
  if(Number.isFinite(t)) return t;
  const start = d.start ? Date.parse(d.start + 'T00:00:00+03:00') : NaN;
  if(Number.isFinite(start) && start <= Date.now()) return start;
  const checked = Date.parse((d.checked || '2026-01-01') + 'T00:00:00+03:00');
  return Number.isFinite(checked) ? checked : 0;
}
const isFresh = (d) => !d.stale && Date.now() - freshness(d) < 6 * 3600e3 && freshness(d) <= Date.now();
function freshOrder(items, limit = Infinity){
  // Saatlik dilimler yeniden eskiye; aynı dilimde mağaza/kategori çeşitliliği korunur (aynı mağaza art arda dizilmesin).
  deals.forEach((d, i) => { if(!dealOrder.has(d.id)) dealOrder.set(d.id, dealOrder.size); });
  const buckets = new Map();
  for(const d of items){ const k = Math.floor(freshness(d) / 3600e3); if(!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(d); }
  const out = [];
  for(const k of [...buckets.keys()].sort((a,b) => b - a)){
    out.push(...spreadDeals(buckets.get(k), Infinity, false));
    if(out.length >= limit) break;
  }
  return out.slice(0, limit);
}
function spreadDeals(items, limit = Infinity, uniqueStores = false){
  const groups = new Map();
  for(const item of items){ const key = item.category || 'Diğer'; if(!groups.has(key)) groups.set(key, []); groups.get(key).push(item); }
  for(const list of groups.values()) list.sort((a,b) => dealScore(b) - dealScore(a));
  const categories = [...groups.keys()].sort((a,b) => dealScore(groups.get(b)[0]) - dealScore(groups.get(a)[0]));
  const result = [], usedMerchants = new Set(); let uniquePhase = true;
  while(result.length < limit && categories.some(c => groups.get(c).length)){
    const storesInRound = new Set(); let added = false;
    for(const cat of categories){
      const list = groups.get(cat); if(!list.length || result.length >= limit) continue;
      let i = list.findIndex(d => !storesInRound.has(merchantKey(d.store)) && (uniquePhase ? !usedMerchants.has(merchantKey(d.store)) : true));
      if(i < 0){ if(uniquePhase || uniqueStores) continue; i = 0; }
      const [item] = list.splice(i, 1); result.push(item);
      storesInRound.add(merchantKey(item.store)); usedMerchants.add(merchantKey(item.store)); added = true;
    }
    if(!added){ if(uniquePhase && !uniqueStores){ uniquePhase = false; continue; } break; }
  }
  return result;
}
// Tek havuz tanımı: alt yazı sayacı, pano, ara ekranlar ve tüm sayaçlar buradan beslenir.
// Yayında, tutarı okunamayan canlı başlıklar (“Kampanya”) her yerde birlikte hariç tutulur.
function activeDeals(){
  const broadcast = document.body.classList.contains('broadcast-mode');
  return deals.filter(d => !isExpired(d) && !(broadcast && GENERIC_OFFER.test(d.offer || '')) && !(broadcast && BOYKOT_MODE === 'gizle' && boykotHits(d).length));
}

/* ───── filtreleme ve sıralama ───── */
function visibleDeals(){
  const query = $('#search').value.trim().toLocaleLowerCase('tr-TR');
  const tests = QUICK_FILTERS.filter(f => quick.has(f.id));
  const list = activeDeals().filter(item =>
    (category === 'Tümü' || item.category === category) &&
    (storeFilter === 'Tüm mağazalar' || item.store === storeFilter || merchantKey(item.store) === merchantKey(storeFilter)) &&
    `${item.title} ${item.store} ${item.category} ${item.offer} ${(item.cards||[]).join(' ')}`.toLocaleLowerCase('tr-TR').includes(query) &&
    tests.every(f => f.test(item)) &&
    (!brandFilter || yerliBrands(item).some(b => b.n === brandFilter)) &&
    // Yayında, tutarı okunamayan (“Kampanya”) canlı başlıklar boş kutu gibi durmasın.
    !(document.body.classList.contains('broadcast-mode') && GENERIC_OFFER.test(item.offer || '')));
  if(sortMode === 'bitis'){
    return list.sort((a,b) => { const x = daysLeft(a), y = daysLeft(b); return (x ?? 9999) - (y ?? 9999) || dealScore(b) - dealScore(a); });
  }
  if(sortMode === 'kazanc') return list.sort((a,b) => (b.value||0) - (a.value||0) || dealScore(b) - dealScore(a));
  if(sortMode === 'magaza') return list.sort((a,b) => a.store.localeCompare(b.store,'tr'));
  if(category === 'Taraftar') return list.sort((a,b) => clubRank(a) - clubRank(b) || freshness(b) - freshness(a));
  if(sortMode === 'yeni') return freshOrder(list);
  return spreadDeals(list, Infinity, false);
}

/* ───── çizim ───── */
function renderStoreDirectory(items){
  const pool = items.filter(d => !isExpired(d));
  const live = pool.filter(d => d.live), directoryItems = live.length ? pool : pool, counts = new Map();
  for(const deal of directoryItems){ const key = merchantKey(deal.store); if(!counts.has(key)) counts.set(key,{ name:deal.store, count:0 }); counts.get(key).count++; }
  const tenants = [...counts.values()].sort((a,b) => b.count - a.count || a.name.localeCompare(b.name,'tr'));
  if(storeFilter !== 'Tüm mağazalar' && !directoryItems.some(d => merchantKey(d.store) === merchantKey(storeFilter))) storeFilter = 'Tüm mağazalar';
  $('#tenantCount').textContent = live.length ? `${tenants.length} MAĞAZA · ${live.length} CANLI + ${pool.length - live.length} SEÇİLMİŞ` : `${tenants.length} MAĞAZA · ${pool.length} AKTİF KAMPANYA`;
  const all = `<button class="store-chip ${storeFilter==='Tüm mağazalar'?'active':''}" data-store="Tüm mağazalar" aria-pressed="${storeFilter==='Tüm mağazalar'}"><span class="store-mark">✦</span><span>Tüm mağazalar</span><small>${directoryItems.length} kampanya</small></button>`;
  $('#storeChips').innerHTML = all + tenants.map((t,index) => `<button class="store-chip ${storeFilter===t.name?'active':''}" data-store="${escapeHTML(t.name)}" aria-pressed="${storeFilter===t.name}"><span class="store-mark">K${String(index+1).padStart(2,'0')}</span><span>${escapeHTML(t.name)}</span><small>${t.count} kampanya</small></button>`).join('');
}
function renderCategoryTabs(items){
  const preferred = ['Market','Beyaz Eşya','Teknoloji','Oyun','Giyim','Taraftar','Hobi & Oyuncak','Çocuk','Takı & Aksesuar','Spor','Kişisel Bakım','Anne & Bebek','Evcil Hayvan','Ev & Yaşam','Yemek','Eğlence','Seyahat','Oto & Mobilite','Pazaryeri','Akaryakıt','Banka','Diğer'];
  const pool = items.filter(d => !isExpired(d));
  const counts = new Map(); pool.forEach(d => counts.set(d.category, (counts.get(d.category)||0) + 1));
  if(category !== 'Tümü' && !counts.has(category)) category = 'Tümü';
  const cats = preferred.filter(n => counts.has(n)).concat([...counts.keys()].filter(n => !preferred.includes(n)).sort((a,b) => a.localeCompare(b,'tr')));
  $('#tabs').innerHTML = [['Tümü', pool.length], ...cats.map(c => [c, counts.get(c)])].map(([name,n]) => `<button class="tab ${category===name?'active':''}" data-cat="${escapeHTML(name)}">${escapeHTML(name)} <span class="tab-count">${n}</span></button>`).join('');
}
function renderQuickFilters(){
  const pool = activeDeals();
  $('#quickFilters').innerHTML = QUICK_FILTERS.map(f => {
    if(f.id === 'mine' && !myCards.size) return '';
    const n = pool.filter(f.test).length;
    return `<button class="quick-chip ${quick.has(f.id)?'active':''} ${f.id==='soon'?'is-hot':''}" data-quick="${f.id}" aria-pressed="${quick.has(f.id)}">${escapeHTML(f.label)} <b>${n}</b></button>`;
  }).join('') + (brandFilter ? `<button class="quick-chip active brand-pill" data-quick="brand">🇹🇷 ${escapeHTML(brandFilter)} ×</button>` : '')
    + (quick.size || brandFilter ? '<button class="quick-clear" data-quick="clear">× Temizle</button>' : '');
}
function renderWallet(){
  $('#walletCards').innerHTML = CARD_PROGRAMS.map(c => {
    const n = activeDeals().filter(d => (d.cards||[]).includes(c.id)).length;
    return `<button class="wallet-card wallet-${c.id.toLowerCase()} ${myCards.has(c.id)?'active':''}" data-card="${c.id}" aria-pressed="${myCards.has(c.id)}"><span class="wallet-mark">${c.mark}</span><span><b>${c.id}</b><small>${c.bank} · ${n} kampanya</small></span><i>${myCards.has(c.id)?'✓':'+'}</i></button>`;
  }).join('');
  const mine = activeDeals().filter(d => (d.cards||[]).some(c => myCards.has(c)));
  const total = mine.reduce((s,d) => s + (d.value||0), 0);
  const soon = mine.filter(d => { const n = daysLeft(d); return n !== null && n <= 7; }).length;
  $('#walletSummary').innerHTML = myCards.size
    ? `<b>${tl(total)}</b><span>kartlarınla bu dönem toplanabilecek en yüksek puan · bonus · indirim</span><small>${mine.length} kampanya · ${soon} tanesi bu hafta bitiyor${mine.length ? ' · <button class="link-button" data-quick-set="mine">Hepsini göster →</button>' : ''}</small>`
    : `<b>Kartlarını seç</b><span>Hangi kartların olduğunu işaretle; sana uyan bonus, puan ve chip-para kampanyalarını öne çıkaralım.</span><small>Seçimin yalnız bu tarayıcıda saklanır.</small>`;
}
function dealCard(item, position, index){
  const level = urgencyLevel(item);
  const n = daysLeft(item);
  const prog = progress(item);
  const tags = [
    ...(item.cards||[]).map(c => `<span class="tag tag-card ${myCards.has(c)?'is-mine':''}">💳 ${escapeHTML(c)}</span>`),
    ...((item.channels||[]).length === 1 ? [`<span class="tag">${item.channels[0]==='Uygulama'?'📱 Uygulamaya özel':item.channels[0]==='Online'?'🌐 Yalnız online':'🏬 Yalnız mağazada'}</span>`] : []),
    ...(item.stock ? [`<span class="tag tag-stock">⏳ ${item.stock} adet</span>`] : []),
    ...((item.how||[]).some(s => /SMS/.test(s)) ? ['<span class="tag">✉️ SMS ile katıl</span>'] : []),
    ...(item.calc ? ['<span class="tag tag-calc">🧮 Hesapla</span>'] : [])
  ].join('');
  const watched = watchlist.has(item.id);
  return `<article style="--i:${index}" class="deal-card ${item.club?'club club-'+item.club:''} ${item.live?'live-deal':''} ${item.stale?'stale-deal':''} ${index===0?'deal-lead':''} lvl-${level} ${needsMissingCard(item)?'not-mine':''}" data-deal-id="${escapeHTML(item.id)}">
    <div class="deal-index"><span>${String(position).padStart(2,'0')}</span><i></i></div>
    <div class="deal-art ${escapeHTML(item.type||'percent')}"><span>${item.emoji||'🎟️'}</span><small>${escapeHTML(item.store)}</small></div>
    <div class="deal-main">
      <div class="deal-meta"><span class="source-name">${escapeHTML(item.store)}</span><span>·</span><span>${escapeHTML(item.category)}</span><span class="urgency urgency-${level}">${escapeHTML(urgencyLabel(item))}</span>${boykotHits(item).length && (!document.body.classList.contains('broadcast-mode') || BOYKOT_MODE === 'goster') ? `<span class="boykot-tag" title="${escapeHTML([...new Set(boykotHits(item).map(h => h.src.name + ': ' + h.n))].join(' · '))}">Boykot listesinde</span>` : ''}${isFresh(item)?'<span class="new-badge" title="Son 6 saatte eklendi">🆕 YENİ</span>':''}${item.friend?'<span class="friend-badge" title="Yayıncının tanıdığına ait mağaza">🤝 DOST VİTRİNİ</span>':''}${isYerli(item)?`<span class="yerli-badge" title="Yerli marka: ${escapeHTML(yerliBrands(item).map(b=>b.n).join(', '))}">🇹🇷 YERLİ</span>`:isYabanci(item)?'<span class="yabanci-badge" title="Yabancı menşeli marka">🌍 YABANCI</span>':''}</div>
      <h3>${escapeHTML(item.title)}</h3>
      <p>${escapeHTML(item.detail)}</p>
      ${tags ? `<div class="deal-tags">${tags}</div>` : ''}
      <div class="deal-foot">
        <span>${item.live?'SON TARAMA':isUpcoming(item)?'BAŞLANGIÇ':'BİTİŞ'} <b>${escapeHTML(isUpcoming(item)?fmtLong.format(parseDate(item.start)):endingText(item))}</b></span>
        ${n !== null && !isUpcoming(item) ? `<span class="countdown countdown-${level}">${n===0?'SON GÜN':`${n} GÜN KALDI`}</span>` : ''}
        <span>${item.live?'KAYNAK':'KONTROL'} <b>${escapeHTML(item.live?'BAŞLIK ALINDI':checkedText(item))}</b></span>
      </div>
      ${prog !== null && !item.live ? `<div class="deal-progress" title="Kampanya süresinin ${trEk('%' + Math.round(prog*100), 'poss')} geçti"><i style="width:${Math.round(prog*100)}%"></i></div>` : ''}
    </div>
    <div class="deal-value">
      <small>${item.live?'KAMPANYA BAŞLIĞI':'FIRSAT'}</small>
      <b>${offerHTML(item)}</b>
      <a href="${escapeHTML(item.url)}" target="_blank" rel="noopener">${document.body.classList.contains('broadcast-mode') ? '🔗 BAĞLANTI AÇIKLAMADA' : 'KAPIDAN GİR ↗'}</a>
      <button class="inspect-button" data-deal-id="${escapeHTML(item.id)}">DETAY · NASIL KATILIRIM</button>
      <button class="watch-button ${watched?'active':''}" data-watch="${escapeHTML(item.id)}" aria-pressed="${watched}" aria-label="${watched?'Takipten çıkar':'Takip listeme ekle'}">${watched?'★ TAKİPTE':'☆ TAKİP ET'}</button>
    </div>
  </article>`;
}
function render(){
  const visible = visibleDeals();
  const broadcast = document.body.classList.contains('broadcast-mode');
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  if(broadcastPage >= pageCount) broadcastPage = 0;
  const start = broadcast ? broadcastPage * PAGE_SIZE : 0;
  const shown = broadcast ? visible.slice(start, start + PAGE_SIZE) : visible;
  $('#feedList').innerHTML = shown.length
    ? shown.map((item,index) => dealCard(item, start + index + 1, index)).join('')
    : `<div class="empty">Bu rotada fırsat bulunamadı.${quick.size?' Hızlı filtrelerden birini kaldırmayı dene.':' Başka bir kapıyı veya arama terimini dene.'}</div>`;
  const pool = activeDeals();
  const liveCount = pool.filter(d => d.live).length;
  const liveVisible = visible.filter(d => d.live).length;
  $('#pageIndicator').textContent = broadcast
    ? `${filterLabel()}${shown.length?start+1:0}–${Math.min(start+PAGE_SIZE,visible.length)} / ${visible.length} FIRSAT · ${pageCount>1?'OTOMATİK AKIŞ':'TEK SAYFA'}`
    : `${visible.length} FIRSAT GÖSTERİLİYOR${liveCount?` · ${liveVisible} CANLI / ${visible.length-liveVisible} SEÇİLMİŞ`:''}`;
  $('#count').textContent = String(pool.length).padStart(2,'0');
  $('#countLabel').textContent = liveCount ? `AKTİF KAMPANYA · ${liveCount} CANLI` : 'AKTİF KAMPANYA';
  $('#ending').textContent = String(pool.filter(d => { const n = daysLeft(d); return n !== null && n <= 2; }).length).padStart(2,'0');
  renderQuickFilters();
}
function filterLabel(){
  const parts = [];
  if(category !== 'Tümü') parts.push(category.toLocaleUpperCase('tr-TR'));
  if(storeFilter !== 'Tüm mağazalar') parts.push(merchantKey(storeFilter).toLocaleUpperCase('tr-TR'));
  if(brandFilter) parts.push(brandFilter.toLocaleUpperCase('tr-TR'));
  QUICK_FILTERS.filter(f => quick.has(f.id)).forEach(f => parts.push(f.label.replace('☆ ','').toLocaleUpperCase('tr-TR')));
  return parts.length ? parts.join(' · ') + ' · ' : '';
}
function renderCalendar(){
  const pool = activeDeals().filter(d => !d.live);
  const rows = [];
  for(let i = 0; i < 14; i++){
    const day = new Date(today().getTime() + i * DAY);
    const iso = `${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,'0')}-${String(day.getDate()).padStart(2,'0')}`;
    const ending = pool.filter(d => d.end === iso);
    const starting = pool.filter(d => d.start === iso && i > 0);
    if(!ending.length && !starting.length) continue;
    rows.push(`<div class="cal-day ${i<=2?'is-hot':''}"><div class="cal-date"><b>${day.getDate()}</b><small>${i===0?'BUGÜN':i===1?'YARIN':fmtDay.format(day).toLocaleUpperCase('tr-TR')}</small></div><div class="cal-items">${
      ending.map(d => `<button data-open="${escapeHTML(d.id)}"><i class="dot-end"></i><span><b>${escapeHTML(merchantKey(d.store))}</b> ${escapeHTML(d.offer)}</span></button>`).join('') +
      starting.map(d => `<button data-open="${escapeHTML(d.id)}"><i class="dot-start"></i><span><b>${escapeHTML(merchantKey(d.store))}</b> başlıyor · ${escapeHTML(d.offer)}</span></button>`).join('')
    }</div></div>`);
  }
  $('#endCalendar').innerHTML = rows.length ? rows.join('') : '<p class="cal-empty">Önümüzdeki iki haftada biten kampanya yok.</p>';
}
let tickerSignature = '';
function retimeTicker(){ const track = $('#ticker'); const half = track ? track.scrollWidth / 2 : 0; if(half > 0) track.style.animationDuration = `${Math.max(40, Math.round(half / 110))}s`; }
function refreshTicker(){
  // Alt yazıda TÜM aktif kampanyalar döner (canlı + seçilmiş). En yeni kampanya en başta.
  const tickerDeals = freshOrder(activeDeals());
  const signature = tickerDeals.map(d => d.id + (d.stale ? '~' : '')).join('|') + (document.body.classList.contains('broadcast-mode') ? '#y' : '#n');
  if(signature === tickerSignature) return;   // içerik aynıysa başa sarma, kaldığı yerden aksın
  tickerSignature = signature;
  const headlines = tickerDeals.map(d => {
    const n = daysLeft(d);
    const tail = n !== null && n <= 6 && !isUpcoming(d) ? ` <u>${n===0?'BUGÜN SON GÜN':`${n} GÜN KALDI`}</u>` : '';
    const flag = isYerli(d) ? '<em class="tk-yerli">🇹🇷</em>' : isYabanci(d) ? '<em class="tk-yerli">🌍</em>' : '';
    return `${isFresh(d)?'<em class="tk-new">🆕 YENİ</em>':''}${flag}<b>${escapeHTML(d.store)}</b><i>${escapeHTML(d.stale?'SON KONTROLDE':offerText(d))}</i> ${escapeHTML(d.title)}${tail}`;
  });
  const track = $('#ticker');
  track.innerHTML = [...headlines, ...headlines].map(h => `<span>${h}</span>`).join('');
  // Hız sabit kalsın (saniyede ≈ 110 piksel): tur süresi yazının gerçek uzunluğundan hesaplanır.
  track.style.animationDuration = `${Math.max(60, headlines.length * 6)}s`;
  requestAnimationFrame(retimeTicker);
  $('#tickerCount') && ($('#tickerCount').textContent = `${headlines.length} FIRSAT`);
}
function paintFeature(){
  const item = featureQueue[featureIndex]; if(!item) return;
  $('#featureEmoji').textContent = item.emoji || '🛍️';
  $('#featureStoreArt').innerHTML = escapeHTML(merchantKey(item.store).toLocaleUpperCase('tr-TR')).replace(' × ','<br>× ');
  $('#featureCategory').textContent = `${item.category} · ${urgencyLabel(item)}`;
  $('#featureTitle').textContent = item.title;
  $('#featureDetail').textContent = item.live ? `${item.stale?'Son bilinen başlık: ':''}${item.offer}. Güncel fiyat ve stok için mağaza sayfasında koşulları doğrula.` : `${item.offer} — ${item.detail}`;
  $('#featureChecked').innerHTML = `${item.live?'SON TARAMA':'BİTİŞ'} <b>${escapeHTML(endingText(item))}</b>`;
  $('#featureLink').href = item.url;
  $('#featureLink').textContent = 'KAPIDAN GİR ↗';
  $('#featureTitle').dataset.dealId = item.id;
  $('#featureCounter').textContent = `${String(featureIndex+1).padStart(2,'0')} / ${String(featureQueue.length).padStart(2,'0')}`;
}
function refreshFeature(items){
  const pool = items.filter(d => !isExpired(d) && !isUpcoming(d));
  const live = spreadDeals(pool.filter(d => d.live), 12, true);
  // Öne çıkan: en yeni kampanyalardan, her mağazadan bir tane (12 adet).
  { const seenM = new Set(); featureQueue = freshOrder(pool).filter(d => !seenM.has(merchantKey(d.store)) && seenM.add(merchantKey(d.store))).slice(0, 12); }
  if(featureQueue.length < 6) featureQueue = live.length >= 6 ? live : spreadDeals(pool.filter(d => d.end || d.live), 12, true);
  if(!featureQueue.length) return;
  featureIndex = Math.min(featureIndex, featureQueue.length - 1);
  paintFeature();
}
function moveFeature(step){ if(featureQueue.length < 2) return; featureIndex = (featureIndex + step + featureQueue.length) % featureQueue.length; paintFeature(); }
function renderYerli(){
  const host = $('#yerliSection'); if(!host) return;
  const pool = activeDeals();
  const counts = new Map();
  for(const d of pool) for(const b of yerliBrands(d)) counts.set(b.n, (counts.get(b.n) || 0) + 1);
  const yerliDeals = pool.filter(isYerli).length;
  const unique = new Map(YERLI.map(b => [b.n, b]));
  const active = [...counts.entries()].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0],'tr'));
  $('#yerliStats').innerHTML = `<b>${unique.size}</b> yerli marka · <b>${active.length}</b> markada şu an kampanya · <b>${yerliDeals}</b> kampanya`;
  const chip = (b, n) => `<span class="yerli-chip ${n?'has':''} ${b.off?'off':''} ${brandFilter===b.n?'active':''}">${n ? `<button data-brand="${escapeHTML(b.n)}" title="${escapeHTML(b.n)} kampanyalarını göster">${escapeHTML(b.n)} <b>${n}</b></button>` : `<span>${escapeHTML(b.n)}</span>`}${b.u ? `<a href="${escapeHTML(b.u)}" target="_blank" rel="noopener" aria-label="${escapeHTML(b.n)} sayfası">↗</a>` : ''}</span>`;
  $('#yerliActive').innerHTML = active.length ? active.map(([n,c]) => chip(unique.get(n), c)).join('') : '<span class="yerli-empty">Şu an eşleşen kampanya yok.</span>';
  const groups = (window.YERLI_MARKALAR || []).map(g => {
    const list = g.brands.filter(b => b && b.n);
    const live = list.reduce((s,b) => s + (counts.get(b.n) || 0), 0);
    return `<div class="yerli-group"><h4>${g.icon} ${escapeHTML(g.cat)} <small>${list.length} marka${live?` · ${live} kampanya`:''}</small></h4><div class="yerli-chips">${list.map(b => chip(b, counts.get(b.n) || 0)).join('')}</div></div>`;
  }).join('');
  $('#yerliAll').innerHTML = groups;
  $('#yerliToggle').classList.toggle('active', quick.has('yerli'));
  $('#yerliToggle').textContent = quick.has('yerli') ? '✓ Yalnız yerli kampanyalar gösteriliyor' : '🇹🇷 Yalnız yerli kampanyaları göster';
}
function renderAll(){ renderYerli(); renderStoreDirectory(deals); renderCategoryTabs(deals); renderWallet(); refreshFeature(deals); refreshTicker(); renderCalendar(); render(); }

/* ───── detay penceresi ───── */
const dialog = $('#dealDialog');
function factsFor(item){
  const facts = [];
  if(item.start || item.end) facts.push(['Geçerlilik', `${item.start?fmtShort.format(parseDate(item.start)):'…'} – ${item.end?fmtLong.format(parseDate(item.end)):'belirtilmemiş'}`]);
  const n = daysLeft(item); if(n !== null && !isUpcoming(item)) facts.push(['Kalan süre', n===0?'Bugün son gün':`${n} gün`]);
  if(item.calc && item.calc.threshold) facts.push(['Alt limit', tl(item.calc.threshold)]);
  if(item.value || (item.calc && item.calc.cap)) facts.push(['En fazla kazanç', `${tl(Math.max(item.value||0, (item.calc&&item.calc.cap)||0))}${/varan/.test(item.offer)?'’ye varan':''}`]);
  facts.push(['Kart', (item.cards||[]).length ? item.cards.join(', ') : 'Gerekmiyor']);
  if((item.channels||[]).length) facts.push(['Nerede', item.channels.join(' · ')]);
  if(item.stock) facts.push(['Stok', `${item.stock} adetle sınırlı`]);
  const bh = boykotHits(item);
  if(bh.length) facts.push(['Boykot listeleri', [...new Set(bh.map(h => `${h.src.name} (${h.n})`))].join(', ')]);
  facts.push(['Son kontrol', item.live ? (item.verified||'') : (item.checked ? fmtLong.format(parseDate(item.checked)) : (item.verified||''))]);
  return facts;
}
function openDeal(id){
  const item = deals.find(d => d.id === id); if(!item) return;
  activeDialogId = id;
  $('#dialogStore').textContent = `· ${item.store}`;
  $('#dialogTitle').textContent = item.title;
  $('#dialogOffer').innerHTML = offerHTML(item);
  $('#dialogUrgency').textContent = urgencyLabel(item);
  $('#dialogUrgency').className = `dialog-urgency urgency-${urgencyLevel(item)}`;
  $('#dialogDetail').textContent = item.live ? `${item.detail}` : item.detail;
  $('#dialogFacts').innerHTML = factsFor(item).map(([k,v]) => `<div><small>${escapeHTML(k)}</small><b>${escapeHTML(v)}</b></div>`).join('');
  const how = item.how || (item.live ? ['Kaynak sayfayı aç.','Kampanya koşullarını ve tarihleri oku.','Sepette indirimin uygulandığını doğrula.'] : []);
  $('#dialogHow').innerHTML = how.map(s => `<li>${escapeHTML(s)}</li>`).join('');
  $('#dialogHowWrap').hidden = !how.length;
  const conds = item.conditions || (item.live ? ['Bu başlık kaynak sayfadan otomatik alındı; fiyat, stok ve koşulları mağazadan doğrula.'] : []);
  $('#dialogConds').innerHTML = conds.map(s => `<li>${escapeHTML(s)}</li>`).join('');
  $('#dialogCondsWrap').hidden = !conds.length;
  const calc = item.calc;
  $('#calcBox').hidden = !calc;
  if(calc){
    $('#calcLabel').textContent = calc.label || 'Alışveriş tutarın';
    const suggestion = calc.threshold || calc.min || 1000;
    $('#calcInput').value = suggestion;
    runCalc();
  }
  if(needsMissingCard(item)){ $('#dialogCardNote').hidden = false; $('#dialogCardNote').textContent = `Bu kampanya ${item.cards.join(' / ')} kartı gerektiriyor; cüzdanında işaretli değil.`; }
  else $('#dialogCardNote').hidden = true;
  $('#dialogSource').href = item.url;
  $('#dialogSourceName').textContent = item.source || item.store;
  $('#commentPreview').textContent = item.store;
  $('#copyComment').dataset.comment = `${item.store} için teşekkürler!`;
  $('#dialogIcs').hidden = !item.end || item.live;
  updateDialogWatch();
  if(!dialog.open) dialog.showModal();
}
function updateDialogWatch(){ const on = watchlist.has(activeDialogId); $('#dialogWatch').textContent = on ? '★ TAKİPTE' : '☆ TAKİP ET'; $('#dialogWatch').classList.toggle('active', on); }
function runCalc(){
  const item = deals.find(d => d.id === activeDialogId); if(!item || !item.calc) return;
  const c = item.calc; const amount = Number(String($('#calcInput').value).replace(/\./g,'').replace(',','.')) || 0;
  let main = '', sub = '';
  if(c.mode === 'percent'){
    if(c.min && amount < c.min){ main = '0 TL'; sub = `İndirim için ${tl(c.min - amount)} daha eklemelisin (alt limit ${tl(c.min)}).`; }
    else { let save = amount * c.rate / 100; if(c.cap) save = Math.min(save, c.cap); main = tl(save); sub = `Ödeyeceğin tutar yaklaşık ${tl(amount - save)}.`; }
  } else if(c.mode === 'threshold'){
    if(amount >= c.threshold){ main = tl(c.reward); sub = `Sepetin yeterli. Kazanç oranı ≈ %${(c.reward / amount * 100).toFixed(1).replace('.',',')}.`; }
    else { main = '0 TL'; sub = `${tl(c.threshold - amount)} daha eklersen ${tl(c.reward)} kazanırsın.`; }
  } else if(c.mode === 'stack'){
    const times = Math.floor(amount / c.threshold); let save = times * c.reward; if(c.cap) save = Math.min(save, c.cap);
    const next = (times + 1) * c.threshold - amount;
    main = tl(save); sub = times ? `${times} × ${tl(c.threshold)} dilimi doldu. ${tl(next)} daha eklersen kazancın ${tl(save + c.reward)} olur.` : `${tl(next)} daha eklersen ${tl(c.reward)} kazanırsın.`;
  } else if(c.mode === 'perTx'){
    const count = Math.ceil(c.cap / c.reward);
    if(amount >= c.threshold){ main = `${tl(c.reward)} / alışveriş`; sub = `Tamamını (${tl(c.cap)}) toplamak için ${count} kez en az ${tl(c.threshold)} harcamalısın (toplam ${tl(count * c.threshold)}). Tek seferde bunun çok üstüne çıkmak ek kazanç getirmez; büyük alışverişi ${tl(c.threshold)}’lik parçalara bölmek daha çok puan kazandırır.`; }
    else { main = '0 TL'; sub = `Bu alışveriş sayılmaz: ${tl(c.threshold - amount)} daha eklemelisin. Tamamı için ${count} × ${tl(c.threshold)} gerekir.`; }
  }
  $('#calcResult').textContent = main; $('#calcHint').textContent = sub;
}
function icsFor(item){
  const end = parseDate(item.end); const remind = new Date(end.getTime() - DAY);
  const ymd = (d) => `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
  const esc = (s) => String(s).replace(/[,;\\]/g, m => '\\' + m).replace(/\n/g,'\\n');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Firsat Akisi//TR','BEGIN:VEVENT',
    `UID:${item.id}-${ymd(end)}@firsat-akisi`, `DTSTAMP:${ymd(new Date())}T090000`,
    `DTSTART;VALUE=DATE:${ymd(remind >= today() ? remind : end)}`, `DTEND;VALUE=DATE:${ymd(new Date(end.getTime()+DAY))}`,
    `SUMMARY:${esc(`Son gün yaklaşıyor: ${merchantKey(item.store)} · ${item.offer}`)}`,
    `DESCRIPTION:${esc(`${item.title}\nBitiş: ${fmtLong.format(end)}\n${item.url}`)}`, `URL:${item.url}`,
    'BEGIN:VALARM','TRIGGER:PT9H','ACTION:DISPLAY',`DESCRIPTION:${esc(item.title)}`,'END:VALARM',
    'END:VEVENT','END:VCALENDAR'].join('\r\n');
}
function shareText(item){
  const n = daysLeft(item);
  return [`🛍️ ${item.store}: ${item.title}`, `💰 ${item.oldPrice?`${tl(item.oldPrice)} → ${tl(item.newPrice)}`:item.offer}`,
    item.cards && item.cards.length ? `💳 ${item.cards.join(' / ')} kartlara özel` : null,
    item.end ? `⏰ Son gün: ${fmtLong.format(parseDate(item.end))}${n!==null&&n<=6?` (${n===0?'bugün':`${n} gün kaldı`})`:''}` : null,
    `🔗 ${item.url}`, '— Fırsat Akışı · koşulları kaynak sayfadan kontrol et'].filter(Boolean).join('\n');
}

/* ───── olaylar ───── */
function setClock(){
  const now = new Date();
  const stamp = new Intl.DateTimeFormat('tr-TR',{hour:'2-digit',minute:'2-digit'}).format(now);
  $('#clock').textContent = stamp; $('#railClock').textContent = stamp;
  $('#today').textContent = new Intl.DateTimeFormat('tr-TR',{day:'2-digit',month:'short'}).format(now).toLocaleUpperCase('tr-TR');
  $('#editionDay').textContent = new Intl.DateTimeFormat('tr-TR',{day:'2-digit'}).format(now);
  $('#editionMonth').innerHTML = new Intl.DateTimeFormat('tr-TR',{month:'short',year:'numeric'}).format(now).replace(' ','<br>').toLocaleUpperCase('tr-TR');
}
function toast(message){ const el = $('#toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2600); }
async function copy(text, ok){ try{ await navigator.clipboard.writeText(text); toast(ok); }catch{ toast('Kopyalanamadı — metni elle seçip kopyala'); } }
function toggleWatch(id){
  if(watchlist.has(id)){ watchlist.delete(id); toast('Takip listesinden çıkarıldı'); }
  else { watchlist.add(id); toast('Takip listene eklendi ★'); }
  writeStore('fa.watch', watchlist); render(); if(dialog.open) updateDialogWatch();
}

$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('.tab'); if(!b) return; category = b.dataset.cat; broadcastPage = 0; renderCategoryTabs(deals); render(); });
$('#search').addEventListener('input', () => { broadcastPage = 0; render(); });
$('#sort').addEventListener('change', (e) => { sortMode = e.target.value; render(); });
$('#storeChips').addEventListener('click', (e) => { const b = e.target.closest('.store-chip'); if(!b) return; storeFilter = b.dataset.store; category = 'Tümü'; broadcastPage = 0; renderStoreDirectory(deals); renderCategoryTabs(deals); render(); });
$('#quickFilters').addEventListener('click', (e) => {
  const b = e.target.closest('[data-quick]'); if(!b) return;
  const id = b.dataset.quick;
  if(id === 'clear'){ quick.clear(); brandFilter = null; }
  else if(id === 'brand') brandFilter = null;
  else if(quick.has(id)) quick.delete(id); else quick.add(id);
  renderYerli();
  broadcastPage = 0; render();
});
$('#walletCards').addEventListener('click', (e) => {
  const b = e.target.closest('[data-card]'); if(!b) return;
  const id = b.dataset.card; if(myCards.has(id)) myCards.delete(id); else myCards.add(id);
  if(!myCards.size) quick.delete('mine');
  writeStore('fa.cards', myCards); renderWallet(); refreshFeature(deals); render();
});
$('#walletSummary').addEventListener('click', (e) => { if(!e.target.closest('[data-quick-set]')) return; quick.add('mine'); render(); $('#feed').scrollIntoView({behavior:'smooth'}); });
$('#feedList').addEventListener('click', (e) => {
  const w = e.target.closest('[data-watch]'); if(w){ toggleWatch(w.dataset.watch); return; }
  const b = e.target.closest('.inspect-button'); if(b){ openDeal(b.dataset.dealId); return; }
  if(e.target.closest('a,button')) return;
  const card = e.target.closest('.deal-card'); if(card && !document.body.classList.contains('broadcast-mode')) openDeal(card.dataset.dealId);
});
$('#yerliSection').addEventListener('click', (e) => {
  const b = e.target.closest('[data-brand]');
  if(b){ brandFilter = brandFilter === b.dataset.brand ? null : b.dataset.brand; broadcastPage = 0; renderYerli(); render(); if(brandFilter) $('#feed').scrollIntoView({behavior:'smooth'}); return; }
  if(e.target.closest('#yerliToggle')){ if(quick.has('yerli')) quick.delete('yerli'); else quick.add('yerli'); broadcastPage = 0; renderYerli(); render(); if(quick.has('yerli')) $('#feed').scrollIntoView({behavior:'smooth'}); }
});
$('#endCalendar').addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if(b) openDeal(b.dataset.open); });
$('#featureTitle').addEventListener('click', () => { const id = $('#featureTitle').dataset.dealId; if(id) openDeal(id); });
$('#featurePrev').addEventListener('click', () => moveFeature(-1));
$('#featureNext').addEventListener('click', () => moveFeature(1));
$('#calcInput').addEventListener('input', runCalc);
$('#dialogWatch').addEventListener('click', () => { if(activeDialogId) toggleWatch(activeDialogId); });
$('#dialogShare').addEventListener('click', () => { const item = deals.find(d => d.id === activeDialogId); if(item) copy(shareText(item), 'Paylaşım metni kopyalandı — Telegram veya WhatsApp’a yapıştırabilirsin'); });
$('#dialogIcs').addEventListener('click', () => {
  const item = deals.find(d => d.id === activeDialogId); if(!item || !item.end) return;
  const url = URL.createObjectURL(new Blob([icsFor(item)], { type:'text/calendar;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = `${item.id}-son-gun.ics`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000); toast('Takvim hatırlatıcısı indirildi — son günden bir gün önce uyarır');
});
let tickerPaused = false;
$('#tickerToggle').addEventListener('click', () => {
  tickerPaused = !tickerPaused; $('#ticker').classList.toggle('is-paused', tickerPaused);
  $('#tickerToggle').setAttribute('aria-pressed', String(tickerPaused));
  $('#tickerToggle').setAttribute('aria-label', tickerPaused ? 'Alt yazıyı oynat' : 'Alt yazıyı durdur');
  $('#tickerToggle').textContent = tickerPaused ? '▶ OYNAT' : 'Ⅱ DURDUR';
});
$('#copyComment').addEventListener('click', () => copy($('#copyComment').dataset.comment, 'Yorum kopyalandı — YouTube yorumlarına yapıştırabilirsin'));
$('#resumeStream').addEventListener('click', () => { dialog.close(); toast('YouTube sekmene dönüp yayını kaldığın yerden sürdürebilirsin'); });
$('#fullscreen').addEventListener('click', async () => {
  const active = document.body.classList.toggle('broadcast-mode'); render();
  try{ if(active && !document.fullscreenElement) await document.documentElement.requestFullscreen(); else if(!active && document.fullscreenElement) await document.exitFullscreen(); }catch{}
  updateFullscreenLabel();
});
function updateFullscreenLabel(){
  const active = document.body.classList.contains('broadcast-mode');
  $('#fullscreen').innerHTML = active ? '⛶ <span>YAYIN MODUNDAN ÇIK</span>' : '⛶ <span>TAM EKRAN</span>';
  $('#fullscreen').setAttribute('aria-label', active ? 'Yayın modundan çık' : 'Tam ekran yayın modunu aç');
}
document.addEventListener('fullscreenchange', () => { if(!document.fullscreenElement && document.body.classList.contains('broadcast-mode')){ document.body.classList.remove('broadcast-mode'); render(); } updateFullscreenLabel(); });
document.addEventListener('keydown', (e) => {
  if(e.key === 'Escape' && document.body.classList.contains('broadcast-mode')){ document.body.classList.remove('broadcast-mode'); if(document.fullscreenElement) document.exitFullscreen(); updateFullscreenLabel(); render(); }
  if(e.key === '/' && document.activeElement !== $('#search') && !dialog.open){ e.preventDefault(); $('#search').focus(); }
});
function youtubeDescription(){
  const pool = activeDeals().filter(d => !GENERIC_OFFER.test(d.offer || '') && !isUpcoming(d) && !d.friend);
  const picked = freshOrder(pool, 60);
  const friends = [...new Map(activeDeals().filter(d => d.friend).map(d => [merchantKey(d.store), d])).values()];
  const fmt = (d) => { const n = daysLeft(d); return `${originBadge(d)}${merchantKey(d.store)} · ${d.oldPrice?`${tl(d.oldPrice)} → ${tl(d.newPrice)}`:d.offer}${d.end&&!d.live?` · son gün ${fmtShort.format(parseDate(d.end))}${n!==null&&n<=2?' ⏰':''}`:''}\n${d.url}`; };
  const head = `🛍️ FIRSAT AKIŞI · ${fmtLong.format(new Date())} canlı yayınındaki fırsatlar\nYayında ${activeDeals().length} aktif kampanya dönüyor; öne çıkanların bağlantıları aşağıda. 🇹🇷 yerli, 🌍 yabancı menşeli marka.\n\n`;
  const foot = `\n\n⚠️ Fırsat Akışı bağımsız bir yayındır; markalarla ücretli iş birliği yoktur. Fiyat, stok ve kampanya koşullarını her zaman mağazanın kendi sayfasından doğrulayın.\n👍 Beğen · 🔔 Abone ol · 💬 Yorumlara görmek istediğin mağazayı yaz\n📲 Her yerde @mranduv · Instagram · X (Twitter) · TikTok · YouTube · Twitch · Kick · Spotify`;
  const friendBlock = friends.length ? `\n\n🤝 DOST VİTRİNİ — yayıncının tanıdıklarına ait mağazalar (ücretli iş birliği değildir)\n${friends.map(d => `${d.store}: ${d.url.replace(/\/product\/.*$/, '/')}`).join('\n')}` : '';
  let body = '', count = 0;
  for(const d of picked){ const line = fmt(d) + '\n\n'; if((head + body + line + friendBlock + foot).length > 4900) break; body += line; count++; }
  return { text: head + body.trimEnd() + friendBlock + foot, count };
}
let lastSources = [];
const SOURCE_ALIASES = { 'A101 Ekstra':'A101', 'Cepte ŞOK':'ŞOK', 'Vatan':'Vatan Bilgisayar', 'World':'Worldcard', 'Maximum':'Maximum (İş Bankası)', 'Bonus':'Bonus (Garanti BBVA)', 'Axess':'Axess (Akbank)', 'Worldcard':'Worldcard (Yapı Kredi)', 'Shell ClubSmart':'Shell', 'GeForce NOW · GAME+':'GeForce NOW (GAME+)' };
function sourceListText(){
  // Mağaza başına tek bağlantı: önce kampanya sayfası, sonra canlı tarama kaynağı.
  const map = new Map();
  const friendStores = new Set(deals.filter(d => d.friend).map(d => merchantKey(d.store)));
  const add = (name, url, base) => {
    if(!url || /\?.*(specials=1&infinite|freeGamesPromotions)|store-site-backend/.test(url)) return;
    let key = merchantKey(name).replace(/’/g, "'").replace(/\s*×.*$/, '').replace(/\s+(Kart|resmî.*|sezon sonu|en sevilenler|outlet|küçük ev aletleri|Ekim kataloğu)$/i, '').trim();
    while(SOURCE_ALIASES[key]) key = SOURCE_ALIASES[key];
    const prev = map.get(key);
    // Öncelik: markanın genel kampanya sayfası (canlı tarama kaynağı) > kısa kampanya bağlantısı > uzun derin bağlantı
    const score = base + (/kampanya|indirim|firsat|deals|special|free-games|paketler/i.test(url) ? 1 : 0) - url.length / 1000;
    if(!prev || score > prev.score) map.set(key, { name:key, url, score, yerli: YERLI.some(b => !b.off && b.re.test(trLower(key))), yabanci: YABANCI_RE.test(trLower(key)) });
  };
  lastSources.forEach(s => add(s.name, s.url, 3));
  deals.filter(d => !d.live).forEach(d => add(d.store, d.url, 1));
  add('Steam', 'https://store.steampowered.com/specials', 3); add('Epic Games', 'https://store.epicgames.com/tr/free-games', 3);
  add('Fenerium', 'https://www.fenerium.com/', 4); add('Togg', 'https://www.togg.com.tr/', 4); add('IKEA', 'https://www.ikea.com.tr/hediye-ceki-kampanya-kosullari', 4);
  add('LC Waikiki', 'https://www.lcw.com/', 4); add('Tchibo', 'https://www.tchibo.com.tr/categories/indirim/secili-urunlerde-3-al-2-ode', 4);
  const rows = [...map.values()].filter(r => !friendStores.has(r.name)).sort((a,b) => a.name.localeCompare(b.name,'tr'));
  const friendRows = [...friendStores].map(n => { const d = deals.find(x => x.friend && merchantKey(x.store) === n); return `🤝 ${n}: ${d.url.replace(/\/product\/.*$/, '/')}`; });
  const head = `🔗 FIRSAT AKIŞI · KAYNAK MAĞAZALAR (${rows.length})\nYayındaki fırsatların resmî kampanya sayfaları. 🇹🇷 = yerli marka · 🌍 = yabancı menşeli.\n\n`;
  const body = rows.map(r => `${r.yerli?'🇹🇷 ':r.yabanci?'🌍 ':''}${r.name}: ${r.url}`).join('\n')
    + (friendRows.length ? `\n\n🤝 Dost vitrini (yayıncının tanıdıklarına ait, ücretli iş birliği değildir):\n${friendRows.join('\n')}` : '');
  return { text: head + body + `\n\n⚠️ Fiyat, stok ve koşulları her zaman mağazanın kendi sayfasından doğrulayın.`, count: rows.length };
}
$('#srcList') && $('#srcList').addEventListener('click', () => { const { text, count } = sourceListText(); copy(text, `Kaynak listesi kopyalandı — ${count} mağaza (${text.length} karakter) · sabit yoruma yapıştırabilirsin`); });
$('#ytDesc') && $('#ytDesc').addEventListener('click', () => { const { text, count } = youtubeDescription(); copy(text, `YouTube açıklaması kopyalandı — ${count} fırsat, bağlantılarıyla (${text.length} karakter)`); });
$('#share').addEventListener('click', () => copy(location.href, 'Bağlantı kopyalandı'));
document.querySelectorAll('.channel-button').forEach(b => b.addEventListener('click', () => toast(`${b.dataset.name} kanalı henüz bağlanmadı — fırsat detayındaki “Paylaşım metni” ile elle paylaşabilirsin`)));

/* ───── canlı kaynak ───── */
let liveFailures = 0, firstScanTimer = null;
// Veri adresi: bilgisayarda boş (aynı sunucu); telefon uygulamasında config.js → NATIVE_API.
const API_BASE = window.FA_API_BASE || '';
const NATIVE_APP = document.documentElement.classList.contains('native');
window.FA_LINK = { down:false, checkedAt:null };
async function loadLiveDeals(){
  let data;
  try{
    const response = await fetch(API_BASE + '/api/deals', { cache:'no-store' });
    if(!response.ok) throw new Error('Akış alınamadı');
    data = await response.json();
    liveFailures = 0; window.FA_LINK.down = false; window.FA_LINK.checkedAt = data.checkedAt || null;
  }catch{
    liveFailures++; window.FA_LINK.down = true;
    // Tek seferlik bir aksaklıkta canlı başlıkları silme; 3 kez üst üste ulaşılamazsa servis kapalı say.
    if(liveFailures >= 3){
      const curated = deals.filter(d => !d.live); deals.splice(0, deals.length, ...curated);
      $('#sourceStatus').textContent = NATIVE_APP ? 'Sunucuya ulaşılamıyor · internet bağlantını kontrol et; seçilmiş ve tarihli kampanyalar gösteriliyor.' : 'Yerel servise ulaşılamıyor · seçilmiş ve tarihli kampanyalar gösteriliyor. Terminalde ./start.sh çalışıyor mu?';
      $('#updateTime').textContent = NATIVE_APP ? 'BAĞLANTI YOK' : 'YEREL SERVİS KAPALI';
      $('#airLabel').textContent = `${activeDeals().length} AKTİF KAMPANYA`;
      $('#checkedAt').textContent = `SEÇİLMİŞ AKIŞ · ${activeDeals().length} KAMPANYA`;
    } else {
      deals.forEach(d => { if(d.live) d.stale = true; });
      $('#airLabel').textContent = 'BAĞLANTI BEKLENİYOR';
    }
    renderAll(); return;
  }
  try{
    const curated = deals.filter(d => !d.live);
    if(!data.checkedAt){
      // Sunucu yeni açıldı, ilk tarama sürüyor (yaklaşık 15–30 sn).
      $('#airLabel').textContent = 'İLK TARAMA SÜRÜYOR';
      $('#updateTime').textContent = 'TARANIYOR…';
      $('#sourceStatus').textContent = `Sunucu yeni açıldı, ${data.sourceCount || ''} kaynak taranıyor · birkaç saniye içinde canlı başlıklar gelecek`;
      clearTimeout(firstScanTimer); firstScanTimer = setTimeout(loadLiveDeals, 5000);
      return;
    }
    const checkAge = (Date.now() - new Date(data.checkedAt).getTime()) / 60000;
    const stale = !Number.isFinite(checkAge) || checkAge > 20;
    const curatedKeys = new Set(curated.map(d => d.title.toLocaleLowerCase('tr-TR')));
    const live = (data.deals || []).filter(d => d && d.title && !curatedKeys.has(d.title.toLocaleLowerCase('tr-TR'))).filter(d => !garbledTitle(d.title)).map(d => ({ ...d, offer: niceOffer(saneOffer(d.offer)), stale: stale || !!d.cached }));
    deals.splice(0, deals.length, ...live, ...curated); yerliCache.clear(); boykotCache.clear();
    const sources = data.sources || [];
    const ok = sources.filter(s => s.ok).length, total = sources.length;
    const kept = sources.filter(s => !s.ok && s.items).length;
    $('#updateTime').textContent = new Intl.DateTimeFormat('tr-TR',{hour:'2-digit',minute:'2-digit'}).format(new Date(data.checkedAt)) + ' · SON TARAMA';
    $('#airLabel').textContent = stale ? 'TARAMA ESKİ' : ok ? `CANLI · ${ok}/${total} KAYNAK` : 'CANLI KAYNAK YOK';
    const blocked = sources.filter(s => !s.ok).map(s => merchantKey(s.name));
    $('#sourceStatus').textContent = `${ok}/${total} kaynak yanıt verdi · ${live.length} canlı başlık${kept?` (${kept} kaynağın son başarılı taraması korunuyor)`:''} · ${stale?'son tarama '+Math.max(1,Math.round(checkAge))+' dk önce':'15 dk arayla taranır'}${blocked.length?' · yanıt yok: '+blocked.slice(0,3).join(', ')+(blocked.length>3?` +${blocked.length-3}`:''):''}`;
    $('#checkedAt').textContent = `${ok}/${total} AÇIK KAYNAK BAĞLI · ${curated.filter(d=>!isExpired(d)).length} SEÇİLMİŞ KAMPANYA`;
    lastSources = sources; renderSourceHealth(sources);
  }catch(err){ console.error('Canlı akış işlenemedi', err); }
  renderAll();
}
function renderSourceHealth(sources){
  const el = $('#sourceHealth'); if(!el || !sources) return;
  el.innerHTML = sources.map(s => `<span class="${s.ok ? (s.items ? 'ok' : 'empty') : 'down'}" title="${escapeHTML(s.ok ? `${s.items} başlık · ${s.elapsedMs} ms` : (s.error || 'yanıt yok'))}">${escapeHTML(merchantKey(s.name))}<b>${s.ok ? s.items : '×'}</b></span>`).join('');
  $('#healthWrap').hidden = false;
}
$('#refreshDeals').addEventListener('click', async () => {
  try{ await fetch(API_BASE + '/api/refresh', { cache:'no-store' }); toast('Kaynaklar yeniden taranıyor…'); setTimeout(loadLiveDeals, 4000); }
  catch{ toast('Canlı servis kapalı — terminalde ./start.sh çalıştır'); }
});

/* ───── yayın modu: sayfa akışı ve ara ekranlar ───── */
const params = new URLSearchParams(location.search);
const PAGE_SECONDS = Math.min(60, Math.max(5, Number(params.get('sayfa')) || 12));   // her ekran en az 5 sn; varsayılan 12 (Borsa/Futbol ile aynı)
const INTERSTITIAL_EVERY = 4;            // her 4 sayfada bir ara ekran (sahneler dahil)
let broadcastTick = 0, interstitialIndex = 0, interstitialOpen = false;
function restartProgress(){
  const bar = $('#pageProgress'); if(!bar) return;
  bar.style.animation = 'none'; void bar.offsetWidth;
  bar.style.animation = `pageprogress ${PAGE_SECONDS}s linear forwards`;
}
function concrete(d){ return !GENERIC_OFFER.test(d.offer || ''); }
const INTERSTITIALS = [
  function sonGun(){
    const pool = activeDeals().filter(d => concrete(d) && !isUpcoming(d));
    let list = pool.filter(d => { const n = daysLeft(d); return n !== null && n <= 3; }).sort((a,b) => daysLeft(a) - daysLeft(b) || (b.value||0) - (a.value||0));
    let kicker = '⏰ SON GÜNLER', title = 'Kaçırmadan yetiş';
    if(list.length < 3){ list = pool.slice().sort((a,b) => (b.value||0) - (a.value||0)); kicker = '🏆 GÜNÜN EN BÜYÜK FIRSATLARI'; title = 'En yüksek kazanç'; }
    list = list.slice(0, 4);
    return `<div class="ix-kicker">${kicker}</div><h2 class="ix-title">${title}</h2><div class="ix-rows">${list.map(d => {
      const n = daysLeft(d);
      return `<div class="ix-row"><span class="ix-emoji">${d.emoji||'🎟️'}</span><div class="ix-text"><small>${escapeHTML(d.store)}${isYerli(d)?' · 🇹🇷 YERLİ':isYabanci(d)?' · 🌍 YABANCI':''}</small><b>${escapeHTML(d.title)}</b></div><div class="ix-offer">${offerHTML(d)}${n!==null&&!d.live?`<em>${n===0?'BUGÜN SON GÜN':n===1?'YARIN BİTİYOR':`${n} GÜN KALDI`}</em>`:''}</div></div>`;
    }).join('')}</div>`;
  },
  function yerliVitrin(){
    const pool = activeDeals();
    const counts = new Map();
    for(const d of pool) for(const b of yerliBrands(d)) counts.set(b.n, (counts.get(b.n)||0) + 1);
    const top = [...counts.entries()].sort((a,b) => b[1] - a[1]).slice(0, 14);
    const yd = pool.filter(isYerli);
    const star = yd.filter(concrete).sort((a,b) => (b.value||0) - (a.value||0))[0];
    return `<div class="ix-kicker">🇹🇷 YERLİ VE MİLLİ</div><h2 class="ix-title">Bugün <span>${counts.size}</span> yerli markada <span>${yd.length}</span> fırsat</h2>
      <div class="ix-brands">${top.map(([n,c]) => `<span>${escapeHTML(n)}<b>${c}</b></span>`).join('')}</div>
      ${star ? `<div class="ix-star"><span class="ix-emoji">${star.emoji||'🎟️'}</span><div class="ix-text"><small>${escapeHTML(star.store)} · ÖNE ÇIKAN</small><b>${escapeHTML(star.title)}</b></div><div class="ix-offer">${offerHTML(star)}</div></div>` : ''}`;
  },
  function kartlar(){
    const pool = activeDeals();
    const rows = CARD_PROGRAMS.map(c => {
      const list = pool.filter(d => (d.cards||[]).includes(c.id));
      return { c, n:list.length, v:list.reduce((s,d) => s + (d.value||0), 0) };
    }).filter(r => r.n).sort((a,b) => b.v - a.v);
    return `<div class="ix-kicker">💳 KARTINA GÖRE</div><h2 class="ix-title">Cüzdanındaki kart bu ay ne kazandırır?</h2>
      <div class="ix-cards">${rows.map(r => `<div class="ix-card wallet-${r.c.id.toLocaleLowerCase('tr-TR')}"><span class="wallet-mark">${r.c.mark}</span><b>${r.c.id}</b><small>${r.c.bank}</small><strong>${r.v ? tl(r.v) : 'Taksit'}</strong><em>${r.n} kampanya</em></div>`).join('')}</div>
      <p class="ix-foot">Tutarlar “’ye varan” en yüksek kazançların toplamıdır; katılım koşulları her kampanyada ayrıdır.</p>`;
  },
  function taraftar(){
    const list = spreadDeals(activeDeals().filter(d => d.category === 'Taraftar' && concrete(d)), 4, true).sort((a,b) => clubRank(a) - clubRank(b));
    if(!list.length) return INTERSTITIALS[0]();
    return `<div class="ix-kicker">⚽ TARAFTAR KÖŞESİ</div><h2 class="ix-title">Resmî kulüp mağazalarında fırsat</h2><div class="ix-rows">${list.map(d => {
      const n = daysLeft(d);
      return `<div class="ix-row club-${d.club||''}"><span class="ix-emoji">${d.emoji||'⚽'}</span><div class="ix-text"><small>${escapeHTML(d.store)}</small><b>${escapeHTML(d.title)}</b></div><div class="ix-offer">${offerHTML(d)}${n!==null&&n<=6?`<em>${n===0?'BUGÜN SON GÜN':`${n} GÜN KALDI`}</em>`:''}</div></div>`;
    }).join('')}</div><p class="ix-foot">Yalnız kulüplerin resmî mağazalarındaki ve resmî kart ortaklarındaki kampanyalar · koşulları mağazadan doğrula.</p>`;
  },
  function dostVitrini(){
    const list = spreadDeals(activeDeals().filter(d => d.friend), 3, false);
    if(!list.length) return INTERSTITIALS[0]();
    return `<div class="ix-kicker">🤝 DOST VİTRİNİ</div><h2 class="ix-title">Küçük işletmelere de bir göz at</h2><div class="ix-rows">${list.map(d => `<div class="ix-row ix-friend"><span class="ix-emoji">${d.emoji||'🛍️'}</span><div class="ix-text"><small>${escapeHTML(d.store)}</small><b>${escapeHTML(d.title)}</b></div><div class="ix-offer">${offerHTML(d)}</div></div>`).join('')}</div><p class="ix-foot">Bu mağazalar yayıncının tanıdıklarına aittir; ücretli iş birliği değildir. Bağlantılar açıklamada.</p>`;
  },
  function cagri(){
    const pool = activeDeals();
    return `<div class="ix-kicker">📣 FIRSAT AKIŞI CANLI</div><h2 class="ix-title">Fırsatları kaçırma!</h2>
      <div class="ix-cta"><div><span>👍</span><b>BEĞEN</b><small>Daha çok kişi görsün</small></div><div><span>🔔</span><b>ABONE OL</b><small>Yayın açılınca haberin olsun</small></div><div><span>💬</span><b>YORUM YAZ</b><small>Hangi mağazanın fırsatını görmek istersin?</small></div></div>
      <p class="ix-social">📲 Her yerde <b>@mranduv</b> · Instagram · X · TikTok · YouTube · Twitch · Kick · Spotify</p>
      <p class="ix-foot">Şu an <b>${pool.length}</b> aktif kampanya · <b>${pool.filter(d => { const n = daysLeft(d); return n !== null && n <= 2; }).length}</b> tanesi 3 gün içinde bitiyor · Fiyat, stok ve koşulları mağazanın kendi sayfasından doğrula.</p>`;
  }
];
function showInterstitial(){
  const host = $('#interstitial'); if(!host) return;
  host.innerHTML = `<div class="ix-inner">${INTERSTITIALS[interstitialIndex % INTERSTITIALS.length]()}</div>`;
  interstitialIndex++; interstitialOpen = true;
  host.hidden = false; host.classList.remove('show'); void host.offsetWidth; host.classList.add('show');
}
function hideInterstitial(){ const host = $('#interstitial'); if(host){ host.hidden = true; host.classList.remove('show'); } interstitialOpen = false; }
function broadcastStep(){
  if(!document.body.classList.contains('broadcast-mode')){ hideInterstitial(); return; }
  broadcastTick++;
  if(interstitialOpen){ hideInterstitial(); }
  else if(broadcastTick % INTERSTITIAL_EVERY === 0){ showInterstitial(); restartProgress(); return; }
  const pages = Math.max(1, Math.ceil(visibleDeals().length / PAGE_SIZE));
  broadcastPage = (broadcastPage + 1) % pages; render();
  restartProgress();
}
setInterval(broadcastStep, PAGE_SECONDS * 1000);
new MutationObserver(() => { refreshTicker(); requestAnimationFrame(retimeTicker); if(document.body.classList.contains('broadcast-mode')) restartProgress(); else hideInterstitial(); })
  .observe(document.body, { attributes:true, attributeFilter:['class'] });
// OBS / yayın için: http://127.0.0.1:8765/?yayin=1  → sayfa doğrudan yayın düzeninde açılır (tam ekran tuşuna gerek yok)
if(params.get('yayin') === '1'){ document.body.classList.add('broadcast-mode', 'obs'); render(); }

setClock(); setInterval(setClock, 30000);
renderAll(); updateFullscreenLabel();
if(location.protocol.startsWith('http') || API_BASE){ loadLiveDeals(); setInterval(loadLiveDeals, 60000); }
else { $('#sourceStatus').textContent = 'Dosyadan açıldı · canlı tarama için ./start.sh çalıştır'; $('#updateTime').textContent = 'ÖNİZLEME'; $('#airLabel').textContent = `${activeDeals().length} AKTİF KAMPANYA`; $('#checkedAt').textContent = `SEÇİLMİŞ AKIŞ · ${activeDeals().length} KAMPANYA`; }
// Tarih değişince (gece yarısı) etiketleri tazele
let lastDay = today().getTime();
setInterval(() => { if(today().getTime() !== lastDay){ lastDay = today().getTime(); renderAll(); } }, 60000);
