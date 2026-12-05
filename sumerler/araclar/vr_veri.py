#!/usr/bin/env python3
"""Sümer Ziguratı (VR) için veri paketi: data/*.json → vr/veri.json
   python3 araclar/vr_veri.py
Taş levhada 37 tablet ve Gılgamış Destanı'nın 12 bölümü okunur; panolarda gök, efsaneler ve kronoloji.
Çıkan vr/veri.json, emreanduv.github.io deposundaki sumer-zigurati/ klasörüne kopyalanır (Claude kopyalar)."""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = lambda n: json.load(open(os.path.join(ROOT, "data", n), encoding="utf-8"))
T = D("tabletler.json")["tabletler"]
G = D("gilgamis.json")
E = D("ekler.json")

ALAN = ("id", "baslik", "tur", "dil", "donem", "yil", "yer", "muze", "kisiler", "satirlar", "ne", "bilgi", "isaret", "etcsl")
out = {
    "tabletler": [{k: t[k] for k in ALAN if k in t} for t in sorted(T, key=lambda t: t["yil"])],
    "gilgamis": G.get("bolumler", []),
    "efsaneler": D("efsaneler.json").get("efsaneler", []),
    "gok": D("gok.json"),
    "hece": D("hece.json").get("hece", {}),
    "tanrilar": [{k: g[k] for k in ("ad", "akad", "alan", "sehir", "isaret", "renk")} for g in D("tanrilar.json")["tanrilar"]],
    "kronoloji": [k for k in E.get("kronoloji", []) if k["y"] < 1800],
    "ilkler": E.get("ilkler", []),
    "aylar": E.get("aylar", []),
}
hedef = os.path.join(ROOT, "vr")
os.makedirs(hedef, exist_ok=True)
json.dump(out, open(os.path.join(hedef, "veri.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"vr/veri.json · {len(out['tabletler'])} tablet · {len(out['gilgamis'])} Gılgamış bölümü · "
      f"{sum(len(t['satirlar']) for t in out['tabletler']) + sum(len(b['satirlar']) for b in out['gilgamis'])} satır · {len(out['efsaneler'])} efsane")
