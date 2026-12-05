#!/usr/bin/env python3
"""Borsa Akışı — kaynak tanılama. Hangi veri kaynağı bu bilgisayardan erişilebilir?
Çalıştır:  python3 araclar/tani.py   → sonuçları ekrana yazar, ham yanıtları data/tani/ klasörüne kaydeder."""
import json, os, time, urllib.request, urllib.parse, urllib.robotparser
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "tani"); os.makedirs(OUT, exist_ok=True)
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"
TV = json.dumps({"filter":[{"left":"name","operation":"equal","right":"THYAO"}],"columns":["name","close","change","volume"],"range":[0,5]}).encode()
d1 = time.strftime("%d-%m-%Y", time.localtime(time.time()-10*86400)); d2 = time.strftime("%d-%m-%Y")
T = [
 ("yahoo_spark", "https://query1.finance.yahoo.com/v7/finance/spark?symbols=THYAO.IS,XU100.IS&range=1d&interval=5m", None),
 ("yahoo_chart1", "https://query1.finance.yahoo.com/v8/finance/chart/THYAO.IS?range=1d&interval=5m", None),
 ("yahoo_chart2", "https://query2.finance.yahoo.com/v8/finance/chart/THYAO.IS?range=1d&interval=5m", None),
 ("tradingview", "https://scanner.tradingview.com/turkey/scan", TV),
 ("isyatirim", f"https://www.isyatirim.com.tr/_layouts/15/Isyatirim.Website/Common/Data.aspx/HisseTekil?hisse=THYAO&startdate={d1}&enddate={d2}", None),
 ("google_fin", "https://www.google.com/finance/quote/THYAO:IST", None),
 ("tcmb_kur", "https://www.tcmb.gov.tr/kurlar/today.xml", None),
 ("tcmb_basin", "https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Bottom+Menu/Diger/RSS/Basin+Duyurulari", None),
 ("tcmb_ppk", "https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Bottom+Menu/Diger/RSS/PPK+Kararlari", None),
 ("investing_hisse", "https://tr.investing.com/rss/stock_Opinion.rss", None),
 ("investing_piyasa", "https://tr.investing.com/rss/market_overview_Opinion.rss", None),
 ("kap_ana", "https://www.kap.org.tr/tr", None),
 ("kap_api", "https://www.kap.org.tr/tr/api/disclosure/list/main", None),
 ("bist_ana", "https://www.borsaistanbul.com/tr/", None),
 ("bist_duyuru", "https://www.borsaistanbul.com/tr/duyurular", None),
 ("spk_bulten", "https://spk.gov.tr/spk-bultenleri", None),
 ("bigpara_kap", "https://bigpara.hurriyet.com.tr/haberler/kap-haberleri/", None),
 ("paraanaliz", "https://www.paraanaliz.com/feed", None),
 ("foreks_rss", "https://www.foreks.com/rss/", None),
 ("haberturk_eko", "https://www.haberturk.com/rss/ekonomi.xml", None),
]
def robots(url):
    p = urllib.parse.urlparse(url); rp = urllib.robotparser.RobotFileParser()
    try:
        req = urllib.request.Request(f"{p.scheme}://{p.netloc}/robots.txt", headers={"User-Agent": UA})
        rp.parse(urllib.request.urlopen(req, timeout=8).read().decode("utf-8","ignore").splitlines())
        return "izin" if rp.can_fetch("BorsaAkisi", url) else "YASAK"
    except Exception: return "yok"
def test(t):
    name, url, body = t
    h = {"User-Agent": UA, "Accept": "*/*", "Accept-Language": "tr-TR,tr;q=0.9"}
    if body: h["Content-Type"] = "application/json"
    t0 = time.time()
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, data=body, headers=h), timeout=12)
        raw = r.read(); code = r.status
    except urllib.error.HTTPError as e:
        raw = e.read() or b""; code = e.code
    except Exception as e:
        return name, "HATA", 0, type(e).__name__ + ": " + str(e)[:60], robots(url)
    open(os.path.join(OUT, name + ".txt"), "wb").write(raw[:300000])
    return name, code, len(raw), raw[:90].decode("utf-8","replace").replace("\n"," "), robots(url)
with ThreadPoolExecutor(8) as ex:
    for name, code, n, head, rb in ex.map(test, T):
        print(f"{name:17} {str(code):5} {n:>8} B  robots:{rb:5}  {head}")
print("\nHam yanıtlar:", OUT)
