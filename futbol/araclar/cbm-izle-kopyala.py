#!/usr/bin/env python3
"""Champion Battle Manager'ın izleme modu motorunu Futbol Akışı Maç Kanalı'na alır → www/km/izle.html

Kullanım:  python3 araclar/cbm-izle-kopyala.py <Champion Battle derlemesi index.html>
  (derleme: kaptan-mecit deposunun champion-4 dalı → www/index.html, ya da Mac'te ChampionChess-main/fm2010 derlemesi)

Ne yapar:
  · Champion Battle'ın tek dosyalık derlemesinden uygulama açılışını keser (menü, kayıtlar açılmaz),
    yalnız maç motoru ve izleme ekranı kalır → window.CBM = { it }
  · Maç simülasyonuna küçük kancalar ekler (window.__KMh), canlandırma yönetmeni (izle-canlandir.js) bunlarla:
      gol   – senaryoda olmayan gol olmaz (kaleci son anda kornere çeler)
      zorla – sıradaki gerçek golün takımı için şut isabetli gider, kaleci yetişemez
      engel – gerçekte gol atmamış takımın şutu ya auta gider ya da kaleci / savunma kurtarır (topun çizgiyi geçip korner olması yerine)
      istek – gol sırası gelen takım şut çekmeye daha istekli olur
      ad    – gol gerçek golcünün adıyla yazılır
      hiz   – maç saati gerçek dakikaya (canlı) ya da özet süresine göre akar
      kart  – kartlar yalnız gerçek veriden gelir (yönetmen motorun kendi kart işlevini gerçek dakikada çağırır)
    VAR gol iptali kapalı (gerçek skor bozulmasın).
Derlemedeki adlar her derlemede değişebildiği için kancalar düzenli ifadelerle, anlamına göre yerleştirilir;
biri bulunamazsa betik durur ve hangisinin bulunamadığını yazar.
"""
import re, sys, pathlib

KOK = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'index.html').read_text(encoding='utf-8')

a = src.find('<script type="module">'); b = src.rfind('</script>')
assert a > 0 and b > a, 'modül betiği bulunamadı'
mod = src[a + len('<script type="module">'):b]

mq = re.search(r'function ([\w$]+)\(\{xi:([\w$]),takimlar:', mod); assert mq, 'maç motoru (Qr) bulunamadı'
mi = re.search(r'function ([\w$]+)\(\{kok:([\w$]),ev:([\w$]),dep:([\w$]),', mod); assert mi, 'izleme ekranı (it) bulunamadı'
q0, q1 = mq.start(), mi.start()
Q = mod[q0:q1]

def one(pat, text, ad):
    m = list(re.finditer(pat, text))
    assert len(m) >= 1, f'kanca yeri bulunamadı: {ad}'
    return m

def sub1(pat, rep, ad, count=1):
    global Q
    one(pat, Q, ad)
    Q, n = re.subn(pat, rep, Q, count=count)
    assert n >= 1, ad

H = 'window.__KMh'
# adlar
m_dn = one(r'([\w$]+)\("penalti",', Q, 'duran top')[0].group(1)
m_c = one(r'=([\w$]+)\(([\w$])\.team,([\w$]+)-11,34\)', Q, 'yön dönüşümü')[0].group(1)
m_C = one(r'([\w$]+)=([\w$])=>([\w$]+)\.filter\(([\w$])=>\4\.team===\2\)', Q, 'takım listesi')[0].group(1)
mt = one(r'([\w$])=!\1,([\w$]+)\.ters=\1', Q, 'taraf değişimi')[0]; m_t, m_m = mt.group(1), mt.group(2)
m_ko = one(r'([\w$])=!\1,([\w$]+)\.ters=\1,([\w$]+)\(1\)', Q, 'başlama vuruşu')[0].group(3)
m_take = one(r'topu kontrol etti`,"kurtaris"\),([\w$]+)\(([\w$])\)', Q, 'topu alma')[0].group(1)
mk = one(r'([\w$]+)\("Şut savunmaya çarpıp auta çıktı · korner"\),([\w$]+)\(([\w$])\)', Q, 'korner')[0]; m_ea, m_hn = mk.group(1), mk.group(2)

# 1) gol kapısı
sub1(r'if\(([\w$]+)\.y>([\w$]+)&&\1\.y<([\w$]+)&&\1\.z<([\w$]+)\)return ([\w$]+)\(([\w$]+)\),!0;',
     lambda m: f'if({m[1]}.y>{m[2]}&&{m[1]}.y<{m[3]}&&{m[1]}.z<{m[4]}){{if({H}&&{H}.gol({m[6]})===false){{{H}.red({m[6]});return!0}}return {m[5]}({m[6]}),!0}}', 'gol kapısı')
# 2) zorlanan şut kale içine, alçak
mp = one(r'function ([\w$]+)\(([\w$]),([\w$])=!1\)\{const\[([\w$]),([\w$])\]=([\w$]+)\(\2\.team,\2\.x,\2\.y\)', Q, 'şut')[0]; sh = mp.group(2)
sub1(r'([\w$])\+=([\w$])\(-([\w$]),\3\)\*1\.9;', lambda m: f'{m[1]}+={m[2]}(-{m[3]},{m[3]})*1.9;{H}&&{H}.zorla({sh}.team)&&({m[1]}=Math.min(Math.max({m[1]},31.4),36.6));{H}&&{H}.engel({sh}.team)&&Math.random()<.7&&({m[1]}={m[1]}<34?30.34-.5-Math.random()*2.5:37.66+.5+Math.random()*2.5);', 'şut yönü')
sub1(r'([\w$]+)\(([\w$]),([\w$]),([\w$]),([\w$]),([\w$]),"sut"\)', lambda m: f'{m[1]}({m[2]},{m[3]},{m[4]},{m[5]},({H}&&{H}.zorla({m[2]}.team)?Math.min({m[6]},1.1):{m[6]}),"sut")', 'şut yüksekliği')
# 3) zorlanan şutu kimse durduramaz
sub1(r'if\(([\w$])\(\)>([\w$])\)\{([\w$])\.kc=\.8;return\}', lambda m: f'if(({m[1]}()>{m[2]}||({H}&&{m_m}.ucus&&{m_m}.ucus.from&&{H}.zorla({m_m}.ucus.from.team)))&&!({H}&&{m[3]}.gk&&{m_m}.ucus&&{m_m}.ucus.from&&{H}.engel({m_m}.ucus.from.team))){{{m[3]}.kc=.8;return}}', 'kurtarış')
# 3b) gerçekte gol atmamış takımın şutunu kaleci çoğu zaman kucaklar (korner zinciri yerine oyun kaleciden sürer)
sub1(r'const ([\w$])=([\w$]+)\(\.5\+([\w$])\.a\.elk\*\.25-\(([\w$])-18\)\*\.03,\.15,\.92\);if\(([\w$])\(\)<\1\)',
     lambda m: f'const {m[1]}={m[2]}(.5+{m[3]}.a.elk*.25-({m[4]}-18)*.03,.15,.92);if({m[5]}()<{m[1]}||({H}&&{m[3]}.gk&&{m_m}.ucus&&{m_m}.ucus.from&&{H}.engel({m_m}.ucus.from.team)&&Math.random()<.7))', 'kaleci kucaklar')
# 4) şut isteği
mpa = one(r'function ([\w$]+)\(([\w$])\)\{const ([\w$])=\2\.team,([\w$])=[\w$]+\[\3\],\[([\w$]),([\w$])\]=', Q, 'karar')[0]; pk, pb = mpa.group(2), mpa.group(3)
sub1(r'([\w$])\.push\(\{tip:"sut",u:\(', lambda m: f'{m[1]}.push({{tip:"sut",u:({H}?{H}.istek({pb},{pk}):1)*(', 'şut isteği')
# 5) VAR iptali kapalı
sub1(r'([\w$])=!([\w$]+)\.penaltilar&&\(', lambda m: f'{m[1]}=!{m[2]}.penaltilar&&!{H}&&(', 'VAR')
# 6) golcü adı
mg = one(r'function ([\w$]+)\(([\w$])\)\{([\w$]+)\.skor\[\2\]\+\+;', Q, 'gol')[0]; gk = mg.group(2)
sub1(r'ad:([\w$])\?"Kendi kalesine":([\w$])\.ad', lambda m: f'ad:({H}&&{H}.ad({gk}))||({m[1]}?"Kendi kalesine":{m[2]}.ad)', 'golcü adı')
sub1(r'asist:([\w$])\?null:([\w$])\?\.ad,', lambda m: f'asist:({H}||{m[1]})?null:{m[2]}?.ad,', 'asist')
sub1(r'dk:([\w$]+)\(\),ek:([\w$]+)\(\),', lambda m: f'dk:({H}&&{H}.dk({gk}))||{m[1]}(),ek:{H}&&{H}.dk({gk})?{H}.ek({gk}):{m[2]}(),', 'gol dakikası')
# 7) saat hızı
sub1(r'([\w$]+)\.clock\+=([\w$])\*([\w$]);', lambda m: f'{m[1]}.clock+={m[2]}*({H}?{H}.hiz({m[3]},{m[1]}):{m[3]});', 'saat')
# 8) kartlar
m_yo = one(r'function ([\w$]+)\(([\w$]),([\w$]),([\w$])=""\)\{if\(!\(!\2', Q, 'kart')[0].group(1)
sub1(r'function ([\w$]+)\(([\w$]),([\w$]),([\w$])=""\)\{if\(!\(!\2\|\|\2\.atildi!=null\)\)', lambda m: f'function {m[1]}({m[2]},{m[3]},{m[4]}=""){{if({H}&&{H}.kart({m[2]},{m[3]})===false)return;if(!(!{m[2]}||{m[2]}.atildi!=null))', 'kart')
# 9) yönetmene motor erişimi
sub1(r'return ([\w$]+)\.adim=([\w$]+),', lambda m: f'return window.__KMm={m[1]},{m[1]}.__dn={m_dn},{m[1]}.__c={m_c},{m[1]}.__C={m_C},{m[1]}.__hn={m_hn},{m[1]}.__ea={m_ea},{m[1]}.__yo={m_yo},{m[1]}.__flip=()=>{{{m_t}=!{m_t},{m[1]}.ters={m_t}}},{m[1]}.__ko={m_ko},{m[1]}.__take={m_take},{m[1]}.adim={m[2]},', 'erişim')

mod = mod[:q0] + Q + mod[q1:]
# 10) kamera yakınlığı (Maç Kanalı'nın geniş kutusunda oyuncular büyük, tribün görünsün): N.R=44+V*84 → __KMh.R
I0 = mod.find(mi.group(0))
mm = re.search(r'([\w$])\.R=44\+([\w$])\*84,\1\.tilt=\.6-\2\*\.29', mod[I0:]); assert mm, 'kamera bulunamadı'
k0 = I0 + mm.start(); k1 = I0 + mm.end()
mod = mod[:k0] + f'{mm[1]}.R=(window.__KMh&&window.__KMh.R||44)+{mm[2]}*84,{mm[1]}.tilt=(window.__KMh&&window.__KMh.tilt||.6)-{mm[2]}*.29' + mod[k1:]
# uygulama açılışını kes
# 10b) uygulamanın duvar saati (15 sn'de bir .clk yazar) maç saatini ezmesin
mc = re.search(r'setInterval\(\(\)=>\{const ([\w$])=([\w$]+)\.querySelector\("\.clk"\)', mod)
if mc: mod = mod[:mc.start()] + mc.group(0).replace('".clk"', '".clk-uygulama"') + mod[mc.end():]
# 11) Salon çizimi için Champion Battle'ın stadyum, LED pano, tribün sesi ve forma işlevleri (basketbol / voleybol aynı çizim diliyle)
W = r'[\w$]+'
sp = re.search(r'const (' + W + r')=\(\)=>new Proxy\(\{\},\{get:', mod); assert sp, 'stadyum başlangıcı bulunamadı'
se = re.search(r'const (' + W + r')="cbm4\.tribunSes"', mod); assert se and se.start() > sp.start(), 'stadyum sonu bulunamadı'
SEG = mod[sp.start():se.start()]
kc = re.search(r'(' + W + r')=-7,(' + W + r')=(' + W + r')\+7,(' + W + r')=(' + W + r')\+5\.6,(' + W + r')=-5\.6', SEG); assert kc, 'stadyum ölçüleri bulunamadı'
ZN, YN = kc.group(3), kc.group(5)
SEG = SEG[:kc.start()] + f'{kc.group(1)}=-__EX,{kc.group(2)}={ZN}+__EX,{kc.group(4)}={YN}+__EY,{kc.group(6)}=-__EY' + SEG[kc.end():]
SEG = SEG.replace('O("GOOOL!"', 'O(e.golYazi||"GOOOL!"', 1)
f_fl = re.search(r'function (' + W + r')\((' + W + r'),(' + W + r')\)\{const (' + W + r')=(' + W + r')\(\),(' + W + r')=\[\2\.renk1', SEG); assert f_fl, 'stadyum kurucusu'
f_vl = re.search(r'function (' + W + r')\(' + ','.join([W]*7) + r'\)\{const ' + W + r'=\(' + W + r',' + W + r',' + W + r'\)=>\{const ' + W + r'=' + W + r'\(', SEG); assert f_vl, 'tribün çizimi'
f_pl = re.search(r'function (' + W + r')\((' + W + r')\)\{return\{pool:', SEG); assert f_pl, 'pano havuzu'
f_hl = re.search(r'function (' + W + r')\((' + W + r'),(' + W + r'),(' + W + r')\)\{let (' + W + r')=\2\.cv\[\3\]', SEG); assert f_hl, 'pano tuvali'
f_yr = re.search(r'function (' + W + r')\((' + W + r'),(' + W + r'),(' + W + r')\)\{const (' + W + r')=\2\.cv\[\3\];if\(!\5\)return;', SEG); assert f_yr, 'pano çizimi'
f_ses = re.search(r'function (' + W + r')\(\)\{let (' + W + r')=null,(' + W + r')=null,(' + W + r')=null,(' + W + r')=null,', mod); assert f_ses, 'tribün sesi'
f_rk = re.search(r'function (' + W + r')\(\)\{const (' + W + r')=(' + W + r')=>\{for\(let', mod); assert f_rk, 'reklam havuzu'
it0 = mod.find(mi.group(0)); ih = mod[it0:it0 + 3000]
f_kit = re.search(r'const ' + W + r'=\[' + W + r',' + W + r'\],(' + W + r')=(' + W + r')\(' + W + r',' + W + r'\)', ih); assert f_kit, 'forma renkleri'
f_yz = re.search(r'color:\$\{(' + W + r')\(' + W + r'\[0\]\.shirt\)\}', ih); assert f_yz, 'yazı rengi'
SALON = (f"window.CBM.salon=({ZN},{YN},__EX,__EY)=>{{{SEG};return{{stadyum:{f_fl.group(1)},tribun:{f_vl.group(1)},havuz:{f_pl.group(1)},pano:{f_hl.group(1)},panoCiz:{f_yr.group(1)}}}}};"
         f"window.CBM.ses={f_ses.group(1)};window.CBM.reklam={f_rk.group(1)};window.CBM.kit={f_kit.group(2)};window.CBM.yazi={f_yz.group(1)};")
ms = list(re.finditer(r'([\w$]+)\.innerHTML=\'<div class="yukleniyor">', mod)); assert ms, 'açılış bulunamadı'
mod = mod[:ms[-1].start()] + f"window.CBM={{it:{mi.group(1)}}};" + SALON + "window.dispatchEvent(new Event('cbm'));"

out = src[:a] + '<script>window.__CBM_TEST=1</script><script type="module">' + mod + src[b:]
out = out.replace('<title>', '<title>Futbol Akışı · ', 1) if '<title>' in out[:5000] else out
e = out.rfind('</body>')
out = out[:e] + '<script src="salon-cbm.js"></script>\n<script src="izle-canlandir.js"></script>\n' + out[e:]
hedef = KOK / 'www' / 'km' / 'izle.html'
hedef.write_text(out, encoding='utf-8')
print('yazıldı:', hedef, len(out), 'bayt')
