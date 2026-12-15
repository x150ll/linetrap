import base64,glob,json,os,shutil,hashlib
AR='U+0600-06FF,U+0750-077F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F'; LA='U+0000-00FF,U+2000-206F'
FACES=[('Alx','alexandria',w,s) for w in (400,600,800) for s in ('arabic','latin')]+[('Lal','lalezar',400,s) for s in ('arabic','latin')]
fpath=lambda pkg,w,s:glob.glob(f'fonts/*{pkg}*/package/files/{pkg}-{s}-{w}-normal.woff2')[0]
b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
def fonts(url):
    return ''.join(f"@font-face{{font-family:'{f}';font-weight:{w};font-display:swap;src:url({url(p,w,s)}) format('woff2');unicode-range:{AR if s=='arabic' else LA}}}\n" for f,p,w,s in FACES)
read=lambda f:open('src/'+f).read()
KEYS={'sfx':'pop1 pop2 pop3 loop clink big spark huge hurt die cut pearl level fuse riser bossdrop bossdie firework wave freeze pulse zap ui tab buy ach alert error enter record heal item coins vortex shot'.split(),'music':'menu dive rush boss'.split()}
pack=lambda d:json.dumps({k:b64(f'audio/{d}/{k}.mp3') for k in KEYS[d]})
code=''.join(read(f) for f in ['meta.js','content.js','audio.js','game.js','ui.js'])
wrap=lambda pre:"(()=>{\n'use strict';\n"+pre+code+"})();\n"
TITLE='Line Trap'
DESC='ارسم بإصبعك حلقة من الضوء، وفجّر كائنات الأعماق، واجمع القوى، واهزم الزعماء. لعبة عربية مجانية تعمل في المتصفح وبلا إنترنت.'
META=('<title>'+TITLE+'</title>\n<meta name="claude:search" content="لعبة أركيد عربية في أعماق البحر. ترسم بإصبعك حلقة ضوئية حول الكائنات لتنفجر، مع زعماء وقوى تندمج وشجرة مهارات وإنجازات وملف شخصي.">\n'
 '<meta name="claude:viewport-fit-sides" content="cover">\n')
body=read('body.html')
# 1) single file (preview)
single=wrap(f"const PWA=false, SFXKEYS=null;\nconst SFX={pack('sfx')};\nconst MUSIC={pack('music')};\n")
open('page.html','w').write(META+'<style>\n'+fonts(lambda p,w,s:'data:font/woff2;base64,'+b64(fpath(p,w,s)))+read('style.css')+'</style>\n'+body+'<script>\n'+single+'</script>\n')
# 2) hosted build for Cloudflare Pages
D='dist'; shutil.rmtree(D,ignore_errors=True)
for d in ('audio/sfx','audio/music','fonts','icons'): os.makedirs(f'{D}/{d}')
for d in KEYS:
    for k in KEYS[d]: shutil.copy(f'audio/{d}/{k}.mp3',f'{D}/audio/{d}/{k}.mp3')
for f,p,w,s in FACES: shutil.copy(fpath(p,w,s),f'{D}/fonts/{p}-{s}-{w}.woff2')
for f in glob.glob('static/*'):
    shutil.copy(f,f'{D}/og.jpg' if f.endswith('og.jpg') else f'{D}/icons/'+os.path.basename(f))
open(f'{D}/style.css','w').write(fonts(lambda p,w,s:f'fonts/{p}-{s}-{w}.woff2')+read('style.css'))
open(f'{D}/game.js','w').write(wrap(f"const PWA=true, SFX=null, MUSIC=null, SFXKEYS={json.dumps(KEYS['sfx'])};\n"))
SITE='https://linetrap.pages.dev'
head=f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{TITLE}</title>
<meta name="description" content="{DESC}">
<link rel="canonical" href="{SITE}/">
<meta name="theme-color" content="#03131a">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{TITLE}">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{SITE}/">
<meta property="og:locale" content="ar_AR">
<meta property="og:image" content="{SITE}/og.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="حلقة ضوئية تحيط بكائنات بحرية متوهجة">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{TITLE}">
<meta name="twitter:description" content="{DESC}">
<meta name="twitter:image" content="{SITE}/og.jpg">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" sizes="32x32" href="icons/icon-32.png">
<link rel="apple-touch-icon" href="icons/apple-touch.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="{TITLE}">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="stylesheet" href="style.css">
</head>
<body>
'''
tail='''<script src="game.js"></script>
<script>if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));</script>
</body>
</html>
'''
open(f'{D}/index.html','w').write(head+body+tail)
json.dump({"id":"/","name":TITLE,"short_name":TITLE,"description":DESC,"lang":"ar","dir":"rtl","start_url":"/","scope":"/","display":"fullscreen","display_override":["fullscreen","standalone"],"orientation":"any",
 "background_color":"#03131a","theme_color":"#03131a","categories":["games"],
 "icons":[{"src":"icons/icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icons/icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icons/maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},
 open(f'{D}/manifest.webmanifest','w'),ensure_ascii=False,indent=1)
files=sorted(os.path.relpath(os.path.join(r,f),D).replace(os.sep,'/') for r,_,fs in os.walk(D) for f in fs if f!='og.jpg')
h=hashlib.sha256()
for f in files: h.update(open(f'{D}/{f}','rb').read())
ver=h.hexdigest()[:12]
assets=['./' if f=='index.html' else f for f in files]
open(f'{D}/sw.js','w').write(f'''const CACHE='linetrap-{ver}', ASSETS={json.dumps(assets)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{{cache:'reload'}})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('linetrap-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{{const r=e.request; if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.match(r,{{ignoreSearch:true}}).then(hit=>hit||fetch(r).catch(()=>r.mode==='navigate'?caches.match('./'):Response.error())))}});
''')
open(f'{D}/_headers','w').write('/sw.js\n  Cache-Control: no-cache\n/manifest.webmanifest\n  Content-Type: application/manifest+json\n')
print('built',ver,len(assets),'assets')
