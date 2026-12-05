#!/bin/sh
# Mac'te çift tıkla: sunucuyu başlatır ve tarayıcıyı açar.
cd "$(dirname "$0")"
( sleep 2; open "http://127.0.0.1:8766" ) &
exec python3 server.py "$@"
