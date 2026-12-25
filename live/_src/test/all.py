import sys,os,http.server,threading
from playwright.sync_api import sync_playwright
os.chdir('/home/claude/live/web')
Q=type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None});srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);port=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start()
out=sys.argv[1];os.makedirs(out,exist_ok=True);only=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else None
BAD=r'''()=>{const o=[];const st=document.querySelector('#stage'),R=st.getBoundingClientRect();
for(const e of st.querySelectorAll('main *')){if(e.closest('.katex,svg,iframe'))continue;const r=e.getBoundingClientRect();if(!r.width)continue;if(r.right>R.right+1||r.left<R.left-1)o.push('X '+e.className+' '+e.textContent.slice(0,30));if(r.bottom>R.bottom+1&&!e.closest('.lines'))o.push('Y '+e.className+' '+Math.round(r.bottom-R.bottom)+' '+e.textContent.slice(0,30))}
for(const root of [st,document.querySelector('#phone')])for(const e of root.querySelectorAll('.math,.dm,.op>span,.why,.vq')){if(e.scrollWidth>e.clientWidth+2&&e.clientWidth)o.push('CUT '+(e.scrollWidth-e.clientWidth)+' '+(root===st?'stage ':'phone ')+e.textContent.slice(0,36))}
const L=st.querySelector('.lines');if(L){const last=L.querySelector('.row:last-child');if(last){const a=last.getBoundingClientRect(),b=L.getBoundingClientRect();if(a.top<b.top-2||a.bottom>b.bottom+2)o.push('LASTROW hidden '+Math.round(b.top-a.top)+' '+Math.round(a.bottom-b.bottom))}}
return [...new Set(o)]}'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    g=b.new_context(viewport={'width':1600,'height':862}).new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto(f'http://127.0.0.1:{port}/demo.html');g.wait_for_timeout(900);n=30;tot=0
    for i in range(n):
        if only and i not in only: continue
        g.evaluate(f"()=>__L.set({{b:{i},k:0}})");k=0
        while True:
            g.wait_for_timeout(620);r=g.evaluate(BAD)
            if r: print(i,k,r); tot+=len(r)
            g.screenshot(path=f'{out}/{i:02d}_{k:02d}.jpg',type='jpeg',quality=70)
            nk=g.evaluate("()=>{const s=__L.state;const b=s.b;__L.move(1);const t=__L.state;return t.b===b&&t.k>s.k?t.k:-1}")
            if nk<0: break
            k=nk
    print('flags',tot,'errors',errs[:5]);b.close()
