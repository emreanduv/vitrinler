#!/usr/bin/env python3
"""Maç Kanalı'nın Kaptan Mecit kopyasını yeniler.
   Kaptan Mecit oyununda değişiklik yapınca (github emreanduv/kaptan-mecit → www/index.html):
     python3 araclar/km-kopyala.py /yol/kaptan-mecit/www/index.html
   Oyun dosyası www/km/index.html'e kopyalanır, sonuna canlandırma yönetmeni (canlandir.js) eklenir.
"""
import os, shutil, sys
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1] if len(sys.argv) > 1 else None
if not src or not os.path.isfile(src):
    sys.exit("Kullanım: python3 araclar/km-kopyala.py /yol/kaptan-mecit/www/index.html")
html = open(src, encoding="utf-8").read()
if "canlandir.js" not in html:
    html = html.replace("</body>", '<script src="canlandir.js"></script>\n</body>', 1)
dst = os.path.join(here, "www", "km")
os.makedirs(dst, exist_ok=True)
open(os.path.join(dst, "index.html"), "w", encoding="utf-8").write(html)
ses = os.path.join(os.path.dirname(src), "ses-kurtarici.js")
if os.path.isfile(ses):
    shutil.copy(ses, os.path.join(dst, "ses-kurtarici.js"))
print("Kaptan Mecit kopyası güncellendi:", os.path.join(dst, "index.html"))
