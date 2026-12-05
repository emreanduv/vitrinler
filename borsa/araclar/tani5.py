#!/usr/bin/env python3
"""Patronlar Dünyası ve CNBC-e tanılama: ana sayfa, robots.txt, RSS bağlantıları ve haber site haritaları → data/tani/"""
import os, re, sys, gzip, urllib.request, urllib.parse, urllib.robotparser
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "tani"); os.makedirs(OUT, exist_ok=True)
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"
def get(url):
    r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "tr-TR", "Accept-Encoding": "gzip"}), timeout=20)
    raw = r.read(); return r.status, (gzip.decompress(raw) if r.headers.get("Content-Encoding") == "gzip" or raw[:2] == b"\x1f\x8b" else raw)
for site, ad in [("https://www.patronlardunyasi.com", "pd"), ("https://www.cnbce.com", "cnbce")]:
    print("=====", site)
    adaylar = []
    try:
        st, rb = get(site + "/robots.txt"); txt = rb.decode("utf-8", "ignore")
        open(os.path.join(OUT, ad + "_robots.txt"), "w").write(txt)
        print("robots.txt", st); print("  " + "\n  ".join(l for l in txt.splitlines() if l.strip())[:1500])
        adaylar += re.findall(r"(?im)^sitemap:\s*(\S+)", txt)
    except Exception as e: print("robots HATA", e)
    try:
        st, h = get(site + "/"); h = h.decode("utf-8", "ignore")
        open(os.path.join(OUT, ad + "_ana.html"), "w").write(h)
        print("ana sayfa", st, len(h), "B")
        for tag in re.findall(r'<link[^>]+(?:rss|atom)\+xml[^>]*>', h, re.I): print("  RSS link:", tag[:160])
        adaylar += [urllib.parse.urljoin(site, m) for m in re.findall(r'href="([^"]*(?:rss|feed)[^"]*)"', h, re.I)][:10]
    except Exception as e: print("ana sayfa HATA", e)
    adaylar += [site + p for p in ["/rss", "/rss.xml", "/feed", "/sitemap-news.xml", "/news-sitemap.xml", "/sitemap_news.xml", "/sitemap.xml", "/rss/ekonomi", "/rss/piyasalar"]]
    for i, u in enumerate(dict.fromkeys(adaylar)):
        try:
            st, b = get(u)
            open(os.path.join(OUT, f"{ad}_{i}.xml"), "wb").write(b[:400000])
            print(f"  {st} {len(b):>8} B  {u}  → {ad}_{i}.xml  | {b[:80]!r}")
        except Exception as e:
            print(f"  HATA {type(e).__name__} {str(e)[:40]}  {u}")
print("Tamam. Claude'a 'bitti' yazman yeterli.")
