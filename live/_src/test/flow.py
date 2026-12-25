# תרחישים אמיתיים: הצבעה בטלפון, שליפת בוכנה באצבע, מצב בית, ושלושה חלונות נפרדים בדפדפן אחד
import builtins,os,http.server,threading,json
from playwright.sync_api import sync_playwright
os.chdir('/home/claude/live/web')
Q=type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None});srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);port=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{port}/'
os.makedirs('/tmp/f',exist_ok=True)
print=lambda *a:builtins.print(*a,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
    c=b.new_context(viewport={'width':1280,'height':720});errs=[];c.set_default_timeout(8000)
    c.route('**/3d/**',lambda r:r.fulfill(status=200,content_type='text/html',body='<p>3d</p>'))
    def pg(u,w=None,h=None):
        g=c.new_page();g.on('pageerror',lambda e:errs.append(u+' '+str(e)));
        if w:g.set_viewport_size({'width':w,'height':h})
        g.goto(U+u);g.wait_for_timeout(500);return g
    ph=pg('index.html',390,780);print('wait:',ph.inner_text('main')[:60].replace('\n',' | '))
    t=pg('teach.html');s=pg('screen.html')
    t.click('[data-a=begin]');t.wait_for_timeout(300);print('phone after begin:',ph.inner_text('main')[:20])
    t.click('[data-a=next]');t.click('[data-a=next]');ph.wait_for_timeout(300)
    ph.click('.op >> nth=1');ph.wait_for_timeout(250);print('teacher sees',t.evaluate("JSON.stringify(__L.tally('q1',3))"),'screen:',s.inner_text('.tick b')); print(ph.inner_text('.msg'))
    ph.click('.op >> nth=2');ph.wait_for_timeout(200);print('changed',t.evaluate("JSON.stringify(__L.tally('q1',3))"))
    t.click('[data-a=next]');ph.wait_for_timeout(200);print('closed, disabled:',ph.is_disabled('.op >> nth=0'));s.screenshot(path='/tmp/f/screen_q1.jpg',type='jpeg')
    # keyboard on the projector window moves everyone
    s.bring_to_front()
    s.keyboard.press('PageDown');ph.wait_for_timeout(1500);print('beat',t.evaluate('__L.state.b'),ph.inner_text('h1'))
    for _ in range(3): s.keyboard.press('PageDown')
    ph.wait_for_timeout(500);print('exp?',ph.inner_text('h1'))
    ph.bring_to_front()
    # drag the piston with a finger-like pointer: slow, then a flick
    def drag(ms):
        r=ph.evaluate("()=>{const c=document.querySelector('.pull canvas').getBoundingClientRect();return [c.left,c.top,c.width,c.height]}");k=(r[2]-16)/19.4;x0=r[0]+8+(10+2.3)*k;y=r[1]+r[3]/2;x1=x0+5.4*k;ph.mouse.move(x0,y);ph.mouse.down();n=max(2,int(ms/25))
        for i in range(1,n+1): ph.mouse.move(x0+(x1-x0)*i/n,y);ph.wait_for_timeout(ms/n)
        ph.mouse.up();ph.wait_for_timeout(1700)
    drag(5000);print(ph.inner_text('.msg'));ph.click('.rowb .btn');drag(60);print(ph.inner_text('.msg'));ph.screenshot(path='/tmp/f/ph_exp.jpg',type='jpeg');ph.click('.rowb .btn');ph.click('.rowb .btn >> nth=0');ph.wait_for_timeout(15000);print(ph.inner_text('.msg'))
    print('points on screen',s.evaluate('__L.points().length'),s.evaluate("document.querySelectorAll('#stage .pt').length"));t.click('[data-a=next]');t.click('[data-a=next]');s.wait_for_timeout(300);s.screenshot(path='/tmp/f/screen_exp.jpg',type='jpeg')
    # a wrong answer inside a derivation, then the reply
    t.evaluate("()=>__L.set({b:5,k:6})");ph.wait_for_timeout(300);ph.click('.askrow .op >> nth=0');t.click('[data-a=next]');ph.wait_for_timeout(700);print('reply:',ph.inner_text('.askrow .msg'));ph.screenshot(path='/tmp/f/ph_ask.jpg',type='jpeg')
    # quick round
    i=t.evaluate("()=>{const o=[...document.querySelectorAll('.jump option')].find(o=>/חמישה/.test(o.textContent));return +o.value}");t.evaluate(f"()=>__L.goto({i})");ph.wait_for_timeout(300)
    for j,a in enumerate([0,1,0,0,1]): ph.click(f'.tfr >> nth={j} >> button >> nth={a}')
    t.click('[data-a=next]');ph.wait_for_timeout(300);print('tf',t.evaluate("JSON.stringify(__L.tallyTF('tf',5))"));s.screenshot(path='/tmp/f/screen_tf.jpg',type='jpeg');t.screenshot(path='/tmp/f/teach.jpg',type='jpeg')
    # reload of the projector keeps its place
    s.reload();s.wait_for_timeout(600);print('after reload',s.evaluate('__L.state.b'),i)
    # home mode
    t.click('[data-a=home]');ph.wait_for_timeout(400);print('home:',ph.inner_text('.toc .rev') if ph.query_selector('.toc .rev') else 'no review');ph.screenshot(path='/tmp/f/ph_home.jpg',type='jpeg')
    ph.click('.toc .rev');ph.wait_for_timeout(300);n=0
    while ph.query_selector('.askrow') is None and n<20: ph.click('.hnav [data-a=next]');n+=1
    ph.click('.askrow .op >> nth=1');ph.wait_for_timeout(500);print('home answer:',ph.inner_text('.askrow .msg'));ph.screenshot(path='/tmp/f/ph_home2.jpg',type='jpeg')
    ph.click('.hnav [data-a=toc]');ph.click('text=פחמן דו-חמצני אמיתי');ph.wait_for_timeout(200);ph.click('.op >> nth=2');ph.wait_for_timeout(300);print('home q5:',ph.inner_text('.msg'));ph.click('.hnav [data-a=all]');ph.wait_for_timeout(600);ph.screenshot(path='/tmp/f/ph_home3.jpg',type='jpeg');ph.click('.hnav [data-a=toc]');ph.wait_for_timeout(200);print('review list',[e.inner_text().replace('\n',' ') for e in ph.query_selector_all('.toc .rev')])
    print('errors',errs);b.close()
