#!/usr/bin/env python3
"""Borsa Akışı — geniş haber kaynağı taraması.
Aday RSS adreslerini dener (robots.txt izni, yanıt, kaç başlık, kaçı borsa/piyasa ile ilgili, en yeni haber ne zaman)
ve işe yarayanları data/kaynaklar.json'a kendiliğinden ekler.  Çalıştır:  python3 araclar/kaynak_tara.py
"""
import json, os, sys, time
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import server as S  # aynı indirme, robots ve haber filtresi

# (ad, adres, tür) — aynı site için birden çok olası adres denenir; çalışan ilki alınır
ADAY = [
 ("Patronlar Dünyası", "https://www.patronlardunyasi.com/rss/ekonomi", "haber"),
 ("CNBC-e", "https://www.cnbce.com/rss", "haber"),
 ("Patronlar Dünyası", "https://www.patronlardunyasi.com/rss.xml", "haber"),
 ("Patronlar Dünyası", "https://www.patronlardunyasi.com/feed", "haber"),
 ("Para Analiz", "https://www.paraanaliz.com/rss", "haber"),
 ("Para Analiz", "https://www.paraanaliz.com/rss.xml", "haber"),
 ("Dünya · Finans", "https://www.dunya.com/rss?finans", "haber"),
 ("Ekonomim · Piyasalar", "https://www.ekonomim.com/export/rss/piyasalar", "haber"),
 ("Ekonomim · Yazarlar", "https://www.ekonomim.com/export/rss/yazarlar", "yazar"),
 ("Bloomberg HT · Piyasalar", "https://www.bloomberght.com/rss/piyasalar", "haber"),
 ("Bloomberg HT · Borsa", "https://www.bloomberght.com/rss/borsa", "haber"),
 ("Finans Gündem", "https://www.finansgundem.com/rss", "haber"),
 ("Ekotürk", "https://www.ekoturk.com/rss", "haber"),
 ("Ekotürk", "https://www.ekoturk.com/rss.xml", "haber"),
 ("NTV Ekonomi", "https://www.ntv.com.tr/ekonomi.rss", "haber"),
 ("CNN Türk Ekonomi", "https://www.cnnturk.com/feed/rss/ekonomi/news", "haber"),
 ("Hürriyet Ekonomi", "https://www.hurriyet.com.tr/rss/ekonomi", "haber"),
 ("Milliyet Ekonomi", "https://www.milliyet.com.tr/rss/rssnew/ekonomirss.xml", "haber"),
 ("Sabah Ekonomi", "https://www.sabah.com.tr/rss/ekonomi.xml", "haber"),
 ("Sözcü Ekonomi", "https://www.sozcu.com.tr/feeds-rss-category-ekonomi", "haber"),
 ("TRT Haber Ekonomi", "https://www.trthaber.com/ekonomi_articles.rss", "haber"),
 ("Yeni Şafak Ekonomi", "https://www.yenisafak.com/rss?xml=ekonomi", "haber"),
 ("Haber Global Ekonomi", "https://haberglobal.com.tr/rss/ekonomi", "haber"),
 ("Halk TV Ekonomi", "https://halktv.com.tr/service/rss.php?cat=ekonomi", "haber"),
 ("Mynet Finans", "https://finans.mynet.com/rss/", "haber"),
 ("Investing.com · Türkiye Ekonomi", "https://tr.investing.com/rss/news_14.rss", "haber"),
 ("Investing.com · Hisse Haberleri", "https://tr.investing.com/rss/news_301.rss", "haber"),
 ("Investing.com · Teknik Analiz", "https://tr.investing.com/rss/stock_Technical.rss", "analiz"),
 ("Investing.com · Döviz Görüşleri", "https://tr.investing.com/rss/forex_Opinion.rss", "analiz"),
 ("Investing.com · Emtia Görüşleri", "https://tr.investing.com/rss/commodities_Opinion.rss", "analiz"),
 ("Borsa Gündem · Hisse", "https://www.borsagundem.com.tr/rss/hisse", "haber"),
 ("Fintables", "https://fintables.com/rss", "haber"),
 ("Midas Blog", "https://www.getmidas.com/feed/", "yazar"),
 ("Gedik Yatırım Blog", "https://www.gedik.com/feed", "analiz"),
 ("Bigpara Borsa Haberleri", "https://bigpara.hurriyet.com.tr/rss/", "haber"),
 ("Paraşüt Ekonomi? (atla)", "", ""),
]

def dene(a):
    ad, url, tur = a
    if not url:
        return None
    src = {"ad": ad, "url": url, "tur": tur}
    if not S.robots_ok(url):
        return src, "robots YASAK", 0, 0, None
    try:
        raw = S.get(url, 15)
    except Exception as e:
        return src, f"hata {type(e).__name__}", 0, 0, None
    try:
        root = S.ET.fromstring(raw)
        n = len(root.findall(".//item")) or len([e for e in root.iter() if e.tag.split("}")[-1] == "entry"])
        items = S.parse_feed(src, raw)
    except Exception as e:
        return src, "RSS değil", 0, 0, None
    newest = max((i["time"] for i in items), default=None)
    return src, "ok", n, len(items), newest

mevcut_yol = os.path.join(ROOT, "data", "kaynaklar.json")
kayit = json.load(open(mevcut_yol, encoding="utf-8"))
var = {k["url"] for k in kayit["kaynaklar"]}
eklenen, alinan_ad = [], set(k["ad"].split(" · ")[0] + "|" + k["ad"] for k in kayit["kaynaklar"])
with ThreadPoolExecutor(8) as ex:
    sonuc = [r for r in ex.map(dene, ADAY) if r]
print(f"{'kaynak':34} {'durum':16} {'başlık':>6} {'ilgili':>6}  en yeni")
for src, durum, n, ilgili, newest in sonuc:
    yas = "" if not newest else (f"{int((time.time()-newest)/3600)} saat önce" if time.time()-newest < 86400*3 else time.strftime("%d.%m.%Y", time.localtime(newest)))
    print(f"{src['ad'][:34]:34} {durum:16} {n:>6} {ilgili:>6}  {yas}")
    taze = newest and time.time() - newest < (60 if src["tur"] in ("analiz", "yazar") else 3) * 86400
    if durum == "ok" and ilgili >= 3 and taze and src["url"] not in var and src["ad"] not in {e["ad"] for e in eklenen}:
        eklenen.append(src)
if eklenen:
    kayit["kaynaklar"].extend(eklenen)
    json.dump(kayit, open(mevcut_yol, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(f"\n{len(eklenen)} yeni kaynak eklendi:", ", ".join(e["ad"] for e in eklenen) or "—")
print("Sunucuyu yeniden başlatınca yeni kaynaklar yayına düşer. Claude'a çıktıyı yapıştırabilirsin.")
