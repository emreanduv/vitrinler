#!/usr/bin/env python3
"""Borsa Akışı — döviz/emtia sayfa tanılama. Google Finance sayfalarını data/tani/ klasörüne indirir."""
import os, gzip, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "tani"); os.makedirs(OUT, exist_ok=True)
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"
for name, sym in [("gf_usdtry", "USD-TRY"), ("gf_eurtry", "EUR-TRY"), ("gf_gbptry", "GBP-TRY"), ("gf_gumus", "SIW00:COMEX"), ("gf_brent", "BZW00:NYMEX"), ("gf_btc", "BTC-USD"), ("gf_altin", "GCW00:COMEX")]:
    try:
        r = urllib.request.urlopen(urllib.request.Request(f"https://www.google.com/finance/quote/{sym}?hl=tr", headers={"User-Agent": UA, "Accept-Language": "tr-TR,tr;q=0.9", "Accept-Encoding": "gzip"}), timeout=20)
        raw = r.read(); raw = gzip.decompress(raw) if r.headers.get("Content-Encoding") == "gzip" else raw
        open(os.path.join(OUT, name + ".html"), "wb").write(raw)
        print(f"{name:10} {r.status} {len(raw):>9} B")
    except Exception as e:
        print(f"{name:10} HATA {type(e).__name__}: {str(e)[:80]}")
print("Tamam. Claude'a 'bitti' yazman yeterli.")
