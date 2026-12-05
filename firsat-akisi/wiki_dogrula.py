#!/usr/bin/env python3
"""Markaları Wikidata'dan doğrular (Fırsat dizini × Yaşam Rehberi › Çarşı çapraz denetimi).

Girdi : dogrulama_aday.json  (Fırsat'ta olup Çarşı'da olmayanlar + Çarşı'daki elle girilmiş kayıtlar)
Çıktı : carsi_dogrulama.json — her marka için durum:
          dogrulandi  Wikidata kaydı bulundu, ülkesi/merkezi Türkiye, sahiplerinde yurt dışı yok → Çarşı'ya eklenebilir
          ortakli     kayıt Türkiye'de ama sahiplerinden biri yurt dışında → eklenmez, raporlanır
          yabanci     kayıt bulundu ama ülkesi/merkezi Türkiye değil → eklenmez
          bekliyor    adı birebir tutan kayıt yok ya da ülke bilgisi eksik → bir hafta sonra yeniden denenir
        Doğrulananlar için Çarşı satırı da hazırlanır: [Q, ad, reyon, kuruluş, merkez, site, vikipedi, sahipler]
Kullanım: python3 wiki_dogrula.py        (tek tur; Fırsat sunucusu da haftada bir kendiliğinden çalıştırır)
Wikidata içeriği CC0'dır; istekler arası bekleme var, kimliğimiz User-Agent'ta açık.
"""
from __future__ import annotations

import json
import re
import sys
import time
import unicodedata
from datetime import datetime
from pathlib import Path
from urllib.parse import unquote, urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
ADAY = ROOT / "dogrulama_aday.json"
SONUC = ROOT / "carsi_dogrulama.json"
UA = "MrAnduv-FirsatAkisi/1.0 (https://github.com/emreanduv/yasam-rehberi; marka dogrulama)"
API = "https://www.wikidata.org/w/api.php"
SPARQL = "https://query.wikidata.org/sparql"
BEKLE = 1.0
TEKRAR_GUN = 7
INSAN_YER = {"Q5", "Q515", "Q486972", "Q1549591", "Q3957", "Q532", "Q1093829", "Q15284"}   # insan, şehir, yerleşim, ilçe…


def fold(s):
    s = unicodedata.normalize("NFD", str(s or "").replace("İ", "i").replace("I", "ı").lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").replace("ı", "i")
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def get(url, data=None, accept="application/json"):
    req = Request(url, data=data, headers={"User-Agent": UA, "Accept": accept})
    with urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def ara(ad):
    """wbsearchentities: Türkçe ve İngilizce, ilk 7 sonuç → [(Q, eşleşen metin, etiket)]"""
    out = []
    for dil in ("tr", "en"):
        time.sleep(BEKLE)
        try:
            j = get(API + "?" + urlencode({"action": "wbsearchentities", "search": ad, "language": dil, "uselang": "tr",
                                           "type": "item", "limit": 7, "format": "json"}))
        except Exception:
            continue
        for x in j.get("search", []):
            out.append((x["id"], (x.get("match") or {}).get("text") or x.get("label") or "", x.get("label") or ""))
    return out


def ayrinti(qids):
    """Adayların ülke, merkez ülkesi, sahipleri (ülkeleriyle), kuruluş, site, trwiki."""
    q = f"""SELECT ?i ?ad ?adEn ?tur ?ulke ?hqL ?hqU ?inc ?web ?wp ?sah ?sahL ?sahU ?koord ?bitis WHERE {{
 VALUES ?i {{ {' '.join('wd:' + x for x in qids)} }}
 OPTIONAL {{ ?i rdfs:label ?ad FILTER(lang(?ad)="tr") }} OPTIONAL {{ ?i rdfs:label ?adEn FILTER(lang(?adEn)="en") }}
 OPTIONAL {{ ?i wdt:P31 ?tur }} OPTIONAL {{ ?i wdt:P17 ?ulke }}
 OPTIONAL {{ ?i wdt:P159 ?hq. OPTIONAL {{ ?hq rdfs:label ?hqL FILTER(lang(?hqL)="tr") }} OPTIONAL {{ ?hq wdt:P17 ?hqU }} }}
 OPTIONAL {{ ?i wdt:P571 ?inc }} OPTIONAL {{ ?i wdt:P856 ?web }} OPTIONAL {{ ?i wdt:P625 ?koord }} OPTIONAL {{ ?i wdt:P576 ?bitis }}
 OPTIONAL {{ ?wp schema:about ?i; schema:isPartOf <https://tr.wikipedia.org/> }}
 OPTIONAL {{ {{ ?i wdt:P127 ?sah }} UNION {{ ?i wdt:P749 ?sah }}
   OPTIONAL {{ ?sah rdfs:label ?sahTr FILTER(lang(?sahTr)="tr") }} OPTIONAL {{ ?sah rdfs:label ?sahEn FILTER(lang(?sahEn)="en") }}
   BIND(COALESCE(?sahTr, ?sahEn) AS ?sahL) OPTIONAL {{ ?sah wdt:P17 ?sahU }} }}
}}"""
    time.sleep(BEKLE)
    j = get(SPARQL, data=urlencode({"query": q, "format": "json"}).encode(), accept="application/sparql-results+json")
    D = {}
    k = lambda b, n: b[n]["value"] if n in b else ""
    son = lambda u: u.rsplit("/", 1)[-1] if u else ""
    for b in j["results"]["bindings"]:
        e = D.setdefault(son(k(b, "i")), {"tur": set(), "ulke": set(), "hqU": set(), "web": set(), "sah": {}})
        e["ad"] = k(b, "ad") or e.get("ad") or k(b, "adEn")
        if k(b, "tur"): e["tur"].add(son(k(b, "tur")))
        if k(b, "ulke"): e["ulke"].add(son(k(b, "ulke")))
        if k(b, "hqU"): e["hqU"].add(son(k(b, "hqU")))
        if k(b, "hqL"): e["hq"] = k(b, "hqL")
        if k(b, "koord"): e["koord"] = True
        if k(b, "bitis"): e["bitis"] = k(b, "bitis")[:4]
        if k(b, "inc"):
            try: e["inc"] = min(e.get("inc", 9999), int(k(b, "inc")[:4]))
            except ValueError: pass
        if k(b, "web"): e["web"].add(k(b, "web"))
        if k(b, "wp"): e["wp"] = k(b, "wp").split("/wiki/", 1)[-1]
        if k(b, "sah"):
            s = e["sah"].setdefault(son(k(b, "sah")), [k(b, "sahL") or son(k(b, "sah")), ""])
            if k(b, "sahU"): s[1] = s[1] or son(k(b, "sahU"))
    return D


def sec_site(ws):
    return sorted(ws, key=lambda x: (not re.search(r"\.tr\b", x), len(x)))[0] if ws else None


def dogrula(aday):
    adlar = {fold(x) for x in [aday["n"], *aday.get("a", [])] if x}
    bul = ara(aday["n"])
    adaylar = list(dict.fromkeys(q for q, m, l in bul if fold(m) in adlar or fold(l) in adlar))
    if not adaylar:
        return {"durum": "bekliyor", "neden": "adı birebir tutan Wikidata kaydı yok"}
    D = ayrinti(adaylar[:6])
    en_iyi = None
    for q in adaylar[:6]:
        e = D.get(q)
        if not e or e["tur"] & INSAN_YER:
            continue
        # 31.10: yer adına düşen eşleşmeler (Hamidiye, Pozantı · Sarıyer, Erdemli · Uludağ…): koordinatı olup sitesi/merkezi olmayan ya da vikipedi başlığı "Ad,_Yer" olan kayıtlar marka değildir
        if (e.get("koord") and not e["web"] and not e.get("hq")) or ("," in (e.get("wp") or "")):
            continue
        if e.get("bitis"):
            en_iyi = en_iyi or {"durum": "kapanmis", "qid": q, "neden": f"Wikidata'ya göre {e['bitis']}'de kapanmış"}
            continue
        tr = "Q43" in e["ulke"] or "Q43" in e["hqU"]
        yd = [[n, c] for n, c in e["sah"].values() if c and c != "Q43"]
        if tr and not yd:
            sahip = [[n, c] for n, c in e["sah"].values()] or None
            satir = [q, aday["n"], aday["r"], e.get("inc") if e.get("inc", 9999) < 9999 else None,
                     e.get("hq") if e.get("hq") != "Türkiye" else None, sec_site(e["web"]),
                     unquote(e["wp"]) if e.get("wp") else None, sahip]
            return {"durum": "dogrulandi", "qid": q, "satir": satir}
        if tr and yd:
            en_iyi = en_iyi or {"durum": "ortakli", "qid": q, "neden": "yurt dışı sahip: " + ", ".join(n for n, _ in yd)}
        elif (e["ulke"] or e["hqU"]) and not en_iyi:
            en_iyi = {"durum": "yabanci", "qid": q, "neden": "ülke: " + ", ".join(sorted(e["ulke"] | e["hqU"]))}
    return en_iyi or {"durum": "bekliyor", "neden": "kayıt var ama ülke/merkez bilgisi yok", "qid": adaylar[0]}


def tur(log=print, zorla=False):
    adaylar = json.loads(ADAY.read_text(encoding="utf-8"))["items"]
    try:
        S = json.loads(SONUC.read_text(encoding="utf-8"))
    except Exception:
        S = {}
    simdi = time.time()
    for a in adaylar:
        eski = S.get(a["n"]) or {}
        if not zorla and eski.get("durum") in ("dogrulandi", "ortakli", "yabanci", "kapanmis") and eski.get("v", 1) >= 2:
            continue          # kesinleşmiş; yalnız bekleyenler yeniden denenir
        if not zorla and eski and simdi - eski.get("t", 0) < TEKRAR_GUN * 86400:
            continue
        try:
            r = dogrula(a)
        except Exception as e:
            r = {"durum": "bekliyor", "neden": f"sorgu hatası: {type(e).__name__}"}
        r.update(v=2, t=simdi, tarih=datetime.now().strftime("%d.%m.%Y"), deneme=eski.get("deneme", 0) + 1, r=a["r"], kaynak=a.get("kaynak"))
        if a.get("id"): r["elle_id"] = a["id"]
        S[a["n"]] = r
        tmp = SONUC.with_suffix(".tmp")
        tmp.write_text(json.dumps(S, ensure_ascii=False, indent=1), encoding="utf-8")
        tmp.replace(SONUC)
    say = {}
    for v in S.values():
        say[v["durum"]] = say.get(v["durum"], 0) + 1
    log("📚 Wikidata doğrulaması: " + " · ".join(f"{k} {v}" for k, v in sorted(say.items())))
    return S


if __name__ == "__main__":
    S = tur(zorla="--hepsi" in sys.argv)
    for durum in ("dogrulandi", "ortakli", "yabanci", "kapanmis", "bekliyor"):
        ad = [f"{n}{' (' + v.get('qid', '') + ')' if v.get('qid') else ''}" for n, v in S.items() if v["durum"] == durum]
        print(f"\n{durum.upper()} ({len(ad)}): " + ", ".join(ad))
    print("\nBitti. Claude'a 'tamam' demen yeterli.")
