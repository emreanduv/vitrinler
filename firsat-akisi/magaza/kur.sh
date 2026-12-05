#!/bin/bash
# Fırsat Akışı — iOS ve Android projelerini hazırlar (Mac'te çalıştırılır).
#
#   cd "<Fırsat Akışı klasörü>" && ./magaza/kur.sh https://SUNUCU-ADRESIN
#
# Sunucu adresi verilmezse config.js'deki mevcut adres kullanılır.
# Her çalıştırmada güvenle yeniden çalışır: eksikleri kurar, web dosyalarını "web/" klasörüne toplar, ikonları ve projeleri günceller.
set -e
cd "$(dirname "$0")/.."

say(){ printf "\n\033[1;32m▶ %s\033[0m\n" "$*"; }
die(){ printf "\n\033[1;31m✖ %s\033[0m\n\n" "$*"; exit 1; }

# 1) Araçlar
command -v node >/dev/null || die "Node.js yok. Kur:  brew install node   (Homebrew yoksa: https://nodejs.org → LTS)"
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
[ "$NODE_MAJOR" -ge 22 ] || die "Node.js 22 veya üstü gerekli (sende $(node -v)). Güncelle:  brew upgrade node"
command -v xcodebuild >/dev/null || echo "⚠️  Xcode bulunamadı — iOS için App Store'dan Xcode 26 kur (Android yine hazırlanır)."

# 2) Sunucu adresi → telefon uygulamasının veri adresi
if [ -n "$1" ]; then
  URL="${1%/}"
  case "$URL" in https://*) ;; *) die "Adres https:// ile başlamalı (mağazalar şifresiz bağlantıya izin vermez): $URL";; esac
  sed -i '' "s|^var NATIVE_API = .*|var NATIVE_API = '$URL';|" config.js
fi
API=$(sed -n "s/^var NATIVE_API = '\(.*\)';/\1/p" config.js)
[ -n "$API" ] || die "Sunucu adresi yok. Önce sunucuyu internete koy, sonra:  ./magaza/kur.sh https://adres"
say "Veri adresi: $API"
if curl -fsS -m 10 "$API/saglik" >/dev/null 2>&1; then echo "   sunucu yanıt veriyor ✓"; else echo "   ⚠️  $API/saglik yanıt vermedi — uygulama yalnız seçilmiş kampanyaları gösterir, canlı tarama gelmez."; fi

# 3) Web dosyalarını topla (sunucu dosyaları — server.py, first_seen.json, README — uygulamaya girmez)
say "Web dosyaları web/ klasörüne toplanıyor"
rm -rf web && mkdir web
cp index.html gizlilik.html manifest.webmanifest icon.svg icon-180.png icon-512.png ./*.css web/
for f in ./*.js; do cp "$f" web/; done
echo "   $(ls web | wc -l | tr -d ' ') dosya ✓"

# 4) Paketler
say "Capacitor paketleri kuruluyor"
npm install --no-audit --no-fund

# 5) Platformlar
[ -d android ] || { say "Android projesi oluşturuluyor"; npx cap add android; }
if command -v xcodebuild >/dev/null; then
  [ -d ios ] || { say "iOS projesi oluşturuluyor"; npx cap add ios; }
fi

# 6) İkon + açılış ekranı (Fıstık)
say "İkonlar ve açılış ekranı üretiliyor"
npm run ikonlar >/dev/null && echo "   tamam ✓"

# 7) Web dosyalarını projelere kopyala
say "Web dosyaları projelere kopyalanıyor"
npx cap sync

# 8) iOS ayarları: yalnız HTTPS → şifreleme beyanı, Türkçe dil, görünen ad
PLIST=ios/App/App/Info.plist
if [ -f "$PLIST" ]; then
  /usr/libexec/PlistBuddy -c "Set :ITSAppUsesNonExemptEncryption false" "$PLIST" 2>/dev/null || /usr/libexec/PlistBuddy -c "Add :ITSAppUsesNonExemptEncryption bool false" "$PLIST"
  /usr/libexec/PlistBuddy -c "Set :CFBundleDevelopmentRegion tr" "$PLIST" 2>/dev/null || true
  /usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName Fırsat Akışı" "$PLIST" 2>/dev/null || /usr/libexec/PlistBuddy -c "Add :CFBundleDisplayName string Fırsat Akışı" "$PLIST"
fi

say "Hazır."
cat <<'X'
   iOS     : npx cap open ios       → Xcode: Signing & Capabilities'te Team seç → Product › Archive → Distribute App
   Android : npx cap open android   → Build › Generate Signed App Bundle (.aab) → Play Console'a yükle
   Arayüzü değiştirince: ./magaza/kur.sh   (adres vermeden; web/ yeniden toplanır)
   Ayrıntı : MAGAZA-YOL-HARITASI.md  ·  Mağaza metinleri: magaza/MAGAZA-METINLERI.md
X
