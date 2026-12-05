#!/usr/bin/env python3
"""Bilgi Vitrini — yerel veri servisi.

Fırsat, Borsa, Futbol, Sümer ve Nutuk Salonu ile aynı mantık: Python 3 dışında kurulum gerekmez.
  python3 server.py            → http://127.0.0.1:8770  (yayın: /?yayin=1)
  python3 server.py --demo     → internetsiz önizleme; ekranda "DEMO" yazar, sohbette sahte yarışmacılar cevap verir

Sorular    : data/sorular.json — elle yazılmış soru bankası (VS Code'da değiştirip kaydetmek yeter).
             data/ekler.json  — kronoloji, Biliyor muydun?, kelimeler, Doğru mu Yanlış mı?, plaka/element/ülke listeleri
             (bu listelerden her gün otomatik bayrak, başkent, plaka ve element soruları üretilir: www/common.js).
Canlı      : Türkçe Vikipedi "Tarihte bugün" (günde 1) → "Bu olay hangi yılda?" soruları
             Wikidata (CC0, günde 1) → ülke, başkent, bayrak listesi
             Open Trivia DB (CC BY-SA 4.0, 2 saatte 1) → İngilizce "World Quiz" turu
             Gündem RSS (30 dk) → bilim, keşif, kültür haberleri. Siyaset, ölüm, kaza, şiddet başlıkları alınmaz.
Yarışma    : İzleyiciler YouTube sohbetine A / B / C / D yazar. Doğru bilen puan alır, lig tablosu günlük tutulur.
             Panel (/panel.html) üzerinden elle cevap, oylama ve sahne de verilebilir.
API        : /api/corpus · /api/news · /api/canli · /api/refresh · POST /api/aktif · /api/cevap · /api/oylama · /api/oy · /api/komut
"""
import json, os, re, sys, time, threading, html, hashlib, gzip, unicodedata, random
import urllib.request, urllib.parse, urllib.robotparser, urllib.error
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.abspath(__file__))
WWW = os.path.join(ROOT, "www")
DATA = os.path.join(ROOT, "data")
CACHE = os.path.join(DATA, "cache.json")
LIGF = os.path.join(DATA, "lig.json")
PORT = int(os.environ.get("BILGI_PORT", "8770"))
DEMO = "--demo" in sys.argv or os.environ.get("BILGI_DEMO") == "1"
IST = timezone(timedelta(hours=3))
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36 BilgiAkisi/1.0"
WIKI_UA = "BilgiAkisi/1.0 (yerel bilgi yarismasi yayini; Python urllib)"
BOT = "BilgiAkisi"
DAY = 86400
WP_API = "https://tr.wikipedia.org/w/api.php"
AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]

LOCK = threading.Lock()
STATE = {"news": [], "newsUpdated": None, "health": [], "bugun": None, "wikidata": [], "wikidataT": 0, "ingilizce": [], "ingilizceT": 0, "kaynak": {}}
TAG = re.compile(r"<[^>]+>")


def log(*a):
    print(datetime.now(IST).strftime("%H:%M:%S"), *a, flush=True)


def tr_lower(s):
    return s.replace("I", "ı").replace("İ", "i").lower()


def plain(s):
    s = tr_lower(s or "").replace("ı", "i")
    s = unicodedata.normalize("NFKD", s)
    return re.sub(r"\s+", " ", "".join(c for c in s if not unicodedata.combining(c))).strip()


def today():
    return datetime.now(IST).strftime("%Y-%m-%d")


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


def sorular():
    return data("sorular.json").get("sorular", [])


def ayar(*path, default=None):
    o = data("ayarlar.json")
    for p in path:
        o = (o or {}).get(p) if isinstance(o, dict) else None
    return default if o is None else o


# ───────────────────────── http yardımcıları ─────────────────────────
def get(url, timeout=15, ua=UA, accept="*/*"):
    req = urllib.request.Request(url, headers={"User-Agent": ua, "Accept": accept, "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.8", "Accept-Encoding": "gzip"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        raw = r.read()
        return gzip.decompress(raw) if r.headers.get("Content-Encoding") == "gzip" else raw


def api(base, **params):
    params.setdefault("format", "json")
    params.setdefault("formatversion", "2")
    return json.loads(get(base + "?" + urllib.parse.urlencode(params), 20, WIKI_UA).decode("utf-8", "ignore"))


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


def kw_regex(k, norm=None):
    k = re.escape((norm or plain)(k))
    if len(k) <= 4:  # kısa kelimeler: yalnız kelimenin kendisi + Türkçe hal ekleri
        return rf"\b{k}(?:'?(?:de|da|den|dan|e|a|i|ı|in|ın|le|la|ler|lar|leri|ları|ne|na|ye|ya))?\b"
    return rf"\b{k}"


def bad_re():
    """Hassas kelimeler: Türkçe harflerle (şapkasız hâle getirmeden) aranır; yoksa 'öldü' ile 'oldu' karışır."""
    return re.compile("|".join(kw_regex(w, tr_lower) for w in data("kaynaklar.json").get("hassas", [])) or r"$^")


def mark(name, ok, note=""):
    with LOCK:
        STATE["kaynak"][name] = {"ok": ok, "not": note, "t": time.time()}


# ───────────────────────── Tarihte bugün (tr.wikipedia günün sayfası) ─────────────────────────
WIKILINK = re.compile(r"\[\[(?:[^\]|]*\|)?([^\]]+)\]\]")


def unwiki(s):
    s = re.sub(r"<ref[^>]*/>|<ref[^>]*>.*?</ref>", "", s, flags=re.S)
    s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    s = WIKILINK.sub(r"\1", s)
    s = re.sub(r"'{2,}", "", s)
    return re.sub(r"\s+", " ", html.unescape(TAG.sub("", s))).strip(" -–—:")


def parse_bugun(wt, bad):
    """Günün sayfasındaki '== Olaylar ==' bölümünden yıllı satırlar. Ölüm, şiddet, siyaset geçenler atlanır."""
    sec, items = "", []
    for ln in wt.splitlines():
        h = re.match(r"^==\s*([^=].*?)\s*==\s*$", ln)
        if h:
            sec = plain(h.group(1))
            continue
        m = re.match(r"^\*+\s*\[?\[?(\d{3,4})\]?\]?\s*[-–—:]\s*(.+)$", ln)
        if not m or "olay" not in sec:
            continue
        y, txt = int(m.group(1)), unwiki(m.group(2))
        if not txt or len(txt) < 25 or bad.search(tr_lower(txt)):
            continue
        items.append({"yil": y, "metin": clip(txt, 190)})
    return items


def refresh_bugun():
    now = datetime.now(IST)
    page = f"{now.day} {AYLAR[now.month - 1]}"
    j = api(WP_API, action="parse", page=page, prop="wikitext", redirects=1)
    wt = (j.get("parse") or {}).get("wikitext") or ""
    if isinstance(wt, dict):
        wt = wt.get("*", "")
    items = parse_bugun(wt, bad_re())
    with LOCK:
        STATE["bugun"] = {"gun": now.strftime("%m-%d"), "sayfa": page, "url": "https://tr.wikipedia.org/wiki/" + urllib.parse.quote(page.replace(" ", "_")),
                          "items": items[:60], "t": time.time()}
    mark("Vikipedi · Tarihte bugün", bool(items), f"{len(items)} olay")
    log(f"Tarihte bugün ({page}): {len(items)} olay")
    save_cache()


# ───────────────────────── Wikidata: ülke · başkent · bayrak (CC0) ─────────────────────────
SPARQL = """SELECT ?iso ?ulkeLabel ?baskentLabel ?kitaLabel WHERE {
  ?ulke wdt:P31 wd:Q3624078; wdt:P297 ?iso; wdt:P36 ?baskent.
  OPTIONAL { ?ulke wdt:P30 ?kita. }
  FILTER NOT EXISTS { ?ulke wdt:P576 ?son. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". }
}"""
KITA = [("okyanus", "Okyanusya"), ("avustralya", "Okyanusya"), ("guney amerika", "Güney Amerika"), ("kuzey amerika", "Kuzey Amerika"),
        ("avrupa", "Avrupa"), ("asya", "Asya"), ("afrika", "Afrika")]


def refresh_wikidata():
    raw = get("https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": SPARQL, "format": "json"}), 40, WIKI_UA, "application/sparql-results+json")
    rows = json.loads(raw.decode("utf-8", "ignore")).get("results", {}).get("bindings", [])
    by = {}
    for r in rows:
        v = lambda k: (r.get(k) or {}).get("value", "")
        iso, ad, b, k = v("iso").upper(), v("ulkeLabel"), v("baskentLabel"), plain(v("kitaLabel"))
        if not re.fullmatch(r"[A-Z]{2}", iso) or not ad or re.fullmatch(r"Q\d+", ad) or not b or re.fullmatch(r"Q\d+", b):
            continue
        e = by.setdefault(iso, {"iso": iso, "ad": ad, "b": set(), "kita": ""})
        e["b"].add(b)
        if not e["kita"]:
            e["kita"] = next((n for key, n in KITA if key in k), "")
    out = [{"iso": e["iso"], "ad": e["ad"], "b": next(iter(e["b"])), "kita": e["kita"]} for e in by.values() if len(e["b"]) == 1 and e["kita"]]
    with LOCK:
        if out:
            STATE["wikidata"] = sorted(out, key=lambda x: x["iso"])
        STATE["wikidataT"] = time.time()
    mark("Wikidata · ülkeler", bool(out), f"{len(out)} ülke")
    log(f"Wikidata: {len(out)} ülke / başkent")
    save_cache()


# ───────────────────────── Open Trivia DB: İngilizce tur (CC BY-SA 4.0) ─────────────────────────
def refresh_ingilizce():
    j = json.loads(get("https://opentdb.com/api.php?amount=30&type=multiple&encode=url3986", 20).decode("utf-8", "ignore"))
    if j.get("response_code") != 0:
        raise RuntimeError(f"response_code {j.get('response_code')}")
    u = urllib.parse.unquote
    got = []
    for r in j.get("results", []):
        q = {"soru": u(r["question"]), "cevap": u(r["correct_answer"]), "yanlis": [u(x) for x in r["incorrect_answers"]][:3],
             "konu": u(r.get("category", "")), "zorluk": {"easy": 1, "medium": 2, "hard": 3}.get(r.get("difficulty"), 2)}
        if len(q["yanlis"]) == 3 and len(q["soru"]) <= 220:
            q["id"] = "en" + hashlib.sha1(q["soru"].encode()).hexdigest()[:8]
            got.append(q)
    with LOCK:
        seen = {x["id"] for x in got}
        STATE["ingilizce"] = (got + [x for x in STATE["ingilizce"] if x["id"] not in seen])[:90]
        STATE["ingilizceT"] = time.time()
    mark("Open Trivia DB · World Quiz", bool(got), f"{len(got)} yeni soru")
    log(f"Open Trivia DB: {len(got)} İngilizce soru")
    save_cache()


# ───────────────────────── gündem haberleri ─────────────────────────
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
    return re.compile(r"(" + "|".join(kw_regex(k) for k in keys) + r")", re.I) if keys else re.compile(r"$^")


def parse_feed(src, raw, kw, bad=None):
    out = []
    for it in feed_items(raw)[:80]:
        title = html.unescape(TAG.sub("", html.unescape(it["title"]))).strip()
        if not title:
            continue
        desc = re.sub(r"\s+", " ", html.unescape(TAG.sub(" ", html.unescape(it["desc"] or "")))).strip()
        hit = kw.search(plain(f"{title} {desc[:400]}"))
        if not hit or (bad and bad.search(tr_lower(title))):
            continue
        link = html.unescape(it["link"] or "").strip()
        ts = parse_when(it["when"]) or time.time()
        out.append({"id": hashlib.sha1((link or title).encode()).hexdigest()[:12], "title": title,
                    "summary": clip(desc, 300) if desc != title else "", "link": link, "source": src["ad"].split(" · ")[0],
                    "lang": src.get("dil", "tr"), "time": min(ts, time.time()), "key": hit.group(1)})
    return out


def refresh_news():
    srcs = data("kaynaklar.json").get("kaynaklar", [])
    kw, bad = keyword_re(), bad_re()
    items, health = [], []

    def one(src):
        if not robots_ok(src["url"]):
            return src, None, "robots.txt izin vermiyor"
        try:
            return src, parse_feed(src, get(src["url"]), kw, bad), None
        except Exception as e:
            return src, None, type(e).__name__
    with ThreadPoolExecutor(max_workers=6) as ex:
        for src, got, err in ex.map(one, srcs):
            health.append({"name": src["ad"], "ok": got is not None, "count": len(got or []), "err": err, "url": src["url"]})
            items.extend(got or [])
    now, seen, uniq = time.time(), set(), []
    for it in sorted(items, key=lambda x: -x["time"]):
        k = re.sub(r"\W+", "", plain(it["title"]))[:60]
        if k in seen or it["time"] < now - 14 * DAY:
            continue
        seen.add(k)
        uniq.append(it)
    with LOCK:
        if uniq or not STATE["news"]:
            STATE["news"] = uniq[:60]
        STATE["newsUpdated"] = time.time()
        STATE["health"] = health
    log(f"gündem: {len(uniq)} başlık, {sum(h['ok'] for h in health)}/{len(health)} kaynak")
    save_cache()


# ───────────────────────── canlı yarışma: sorular, cevaplar, lig tablosu ─────────────────────────
LIVE = {"seq": 0, "sorular": {}, "aktif": None, "son": None, "yeni": [], "oylama": None, "komut": None, "voters": set(),
        "yt": {"durum": "kapalı"}, "lig": {"gun": today(), "oyuncular": {}}}
HARF = "ABCD"


def name_ok(raw):
    A = ayar("isim", default={})
    s = re.sub(r"\s+", " ", (raw or "")).strip().lstrip("@")
    s = re.sub(r"[^A-Za-z0-9ÇĞİÖŞÜçğıöşüÂâÎîÛû _.\-]", "", s)[:int(A.get("enUzun", 18))].strip()
    if len(s) < 2:
        return None
    p = plain(s)
    for w in A.get("yasakli", []):
        w = plain(w)
        if any(part == w for part in re.split(r"[\s_.\-]+", p)) or (len(w) >= 5 and w in p):
            return None
    return s


def load_lig():
    try:
        L = json.load(open(LIGF, encoding="utf-8"))
        if L.get("gun") == today():
            LIVE["lig"] = L
            log(f"lig tablosu yüklendi: {len(L.get('oyuncular', {}))} yarışmacı")
    except Exception:
        pass


def save_lig():
    if DEMO:
        return
    try:
        tmp = LIGF + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(LIVE["lig"], f, ensure_ascii=False)
        os.replace(tmp, LIGF)
    except Exception as e:
        log("lig yazılamadı:", e)


def gecikme():
    lag = float(ayar("yayinGecikmesi", default=8))
    if LIVE["yt"].get("durum") == "bağlı":
        lag += float(ayar("youtube", "yoklamaSaniye", default=10))
    return lag


def roll_day():
    if LIVE["lig"].get("gun") != today():
        LIVE["lig"] = {"gun": today(), "oyuncular": {}}


def player(key, ad):
    roll_day()
    P = LIVE["lig"]["oyuncular"]
    if key not in P:
        P[key] = {"ad": ad, "puan": 0, "cevap": 0, "dogru": 0, "seri": 0, "enIyi": 0, "form": [], "ilk": time.time()}
        LIVE["seq"] += 1
        LIVE["yeni"] = (LIVE["yeni"] + [{"id": LIVE["seq"], "ad": ad}])[-30:]
    return P[key]


def activate(body):
    """Yayın yeni bir soruyu açtı: doğru şık + süre."""
    try:
        d = int(body.get("dogru"))
        sure = max(5, min(120, float(body.get("sure") or 20)))
    except Exception:
        return None
    qid = str(body.get("id", ""))[:60]
    now = time.time()
    with LOCK:
        LIVE["seq"] += 1
        S = {"id": qid, "no": LIVE["seq"], "dogru": d, "z": int(body.get("z") or 1), "kat": str(body.get("kat", ""))[:30],
             "acildi": now, "bitis": now + sure, "kapandi": False, "cevaplar": {}}
        LIVE["sorular"][S["no"]] = S
        LIVE["aktif"] = S["no"]
        for k in sorted(LIVE["sorular"])[:-4]:  # eski, kapanmış soruları at
            if LIVE["sorular"][k]["kapandi"]:
                del LIVE["sorular"][k]
    return S


def answer(key, ad, secim, t=None, src="panel"):
    """Bir yarışmacının cevabı. t = mesajın yazıldığı an (YouTube publishedAt); cevap o anda açık olan soruya gider."""
    t = t or time.time()
    lag = gecikme()
    with LOCK:
        for S in sorted(LIVE["sorular"].values(), key=lambda s: -s["acildi"]):
            if S["kapandi"] or t < S["acildi"] - 1 or t > S["bitis"] + lag:
                continue
            if key in S["cevaplar"]:
                return False  # ilk cevap geçerli
            player(key, ad)
            S["cevaplar"][key] = {"ad": ad, "secim": secim, "t": t, "src": src}
            return True
    return False


def settle(force_no=None):
    """Süresi (ve yayın gecikmesi) dolan soruları puanla."""
    now, lag = time.time(), gecikme()
    P = ayar("puan", default={})
    base = {1: P.get("kolay", 10), 2: P.get("orta", 20), 3: P.get("zor", 30)}
    changed = False
    with LOCK:
        for S in LIVE["sorular"].values():
            if S["kapandi"] or (now < S["bitis"] + lag + 1 and S["no"] != force_no):
                continue
            S["kapandi"] = True
            changed = True
            C = sorted(S["cevaplar"].items(), key=lambda kv: kv[1]["t"])
            first, bilen = None, []
            for key, c in C:
                p = player(key, c["ad"])
                p["cevap"] += 1
                ok = c["secim"] == S["dogru"]
                if ok:
                    p["seri"] += 1
                    pts = base.get(S["z"], 10) + P.get("seriBonus", 2) * min(p["seri"] - 1, 5)
                    if first is None:
                        first = c["ad"]
                        pts += P.get("ilkDogruBonus", 5)
                    p["puan"] += pts
                    p["dogru"] += 1
                    p["enIyi"] = max(p["enIyi"], p["seri"])
                    bilen.append(c["ad"])
                else:
                    p["seri"] = 0
                p["form"] = (p["form"] + [1 if ok else 0])[-5:]
            dag = [0, 0, 0, 0]
            for _, c in C:
                if 0 <= c["secim"] < 4:
                    dag[c["secim"]] += 1
            LIVE["son"] = {"id": S["id"], "no": S["no"], "dogru": S["dogru"], "dagilim": dag, "katilim": len(C), "bilen": bilen[:12],
                           "bilenSayi": len(bilen), "ilk": first, "t": now}
    if changed:
        save_lig()


def lig_list(n=12):
    roll_day()
    L = [{"key": k, **{x: v[x] for x in ("ad", "puan", "cevap", "dogru", "seri", "enIyi", "form")}} for k, v in LIVE["lig"]["oyuncular"].items()]
    L.sort(key=lambda p: (-p["puan"], -p["dogru"], p["cevap"]))
    return L[:n], len(L)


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
    settle()
    lig, n = lig_list()
    with LOCK:
        P = dict(LIVE["oylama"]) if LIVE["oylama"] else None
        if P:
            P["kalan"] = max(0, P["bitis"] - time.time())
            if P["kalan"] == 0 and P["oy"]:
                P["kazanan"] = max(range(len(P["oy"])), key=lambda k: (P["oy"][k], -k))
        S = LIVE["sorular"].get(LIVE["aktif"]) if LIVE["aktif"] else None
        soru = None
        if S:
            dag = [0, 0, 0, 0]
            for c in S["cevaplar"].values():
                if 0 <= c["secim"] < 4:
                    dag[c["secim"]] += 1
            soru = {"id": S["id"], "no": S["no"], "dagilim": dag, "katilim": len(S["cevaplar"]), "kapandi": S["kapandi"], "kalan": max(0, S["bitis"] - time.time())}
        return {"soru": soru, "son": LIVE["son"], "lig": lig, "oyuncu": n, "gun": LIVE["lig"]["gun"], "yeni": LIVE["yeni"][-20:],
                "oylama": P, "komut": LIVE["komut"], "yt": LIVE["yt"], "demo": DEMO, "now": time.time()}


ANS = re.compile(r"^\s*!?\s*(?:cevap\s*)?([abcd])\s*[!.]*\s*$", re.I)


def youtube_loop():
    Y = ayar("youtube", default={})
    key, vid = (Y.get("apiKey") or "").strip(), (Y.get("videoId") or "").strip()
    if not key or not vid:
        LIVE["yt"] = {"durum": "kapalı", "not": "data/ayarlar.json'a apiKey ve videoId yazılmadı"}
        return
    yt = "https://www.googleapis.com/youtube/v3"
    chat, token = None, None
    while True:
        wait = max(5, float(Y.get("yoklamaSaniye", 10)))
        try:
            if not chat:
                j = json.loads(get(f"{yt}/videos?part=liveStreamingDetails&id={urllib.parse.quote(vid)}&key={urllib.parse.quote(key)}").decode())
                chat = (((j.get("items") or [{}])[0]).get("liveStreamingDetails") or {}).get("activeLiveChatId")
                if not chat:
                    LIVE["yt"] = {"durum": "bekliyor", "not": "Yayın canlı değil ya da sohbet kapalı"}
                    time.sleep(60)
                    continue
                LIVE["yt"] = {"durum": "bağlı", "not": "Sohbet okunuyor"}
            q = f"{yt}/liveChat/messages?liveChatId={urllib.parse.quote(chat)}&part=snippet,authorDetails&maxResults=200&key={urllib.parse.quote(key)}"
            if token:
                q += f"&pageToken={urllib.parse.quote(token)}"
            j = json.loads(get(q).decode())
            first = token is None
            token = j.get("nextPageToken")
            wait = max(wait, int(j.get("pollingIntervalMillis", 0)) / 1000)
            if not first:  # bağlanmadan önceki eski mesajları atla
                for m in j.get("items", []):
                    sn, au = m.get("snippet") or {}, m.get("authorDetails") or {}
                    txt = (sn.get("displayMessage") or "").strip()
                    who = au.get("channelId") or ""
                    t = parse_when(sn.get("publishedAt")) or time.time()
                    a = ANS.match(txt)
                    if a and who:
                        ad = name_ok(au.get("displayName")) or f"İzleyici-{who[-4:]}"
                        answer("yt:" + who, ad, HARF.index(a.group(1).upper()), t, "youtube")
                        continue
                    v = re.match(r"^\s*!(?:oy\s*)?([1-3])\b", txt, re.I)
                    if v:
                        vote(int(v.group(1)) - 1, who)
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


# ───────────────────────── demo (internetsiz): sahte yarışmacılar ─────────────────────────
BOTS = ["Ayşe", "Mehmet", "Zeynep", "Can", "Elif", "Burak", "Deniz", "Selin", "Kaan", "Ece", "Mert"]


def demo_seed():
    now = time.time()
    STATE["news"] = [
        {"id": "demo1", "title": "DEMO · Arkeologlar antik kentte 2.000 yıllık bir kütüphane kalıntısı keşfetti", "summary": "Örnek başlık: bu haber gerçek değildir, ekran düzenini göstermek içindir.", "link": "", "source": "DEMO", "lang": "tr", "time": now - 3600, "key": "keşfetti"},
        {"id": "demo2", "title": "DEMO · Yeni teleskop uzak bir gezegenin atmosferinde su buharı tespit etti", "summary": "Örnek başlık: gerçek haberler canlı modda bilim ve kültür kaynaklarından gelir.", "link": "", "source": "DEMO", "lang": "tr", "time": now - 7200, "key": "teleskop"},
    ]
    STATE["newsUpdated"] = now
    STATE["health"] = [{"name": "DEMO", "ok": True, "count": 2, "err": None, "url": ""}]
    STATE["bugun"] = {"gun": datetime.now(IST).strftime("%m-%d"), "sayfa": "DEMO", "url": "", "t": now, "items": [
        {"yil": 1871, "metin": "DEMO · Canlı modda burada Türkçe Vikipedi'nin günün sayfasındaki olaylar yer alır; her biri bir 'hangi yıl?' sorusuna dönüşür."},
        {"yil": 1912, "metin": "DEMO · Örnek olay: bir bilim kurumu kuruldu (gerçek değildir)."},
        {"yil": 1956, "metin": "DEMO · Örnek olay: ilk kez bir yarışma programı yayınlandı (gerçek değildir)."},
        {"yil": 1990, "metin": "DEMO · Örnek olay: bir uzay aracı fırlatıldı (gerçek değildir)."}]}
    STATE["ingilizce"] = [
        {"id": "endemo1", "soru": "Which planet is known as the Red Planet?", "cevap": "Mars", "yanlis": ["Venus", "Jupiter", "Mercury"], "konu": "Science & Nature", "zorluk": 1},
        {"id": "endemo2", "soru": "Who painted the Mona Lisa?", "cevap": "Leonardo da Vinci", "yanlis": ["Michelangelo", "Raphael", "Donatello"], "konu": "Art", "zorluk": 1},
        {"id": "endemo3", "soru": "What is the capital city of Canada?", "cevap": "Ottawa", "yanlis": ["Toronto", "Vancouver", "Montreal"], "konu": "Geography", "zorluk": 2}]
    random.seed(7)
    for i, ad in enumerate(BOTS):
        p = player("demo:" + ad, ad)
        p["cevap"] = random.randint(6, 14)
        p["dogru"] = random.randint(3, p["cevap"])
        p["puan"] = p["dogru"] * random.choice([10, 20, 20, 30]) + random.randint(0, 25)
        p["seri"] = random.randint(0, 4)
        p["enIyi"] = max(p["seri"], random.randint(1, 6))
        p["form"] = [random.choice([1, 1, 0]) for _ in range(5)]
    LIVE["yeni"] = []


def demo_bots():
    """DEMO: açık soruya sahte yarışmacılar rastgele anlarda cevap verir (zorluk arttıkça isabet düşer)."""
    while True:
        time.sleep(1)
        with LOCK:
            S = LIVE["sorular"].get(LIVE["aktif"]) if LIVE["aktif"] else None
        if not S or S["kapandi"] or time.time() > S["bitis"]:
            continue
        span = S["bitis"] - S["acildi"]
        hit = {1: .85, 2: .62, 3: .42}.get(S["z"], .6)
        for ad in BOTS:
            if "demo:" + ad in S["cevaplar"] or random.random() > 1.4 / max(4, span):
                continue
            secim = S["dogru"] if random.random() < hit else random.choice([i for i in range(4) if i != S["dogru"]])
            answer("demo:" + ad, ad, secim, time.time(), "demo")


# ───────────────────────── önbellek ─────────────────────────
KEEP = ("news", "newsUpdated", "health", "bugun", "wikidata", "wikidataT", "ingilizce", "ingilizceT", "kaynak")


def save_cache():
    if DEMO:
        return
    with LOCK:
        snap = {k: STATE[k] for k in KEEP}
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
    last = {"n": 0, "w": 0, "e": 0, "g": ""}
    while True:
        now = time.time()
        if not DEMO:
            K = data("kaynaklar.json")
            force = WAKE.is_set()
            steps = [("n", 1800, refresh_news, "gündem", True), ("w", DAY, refresh_wikidata, "Wikidata", K.get("wikidata", True)),
                     ("e", 7200, refresh_ingilizce, "Open Trivia DB", K.get("ingilizce", True))]
            for k, every, fn, name, on in steps:
                if on and (now - last[k] >= every or force):
                    last[k] = now
                    try:
                        fn()
                    except Exception as e:
                        mark({"Wikidata": "Wikidata · ülkeler", "Open Trivia DB": "Open Trivia DB · World Quiz"}.get(name, name), False, type(e).__name__)
                        log(f"{name}:", type(e).__name__, e)
            day = datetime.now(IST).strftime("%m-%d")
            if K.get("bugun", True) and (last["g"] != day or force):
                last["g"] = day
                try:
                    refresh_bugun()
                except Exception as e:
                    mark("Vikipedi · Tarihte bugün", False, type(e).__name__)
                    log("Tarihte bugün:", type(e).__name__, e)
        settle()
        WAKE.clear()
        WAKE.wait(5)


def corpus_payload():
    with LOCK:
        bugun, wd, en = STATE["bugun"], list(STATE["wikidata"]), list(STATE["ingilizce"])
        kaynak = dict(STATE["kaynak"])
    K = data("kaynaklar.json")
    S = data("sorular.json")
    return {"demo": DEMO, "now": time.time(), "sorular": S.get("sorular", []), "kategoriler": S.get("kategoriler", []), "ekler": data("ekler.json"),
            "bugun": bugun if K.get("bugun", True) or DEMO else None, "wikidata": wd, "ingilizce": en if K.get("ingilizce", True) or DEMO else [],
            "ses": ses_list(), "kaynak": kaynak,
            "source": "DEMO (yerel veri)" if DEMO else "Soru bankası + Vikipedi + Wikidata + Open Trivia DB",
            "liveCount": {"bugun": len((bugun or {}).get("items", [])), "wikidata": len(wd), "ingilizce": len(en)}}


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
            n = min(int(self.headers.get("Content-Length") or 0), 8192)
            body = json.loads(self.rfile.read(n).decode("utf-8") or "{}") if n else {}
        except Exception:
            return self.json({"ok": False, "hata": "geçersiz istek"}, 400)
        if u.path == "/api/aktif":
            S = activate(body)
            return self.json({"ok": bool(S), "no": S and S["no"]})
        if u.path == "/api/kapat":
            settle(LIVE["aktif"])
            return self.json({"ok": True})
        if u.path == "/api/cevap":
            ad = name_ok(str(body.get("ad", "")))
            raw = str(body.get("secim", "")).strip().upper()
            secim = HARF.index(raw) if raw in HARF and raw else int(raw) if raw.isdigit() and int(raw) < 4 else -1
            if not ad or secim < 0:
                return self.json({"ok": False, "hata": "Ad (2–18 harf, uygunsuz kelime yok) ve A/B/C/D gerekli"})
            ok = answer("panel:" + plain(ad), ad, secim)
            return self.json({"ok": ok, "hata": None if ok else "Açık soru yok ya da bu yarışmacı zaten cevap verdi"})
        if u.path == "/api/oyuncu/sil":
            with LOCK:
                LIVE["lig"]["oyuncular"].pop(str(body.get("key", "")), None)
            save_lig()
            return self.json({"ok": True})
        if u.path == "/api/lig/sifirla":
            with LOCK:
                LIVE["lig"] = {"gun": today(), "oyuncular": {}}
            save_lig()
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
    n = len(sorular())
    if not n:
        print("\n⚠️  data/sorular.json okunamadı ya da boş.\n")
        sys.exit(1)
    if DEMO:
        demo_seed()
        threading.Thread(target=demo_bots, daemon=True).start()
        log("DEMO modu: internet kullanılmaz, ekranda 'DEMO' yazar, sahte yarışmacılar cevap verir.")
    else:
        load_cache()
        load_lig()
    threading.Thread(target=loop, daemon=True).start()
    if not DEMO:
        threading.Thread(target=youtube_loop, daemon=True).start()
    try:
        srv = ThreadingHTTPServer(("0.0.0.0", PORT), H)
    except OSError:
        print(f"\n⚠️  {PORT} portu dolu. Eski sunucuyu kapat:  kill $(lsof -t -i:{PORT})\n")
        sys.exit(1)
    print(f"\n❓ Bilgi Vitrini hazır · {n} soru (+ her gün üretilen bayrak, başkent, plaka, element ve 'tarihte bugün' soruları)\n"
          f"   Uygulama : http://127.0.0.1:{PORT}\n   Yayın    : http://127.0.0.1:{PORT}/?yayin=1  (OBS tarayıcı kaynağı 1920×1080)\n"
          f"   Panel    : http://127.0.0.1:{PORT}/panel.html  (cevap, oylama, sahne, lig)\n")
    srv.serve_forever()


if __name__ == "__main__":
    main()
