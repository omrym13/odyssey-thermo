#!/bin/bash
# בונה את web/ : טלפון (index), מקרן (screen), שליטה (teach), הדגמה (demo)
set -e
cd "$(dirname "$0")"; rm -rf web; mkdir -p web/3d web/fonts
npx esbuild src/main-phone.js src/main-screen.js src/main-teach.js src/main-demo.js --bundle --format=esm --splitting --minify --target=safari15,chrome100 --outdir=web --entry-names=[name] --chunk-names=c/[name]-[hash] --log-level=warning --external:*.woff2
cp node_modules/@fontsource-variable/heebo/files/heebo-{hebrew,latin}-wght-normal.woff2 web/fonts/
for f in Main-Regular Main-Bold Main-Italic Main-BoldItalic Math-Italic Math-BoldItalic Size1-Regular Size2-Regular Size3-Regular Size4-Regular AMS-Regular; do cp node_modules/katex/dist/fonts/KaTeX_$f.woff2 web/fonts/; done
python3 - <<'P'
import re
k=open('node_modules/katex/dist/katex.min.css').read()
def face(m):
    u=re.search(r'fonts/(KaTeX_[\w-]+)\.woff2',m.group(0))
    if not u or u.group(1).split('_')[1] not in {'Main-Regular','Main-Bold','Main-Italic','Main-BoldItalic','Math-Italic','Math-BoldItalic','Size1-Regular','Size2-Regular','Size3-Regular','Size4-Regular','AMS-Regular'}: return ''
    return re.sub(r'src:[^}]*',f'src:url(fonts/{u.group(1)}.woff2) format("woff2")',m.group(0))
k=re.sub(r'@font-face\{[^}]*\}',face,k)
heb='@font-face{font-family:"Heebo Variable";font-weight:100 900;font-display:swap;src:url(fonts/heebo-hebrew-wght-normal.woff2) format("woff2");unicode-range:U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F}@font-face{font-family:"Heebo Variable";font-weight:100 900;font-display:swap;src:url(fonts/heebo-latin-wght-normal.woff2) format("woff2")}'
open('web/app.css','w').write(heb+k+open('src/app.css').read())
T='<!DOCTYPE html>\n<html lang="he" dir="rtl">\n<head>\n<meta charset="utf-8">\n<title>%s</title>\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<meta name="robots" content="noindex">\n<link rel="stylesheet" href="app.css">\n%s</head>\n<body>\n%s\n<script type="module" src="%s"></script>\n</body>\n</html>\n'
import hashlib,glob
V=hashlib.sha1(b''.join(open(f,'rb').read() for f in sorted(glob.glob('web/main-*.js'))+['web/app.css'])).hexdigest()[:8]
w=lambda f,*a:open('web/'+f,'w').write((T%a).replace('.js"></script>','.js?v='+V+'"></script>').replace('href="app.css"','href="app.css?v='+V+'"'))
w('index.html','השיעור החי: תרמודינמיקה','<style>html,body{height:100%}</style>\n','<div id="phone" style="min-height:100%"></div>','main-phone.js')
w('screen.html','מקרן: תרמודינמיקה','<style>body{background:#0F2E4C;min-height:100vh;display:grid;place-items:center;overflow:hidden}#stage{width:min(100vw,177.78vh)}</style>\n','<div id="stage"></div>','main-screen.js')
w('teach.html','שליטה: תרמודינמיקה','','<div id="teach"></div>','main-teach.js')
w('demo.html','השיעור החי','''<style>.dw{max-width:1560px;margin:auto;padding:16px}.dw>h1{font-size:clamp(24px,3vw,34px);font-weight:800;color:var(--navy);line-height:1.15}.dw>p{color:var(--mute);max-width:80ch;margin:4px 0 14px}.dt{display:grid;grid-template-columns:minmax(0,1fr) 372px;gap:18px;align-items:start}#stage{border-radius:14px;box-shadow:0 0 0 2px var(--line)}.fr{border:9px solid #14212E;border-radius:34px;height:690px;overflow:auto;background:var(--cream);overscroll-behavior:contain}.lb0{font-weight:700;color:var(--tealD);font-size:15px;margin:0 4px 6px}.dw .teach{padding:0;margin-top:6px}.dw #teach .mini{display:none}.dw .teach .big{margin:0;position:sticky;bottom:10px;z-index:7}.dw .teach>div:first-child{align-self:end;position:sticky;bottom:10px;z-index:7}@media(max-width:1000px){.dt{grid-template-columns:minmax(0,1fr)}.fr{max-width:372px;margin:auto;width:100%}}</style>\n''','''<div class="dw"><h1>השיעור החי: אדיאבטי הפיך</h1><p>שלושת המסכים יחד. לוחצים ״הבא״ כאן למטה, והמקרן והטלפון מתקדמים. ענו בטלפון בעצמכם; לצדכם עונה כיתה מדומה של שלושים.</p><div class="dt"><div><div class="lb0">המקרן</div><div id="stage"></div></div><div><div class="lb0">הטלפון של תלמיד</div><div class="fr" id="phone"></div></div></div><div class="lb0" style="margin-top:18px">המסך שלך</div><div id="teach"></div></div>''','main-demo.js')
# 3D: the teaser, plus one bare scene that the lesson drives
a=open('../three/site/app.js').read()
a=a.replace("function setHint() { hint.textContent = cur.hint(); }","const BARE = document.body.classList.contains('bare');\nfunction setHint() { hint.textContent = BARE ? '' : cur.hint(); }")
a=a.replace("if (!fresh) cur.reset(); play(cur); setHint();","if (!fresh) cur.reset(); if (!BARE) play(cur); setHint();")
a=a.replace("show(location.hash.slice(1) || 'lab'); $('#load').remove();","show(BARE ? 'lab' : location.hash.slice(1) || 'lab'); $('#load').remove(); if (BARE) bare();")
assert a.count('BARE')==5,a.count('BARE')
a=a.replace("const k = Math.max(1, this.fit / this.camera.aspect);","const k = Math.max(BARE ? 1.13 : 1, this.fit / this.camera.aspect);").replace("super([0, 4.2, 11.4], [0, 2.2, 0], 1.42);","super(BARE ? [0, 4.6, 11.4] : [0, 4.2, 11.4], [0, BARE ? 2.62 : 2.2, 0], 1.42);")
assert a.count('BARE')==8,a.count('BARE')
a=a.replace("const BARE = document.body.classList.contains('bare');\n","").replace("/* ---------- small helpers ---------- */","const BARE = document.body.classList.contains('bare');\n\n/* ---------- small helpers ---------- */")
a+='''
/* the lesson moves this scene: 0 start, 1 slow piston up, 2 release, 3 gauge shown, 4 work columns */
function bare() {
  const vol = $('#vol'), rel = $('#rel');
  const to = (f, now) => { const S = cur.slow; if (f === 0) cur.reset(); if (f >= 1) { cur.goal = V1; if (now && f >= 1) S.V = V1; } if (f >= 2) { if (!cur.fx) cur.fx = {t: now ? 9 : 0}; } if (f < 2) { cur.fx = null; cur.fast.V = V0; cur.fast.T = T0; cur.pinK = 0; } cur.show = f >= 3; cur.cols.forEach(c => { c.go = f >= 4; if (f < 4) c.k = 0; }); if (vol) vol.value = cur.goal; if (/stage/.test(location.search)) document.body.classList.toggle('touch', f < 3); };
  addEventListener('message', e => { if (e.source === parent && e.data && Number.isInteger(e.data.lab)) to(e.data.lab, e.data.instant); });
  if (vol) { vol.oninput = () => { cur.goal = +vol.value; }; cur.onGoal = () => { vol.value = cur.goal; }; 
    // one button, two jobs: release the right-hand piston, then put both back so it can be done again
    const again = () => { cur.goal = V0; cur.slow.V = cur.fast.V = V0; cur.slow.T = cur.fast.T = T0; cur.fx = null; cur.pour = cur.pinK = 0; vol.value = V0; };
    rel.onclick = () => cur.fx ? again() : cur.release();
    const tick = () => { const t = cur.fx ? 'להחזיר להתחלה' : 'לשחרר בבת אחת'; if (rel.textContent !== t) rel.textContent = t; requestAnimationFrame(tick); }; tick();
    if (parent !== self) addEventListener('pointerup', () => setTimeout(() => { document.activeElement?.blur?.(); parent.focus(); }, 0)); // the arrow keys stay with the lesson
  }
  parent.postMessage('lab-ready', '*');
}
'''
open('web/3d/app.js','w').write(a)
i=open('../three/site/index.html').read().replace('https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;800&display=swap','../app.css').replace('font:16px/1.6 Heebo,','font:16px/1.6 "Heebo Variable",Heebo,')
i=i.replace('<title>אדיאבטי בתלת-ממד</title>','<title>שלוש סצנות בתלת-ממד</title>').replace('<p class="foot">טעימה לבחירת כיוון, לא הסימולציה המלאה. כל המספרים','<p class="foot">כל המספרים')
open('web/3d/index.html','w').write(i)
st=re.search(r'#stage\{.*?</style>',i,re.S).group(0)
open('web/3d/lab.html','w').write('''<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><title>שתי בוכנות</title><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="../app.css">
<style>html,body{height:100%;background:#0B1D30;overflow:hidden}body{display:grid;grid-template-rows:minmax(0,1fr) auto}bdi,.m{direction:ltr;unicode-bidi:isolate;white-space:nowrap}
'''+st.replace('</style>','')+'''
#stage{height:auto!important;border-radius:0}.lb{font-size:clamp(12px,1.75vw,24px)}.lb.big{font-size:clamp(15px,2.5vw,34px)}.lb small{font-size:clamp(11px,1.3vw,17px)}
.ct{display:none;padding:8px 12px 10px;gap:10px;align-items:center;color:#fff;background:#0F2E4C;font-size:15px}.ct{direction:ltr}.touch .ct{display:flex}.ct label{flex:1;display:grid;text-align:center;direction:rtl}.ct input{direction:ltr;width:100%;min-height:30px;accent-color:#D9A441}.ct button{flex:none;width:44%;font:inherit;direction:rtl;min-height:46px;border:0;border-radius:11px;background:#D9A441;color:#0F2E4C;font-weight:800;padding:6px 14px}@media(min-width:700px){.ct{padding-inline:22vw;font-size:clamp(15px,1.7vw,26px)}}</style></head>
<body class="bare"><div id="stage"><div id="load">טוען את הסצנה…</div><div id="labs" aria-hidden="true"></div><div id="hint"></div></div><section id="panel" hidden></section>
<div class="ct"><label>להוריד חול לאט<input type="range" id="vol" min="10" max="15" step="0.05" value="10"></label><button id="rel">לשחרר בבת אחת</button></div>
<script>if(/touch/.test(location.search))document.body.classList.add('touch')</script><script type="module" src="app.js"></script></body></html>''')
P
cp ../three/site/three-bundle.js web/3d/
du -sh web; ls -la web web/c | awk '{print $5,$9}'
