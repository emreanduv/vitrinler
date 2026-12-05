// Veri adresi.
// · Bilgisayarda (python3 server.py / ./yayin-7-24.sh) ve sunucunun kendi sayfasında: boş kalır, veri aynı adresten gelir.
// · Telefon uygulamasında (App Store / Google Play): barındırılan sunucunun adresi.
//   magaza/kur.sh "https://…" komutu NATIVE_API satırını kendisi doldurur.
var NATIVE_API = '';
window.FA_API_BASE = (window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) ? NATIVE_API : '';
