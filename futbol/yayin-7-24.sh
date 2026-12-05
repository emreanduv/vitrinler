#!/bin/bash
# Futbol Vitrini — 7/24 yayın sunucusu.
#   cd "/Users/karakalpakli/Documents/Codex/2026-10-03/Futbol" && ./yayin-7-24.sh
# · Mac uykuya geçmez (ekran kararabilir, sistem ve ağ açık kalır)
# · Sunucu herhangi bir sebeple durursa 5 sn sonra kendiliğinden yeniden başlar
# · Eski sunucu açık kaldıysa önce o kapatılır · Kayıt: data/sunucu.log (5 MB'ı geçince eskisi .1 olur)
# Durdurmak için: Ctrl+C
cd "$(dirname "$0")"
# Tek başına çalıştırılırsa birleşik yayını aç: üst LED panolar (Fırsat 8765) ve Borsa da gelsin.
# Böylece hangi komutla açılırsa açılsın ana ekranda reklam panoları eksik kalmaz. Yalnız Futbol için: FUTBOL_TEK=1 ./yayin-7-24.sh
HEPSI="$(pwd)/../t-m-g-ncel-ve-anl/outputs/yayin-hepsi.sh"
if [ -z "$YAYIN_HEPSI" ] && [ -z "$FUTBOL_TEK" ] && [ -f "$HEPSI" ]; then
  echo "↪ Birleşik yayın açılıyor (Fırsat + Borsa + Futbol)…"; exec bash "$HEPSI" "$@"
fi
PORT="${FUTBOL_PORT:-8767}"
trap 'echo; echo "Yayın sunucusu durduruldu."; exit 0' INT TERM
caffeinate -ims -w $$ &
OLD=$(lsof -t -iTCP:"$PORT" -sTCP:LISTEN 2>/dev/null)   # yalnız dinleyen sunucu (OBS gibi bağlı istemciler değil)
[ -n "$OLD" ] && { echo "Eski sunucu kapatılıyor ($OLD)…"; kill $OLD 2>/dev/null; sleep 1; }
n=0
while true; do
  [ -f data/sunucu.log ] && [ "$(wc -c < data/sunucu.log)" -gt 5000000 ] && mv -f data/sunucu.log data/sunucu.log.1
  python3 server.py "$@" 2>&1 | tee -a data/sunucu.log
  code=${PIPESTATUS[0]}
  if [ "$code" = "3" ]; then
    echo "Port $PORT hâlâ dolu — başka bir program kullanıyor olabilir:  lsof -i:$PORT"; exit 1
  fi
  n=$((n+1))
  echo "$(date '+%d.%m %H:%M:%S') ⚠️ sunucu durdu (kod $code) — 5 sn sonra yeniden başlıyor (#$n)" | tee -a data/sunucu.log
  sleep 5
done
