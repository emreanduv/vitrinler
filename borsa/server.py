#!/usr/bin/env python3
"""Borsa Vitrini — yerel veri servisi.

Fırsat Vitrini ile aynı mantık: Python 3 dışında kurulum gerekmez.
  python3 server.py            → http://127.0.0.1:8766  (yayın: /?yayin=1)
  python3 server.py --demo     → internetsiz önizleme; ekranda "DEMO VERİ" yazar

Fiyatlar : Google Finance hisse sayfaları (BIST verisi ~15 dk gecikmeli; robots.txt izinli).
Analizler: data/kaynaklar.json'daki RSS kaynakları (Investing.com yazar analizleri,
           Borsa Gündem, Bloomberg HT, Ekonomim, Dünya, AA). robots.txt izin vermezse atlanır.
API      : /api/market · /api/news · /api/chart?s=THYAO · /api/refresh · /saglik (sunucu sağlık kontrolü)
"""
import json, os, re, sys, time, math, random, threading, html, hashlib, gzip
import urllib.request, urllib.parse, urllib.robotparser
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.abspath(__file__))
WWW = os.path.join(ROOT, "www")
DATA = os.path.join(ROOT, "data")
CACHE = os.path.join(DATA, "cache.json")
PORT = int(os.environ.get("BORSA_PORT") or os.environ.get("PORT") or "8766")   # PORT: barındırma servisleri (Railway, Render, Fly…) verir
DEMO = "--demo" in sys.argv or os.environ.get("BORSA_DEMO") == "1"
IST = timezone(timedelta(hours=3))  # Türkiye 2016'dan beri sabit UTC+3
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36 BorsaAkisi/1.0"
BOT = "BorsaAkisi"

CONF = json.load(open(os.path.join(DATA, "hisseler.json"), encoding="utf-8"))
SOURCES = json.load(open(os.path.join(DATA, "kaynaklar.json"), encoding="utf-8"))["kaynaklar"]
STOCKS = {c: {"n": n, "sec": s, "x100": True} for c, n, s in CONF["hisseler"]}
# Tam liste (BIST TÜM, ~580 hisse) + resmî endeks üyelikleri: araclar/hisse_listesi.py KAP'tan üretir.
# Varsa: hızlı katman = resmî BIST 100 üyeleri; diğerleri yavaş katmanda yenilenir.
# hisseler.json'daki elle seçilmiş ad/sektörler korunur; BIST TÜM'de olmayan eski kodlar düşer.
try:
    _tum = json.load(open(os.path.join(DATA, "tum_hisseler.json"), encoding="utf-8"))
    _all = {row[0]: row for row in _tum["hisseler"]}
    _x100 = set(_tum.get("endeksler", {}).get("XU100") or [c for c in STOCKS])
    STOCKS = {c: v for c, v in STOCKS.items() if c in _all}
    for c, row in _all.items():
        n, sec = (list(row[1:]) + [None, None])[:2]
        if c not in STOCKS:
            STOCKS[c] = {"n": n or c, "sec": sec or "Diğer"}
        STOCKS[c]["x100"] = c in _x100
    for _k, _flag in (("XU030", "x30"), ("XU050", "x50")):
        for c in _tum.get("endeksler", {}).get(_k) or []:
            if c in STOCKS:
                STOCKS[c][_flag] = True
except FileNotFoundError:
    pass
CORE = [c for c in STOCKS if STOCKS[c]["x100"]]
WIDE = [c for c in STOCKS if not STOCKS[c]["x100"]]
MARKETS = {c: {"n": n, "y": y, "t": t} for c, n, y, t in CONF["piyasalar"]}

LOCK = threading.Lock()
STATE = {
    "quotes": {},       # kod → {p, pc, hi, lo, v, t, spark}
    "daily": {},        # kod → {form, m1}
    "priceUpdated": None, "priceError": None, "priceSource": "Google Finance",
    "news": [], "newsUpdated": None, "health": [],
}


def log(*a):
    print(datetime.now(IST).strftime("%H:%M:%S"), *a, flush=True)


# ───────────────────────── seans ─────────────────────────
def session(now=None):
    """BIST pay piyasası: 09:40 açılış seansı · 10:00–18:00 sürekli işlem · 18:00–18:10 kapanış.
    Resmî tatiller hesaba katılmaz (README'de not var)."""
    now = now or datetime.now(IST)
    wd, hm = now.weekday(), now.hour * 60 + now.minute
    if wd >= 5:
        return {"open": False, "code": "kapali", "label": "HAFTA SONU · PİYASA KAPALI"}
    if hm < 9 * 60 + 40:
        return {"open": False, "code": "once", "label": "SEANS 10:00'DA AÇILIYOR"}
    if hm < 10 * 60:
        return {"open": True, "code": "acilis", "label": "AÇILIŞ SEANSI"}
    if hm < 18 * 60:
        return {"open": True, "code": "acik", "label": "SEANS AÇIK"}
    if hm < 18 * 60 + 10:
        return {"open": True, "code": "kapanis", "label": "KAPANIŞ SEANSI"}
    return {"open": False, "code": "kapali", "label": "SEANS KAPANDI"}


# ───────────────────────── http yardımcıları ─────────────────────────
def get(url, timeout=12):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*", "Accept-Language": "tr-TR,tr;q=0.9", "Accept-Encoding": "gzip"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        raw = r.read()
        return gzip.decompress(raw) if r.headers.get("Content-Encoding") == "gzip" else raw


_robots = {}
def robots_ok(url):
    p = urllib.parse.urlparse(url)
    base = f"{p.scheme}://{p.netloc}"
    if base not in _robots:
        rp = urllib.robotparser.RobotFileParser()
        try:
            rp.parse(get(base + "/robots.txt", 8).decode("utf-8", "ignore").splitlines())
        except Exception:
            rp = None  # robots.txt okunamazsa standart gereği izin var sayılır
        _robots[base] = rp
    rp = _robots[base]
    return True if rp is None else rp.can_fetch(BOT, url)


# ───────────────────────── fiyatlar (Google Finance) ─────────────────────────
# Her hisse sayfası, sayfanın içine gömülü veriyle gelir: anlık fiyat, değişim, önceki kapanış,
# gün içi 5 dk çubukları ve son 1 ayın günlük kapanışları. robots.txt izin veriyor; BIST ~15 dk gecikmeli.
# Sayfalar sırayla, yavaş yavaş yenilenir (seansta her hisse ~5 dk'da bir), sunucuyu yormamak için.
def gsym(code):
    return MARKETS[code]["y"] if code in MARKETS else code + ":IST"


GF_BAR = re.compile(r'\[([\d\.]+),([\d\.]+),([\d\.]+),([\d\.]+),"(\d{4}-\d\d-\d\d)T[\d:]+[+\-]\d\d:\d\d",(\d+)\]')
GF_FX = re.compile(r'\["/g/[^"]+",null,"([^"]*)",\d+,null,\[([\-\d\.eE]+),([\-\d\.eE]+),([\-\d\.eE]+)[^\]]*\],null,([\-\d\.eE]+)')
GF_PT = re.compile(r'\[\[(\d{4}),(\d{1,2}),(\d{1,2}),(\d{1,2}),(\d{1,2}),null,null,\[[^\]]*\]\],\[([\-\d\.eE]+),')
GF_BACKOFF = {"until": 0}


def gf_parse(code, page):
    a, b = re.split(r"[:\-]", gsym(code), maxsplit=1)
    m = re.search(r'\["' + re.escape(a) + r'","' + re.escape(b) + r'"\],"[^"]*",\d+,(?:null|"[A-Z]*"),\[([\-\d\.e]+),([\-\d\.e]+),([\-\d\.e]+)[^\]]*\],null,([\-\d\.e]+)', page)
    if not m:
        # döviz / kripto sayfaları farklı: ["/g/..",null,"USD / TRY",3,null,[fiyat,değişim,%..],null,önceki,..."USD-TRY"]
        pair = f"{a} / {b}"
        for m2 in GF_FX.finditer(page):
            if pair in m2.group(1):
                m = m2
                break
    if not m:
        return None
    p, ch, chp, pc = (float(x) for x in m.groups()[-4:])
    # çubuk dizileri: önce gün içi (tek gün), sonra günlük (çok gün)
    runs, prev = [], None
    for bm in GF_BAR.finditer(page):
        if prev is None or bm.start() - prev > 200:
            runs.append([])
        runs[-1].append(bm.groups())
        prev = bm.end()
    points = not runs
    if points:
        # döviz/kripto çizgileri: [[yıl,ay,gün,saat,dk,null,null,[..]],[fiyat,...]] → (açılış, kapanış, yüksek, düşük, tarih, hacim) biçimine çevrilir
        prev = None
        for pm in GF_PT.finditer(page):
            if prev is None or pm.start() - prev > 300:
                runs.append([])
            y, mo, d, v = pm.group(1), pm.group(2), pm.group(3), pm.group(6)
            runs[-1].append((v, v, v, v, f"{y}-{int(mo):02d}-{int(d):02d}", "0"))
            prev = pm.end()
    intraday = next((r for r in runs if len({x[4] for x in r}) <= 2 and len(r) > 10), [])
    daily = next((r for r in runs if len({x[4] for x in r}) > 3), [])
    dcl = [float(x[1]) for x in daily]
    today = daily[-1] if daily and not points else None  # döviz çizgilerinde gün içi yüksek/düşük ayrı yok
    q = {"p": p, "pc": pc, "t": time.time(),
         "spark": [float(x[1]) for x in intraday][-100:] or [pc, p],
         "hi": float(today[2]) if today else (max(float(x[2]) for x in intraday) if intraday else p),
         "lo": float(today[3]) if today else (min(float(x[3]) for x in intraday) if intraday else p),
         "v": (float(today[5]) or None) if today else (sum(float(x[5]) for x in intraday) if intraday else None)}
    d = {}
    if len(dcl) >= 3:
        chs = [dcl[i] - dcl[i - 1] for i in range(1, len(dcl))]
        d = {"form": ["Y" if x > 0 else "D" if x < 0 else "S" for x in chs[-5:]], "m1": round((dcl[-1] / dcl[0] - 1) * 100, 2), "closes": dcl}
    return q, d


def gf_fetch(code):
    url = "https://www.google.com/finance/quote/" + gsym(code) + "?hl=tr"
    try:
        page = get(url, 20).decode("utf-8", "ignore")
    except urllib.error.HTTPError as e:
        if e.code in (429, 503):
            GF_BACKOFF["until"] = time.time() + 20 * 60
            log("Google Finance yavaşla dedi (", e.code, "); 20 dk ara veriliyor")
        return code, None
    except Exception:
        return code, None
    if "unusual traffic" in page or "/sorry/" in page[:3000]:
        GF_BACKOFF["until"] = time.time() + 30 * 60
        log("Google Finance doğrulama istedi; 30 dk ara veriliyor")
        return code, None
    try:
        return code, gf_parse(code, page)
    except Exception:
        return code, None


def tcmb_fx():
    """Yedek: Google'dan döviz okunamazsa TCMB'nin resmî günlük kur dosyası (günde bir kez güncellenir)."""
    try:
        root = ET.fromstring(get("https://www.tcmb.gov.tr/kurlar/today.xml"))
    except Exception:
        return
    for cur in root.findall("Currency"):
        code = {"USD": "USDTRY", "EUR": "EURTRY", "GBP": "GBPTRY"}.get(cur.get("Kod"))
        val = cur.findtext("ForexSelling")
        if code and val and code not in STATE["quotes"]:
            p = float(val)
            with LOCK:
                STATE["quotes"][code] = {"p": p, "pc": p, "hi": p, "lo": p, "v": None, "t": time.time(), "spark": [p, p], "src": "TCMB"}
    log("döviz için TCMB günlük kurları kullanıldı")


_last_try = {}


def refresh_prices(full=False):
    if time.time() < GF_BACKOFF["until"]:
        return
    core = list(MARKETS) + sorted(CORE)
    open_ = session()["open"]
    oldest = lambda arr, n: sorted(arr, key=lambda c: _last_try.get(c, 0))[:n]
    if full:
        batch = core  # açılışta hızlı katman bir kerede; geniş katman sırayla dolar
    else:
        # hızlı katman (BIST 100 + piyasalar): seansta ~5 dk'da bir · geniş katman: seansta ~45 dk'da bir
        # kapalıyken ikisi de yavaşça (saatte bir tur civarı)
        n_core = 6 if open_ else 1
        n_wide = (max(2, -(-len(WIDE) // 180)) if open_ else 2) if WIDE else 0
        if WIDE and not any(c in STATE["quotes"] for c in WIDE[:50]):
            n_wide = 8  # ilk doldurma
        batch = oldest(core, n_core) + oldest(WIDE, n_wide)
    for c in batch:
        _last_try[c] = time.time()
    ok = 0
    with ThreadPoolExecutor(max_workers=4) as ex:
        for code, res in ex.map(gf_fetch, batch):
            if not res:
                _last_try[code] = time.time() + 3600  # okunamayan sayfa: bir saat sonra tekrar denenir
                continue
            q, d = res
            ok += 1
            with LOCK:
                STATE["quotes"][code] = q
                if d:
                    STATE["daily"][code] = d
                STATE["priceUpdated"] = time.time()
                STATE["priceError"] = None
    if full:
        log(f"fiyat: {ok}/{len(batch)} sayfa okundu")
    if full and any(c not in STATE["quotes"] for c in ("USDTRY", "EURTRY", "GBPTRY")):
        tcmb_fx()
    if batch and ok == 0:
        with LOCK:
            STATE["priceError"] = "Fiyat kaynağı yanıt vermedi; son başarılı veriler gösteriliyor."
    if full:
        save_cache()


# ───────────────────────── analizler / haberler (RSS) ─────────────────────────
def tr_lower(s):
    return s.replace("I", "ı").replace("İ", "i").lower()


def tr_upper(s):
    return s.replace("i", "İ").replace("ı", "I").upper()


def tr_title(s):
    return " ".join(tr_upper(w[:1]) + tr_lower(w[1:]) for w in s.split())


GENERIC = {"MAVI", "BERA", "REEDR", "TSKB", "GENIL", "QUAGR", "KUYAS", "RALYH", "PASEU",
           "FENER", "BJKAS", "GSRAY", "TSPOR"}  # kulüp adları spor haberleriyle karışmasın: yalnız kodla eşleşir
EXTRA = {"THYAO": ["THY", "Türk Hava Yolları"], "EREGL": ["Erdemir", "Ereğli"], "BIMAS": ["BİM"], "ISCTR": ["İş Bankası", "İşbank"],
         "TUPRS": ["Tüpraş"], "SISE": ["Şişecam"], "SOKM": ["ŞOK Market", "Şok Market"], "KRDMD": ["Kardemir"],
         "GARAN": ["Garanti"], "YKBNK": ["Yapı Kredi"], "ASELS": ["Aselsan"], "TCELL": ["Turkcell"], "FROTO": ["Ford Otosan"]}
ALIASES = []
for code, info in STOCKS.items():
    if not info["x100"]:
        continue  # geniş listedeki şirket adları genel kelimelere benzeyebilir; onlar yalnız kodla eşleşir
    names = list(EXTRA.get(code, []))
    if code not in GENERIC:
        names.append(info["n"])
    for nm in set(names) | {tr_upper(n) for n in names}:
        if len(nm) >= 3:
            ALIASES.append((code, re.compile(r"(?<![\wÇĞİÖŞÜçğıöşü])" + re.escape(nm) + r"(?![a-zçğıöşü])(?!\s+(?:BBVA\s+)?(?:Yatırım|Menkul|Portföy))")))
CODE_RE = re.compile(r"\b([A-ZÇĞİÖŞÜ]{4,5})\b")

# Genel haber akışından yalnız borsa/piyasa başlıkları alınır (başlıkta güçlü piyasa kelimesi ya da hisse kodu).
RELEVANT = re.compile(r"borsa|bist|\bhisse(?!t|d)|endeks|halka arz|temettü|bedelsiz|sermaye artırım|pay geri alım|geri alım|tcmb|merkez bankas|\bppk\b|politika faizi|faiz karar|\bfaiz|dolar|\beuro\b|\bkur\b|kurlar|tahvil|eurobond|\bcds\b|enflasyon|\bkap\b|aracı kurum|hedef fiyat|bilanço|net kâr|net kar|\bspk\b|takas|viop|yatırımcı|piyasa|\bbanka|\bkâr\b|\bkârı|\bkredi|dezenflasyon|\bihracat|\bihale", re.I)
NOISE = re.compile(r"gözaltı|tutukla|cinayet|intihar|yaşamına son|ifadeleri|ifade verdi|kaza|magazin|transfer|teknik direktör|maç|yönetim kurulu görev dağılımı|ziyaret|yarışma|sanatı|kramp|hastalı|belirti|vitamin|diyet|beslenme|uykudan|uykusuz|\bağrı|kanser|tedavi|doktor|ilaç kullan|kalp krizi|tansiyon|kolesterol|burç|yemek tarif|hava durumu|meteoroloji|sağlıklı yaşam|cilt|saç dökül|euroleague|basketbol|voleybol", re.I)
# "altın" tek başına "altında / altından / çatı altında" gibi anlamlara da gelir: yalnız altın piyasası bağlamı varsa haber sayılır
GOLD_SURE = re.compile(r"\baltın(?:ın|ı)?\b")   # "altın / altının / altını" her zaman altın (maden)
GOLD = re.compile(r"\baltın")
GOLD_CTX = re.compile(r"gram altın|ons|çeyrek|cumhuriyet altın|külçe|kuyumcu|fiyat|rekor|zirve|\bdip|yüksel|düş|değer kazan|değer kaybet|senaryo|ibre|piyasa|yatırım|dolar|\$|\btl\b|kilogram|kg|gümüş|emtia|fed")


def relevant(title):
    tl = tr_lower(title)
    return bool(RELEVANT.search(tl) or GOLD_SURE.search(tl) or (GOLD.search(tl) and GOLD_CTX.search(tl)))
BROKER = re.compile(r"hedef fiyat|al tavsiye|tut tavsiye|sat tavsiye|tavsiye|model portf|aracı kurum|yatırım'?(ın|in)|menkul|takas|en çok alım", re.I)
OPINION = re.compile(r"analiz|yorum|değerlendir|uzman|ekonomist|stratejist|strateji|teknik görünüm|destek seviye|direnç|tahmin anketi|kritik seviye|senaryo|ne olacak|öngörü|tahmin|röportaj|köşe", re.I)
TAG = re.compile(r"<[^>]+>")


# ───── Resmî ve yerli-milli kurumlar: haberlerde öne çıkarılır (🇹🇷 rozeti, gelen kutusunda öncelik) ─────
KURUMLAR = [
    ("TCMB", r"\bTCMB\b|Merkez Bankas|\bPPK\b|Para Politikası Kurulu"),
    ("SPK", r"\bSPK\b|Sermaye Piyasası Kurulu"),
    ("BDDK", r"\bBDDK\b|Bankacılık Düzenleme"),
    ("KAP", r"\bKAP\b|Kamuyu Aydınlatma"),
    ("BIST", r"Borsa İstanbul|\bBIST\b|\bBİST\b"),
    ("TVF", r"Varlık Fonu|\bTVF\b"),
    ("Eximbank", r"Eximbank|EXIMBANK|Eximbankası"),
    ("TÜİK", r"\bTÜİK\b|\bTUİK\b|\bTUIK\b|İstatistik Kurumu"),
    ("Hazine", r"Hazine ve Maliye|Hazine'|Hazine’|\bHazine\b|Maliye Bakan"),
    ("Ticaret Bak.", r"Ticaret Bakan"),
    ("Sanayi Bak.", r"Sanayi ve Teknoloji"),
    ("Enerji", r"Enerji ve Tabii|\bEPDK\b|\bBOTAŞ\b|\bTPAO\b"),
    ("Savunma", r"Savunma Sanayii|\bSSB\b|ASELSAN|Aselsan|Roketsan|ROKETSAN|TUSAŞ|Baykar|BAYKAR|HAVELSAN|Havelsan|\bKAAN\b|MKE"),
    ("TOGG", r"\bTOGG\b|\bTogg\b"),
    ("TMSF", r"\bTMSF\b"),
    ("Rekabet", r"Rekabet Kurul"),
    ("TOKİ", r"\bTOKİ\b"),
    ("Takasbank", r"Takasbank|\bMKK\b|Merkezi Kayıt"),
    ("TİM", r"\bTİM\b|İhracatçılar Meclisi"),
    ("TOBB", r"\bTOBB\b"),
    ("KGF", r"\bKGF\b|Kredi Garanti Fonu"),
    ("Kalkınma B.", r"Kalkınma ve Yatırım Bankası|\bTKYB\b"),
    ("Kamu Bankası", r"Ziraat Bankası|Halkbank|Vakıfbank|VakıfBank"),
    ("Yatırım Ofisi", r"Yatırım Ofisi"),
    ("THY", r"Türk Hava Yolları|\bTHY\b"),
    ("TSPB", r"Sermaye Piyasaları Birliği|\bTSPB\b"),
]
KURUM_RX = [(k, re.compile(rx)) for k, rx in KURUMLAR]
YERLI_RX = re.compile(r"\byerli\b|\bYerli\b|\bmilli\b|\bMilli\b|yerlileştir|Türk malı|yerli ve milli", re.I)


def find_kurum(text):
    return [k for k, rx in KURUM_RX if rx.search(text)][:4]


def find_tickers(text):
    found = []
    for m in CODE_RE.finditer(text):
        if m.group(1) in STOCKS and m.group(1) not in found:
            found.append(m.group(1))
    for code, rx in ALIASES:
        if code not in found and rx.search(text):
            found.append(code)
    return found[:4]


TR_MON = {"oca": 1, "şub": 2, "mar": 3, "nis": 4, "may": 5, "haz": 6, "tem": 7, "ağu": 8, "eyl": 9, "eki": 10, "kas": 11, "ara": 12}


def parse_when(when):
    """RFC 822, ISO 8601 ya da TCMB'nin Türkçe biçimi ("1 Eki 2026 00:00:00")."""
    try:
        return parsedate_to_datetime(when).timestamp()
    except Exception:
        pass
    try:
        return datetime.fromisoformat(when.replace("Z", "+00:00")).timestamp()
    except Exception:
        pass
    m = re.match(r"(\d{1,2})\s+(\w{3})\w*\s+(\d{4})(?:\s+(\d{1,2}):(\d{2}))?", when.strip())
    if m and tr_lower(m.group(2))[:3] in TR_MON:
        return datetime(int(m.group(3)), TR_MON[tr_lower(m.group(2))[:3]], int(m.group(1)),
                        int(m.group(4) or 0), int(m.group(5) or 0), tzinfo=IST).timestamp()
    return None


def classify(src_type, title, desc):
    if src_type == "analiz":
        return "Uzman Analizi"
    if src_type == "resmi":
        return "Resmî Açıklama"
    if src_type == "yazar":
        return "Uzman Görüşü"  # köşe yazısı: yalnız piyasa ile ilgili başlıklar alınır
    if BROKER.search(title):
        return "Aracı Kurum"
    if OPINION.search(title):
        return "Uzman Görüşü"
    return "Piyasa Haberi"


def child(item, *names):
    for el in item:
        tag = el.tag.split("}")[-1].lower()
        if tag in names and (el.text or "").strip():
            return el.text.strip()
    return ""


def parse_feed(src, raw):
    root = ET.fromstring(raw)
    items = root.findall(".//item") or [e for e in root.iter() if e.tag.split("}")[-1] == "entry"]
    out = []
    for it in items[:60]:
        title = html.unescape(TAG.sub("", child(it, "title"))).strip()
        if not title:
            continue
        link = child(it, "link")
        if not link:
            for el in it:
                if el.tag.split("}")[-1] == "link" and el.get("href"):
                    link = el.get("href")
        desc = re.sub(r"\s+", " ", html.unescape(TAG.sub(" ", child(it, "description", "summary", "content"))).strip())
        author = html.unescape(child(it, "author", "creator", "name"))
        if "@" in author and "(" in author:
            author = author.split("(")[-1].rstrip(")")
        ts = parse_when(child(it, "pubdate", "published", "updated", "date")) or time.time()
        link = link.replace("http://www.tcmb.gov.tr", "https://www.tcmb.gov.tr")
        text = f"{title} {desc}"
        tick = find_tickers(text)
        if src["tur"] in ("haber", "yazar"):
            # genel akıştan yalnız borsa/piyasa başlıkları; asayiş/spor/etkinlik haberleri elenir
            code_in_title = any(c in title for c in tick)
            if NOISE.search(title) or not (code_in_title or relevant(title) or find_kurum(title)):
                continue
        if len(desc) > 420:
            desc = desc[:417].rsplit(" ", 1)[0] + "…"
        out.append({
            "id": hashlib.sha1((link or title).encode()).hexdigest()[:12],
            "title": title, "summary": desc if desc != title else "", "link": link,
            "source": src["ad"].split(" · ")[0], "feed": src["ad"], "author": author[:60],
            "kind": classify(src["tur"], title, desc), "time": ts, "tickers": tick,
            "kurum": find_kurum(text), "yerli": bool(find_kurum(text) or YERLI_RX.search(text)) or src["tur"] == "resmi",
        })
    return out


KAP_KEEP = re.compile(r"özel durum|geri alın|sermaye artır|kar payı|kâr payı|temettü|yeni iş ilişkisi|finansal rapor|derecelendirme|pay alım satım|birleşme|bölünme|devralma|ihale|sözleşme|yatırım|halka arz|bedelsiz|sorumluluk beyanı|faaliyet raporu|maddi duran|finansal duran|ortaklık", re.I)
KAP_DROP = re.compile(r"\bfon\b|fon gider|portföy|borçlanma aracı|kira sertifika|varant|sertifika|ihraç tavanı|katılma pay", re.I)


def ago_to_ts(txt):
    m = re.search(r"(\d+)\s*(sn|dk|dakika|sa|saat|gün|hafta)", txt)
    if not m:
        return time.time() if "önce" in txt else None
    n, u = int(m.group(1)), m.group(2)
    mult = {"sn": 1, "dk": 60, "dakika": 60, "sa": 3600, "saat": 3600, "gün": 86400, "hafta": 604800}[u]
    return time.time() - n * mult


def parse_kap(src, raw):
    """Bigpara 'KAP Haberleri' listesi: ***KOD*** ŞİRKET ADI (Bildirim türü) · '20 sa önce'."""
    page = raw.decode("utf-8", "ignore")
    out, seen = [], set()
    for m in re.finditer(r'<a class="news-card__title"[^>]*href="([^"]+)"[^>]*>(.*?)</a>(.{0,600})', page, re.S):
        href, text, tail = m.group(1), html.unescape(TAG.sub("", m.group(2))).strip(), m.group(3)
        t = re.match(r"\*{3}([A-Z0-9]{3,6})\*{3}\s*(.+?)\s*\((.+)\)\s*$", text)
        if not t or href in seen:
            continue
        seen.add(href)
        code, company, kind = t.group(1), t.group(2).strip(), t.group(3).strip()
        tracked = code in STOCKS
        if KAP_DROP.search(kind) or KAP_DROP.search(company) or not (tracked or KAP_KEEP.search(kind)):
            continue
        when = re.search(r"news-card__category-dot[^>]*>[^<]*</span>\s*([^<]+)<", tail)
        ts = ago_to_ts(when.group(1)) if when else None
        name = STOCKS[code]["n"] if tracked else re.sub(r"\s+A\.?Ş\.?$", "", tr_title(company), flags=re.I)
        out.append({
            "id": hashlib.sha1(href.encode()).hexdigest()[:12],
            "title": f"{code} · {name}: {kind}", "summary": f"{company} Kamuyu Aydınlatma Platformu'na “{kind}” bildirimi gönderdi.",
            "link": urllib.parse.urljoin(src["url"], href), "source": "KAP", "feed": src["ad"], "author": "",
            "kind": "KAP Bildirimi", "time": ts or time.time(), "tickers": [code] if tracked else [], "code": code,
            "kurum": ["KAP"], "yerli": True,
        })
    return out


# ───── Resmî kurumların RSS'i olmayan duyuru sayfaları için genel okuyucu ─────
# Sayfadaki bağlantılardan, yakınında tarih bulunanları duyuru sayar (menü bağlantılarında tarih olmaz).
TR_AYLAR = {"ocak": 1, "şubat": 2, "mart": 3, "nisan": 4, "mayıs": 5, "haziran": 6, "temmuz": 7, "ağustos": 8, "eylül": 9, "ekim": 10, "kasım": 11, "aralık": 12}
D_NUM = re.compile(r"\b(\d{1,2})[./-](\d{1,2})[./-](20\d\d)\b|\b(20\d\d)-(\d{2})-(\d{2})\b")
D_TXT = re.compile(r"\b(\d{1,2})\s+(Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık|OCAK|ŞUBAT|MART|NİSAN|MAYIS|HAZİRAN|TEMMUZ|AĞUSTOS|EYLÜL|EKİM|KASIM|ARALIK)\s+(20\d\d)\b")
A_TAG = re.compile(r'<a\b[^>]*href="([^"#]+)"[^>]*>(.*?)</a>', re.S | re.I)


def find_date(chunk):  # (yedek yardımcı)
    best = None
    for m in D_NUM.finditer(chunk):
        try:
            d = datetime(int(m.group(3)), int(m.group(2)), int(m.group(1)), 12, tzinfo=IST) if m.group(1) else datetime(int(m.group(4)), int(m.group(5)), int(m.group(6)), 12, tzinfo=IST)
            best = best or d.timestamp()
        except ValueError:
            pass
    for m in D_TXT.finditer(chunk):
        try:
            best = best or datetime(int(m.group(3)), TR_AYLAR[tr_lower(m.group(2))], int(m.group(1)), 12, tzinfo=IST).timestamp()
        except (ValueError, KeyError):
            pass
    return best


def _date_of(m):
    try:
        if m.re is D_TXT:
            return datetime(int(m.group(3)), TR_AYLAR[tr_lower(m.group(2))], int(m.group(1)), 12, tzinfo=IST).timestamp()
        if m.group(1):
            return datetime(int(m.group(3)), int(m.group(2)), int(m.group(1)), 12, tzinfo=IST).timestamp()
        return datetime(int(m.group(4)), int(m.group(5)), int(m.group(6)), 12, tzinfo=IST).timestamp()
    except (ValueError, KeyError):
        return None


def parse_duyuru(src, raw):
    page = raw.decode("utf-8", "ignore")
    host = urllib.parse.urlparse(src["url"]).netloc.replace("www.", "")
    now = time.time()
    anchors = []
    for m in A_TAG.finditer(page):
        href, text = m.group(1), re.sub(r"\s+", " ", html.unescape(TAG.sub(" ", m.group(2)))).strip()
        if not (22 <= len(text) <= 240) or href.startswith(("javascript", "mailto", "tel")):
            continue
        link = urllib.parse.urljoin(src["url"], href)
        if host not in urllib.parse.urlparse(link).netloc or re.search(r"\.(css|js|png|jpg|svg)$", link, re.I):
            continue
        anchors.append([m.start(), m.end(), link, text, None, 10 ** 9])
    if not anchors:
        return []
    # her tarih en yakın bağlantıya verilir (300 karakter içinde); tarihsiz bağlantılar (menüler) düşer
    dates = [(d.start(), d.end(), _date_of(d)) for rx in (D_NUM, D_TXT) for d in rx.finditer(page)]
    for ds, de, ts in dates:
        if not ts:
            continue
        best, bd = None, 301
        for a in anchors:
            dist = 0 if (a[0] <= ds and de <= a[1]) else min(abs(ds - a[1]), abs(a[0] - de))
            if dist < bd:
                best, bd = a, dist
        if best is not None and bd < best[5]:
            best[4], best[5] = ts, bd
    out, seen = [], set()
    for _, _, link, text, ts, _ in anchors:
        if not ts or link in seen or ts > now + 2 * 86400 or ts < now - 400 * 86400:
            continue
        seen.add(link)
        title = D_NUM.sub("", D_TXT.sub("", text)).strip(" -–|·:") or text
        out.append({
            "id": hashlib.sha1(link.encode()).hexdigest()[:12], "title": title, "summary": "", "link": link,
            "source": src["ad"].split(" · ")[0], "feed": src["ad"], "author": "", "kind": "Resmî Açıklama",
            "time": ts, "tickers": find_tickers(title), "kurum": [src.get("kurum") or src["ad"]], "yerli": True,
        })
    out.sort(key=lambda x: -x["time"])
    return out[:30]


MAX_AGE = {"Uzman Görüşü": 7 * 86400, "Uzman Analizi": 120 * 86400, "Resmî Açıklama": 30 * 86400, "KAP Bildirimi": 2 * 86400}


def refresh_news():
    items, health = [], []
    def one(src):
        if not robots_ok(src["url"]):
            return src, None, "robots.txt izin vermiyor"
        try:
            raw = get(src["url"])
            got = parse_kap(src, raw) if src.get("bicim") == "kap" else parse_duyuru(src, raw) if src.get("bicim") == "duyuru" else parse_feed(src, raw)
            if src.get("kurum"):
                for it in got:
                    if src["kurum"] not in it["kurum"]:
                        it["kurum"] = [src["kurum"]] + it["kurum"][:3]
                    it["yerli"] = True
            return src, got, None
        except Exception as e:
            return src, None, type(e).__name__
    with ThreadPoolExecutor(max_workers=10) as ex:
        for src, got, err in ex.map(one, SOURCES):
            health.append({"name": src["ad"], "ok": got is not None, "count": len(got or []), "err": err, "url": src["url"]})
            items.extend(got or [])
    now = time.time()
    seen, uniq = set(), []
    for it in sorted(items, key=lambda x: -x["time"]):
        key = re.sub(r"\W+", "", tr_lower(it["title"]))[:70]
        # uzman analizleri ve resmî açıklamalar seyrek gelir, daha uzun tutulur; genel haberler 3 gün
        max_age = MAX_AGE.get(it["kind"], 3 * 86400)
        if key in seen or it["time"] < now - max_age:
            continue
        seen.add(key)
        uniq.append(it)
    with LOCK:
        if uniq:
            STATE["news"] = uniq[:300]
            STATE["newsUpdated"] = time.time()
        STATE["health"] = health
    log(f"analiz/haber: {len(uniq)} başlık, {sum(h['ok'] for h in health)}/{len(health)} kaynak")
    save_cache()


# ───────────────────────── demo verisi (internetsiz önizleme) ─────────────────────────
def demo_seed():
    rnd = random.Random(42)
    base = {"XU100": 12120, "XU050": 10950, "XU030": 13240, "XBANK": 15230, "USDTRY": 49.15, "EURTRY": 57.2, "GBPTRY": 65.9, "ONS": 4147, "GUMUS": 51.5, "BRENT": 88.4, "BTC": 121500}
    for c in list(STOCKS) + list(MARKETS):
        p = base.get(c) or round(math.exp(rnd.uniform(math.log(4), math.log(600))), 2)
        pc = p / (1 + rnd.uniform(-0.05, 0.05))
        walk, x = [], pc
        for _ in range(60):
            x *= 1 + rnd.uniform(-0.006, 0.0065)
            walk.append(round(x, 2))
        walk[-1] = p
        STATE["quotes"][c] = {"p": p, "pc": round(pc, 4), "hi": max(walk), "lo": min(walk), "v": rnd.randint(2, 900) * 1e5, "t": time.time(), "spark": walk}
        STATE["daily"][c] = {"form": [rnd.choice("YYDDS") for _ in range(5)], "m1": round(rnd.uniform(-14, 18), 2)}
    STATE["priceUpdated"] = time.time()
    STATE["priceSource"] = "DEMO (gerçek değil)"
    demo = [
        ("Uzman Analizi", "DEMO Analist", "THYAO'da teknik görünüm: kritik direnç bölgesi test ediliyor", ["THYAO"]),
        ("Aracı Kurum", "", "DEMO Yatırım ASELS için hedef fiyatını güncelledi", ["ASELS"]),
        ("Piyasa Haberi", "", "Borsa İstanbul güne yükselişle başladı, bankacılık endeksi öncü", []),
        ("Uzman Görüşü", "DEMO Ekonomist", "Faiz kararı öncesi piyasalarda beklentiler: hangi sektörler öne çıkar?", ["AKBNK", "GARAN"]),
        ("Uzman Analizi", "DEMO Analist", "EREGL ve KRDMD: çelik fiyatları hisselere nasıl yansır?", ["EREGL", "KRDMD"]),
        ("Piyasa Haberi", "", "FENER hissesinde hareketli seans: taraftar yatırımcı ilgisi sürüyor", ["FENER"]),
        ("Aracı Kurum", "", "DEMO Menkul model portföyüne iki yeni hisse ekledi", ["BIMAS", "TUPRS"]),
        ("Uzman Analizi", "DEMO Analist", "Altında rekor sonrası yön arayışı: gram altın için senaryolar", []),
        ("Piyasa Haberi", "", "Dolar/TL günü yatay seyirle tamamladı", []),
        ("Uzman Görüşü", "DEMO Strateji", "Enerji hisselerinde temettü sezonu öncesi değerlendirme", ["ENJSA", "AKSEN"]),
        ("Resmî Açıklama", "", "DEMO: SPK bülteninde iki yeni halka arza onay", []),
        ("Piyasa Haberi", "", "DEMO: TÜİK eylül ayı enflasyon verisini açıkladı", []),
        ("Piyasa Haberi", "", "DEMO: Türkiye Varlık Fonu yeni yatırım programını duyurdu", []),
        ("Piyasa Haberi", "", "DEMO: Türk Eximbank ihracatçılara yeni kredi paketi sundu", []),
        ("Piyasa Haberi", "", "DEMO: BDDK kredi kartı düzenlemesini güncelledi", []),
    ]
    now = time.time()
    STATE["news"] = [{"id": f"demo{i}", "title": t, "summary": "Bu bir DEMO kaydıdır; gerçek kaynaktan gelmez. Sunucuyu --demo olmadan başlatınca gerçek analizler ve haberler bu alana düşer.",
                      "link": "", "source": "DEMO", "feed": "DEMO", "author": a, "kind": k, "time": now - i * 1500, "tickers": tk}
                     for i, (k, a, t, tk) in enumerate(demo)]
    for it in STATE["news"]:
        it["kurum"] = find_kurum(it["title"]); it["yerli"] = bool(it["kurum"])
    STATE["newsUpdated"] = now
    STATE["health"] = [{"name": "DEMO", "ok": True, "count": len(demo), "err": None, "url": ""}]


def demo_tick():
    rnd = random.Random()
    with LOCK:
        for c, q in STATE["quotes"].items():
            q["p"] = round(q["p"] * (1 + rnd.uniform(-0.002, 0.0022)), 4)
            q["spark"] = (q["spark"] + [q["p"]])[-80:]
            q["hi"], q["lo"] = max(q["hi"], q["p"]), min(q["lo"], q["p"])
        STATE["priceUpdated"] = time.time()


# ───────────────────────── önbellek ─────────────────────────
def save_cache():
    if DEMO:
        return
    with LOCK:
        snap = {k: STATE[k] for k in ("quotes", "daily", "priceUpdated", "news", "newsUpdated")}
    try:
        tmp = CACHE + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(snap, f, ensure_ascii=False)
        os.replace(tmp, CACHE)
    except Exception as e:
        log("önbellek yazılamadı:", e)


def load_cache():
    try:
        snap = json.load(open(CACHE, encoding="utf-8"))
        STATE.update({k: v for k, v in snap.items() if k in STATE})
        log("önbellek yüklendi (son başarılı veriler)")
    except Exception:
        pass


# ───────────────────────── döngüler ─────────────────────────
WAKE = threading.Event()

def loop():
    last = {"n": 0, "c": 0}
    first = True
    while True:
        now = time.time()
        if DEMO:
            demo_tick()
        else:
            try:
                refresh_prices(full=first or WAKE.is_set())
            except Exception as e:
                log("fiyat döngüsü:", e)
            first = False
            if now - last["c"] >= 300:
                last["c"] = now
                save_cache()
            if now - last["n"] >= 600 or WAKE.is_set():
                last["n"] = now
                try: refresh_news()
                except Exception as e: log("haber döngüsü:", e)
        WAKE.clear()
        WAKE.wait(5 if DEMO else 15)


def market_payload():
    with LOCK:
        Q, D = STATE["quotes"], STATE["daily"]
        def row(code, info, kind):
            q = Q.get(code)
            if not q or not q.get("p"):
                return None
            pc = q.get("pc") or q["p"]
            chp = (q["p"] / pc - 1) * 100 if pc else 0
            d = D.get(code, {})
            return {"s": code, "n": info["n"], "sec": info.get("sec") or info.get("t"), "k": kind, "x100": info.get("x100", False), "x30": info.get("x30", False), "x50": info.get("x50", False), "p": q["p"], "pc": pc,
                    "ch": q["p"] - pc, "chp": round(chp, 2), "hi": q.get("hi"), "lo": q.get("lo"),
                    "v": q.get("v"), "tv": (q.get("v") or 0) * q["p"] if kind == "hisse" else None,
                    "spark": q.get("spark") or [], "form": d.get("form") or [], "m1": d.get("m1"), "t": q.get("t")}
        stocks = [r for r in (row(c, i, "hisse") for c, i in sorted(STOCKS.items())) if r]
        markets = [r for r in (row(c, i, i["t"]) for c, i in MARKETS.items()) if r]
        # gram altın / gram gümüş (TL) = ons fiyatı × dolar kuru ÷ 31,1035
        usd = Q.get("USDTRY", {})
        for code, ons_code, name in (("GRAM", "ONS", "Gram altın (TL)"), ("GRAMGUMUS", "GUMUS", "Gram gümüş (TL)")):
            ons = Q.get(ons_code, {})
            if usd.get("p") and ons.get("p"):
                k, kpc = usd["p"] / 31.1035, (usd.get("pc") or usd["p"]) / 31.1035
                g = {"s": code, "n": name, "sec": "emtia", "k": "emtia", "p": ons["p"] * k, "pc": (ons.get("pc") or ons["p"]) * kpc,
                     "spark": [x * k for x in ons.get("spark") or []], "form": [], "m1": None}
                g["ch"] = g["p"] - g["pc"]; g["chp"] = round((g["p"] / g["pc"] - 1) * 100, 2) if g["pc"] else 0
                markets.append(g)
        ORDER = ["XU100", "XU050", "XU030", "XBANK", "USDTRY", "EURTRY", "GBPTRY", "GRAM", "ONS", "GRAMGUMUS", "GUMUS", "BRENT", "BTC"]
        markets.sort(key=lambda m: ORDER.index(m["s"]) if m["s"] in ORDER else 99)
        upd, err, src = STATE["priceUpdated"], STATE["priceError"], STATE["priceSource"]
    stale = (not DEMO) and (upd is None or time.time() - upd > (300 if session()["open"] else 3 * 86400))
    return {"demo": DEMO, "updated": upd, "stale": stale, "error": err, "source": src, "delayMin": 0 if DEMO else 15,
            "session": session(), "stocks": stocks, "markets": markets, "clubs": CONF.get("kulupler", {}), "now": time.time()}


def news_payload():
    with LOCK:
        return {"demo": DEMO, "updated": STATE["newsUpdated"], "items": STATE["news"], "health": STATE["health"]}


# ───────────────────────── http ─────────────────────────
_RESP = {}   # kısa süreli yanıt önbelleği (telefonlar sık sorar; aynı yanıt 5 sn hazır ve sıkıştırılmış tutulur)


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=WWW, **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")  # mobil uygulama başka adresten çağırabilsin
        if self.path.startswith("/api/") or self.path.endswith((".js", ".css", ".html")) or self.path in ("/", "") or self.path.startswith("/?"):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def json(self, obj, code=200, key=None):
        now = time.time()
        hit = key and _RESP.get(key)
        if hit and now - hit[0] < 5:
            body, gz = hit[1], hit[2]
        else:
            body = json.dumps(obj() if callable(obj) else obj, ensure_ascii=False, separators=(",", ":")).encode()
            gz = gzip.compress(body, 6)
            if key:
                _RESP[key] = (now, body, gz)
        use_gz = "gzip" in (self.headers.get("Accept-Encoding") or "")
        out = gz if use_gz else body
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        if use_gz:
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Vary", "Accept-Encoding")
        self.send_header("Content-Length", str(len(out)))
        self.end_headers()
        self.wfile.write(out)

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        if u.path == "/api/market":
            return self.json(market_payload, key="market")
        if u.path == "/api/news":
            return self.json(news_payload, key="news")
        if u.path == "/api/refresh":
            if time.time() - _RESP.get("_refresh", 0) > 30:   # herkese açık sunucuda sık tetiklenmesin
                _RESP["_refresh"] = time.time()
                WAKE.set()
            return self.json({"ok": True})
        if u.path == "/saglik":
            return self.json({"ok": True, "demo": DEMO, "priceUpdated": STATE.get("priceUpdated"), "newsUpdated": STATE.get("newsUpdated"),
                              "session": session()["label"], "stocks": len(STATE["quotes"])})
        if u.path == "/api/chart":
            code = (urllib.parse.parse_qs(u.query).get("s") or [""])[0].upper()
            if code not in STOCKS and code not in MARKETS:
                return self.json({"error": "bilinmeyen kod"}, 404)
            if DEMO:
                return self.json({"s": code, "closes": STATE["quotes"].get(code, {}).get("spark", [])})
            with LOCK:
                closes = STATE["daily"].get(code, {}).get("closes", [])
            return self.json({"s": code, "closes": closes})
        return super().do_GET()


def main():
    if DEMO:
        demo_seed()
        log("DEMO modu: internet kullanılmaz, ekranda 'DEMO VERİ' yazar.")
    else:
        load_cache()
    threading.Thread(target=loop, daemon=True).start()
    try:
        srv = ThreadingHTTPServer(("0.0.0.0", PORT), H)
    except OSError:
        print(f"\n⚠️  {PORT} portu dolu. Eski sunucuyu kapat:  kill $(lsof -t -i:{PORT})\n")
        sys.exit(3)   # yayin-7-24.sh bu kodu görünce döngüyü durdurur
    print(f"\n📈 Borsa Vitrini hazır\n   Uygulama : http://127.0.0.1:{PORT}\n   Yayın    : http://127.0.0.1:{PORT}/?yayin=1  (OBS tarayıcı kaynağı 1920×1080)\n")
    srv.serve_forever()


if __name__ == "__main__":
    main()
