import os,http.server,threading,random
from playwright.sync_api import sync_playwright
os.chdir('/tmp/mock')
Q=type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None});srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);port=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{port}/'
P=lambda *a:print(*a,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']);c=b.new_context();c.set_default_timeout(8000);errs=[]
    c.route('**/3d/**',lambda r:r.fulfill(status=200,content_type='text/html',body='<p>3d</p>'))
    def pg(u):
        g=c.new_page();g.on('pageerror',lambda e:errs.append(u+str(e)));g.goto(U+u);g.wait_for_timeout(300);return g
    ph=pg('index.html');P('phone waits:',ph.inner_text('h2'));t=pg('teach.html');P('teacher:',t.inner_text('.go')[:70]);t.click('[data-a=login]');t.wait_for_timeout(200);P('after login:',t.inner_text('.go'));s=pg('screen.html')
    P('connected',t.evaluate('__L.count'));t.click('[data-a=begin]');t.wait_for_timeout(200);P(ph.inner_text('h2'));t.click('[data-a=next]');t.click('[data-a=next]');ph.wait_for_timeout(200);ph.click('.op >> nth=2');ph.wait_for_timeout(200)
    P('teach',t.evaluate("JSON.stringify(__L.tally('q1',3))"),'screen',s.evaluate("JSON.stringify(__L.tally('q1',3))"))
    s.bring_to_front();s.keyboard.press('PageDown');ph.wait_for_timeout(200);P('closed on phone',ph.is_disabled('.op >> nth=0'));
    # a late vote is refused by the rules
    ph.evaluate("()=>__P.link.vote('q1',__P.cid,0)");ph.wait_for_timeout(150);P('late vote',ph.evaluate('JSON.stringify(self.__denied)'),t.evaluate("JSON.stringify(__L.tally('q1',3))"))
    # new lesson wipes, phone's old answer is not shown
    t.click('[data-a=begin]');t.click('[data-a=next]');t.click('[data-a=next]');ph.wait_for_timeout(300);P('new run',t.evaluate("JSON.stringify(__L.tally('q1',3))"),'marked on phone',ph.evaluate("document.querySelectorAll('.op.me').length"))
    ph.reload();ph.wait_for_timeout(400);P('phone after reload:',ph.inner_text('h1'));t.click('[data-a=home]');ph.wait_for_timeout(300);P(ph.inner_text('.toc h2 >> nth=0'))
    P('errors',errs);b.close()
