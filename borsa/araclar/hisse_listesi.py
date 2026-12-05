#!/usr/bin/env python3
"""Borsa Akışı — tam hisse listesini KAP'tan üretir → data/tum_hisseler.json

  python3 araclar/hisse_listesi.py          # KAP'tan güncel listeyi indirir (endeks üyelikleri her çeyrek değişir)
  python3 araclar/hisse_listesi.py --yerel  # data/tani/ içindeki indirilmiş sayfaları kullanır

Kaynaklar: KAP "Endeksler" (BIST TÜM / 100 / 50 / 30 üyeleri) ve "Sektörler" sayfaları.
"""
import json, os, re, sys, gzip, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TANI = os.path.join(ROOT, "data", "tani")
OUT = os.path.join(ROOT, "data", "tum_hisseler.json")
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"
PAGES = {"kap_endeks": "https://www.kap.org.tr/tr/Endeksler", "kap_sektor": "https://www.kap.org.tr/tr/Sektorler"}

def load(name):
    if "--yerel" in sys.argv:
        return open(os.path.join(TANI, name + ".html"), encoding="utf-8", errors="ignore").read()
    r = urllib.request.urlopen(urllib.request.Request(PAGES[name], headers={"User-Agent": UA, "Accept-Language": "tr-TR", "Accept-Encoding": "gzip"}), timeout=30)
    raw = r.read(); raw = gzip.decompress(raw) if r.headers.get("Content-Encoding") == "gzip" else raw
    return raw.decode("utf-8", "ignore")

def tr_lower(s): return s.replace("I", "ı").replace("İ", "i").lower()
def tr_upper(s): return s.replace("i", "İ").replace("ı", "I").upper()
def tr_title(s): return " ".join(tr_upper(w[:1]) + tr_lower(w[1:]) for w in s.split())

LEGAL = re.compile(r"\s*(T\.\s?A\.\s?Ş\.?|A\.\s?Ş\.?|A\.\s?O\.?|A\.Ş|ANONİM ŞİRKETİ)\s*$")
FILLER = re.compile(r"\b(SANAYİ VE TİCARET|TİCARET VE SANAYİ|SANAYİ|TİCARET|VE|İŞLETMELERİ|ÜRETİM|PAZARLAMA)\b\s*$")
def short(title):
    t = LEGAL.sub("", title.strip())
    for _ in range(4):
        t2 = FILLER.sub("", t).strip(" -,")
        if t2 == t or len(t2) < 3: break
        t = t2
    words = t.split()[:4]
    while words and words[-1] in ("VE", "İLE", "-"):
        words.pop()
    return tr_title(" ".join(words))

# KAP sektör adları uzun; ekranda kısa adlar kullanılır
SEC_SHORT = [("Gayrimenkul Yatırım", "GYO"), ("Gayrimenkul Faal", "GYO"), ("Kimya", "Kimya"), ("Holding", "Holding"), ("Gıda", "Gıda-İçecek"),
    ("Metal Eşya", "Metal Eşya"), ("Elektrik Gaz", "Enerji"), ("Bilişim", "Teknoloji"), ("Bilgi Hizmet", "Teknoloji"), ("Ana Metal", "Metal"),
    ("Taş Ve Toprağa", "Çimento"), ("Tekstil", "Tekstil"), ("Perakende", "Perakende"), ("Toptan", "Toptan Ticaret"), ("İnşaat", "İnşaat"),
    ("Kağıt", "Kağıt"), ("Bankalar", "Banka"), ("Ulaştırma", "Ulaştırma"), ("Konaklama", "Turizm"), ("Yiyecek Ve İçecek Hiz", "Turizm"),
    ("Seyahat", "Turizm"), ("Aracı Kurum", "Aracı Kurum"), ("Girişim Sermayesi", "GSYO"), ("Sigorta", "Sigorta"), ("Kiralama", "Finans"),
    ("Varlık Yönetim", "Finans"), ("Finansman", "Finans"), ("Faktoring", "Finans"), ("Tarım", "Tarım"), ("Savunma", "Savunma"), ("Spor", "Spor"),
    ("Sağlığı", "Sağlık"), ("Yayımcılık", "Medya"), ("Madencili", "Madencilik"), ("Orman", "Orman Ürünleri"), ("Büro", "Hizmet"),
    ("Telekom", "Telekom"), ("İmalat", "Sanayi")]
def sec_short(name):
    return next((v for k, v in SEC_SHORT if k in name), name)

endeks = load("kap_endeks").replace('\\"', '"')
idx = {}
for m in re.finditer(r'"code":"(X[A-Z0-9]{3,5})","content":\[(.*?)\]', endeks):
    idx[m.group(1)] = re.findall(r'"stockCode":"([A-Z0-9]+)","title":"([^"]+)"', m.group(2))
tum = idx.get("XUTUM") or []
if len(tum) < 300:
    sys.exit(f"BIST TÜM listesi okunamadı ({len(tum)} kayıt); sayfa yapısı değişmiş olabilir.")

sektor = load("kap_sektor").replace('\\"', '"')
sec = {}
for m in re.finditer(r'"sectorName":"([^"]+)"[^{}]*?"stockCode":"([^"]+)"', sektor):
    for code in m.group(2).split(","):
        sec.setdefault(code.strip(), sec_short(tr_title(m.group(1))))

rows, seen = [], set()
for code, title in tum:
    if code in seen: continue
    seen.add(code)
    rows.append([code, short(title), sec.get(code, "Diğer")])
rows.sort()
data = {"_not": "KAP'tan üretildi (araclar/hisse_listesi.py). BIST TÜM endeksindeki hisseler + endeks üyelikleri. Elle düzenleme gerekmez; yeniden üretmek için betiği çalıştır.",
        "hisseler": rows,
        "endeksler": {k: [c for c, _ in idx[k]] for k in ("XU100", "XU050", "XU030") if k in idx}}
json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(f"{len(rows)} hisse yazıldı → {OUT}")
print("Endeks üyeleri:", {k: len(v) for k, v in data["endeksler"].items()})
print("Örnek:", rows[:3], "...", [r for r in rows if r[0] in ("THYAO", "FENER", "ASELS")])
