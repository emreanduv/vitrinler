#!/usr/bin/env python3
"""Borsa Akışı — resmî ve yerli-milli kurum kaynakları taraması.
Her kurumun ana sayfasında RSS/Atom bağlantısı arar (<link rel="alternate">), yaygın adresleri dener,
çalışan ve güncel olanları data/kaynaklar.json'a "resmi" türüyle ve kurum etiketiyle ekler.
Çalıştır:  python3 araclar/kurum_tara.py
"""
import json, os, re, sys, time, urllib.parse
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import server as S

# (kurum etiketi, görünen ad, ana sayfa, ek aday adresler)
KURUM = [
 ("SPK", "SPK", "https://spk.gov.tr/", ["https://spk.gov.tr/rss", "https://spk.gov.tr/duyurular/rss", "https://spk.gov.tr/feed"]),
 ("BDDK", "BDDK", "https://www.bddk.org.tr/", ["https://www.bddk.org.tr/Rss", "https://www.bddk.org.tr/Duyuru/Rss", "https://www.bddk.org.tr/rss.xml"]),
 ("BIST", "Borsa İstanbul", "https://www.borsaistanbul.com/tr/", ["https://www.borsaistanbul.com/tr/rss", "https://www.borsaistanbul.com/rss"]),
 ("TVF", "Türkiye Varlık Fonu", "https://www.tvf.com.tr/", ["https://www.tvf.com.tr/rss", "https://www.tvf.com.tr/feed"]),
 ("Eximbank", "Türk Eximbank", "https://www.eximbank.gov.tr/", ["https://www.eximbank.gov.tr/rss", "https://www.eximbank.gov.tr/tr/rss"]),
 ("TÜİK", "TÜİK", "https://data.tuik.gov.tr/", ["https://data.tuik.gov.tr/Bulten/Rss", "https://www.tuik.gov.tr/rss", "https://data.tuik.gov.tr/rss"]),
 ("Hazine", "Hazine ve Maliye Bakanlığı", "https://www.hmb.gov.tr/", ["https://www.hmb.gov.tr/rss", "https://www.hmb.gov.tr/duyurular/rss"]),
 ("Ticaret Bak.", "Ticaret Bakanlığı", "https://ticaret.gov.tr/", ["https://ticaret.gov.tr/rss", "https://ticaret.gov.tr/haberler/rss"]),
 ("Sanayi Bak.", "Sanayi ve Teknoloji Bakanlığı", "https://www.sanayi.gov.tr/", ["https://www.sanayi.gov.tr/rss"]),
 ("Enerji", "Enerji ve Tabii Kaynaklar Bakanlığı", "https://enerji.gov.tr/", ["https://enerji.gov.tr/rss"]),
 ("Enerji", "EPDK", "https://www.epdk.gov.tr/", ["https://www.epdk.gov.tr/Rss", "https://www.epdk.gov.tr/rss"]),
 ("Rekabet", "Rekabet Kurumu", "https://www.rekabet.gov.tr/", ["https://www.rekabet.gov.tr/tr/Rss", "https://www.rekabet.gov.tr/rss"]),
 ("TMSF", "TMSF", "https://www.tmsf.org.tr/", ["https://www.tmsf.org.tr/rss"]),
 ("Takasbank", "Takasbank", "https://www.takasbank.com.tr/", ["https://www.takasbank.com.tr/tr/rss"]),
 ("Takasbank", "MKK", "https://www.mkk.com.tr/", ["https://www.mkk.com.tr/tr/rss"]),
 ("TİM", "Türkiye İhracatçılar Meclisi", "https://tim.org.tr/", ["https://tim.org.tr/rss", "https://tim.org.tr/tr/rss"]),
 ("TOBB", "TOBB", "https://www.tobb.org.tr/", ["https://www.tobb.org.tr/Sayfalar/rss.php", "https://www.tobb.org.tr/rss"]),
 ("KGF", "Kredi Garanti Fonu", "https://www.kgf.com.tr/", ["https://www.kgf.com.tr/index.php/tr/?format=feed&type=rss"]),
 ("Kalkınma B.", "Türkiye Kalkınma ve Yatırım Bankası", "https://www.kalkinma.com.tr/", ["https://www.kalkinma.com.tr/rss"]),
 ("Yatırım Ofisi", "Yatırım Ofisi", "https://www.invest.gov.tr/tr/", ["https://www.invest.gov.tr/tr/news/rss"]),
 ("Savunma", "Savunma Sanayii Başkanlığı", "https://www.ssb.gov.tr/", ["https://www.ssb.gov.tr/rss.xml", "https://www.ssb.gov.tr/RSS"]),
 ("TCMB", "TCMB · Duyurular", "https://www.tcmb.gov.tr/", ["https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Bottom+Menu/Diger/RSS/Duyurular"]),
 ("TSPB", "Türkiye Sermaye Piyasaları Birliği", "https://www.tspb.org.tr/", ["https://www.tspb.org.tr/feed/"]),
]
LINK = re.compile(r'<link[^>]+type="application/(?:rss|atom)\+xml"[^>]*>', re.I)
HREF = re.compile(r'href="([^"]+)"', re.I)

def kesfet(row):
    etiket, ad, home, ekler = row
    adaylar, sonuc = list(ekler), None
    try:
        if S.robots_ok(home):
            page = S.get(home, 15).decode("utf-8", "ignore")
            for tag in LINK.findall(page):
                m = HREF.search(tag)
                if m: adaylar.insert(0, urllib.parse.urljoin(home, m.group(1)))
    except Exception:
        pass
    for url in dict.fromkeys(adaylar):
        src = {"ad": ad, "url": url, "tur": "resmi", "kurum": etiket}
        if not S.robots_ok(url):
            continue
        try:
            raw = S.get(url, 15)
            items = S.parse_feed(src, raw)
        except Exception:
            continue
        if items:
            newest = max(i["time"] for i in items)
            return src, len(items), newest
    return {"ad": ad, "url": home, "kurum": etiket}, 0, None

yol = os.path.join(ROOT, "data", "kaynaklar.json")
kayit = json.load(open(yol, encoding="utf-8"))
var = {k["url"] for k in kayit["kaynaklar"]}
# mevcut TCMB ve KAP kaynaklarına kurum etiketi
for k in kayit["kaynaklar"]:
    if k["ad"].startswith("TCMB"): k["kurum"] = "TCMB"
    if k.get("bicim") == "kap": k["kurum"] = "KAP"
eklenen = []
with ThreadPoolExecutor(8) as ex:
    sonuc = list(ex.map(kesfet, KURUM))
print(f"{'kurum':38} {'başlık':>6}  en yeni     adres")
for src, n, newest in sonuc:
    yas = "" if not newest else time.strftime("%d.%m.%Y", time.localtime(newest))
    print(f"{src['ad'][:38]:38} {n:>6}  {yas:10}  {src['url'] if n else 'RSS bulunamadı'}")
    if n and time.time() - newest < 120 * 86400 and src["url"] not in var:
        eklenen.append(src); var.add(src["url"])
kayit["kaynaklar"] = eklenen + kayit["kaynaklar"]
json.dump(kayit, open(yol, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(f"\n{len(eklenen)} resmî kurum kaynağı eklendi:", ", ".join(e["ad"] for e in eklenen) or "—")
print("RSS'i olmayan kurumlar haber akışlarında adları geçtikçe 🇹🇷 rozetiyle yine öne çıkar.")
print("Sunucuyu yeniden başlat; çıktıyı Claude'a yapıştırabilirsin.")
