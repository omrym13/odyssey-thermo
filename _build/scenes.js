/* ============================================================
   סצנות חיות: לכל נושא ציור קטן, נע, ונאמן לפיזיקה שלו.
   כלל: אין עברית בתוך הקנבס (רק סימנים מתמטיים, משמאל לימין).
   תנועה רק כשהאריח על המסך; מי שביקש "פחות תנועה" מקבל תמונה עומדת.
   ============================================================ */
const K={ink:"#1F4E79",green:"#2A9D8F",gold:"#D9A441",hot:"#D8572A",cold:"#3B7FB6",soft:"#8FA3BD"};
const TAU=Math.PI*2;
function rng(seed){ return ()=>{ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const lerp=(a,b,x)=>a+(b-a)*x;
function mixc(a,b,x){ const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)), A=p(a), B=p(b); return `rgb(${A.map((v,i)=>Math.round(lerp(v,B[i],x))).join(",")})`; }
function mtext(g,s,x,y,col,size,align){ g.font=`italic 600 ${size||12}px "STIX Two Math","Cambria Math",Georgia,serif`; g.fillStyle=col; g.textAlign=align||"center"; g.textBaseline="middle"; g.fillText(s,x,y); }
function axes(g,x0,y0,x1,y1,col){ g.strokeStyle=col; g.lineWidth=1.4; g.beginPath(); g.moveTo(x0,y1); g.lineTo(x0,y0); g.lineTo(x1,y0); g.stroke();
  g.beginPath(); g.moveTo(x0-3,y1+5); g.lineTo(x0,y1); g.lineTo(x0+3,y1+5); g.moveTo(x1-5,y0-3); g.lineTo(x1,y0); g.lineTo(x1-5,y0+3); g.stroke(); }

/* הסרט: חלקיקים חופשיים בקופסה. המסלולים מחושבים פעם אחת, כך שהקרנה אחורה היא בדיוק אותה תנועה בזמן הפוך */
function filmInit(st,n,N,seed){ const r=rng(seed); st.n=n; st.N=N; st.f=new Float32Array((N+1)*n*2);
  const p=Array.from({length:n},()=>({x:.03+r()*.2,y:.06+r()*.88,vx:(r()-.22)*(3.3/N),vy:(r()-.5)*(3.6/N)}));
  for(let k=0;k<=N;k++){ p.forEach((q,i)=>{ st.f[(k*n+i)*2]=q.x; st.f[(k*n+i)*2+1]=q.y; q.x+=q.vx; q.y+=q.vy;
    if(q.x<0||q.x>1){q.vx*=-1; q.x=Math.min(1,Math.max(0,q.x));} if(q.y<0||q.y>1){q.vy*=-1; q.y=Math.min(1,Math.max(0,q.y));} }); } }
function filmDraw(g,W,H,st,u,fwd){
  const band=Math.min(H*.13,26), hw=Math.max(7,band*.5), gap=Math.max(15,hw*2);
  g.fillStyle="#0B1B2D"; g.fillRect(0,0,W,band); g.fillRect(0,H-band,W,band);
  g.fillStyle="#3A5676"; for(let x=gap*.4;x<W-hw;x+=gap){ g.fillRect(x,band*.28,hw,band*.44); g.fillRect(x,H-band*.72,hw,band*.44); }
  const fr=u*st.N, k=Math.min(st.N-1,Math.floor(fr)), a=fr-k, n=st.n;
  const bx=W*.05, by=band+7, bw=W*.80, bh=H-2*band-14, rad=Math.max(1.5,Math.min(3.2,H/60));
  g.strokeStyle="rgba(246,231,193,.55)"; g.lineWidth=1.4; g.strokeRect(bx,by,bw,bh);
  const cells=new Array(18).fill(0);
  for(let i=0;i<n;i++){ const x=lerp(st.f[(k*n+i)*2],st.f[((k+1)*n+i)*2],a), y=lerp(st.f[(k*n+i)*2+1],st.f[((k+1)*n+i)*2+1],a);
    cells[Math.min(5,Math.floor(x*6))+6*Math.min(2,Math.floor(y*3))]++;
    g.beginPath(); g.arc(bx+4+x*(bw-8),by+4+y*(bh-8),rad,0,TAU); g.fillStyle=i%5?"#F6E7C1":K.gold; g.fill(); }
  let S=0; for(const c of cells) if(c){ const p=c/n; S-=p*Math.log(p); } S/=Math.log(18);       /* אנטרופיה גסה: 18 תאים */
  const gx=bx+bw+(W-bx-bw)/2, g0=by+bh, gh=bh-18, gw=Math.max(10,Math.min(18,W*.03));
  g.fillStyle="rgba(246,231,193,.18)"; g.fillRect(gx-gw/2,g0-gh,gw,gh); g.fillStyle=fwd?K.gold:K.hot; g.fillRect(gx-gw/2,g0-gh*S,gw,gh*S);
  mtext(g,"S",gx,by+2,"#F6E7C1",Math.max(13,Math.min(18,H/14)));
  const ix=bx+13, iy=by+13; g.fillStyle=fwd?K.gold:K.hot; const tri=(x,d)=>{ g.beginPath(); g.moveTo(x-d*4,iy-5); g.lineTo(x+d*4,iy); g.lineTo(x-d*4,iy+5); g.closePath(); g.fill(); };
  if(fwd) tri(ix,1); else { tri(ix,-1); tri(ix+9,-1); }
}
const SCENES={
/* 0 — פונקציית מצב: שני מסלולים שונים בין אותן שתי נקודות על מפת גובה */
0:{bg:"#EEF2FA", poster:2.2, cap:"שתי דרכים, אותו הפרש גובה",
 draw(g,W,H,t){
  const cx=W*.54, cy=H*.52, R=Math.min(W,H)*.5;
  for(let k=1;k<=5;k++){ g.beginPath();
    for(let i=0;i<=72;i++){ const a=i/72*TAU, r=R*k/5*(1+.16*Math.sin(2*a+.6)+.09*Math.sin(3*a+k));
      const x=cx+r*1.35*Math.cos(a), y=cy+r*.82*Math.sin(a); i?g.lineTo(x,y):g.moveTo(x,y); }
    g.closePath(); g.lineWidth=1.3; g.strokeStyle=`rgba(31,78,121,${.10+.06*(5-k)})`; g.stroke(); }
  const A=[W*.13,H*.78], B=[W*.87,H*.25], C1=[W*.22,H*-.02], C2=[W*.80,H*1.04];
  const q=(C,u)=>[(1-u)*(1-u)*A[0]+2*u*(1-u)*C[0]+u*u*B[0],(1-u)*(1-u)*A[1]+2*u*(1-u)*C[1]+u*u*B[1]];
  const path=(C,u1,col,dash)=>{ g.beginPath(); for(let i=0;i<=40;i++){ const p=q(C,i/40*u1); i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]); } g.setLineDash(dash||[]); g.strokeStyle=col; g.stroke(); g.setLineDash([]); };
  const tt=t%8, u1=ease(tt/3), u2=ease((tt-3.6)/3);
  g.lineWidth=1.2; path(C1,1,"rgba(31,78,121,.28)",[3,4]); path(C2,1,"rgba(31,78,121,.28)",[3,4]);
  g.lineWidth=2.6; g.lineCap="round"; if(u1>0) path(C1,u1,K.green); if(u2>0) path(C2,u2,K.gold);
  const d=tt<3.6?q(C1,u1):q(C2,u2), col=tt<3.6?K.green:K.gold;
  const arrive=(tt>3&&tt<3.6)?(tt-3)/.6:(tt>6.6?Math.min(1,(tt-6.6)/.6):0);
  if(arrive>0){ g.beginPath(); g.arc(B[0],B[1],5+arrive*12,0,TAU); g.strokeStyle=`rgba(217,164,65,${1-arrive})`; g.lineWidth=2; g.stroke(); }
  for(const [P,s,dx,dy] of [[A,"A",-1,12],[B,"B",1,-12]]){ g.beginPath(); g.arc(P[0],P[1],4.5,0,TAU); g.fillStyle=K.ink; g.fill(); mtext(g,s,P[0]+dx*2,P[1]+dy,K.ink,12); }
  g.beginPath(); g.arc(d[0],d[1],5.5,0,TAU); g.fillStyle=col; g.fill(); g.lineWidth=2; g.strokeStyle="#fff"; g.stroke();
 }},
/* 1 — עבודה: בוכנה ומשקולת, גז שנדחס ומתפשט */
1:{bg:"#E4ECF5", poster:1.2, cap:"הבוכנה זזה, ונעשית עבודה",
 init(st){ const r=rng(11); st.p=Array.from({length:26},()=>({u:r(),v:r(),du:(r()-.5)*.9,dv:(r()-.5)*.9})); },
 draw(g,W,H,t,dt,st){
  const x0=W*.30, x1=W*.70, yb=H*.90, s=(1+Math.sin(t*.9))/2, yp=lerp(H*.34,H*.60,ease(s));
  g.fillStyle=mixc("#CFE0F2","#F3C9B5",ease(s)); g.fillRect(x0,yp,x1-x0,yb-yp);
  for(const p of st.p){ p.u+=p.du*dt; p.v+=p.dv*dt; if(p.u<0||p.u>1){p.du*=-1; p.u=Math.min(1,Math.max(0,p.u));} if(p.v<0||p.v>1){p.dv*=-1; p.v=Math.min(1,Math.max(0,p.v));}
    g.beginPath(); g.arc(lerp(x0+5,x1-5,p.u), lerp(yp+9,yb-5,p.v), 2.6,0,TAU); g.fillStyle=K.ink; g.fill(); }
  g.strokeStyle=K.ink; g.lineWidth=3; g.lineJoin="round"; g.beginPath(); g.moveTo(x0,H*.16); g.lineTo(x0,yb); g.lineTo(x1,yb); g.lineTo(x1,H*.16); g.stroke();
  g.fillStyle=K.ink; g.fillRect(x0+2,yp-7,x1-x0-4,9); g.fillRect((x0+x1)/2-2.5,yp-26,5,20);
  const ww=(x1-x0)*.42; g.fillStyle=K.gold; g.fillRect((x0+x1)/2-ww/2,yp-40,ww,15); g.strokeStyle="#7A5810"; g.lineWidth=1; g.strokeRect((x0+x1)/2-ww/2,yp-40,ww,15);
  const ax=W*.84, down=Math.cos(t*.9)>0; g.strokeStyle=down?K.hot:K.cold; g.fillStyle=g.strokeStyle; g.lineWidth=2.2; g.beginPath(); g.moveTo(ax,H*.42); g.lineTo(ax,H*.72); g.stroke();
  const ty=down?H*.72:H*.42, dir=down?1:-1; g.beginPath(); g.moveTo(ax-5,ty-dir*7); g.lineTo(ax,ty); g.lineTo(ax+5,ty-dir*7); g.closePath(); g.fill();
  mtext(g,"W",ax,H*.30,K.ink,14);
 }},
/* 2 — משוואות מצב: איזותרמות ואן דר ואלס שמתקררות אל מתחת לנקודה הקריטית */
2:{bg:"#E2F3F0", poster:3.5, cap:"מגז אידיאלי לגז אמיתי",
 draw(g,W,H,t){
  const x0=W*.13, y0=H*.86, x1=W*.93, y1=H*.12, base=lerp(.84,1.08,(1+Math.sin(t*.55))/2);
  axes(g,x0,y0,x1,y1,K.ink); mtext(g,"p",x0-9,y1+8,K.ink,13); mtext(g,"V",x1-4,y0+11,K.ink,13); g.strokeStyle=K.ink; g.lineWidth=1.2; g.beginPath(); g.moveTo(x1-8,y0+4.5); g.lineTo(x1,y0+4.5); g.stroke();
  g.save(); g.beginPath(); g.rect(x0+1,y1,x1-x0,y0-y1-1); g.clip();
  for(let i=0;i<4;i++){ const T=base+i*.11; g.beginPath(); let first=true;
    for(let k=0;k<=90;k++){ const v=lerp(.47,3.3,k/90), p=8*T/(3*v-1)-3/(v*v), x=lerp(x0,x1,(v-.4)/2.9), y=lerp(y0,y1,p/2.1); first?g.moveTo(x,y):g.lineTo(x,y); first=false; }
    g.lineWidth=i===1?2.8:1.8; g.strokeStyle=mixc(K.cold,K.hot,i/3); g.stroke(); }
  g.restore();
  const xc=lerp(x0,x1,(1-.4)/2.9), yc=lerp(y0,y1,1/2.1); g.beginPath(); g.arc(xc,yc,3.6,0,TAU); g.fillStyle=K.ink; g.fill();
 }},
/* 3 — החוק הראשון: הניסוי של ג׳ול. המשקולת יורדת, הכף מסתובבת, המים מתחממים */
3:{bg:"#FBF1DA", poster:3.4, cap:"המשקולת יורדת, המים מתחממים",
 draw(g,W,H,t){
  const tt=t%7, pr=ease(tt/5.2), fade=tt>6.2?1-(tt-6.2)/.8:1;
  const px=W*.17, py=H*.17, sx=W*.60, wy=lerp(H*.30,H*.74,pr);
  g.globalAlpha=Math.max(.15,fade);
  g.strokeStyle=K.ink; g.lineWidth=1.6; g.beginPath(); g.moveTo(px,wy); g.lineTo(px,py); g.lineTo(sx,py); g.lineTo(sx,H*.70); g.stroke();
  g.beginPath(); g.arc(px,py,6,0,TAU); g.fillStyle="#fff"; g.fill(); g.stroke(); g.beginPath(); g.arc(sx,py,4,0,TAU); g.fill(); g.stroke();
  g.fillStyle=K.gold; g.fillRect(px-11,wy,22,17); g.strokeStyle="#7A5810"; g.lineWidth=1; g.strokeRect(px-11,wy,22,17);
  const tx0=W*.38, tx1=W*.82, ty0=H*.44, ty1=H*.90;
  g.fillStyle=mixc("#BBD8F0","#F2B8A0",pr); g.fillRect(tx0,ty0+6,tx1-tx0,ty1-ty0-6);
  const ang=pr*TAU*3.5, L=(tx1-tx0)*.30, cyp=H*.70;
  g.strokeStyle=K.ink; g.lineWidth=3.2; g.lineCap="round"; for(const a of [ang,ang+Math.PI/2]){ const c=Math.cos(a)*L; g.beginPath(); g.moveTo(sx-c,cyp-7); g.lineTo(sx-c,cyp+7); g.moveTo(sx-c,cyp); g.lineTo(sx+c,cyp); g.moveTo(sx+c,cyp-7); g.lineTo(sx+c,cyp+7); g.stroke(); }
  g.lineWidth=3; g.lineJoin="round"; g.beginPath(); g.moveTo(tx0,ty0); g.lineTo(tx0,ty1); g.lineTo(tx1,ty1); g.lineTo(tx1,ty0); g.stroke();
  const mx=W*.92, m0=H*.22, m1=H*.82, lvl=lerp(m1-8,m0+8,.18+.62*pr);
  g.lineWidth=7; g.strokeStyle="#fff"; g.beginPath(); g.moveTo(mx,m0); g.lineTo(mx,m1); g.stroke();
  g.lineWidth=3.4; g.strokeStyle=K.hot; g.beginPath(); g.moveTo(mx,lvl); g.lineTo(mx,m1); g.stroke();
  g.beginPath(); g.arc(mx,m1+3,6.5,0,TAU); g.fillStyle=K.hot; g.fill(); mtext(g,"T",mx,m0-9,K.ink,13);
  g.globalAlpha=1;
 }},
/* 4 — תרמוכימיה: תגובה אקסותרמית, והגדלים "נפלטים" החוצה */
4:{bg:"#FBE9E2", poster:3.3, cap:"תגובה פולטת חום",
 draw(g,W,H,t){
  const cx=W*.5, cy=H*.54, tt=t%5.4, ap=ease(tt/1.1), after=tt-1.1, S=Math.min(W,H);
  g.setLineDash([2,5]); g.lineWidth=1; g.strokeStyle="rgba(216,87,42,.22)"; for(const r of [.2,.36,.52]){ g.beginPath(); g.arc(cx,cy,S*r,0,TAU); g.stroke(); } g.setLineDash([]);
  if(after>0){ for(let k=0;k<3;k++){ const a=(after-k*.5)/2.6; if(a>0&&a<1){ g.beginPath(); g.arc(cx,cy,10+a*S*.62,0,TAU); g.strokeStyle=`rgba(216,87,42,${.5*(1-a)})`; g.lineWidth=2.4; g.stroke(); } }
    const gl=g.createRadialGradient(cx,cy,2,cx,cy,S*.34); const al=Math.max(0,.55*(1-after/3.2)); gl.addColorStop(0,`rgba(217,164,65,${al})`); gl.addColorStop(1,"rgba(217,164,65,0)"); g.fillStyle=gl; g.fillRect(0,0,W,H);
    const sym=["Q","ΔH","ΔU","ΔS","ΔG","Q"], a=after/3.6;
    if(a<1) sym.forEach((s,i)=>{ const th=-Math.PI/2+i/6*TAU+.35, r=20+ease(a)*S*(.30+.05*(i%3)); mtext(g,s,cx+Math.cos(th)*r*1.25,cy+Math.sin(th)*r*.92,`rgba(122,36,10,${1-a*a})`,13+2*(i%2)); });
  }
  const d=lerp(W*.32,9,ap), ball=(x,r,c)=>{ g.beginPath(); g.arc(x,cy,r,0,TAU); g.fillStyle=c; g.fill(); g.lineWidth=2; g.strokeStyle="#fff"; g.stroke(); };
  if(after<=0){ ball(cx-d,12,K.cold); ball(cx+d,9,K.green); }
  else { ball(cx-8,12,K.hot); ball(cx+9,9,"#B8431C"); }
 }},
/* 5 — תהליכים בגז אידיאלי: מאותה נקודה, איזותרמה מול אדיאבטה */
5:{bg:"#EEF2FA", poster:5.6, cap:"איזותרמה מול אדיאבטה",
 draw(g,W,H,t){
  const x0=W*.13, y0=H*.86, x1=W*.93, y1=H*.12, V1=1, V2=3.2, p1=1;
  axes(g,x0,y0,x1,y1,K.ink); mtext(g,"p",x0-9,y1+8,K.ink,13); mtext(g,"V",x1-4,y0+11,K.ink,13);
  const X=v=>lerp(x0,x1,(v-.6)/3.0), Y=p=>lerp(y0,y1,p/1.12), iso=v=>p1*V1/v, adi=v=>p1*Math.pow(V1/v,5/3);
  const tt=t%8, ui=ease(tt/3), ua=ease((tt-4)/3);
  const curve=(f,u,col,lw,fill)=>{ const ve=lerp(V1,V2,u);
    if(fill&&u>0){ g.beginPath(); g.moveTo(X(V1),y0); for(let k=0;k<=40;k++){ const v=lerp(V1,ve,k/40); g.lineTo(X(v),Y(f(v))); } g.lineTo(X(ve),y0); g.closePath(); g.fillStyle=fill; g.fill(); }
    g.beginPath(); for(let k=0;k<=40;k++){ const v=lerp(V1,ve,k/40); k?g.lineTo(X(v),Y(f(v))):g.moveTo(X(v),Y(f(v))); } g.strokeStyle=col; g.lineWidth=lw; g.stroke(); return [X(ve),Y(f(ve))]; };
  g.setLineDash([3,4]); curve(iso,1,"rgba(59,127,182,.45)",1.2); curve(adi,1,"rgba(216,87,42,.45)",1.2); g.setLineDash([]);
  let d=null, col=K.cold;
  if(tt<4){ d=curve(iso,ui,K.cold,2.8,"rgba(59,127,182,.16)"); }
  else { curve(iso,1,K.cold,2.2); d=curve(adi,ua,K.hot,2.8,"rgba(216,87,42,.16)"); col=K.hot; }
  mtext(g,"T",X(V2)+1,Y(iso(V2))-11,K.cold,12); mtext(g,"Q = 0",X(V2)-12,Y(adi(V2))+12,K.hot,12);
  g.beginPath(); g.arc(X(V1),Y(p1),4.2,0,TAU); g.fillStyle=K.ink; g.fill();
  g.beginPath(); g.arc(d[0],d[1],5.5,0,TAU); g.fillStyle=col; g.fill(); g.lineWidth=2; g.strokeStyle="#fff"; g.stroke();
 }},
/* 6 — החוק השני: סרט שמוקרן קדימה ואז אחורה. קדימה נראה טבעי; אחורה, אף פעם לא רואים */
6:{bg:"#12283F", dark:true, poster:3.6, cap:"הסרט שלא רואים אחורה",
 init(st){ filmInit(st,44,150,7); },
 draw(g,W,H,t,dt,st){ const tt=t%11, fwd=tt<5.2; filmDraw(g,W,H,st, fwd?ease(tt/4.4):1-ease((tt-5.6)/4.4), fwd); }},
/* הסרט הגדול בעמוד של יחידה 6: התלמיד גורר אותו בעצמו */
film:{bg:"#12283F", dark:true, full:true, poster:0,
 init(st){ filmInit(st,120,320,21); st.F={u:0,dir:1,auto:true,play:0}; },
 draw(g,W,H,t,dt,st){ const F=st.F;
  if(F.auto){ const tt=t%18; F.dir=tt<8.6?1:-1; F.u=tt<8.6?ease(tt/7.6):1-ease((tt-9.2)/7.6); }
  else if(F.play){ F.u=Math.min(1,Math.max(0,F.u+F.play*dt/5)); if(F.u===0||F.u===1) F.play=0; }
  filmDraw(g,W,H,st,F.u,F.dir>0); if(F.sync) F.sync(); }},
/* סמסטר ב׳ — דיאגרמת פאזות */
7:{bg:"#F1EEE6", poster:1, cap:"",
 draw(g,W,H,t){
  const x0=W*.13, y0=H*.86, x1=W*.93, y1=H*.12; axes(g,x0,y0,x1,y1,K.soft); mtext(g,"p",x0-9,y1+8,K.soft,13); mtext(g,"T",x1-4,y0+11,K.soft,13);
  const T=[lerp(x0,x1,.36),lerp(y0,y1,.30)], C=[lerp(x0,x1,.90),lerp(y0,y1,.80)];
  g.strokeStyle=K.soft; g.lineWidth=2.2; g.lineCap="round";
  g.beginPath(); g.moveTo(x0+4,y0-4); g.quadraticCurveTo(lerp(x0,x1,.26),lerp(y0,y1,.10),T[0],T[1]); g.stroke();
  g.beginPath(); g.moveTo(T[0],T[1]); g.lineTo(lerp(x0,x1,.42),y1+6); g.stroke();
  g.beginPath(); g.moveTo(T[0],T[1]); g.quadraticCurveTo(lerp(x0,x1,.70),lerp(y0,y1,.42),C[0],C[1]); g.stroke();
  g.beginPath(); g.arc(T[0],T[1],3.6,0,TAU); g.fillStyle=K.soft; g.fill(); g.beginPath(); g.arc(C[0],C[1],3.6,0,TAU); g.fill();
  mtext(g,"s",lerp(x0,x1,.20),lerp(y0,y1,.62),K.soft,13); mtext(g,"l",lerp(x0,x1,.62),lerp(y0,y1,.78),K.soft,13); mtext(g,"g",lerp(x0,x1,.72),lerp(y0,y1,.22),K.soft,13);
  const u=(1+Math.sin(t*.5))/2, bz=(P,Q,R,u)=>[(1-u)*(1-u)*P[0]+2*u*(1-u)*Q[0]+u*u*R[0],(1-u)*(1-u)*P[1]+2*u*(1-u)*Q[1]+u*u*R[1]], d=bz(T,[lerp(x0,x1,.70),lerp(y0,y1,.42)],C,u);
  g.beginPath(); g.arc(d[0],d[1],5,0,TAU); g.fillStyle=K.gold; g.fill(); g.lineWidth=2; g.strokeStyle="#fff"; g.stroke();
 }}
};
let SC=[], scRAF=0, scIO=null;
function drawScene(o,t,dt){
  const r=o.c.getBoundingClientRect(); if(r.width<2||r.height<2) return;                 /* אריח מוסתר: לא מציירים, לא קורסים */
  const dpr=Math.min(window.devicePixelRatio||1,3), W=Math.round(r.width), H=Math.round(r.height);
  if(o.w!==W||o.h!==H||o.dpr!==dpr){ o.c.width=Math.round(W*dpr); o.c.height=Math.round(H*dpr); o.w=W; o.h=H; o.dpr=dpr; }   /* רוחב וגובה, שניהם */
  const g=o.c.getContext("2d"); g.setTransform(dpr,0,0,dpr,0,0); g.fillStyle=o.def.bg; g.fillRect(0,0,W,H);
  const sw=o.def.full?W:Math.min(W,H*1.8); g.save(); g.translate((W-sw)/2,0); g.direction="ltr"; g.lineCap="butt"; g.setLineDash([]); g.globalAlpha=1;
  o.def.draw(g,sw,H,t,dt,o.st); g.restore();
}
function mountScenes(){
  cancelAnimationFrame(scRAF); if(scIO){ scIO.disconnect(); scIO=null; }
  SC=[...document.querySelectorAll("canvas.sc")].map(c=>{ const def=SCENES[c.dataset.scene]; if(!def) return null; const o={c,def,st:{},vis:true}; if(def.init) def.init(o.st); return o; }).filter(Boolean);
  if(!SC.length) return;
  const still=matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]still=1/.test(location.search);
  wireFilm(still);
  if(still){ const paint=()=>SC.forEach(o=>drawScene(o,o.def.poster,0)); paint(); requestAnimationFrame(paint); addEventListener("resize",paint,{once:true}); return; }
  SC.forEach(o=>drawScene(o,o.def.poster,0));                                          /* תמונה ראשונה לכל אריח, גם מתחת לקפל */
  if("IntersectionObserver" in window){ scIO=new IntersectionObserver(es=>es.forEach(e=>{ const o=SC.find(x=>x.c===e.target); if(o) o.vis=e.isIntersecting; }),{rootMargin:"120px"}); SC.forEach(o=>scIO.observe(o.c)); }
  const t0=performance.now(); let last=t0;
  const frame=now=>{ scRAF=requestAnimationFrame(frame); if(document.hidden||now-last<30) return; const dt=Math.min(.05,(now-last)/1000); last=now;
    for(const o of SC) if(o.vis) drawScene(o,(now-t0)/1000+o.def.poster,dt); };
  scRAF=requestAnimationFrame(frame);
}

/* הסרט הגדול: גרירה באצבע, סרגל, ושני כפתורים */
function wireFilm(still){
  const o=SC.find(x=>x.def===SCENES.film); if(!o) return;
  const F=o.st.F, rg=document.getElementById("filmRange"), cap=document.getElementById("filmCap"), bF=document.getElementById("filmFwd"), bB=document.getElementById("filmBack");
  const TXT={start:"גוררים את הסרט באצבע, או לוחצים על הכפתורים.",
    fwd:"קדימה: הגז מתפזר בכל הנפח, והאנטרופיה עולה.",
    back:"אחורה: כל חלקיק חוזר בדיוק בדרכו, והאנטרופיה יורדת. שום חוק תנועה לא נשבר כאן, ובכל זאת את הסרט הזה אף פעם לא רואים."};
  let shown="";
  F.sync=()=>{ const v=Math.round(F.u*1000); if(+rg.value!==v) rg.value=v; const k=F.auto?"start":F.dir>0?"fwd":"back"; if(k!==shown){ cap.textContent=TXT[k]; shown=k; } };
  const paint=()=>{ if(still) drawScene(o,0,0); };
  const setU=u=>{ u=Math.min(1,Math.max(0,u)); if(u!==F.u) F.dir=u>F.u?1:-1; F.u=u; F.auto=false; F.play=0; paint(); };
  if(still){ F.auto=false; cap.textContent=TXT.start; shown="start"; }
  rg.addEventListener("input",()=>setU(rg.value/1000));
  let drag=null;
  o.c.addEventListener("pointerdown",e=>{ drag={x:e.clientX,u:F.u,w:o.c.getBoundingClientRect().width}; o.c.setPointerCapture(e.pointerId); F.auto=false; F.play=0; });
  o.c.addEventListener("pointermove",e=>{ if(drag) setU(drag.u+(e.clientX-drag.x)/(drag.w*.7)); });
  const end=()=>{ drag=null; }; o.c.addEventListener("pointerup",end); o.c.addEventListener("pointercancel",end);
  const run=d=>{ F.auto=false; F.dir=d; if(still){ setU(F.u+d*.25); F.dir=d; paint(); F.sync(); } else F.play=d; };
  bF.addEventListener("click",()=>run(1)); bB.addEventListener("click",()=>run(-1));
}
/* חום שמתפשט מהמגע: נקודה חמה שעוקבת אחרי הסמן, וגל חום בלחיצה */
document.addEventListener("pointermove",e=>{ const t=e.target.closest&&e.target.closest(".gt"); if(!t||e.pointerType==="touch") return;
  const r=t.getBoundingClientRect(); t.style.setProperty("--hx",(e.clientX-r.left)+"px"); t.style.setProperty("--hy",(e.clientY-r.top)+"px"); });
document.addEventListener("click",e=>{ const t=e.target.closest&&e.target.closest("a.gt");
  if(!t||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  e.preventDefault(); const r=t.getBoundingClientRect(), h=document.createElement("span"), key=!e.detail; h.className="heat";
  h.style.left=(key?r.width/2:e.clientX-r.left)+"px"; h.style.top=(key?r.height/2:e.clientY-r.top)+"px"; t.appendChild(h);
  const go=t.getAttribute("href"); setTimeout(()=>{ location.hash=go; },230); });
