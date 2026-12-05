#!/usr/bin/env python3
"""Borsa Akışı — fiyat kaynağı tanılama (2. tur). robots.txt izni olan fiyat sayfalarını indirir: data/tani/"""
import os, time, gzip, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "tani"); os.makedirs(OUT, exist_ok=True)
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"
T = [
 ("bp_canli", "https://bigpara.hurriyet.com.tr/borsa/canli-borsa/"),
 ("bp_hisseler", "https://bigpara.hurriyet.com.tr/borsa/hisse-fiyatlari/"),
 ("bp_endeks", "https://bigpara.hurriyet.com.tr/borsa/endeksler/"),
 ("bp_thyao", "https://bigpara.hurriyet.com.tr/borsa/hisse-fiyatlari/thyao-turk-hava-yollari-detay/"),
 ("bp_doviz", "https://bigpara.hurriyet.com.tr/doviz/"),
 ("gf_thyao", "https://www.google.com/finance/quote/THYAO:IST?hl=tr"),
 ("gf_xu100", "https://www.google.com/finance/quote/XU100:INDEXIST?hl=tr"),
 ("bist_duyuru2", "https://www.borsaistanbul.com/tr/duyurular"),
]
for name, url in T:
    t0 = time.time()
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "tr-TR,tr;q=0.9", "Accept-Encoding": "gzip"}), timeout=20)
        raw = r.read()
        if r.headers.get("Content-Encoding") == "gzip": raw = gzip.decompress(raw)
        open(os.path.join(OUT, name + ".html"), "wb").write(raw)
        print(f"{name:13} {r.status} {len(raw):>9} B  {time.time()-t0:.1f} sn")
    except Exception as e:
        print(f"{name:13} HATA {type(e).__name__}: {str(e)[:80]}")
print("Tamam. Claude'a 'bitti' yazman yeterli.")
