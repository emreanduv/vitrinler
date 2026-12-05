#!/bin/bash
# Birleşik yayın — Fırsat Akışı + Borsa Akışı + Futbol Akışı tek komutla, 7/24.
#   cd "/Users/karakalpakli/Documents/Codex/2026-10-03/t-m-g-ncel-ve-anl/outputs" && ./yayin-hepsi.sh
# OBS → Tarayıcı kaynağı → http://127.0.0.1:8765/?yayin=1 · 1920 × 1080 (tek kaynak yeter)
#
# · Borsa (8766) ve Futbol (8767) sunucuları kendi yayin-7-24.sh betikleriyle arka planda açılır
#   (her biri durursa 5 sn'de kendiliğinden kalkar, kendi data/sunucu.log dosyasına yazar)
# · Fırsat (8765) bu pencerede çalışır; Mac uyumaz
# · Ctrl+C üçünü birden kapatır
# Klasörler farklı yerdeyse:  BORSA_DIR=… FUTBOL_DIR=… ./yayin-hepsi.sh
cd "$(dirname "$0")"
HERE="$(pwd)"
BORSA_DIR="${BORSA_DIR:-$HERE/../../Borsa}"
FUTBOL_DIR="${FUTBOL_DIR:-$HERE/../../Futbol}"
PIDS=()

kapat(){
  echo; echo "Birleşik yayın kapatılıyor…"
  for p in "${PIDS[@]}"; do kill "$p" 2>/dev/null; done
  pkill -f "yayin-7-24.sh" 2>/dev/null     # alt kabuktaki bekçi döngüleri de
  sleep 1
  for port in 8765 8766 8767; do P=$(lsof -t -iTCP:"$port" -sTCP:LISTEN 2>/dev/null); [ -n "$P" ] && kill $P 2>/dev/null; done
  echo "Üç sunucu da durduruldu."
  exit 0
}
trap kapat INT TERM HUP     # HUP: terminal penceresi kapatılınca da üçü birden kapanır (arkada sahipsiz sunucu kalmaz)

# Önceki çalıştırmadan kalan bekçi döngülerini ve sunucuları temizle.
# (Terminal kapatılıp yeniden açılınca eski döngüler yaşamaya devam ediyor, yeni sunucuları kapatıp duruyordu;
#  13.10 akşamki "sunucu durdu (kod 143)" ve "port dolu" kayıtları bundandı.)
temizle(){
  ESKI=$(pgrep -f "yayin-7-24.sh" 2>/dev/null)
  if [ -n "$ESKI" ]; then echo "Eski yayın döngüleri kapatılıyor…"; kill $ESKI 2>/dev/null; fi
  for port in 8765 8766 8767; do P=$(lsof -t -iTCP:"$port" -sTCP:LISTEN 2>/dev/null); [ -n "$P" ] && kill $P 2>/dev/null; done
  [ -n "$ESKI" ] && sleep 2
}
temizle

baslat(){   # $1 ad · $2 klasör · $3 port
  if [ ! -f "$2/yayin-7-24.sh" ]; then
    echo "⚠️  $1 bulunamadı ($2) — yayın onsuz da çalışır, alt bant diğer kaynağa düşer."; return
  fi
  ( cd "$2" && YAYIN_HEPSI=1 bash ./yayin-7-24.sh > /dev/null 2>&1 ) &
  PIDS+=($!)
  echo "✓ $1 başlatıldı → http://127.0.0.1:$3  (kayıt: $2/data/sunucu.log)"
}

echo "━━━ Birleşik yayın: Fırsat + Borsa + Futbol ━━━"
baslat "📈 Borsa Akışı"  "$BORSA_DIR"  8766
baslat "⚽ Futbol Akışı" "$FUTBOL_DIR" 8767
echo "✓ 🛍️ Fırsat Akışı bu pencerede açılıyor → http://127.0.0.1:8765/?yayin=1"
echo "  Seans saatinde (hafta içi 09:40–18:10) alt bant BORSA, diğer saatlerde CANLI SKORLAR."
echo "  Durdurmak için: Ctrl+C"
echo
bash ./yayin-7-24.sh "$@" &
PIDS+=($!)
wait
