#!/usr/bin/env python3
"""Kaynak tanılama: ETCSL, Wikipedia ve arkeoloji RSS kaynakları bu bilgisayardan açılıyor mu?
   python3 araclar/tani.py
"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import server as S

print("\n𒀭 Sümer Akışı · kaynak tanılama\n")
T = S.tablets()
print(f"Tablet arşivi : {len(T)} tablet · {len(S.gods())} tanrı (data/*.json)")

print("\n— ETCSL (Oxford) —")
for no in [t["etcsl"] for t in T if t.get("etcsl")][:5]:
    t0 = time.time(); r = S.etcsl_one(no)
    print(f"  {'🟢' if r.get('ok') else '🔴'} {no:<9} {time.time()-t0:4.1f} sn  satır≈{r.get('lines') or '—':<5} {r.get('err') or (r.get('excerpt') or '')[:70]}")

print("\n— Wikipedia —")
for t in T[:5]:
    if not t.get("wiki"):
        continue
    r = S.wiki_one(t["wiki"])
    print(f"  {'🟢' if r.get('ok') else '🔴'} {t['baslik'][:40]:<42} {r.get('lang','')}  {'görsel var' if r.get('thumb') else ''}")

print("\n— Arkeoloji haberleri (RSS) —")
kw = S.keyword_re()
for src in S.data("kaynaklar.json").get("kaynaklar", []):
    try:
        if not S.robots_ok(src["url"]):
            print(f"  ⚪ {src['ad']:<24} robots.txt izin vermiyor"); continue
        got = S.parse_feed(src, S.get(src["url"]), kw)
        print(f"  🟢 {src['ad']:<24} {len(got)} ilgili başlık" + (f" · ör. {got[0]['title'][:60]}" if got else ""))
    except Exception as e:
        print(f"  🔴 {src['ad']:<24} {type(e).__name__}")

print("\n— Bugün ve O Gün (gündem RSS) —")
for src in S.data("esler.json").get("kaynaklar", []):
    try:
        n = len(S.feed_items(S.get(src["url"])))
        print(f"  🟢 {src['ad']:<24} {n} başlık")
    except Exception as e:
        print(f"  🔴 {src['ad']:<24} {type(e).__name__}")
t0 = time.time(); S.refresh_esle()
print(f"  → {len(S.STATE['esle'])} eşleşme ({time.time()-t0:.1f} sn)" + "".join(f"\n     · {e['haber']['title'][:60]}  ↔  {e['tablet']}" for e in S.STATE['esle'][:5]))

print("\n— CDLI (günün gerçek tableti) —")
t0 = time.time(); S.refresh_cdli()
c = S.STATE["cdli"][0] if S.STATE["cdli"] else None
print(f"  {'🟢 ' + c['p'] + ' · ' + c['donem'] + ' · ' + c['tur'] if c else '🔴 10 denemede fotoğraflı + yazılı tablet bulunamadı (CDLI JSON biçimi değişmiş olabilir: server.py → cdli_one)'}  ({time.time()-t0:.1f} sn)")

print("\n— YouTube sohbeti —")
Y = S.data("ayarlar.json").get("youtube", {})
print("  " + ("🟢 apiKey ve videoId yazılı · sunucu açılınca bağlanmayı dener" if Y.get("apiKey") and Y.get("videoId") else "⚪ kapalı (data/ayarlar.json) · panelden elle isim/oy girilebilir"))
print(f"\n— Ses dosyaları (www/ses) —\n  {', '.join(S.ses_list()) or 'yok · ör. www/ses/inanna-inis.mp3 ya da gilgamis-01.mp3 koyabilirsin'}")
print()
