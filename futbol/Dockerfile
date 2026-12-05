# Futbol Akışı sunucusu — her barındırma servisinde aynı şekilde çalışır (Railway, Render, Fly.io, VPS).
# Yalnız Python standart kütüphanesi kullanılır; ek paket yok.
FROM python:3.12-slim
WORKDIR /app
COPY server.py ./
COPY data/ligler.json data/kaynaklar.json data/takimlar.json ./data/
COPY www ./www
ENV PYTHONUNBUFFERED=1 TZ=Europe/Istanbul
EXPOSE 8767
HEALTHCHECK --interval=60s --timeout=5s CMD python3 -c "import urllib.request,os;urllib.request.urlopen('http://127.0.0.1:'+os.environ.get('PORT','8767')+'/saglik',timeout=4)"
CMD ["python3", "server.py"]
