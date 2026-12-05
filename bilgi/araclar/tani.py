#!/usr/bin/env python3
"""Soru bankası denetimi + kaynak tanılama.
   python3 araclar/tani.py

   1) data/sorular.json: tekrar eden kimlik, aynı soru iki kez, aynı şık iki kez, eksik bilgi notu, çok uzun metin var mı?
      Kategori × zorluk dağılımı (merdivende 11–15. basamaklar zor soru ister).
   2) Vikipedi "Tarihte bugün", Wikidata, Open Trivia DB ve gündem RSS'leri bu bilgisayardan açılıyor mu?
"""
import os, sys, time, collections, re
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import server as S

print("\n❓ Bilgi Akışı · soru bankası denetimi + kaynak tanılama\n")
Q = S.sorular()
D = S.data("sorular.json")
kats = [k["ad"] for k in D.get("kategoriler", [])]
sorun = []
ids = collections.Counter(q.get("id") for q in Q)
for i, n in ids.items():
    if n > 1:
        sorun.append(f"kimlik {i} {n} kez kullanılmış")
metin = collections.Counter(S.plain(q.get("soru", "")) for q in Q)
for m, n in metin.items():
    if n > 1:
        sorun.append(f"aynı soru {n} kez: {m[:70]}")
for q in Q:
    i = q.get("id", "?")
    secs = [q.get("cevap", "")] + list(q.get("yanlis", []))
    if len(q.get("yanlis", [])) != 3:
        sorun.append(f"{i}: 3 yanlış şık olmalı ({len(q.get('yanlis', []))} var)")
    if len({S.plain(x) for x in secs}) != len(secs):
        sorun.append(f"{i}: şıklardan ikisi aynı")
    if q.get("kat") not in kats:
        sorun.append(f"{i}: kategori '{q.get('kat')}' kategoriler listesinde yok")
    if not q.get("bilgi"):
        sorun.append(f"{i}: bilgi notu boş")
    if len(q.get("soru", "")) > 150:
        sorun.append(f"{i}: soru metni uzun ({len(q['soru'])} harf), ekranda küçülür")
    if any(len(x) > 48 for x in secs):
        sorun.append(f"{i}: bir şık 48 harften uzun, yayında kesilebilir")
    if q.get("zorluk") not in (1, 2, 3):
        sorun.append(f"{i}: zorluk 1, 2 ya da 3 olmalı")
print(f"Soru bankası : {len(Q)} soru · {len(kats)} kategori")
tab = collections.defaultdict(lambda: [0, 0, 0])
for q in Q:
    if q.get("zorluk") in (1, 2, 3):
        tab[q.get("kat")][q["zorluk"] - 1] += 1
print(f"  {'kategori':<14} kolay  orta  zor")
for k in kats:
    a = tab[k]
    print(f"  {k:<14} {a[0]:>5} {a[1]:>5} {a[2]:>4}{'   ← zor soru az' if a[2] < 3 else ''}")
print(f"  {'toplam':<14} {sum(a[0] for a in tab.values()):>5} {sum(a[1] for a in tab.values()):>5} {sum(a[2] for a in tab.values()):>4}")
E = S.data("ekler.json")
print(f"Ekler        : {len(E.get('kronoloji', []))} kronoloji · {len(E.get('biliyormu', []))} Biliyor muydun? · {len(E.get('kelimeler', []))} kelime · "
      f"{len(E.get('dogruyanlis', []))} doğru/yanlış · {len(E.get('plaka', []))} il · {len(E.get('elementler', []))} element · {len(E.get('ulkeler', []))} ülke")
print(("\n  ⚠️  " + "\n  ⚠️  ".join(sorun)) if sorun else "  ✅ Soru bankasında yapısal sorun yok")

print("\n— Vikipedi · Tarihte bugün —")
try:
    t0 = time.time(); S.refresh_bugun(); B = S.STATE["bugun"]
    print(f"  🟢 {B['sayfa']}: {len(B['items'])} olay ({time.time()-t0:.1f} sn)" + "".join(f"\n     · {x['yil']} {x['metin'][:80]}" for x in B["items"][:4]))
except Exception as e:
    print(f"  🔴 {type(e).__name__}: {e}")

print("\n— Wikidata · ülkeler (CC0) —")
try:
    t0 = time.time(); S.refresh_wikidata(); W = S.STATE["wikidata"]
    print(f"  🟢 {len(W)} ülke / başkent ({time.time()-t0:.1f} sn) · ör. " + ", ".join(f"{x['ad']}→{x['b']}" for x in W[:4]))
except Exception as e:
    print(f"  🔴 {type(e).__name__}: {e}")

print("\n— Open Trivia DB · İngilizce tur (CC BY-SA 4.0) —")
try:
    t0 = time.time(); S.refresh_ingilizce(); I = S.STATE["ingilizce"]
    print(f"  🟢 {len(I)} soru ({time.time()-t0:.1f} sn)" + (f" · ör. {I[0]['soru'][:70]}" if I else ""))
except Exception as e:
    print(f"  🔴 {type(e).__name__}: {e}")

print("\n— Gündem (RSS) —")
kw, bad = S.keyword_re(), S.bad_re()
for src in S.data("kaynaklar.json").get("kaynaklar", []):
    try:
        if not S.robots_ok(src["url"]):
            print(f"  ⚪ {src['ad']:<28} robots.txt izin vermiyor"); continue
        got = S.parse_feed(src, S.get(src["url"]), kw, bad)
        print(f"  🟢 {src['ad']:<28} {len(got)} ilgili başlık" + (f" · ör. {got[0]['title'][:60]}" if got else ""))
    except Exception as e:
        print(f"  🔴 {src['ad']:<28} {type(e).__name__}")

print("\n— YouTube sohbeti —")
Y = S.ayar("youtube", default={})
print("  " + ("🟢 apiKey ve videoId yazılı · sunucu açılınca bağlanmayı dener" if Y.get("apiKey") and Y.get("videoId") else "⚪ kapalı (data/ayarlar.json) · panelden elle cevap/oy girilebilir"))
print(f"\n— Ses dosyaları (www/ses) —\n  {', '.join(S.ses_list()) or 'yok · ör. www/ses/tr01.mp3 koyabilirsin'}")
print()
