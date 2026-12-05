#!/usr/bin/env python3
"""Futbol Vitrini — yerel veri servisi.

Fırsat Vitrini ve Borsa Vitrini ile aynı mantık: Python 3 dışında kurulum gerekmez.
  python3 server.py            → http://127.0.0.1:8767  (yayın: /?yayin=1)
  python3 server.py --demo     → internetsiz önizleme; ekranda "DEMO VERİ" yazar

Skorlar : ESPN'in herkese açık skor servisi (site.api.espn.com) — Süper Lig, 1. Lig, Avrupa kupaları,
          Uluslar Ligi ve büyük Avrupa ligleri (data/ligler.json). Canlı maç varken ~40 sn'de bir yenilenir.
Puan    : aynı servisin puan durumu uç noktası (10 dk / maç yokken 60 dk).
Haberler: data/kaynaklar.json'daki spor RSS kaynakları (yalnız futbol başlıkları). robots.txt izin vermezse atlanır.
API     : /api/scores · /api/news · /api/refresh
"""
import json, os, re, sys, time, random, threading, html, hashlib, gzip, unicodedata
import urllib.request, urllib.parse, urllib.robotparser, urllib.error
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta, date
from email.utils import parsedate_to_datetime
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.abspath(__file__))
WWW = os.path.join(ROOT, "www")
DATA = os.path.join(ROOT, "data")
CACHE = os.path.join(DATA, "cache.json")
PORT = int(os.environ.get("FUTBOL_PORT") or os.environ.get("PORT") or "8767")   # PORT: barındırma servisleri (Railway, Render, Fly…) verir
DEMO = "--demo" in sys.argv or os.environ.get("FUTBOL_DEMO") == "1"
IST = timezone(timedelta(hours=3))  # Türkiye 2016'dan beri sabit UTC+3
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36 FutbolAkisi/1.0"
BOT = "FutbolAkisi"
ESPN = "https://site.api.espn.com/apis"

LEAGUES = json.load(open(os.path.join(DATA, "ligler.json"), encoding="utf-8"))["ligler"]
LG = {l["id"]: l for l in LEAGUES}
ESPN_LEAGUES = [l for l in LEAGUES if l.get("kaynak", "espn") == "espn"]
SOURCES = json.load(open(os.path.join(DATA, "kaynaklar.json"), encoding="utf-8"))["kaynaklar"]
TEAMS = json.load(open(os.path.join(DATA, "takimlar.json"), encoding="utf-8"))

LOCK = threading.Lock()
STATE = {
    "events": {},        # espn maç no → maç
    "tables": {},        # lig → puan durumu
    "scoresUpdated": None, "scoresError": None,
    "news": [], "newsUpdated": None, "health": [], "espnHealth": {},
    "leaders": {},       # lig → gol / asist krallığı
    "rosters": {},       # takım → kadro (dört büyükler)
}


def log(*a):
    print(datetime.now(IST).strftime("%H:%M:%S"), *a, flush=True)


# ───────────────────────── yazı yardımcıları ─────────────────────────
def tr_lower(s):
    return s.replace("I", "ı").replace("İ", "i").lower()


def tr_upper(s):
    return s.replace("i", "İ").replace("ı", "I").upper()


def plain(s):
    """Karşılaştırma için: küçük harf, Türkçe/aksanlı harfler sadeleşmiş."""
    s = tr_lower(s or "").replace("ı", "i")
    s = unicodedata.normalize("NFKD", s)
    return re.sub(r"\s+", " ", "".join(c for c in s if not unicodedata.combining(c))).strip()


# ───────────────────────── takım adları ─────────────────────────
CLUBS = TEAMS["kulupler"]
NATIONS = TEAMS["ulkeler"]
WORLD = TEAMS["dunya"]
_team_cache = {}


def team_info(raw, milli=False):
    """ESPN takım nesnesi → {id, n, ab, c1, c2, tr}. Türk kulüpleri ve milli takımlar Türkçe ad + forma rengiyle."""
    raw = raw or {}
    name = raw.get("displayName") or raw.get("name") or "?"
    key = plain(name)
    hit = None
    if milli or key in NATIONS:
        hit = NATIONS.get(key)
    if not hit and key in WORLD:
        hit = WORLD[key]
    tr = False
    if not hit and not milli:
        for k, v in CLUBS.items():
            if k in key:
                hit, tr = v, True
                break
    c1 = "#" + raw["color"] if raw.get("color") and re.fullmatch(r"[0-9a-fA-F]{6}", raw["color"]) else "#36505a"
    c2 = "#" + raw["alternateColor"] if raw.get("alternateColor") and re.fullmatch(r"[0-9a-fA-F]{6}", raw["alternateColor"]) else "#ffffff"
    t = {"id": str(raw.get("id") or key), "n": raw.get("shortDisplayName") or name, "ab": (raw.get("abbreviation") or name[:3]).upper(), "c1": c1, "c2": c2, "tr": tr}
    if hit:
        t["n"], t["ab"] = hit[0], hit[1]
        if len(hit) > 3:
            t["c1"], t["c2"] = hit[2], hit[3]
        if key in ("turkey", "turkiye"):
            t["tr"] = True
    if milli and key not in NATIONS:
        t["n"] = name
    return t


# Haber başlıklarında takımı tanımak için (yalnız Türk kulüpleri + milli takım)
TEAM_RX = []
for k, v in list(CLUBS.items()) + [("turkey", NATIONS["turkey"])]:
    names = {v[0]} | set(v[4] if len(v) > 4 else [])
    for nm in names | {tr_upper(n) for n in names}:
        if len(nm) >= 4:
            TEAM_RX.append((v[0], re.compile(r"(?<![\wÇĞİÖŞÜçğıöşü])" + re.escape(nm) + r"(?![a-zçğıöşü])")))


def find_teams(text):
    found = []
    for name, rx in TEAM_RX:
        if name not in found and rx.search(text):
            found.append(name)
    return found[:4]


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


def discover_feeds(site, hint=""):
    """Sitenin kendi ilan ettiği akışlar: ana sayfadaki <link rel=alternate type=rss/atom> + robots.txt'deki haber site haritaları.
    hint (ör. 'spor', 'yazar') geçen adresler öne alınır."""
    p = urllib.parse.urlparse(site)
    base = f"{p.scheme}://{p.netloc}"
    found = []
    try:
        page = get(site, 10).decode("utf-8", "ignore")
        for tag in re.findall(r"<link\b[^>]+>", page, re.I):
            if re.search(r"application/(rss|atom)\+xml", tag, re.I):
                m = re.search(r'href=["\']([^"\']+)', tag)
                if m:
                    found.append(urllib.parse.urljoin(site, html.unescape(m.group(1))))
    except Exception:
        pass
    try:
        for line in get(base + "/robots.txt", 8).decode("utf-8", "ignore").splitlines():
            m = re.match(r"\s*sitemap:\s*(\S+)", line, re.I)
            if m and re.search(r"news|haber|gundem|son-?dakika", m.group(1), re.I):
                found.append(m.group(1))
    except Exception:
        pass
    seen, out = set(), []
    for u in sorted(found, key=lambda u: (hint and hint not in u.lower(), "sitemap" in u.lower())):
        if u not in seen:
            seen.add(u)
            out.append(u)
    return out[:6]


_JSON_WARN = {}
def get_json(url):
    raw = get(url, 15)
    # utf-8-sig: baştaki görünmez BOM işaretini atar. EuroLeague'in canlı servisi (ASP.NET) bunu koyuyor;
    # eskiden json.loads her canlı skor isteğinde JSONDecodeError veriyordu (13.10 akşamı EuroLeague skorları bu yüzden gelmedi).
    txt = raw.decode("utf-8-sig", "ignore").strip()
    try:
        return json.loads(txt)
    except ValueError:
        host = urllib.parse.urlparse(url).netloc
        if time.time() - _JSON_WARN.get(host, 0) > 3600:      # tanı: saatte bir, yanıtın başı kayda düşer
            _JSON_WARN[host] = time.time()
            log("JSON okunamadı", host, f"({len(raw)} bayt):", repr(raw[:80]))
        raise


# ───────────────────────── skorlar (ESPN) ─────────────────────────
# Her lig için: varsayılan skor sayfası (lig takvimi) → takvimdeki son 2 maç günü + sıradaki 3 maç günü
# ayrı ayrı çekilir. Canlı maç olan gün ~40 sn'de, bugünün diğer maçları 5 dk'da, ileri tarihler 30 dk'da,
# biten günler 3 saatte bir yenilenir; sunucu yorulmasın diye her turda en fazla birkaç istek atılır.
STATUS_TR = {
    "STATUS_HALFTIME": "İY", "STATUS_FULL_TIME": "MS", "STATUS_FINAL": "MS", "STATUS_FINAL_AET": "UZ", "STATUS_FINAL_PEN": "PEN",
    "STATUS_POSTPONED": "ERT", "STATUS_CANCELED": "İPT", "STATUS_ABANDONED": "YRD", "STATUS_SUSPENDED": "ASK", "STATUS_DELAYED": "GEC",
    "STATUS_END_OF_EXTRATIME": "UZ", "STATUS_SHOOTOUT": "PEN", "STATUS_OVERTIME": "UZ", "STATUS_END_OF_REGULATION": "90'",
}
CAL = {}            # lig → {"days": [YYYYMMDD], "t": zaman}
FETCHED = {}        # (lig, gün) → son çekim zamanı
BACKOFF = {"until": 0}


def espn_day(ts):
    """ESPN tarih parametresi ABD Doğu saatine göre gün ister; Avrupa maçları için yaklaşık UTC-4."""
    return datetime.fromtimestamp(ts, timezone(timedelta(hours=-4))).strftime("%Y%m%d")


def parse_iso(s):
    try:
        return datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()
    except Exception:
        return None


def calendar_days(board):
    """Lig takvimindeki maç günleri (YYYYMMDD). Liste tipi takvimde (kupa turları) her turun gün aralığı açılır."""
    days = set()
    for lg in board.get("leagues") or []:
        cal = lg.get("calendar") or []
        white = lg.get("calendarIsWhitelist", True)
        if not white:
            return None
        def add_range(a, b):
            ta, tb = parse_iso(a or ""), parse_iso(b or a or "")
            if ta is None:
                return
            tb = tb or ta
            if tb - ta > 8 * 86400:
                # Uzun aralık (ör. Şampiyonlar Ligi "Lig aşaması 27 Ağu – 15 Şub"): yalnız bugünün çevresi taranır.
                # Eskiden aralığın ilk 8 günü alınıyordu; bugün hiç taranmıyor, ŞL / Avrupa kupası maçları canlı güncellenmiyordu (14.10).
                now = time.time()
                ta, tb = max(ta, now - 2 * 86400), min(tb, now + 6 * 86400)
            n = 0
            while ta <= tb + 1 and n < 9:
                days.add(datetime.fromtimestamp(ta, timezone.utc).strftime("%Y%m%d"))
                ta += 86400; n += 1
        for c in cal:
            if isinstance(c, str):
                add_range(c, c)
            elif isinstance(c, dict):
                for e in c.get("entries") or [c]:
                    add_range(e.get("startDate"), e.get("endDate"))
    return sorted(days)


def parse_event(lid, ev):
    comp = (ev.get("competitions") or [{}])[0]
    st = (comp.get("status") or ev.get("status") or {})
    typ = st.get("type") or {}
    milli = bool(LG.get(lid, {}).get("milli"))
    teams, raw_ids = {}, {}
    for c in comp.get("competitors") or []:
        side = "h" if c.get("homeAway") == "home" else "a"
        t = team_info(c.get("team"), milli)
        sc = c.get("score")
        if isinstance(sc, dict):
            sc = sc.get("value")
        try:
            t["sc"] = int(float(sc)) if sc not in (None, "") else None
        except Exception:
            t["sc"] = None
        t["form"] = (c.get("form") or "")[-5:]
        t["win"] = bool(c.get("winner"))
        ls = c.get("linescores") or []
        if ls:
            try: t["ht"] = int(float(ls[0].get("value")))
            except Exception: pass
            try: t["q"] = [int(float(x.get("value"))) for x in ls]
            except Exception: pass
        if c.get("shootoutScore") is not None:
            t["pen"] = c.get("shootoutScore")
        teams[side] = t
        raw_ids[str((c.get("team") or {}).get("id"))] = side
    if "h" not in teams or "a" not in teams:
        return None
    state = typ.get("state") or "pre"
    name = typ.get("name") or ""
    if state == "pre":
        teams["h"]["sc"] = teams["a"]["sc"] = None
    goals, cards = [], []
    for d in comp.get("details") or []:
        side = raw_ids.get(str((d.get("team") or {}).get("id")), "h")
        ath = (d.get("athletesInvolved") or [{}])[0]
        who = ath.get("shortName") or ath.get("displayName") or ""
        m = (d.get("clock") or {}).get("displayValue") or ""
        if d.get("scoringPlay") and not d.get("shootout"):
            goals.append({"m": m, "s": side, "p": who, "pen": bool(d.get("penaltyKick")), "og": bool(d.get("ownGoal"))})
        elif d.get("redCard") or d.get("yellowCard"):
            cards.append({"m": m, "s": side, "p": who, "red": bool(d.get("redCard"))})
    venue = comp.get("venue") or ev.get("venue") or {}
    label = STATUS_TR.get(name)
    basket = LG.get(lid, {}).get("spor") == "basket"
    if basket and state == "in":
        p = st.get("period") or 1
        q = "UZ" if p > 4 else f"Ç{p}"
        label = "DA" if name == "STATUS_HALFTIME" else f"{q} sonu" if name == "STATUS_END_PERIOD" else f"{q} {st.get('displayClock') or ''}".strip()
    if state == "in" and not label:
        label = st.get("displayClock") or "CANLI"
    if state == "post" and not label:
        label = "MS"
    t0 = parse_iso(ev.get("date") or comp.get("date") or "") or time.time()
    note = ""
    for n in comp.get("notes") or []:
        if n.get("headline"):
            note = n["headline"]
            break
    return {"id": str(ev.get("id")), "lg": lid, "t": t0, "st": state, "code": name, "lbl": label or "", "sport": "basket" if basket else "futbol",
            "clk": st.get("displayClock") or "", "per": st.get("period") or 0,
            "h": teams["h"], "a": teams["a"], "g": goals, "c": cards,
            "v": venue.get("fullName") or venue.get("displayName") or "",
            "city": ((venue.get("address") or {}).get("city") or ""),
            "note": note, "upd": time.time()}


def fetch_board(lid, day=None):
    url = f"{ESPN}/site/v2/sports/{LG.get(lid, {}).get('yol') or 'soccer/' + lid}/scoreboard" + (f"?dates={day}" if day else "")
    return get_json(url)


def ingest(lid, board, day=None):
    got = []
    for ev in board.get("events") or []:
        try:
            e = parse_event(lid, ev)
        except Exception as ex:
            log("maç okunamadı", lid, type(ex).__name__)
            continue
        if e:
            got.append(e)
    with LOCK:
        if day:
            # o güne ait eski kayıtlar (ertelenip silinen maçlar dahil) yenisiyle değişir
            for k in [k for k, v in STATE["events"].items() if v["lg"] == lid and v.get("day") == day and k not in {g["id"] for g in got}]:
                STATE["events"].pop(k, None)
        for e in got:
            old = STATE["events"].get(e["id"])
            e["day"] = day or (old or {}).get("day") or espn_day(e["t"])
            STATE["events"][e["id"]] = e
        STATE["scoresUpdated"] = time.time()
        STATE["scoresError"] = None
    return got


def ok_health(lid, ok, err=None, n=None):
    with LOCK:
        h = STATE["espnHealth"].setdefault(lid, {})
        h.update({"ok": ok, "err": err, "t": time.time()})
        if n is not None:
            h["n"] = n


def refresh_calendar(lid):
    try:
        board = fetch_board(lid)
    except urllib.error.HTTPError as e:
        if e.code in (429, 503):
            BACKOFF["until"] = time.time() + 10 * 60
        if e.code in (400, 404):
            # lig kodu ESPN'de yok: bir gün boyunca hiç sorulmaz
            ok_health(lid, False, f"lig kodu bulunamadı (HTTP {e.code})")
            CAL[lid] = {"days": [], "t": time.time() + 18 * 3600, "dead": True}
            TABLE_T[lid] = time.time() + 24 * 3600
            return
        ok_health(lid, False, f"HTTP {e.code}")
        CAL[lid] = {"days": CAL.get(lid, {}).get("days", []), "t": time.time() - 5 * 3600}  # 1 saat sonra yeniden dene
        return
    except Exception as e:
        ok_health(lid, False, type(e).__name__)
        CAL[lid] = {"days": CAL.get(lid, {}).get("days", []), "t": time.time() - 5 * 3600}
        return
    days = calendar_days(board)
    got = ingest(lid, board)
    if days is None:  # takvim "kara liste" tipindeyse: bugün −2 … +6 her gün
        today = datetime.now(IST).date()
        days = [(today + timedelta(d)).strftime("%Y%m%d") for d in range(-2, 7)]
    CAL[lid] = {"days": days, "t": time.time()}
    ok_health(lid, True, None, len(got))


def window_days(lid):
    """Son maç günü ve sıradaki maç günü + çevresindeki günler. ESPN takvimi bazı liglerde haftanın yalnız bir gününü
    listeler; cuma/pazartesi maçları kaçmasın diye o günlerin ±3 günü de taranır."""
    if CAL.get(lid, {}).get("dead"):
        return []           # ESPN'de olmayan lig kodu: hiç sorulmaz
    days = CAL.get(lid, {}).get("days") or []
    today = espn_day(time.time())
    past = [d for d in days if d < today][-2:]
    future = [d for d in days if d >= today][:3]
    out = set(past + future)
    shift = lambda d, k: (datetime.strptime(d, "%Y%m%d") + timedelta(days=k)).strftime("%Y%m%d")
    if past:
        out |= {shift(past[-1], k) for k in range(-3, 4) if shift(past[-1], k) < today}
    if future:
        out |= {shift(future[0], k) for k in range(-3, 4) if shift(future[0], k) >= today}
    # Takvim ne derse desin dün, bugün ve yarın her ligde taranır (maçsız gün ucuzdur: 5–30 dk'da bir tek istek)
    out |= {shift(today, -1), today, shift(today, 1)}
    return sorted(out)


def day_interval(lid, day):
    now, today = time.time(), espn_day(time.time())
    with LOCK:
        evs = [e for e in STATE["events"].values() if e["lg"] == lid and e.get("day") == day]
    hot = [e for e in evs if e["st"] == "in" or (e["st"] == "pre" and -4 * 3600 < now - e["t"] < 4 * 3600 and e["t"] - now < 20 * 60)]
    if hot:
        return 20 if any(is_big(e) for e in hot) else 40      # dört büyükler (ve A Milli) sahadaysa 20 sn
    if day == today or any(e["st"] == "post" and now - e["t"] < 4 * 3600 for e in evs):
        return 300
    if day > today:
        return 1800
    return 3 * 3600


TABLE_T = {}
NOTE_TR = [("relegation playoff", "Düşme play-off"), ("relegation", "Küme düşme"), ("promotion playoff", "Play-off"), ("promotion", "Üst lig"),
           ("champions league qual", "ŞL eleme"), ("champions league", "Şampiyonlar Ligi"), ("europa league qual", "AL eleme"),
           ("europa league", "Avrupa Ligi"), ("conference league qual", "KL eleme"), ("conference league", "Konferans Ligi"),
           ("knockout", "Play-off turu"), ("playoff", "Play-off"), ("round of 16", "Son 16"), ("next round", "Üst tur"), ("qualif", "Eleme")]


def note_tr(desc):
    d = (desc or "").lower()
    for k, v in NOTE_TR:
        if k in d:
            return v
    return desc or ""


def refresh_table(lid):
    TABLE_T[lid] = time.time()
    try:
        raw = get_json(f"{ESPN}/v2/sports/soccer/{lid}/standings")
    except Exception as e:
        ok_health(lid, False, "puan: " + type(e).__name__)
        return
    milli = bool(LG[lid].get("milli"))
    groups = []
    for ch in raw.get("children") or []:
        rows = []
        for en in ((ch.get("standings") or {}).get("entries") or []):
            s = {x.get("name"): x.get("value") for x in en.get("stats") or []}
            note = en.get("note") or {}
            ti = team_info(en.get("team"), milli)
            num = lambda k: int(s[k]) if isinstance(s.get(k), (int, float)) else 0
            rows.append({"r": num("rank"), "t": ti, "o": num("gamesPlayed"), "g": num("wins"), "b": num("ties"), "m": num("losses"),
                         "a": num("pointsFor"), "y": num("pointsAgainst"), "av": num("pointDifferential"), "p": num("points"),
                         "nt": note_tr(note.get("description")), "nc": ("#" + note["color"].lstrip("#")) if note.get("color") else ""})
        rows.sort(key=lambda r: (r["r"] or 999, -r["p"]))
        if rows:
            groups.append({"name": ch.get("name") or "", "rows": rows})
    if groups:
        with LOCK:
            STATE["tables"][lid] = {"lg": lid, "groups": groups, "t": time.time(), "season": (raw.get("season") or {}).get("displayName") or ""}


def refresh_scores(full=False):
    if time.time() < BACKOFF["until"]:
        return
    now = time.time()
    jobs = []
    for l in ESPN_LEAGUES:
        lid = l["id"]
        if full or now - CAL.get(lid, {}).get("t", 0) > 6 * 3600:
            jobs.append(("cal", lid, None))
    # takvim önce (gün listesi ona bağlı)
    if jobs:
        with ThreadPoolExecutor(max_workers=4) as ex:
            list(ex.map(lambda j: refresh_calendar(j[1]), jobs))
    day_jobs, today = [], espn_day(now)
    for l in ESPN_LEAGUES:
        lid = l["id"]
        for d in window_days(lid):
            iv = day_interval(lid, d)
            last = FETCHED.get((lid, d))
            due = last + iv if last else now      # hiç çekilmemiş gün "şimdi" sırasına girer (eskiden 0 sayılıp canlı maçın önüne geçiyordu)
            if full or now >= due:
                day_jobs.append((0 if iv <= 20 else 1 if iv <= 40 else 2, 0 if d == today else 1, due, lid, d))   # 0: dört büyükler canlı · 1: canlı · 2: diğer
    # Canlı maç olan günler her zaman önce ve sınırsız; kalan yer en çok gecikenlere.
    # (Eski kural yalnız gecikmeye bakıyordu: sunucu açılınca yüzlerce çekilmemiş gün canlı maçın önüne geçiyor,
    #  canlı skor 15–30 dk donuyordu — 13.10 GS–Barcelona'da İY'de / 74'te kalması bundandı.)
    day_jobs.sort()
    hot = [j for j in day_jobs if j[0] < 2]
    day_jobs = hot + [j for j in day_jobs if j[0] == 2][: max(0, (60 if full else 10) - len(hot))]
    def one(j):
        *_, lid, d = j
        FETCHED[(lid, d)] = time.time()
        try:
            ingest(lid, fetch_board(lid, d), d)
            return True
        except urllib.error.HTTPError as e:
            if e.code in (429, 503):
                BACKOFF["until"] = time.time() + 10 * 60
                log("ESPN yavaşla dedi (", e.code, "); 10 dk ara veriliyor")
            ok_health(lid, False, f"HTTP {e.code}")
        except Exception as e:
            ok_health(lid, False, type(e).__name__)
        return False
    if day_jobs:
        with ThreadPoolExecutor(max_workers=4) as ex:
            res = list(ex.map(one, day_jobs))
        if not any(res):
            with LOCK:
                STATE["scoresError"] = "Skor kaynağı yanıt vermedi; son başarılı veriler gösteriliyor."
    # puan durumları
    for l in ESPN_LEAGUES:
        lid = l["id"]
        if not l.get("tablo"):
            continue
        with LOCK:
            live = any(e["lg"] == lid and (e["st"] == "in" or (e["st"] == "post" and now - e["t"] < 3 * 3600)) for e in STATE["events"].values())
        if full or now - TABLE_T.get(lid, 0) > (600 if live else 3600):
            refresh_table(lid)
    # eski maçları at (10 gün)
    with LOCK:
        for k in [k for k, v in STATE["events"].items() if v["t"] < now - 10 * 86400]:
            STATE["events"].pop(k, None)
    if full:
        with LOCK:
            n = len(STATE["events"])
        log(f"skor: {n} maç, {len(STATE['tables'])} puan tablosu")
        save_cache()


# ───────────────────────── maç ayrıntısı: canlı anlatım, kadrolar, istatistik (büyük maçlar) ─────────────────────────
# data/takimlar.json → "anlatim" listesindeki takımlar (FB, GS, BJK, TS, Türkiye) sahadayken ESPN'in maç özeti çekilir:
# olaylar (gol, kart, değişiklik, düdükler) Türkçe anlatım satırına çevrilir; istatistikteki artışlar da
# ("korner", "isabetli şut", "ofsayt"…) anlatım satırı olur. Yalnız veriden; uydurma cümle yok.
FOCUS_ORDER = list(TEAMS.get("anlatim", []))
FOCUS = set(FOCUS_ORDER)
DETAILS = {}         # maç no → ayrıntı
DETAIL_T = {}
STAT_KEYS = ["possessionPct", "totalShots", "shotsOnTarget", "wonCorners", "foulsCommitted", "offsides", "yellowCards", "redCards", "saves", "passPct", "accuratePasses", "totalPasses"]


def is_big(e):
    return e["h"]["n"] in FOCUS or e["a"]["n"] in FOCUS


def is_focus(e):
    """Canlı anlatım adayı: ana ligler (ligler.json → ana: true; Süper Lig, Avrupa kupaları ve büyük Avrupa ligleri)
    + dört büyükler / A Milli'nin her maçı. Ekran hepsini sırayla verir; önce dört büyükler."""
    return bool(LG.get(e["lg"], {}).get("ana")) or is_big(e)


def focus_window(e, now):
    if not is_focus(e):
        return 0
    if e["st"] == "in":
        return 20 if is_big(e) else 30 if e["lg"] == "tur.1" else 75   # dört büyükler 20 sn · Süper Lig 30 sn · diğerleri ~75 sn
    if not (is_big(e) or e["lg"] == "tur.1"):
        return 0              # maç önü / sonu yalnız Süper Lig ve büyük maçlar için
    if e["st"] == "pre" and -3600 < e["t"] - now < 90 * 60:
        return 120            # maç önü: ilk 11'ler genelde ~1 saat önce açıklanır
    if e["st"] == "post" and now - e["t"] < 4 * 3600:
        return 300            # maç sonu ekranı için birkaç kez daha
    return 0


def _num(v):
    try:
        return float(str(v).replace("%", ""))
    except Exception:
        return None


def ke_line(k, e, side_of):
    """ESPN olay kaydı → Türkçe anlatım satırı. Tanınmayan olay atlanır."""
    typ = ((k.get("type") or {}).get("text") or "").lower()
    side = side_of.get(str((k.get("team") or {}).get("id")))
    team = e[side]["n"] if side else ""
    names = [((p.get("athlete") or {}).get("displayName") or "") for p in (k.get("participants") or [])]
    who = names[0] if names else ""
    m = (k.get("clock") or {}).get("displayValue") or ""
    text = k.get("text") or ""
    if k.get("scoringPlay") or typ.startswith("goal") or "penalty - scored" in typ or "own goal" in typ:
        how = " (penaltıdan)" if "penalty" in typ else " (kafa vuruşu)" if "header" in typ else " (kendi kalesine)" if "own goal" in typ else ""
        return {"m": m, "k": "gol", "s": side, "x": f"GOL! {team} golü buldu. {who}{how}".strip()}
    if "yellow" in typ:
        return {"m": m, "k": "sari", "s": side, "x": f"Sarı kart: {who} ({team})"}
    if "red" in typ:
        return {"m": m, "k": "kirmizi", "s": side, "x": f"Kırmızı kart! {who} oyundan atıldı ({team})"}
    if "substitution" in typ:
        mm = re.search(r"\.\s*(.+?) replaces (.+?)(?:\.|$)", text)
        a, b = (mm.group(1), mm.group(2)) if mm else ((names + ["", ""])[0], (names + ["", ""])[1])
        a, b = (re.sub(r"\s+because of an injury", "", x).strip() for x in (a, b))
        return {"m": m, "k": "degisiklik", "s": side, "x": f"Oyuncu değişikliği ({team}): {a} oyuna girdi, {b} çıktı" + (" (sakatlık)" if "injury" in text else "")}
    if "penalty" in typ and ("miss" in typ or "saved" in typ):
        return {"m": m, "k": "penalti", "s": side, "x": f"Penaltı {'kurtarıldı' if 'saved' in typ else 'kaçtı'}! {who} ({team})"}
    if "kickoff" in typ:
        return {"m": m or "0'", "k": "duduk", "s": None, "x": "Hakem ilk düdüğü çaldı, maç başladı."}
    if "halftime" in typ or typ == "end 1st half":
        return {"m": m or "45'", "k": "duduk", "s": None, "x": "İlk yarı sona erdi."}
    if "start 2nd half" in typ or "second half" in typ:
        return {"m": m or "46'", "k": "duduk", "s": None, "x": "İkinci yarı başladı."}
    if "end regular" in typ or "full time" in typ or typ == "end game":
        return {"m": m or "90'", "k": "duduk", "s": None, "x": "Hakem son düdüğü çaldı, maç sona erdi."}
    if "var" in typ.split() or "video" in typ:
        return {"m": m, "k": "var", "s": side, "x": f"VAR incelemesi{(' — ' + team) if team else ''}"}
    return None


STAT_LINES = {  # istatistik artışı → anlatım (takım adı başa)
    "wonCorners": ("korner", "{t} korner kazandı ({v}. korner)"),
    "shotsOnTarget": ("sut", "{t} kaleyi buldu: isabetli şut ({v})"),
    "offsides": ("ofsayt", "{t} ofsayta düştü"),
    "saves": ("kurtaris", "{t} kalecisi kurtardı ({v}. kurtarış)"),
}


def parse_rosters(raw, e, side_of):
    out = {}
    for r in raw.get("rosters") or []:
        side = "h" if r.get("homeAway") == "home" else "a"
        if str((r.get("team") or {}).get("id")) in side_of:
            side = side_of[str(r["team"]["id"])]
        pl = []
        for p in r.get("roster") or []:
            a = p.get("athlete") or {}
            plays = p.get("plays") or []
            def has(flag):
                return any(x.get(flag) for x in plays)
            pl.append({"no": str(p.get("jersey") or ""), "n": a.get("shortName") or a.get("displayName") or "", "pos": ((p.get("position") or {}).get("abbreviation") or ""),
                       "fp": int(_num(p.get("formationPlace")) or 0), "st": bool(p.get("starter")), "in": bool(p.get("subbedIn")), "out": bool(p.get("subbedOut")),
                       "g": sum(1 for x in plays if x.get("scoringPlay") and not x.get("ownGoal")), "y": has("yellowCard"), "r": has("redCard")})
        if pl:
            out[side] = {"f": r.get("formation") or "", "p": pl}
    return out


def parse_box_players(raw, side_of):
    """Basketbol: boxscore oyuncuları → {h/a: {f:"", p:[{n, no, pos, st, pts}]}} (ilk 5 ve yedekler; salon canlandırmasında gerçek isimler için)."""
    out = {}
    try:
        for t in ((raw.get("boxscore") or {}).get("players") or []):
            side = side_of.get(str((t.get("team") or {}).get("id")))
            if not side:
                continue
            pl = []
            for grp in t.get("statistics") or []:
                labels = [str(x).upper() for x in (grp.get("labels") or grp.get("names") or [])]
                ip = labels.index("PTS") if "PTS" in labels else -1
                for a in grp.get("athletes") or []:
                    at = a.get("athlete") or {}
                    if a.get("didNotPlay"):
                        continue
                    st = a.get("stats") or []
                    pts = _num(st[ip]) if 0 <= ip < len(st) else None
                    pl.append({"n": at.get("displayName") or at.get("shortName") or "", "no": str(at.get("jersey") or ""),
                               "pos": ((at.get("position") or {}).get("abbreviation") or ""), "st": bool(a.get("starter")), "pts": int(pts or 0)})
            if pl:
                out[side] = {"f": "", "p": pl}
    except Exception:
        return {}
    return out


def parse_stats(raw, side_of):
    out = {}
    for t in ((raw.get("boxscore") or {}).get("teams") or []):
        side = side_of.get(str((t.get("team") or {}).get("id")))
        if not side:
            continue
        out[side] = {s.get("name"): _num(s.get("displayValue")) for s in t.get("statistics") or [] if s.get("name") in STAT_KEYS}
    return out


def refresh_details():
    now = time.time()
    with LOCK:
        evs = [dict(e) for e in STATE["events"].values()]
    due = []
    for e in evs:
        if e["lg"] == EL_LID:
            continue          # EuroLeague kendi servisiyle
        iv = focus_window(e, now)
        if iv and now - DETAIL_T.get(e["id"], 0) >= iv:
            due.append((0 if (is_big(e) or e["lg"] == "tur.1") else 1, DETAIL_T.get(e["id"], 0), e))
    due.sort(key=lambda x: (x[0], x[1]))
    for _, _, e in due[:10]:   # her turda en fazla 10 maç (önce büyükler ve Süper Lig)
        DETAIL_T[e["id"]] = now
        try:
            raw = get_json(f"{ESPN}/site/v2/sports/{LG.get(e['lg'], {}).get('yol') or 'soccer/' + e['lg']}/summary?event={e['id']}")
        except Exception as ex:
            log("maç ayrıntısı alınamadı", e["h"]["n"], "-", e["a"]["n"], type(ex).__name__)
            continue
        dump_raw(e, raw)
        side_of = {e["h"]["id"]: "h", e["a"]["id"]: "a"}
        old = DETAILS.get(e["id"]) or {}
        if e.get("sport") == "basket":   # NBA: sayı, mola, çeyrek sonu
            qh, qa = e["h"].get("q") or [], e["a"].get("q") or []
            info = ((raw.get("gameInfo") or (raw.get("boxscore") or {}).get("gameInfo")) or {})
            DETAILS[e["id"]] = {"id": e["id"], "lines": nba_lines(raw, e, side_of) or old.get("lines") or [], "sx": [], "stats": {}, "lineups": parse_box_players(raw, side_of) or old.get("lineups") or {},
                                "periods": [[qh[i] if i < len(qh) else 0, qa[i] if i < len(qa) else 0] for i in range(max(len(qh), len(qa)))],
                                "ref": ", ".join(o.get("displayName") or "" for o in (info.get("officials") or [])[:3]), "att": info.get("attendance"), "t": now}
            continue
        lines = [x for x in (ke_line(k, e, side_of) for k in raw.get("keyEvents") or []) if x]
        # ESPN düdük olaylarını her ligde göndermiyor: maçın durumundan (başladı / devre / ikinci yarı / bitti) eklenir
        kinds = {l["x"] for l in lines if l["k"] == "duduk"}
        per, half = e.get("per") or 0, e.get("lbl") == "İY"
        syn = []
        if e["st"] in ("in", "post"):
            syn.append(("0'", "Hakem ilk düdüğü çaldı, maç başladı."))
        if half or per >= 2 or e["st"] == "post":
            syn.append(("45'+", "İlk yarı sona erdi."))
        if per >= 2 and not half or e["st"] == "post":
            syn.append(("46'", "İkinci yarı başladı."))
        if e["st"] == "post":
            syn.append(("90'+", f"Hakem son düdüğü çaldı. Maç sonucu: {e['h']['n']} {e['h']['sc'] or 0}-{e['a']['sc'] or 0} {e['a']['n']}"))
        order = {"0'": -1, "45'+": 45.9, "46'": 45.95, "90'+": 999}
        lines += [{"m": m, "k": "duduk", "s": None, "x": x, "o": order[m]} for m, x in syn if x not in kinds]
        stats = parse_stats(raw, side_of)
        # istatistik artışlarından anlatım (yalnız canlıyken, ilk ölçümden sonra)
        extra = list(old.get("sx") or [])
        if e["st"] == "in" and old.get("stats"):
            for side in ("h", "a"):
                for key, (kind, tmpl) in STAT_LINES.items():
                    a, b = (old["stats"].get(side) or {}).get(key), (stats.get(side) or {}).get(key)
                    if a is not None and b is not None and b > a:
                        extra.append({"m": e.get("clk") or "", "k": kind, "s": side, "x": tmpl.format(t=e[side]["n"], v=int(b)), "t": now})
        info = ((raw.get("gameInfo") or (raw.get("boxscore") or {}).get("gameInfo")) or {})
        ref = next((o.get("displayName") for o in info.get("officials") or [] if "referee" in ((o.get("position") or {}).get("name") or "referee").lower()), "")
        d = {"id": e["id"], "lines": lines, "sx": extra[-40:], "stats": stats or old.get("stats") or {}, "lineups": parse_rosters(raw, e, side_of) or old.get("lineups") or {},
             "ref": ref, "att": info.get("attendance"), "t": now}
        DETAILS[e["id"]] = d
    for k in [k for k, v in DETAILS.items() if now - v["t"] > 6 * 3600]:
        DETAILS.pop(k, None)


def nba_lines(raw, e, side_of):
    out = []
    for p in raw.get("plays") or []:
        typ = ((p.get("type") or {}).get("text") or "").lower()
        text = p.get("text") or ""
        per = (p.get("period") or {}).get("number") or 1
        m = f"{'UZ' if per > 4 else 'Ç' + str(per)} {(p.get('clock') or {}).get('displayValue') or ''}".strip()
        side = side_of.get(str((p.get("team") or {}).get("id")))
        team = e[side]["n"] if side else ""
        if p.get("scoringPlay"):
            v = p.get("scoreValue") or 0
            who = text.split(" makes ")[0] if " makes " in text else ""
            kind, head = ("uclu", "Üçlük!") if v == 3 else ("basket", "İki sayı:") if v == 2 else ("serbest", "Serbest atış:")
            out.append({"m": m, "k": kind, "s": side, "x": f"{head} {who} ({team}) · {p.get('homeScore')}-{p.get('awayScore')}"})
        elif "timeout" in typ:
            out.append({"m": m, "k": "duduk", "s": side, "x": f"Mola: {team}" if team else "Mola"})
        elif "end period" in typ or typ.startswith("end of"):
            out.append({"m": m, "k": "duduk", "s": None, "x": "Uzatma bitti." if per > 4 else f"{per}. çeyrek bitti."})
        elif "end game" in typ:
            out.append({"m": m, "k": "duduk", "s": None, "x": "Maç sona erdi."})
    for i, l in enumerate(out):
        l["o"] = i
    return out[-60:]


def dump_raw(e, raw):
    """Tanılama: her maçın son ham özetinden kısa bir kesit data/tani/ klasörüne yazılır
    (olay ve anlatım biçimi değişirse ne geldiğini görebilmek için)."""
    try:
        os.makedirs(os.path.join(DATA, "tani"), exist_ok=True)
        cut = {"mac": f"{e['h']['n']} - {e['a']['n']}", "durum": e["lbl"], "zaman": datetime.now(IST).isoformat(timespec="seconds"),
               "anahtarlar": sorted(raw.keys()), "keyEvents": (raw.get("keyEvents") or [])[-25:], "commentary": (raw.get("commentary") or [])[-8:],
               "rosters_ozet": [{"homeAway": r.get("homeAway"), "formation": r.get("formation"), "ilk3": (r.get("roster") or [])[:3]} for r in raw.get("rosters") or []],
               "boxscore_takim": [{"takim": (t.get("team") or {}).get("displayName"), "stat": t.get("statistics")} for t in (raw.get("boxscore") or {}).get("teams") or []]}
        d = os.path.join(DATA, "tani")
        with open(os.path.join(d, f"ozet-{e['id']}.json"), "w", encoding="utf-8") as f:
            json.dump(cut, f, ensure_ascii=False, indent=1)
        if random.random() < 0.05:      # 7 günden eski tanı dosyaları silinir (sunucuda disk dolmasın)
            for n in os.listdir(d):
                fp = os.path.join(d, n)
                if time.time() - os.path.getmtime(fp) > 7 * 86400:
                    os.remove(fp)
    except Exception as ex:
        log("tanı dosyası yazılamadı:", ex)


def minute_val(m):
    nums = [int(x) for x in re.findall(r"\d+", m or "")]
    return (nums[0] if nums else 0) + (nums[1] / 100 if len(nums) > 1 else 0)


def details_payload():
    out = {}
    for k, d in list(DETAILS.items()):
        feed = sorted(d["lines"] + d["sx"], key=lambda x: (x.get("o", minute_val(x["m"])), x.get("t", 0)))
        out[k] = {"feed": feed[-60:], "stats": d["stats"], "lineups": d["lineups"], "ref": d["ref"], "att": d["att"], "t": d["t"], "periods": d.get("periods") or [], "fouls": d.get("fouls")}
    return out


# ───────────────────────── gol / asist krallığı ve kadrolar ─────────────────────────
LEADER_LGS = ["tur.1", "eng.1", "esp.1", "ita.1", "ger.1", "fra.1"]
LEAD_T, ROSTER_T = {}, {}
POS_TR = {"G": "Kaleci", "D": "Defans", "M": "Orta saha", "F": "Forvet"}


def refresh_leaders():
    now = time.time()
    for lid in LEADER_LGS:
        if now - LEAD_T.get(lid, 0) < 2 * 3600:
            continue
        LEAD_T[lid] = now
        try:
            raw = get_json(f"https://site.web.api.espn.com/apis/site/v2/sports/soccer/{lid}/statistics")
        except Exception as e:
            log("krallık alınamadı", lid, type(e).__name__)
            LEAD_T[lid] = now - 2 * 3600 + 1800  # yarım saat sonra yeniden dene
            continue
        cats = {}
        for st in raw.get("stats") or []:
            key = {"goalsLeaders": "gol", "assistsLeaders": "asist"}.get(st.get("name"))
            if not key:
                continue
            rows = []
            for ld in (st.get("leaders") or [])[:20]:
                a = ld.get("athlete") or {}
                s = {x.get("name"): x.get("value") for x in a.get("statistics") or []}
                rows.append({"n": a.get("displayName") or "", "sn": a.get("shortName") or "", "no": a.get("jersey") or "", "t": team_info(a.get("team")),
                             "o": int(s.get("appearances") or 0), "g": int(s.get("totalGoals") or (ld.get("value") if key == "gol" else 0) or 0),
                             "a": int(s.get("goalAssists") or (ld.get("value") if key == "asist" else 0) or 0)})
            if rows:
                cats[key] = rows
        if cats:
            with LOCK:
                STATE["leaders"][lid] = {"cats": cats, "t": now}


def cm(v, unit):
    try:
        v = float(v)
    except Exception:
        return None
    return round(v * unit)


def refresh_rosters():
    now = time.time()
    with LOCK:
        teams = {}
        for e in STATE["events"].values():
            for s in ("h", "a"):
                t = e[s]
                if t["n"] in FOCUS and t.get("tr") and e["lg"] in ("tur.1", "tur.2"):
                    teams[t["id"]] = (e["lg"], t)
    for tid, (lid, t) in teams.items():
        if now - ROSTER_T.get(tid, 0) < 12 * 3600:
            continue
        ROSTER_T[tid] = now
        try:
            raw = get_json(f"{ESPN}/site/v2/sports/soccer/{lid}/teams/{tid}/roster")
        except Exception as e:
            log("kadro alınamadı", t["n"], type(e).__name__)
            continue
        ath = raw.get("athletes") or []
        if ath and isinstance(ath[0], dict) and "items" in ath[0]:
            ath = [x for g in ath for x in g.get("items") or []]
        rows = []
        for a in ath:
            pos = ((a.get("position") or {}).get("abbreviation") or "")[:1].upper()
            nat = a.get("citizenship") or ((a.get("citizenshipCountry") or {}).get("name")) or ""
            hit = NATIONS.get(plain(nat))
            rows.append({"no": str(a.get("jersey") or ""), "n": a.get("displayName") or "", "pos": pos, "posn": POS_TR.get(pos, (a.get("position") or {}).get("displayName") or ""),
                         "age": a.get("age"), "nat": hit[0] if hit else nat, "nab": hit[1] if hit else plain(nat)[:3].upper(),
                         "h": cm(a.get("height"), 2.54), "w": cm(a.get("weight"), 0.4536)})
        order = {"G": 0, "D": 1, "M": 2, "F": 3}
        rows.sort(key=lambda r: (order.get(r["pos"], 4), int(r["no"]) if r["no"].isdigit() else 99))
        if rows:
            with LOCK:
                STATE["rosters"][tid] = {"t": t, "p": rows, "upd": now}


# ───────────────────────── EuroLeague (basketbol) — resmî EuroLeague servisleri ─────────────────────────
# Fikstür + skor: api-live.euroleague.net (6 saatte bir, maç günü 15 dk'da bir)
# Canlı skor / çeyrek / süre: live.euroleague.net/api/Header · canlı anlatım: live.euroleague.net/api/PlayByPlay (canlıyken ~30 sn)
EL_LID = "euroleague"
EL_T = {"list": 0}
EL_LIVE_T = {}
EL_WARN = {}
EL_COLORS = {"fenerbahce": ("Fenerbahçe", "FB", "#0a1f6e", "#ffd200"), "efes": ("Anadolu Efes", "EFS", "#002f6c", "#e30613"), "besiktas": ("Beşiktaş", "BJK", "#111111", "#ffffff"),
             "galatasaray": ("Galatasaray", "GS", "#a6192e", "#fdb912"), "real madrid": ("Real Madrid", "RMB", "#ffffff", "#febe10"), "barcelona": ("Barcelona", "BAR", "#a50044", "#004d98"),
             "olympiacos": ("Olympiacos", "OLY", "#e30613", "#ffffff"), "panathinaikos": ("Panathinaikos", "PAO", "#0b6b3e", "#ffffff"), "zalgiris": ("Zalgiris", "ZAL", "#0b6b3e", "#ffffff"),
             "maccabi": ("Maccabi Tel Aviv", "MTA", "#ffd200", "#0057a8"), "partizan": ("Partizan", "PAR", "#111111", "#ffffff"), "crvena zvezda": ("Kızılyıldız", "KZY", "#e30613", "#ffffff"),
             "bayern": ("Bayern Münih", "BAY", "#dc052d", "#ffffff"), "olimpia milan": ("Olimpia Milano", "MIL", "#e30613", "#ffffff"), "virtus": ("Virtus Bologna", "VIR", "#111111", "#ffffff"),
             "monaco": ("Monaco", "MON", "#e30613", "#ffffff"), "baskonia": ("Baskonia", "BKN", "#0b2a6b", "#c3271c"), "valencia": ("Valencia", "VAL", "#f58220", "#111111"),
             "paris": ("Paris Basketball", "PRS", "#111111", "#e30613"), "asvel": ("ASVEL", "ASV", "#0b2a6b", "#ffffff"), "hapoel": ("Hapoel Tel Aviv", "HTA", "#e30613", "#ffffff"),
             "dubai": ("Dubai Basketball", "DUB", "#111111", "#d4af37")}


def el_season():
    n = datetime.now(IST)
    return f"E{n.year if n.month >= 8 else n.year - 1}"


def el_team(club):
    club = club or {}
    name = club.get("name") or club.get("editorialName") or "?"
    key = plain(name)
    for k, (n, ab, c1, c2) in EL_COLORS.items():
        if k in key:
            return {"id": "EL:" + (club.get("code") or ab), "n": n, "ab": ab, "c1": c1, "c2": c2, "tr": k in ("fenerbahce", "efes", "besiktas", "galatasaray")}
    c = "#%06x" % (int(hashlib.md5(key.encode()).hexdigest()[:6], 16) & 0x7f7f7f)
    return {"id": "EL:" + (club.get("code") or key[:3]), "n": club.get("editorialName") or name, "ab": (club.get("tvCode") or club.get("code") or name[:3]).upper()[:3], "c1": c, "c2": "#ffffff", "tr": False}


def refresh_euroleague():
    now = time.time()
    with LOCK:
        mine = [e for e in STATE["events"].values() if e["lg"] == EL_LID]
    today_games = any(abs(e["t"] - now) < 6 * 3600 for e in mine)
    if now - EL_T["list"] > (900 if today_games else 6 * 3600):
        EL_T["list"] = now
        try:
            raw = get_json(f"https://api-live.euroleague.net/v2/competitions/E/seasons/{el_season()}/games")
            games = raw.get("data") if isinstance(raw, dict) else raw
            got = 0
            for g in games or []:
                t = parse_iso(g.get("utcDate") or "") or None
                if not t or t < now - 4 * 86400 or t > now + 8 * 86400:
                    continue
                gid = f"el-{g.get('gameCode')}"
                with LOCK:
                    old = STATE["events"].get(gid)
                h, a = el_team((g.get("local") or {}).get("club")), el_team((g.get("road") or {}).get("club"))
                played = bool(g.get("played"))
                if old and old["st"] == "in" and not played:
                    continue          # canlı maçı Header yönetiyor
                st = "post" if played else "pre"
                h["sc"] = (g.get("local") or {}).get("score") if played else None
                a["sc"] = (g.get("road") or {}).get("score") if played else None
                h["win"], a["win"] = played and (h["sc"] or 0) > (a["sc"] or 0), played and (a["sc"] or 0) > (h["sc"] or 0)
                h["form"] = a["form"] = ""
                e = {"id": gid, "lg": EL_LID, "sport": "basket", "code": str(g.get("gameCode")), "t": t, "st": st, "lbl": "MS" if played else "", "clk": "", "per": 0,
                     "h": h, "a": a, "g": [], "c": [], "v": ((g.get("venue") or {}).get("name") or ""), "city": "", "note": g.get("roundName") or "", "upd": now, "day": espn_day(t)}
                with LOCK:
                    STATE["events"][gid] = e
                got += 1
            ok_health(EL_LID, True, None, got)
        except Exception as ex:
            ok_health(EL_LID, False, type(ex).__name__)
            EL_T["list"] = now - 6 * 3600 + 1200
    # canlı penceredeki maçlar: başlamadan 10 dk önce … 3 saat sonrasına kadar
    with LOCK:
        cand = [dict(e) for e in STATE["events"].values() if e["lg"] == EL_LID and e["st"] != "post" and -600 < now - e["t"] < 3 * 3600]
    cand.sort(key=lambda e: not (e["h"].get("tr") or e["a"].get("tr")))     # Türk takımları (Fenerbahçe Beko, Efes, Beşiktaş…) önce
    for e in cand:
        if now - EL_LIVE_T.get(e["id"], 0) < (20 if (e["h"].get("tr") or e["a"].get("tr")) else 30):
            continue
        EL_LIVE_T[e["id"]] = now
        base = f"https://live.euroleague.net/api/%s?gamecode={e['code']}&seasoncode={el_season()}"
        try:
            hd = get_json(base % "Header")
        except Exception as ex:
            if now - EL_WARN.get(e["id"], 0) > 600:      # kayıt şişmesin: maç başına 10 dk'da bir
                EL_WARN[e["id"]] = now
                log("EuroLeague canlı skor alınamadı", e["h"]["n"], "-", e["a"]["n"], type(ex).__name__)
            continue
        q = str(hd.get("Quarter") or "").strip()
        rem = str(hd.get("RemainingPartialTime") or "").strip()
        sa, sb = hd.get("ScoreA"), hd.get("ScoreB")
        num = lambda v: int(v) if str(v).strip().isdigit() else None
        live = bool(hd.get("Live"))
        upd = {}
        if live:
            qn = num(q) or 1
            lbl = "DA" if qn == 2 and rem in ("00:00", "0:00") else (f"UZ {rem}" if qn > 4 else f"Ç{qn} {rem}")
            upd = {"st": "in", "lbl": lbl, "clk": lbl, "per": qn}
        elif (num(sa) or 0) + (num(sb) or 0) > 0 and str(hd.get("GameTime") or "").startswith(("40", "45", "50")):
            upd = {"st": "post", "lbl": "MS"}
        if upd:
            with LOCK:
                ev = STATE["events"].get(e["id"])
                if ev:
                    ev.update(upd)
                    ev["h"]["sc"], ev["a"]["sc"] = num(sa), num(sb)
                    if ev["st"] == "post":
                        ev["h"]["win"], ev["a"]["win"] = (ev["h"]["sc"] or 0) > (ev["a"]["sc"] or 0), (ev["a"]["sc"] or 0) > (ev["h"]["sc"] or 0)
                    ev["upd"] = now
                    STATE["scoresUpdated"] = now
            periods = []
            prev_a = prev_b = 0
            for i in range(1, 5):
                ca, cb = hd.get(f"ScoreQuarter{i}A"), hd.get(f"ScoreQuarter{i}B")
                if isinstance(ca, int) and isinstance(cb, int) and (ca or cb):
                    periods.append([ca - prev_a, cb - prev_b]); prev_a, prev_b = ca, cb
            ext = (hd.get("ScoreExtraTimeA") or 0, hd.get("ScoreExtraTimeB") or 0)
            if any(ext):
                periods.append([ext[0] - prev_a if ext[0] >= prev_a else ext[0], ext[1] - prev_b if ext[1] >= prev_b else ext[1]])
            lines = []
            try:
                pbp = get_json(base % "PlayByPlay")
                lines = el_lines(pbp, e)
            except Exception:
                pass
            old = DETAILS.get(e["id"]) or {}
            DETAILS[e["id"]] = {"id": e["id"], "lines": lines or old.get("lines") or [], "sx": [], "stats": {}, "lineups": {}, "periods": periods,
                                "ref": ", ".join(tr_title(x) for x in (hd.get("Referee1"), hd.get("Referee2")) if x), "att": None, "t": now,
                                "fouls": [hd.get("FoultsA"), hd.get("FoultsB")]}


def tr_title(s):
    s = (s or "").strip()
    if "," in s:
        last, first = [x.strip() for x in s.split(",", 1)]
        s = f"{first} {last}"
    return " ".join("-".join(x[:1].upper() + x[1:].lower() for x in w.split("-")) for w in s.split())


EL_PLAY = {"3FGM": ("uclu", "Üçlük! {p} ({t})"), "2FGM": ("basket", "İki sayı: {p} ({t})"), "FTM": ("serbest", "Serbest atış: {p} ({t})"), "FV": ("blok", "Blok: {p} ({t})"),
           "ST": ("calma", "Top çalma: {p} ({t})"), "TOUT": ("duduk", "Mola: {t}"), "OF": ("sari", "Hücum faulü: {p} ({t})"), "CMU_DI": ("sari", "Sportmenliğe aykırı faul: {p} ({t})"),
           "CMT": ("sari", "Teknik faul: {p} ({t})"), "CMD": ("kirmizi", "Diskalifiye faulü: {p} ({t})")}
QNAMES = ["FirstQuarter", "SecondQuarter", "ThirdQuarter", "ForthQuarter", "FourthQuarter", "ExtraTime"]


def el_lines(pbp, e):
    code_a = str(pbp.get("CodeTeamA") or "").strip()
    out = []
    qi = 0
    for qn in QNAMES:
        plays = pbp.get(qn) or []
        if not plays:
            continue
        qi += 1
        label = "UZ" if qn == "ExtraTime" else f"Ç{qi}"
        for pl in plays:
            pt = str(pl.get("PLAYTYPE") or "").strip()
            side = "h" if str(pl.get("CODETEAM") or "").strip() == code_a else "a"
            m = f"{label} {str(pl.get('MARKERTIME') or '').strip()}".strip()
            if pt == "BP":
                out.append({"m": m, "k": "duduk", "s": None, "x": f"{label.replace('Ç', '')}. çeyrek başladı." if label != "UZ" else "Uzatma başladı."})
                continue
            if pt == "EP":
                out.append({"m": m, "k": "duduk", "s": None, "x": "Uzatma bitti." if label == "UZ" else f"{label[1:]}. çeyrek bitti."})
                continue
            if pt not in EL_PLAY:
                continue
            kind, tmpl = EL_PLAY[pt]
            x = tmpl.format(p=tr_title(pl.get("PLAYER")), t=e[side]["n"])
            if pl.get("POINTS_A") is not None and pl.get("POINTS_B") is not None and pt.endswith("M"):
                x += f" · {pl.get('POINTS_A')}-{pl.get('POINTS_B')}"
            out.append({"m": m, "k": kind, "s": side, "x": x, "o": qi * 100 + len(out) / 1000})
    for i, l in enumerate(out):
        l["o"] = i          # sıra korunur (dakika yerine olay sırası)
    return out[-60:]


# ───────────────────────── haberler / yorumlar (RSS) ─────────────────────────
NONFOOT = re.compile(r"tenis|formula|\bf1\b|motogp|moto gp|güreş|atletizm|yüzme|hentbol|boks|okçuluk|halter|judo|"
                     r"taekwondo|eskrim|bisiklet|ralli|\bgolf\b|kayak|satranç|e-spor|espor|\bwnba\b|"
                     r"olimpiyat|paralimpik|kick ?boks|bilardo|masa tenisi|badminton|triatlon|maraton|buz pateni|curling|ragbi|beyzbol|amerikan futbolu|nfl|"
                     r"jokey|at yarışı|tay deneme|\bmma\b|\bufc\b|plaj voleybolu|sutopu|kürek|yelken|dart", re.I)
NONFOOT_DESC = re.compile(r"hentbol|formula 1|\btenis|motogp", re.I)
# Basketbol: yalnız erkekler (EuroLeague, NBA, BSL, A Milli). Voleybol: yalnız Filenin Sultanları (Kadın A Milli Takım).
BASKET = re.compile(r"basketbol|euroleague|eurocup|\bnba\b|\bbsl\b|potada|12 dev adam|\bfiba\b|basketbolcu|ribaund|fenerbahçe beko|anadolu efes|\bbeko\b", re.I)
WOMEN_BASKET = re.compile(r"kadın|kadınlar|tarfin|çbk mersin|wnba|euroleague women", re.I)
VOLLEY = re.compile(r"voleybol|filenin|file\b|smaç|sultanlar ligi|efeler ligi|\bcev\b|\bvnl\b", re.I)
SULTANS = re.compile(r"filenin sultanları|a milli kadın voleybol|kadın voleybol milli|milli voleybolcu|voleybol milli takım", re.I)
# Kadın basketbolu / kulüp voleybolu sponsor adları (başlıkta "basketbol" ya da "voleybol" geçmese de elenir)
OTHER_TEAMS = re.compile(r"çağdaş faktoring|çbk mersin|tarfin|\bboa\b|daikin|eczacıbaşı|vakıfbank|nilüfer belediyespor|aras kargo|kuzeyboru|zeren spor|bursa büyükşehir belediyespor kadın", re.I)
# "Beykoz 28-45 Beşiktaş" gibi iki tarafı da 10'dan büyük skor futbol değildir (basketbol işareti yoksa elenir)
BIG_SCORE = re.compile(r"(?<![\d.])(\d{2,3})\s*[-:–]\s*(\d{2,3})(?![\d.])")
COLON_SCORE = re.compile(r":\s*(\d{2,3})\b[^:]{2,40}:\s*(\d{2,3})\b")
SMALL_SCORE = re.compile(r"(?<![\d.:])\d{1,2}\s*[-–]\s*\d{1,2}(?![\d.])")
YOUTH = re.compile(r"\bU-?1\d\b|\bU-?2[0-3]\b|altyapı|akademi", re.I)
NOISE = re.compile(r"burç|magazin|dizi |hava durumu|altın fiyat|dolar kuru|tarif", re.I)
OFFICIAL = re.compile(r"\btff\b|pfdk|\bmhk\b|tahkim|uefa'dan|fifa'dan|kap'a|resmi açıklama|resmî açıklama|resmen açıkla|kulübünden açıklama|açıklama yaptı|bildirim|sevk edildi|ceza aldı|men cezası", re.I)
TRANSFER = re.compile(r"transfer|imza|imzayı|kiralık|bonservis|sözleşme|anlaşma sağla|anlaştı|teklif|ayrılık|yollar ayrıldı|yolları ayırdı|takviye|gündeminde|radarında|resmen açıkladı", re.I)
MATCH = re.compile(r"maç oynandı|oynandı|kupa|tur atla|turu\b|rövanş|kura çek|eşleşme|maç sonu|maçın ardından|yendi|mağlup|berabere|galibiyet|yenilgi|puan|\bgol|skor|tur atladı|elendi|kazandı|kaybetti|hangi kanalda|saat kaçta|"
                   r"ilk 11|muhtemel 11|kadro|maç önü|hazırlıkları|derbi|sonuçlar|fikstür|puan durumu|şampiyon|deplasman", re.I)
QUOTE = re.compile(r"konuştu|açıkladı|dedi\b|sözleri|röportaj|değerlendirdi|açıklamalar|tepki|isyan|yorumu|:\s*[\"“'‘]|: [A-ZÇĞİÖŞÜ]", re.I)
TAG = re.compile(r"<[^>]+>")


def classify(src_type, title):
    if src_type == "yorum":
        return "Köşe Yazısı"
    if OFFICIAL.search(title):
        return "Resmî Açıklama"
    if TRANSFER.search(title):
        return "Transfer"
    if MATCH.search(title) or SMALL_SCORE.search(title):
        return "Maç Haberi"
    if QUOTE.search(title):
        return "Demeç"
    return "Futbol Haberi"


def official_kind(src, kind):
    """Resmî kaynaktan (TFF, kulüp, federasyon) gelen genel duyuru 'Resmî Açıklama' sayılır; maç haberleri öyle kalır."""
    return "Resmî Açıklama" if src.get("resmi") and kind == "Futbol Haberi" else kind


TR_MON = {"oca": 1, "şub": 2, "mar": 3, "nis": 4, "may": 5, "haz": 6, "tem": 7, "ağu": 8, "eyl": 9, "eki": 10, "kas": 11, "ara": 12}


def parse_when(when):
    """RFC 822, ISO 8601 ya da Türkçe biçim ("1 Eki 2026 00:00:00")."""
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
        return datetime(int(m.group(3)), TR_MON[tr_lower(m.group(2))[:3]], int(m.group(1)),
                        int(m.group(4) or 0), int(m.group(5) or 0), tzinfo=IST).timestamp()
    return None


def child(item, *names):
    for el in item:
        tag = el.tag.split("}")[-1].lower()
        if tag in names and (el.text or "").strip():
            return el.text.strip()
    return ""


def feed_items(raw):
    """Önce düzgün XML; kesik/bozuk akışta (bazı siteler yarım dosya döndürür) düzenli ifadeyle kurtarma."""
    try:
        root = ET.fromstring(raw)
        items = root.findall(".//item") or [e for e in root.iter() if e.tag.split("}")[-1] == "entry"]
        out = []
        if not items:
            # Google Haber site haritası (RSS'i olmayan siteler): <url><loc/><news:news><news:title/><news:publication_date/></news:news></url>
            for u in (e for e in root if e.tag.split("}")[-1] == "url"):
                f = {e.tag.split("}")[-1]: (e.text or "").strip() for e in u.iter()}
                if f.get("title"):
                    out.append({"title": f["title"], "link": f.get("loc", ""), "desc": "", "author": "",
                                "when": f.get("publication_date") or f.get("lastmod") or ""})
            return out
        for it in items:
            link = child(it, "link")
            if not link:
                for el in it:
                    if el.tag.split("}")[-1] == "link" and el.get("href"):
                        link = el.get("href")
            out.append({"title": child(it, "title"), "link": link, "desc": child(it, "description", "summary"),
                        "author": child(it, "author", "creator", "name") or child(next((e for e in it if e.tag.split("}")[-1] == "author"), []), "name"),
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
        out.append({"title": tag("title"), "link": link, "desc": tag("description") or tag("summary"),
                    "author": tag("dc:creator") or tag("author"), "when": tag("pubDate") or tag("published") or tag("updated")})
    return out


TR_DATE = re.compile(r"\s*(\d{1,2})\s+(Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\s+(\d{4})\s*$", re.I)
URL_DATE = re.compile(r"-(\d{1,2})-(\d{1,2})-(20\d\d)(?:[/?#]|$)")
_FIRST_SEEN = {}


def list_items(src, raw, base):
    """RSS'i olmayan resmî siteler (TFF, kulüpler, federasyonlar, DHA): haber listesi sayfasındaki bağlantılar.
    Yalnız başlık + bağlantı alınır; haberin tamamı kaynağın sitesinde kalır. desen: bağlantının uyması gereken düzenli ifade."""
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        text = raw.decode("cp1254", "ignore")      # eski Türkçe siteler (ör. TFF) windows-1254 kullanır
    pat = re.compile(src["desen"])
    best = {}
    for href, inner in re.findall(r"<a\b[^>]*?href=[\"']([^\"'#]+)[\"'][^>]*>(.*?)</a>", text, re.S | re.I):
        link = urllib.parse.urljoin(base, html.unescape(href.strip()))
        if not pat.search(link):
            continue
        t = re.sub(r"\s+", " ", html.unescape(TAG.sub(" ", inner))).strip()
        if len(t) > len(best.get(link, "")):
            best[link] = t
    out, now = [], time.time()
    for i, (link, t) in enumerate(best.items()):
        when = None
        m = TR_DATE.search(t)
        if m:
            t = t[:m.start()].strip()
            when = parse_when(f"{m.group(1)} {m.group(2)[:3]} {m.group(3)} 12:00")
        m2 = URL_DATE.search(link)
        if not when and m2:
            try:
                when = datetime(int(m2.group(3)), int(m2.group(2)), int(m2.group(1)), 12, tzinfo=IST).timestamp()
            except ValueError:
                pass
        if len(t) < 12:
            continue
        if len(t) > 110:                       # bağlantı içinde başlık + özet birlikte gelmişse yalnız başlık kalsın
            m3 = re.search(r"[!?.…](?=\s+[A-ZÇĞİÖŞÜ])", t[25:])
            if m3:
                t = t[:25 + m3.end()]
        # tarihsiz bağlantı: ilk görüldüğü an (ilk turda sayfadaki sıraya göre dakikalık aralıkla)
        seen = _FIRST_SEEN.setdefault(link, now - i * 60 if not _FIRST_SEEN.get("_" + src["ad"]) else now)
        out.append({"title": t, "link": link, "desc": "", "author": "", "when": datetime.fromtimestamp(min(when or seen, now), IST).isoformat()})
    _FIRST_SEEN["_" + src["ad"]] = True
    if len(_FIRST_SEEN) > 20000:
        _FIRST_SEEN.clear()
    return out


def author_from_url(link):
    m = re.search(r"/yazarlar/([a-z0-9_\-]+)/", link or "", re.I)
    if not m:
        return ""
    return " ".join(w.capitalize() for w in re.split(r"[_\-]+", m.group(1)) if w)


def parse_feed(src, raw, url=""):
    out = []
    its = list_items(src, raw, url or src.get("liste", "")) if src.get("desen") else feed_items(raw)
    if src.get("link_icerir"):
        its = [i for i in its if src["link_icerir"] in (i["link"] or "")]
    for it in its[:60]:
        title = html.unescape(TAG.sub("", html.unescape(it["title"]))).strip()
        if not title:
            continue
        desc = re.sub(r"\s+", " ", html.unescape(TAG.sub(" ", html.unescape(it["desc"] or "")))).strip()
        desc = desc.replace("&hellip;", "…")
        link = html.unescape(it["link"] or "").strip()
        author = html.unescape(TAG.sub("", it["author"] or "")).strip()
        if "@" in author and "(" in author:
            author = author.split("(")[-1].rstrip(")")
        if src["tur"] == "yorum":
            author = author_from_url(link) or author
        if author.lower() in ("ntv spor", "aa", "anadolu ajansı", "sabah", "haberturk", "habertürk", "sözcü", "cnn türk", "fotomaç", "trt haber"):
            author = ""
        ts = parse_when(it["when"]) or time.time()
        text = f"{title} {desc[:300]}"
        if src["tur"] == "haber" and (NONFOOT.search(title) or NOISE.search(title) or NONFOOT_DESC.search(desc[:300]) or OTHER_TEAMS.search(title)):
            continue
        m = BIG_SCORE.search(title) or COLON_SCORE.search(title)
        if m and int(m.group(1)) >= 10 and int(m.group(2)) >= 10 and not BASKET.search(title):
            continue
        if src.get("zorunlu") and not re.search(src["zorunlu"], f"{title} {desc[:200]}", re.I):
            continue
        if src.get("resmi") and YOUTH.search(title):
            continue
        sport = None
        if VOLLEY.search(title) or VOLLEY.search(desc[:200]):
            if not (SULTANS.search(title) or SULTANS.search(desc[:300])):
                continue          # kulüp voleybolu ve erkek voleybolu akışa girmez
            sport = "Voleybol"
        elif BASKET.search(title) or BASKET.search(desc[:200]):
            if WOMEN_BASKET.search(title) or WOMEN_BASKET.search(desc[:200]):
                continue          # kadın basketbolu akışa girmez
            sport = "Basketbol"
        if len(desc) > 420:
            desc = desc[:417].rsplit(" ", 1)[0] + "…"
        out.append({
            "id": hashlib.sha1((link or title).encode()).hexdigest()[:12],
            "title": title, "summary": desc if desc != title else "", "link": link,
            "source": src["ad"].split(" · ")[0], "feed": src["ad"], "author": author[:60],
            "kind": sport or official_kind(src, classify(src["tur"], title)), "time": min(ts, time.time()), "teams": [] if sport else find_teams(text),
        })
    return out


MAX_AGE = {"Köşe Yazısı": 4 * 86400, "Resmî Açıklama": 4 * 86400}


def source_urls(src):
    """Önce son çalışan adres, sonra listedeki adresler, en son sitenin kendi ilan ettiği akışlar (6 saatte bir keşif)."""
    urls = [u for u in ([src.get("_ok")] + (src.get("urls") or [src.get("url") or src.get("liste")])) if u]
    if src.get("kesfet") and not src.get("_ok"):
        if time.time() - src.get("_kesif_t", 0) > 6 * 3600:
            src["_kesif_t"] = time.time()
            src["_kesif"] = discover_feeds(src["kesfet"], src.get("ipucu", ""))
        urls += src.get("_kesif") or []
    seen = set()
    return [u for u in urls if not (u in seen or seen.add(u))]


def fetch_source(src):
    """(haberler | None, hata) — adresler sırayla denenir; ilk dolu akış kullanılır ve hatırlanır."""
    err, parsed = "adres yok", None
    for url in source_urls(src):
        if not robots_ok(url):
            err = "robots.txt izin vermiyor"
            continue
        try:
            got = parse_feed(src, get(url), url)
        except Exception as e:
            err = f"{type(e).__name__}: {e}"[:80]
            if url == src.get("_ok"):
                src.pop("_ok", None)
            continue
        if got:
            src["_ok"] = src["url"] = url    # çalışan adres hatırlanır (Kaynak durumu'nda görünür)
            return got, None
        err, parsed = "boş akış", parsed or url
    if parsed:
        src["url"] = parsed
        return [], None       # akış açılıyor ama şu an filtreye uyan başlık yok
    return None, err


def refresh_news():
    items, health = [], []
    def one(src):
        return (src,) + fetch_source(src)
    with ThreadPoolExecutor(max_workers=10) as ex:
        for src, got, err in ex.map(one, SOURCES):
            health.append({"name": src["ad"], "ok": got is not None, "count": len(got or []), "err": err, "url": src.get("url") or (src.get("urls") or [""])[0]})
            items.extend(got or [])
    now = time.time()
    seen, uniq = set(), []
    for it in sorted(items, key=lambda x: -x["time"]):
        key = re.sub(r"\W+", "", plain(it["title"]))[:60]
        if key in seen or it["time"] < now - MAX_AGE.get(it["kind"], 2 * 86400):
            continue
        seen.add(key)
        uniq.append(it)
    with LOCK:
        if uniq:
            STATE["news"] = uniq[:300]
            STATE["newsUpdated"] = time.time()
        STATE["health"] = health
    log(f"haber/yorum: {len(uniq)} başlık, {sum(h['ok'] for h in health)}/{len(health)} kaynak")
    save_cache()


# ───────────────────────── demo verisi (internetsiz önizleme) ─────────────────────────
DEMO_SL = ["fenerbahce", "galatasaray", "besiktas", "trabzonspor", "basaksehir", "samsunspor", "goztepe", "eyupspor", "kasimpasa",
           "kocaelispor", "genclerbirligi", "antalyaspor", "alanyaspor", "konyaspor", "kayserispor", "rizespor", "gaziantep", "amed"]
DEMO_WORLD = {
    "eng.1": ["Arsenal", "Liverpool", "Manchester City", "Chelsea", "Aston Villa", "Tottenham Hotspur", "Newcastle United", "Manchester United"],
    "esp.1": ["Real Madrid", "Barcelona", "Atletico Madrid", "Villarreal", "Real Betis", "Athletic Club"],
    "ita.1": ["Internazionale", "Napoli", "Juventus", "AC Milan", "Atalanta", "Roma"],
    "ger.1": ["Bayern Munich", "Borussia Dortmund", "Bayer Leverkusen", "RB Leipzig"],
    "uefa.champions": ["Real Madrid", "Galatasaray", "Bayern Munich", "Fenerbahce", "Paris Saint-Germain", "Manchester City"],
}


def demo_team(name):
    if name in CLUBS:
        v = CLUBS[name]
        return {"id": name, "displayName": v[0]}
    return {"id": plain(name).replace(" ", "-"), "displayName": name, "shortDisplayName": name, "abbreviation": name[:3].upper(), "color": "%06x" % (hash(name) & 0xffffff)}


def demo_seed():
    rnd = random.Random(7)
    now = time.time()
    today = datetime.now(IST).replace(minute=0, second=0, microsecond=0)
    evs = {}
    n = 0
    def mk(lid, h, a, t, state, minute=0, gh=0, ga=0):
        nonlocal n
        n += 1
        th, ta = team_info(demo_team(h)), team_info(demo_team(a))
        th.update(sc=gh if state != "pre" else None, form="".join(rnd.choice("WWDL") for _ in range(5)), win=gh > ga and state == "post")
        ta.update(sc=ga if state != "pre" else None, form="".join(rnd.choice("WWDL") for _ in range(5)), win=ga > gh and state == "post")
        goals = []
        for s, k in (("h", gh), ("a", ga)):
            for _ in range(k):
                goals.append({"m": f"{rnd.randint(3, max(4, minute or 90))}'", "s": s, "p": rnd.choice(["DEMO Oyuncu", "DEMO Forvet", "DEMO Kanat", "DEMO Stoper"]), "pen": rnd.random() < .1, "og": False})
        goals.sort(key=lambda g: int(re.sub(r"\D", "", g["m"]) or 0))
        lbl = "MS" if state == "post" else (f"{minute}'" if state == "in" else "")
        if state == "in" and minute == 45:
            lbl = "İY"
        e = {"id": f"demo{n}", "lg": lid, "t": t, "st": state, "code": "STATUS_HALFTIME" if lbl == "İY" else "", "lbl": lbl, "clk": f"{minute}'", "per": 1 if minute <= 45 else 2,
             "h": th, "a": ta, "g": goals, "c": [], "v": "DEMO Stadyumu", "city": "", "note": "", "upd": now, "day": espn_day(t), "demoMin": minute}
        evs[e["id"]] = e
    sl = DEMO_SL[:]
    rnd.shuffle(sl)
    base = today.timestamp()
    # dün: 9 maç bitti · bugün: 2 canlı, 1 devre arası, 3 sırada · yarın ve sonraki gün: kalanlar
    pairs = [(sl[i], sl[i + 1]) for i in range(0, 18, 2)]
    for h, a in pairs:
        mk("tur.1", h, a, base - 86400 + rnd.choice([3, 6, 9]) * 3600, "post", 90, rnd.randint(0, 3), rnd.randint(0, 3))
    rnd.shuffle(sl)
    sl = ["fenerbahce", "galatasaray"] + [x for x in sl if x not in ("fenerbahce", "galatasaray")]
    pairs = [(sl[i], sl[i + 1]) for i in range(0, 18, 2)]
    mk("tur.1", *pairs[0], now - 62 * 60, "in", 58, 1, 1)
    mk("tur.1", *pairs[1], now - 30 * 60, "in", 27, 0, 1)
    mk("tur.1", *pairs[2], now - 50 * 60, "in", 45, 2, 0)
    for i, (h, a) in enumerate(pairs[3:6]):
        mk("tur.1", h, a, base + (i + 2) * 3600, "pre")
    for i, (h, a) in enumerate(pairs[6:]):
        mk("tur.1", h, a, base + 86400 + (i + 1) * 2.5 * 3600, "pre")
    for lid, names in DEMO_WORLD.items():
        nm = names[:]
        rnd.shuffle(nm)
        for i in range(0, len(nm) - 1, 2):
            kind = rnd.choice(["post", "post", "in", "pre"])
            t = now - 86400 + i * 3600 if kind == "post" else (now - 40 * 60 if kind == "in" else now + (i + 3) * 3600)
            mk(lid, nm[i], nm[i + 1], t, kind, 90 if kind == "post" else 40, rnd.randint(0, 3) if kind != "pre" else 0, rnd.randint(0, 2) if kind != "pre" else 0)
    mk("uefa.nations", "Turkey", "Italy", base + 2 * 86400 + 18 * 3600 - today.hour * 3600, "pre")
    # DEMO EuroLeague maçı (canlı)
    h, a = el_team({"name": "Fenerbahce Beko Istanbul", "code": "ULK"}), el_team({"name": "Real Madrid", "code": "MAD"})
    h["sc"], a["sc"], h["form"], a["form"], h["win"], a["win"] = 61, 58, "", "", False, False
    evs["el-demo"] = {"id": "el-demo", "lg": "euroleague", "sport": "basket", "code": "0", "t": now - 70 * 60, "st": "in", "lbl": "Ç3 04:12", "clk": "Ç3 04:12", "per": 3,
                      "h": h, "a": a, "g": [], "c": [], "v": "DEMO Salonu", "city": "", "note": "DEMO", "upd": now, "day": espn_day(now)}
    STATE["events"] = evs
    DETAILS["el-demo"] = {"id": "el-demo", "sx": [], "stats": {}, "lineups": {}, "periods": [[22, 18], [17, 21], [22, 19]], "ref": "DEMO Hakem", "att": None, "t": now,
                          "lines": [{"m": m, "k": k, "s": sd, "x": x, "o": i} for i, (m, k, sd, x) in enumerate([
                              ("Ç1 10:00", "duduk", None, "1. çeyrek başladı."), ("Ç1 08:41", "uclu", "h", "Üçlük! DEMO Şutör (Fenerbahçe) · 3-0"), ("Ç2 00:00", "duduk", None, "2. çeyrek bitti."),
                              ("Ç3 06:20", "basket", "a", "İki sayı: DEMO Pivot (Real Madrid) · 55-56"), ("Ç3 05:02", "duduk", "h", "Mola: Fenerbahçe"), ("Ç3 04:12", "uclu", "h", "Üçlük! DEMO Kanat (Fenerbahçe) · 61-58")])]}
    demo_details(rnd)
    # puan durumu (7 hafta)
    rows = []
    for k in DEMO_SL:
        o = 7
        g = rnd.randint(0, 6); b = rnd.randint(0, o - g); m = o - g - b
        a = g * 2 + b + rnd.randint(0, 4); y = m * 2 + b + rnd.randint(0, 3)
        rows.append({"t": team_info(demo_team(k)), "o": o, "g": g, "b": b, "m": m, "a": a, "y": y, "av": a - y, "p": g * 3 + b})
    rows.sort(key=lambda r: (-r["p"], -r["av"], -r["a"]))
    for i, r in enumerate(rows):
        r["r"] = i + 1
        r["nt"], r["nc"] = ("Şampiyonlar Ligi", "#1f8a70") if i == 0 else ("ŞL eleme", "#3d6fd8") if i == 1 else ("AL eleme", "#e8601c") if i == 2 else ("KL eleme", "#b8860b") if i == 3 else ("Küme düşme", "#e3262c") if i >= 14 else ("", "")
    STATE["tables"] = {"tur.1": {"lg": "tur.1", "groups": [{"name": "", "rows": rows}], "t": now, "season": "DEMO sezonu"}}
    for lid, names in DEMO_WORLD.items():
        if lid.startswith("uefa"):
            continue
        rr = []
        for i, nm in enumerate(names):
            o = 7; g = max(0, 6 - i - rnd.randint(0, 1)); b = rnd.randint(0, o - g); m = o - g - b
            rr.append({"r": i + 1, "t": team_info(demo_team(nm)), "o": o, "g": g, "b": b, "m": m, "a": g * 2 + b, "y": m * 2, "av": g * 2 + b - m * 2, "p": g * 3 + b, "nt": "", "nc": ""})
        STATE["tables"][lid] = {"lg": lid, "groups": [{"name": "", "rows": rr}], "t": now, "season": "DEMO"}
    STATE["scoresUpdated"] = now
    # krallık ve kadro (DEMO)
    gl = []
    for i, k in enumerate(rnd.sample(DEMO_SL, 12)):
        gl.append({"n": f"DEMO Golcü {i + 1}", "sn": f"DEMO G{i + 1}", "no": str(9 + i % 3), "t": team_info(demo_team(k)), "o": 7, "g": max(1, 8 - i // 2), "a": rnd.randint(0, 4)})
    al = sorted([dict(x, a=rnd.randint(1, 6)) for x in gl], key=lambda x: -x["a"])
    STATE["leaders"] = {"tur.1": {"cats": {"gol": gl, "asist": al[:10]}, "t": now}}
    STATE["rosters"] = {}
    nats = [("Türkiye", "TÜR")] * 5 + [("Brezilya", "BRE"), ("Fransa", "FRA"), ("Sırbistan", "SIR"), ("Arjantin", "ARJ"), ("Hollanda", "HOL")]
    for k in ("fenerbahce", "galatasaray", "besiktas", "trabzonspor"):
        t = team_info(demo_team(k))
        rows = []
        for i, pos in enumerate("GGGDDDDDDDDMMMMMMMMFFFFF"):
            n = rnd.choice(nats)
            rows.append({"no": str(i + 1), "n": f"DEMO Oyuncu {i + 1}", "pos": pos, "posn": POS_TR[pos], "age": rnd.randint(18, 35), "nat": n[0], "nab": n[1], "h": rnd.randint(172, 196), "w": rnd.randint(66, 90)})
        STATE["rosters"][t["id"]] = {"t": t, "p": rows, "upd": now}
    demo = [
        ("Maç Haberi", "", "Fenerbahçe, Galatasaray derbisi öncesi hazırlıklarını sürdürdü"),
        ("Transfer", "", "Beşiktaş'ta orta saha transferi için görüşmeler hızlandı"),
        ("Köşe Yazısı", "DEMO Yazar", "Derbinin şifresi orta sahada çözülecek"),
        ("Resmî Açıklama", "", "TFF, haftanın hakem atamalarını açıkladı"),
        ("Demeç", "", "Trabzonspor teknik direktörü: Hedefimiz her maçı kazanmak"),
        ("Futbol Haberi", "", "A Milli Takım, Uluslar Ligi maçının hazırlıklarına başladı"),
        ("Maç Haberi", "", "Süper Lig'de haftanın programı: hangi maç hangi gün?"),
        ("Köşe Yazısı", "DEMO Yorumcu", "Başakşehir'in genç yıldızları Avrupa'nın radarında"),
        ("Transfer", "", "Göztepe, Samsunspor'un kanat oyuncusunu kiralık olarak kadrosuna kattı"),
        ("Futbol Haberi", "", "Premier Lig'de zirve yarışı kızışıyor"),
    ]
    STATE["news"] = [{"id": f"dn{i}", "title": t, "summary": "Bu bir DEMO kaydıdır; gerçek kaynaktan gelmez. Sunucuyu --demo olmadan başlatınca gerçek haberler ve köşe yazıları bu alana düşer.",
                      "link": "", "source": "DEMO", "feed": "DEMO", "author": a, "kind": k, "time": now - i * 1300, "teams": find_teams(t)}
                     for i, (k, a, t) in enumerate(demo)]
    STATE["newsUpdated"] = now
    STATE["health"] = [{"name": "DEMO", "ok": True, "count": len(demo), "err": None, "url": ""}]


DEMO_XI = [("1", "G", "DEMO Kaleci"), ("2", "RB", "DEMO Sağbek"), ("4", "CD-R", "DEMO Stoper"), ("5", "CD-L", "DEMO Libero"), ("3", "LB", "DEMO Solbek"),
           ("6", "DM", "DEMO Ön Libero"), ("8", "CM", "DEMO Orta Saha"), ("7", "RW", "DEMO Sağ Kanat"), ("10", "AM", "DEMO On Numara"), ("11", "LW", "DEMO Sol Kanat"), ("9", "F", "DEMO Forvet")]


def demo_details(rnd):
    for e in STATE["events"].values():
        if not is_focus(e) or e["st"] == "pre" or e.get("sport") == "basket":
            continue
        lines = [{"m": "0'", "k": "duduk", "s": None, "x": "Hakem ilk düdüğü çaldı, maç başladı."}]
        for g in e["g"]:
            lines.append({"m": g["m"], "k": "gol", "s": g["s"], "x": f"GOL! {e[g['s']]['n']} golü buldu. {g['p']}"})
        lines.append({"m": "33'", "k": "sari", "s": "a", "x": f"Sarı kart: DEMO Stoper ({e['a']['n']})"})
        lines.append({"m": "45'+2'", "k": "duduk", "s": None, "x": "İlk yarı sona erdi."})
        lines.append({"m": "46'", "k": "duduk", "s": None, "x": "İkinci yarı başladı."})
        lines.append({"m": "52'", "k": "degisiklik", "s": "h", "x": f"Oyuncu değişikliği ({e['h']['n']}): DEMO Yedek oyuna girdi, DEMO Kanat çıktı"})
        lu = {side: {"f": "4-2-3-1", "p": [{"no": no, "n": n, "pos": pos, "fp": i + 1, "st": True, "in": False, "out": False, "g": 0, "y": False, "r": False} for i, (no, pos, n) in enumerate(DEMO_XI)]
                     + [{"no": str(12 + i), "n": f"DEMO Yedek {i + 1}", "pos": "SUB", "fp": 0, "st": False, "in": i == 0, "out": False, "g": 0, "y": False, "r": False} for i in range(7)]} for side in ("h", "a")}
        st = {side: {"possessionPct": 54 if side == "h" else 46, "totalShots": rnd.randint(4, 9), "shotsOnTarget": rnd.randint(1, 4), "wonCorners": rnd.randint(1, 5), "foulsCommitted": rnd.randint(3, 9),
                     "offsides": rnd.randint(0, 3), "yellowCards": 1 if side == "a" else 0, "redCards": 0, "saves": rnd.randint(0, 3), "passPct": 0.84 if side == "h" else 0.79} for side in ("h", "a")}
        DETAILS[e["id"]] = {"id": e["id"], "lines": lines, "sx": [], "stats": st, "lineups": lu, "ref": "DEMO Hakem", "att": 41250, "t": time.time()}


def demo_detail_tick(e, rnd, new_goal_side):
    d = DETAILS.get(e["id"])
    if not d:
        return
    m = e.get("clk") or ""
    if new_goal_side:
        d["lines"].append({"m": m, "k": "gol", "s": new_goal_side, "x": f"GOL! {e[new_goal_side]['n']} golü buldu. DEMO Golcü"})
    if rnd.random() < .35:
        side = rnd.choice("ha")
        key = rnd.choice(list(STAT_LINES))
        d["stats"][side][key] = (d["stats"][side].get(key) or 0) + 1
        kind, tmpl = STAT_LINES[key]
        d["sx"].append({"m": m, "k": kind, "s": side, "x": tmpl.format(t=e[side]["n"], v=int(d["stats"][side][key])), "t": time.time()})
        d["stats"][side]["totalShots"] += 1 if key == "shotsOnTarget" else 0
    d["t"] = time.time()


def demo_tick():
    rnd = random.Random()
    with LOCK:
        for e in STATE["events"].values():
            if e["st"] != "in":
                continue
            if e.get("sport") == "basket":
                if rnd.random() < .4:
                    side = rnd.choice("ha"); pts = rnd.choice([1, 2, 2, 3])
                    e[side]["sc"] += pts
                    d = DETAILS.get(e["id"])
                    if d:
                        d["lines"].append({"m": e["lbl"], "k": "uclu" if pts == 3 else "basket", "s": side, "x": f"{'Üçlük!' if pts == 3 else 'İki sayı:' if pts == 2 else 'Serbest atış:'} DEMO Oyuncu ({e[side]['n']}) · {e['h']['sc']}-{e['a']['sc']}", "o": len(d["lines"])})
                continue
            if e["lbl"] == "İY":
                if rnd.random() < .08:
                    e["lbl"], e["code"], e["demoMin"] = "46'", "", 46
                continue
            if rnd.random() < .5:
                continue
            e["demoMin"] += 1
            mnt = e["demoMin"]
            if mnt == 45:
                e["lbl"], e["code"] = "İY", "STATUS_HALFTIME"
            elif mnt > 93:
                e["st"], e["lbl"] = "post", "MS"
                e["h"]["win"] = (e["h"]["sc"] or 0) > (e["a"]["sc"] or 0)
                e["a"]["win"] = (e["a"]["sc"] or 0) > (e["h"]["sc"] or 0)
            else:
                e["lbl"] = f"{mnt}'"
                goal = None
                if rnd.random() < .05:
                    goal = rnd.choice("ha")
                    e[goal]["sc"] = (e[goal]["sc"] or 0) + 1
                    e["g"].append({"m": f"{mnt}'", "s": goal, "p": "DEMO Golcü", "pen": False, "og": False})
                e["clk"] = f"{mnt}'"
                demo_detail_tick(e, rnd, goal)
            e["upd"] = time.time()
        STATE["scoresUpdated"] = time.time()


# ───────────────────────── önbellek ─────────────────────────
def save_cache():
    if DEMO:
        return
    with LOCK:
        snap = {k: STATE[k] for k in ("events", "tables", "scoresUpdated", "news", "newsUpdated", "leaders", "rosters")}
        snap["details"] = dict(DETAILS)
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
        DETAILS.update(snap.get("details") or {})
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
                refresh_scores(full=first or WAKE.is_set())
            except Exception as e:
                log("skor döngüsü:", e)
            try:
                refresh_details()
            except Exception as e:
                log("maç ayrıntısı döngüsü:", e)
            try:
                refresh_euroleague()
            except Exception as e:
                log("EuroLeague döngüsü:", e)
            try:
                refresh_leaders(); refresh_rosters()
            except Exception as e:
                log("krallık/kadro döngüsü:", e)
            first = False
            if now - last["c"] >= 300:
                last["c"] = now
                save_cache()
            if now - last["n"] >= 600 or WAKE.is_set():
                last["n"] = now
                try: refresh_news()
                except Exception as e: log("haber döngüsü:", e)
        WAKE.clear()
        WAKE.wait(5 if DEMO else 10)


def scores_payload():
    with LOCK:
        evs = sorted(STATE["events"].values(), key=lambda e: (e["t"], LG.get(e["lg"], {}).get("sira", 99)))
        evs = [{k: v for k, v in e.items() if k not in ("day", "demoMin")} for e in evs]
        tables = dict(STATE["tables"])
        upd, err = STATE["scoresUpdated"], STATE["scoresError"]
        health = dict(STATE["espnHealth"])
        leaders, rosters = dict(STATE["leaders"]), dict(STATE["rosters"])
    live = sum(1 for e in evs if e["st"] == "in")
    stale = (not DEMO) and (upd is None or time.time() - upd > (180 if live else 6 * 3600))
    return {"demo": DEMO, "updated": upd, "stale": stale, "error": err, "source": "DEMO (gerçek değil)" if DEMO else "ESPN",
            "now": time.time(), "live": live,
            "leagues": [{k: l[k] for k in ("id", "ad", "kisa", "ulke", "renk", "sira") if k in l} | {"tablo": bool(l.get("tablo")), "milli": bool(l.get("milli")), "tr": bool(l.get("tr")), "ana": bool(l.get("ana")), "spor": l.get("spor") or "futbol"} for l in LEAGUES],
            "events": evs, "tables": tables, "health": health, "focus": FOCUS_ORDER, "details": details_payload(), "leaders": leaders, "rosters": rosters}


def news_payload():
    with LOCK:
        return {"demo": DEMO, "updated": STATE["newsUpdated"], "items": STATE["news"], "health": STATE["health"]}


# ───────────────────────── http ─────────────────────────
_RESP = {}


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=WWW, **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")  # mobil uygulama başka adresten çağırabilsin
        if self.path.startswith("/api/") or self.path.split("?")[0].endswith((".js", ".css", ".html")) or self.path in ("/", "") or self.path.startswith("/?"):   # ?v=… ekli dosyalar da önbelleğe alınmasın
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def json(self, obj, code=200, key=None):
        """Telefonlar 15 sn'de bir sorar: aynı yanıt 5 sn boyunca hazır (sıkıştırılmış) tutulur, sunucu yorulmaz."""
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
        if u.path == "/api/scores":
            return self.json(scores_payload, key="scores")
        if u.path == "/api/news":
            return self.json(news_payload, key="news")
        if u.path == "/api/refresh":
            if time.time() - _RESP.get("_refresh", 0) > 30:   # herkese açık sunucuda sık tetiklenmesin
                _RESP["_refresh"] = time.time()
                WAKE.set()
            return self.json({"ok": True})
        if u.path == "/saglik":
            return self.json({"ok": True, "scoresUpdated": STATE.get("scoresUpdated"), "newsUpdated": STATE.get("newsUpdated")})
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
        sys.exit(3)
    print(f"\n⚽ Futbol Vitrini hazır\n   Uygulama : http://127.0.0.1:{PORT}\n   Yayın    : http://127.0.0.1:{PORT}/?yayin=1  (OBS tarayıcı kaynağı 1920×1080)\n")
    srv.serve_forever()


if __name__ == "__main__":
    main()
