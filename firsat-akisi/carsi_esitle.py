#!/usr/bin/env python3
"""Yaşam Rehberi › Çarşı markalarını Fırsat Akışı'na taşır (çapraz denetim).

Girdi : Yaşam Rehberi'nin www/data/carsi.json dosyası (Wikidata + kaynaklı elle kayıtlar)
Çıktı : carsi_markalar.json  → sunucu: kampanya sayfası keşfi (kampanya_kesif.py) ve canlı tarama
        carsi-markalar.js    → sayfa: Fırsat'ın marka dizininde (YERLI_MARKALAR) eksik olanlar eklenir
Kural : yurt dışı ortaklı kayıtlar (Wikidata'da sahibi başka ülkede) dizine eklenmez; adı çok genel olanlar yalnız mağaza adında eşleşir.
Kullanım: python3 carsi_esitle.py /yol/yasam-rehberi/www/data/carsi.json
"""
import json, re, sys, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent
# Çarşı reyonu → (Fırsat kategori grubu, simge, kampanya kategorisi)
REYON = {
    "gida": ("Gıda", "🥫", "Market"), "icecek": ("Gıda", "🥫", "Market"), "lokanta": ("Sofra ve tatlı", "🍽️", "Yemek"),
    "giyim": ("Giyim · Ayakkabı", "👕", "Giyim"), "ev": ("Mobilya · Ev Tekstili", "🛋️", "Ev & Yaşam"),
    "bakim": ("Bakım · Temizlik", "🧴", "Kişisel Bakım"), "saat": ("Saat", "⌚", "Takı & Aksesuar"),
    "teknoloji": ("Teknoloji", "💻", "Teknoloji"), "hobi": ("Kırtasiye ve hobi", "✏️", "Hobi & Oyuncak"),
    "market": ("Market", "🛒", "Market"), "yol": ("Yolda", "🚗", "Oto & Mobilite"),
    "dijital": ("Dijital", "🎮", "Oyun"), "yolculuk": ("Yolculuk ve kargo", "🧳", "Seyahat"),
}


def fold(s):
    s = unicodedata.normalize("NFD", str(s or "").replace("İ", "i").replace("I", "ı").lower())
    return re.sub(r"[^a-z0-9]+", " ", "".join(c for c in s if unicodedata.category(c) != "Mn").replace("ı", "i")).strip()


def main(path):
    items = json.loads(Path(path).read_text(encoding="utf-8"))["items"]
    out = []
    for it in items:
        id_, n, r, y, m, w, wp, o = (it + [None] * 9)[:8]
        yurtdisi = any(c and c != "Q43" for _, c in (o or []))
        out.append({"id": id_, "n": n, "r": r, "w": w, "yd": yurtdisi, "kat": REYON.get(r, ("Diğer", "🏷️", "Ev & Yaşam"))[2]})
    (ROOT / "carsi_markalar.json").write_text(json.dumps({"kaynak": "Yaşam Rehberi › Çarşı (carsi.json)", "items": out}, ensure_ascii=False, indent=0), encoding="utf-8")
    js = ("// Yaşam Rehberi › Çarşı markaları → Fırsat marka dizini (carsi_esitle.py üretir; elle düzenleme)\n"
          "// Dizinde zaten olanlar atlanır; yurt dışı ortaklılar eklenmez. Eşleşme yalnız mağaza adında (t yok).\n"
          "(function(){\n  const Y = window.YERLI_MARKALAR = window.YERLI_MARKALAR || [];\n"
          "  const fold = (s) => String(s||'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim();\n"
          "  const var_ = new Set(Y.flatMap(g => g.brands.flatMap(b => [b.n, ...(b.a||[])].map(fold))));\n"
          f"  const R = {json.dumps({k: [v[0], v[1]] for k, v in REYON.items()}, ensure_ascii=False)};\n"
          f"  const C = {json.dumps([[x['n'], x['r'], x['w']] for x in out if not x['yd']], ensure_ascii=False)};\n"
          "  for(const [n, r, w] of C){\n    if(var_.has(fold(n))) continue;\n    const [cat, icon] = R[r] || ['Diğer', '🏷️'];\n"
          "    let g = Y.find(x => x.cat === cat); if(!g){ g = { cat, icon, brands:[] }; Y.push(g); }\n"
          "    g.brands.push(Object.assign({ n, s:'Çarşı' }, w ? { u:w } : {})); var_.add(fold(n));\n  }\n})();\n")
    (ROOT / "carsi-markalar.js").write_text(js, encoding="utf-8")
    print(f"{len(out)} Çarşı markası → carsi_markalar.json · dizine aday {sum(1 for x in out if not x['yd'])} (yurt dışı ortaklı {sum(1 for x in out if x['yd'])} atlandı)")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../../yasam-rehberi/www/data/carsi.json")
