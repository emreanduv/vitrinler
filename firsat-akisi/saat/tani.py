#!/usr/bin/env python3
"""Saat Akışı — kaynak tanısı (31.10.2026).
Saatçi sitelerinin marka sayfalarını robots.txt iznine bakarak birer kez indirir, saat/tani/ klasörüne kaydeder
ve hangi sayfada kaç ürün/fiyat/fotoğraf göründüğünü özetler. Hiçbir şey satın almaz, giriş yapmaz.
Çalıştırma:  cd "<Fırsat outputs klasörü>" && python3 saat/tani.py
"""
import os, re, json, time, urllib.request, urllib.parse, urllib.robotparser, gzip

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36 MrAnduvSaatAkisi/1.0"
BOT = "MrAnduvSaatAkisi"
MARKALAR = ["nacar", "momentus", "hislon", "david-guner", "reward", "seiko", "casio"]
ADAYLAR = []
for m in MARKALAR:
    ADAYLAR += [f"https://www.adensaat.com/marka/{m}", f"https://www.realsaatgozluk.com/marka/{m}", f"https://hassaat.com.tr/marka/{m}/"]
ADAYLAR += ["https://www.aydinsaatstore.com/", "https://kuzeysaat.com/seiko", "https://kuzeysaat.com/casio",
            "https://www.worldofwatches.com.tr/seiko", "https://www.worldofwatches.com.tr/casio",
            "https://www.kosovalisaat.com/david-guner-erkek-kol-saati", "https://www.yildizsaat.com.tr/david-guner1",
            "https://www.pbsaat.com/reward2", "https://www.abtsaat.com/"]

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "tani"); os.makedirs(OUT, exist_ok=True)
FIYAT = re.compile(r"\d{1,3}(?:\.\d{3})*,\d{2}\s*(?:₺|TL)|₺\s*\d{1,3}(?:\.\d{3})*(?:,\d{2})?")
_robots = {}

def robots_ok(url):
    p = urllib.parse.urlparse(url); base = f"{p.scheme}://{p.netloc}"
    if base not in _robots:
        rp = urllib.robotparser.RobotFileParser()
        try:
            req = urllib.request.Request(base + "/robots.txt", headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=12) as r: rp.parse(r.read().decode("utf-8", "ignore").splitlines())
        except Exception:
            rp = None
        _robots[base] = rp
    rp = _robots[base]
    return True if rp is None else rp.can_fetch(BOT, url)

def indir(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,*/*", "Accept-Language": "tr-TR,tr;q=0.9", "Accept-Encoding": "gzip"})
    with urllib.request.urlopen(req, timeout=20) as r:
        raw = r.read(); raw = gzip.decompress(raw) if r.headers.get("Content-Encoding") == "gzip" else raw
        return r.status, r.geturl(), raw.decode("utf-8", "ignore")

ozet = []
for url in ADAYLAR:
    satir = {"url": url}
    try:
        if not robots_ok(url):
            satir["durum"] = "robots.txt izin vermiyor"; ozet.append(satir); print("⛔", url, "robots izin yok"); continue
        kod, son, html = indir(url)
        ad = re.sub(r"[^a-z0-9]+", "_", urllib.parse.urlparse(url).netloc + urllib.parse.urlparse(url).path).strip("_")[:80]
        with open(os.path.join(OUT, ad + ".html"), "w", encoding="utf-8") as f: f.write(html)
        plat = [k for k, v in {"ideasoft": "ideasoft", "woocommerce": "woocommerce", "wordpress": "wp-content", "shopify": "cdn.shopify", "ticimax": "ticimax", "ikas": "ikas", "tsoft": "tsoft", "opencart": "route=product"}.items() if v in html.lower()]
        satir.update({"durum": kod, "son_adres": son, "dosya": ad + ".html", "boyut": len(html), "fiyat_sayisi": len(FIYAT.findall(html)),
                      "img": html.count("<img"), "jsonld_product": html.count('"@type":"Product"') + html.count('"@type": "Product"'), "platform": plat})
        print("✓", kod, url, "→ fiyat", satir["fiyat_sayisi"], "· img", satir["img"], "·", ",".join(plat) or "?")
    except Exception as e:
        satir["durum"] = f"hata: {type(e).__name__} {e}"[:160]; print("✗", url, satir["durum"])
    ozet.append(satir); time.sleep(1.2)   # siteleri yormamak için
with open(os.path.join(OUT, "ozet.json"), "w", encoding="utf-8") as f: json.dump(ozet, f, ensure_ascii=False, indent=1)
print("\nBitti. Özet: saat/tani/ozet.json — Claude'a 'tamam' demen yeterli.")
