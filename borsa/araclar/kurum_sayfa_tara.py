#!/usr/bin/env python3
"""Borsa Akışı — RSS'i olmayan resmî kurumların duyuru/haber sayfalarını dener.
Her aday sayfayı server.parse_duyuru ile okur (bağlantı + yakınındaki tarih), en çok güncel kayıt veren sayfayı
data/kaynaklar.json'a "resmi" türüyle, bicim "duyuru" ve kurum etiketiyle ekler.  Çalıştır:  python3 araclar/kurum_sayfa_tara.py
"""
import json, os, sys, time
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import server as S

ADAY = [
 ("SPK", "SPK · Bültenler", ["https://spk.gov.tr/spk-bultenleri/2026-yili-spk-bultenleri", "https://spk.gov.tr/spk-bultenleri"]),
 ("SPK", "SPK · Basın Duyuruları", ["https://spk.gov.tr/duyurular/basin-duyurulari/2026", "https://spk.gov.tr/duyurular/basin-duyurulari"]),
 ("BDDK", "BDDK · Duyurular", ["https://www.bddk.org.tr/Duyuru/Liste", "https://www.bddk.org.tr/Duyuru", "https://www.bddk.org.tr/Duyuru/Basin-Aciklamalari", "https://www.bddk.org.tr/"]),
 ("BIST", "Borsa İstanbul · Duyurular", ["https://www.borsaistanbul.com/tr/duyurular", "https://www.borsaistanbul.com/tr/haberler", "https://www.borsaistanbul.com/tr/"]),
 ("TVF", "Türkiye Varlık Fonu", ["https://www.tvf.com.tr/haberler", "https://www.tvf.com.tr/medya/haberler", "https://www.tvf.com.tr/basin-bultenleri", "https://www.tvf.com.tr/"]),
 ("Eximbank", "Türk Eximbank", ["https://www.eximbank.gov.tr/tr/duyurular", "https://www.eximbank.gov.tr/duyurular", "https://www.eximbank.gov.tr/tr/haberler", "https://www.eximbank.gov.tr/"]),
 ("TÜİK", "TÜİK · Bültenler", ["https://data.tuik.gov.tr/", "https://www.tuik.gov.tr/", "https://data.tuik.gov.tr/Kategori/GetKategori?p=enflasyon-ve-fiyat-106"]),
 ("Hazine", "Hazine ve Maliye Bakanlığı", ["https://www.hmb.gov.tr/duyurular", "https://www.hmb.gov.tr/haberler", "https://www.hmb.gov.tr/"]),
 ("Ticaret Bak.", "Ticaret Bakanlığı", ["https://ticaret.gov.tr/haberler", "https://ticaret.gov.tr/duyurular", "https://ticaret.gov.tr/"]),
 ("Sanayi Bak.", "Sanayi ve Teknoloji Bakanlığı", ["https://www.sanayi.gov.tr/medya/haberler", "https://www.sanayi.gov.tr/"]),
 ("Enerji", "Enerji Bakanlığı", ["https://enerji.gov.tr/haberler", "https://enerji.gov.tr/"]),
 ("Enerji", "EPDK", ["https://www.epdk.gov.tr/Detay/Icerik/3-0-0/duyurular", "https://www.epdk.gov.tr/"]),
 ("Rekabet", "Rekabet Kurumu", ["https://www.rekabet.gov.tr/tr/Duyurular", "https://www.rekabet.gov.tr/"]),
 ("TMSF", "TMSF", ["https://www.tmsf.org.tr/haberler", "https://www.tmsf.org.tr/duyurular", "https://www.tmsf.org.tr/"]),
 ("Takasbank", "Takasbank", ["https://www.takasbank.com.tr/tr/duyurular", "https://www.takasbank.com.tr/tr/haberler"]),
 ("Takasbank", "MKK", ["https://www.mkk.com.tr/tr/duyurular", "https://www.mkk.com.tr/tr/haberler", "https://www.mkk.com.tr/"]),
 ("TİM", "TİM", ["https://tim.org.tr/haberler", "https://tim.org.tr/tr/haberler", "https://tim.org.tr/"]),
 ("TOBB", "TOBB", ["https://www.tobb.org.tr/Sayfalar/Haberler.php", "https://www.tobb.org.tr/"]),
 ("KGF", "Kredi Garanti Fonu", ["https://www.kgf.com.tr/index.php/tr/haberler", "https://www.kgf.com.tr/"]),
 ("Kalkınma B.", "TKYB", ["https://www.kalkinma.com.tr/haberler", "https://www.kalkinma.com.tr/"]),
 ("Yatırım Ofisi", "Yatırım Ofisi", ["https://www.invest.gov.tr/tr/news/pages/default.aspx", "https://www.invest.gov.tr/tr/"]),
 ("Savunma", "Savunma Sanayii Başkanlığı", ["https://www.ssb.gov.tr/WebSite/contentlist.aspx?PageID=48&LangID=1", "https://www.ssb.gov.tr/"]),
 ("TCMB", "TCMB · Duyurular", ["https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Duyurular/Basin"]),
]

def dene(row):
    kurum, ad, urls = row
    best = None
    for url in urls:
        src = {"ad": ad, "url": url, "tur": "resmi", "bicim": "duyuru", "kurum": kurum}
        try:
            if not S.robots_ok(url):
                continue
            items = S.parse_duyuru(src, S.get(url, 20))
        except Exception:
            continue
        taze = [i for i in items if time.time() - i["time"] < 90 * 86400]
        if len(taze) >= 3 and (not best or len(taze) > len(best[1])):
            best = (src, taze)
    return row, best

yol = os.path.join(ROOT, "data", "kaynaklar.json")
kayit = json.load(open(yol, encoding="utf-8"))
var_ad = {k["ad"] for k in kayit["kaynaklar"]}
eklenen = []
with ThreadPoolExecutor(8) as ex:
    sonuc = list(ex.map(dene, ADAY))
for (kurum, ad, urls), best in sonuc:
    if not best:
        print(f"✗ {ad:32} okunabilir duyuru sayfası bulunamadı (sayfa tarayıcıda oluşuyor ya da tarih yok)")
        continue
    src, items = best
    print(f"✓ {ad:32} {len(items):>3} duyuru · en yeni {time.strftime('%d.%m.%Y', time.localtime(items[0]['time']))} · {src['url']}")
    for i in items[:3]:
        print(f"      – {i['title'][:90]}")
    if ad not in var_ad:
        eklenen.append(src)
kayit["kaynaklar"] = eklenen + kayit["kaynaklar"]
json.dump(kayit, open(yol, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(f"\n{len(eklenen)} kurum duyuru sayfası eklendi:", ", ".join(e["ad"] for e in eklenen) or "—")
print("Örnek başlıklar menü/alakasız görünüyorsa Claude'a çıktıyı yapıştır; o kurumu çıkarır ya da özel okuyucu yazar.")
