from math import log,exp
R=8.314;RL=.08206;Rb=.083145
g=2/3;T2=300*(10/15)**g
print('T2 slow',T2,'W',1.5*R*(T2-300),'dH',2.5*R*(T2-300),'fast',300-101.325*5/(1.5*R), 'W fast',-101.325*5)
print('ratio pow',(10/15)**g,'flip',300*1.5**g,'diatomic',300*(2/3)**.4,'gamma',300*(2/3)**(5/3),'noexp',200)
print('p1',RL*300/10,'p2',RL*T2/15)
print('exam',252.15/400.15,.5**(2/3),3*-148,3*-148*4.184,5*-148,RL*400.15/1,RL*252.15/2)
print('celsius ratio',-21/127,'ratio with gamma .5^(5/3)',.5**(5/3))
print('dof',log(1.5)/log(2.75),log(2.75)/log(1.5),2*log(2.75)/log(1.5))
k=8.314/28.8;f=(1-.04267)/(2-.04267)
print('vdw k',k,'f',f,1/f,'T2',300*f**k,'ideal',300*.5**k,'mono',300*f**(2/3),'flip',300*f**-k,'no exponent',300*f,'gamma',300*f**(1+k))
a=364.0;print('FE dT',-a/28.8*(1-.5),-a/28.8,'mult by 1.5',-a/28.8*1.5,'wrong unit',-3.64/28.8*.5)
TT=300-a/28.8*.5;p1=Rb*300/.95733-3.64;p2=Rb*TT/1.95733-3.64/4;print(p1,p2,(2*p2-p1)*100)
# JT : L2 bar, L ; N2 a=1.370 b=.0387 ; He a=.0346 b=.0238 ; Cp J
for n,a,b,cp in[('N2',1.370,.0387,29.1),('He',.0346,.0238,20.79),('H2',.2453,.02651,28.8),('CO2',3.640,.04267,37.1)]:
  mu=(2*a/(Rb*300)-b)*100/cp;print(n,'mu',mu,'Tinv',2*a/Rb/b, 'TB',a/Rb/b)
print('work per part', 'slope',5/3*2.4618/10,2.4618/10)
