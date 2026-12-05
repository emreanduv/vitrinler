#!/usr/bin/env python3
"""Kaynak tanılama: her skor ligi ve haber kaynağı bu bilgisayardan açılıyor mu, kaç kayıt geliyor?
   python3 araclar/tani.py
"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import server as S

print("\n⚽ Skor kaynağı (ESPN)\n")
for l in S.LEAGUES:
    t = time.time()
    if l.get("kaynak") == "euroleague":
        try:
            raw = S.get_json(f"https://api-live.euroleague.net/v2/competitions/E/seasons/{S.el_season()}/games")
            games = raw.get("data") if isinstance(raw, dict) else raw
            print(f"  🟢 {l['ad']:<18} resmî EuroLeague API · sezonda {len(games or [])} maç  ({time.time() - t:.1f} sn)")
        except Exception as e:
            print(f"  🔴 {l['ad']:<18} resmî EuroLeague API: {type(e).__name__}: {e}")
        continue
    if l.get("kaynak") not in (None, "espn"):
        print(f"  ⚪ {l['ad']:<18} canlı skor kaynağı yok — yalnız haber akışında")
        continue
    try:
        b = S.fetch_board(l["id"])
        days = S.calendar_days(b) or []
        msg = f"{len(b.get('events') or [])} maç (varsayılan gün), takvimde {len(days)} maç günü"
        ok = "🟢"
    except Exception as e:
        ok, msg = "🔴", f"{type(e).__name__}: {e}"
    print(f"  {ok} {l['ad']:<18} {msg}  ({time.time() - t:.1f} sn)")
    if l.get("tablo"):
        try:
            S.refresh_table(l["id"])
            rows = S.STATE["tables"].get(l["id"], {}).get("groups", [{}])[0].get("rows", [])
            print(f"     puan durumu: {len(rows)} takım" + (f" · lider {rows[0]['t']['n']} ({rows[0]['p']} P)" if rows else ""))
        except Exception as e:
            print("     puan durumu okunamadı:", e)

print("\n📰 Haber ve köşe yazısı kaynakları\n")
for src in S.SOURCES:
    t = time.time()
    items, err = S.fetch_source(src)
    if items is None:
        print(f"  🔴 {src['ad']:<22} {err}")
        for u in S.source_urls(src):
            print(f"       denendi: {u}")
        continue
    print(f"  🟢 {src['ad']:<22} {len(items)} başlık  ({time.time() - t:.1f} sn) · {src.get('url')}")
    for it in items[:2]:
        print(f"       · [{it['kind']}] {it['title'][:90]}")
    if not items:
        try:
            raw = S.get(src["url"])
            n = len(S.list_items(src, raw, src["url"]) if src.get("desen") else S.feed_items(raw))
            print(f"       sayfada {n} kayıt var; hepsi konu filtresine takıldı (ör. futbol dışı / Sultanlar dışı) — şu an uygun haber yok")
        except Exception as e:
            print(f"       ayrıntı alınamadı: {type(e).__name__}")
print()
