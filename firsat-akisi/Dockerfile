# Fırsat Akışı sunucusu — her barındırma servisinde aynı şekilde çalışır (Railway, Render, Fly.io, VPS).
# Yalnız Python standart kütüphanesi kullanılır; ek paket yok. server.py yalnız web dosyalarını sunar (kendi kodunu ve kayıtlarını göstermez).
FROM python:3.12-slim
WORKDIR /app
COPY server.py index.html gizlilik.html manifest.webmanifest icon.svg icon-180.png icon-512.png ./
COPY *.js *.css ./
ENV PYTHONUNBUFFERED=1 TZ=Europe/Istanbul
EXPOSE 8765
HEALTHCHECK --interval=60s --timeout=5s CMD python3 -c "import urllib.request,os;urllib.request.urlopen('http://127.0.0.1:'+os.environ.get('PORT','8765')+'/saglik',timeout=4)"
CMD ["python3", "server.py"]
