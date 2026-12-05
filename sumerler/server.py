#!/usr/bin/env python3
"""Sümer Vitrini — yerel veri servisi.

Fırsat Vitrini, Borsa Vitrini ve Futbol Vitrini ile aynı mantık: Python 3 dışında kurulum gerekmez.
  python3 server.py            → http://127.0.0.1:8768  (yayın: /?yayin=1)
  python3 server.py --demo     → internetsiz önizleme; ekranda "DEMO" yazar

Tabletler : data/tabletler.json — yayının omurgası (serbest Türkçe anlatım + künye). Dosyayı VS Code'da
            değiştirip kaydetmek yeter; sunucu değişikliği kendisi görür, ekran bir sonraki turda yeniler.
ETCSL     : Oxford'un Sümer Edebiyatı Elektronik Metin Külliyatı (etcsl.orinst.ox.ac.uk). Her tablet için
            İngilizce çeviriden kısa bir açılış alıntısı ve toplam satır sayısı çekilir (günde bir).
Wikipedia : tablet ve tanrı sayfalarının özeti ve görseli (önce Türkçe, yoksa İngilizce; günde bir).
Haberler  : data/kaynaklar.json'daki arkeoloji RSS kaynakları — yalnız Mezopotamya ile ilgili başlıklar (30 dk).
Bugün/O Gün: data/esler.json'daki gündem RSS'leri × eşleşme kuralları (20 dk). Ölüm/kaza/şiddet başlıkları asla eşleşmez.
CDLI      : saatte bir rastgele, fotoğraflı ve yazılı gerçek bir tablet (cdli.mpiwg-berlin.mpg.de).
Etkileşim : /panel.html (isim, oylama, sahne) + isteğe bağlı YouTube canlı sohbeti (data/ayarlar.json).
API       : /api/corpus · /api/news · /api/canli · /api/refresh · POST /api/isim · /api/oylama · /api/oy · /api/komut
"""
import json, os, re, sys, time, threading, html, hashlib, gzip, unicodedata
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
PORT = int(os.environ.get("SUMER_PORT", "8768"))
DEMO = "--demo" in sys.argv or os.environ.get("SUMER_DEMO") == "1"
IST = timezone(timedelta(hours=3))
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36 SumerAkisi/1.0"
WIKI_UA = "SumerAkisi/1.0 (yerel yayin uygulamasi; Python urllib)"
BOT = "SumerAkisi"
DAY = 86400

LOCK = threading.Lock()
STATE = {"wiki": {}, "etcsl": {}, "news": [], "newsUpdated": None, "enrichUpdated": None, "health": [], "esle": [], "esleHealth": [], "cdli": []}
TAG = re.compile(r"<[^>]+>")


def log(*a):
    print(datetime.now(IST).strftime("%H:%M:%S"), *a, flush=True)


def tr_lower(s):
    return s.replace("I", "ı").replace("İ", "i").lower()


def plain(s):
    s = tr_lower(s or "").replace("ı", "i")
    s = unicodedata.normalize("NFKD", s)
    return re.sub(r"\s+", " ", "".join(c for c in s if not unicodedata.combining(c))).strip()


# ───────────────────────── veri dosyaları (kaydedince kendiliğinden yenilenir) ─────────────────────────
_files = {}


def data(name):
    path = os.path.join(DATA, name)
    try:
        mt = os.path.getmtime(path)
    except OSError:
        return {}
    hit = _files.get(name)
    if hit and hit[0] == mt:
        return hit[1]
    try:
        obj = json.load(open(path, encoding="utf-8"))
    except Exception as e:
        log(f"⚠️  {name} okunamadı (JSON hatası?): {e}")
        return hit[1] if hit else {}
    if hit:
        log(f"↻ {name} yeniden yüklendi")
    _files[name] = (mt, obj)
    return obj


def tablets():
    return data("tabletler.json").get("tabletler", [])


def gods():
    return data("tanrilar.json").get("tanrilar", [])


# ───────────────────────── http yardımcıları ─────────────────────────
def get(url, timeout=15, ua=UA):
    req = urllib.request.Request(url, headers={"User-Agent": ua, "Accept": "*/*", "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.8", "Accept-Encoding": "gzip"})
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


def clip(s, n):
    s = re.sub(r"\s+", " ", s or "").strip()
    if len(s) <= n:
        return s
    cut = s[:n]
    dot = max(cut.rfind(". "), cut.rfind("; "))
    return (cut[:dot + 1] if dot > n * 0.55 else cut.rsplit(" ", 1)[0] + "…").strip()


# ───────────────────────── Wikipedia özetleri ─────────────────────────
def wiki_one(spec):
    for lang in ("tr", "en"):
        title = (spec or {}).get(lang)
        if not title:
            continue
        url = f"https://{lang}.wikipedia.org/api/rest_v1/page/summary/{urllib.parse.quote(title.replace(' ', '_'), safe='')}"
        try:
            j = json.loads(get(url, 12, WIKI_UA).decode("utf-8", "ignore"))
        except Exception:
            continue
        if j.get("type") == "disambiguation" or not j.get("extract"):
            continue
        thumb = (j.get("thumbnail") or {}).get("source") or ""
        return {"ok": True, "lang": lang, "title": j.get("title") or title, "extract": clip(j.get("extract"), 420),
                "thumb": thumb, "url": ((j.get("content_urls") or {}).get("desktop") or {}).get("page", ""), "t": time.time()}
    return {"ok": False, "t": time.time()}


# ───────────────────────── ETCSL (Oxford) ─────────────────────────
# Birinci baskı çeviri sayfası: 1.4.1 → section1/tr141.htm · ikinci baskı: cgi-bin/etcsl.cgi?text=t.1.4.1
def etcsl_urls(no):
    return (f"https://etcsl.orinst.ox.ac.uk/section{no.split('.')[0]}/tr{no.replace('.', '')}.htm",
            f"https://etcsl.orinst.ox.ac.uk/cgi-bin/etcsl.cgi?text=t.{no}#")


LINENO = re.compile(r"^\s*(\d{1,4}[A-Za-z]?(?:\s*[-–]\s*\d{1,4}[A-Za-z]?)?)\s*[.:)]?\s+(\S.{30,})$", re.S)


def etcsl_parse(raw):
    text = raw.decode("utf-8", "ignore")
    text = re.sub(r"(?is)<(script|style|head)\b.*?</\1>", " ", text)
    paras = []
    for blk in re.split(r"(?i)<p\b[^>]*>|<br\s*/?>\s*<br\s*/?>|</p>", text):
        t = re.sub(r"\s+", " ", html.unescape(TAG.sub(" ", blk))).strip()
        if t:
            paras.append(t)
    numbered = [(m.group(1), m.group(2)) for m in (LINENO.match(p) for p in paras) if m]
    last = 0
    for rng, _ in numbered:
        for n in re.findall(r"\d+", rng):
            last = max(last, int(n))
    if numbered:
        rng, body = numbered[0]
        return {"ok": True, "excerpt": clip(body, 260), "range": rng.replace(" ", ""), "lines": last or None}
    body = next((p for p in paras if len(p) > 90 and not re.search(r"(?i)copyright|etcsl|catalogue|navigation", p)), "")
    return {"ok": bool(body), "excerpt": clip(body, 260), "range": "", "lines": None}


def etcsl_one(no):
    first, second = etcsl_urls(no)
    out = {"ok": False, "url": first, "url2": second, "t": time.time()}
    for url in (first, second):
        if not robots_ok(url):
            out["err"] = "robots.txt izin vermiyor"
            continue
        try:
            got = etcsl_parse(get(url, 20))
        except Exception as e:
            out["err"] = type(e).__name__
            continue
        if got["ok"]:
            out.update(got, url=url)
            return out
    return out


def refresh_enrich(force=False):
    now = time.time()
    with LOCK:
        wiki, etc = dict(STATE["wiki"]), dict(STATE["etcsl"])
    jobs = []
    for t in tablets():
        if t.get("wiki") and (force or now - wiki.get("t:" + t["id"], {}).get("t", 0) > DAY):
            jobs.append(("wiki", "t:" + t["id"], t["wiki"]))
        if t.get("etcsl") and (force or now - etc.get(t["etcsl"], {}).get("t", 0) > DAY):
            jobs.append(("etcsl", t["etcsl"], t["etcsl"]))
    for g in gods():
        if g.get("wiki") and (force or now - wiki.get("g:" + g["id"], {}).get("t", 0) > DAY):
            jobs.append(("wiki", "g:" + g["id"], g["wiki"]))
    if not jobs:
        return

    def one(job):
        kind, key, arg = job
        return kind, key, (wiki_one(arg) if kind == "wiki" else etcsl_one(arg))
    with ThreadPoolExecutor(max_workers=4) as ex:  # kaynakları yormamak için az iş parçacığı
        res = list(ex.map(one, jobs))
    with LOCK:
        for kind, key, val in res:
            STATE[kind][key] = val
        STATE["enrichUpdated"] = time.time()
    ok_w = sum(1 for k, _, v in res if k == "wiki" and v.get("ok"))
    ok_e = sum(1 for k, _, v in res if k == "etcsl" and v.get("ok"))
    log(f"Wikipedia: {ok_w}/{sum(1 for k, *_ in res if k == 'wiki')} sayfa · ETCSL: {ok_e}/{sum(1 for k, *_ in res if k == 'etcsl')} metin")
    save_cache()


# ───────────────────────── arkeoloji haberleri ─────────────────────────
TR_MON = {"oca": 1, "şub": 2, "sub": 2, "mar": 3, "nis": 4, "may": 5, "haz": 6, "tem": 7, "ağu": 8, "agu": 8, "eyl": 9, "eki": 10, "kas": 11, "ara": 12}


def parse_when(when):
    when = (when or "").strip()
    if not when:
        return None
    try:
        return parsedate_to_datetime(when).timestamp()
    except Exception:
        pass
    try:
        return datetime.fromisoformat(when.replace("Z", "+00:00")).timestamp()
    except Exception:
        pass
    m = re.match(r"(\d{1,2})\s+(\w{3})\w*\s+(\d{4})(?:\s+(\d{1,2}):(\d{2}))?", when)
    if m and tr_lower(m.group(2))[:3] in TR_MON:
        return datetime(int(m.group(3)), TR_MON[tr_lower(m.group(2))[:3]], int(m.group(1)), int(m.group(4) or 0), int(m.group(5) or 0), tzinfo=IST).timestamp()
    return None


def child(item, *names):
    for el in item:
        if el.tag.split("}")[-1].lower() in names and (el.text or "").strip():
            return el.text.strip()
    return ""


def feed_items(raw):
    try:
        root = ET.fromstring(raw)
        items = root.findall(".//item") or [e for e in root.iter() if e.tag.split("}")[-1] == "entry"]
        out = []
        for it in items:
            link = child(it, "link")
            if not link:
                for el in it:
                    if el.tag.split("}")[-1] == "link" and el.get("href"):
                        link = el.get("href")
            out.append({"title": child(it, "title"), "link": link, "desc": child(it, "description", "summary"),
                        "when": child(it, "pubdate", "published", "updated", "date")})
        return out
    except ET.ParseError:
        pass
    text = raw.decode("utf-8", "ignore")
    out = []
    for blk in re.findall(r"<item\b.*?</item>|<entry\b.*?</entry>", text, re.S):
        def tag(n):
            m = re.search(rf"<{n}\b[^>]*>(.*?)</{n}>", blk, re.S | re.I)
            v = m.group(1) if m else ""
            return re.sub(r"^<!\[CDATA\[|\]\]>$", "", v.strip()).strip()
        link = tag("link")
        if not link:
            m = re.search(r'<link[^>]+href="([^"]+)"', blk)
            link = m.group(1) if m else ""
        out.append({"title": tag("title"), "link": link, "desc": tag("description") or tag("summary"), "when": tag("pubDate") or tag("published") or tag("updated")})
    return out


def keyword_re():
    keys = data("kaynaklar.json").get("anahtarlar", [])
    return re.compile(r"\b(" + "|".join(re.escape(plain(k)) for k in keys) + r")", re.I) if keys else re.compile(r"$^")


def parse_feed(src, raw, kw):
    out = []
    for it in feed_items(raw)[:80]:
        title = html.unescape(TAG.sub("", html.unescape(it["title"]))).strip()
        if not title:
            continue
        desc = re.sub(r"\s+", " ", html.unescape(TAG.sub(" ", html.unescape(it["desc"] or "")))).strip()
        hit = kw.search(plain(f"{title} {desc[:400]}"))
        if not hit:
            continue
        link = html.unescape(it["link"] or "").strip()
        ts = parse_when(it["when"]) or time.time()
        out.append({"id": hashlib.sha1((link or title).encode()).hexdigest()[:12], "title": title,
                    "summary": clip(desc, 300) if desc != title else "", "link": link, "source": src["ad"].split(" · ")[0],
                    "lang": src.get("dil", "tr"), "time": min(ts, time.time()), "key": hit.group(1)})
    return out


def refresh_news():
    srcs = data("kaynaklar.json").get("kaynaklar", [])
    kw = keyword_re()
    items, health = [], []

    def one(src):
        if not robots_ok(src["url"]):
            return src, None, "robots.txt izin vermiyor"
        try:
            return src, parse_feed(src, get(src["url"]), kw), None
        except Exception as e:
            return src, None, type(e).__name__
    with ThreadPoolExecutor(max_workers=6) as ex:
        for src, got, err in ex.map(one, srcs):
            health.append({"name": src["ad"], "ok": got is not None, "count": len(got or []), "err": err, "url": src["url"]})
            items.extend(got or [])
    now, seen, uniq = time.time(), set(), []
    for it in sorted(items, key=lambda x: -x["time"]):
        k = re.sub(r"\W+", "", plain(it["title"]))[:60]
        if k in seen or it["time"] < now - 90 * DAY:
            continue
        seen.add(k)
        uniq.append(it)
    with LOCK:
        if uniq or not STATE["news"]:
            STATE["news"] = uniq[:60]
        STATE["newsUpdated"] = time.time()
        STATE["health"] = health
    log(f"arkeoloji haberleri: {len(uniq)} başlık, {sum(h['ok'] for h in health)}/{len(health)} kaynak")
    save_cache()


# ───────────────────────── Bugün ve O Gün (güncel başlık ↔ 4.000 yıllık satır) ─────────────────────────
def kw_regex(k):
    k = re.escape(plain(k))
    if len(k) <= 4:  # kısa kelimeler: yalnız kelimenin kendisi + Türkçe hal ekleri ("zam" evet, "zaman" hayır)
        return rf"\b{k}(?:'?(?:de|da|den|dan|e|a|i|ı|in|ın|le|la|ler|lar|leri|ları|ne|na|ye|ya))?\b"
    return rf"\b{k}"


def refresh_esle():
    E = data("esler.json")
    rules = E.get("kurallar", [])
    if not rules:
        return
    bad = re.compile("|".join(kw_regex(w) for w in E.get("hassas", [])) or r"$^", re.I)
    comp = [(r, re.compile("|".join(kw_regex(k) for k in r["anahtarlar"]), re.I)) for r in rules]
    heads, health = [], []

    def one(src):
        if not robots_ok(src["url"]):
            return src, None, "robots.txt izin vermiyor"
        try:
            out = []
            for it in feed_items(get(src["url"]))[:60]:
                title = html.unescape(TAG.sub("", html.unescape(it["title"]))).strip()
                if title:
                    out.append({"title": title, "link": html.unescape(it["link"] or "").strip(), "source": src["ad"].split(" · ")[0],
                                "time": min(parse_when(it["when"]) or time.time(), time.time())})
            return src, out, None
        except Exception as e:
            return src, None, type(e).__name__
    with ThreadPoolExecutor(max_workers=6) as ex:
        for src, got, err in ex.map(one, E.get("kaynaklar", [])):
            health.append({"name": src["ad"], "ok": got is not None, "count": len(got or []), "err": err})
            heads.extend(got or [])
    now, pairs, used, seen = time.time(), [], set(), set()
    for h in sorted(heads, key=lambda x: -x["time"]):
        p = plain(h["title"])
        if h["time"] < now - 2 * DAY or p in seen or bad.search(p):
            continue
        seen.add(p)
        for i, (r, rx) in enumerate(comp):
            if i in used or not rx.search(p):
                continue
            if not any(t.get("id") == r["tablet"] for t in tablets()):
                continue
            used.add(i)
            pairs.append({"id": hashlib.sha1((h["link"] or h["title"]).encode()).hexdigest()[:12], "haber": h,
                          "tablet": r["tablet"], "satir": int(r.get("satir", 0)), "kopru": r.get("kopru", "")})
            break
    with LOCK:
        if pairs or not STATE["esle"]:
            STATE["esle"] = pairs[:10]
        STATE["esleHealth"] = health
    log(f"Bugün ve O Gün: {len(heads)} başlık tarandı, {len(pairs)} eşleşme")


# ───────────────────────── CDLI: günün rastgele tableti ─────────────────────────
CDLI = "https://cdli.mpiwg-berlin.mpg.de"
CDLI_TR = {"Ur III": "Ur III", "Old Babylonian": "Eski Babil", "Old Akkadian": "Eski Akad", "Neo-Assyrian": "Yeni Asur", "Neo-Babylonian": "Yeni Babil",
           "Middle Babylonian": "Orta Babil", "Middle Assyrian": "Orta Asur", "Old Assyrian": "Eski Asur", "Early Dynastic": "Erken Hanedanlar",
           "Uruk": "Uruk", "Achaemenid": "Ahameniş", "Hellenistic": "Helenistik", "Lagash II": "II. Lagaş", "Ebla": "Ebla", "Proto-Elamite": "Ön-Elam"}
GENRE_TR = {"administrative": "İdari kayıt", "letter": "Mektup", "legal": "Hukuk belgesi", "lexical": "Sözlük listesi", "literary": "Edebi metin",
            "school": "Okul alıştırması", "royal": "Kraliyet yazıtı", "mathematical": "Matematik", "astronomical": "Gökbilim", "omen": "Kehanet",
            "ritual": "Ritüel", "scientific": "Bilim metni", "historical": "Tarih kaydı", "prayer": "Dua", "incantation": "Büyü metni"}


def deep(obj, *keys):
    """JSON içinde (iç içe) ilk eşleşen anahtarın metnini bulur."""
    stack = [obj]
    while stack:
        o = stack.pop(0)
        if isinstance(o, dict):
            for k in keys:
                if k in o:
                    v = o[k]
                    if isinstance(v, str) and v.strip():
                        return v.strip()
                    if isinstance(v, (dict, list)):
                        s = deep(v, *keys)
                        if s:
                            return s
            stack.extend(o.values())
        elif isinstance(o, list):
            stack.extend(o)
    return ""


def cdli_one(n):
    url = f"{CDLI}/artifacts/{n}"
    if not robots_ok(url):
        return None
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=15) as r:
        j = json.loads(r.read().decode("utf-8", "ignore"))
    if isinstance(j, list):
        j = j[0] if j else {}
    atf = deep(j, "atf")
    lines = [ln.strip() for ln in atf.splitlines() if ln.strip() and ln.strip()[0] not in "&@#$>"][:8]
    if not lines:
        return None
    photo = f"{CDLI}/dl/photo/P{n:06d}.jpg"
    try:
        with urllib.request.urlopen(urllib.request.Request(photo, method="HEAD", headers={"User-Agent": UA}), timeout=10) as r:
            if r.status != 200 or "image" not in (r.headers.get("Content-Type") or ""):
                return None
    except Exception:
        return None
    period = deep(j, "period")
    genre = deep(j, "genre")
    per_tr = next((v for k, v in CDLI_TR.items() if period.startswith(k)), period)
    gen_tr = next((v for k, v in GENRE_TR.items() if genre.lower().startswith(k)), genre)
    yrs = re.search(r"ca\.\s*(\d{3,4})\s*-\s*(\d{3,4})\s*BC", period)
    return {"p": f"P{n:06d}", "url": f"{CDLI}/artifacts/{n}", "photo": photo, "ad": deep(j, "designation"),
            "donem": per_tr, "donemEn": period, "yil": -int(yrs.group(1)) if yrs else None, "yer": deep(j, "provenience"),
            "tur": gen_tr, "dil": deep(j, "language"), "muze": deep(j, "collection"), "satirlar": lines, "t": time.time()}


def refresh_cdli():
    import random
    got = None
    for _ in range(10):
        try:
            got = cdli_one(random.randint(1, 520000))
        except Exception:
            got = None
        if got:
            break
    if got:
        with LOCK:
            STATE["cdli"] = ([got] + [c for c in STATE["cdli"] if c["p"] != got["p"]])[:12]
        log(f"CDLI: {got['p']} · {got['donem']} · {got['tur']}")
        save_cache()


# ───────────────────────── canlı etkileşim: isimler, oylama, komutlar ─────────────────────────
LIVE = {"seq": 0, "isimler": [], "oylama": None, "komut": None, "voters": set(), "yt": {"durum": "kapalı"}}


def name_ok(raw):
    A = data("ayarlar.json").get("isim", {})
    s = re.sub(r"\s+", " ", (raw or "")).strip()
    s = s.split(" ")[0] if s else ""
    s = re.sub(r"[^A-Za-zÇĞİÖŞÜçğıöşüÂâÎîÛû]", "", s)[:int(A.get("enUzun", 16))]
    if len(s) < 2:
        return None
    p = plain(s)
    for w in A.get("yasakli", []):
        w = plain(w)
        if p == w or (len(w) >= 5 and w in p):  # kısa kelimeler yalnız tam eşleşme: "Kemal", "Işık" engellenmez
            return None
    return s[0].replace("i", "İ").replace("ı", "I").upper() + tr_lower(s[1:])


def add_name(raw, src="panel"):
    s = name_ok(raw)
    if not s:
        return None
    with LOCK:
        LIVE["seq"] += 1
        it = {"id": LIVE["seq"], "ad": s, "kaynak": src, "t": time.time()}
        LIVE["isimler"] = (LIVE["isimler"] + [it])[-60:]
    log(f"✍️  isim: {s} ({src})")
    return it


def start_poll(options, secs):
    with LOCK:
        P = LIVE["oylama"]
        if P and P["bitis"] > time.time():
            return P
        LIVE["seq"] += 1
        LIVE["oylama"] = {"id": LIVE["seq"], "secenekler": options[:3], "oy": [0] * len(options[:3]),
                          "bitis": time.time() + max(30, min(600, secs)), "kazanan": None}
        LIVE["voters"] = set()
        return LIVE["oylama"]


def vote(i, who=None):
    with LOCK:
        P = LIVE["oylama"]
        if not P or P["bitis"] < time.time() or not (0 <= i < len(P["oy"])):
            return False
        if who:
            if who in LIVE["voters"]:
                return False
            LIVE["voters"].add(who)
        P["oy"][i] += 1
        return True


def live_payload():
    with LOCK:
        P = dict(LIVE["oylama"]) if LIVE["oylama"] else None
        if P:
            P["kalan"] = max(0, P["bitis"] - time.time())
            if P["kalan"] == 0 and P["oy"]:
                P["kazanan"] = max(range(len(P["oy"])), key=lambda k: (P["oy"][k], -k))
        return {"isimler": LIVE["isimler"][-30:], "oylama": P, "komut": LIVE["komut"], "yt": LIVE["yt"], "now": time.time()}


def youtube_loop():
    Y = data("ayarlar.json").get("youtube", {})
    key, vid = (Y.get("apiKey") or "").strip(), (Y.get("videoId") or "").strip()
    if not key or not vid:
        LIVE["yt"] = {"durum": "kapalı", "not": "data/ayarlar.json'a apiKey ve videoId yazılmadı"}
        return
    api = "https://www.googleapis.com/youtube/v3"
    C = data("ayarlar.json").get("komutlar", {})
    cmd_name = [c.lower() for c in C.get("isim", ["!isim"])]
    cmd_vote = [c.lower() for c in C.get("oy", ["!oy"])]
    chat, token = None, None
    while True:
        wait = max(10, int(Y.get("yoklamaSaniye", 20)))
        try:
            if not chat:
                j = json.loads(get(f"{api}/videos?part=liveStreamingDetails&id={urllib.parse.quote(vid)}&key={urllib.parse.quote(key)}").decode())
                chat = (((j.get("items") or [{}])[0]).get("liveStreamingDetails") or {}).get("activeLiveChatId")
                if not chat:
                    LIVE["yt"] = {"durum": "bekliyor", "not": "Yayın canlı değil ya da sohbet kapalı"}
                    time.sleep(60)
                    continue
                LIVE["yt"] = {"durum": "bağlı", "not": "Sohbet okunuyor"}
            q = f"{api}/liveChat/messages?liveChatId={urllib.parse.quote(chat)}&part=snippet,authorDetails&maxResults=200&key={urllib.parse.quote(key)}"
            if token:
                q += f"&pageToken={urllib.parse.quote(token)}"
            j = json.loads(get(q).decode())
            first = token is None
            token = j.get("nextPageToken")
            wait = max(wait, int(j.get("pollingIntervalMillis", 0)) / 1000)
            if not first:  # bağlanmadan önceki eski mesajları atla
                for m in j.get("items", []):
                    txt = ((m.get("snippet") or {}).get("displayMessage") or "").strip()
                    who = (m.get("authorDetails") or {}).get("channelId")
                    low = tr_lower(txt)
                    for c in cmd_name:
                        if low.startswith(c + " "):
                            add_name(txt[len(c):], "youtube")
                    m2 = re.match(r"^!(?:oy\s*)?([1-3])\b", low) or next((re.match(rf"^{re.escape(c)}\s*([1-3])\b", low) for c in cmd_vote if low.startswith(c)), None)
                    if m2:
                        vote(int(m2.group(1)) - 1, who)
            LIVE["yt"]["son"] = time.time()
        except urllib.error.HTTPError as e:
            LIVE["yt"] = {"durum": "hata", "not": f"YouTube API {e.code}: anahtar/izin/kota sorunu olabilir (bkz. README)"}
            chat, token = None, None
            time.sleep(120)
            continue
        except Exception as e:
            LIVE["yt"] = {"durum": "hata", "not": type(e).__name__}
            time.sleep(60)
            continue
        time.sleep(wait)


def ses_list():
    d = os.path.join(WWW, "ses")
    try:
        return sorted(f for f in os.listdir(d) if f.lower().endswith((".mp3", ".m4a", ".ogg", ".wav")))
    except OSError:
        return []


# ───────────────────────── demo (internetsiz) ─────────────────────────
def demo_seed():
    now = time.time()
    STATE["news"] = [
        {"id": "demo1", "title": "DEMO · Irak'ta yeni kil tablet arşivi bulundu", "summary": "Örnek başlık: bu haber gerçek değildir, ekran düzenini göstermek içindir.", "link": "", "source": "DEMO", "lang": "tr", "time": now - 3600, "key": "tablet"},
        {"id": "demo2", "title": "DEMO · Müzede çivi yazısı atölyesi", "summary": "Örnek başlık: gerçek haberler canlı modda arkeoloji kaynaklarından gelir.", "link": "", "source": "DEMO", "lang": "tr", "time": now - 7200, "key": "çivi yazı"},
    ]
    STATE["newsUpdated"] = now
    STATE["health"] = [{"name": "DEMO", "ok": True, "count": 2, "err": None, "url": ""}]
    STATE["esle"] = [
        {"id": "dm1", "haber": {"title": "DEMO · Yeni vergi düzenlemesi Meclis'e geliyor", "link": "", "source": "DEMO", "time": now - 1800}, "tablet": "atasozleri", "satir": 0, "kopru": "Vergi, insanlığın en eski derdi:"},
        {"id": "dm2", "haber": {"title": "DEMO · Tüketici şikâyetleri yüzde 20 arttı", "link": "", "source": "DEMO", "time": now - 5400}, "tablet": "ea-nasir", "satir": 3, "kopru": "MÖ 1750'de Ur'lu Nanni de aynı öfkeyle yazmıştı:"},
    ]
    for i, ad in enumerate(["Emre", "Ayşe", "Mehmet", "Zeynep"]):
        LIVE["seq"] += 1
        LIVE["isimler"].append({"id": LIVE["seq"], "ad": ad, "kaynak": "demo", "t": now - 600 + i * 60})


# ───────────────────────── önbellek ─────────────────────────
def save_cache():
    if DEMO:
        return
    with LOCK:
        snap = {k: STATE[k] for k in ("wiki", "etcsl", "news", "newsUpdated", "enrichUpdated", "health", "esle", "cdli")}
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


# ───────────────────────── döngü ─────────────────────────
WAKE = threading.Event()


def loop():
    last = {"n": 0, "e": 0, "b": 0, "c": 0}
    while True:
        now = time.time()
        if not DEMO:
            force = WAKE.is_set()
            if now - last["e"] >= 3600 or force:
                last["e"] = now
                try:
                    refresh_enrich(force)
                except Exception as e:
                    log("zenginleştirme:", e)
            if now - last["n"] >= 1800 or force:
                last["n"] = now
                try:
                    refresh_news()
                except Exception as e:
                    log("haber döngüsü:", e)
            if now - last["b"] >= 1200 or force:
                last["b"] = now
                try:
                    refresh_esle()
                except Exception as e:
                    log("Bugün ve O Gün:", e)
            if now - last["c"] >= 3600 or force:
                last["c"] = now
                try:
                    refresh_cdli()
                except Exception as e:
                    log("CDLI:", e)
        WAKE.clear()
        WAKE.wait(30)


def corpus_payload():
    with LOCK:
        wiki, etc = dict(STATE["wiki"]), dict(STATE["etcsl"])
        upd = STATE["enrichUpdated"]
    tl = []
    for t in tablets():
        x = dict(t)
        w = wiki.get("t:" + t.get("id", ""))
        x["live"] = {"wiki": w if w and w.get("ok") else None}
        if t.get("etcsl"):
            e = etc.get(t["etcsl"])
            first, second = etcsl_urls(t["etcsl"])
            x["live"]["etcsl"] = e if e and e.get("ok") else None
            x["link"] = (e or {}).get("url") or first
            x["link2"] = second
        tl.append(x)
    gl = []
    for g in gods():
        x = dict(g)
        w = wiki.get("g:" + g["id"])
        x["live"] = {"wiki": w if w and w.get("ok") else None}
        gl.append(x)
    with LOCK:
        esle, cdli = list(STATE["esle"]), list(STATE["cdli"])
    return {"demo": DEMO, "now": time.time(), "updated": upd, "tablets": tl, "gods": gl, "ekler": data("ekler.json"),
            "efsaneler": data("efsaneler.json").get("efsaneler", []), "gilgamis": data("gilgamis.json"), "gok": data("gok.json"),
            "hece": data("hece.json").get("hece", {}), "esle": esle, "cdli": cdli, "ses": ses_list(),
            "source": "DEMO (yerel veri)" if DEMO else "Yerel tablet arşivi + ETCSL + Wikipedia",
            "liveCount": {"etcsl": sum(1 for v in etc.values() if v.get("ok")), "wiki": sum(1 for v in wiki.values() if v.get("ok"))}}


def news_payload():
    with LOCK:
        return {"demo": DEMO, "updated": STATE["newsUpdated"], "items": STATE["news"], "health": STATE["health"]}


# ───────────────────────── http ─────────────────────────
class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=WWW, **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        if self.path.startswith("/api/") or self.path.endswith((".js", ".css", ".html")) or self.path in ("/", "") or self.path.startswith("/?"):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        if u.path == "/api/corpus":
            return self.json(corpus_payload())
        if u.path == "/api/news":
            return self.json(news_payload())
        if u.path == "/api/refresh":
            WAKE.set()
            return self.json({"ok": True})
        if u.path == "/api/canli":
            return self.json(live_payload())
        return super().do_GET()

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self):
        u = urllib.parse.urlparse(self.path)
        try:
            n = min(int(self.headers.get("Content-Length") or 0), 4096)
            body = json.loads(self.rfile.read(n).decode("utf-8") or "{}") if n else {}
        except Exception:
            return self.json({"ok": False, "hata": "geçersiz istek"}, 400)
        if u.path == "/api/isim":
            it = add_name(str(body.get("ad", "")), "panel")
            return self.json({"ok": bool(it), "isim": it, "hata": None if it else "Ad uygun değil (2–16 harf, uygunsuz kelime yok)"})
        if u.path == "/api/isim/sil":
            with LOCK:
                LIVE["isimler"] = [x for x in LIVE["isimler"] if x["id"] != body.get("id")]
            return self.json({"ok": True})
        if u.path == "/api/oylama":
            opts = [str(x)[:80] for x in (body.get("secenekler") or [])][:3]
            if len(opts) < 2:
                return self.json({"ok": False, "hata": "en az iki seçenek"}, 400)
            return self.json({"ok": True, "oylama": start_poll(opts, int(body.get("sure") or 120))})
        if u.path == "/api/oy":
            return self.json({"ok": vote(int(body.get("secim", 0)) - 1)})
        if u.path == "/api/komut":
            with LOCK:
                LIVE["seq"] += 1
                LIVE["komut"] = {"id": LIVE["seq"], "ad": str(body.get("ad", ""))[:40]}
            return self.json({"ok": True})
        return self.json({"ok": False, "hata": "bilinmeyen adres"}, 404)


def main():
    n = len(tablets())
    if not n:
        print("\n⚠️  data/tabletler.json okunamadı ya da boş.\n")
        sys.exit(1)
    if DEMO:
        demo_seed()
        log("DEMO modu: internet kullanılmaz, ekranda 'DEMO' yazar.")
    else:
        load_cache()
    threading.Thread(target=loop, daemon=True).start()
    if not DEMO:
        threading.Thread(target=youtube_loop, daemon=True).start()
    try:
        srv = ThreadingHTTPServer(("0.0.0.0", PORT), H)
    except OSError:
        print(f"\n⚠️  {PORT} portu dolu. Eski sunucuyu kapat:  kill $(lsof -t -i:{PORT})\n")
        sys.exit(1)
    print(f"\n𒀭 Sümer Vitrini hazır · {n} tablet\n   Uygulama : http://127.0.0.1:{PORT}\n   Yayın    : http://127.0.0.1:{PORT}/?yayin=1  (OBS tarayıcı kaynağı 1920×1080)\n   Panel    : http://127.0.0.1:{PORT}/panel.html  (isim, oylama, sahne)\n")
    srv.serve_forever()


if __name__ == "__main__":
    main()
