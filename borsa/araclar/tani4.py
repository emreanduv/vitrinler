#!/usr/bin/env python3
"""Borsa Akışı — tam hisse listesi kaynak tanılama. Aday sayfaları data/tani/ klasörüne indirir."""
import os, gzip, urllib.request, urllib.parse, urllib.robotparser
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "tani"); os.makedirs(OUT, exist_ok=True)
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"
T = [("kap_bist", "https://www.kap.org.tr/tr/bist-sirketler"),
     ("kap_sektor", "https://www.kap.org.tr/tr/Sektorler"),
     ("kap_endeks", "https://www.kap.org.tr/tr/Endeksler"),
     ("kap_robots", "https://www.kap.org.tr/robots.txt"),
     ("bp_tum", "https://bigpara.hurriyet.com.tr/borsa/hisse-fiyatlari/tum-hisseler/"),
     ("bp_xu100", "https://bigpara.hurriyet.com.tr/borsa/hisse-fiyatlari/bist-100-hisseleri/"),
     ("bp_sitemap", "https://bigpara.hurriyet.com.tr/sitemap.xml"),
     ("gf_robots", "https://www.google.com/robots.txt")]
def robots(url):
    p = urllib.parse.urlparse(url); rp = urllib.robotparser.RobotFileParser()
    try:
        rp.parse(urllib.request.urlopen(urllib.request.Request(f"{p.scheme}://{p.netloc}/robots.txt", headers={"User-Agent": UA}), timeout=8).read().decode("utf-8", "ignore").splitlines())
        return "izin" if rp.can_fetch("BorsaAkisi", url) else "YASAK"
    except Exception as e: return "yok"
for name, url in T:
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "tr-TR,tr;q=0.9", "Accept-Encoding": "gzip"}), timeout=20)
        raw = r.read(); raw = gzip.decompress(raw) if r.headers.get("Content-Encoding") == "gzip" else raw
        open(os.path.join(OUT, name + ".html"), "wb").write(raw)
        print(f"{name:11} {r.status} {len(raw):>9} B  robots:{robots(url)}")
    except Exception as e:
        print(f"{name:11} HATA {type(e).__name__}: {str(e)[:70]}  robots:{robots(url)}")
print("Tamam. Claude'a 'bitti' yazman yeterli.")
