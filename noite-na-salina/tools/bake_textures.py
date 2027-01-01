"""Gera as texturas PBR (cor, normal, ORM) em assets/. Uso: python tools/bake_textures.py"""
import numpy as np, os
from PIL import Image
OUT=os.path.join(os.path.dirname(__file__),'..','assets'); N=1024; rs=np.random.RandomState(7)
fx=np.fft.fftfreq(N)[:,None]*N; fy=np.fft.fftfreq(N)[None,:]*N; F=np.hypot(fx,fy)
def noise(beta=2.,lo=1,hi=512,sx=1,sy=1):
    f=np.hypot(fx*sx,fy*sy); a=np.where((F>=lo)&(F<=hi),1/np.maximum(f,1)**(beta/2+.5),0)
    n=np.fft.ifft2(np.fft.fft2(rs.randn(N,N))*a).real; n=(n-n.mean())/n.std(); return n
def n01(*a,**k): return 1/(1+np.exp(-1.7*noise(*a,**k)))
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
mix=lambda a,b,t:a*(1-t[...,None])+b*t[...,None]
C=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])*np.ones((N,N,3))
def save(name,col,h,rough,ao=None,st=6.,metal=None):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*st; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*st
    n=np.dstack([-dx,dy,np.ones_like(h)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
    if ao is None:
        b=np.fft.ifft2(np.fft.fft2(h)*np.exp(-(F/18)**2)).real; ao=np.clip(1-(b-h)*1.6,.35,1)
    im=lambda a:Image.fromarray((np.clip(a,0,1)*255).astype('uint8'))
    im(col*(.55+.45*ao[...,None])).save(f'{OUT}/{name}_c.jpg',quality=86); im(n*.5+.5).save(f'{OUT}/{name}_n.jpg',quality=88)
    im(np.dstack([ao,rough,metal if metal is not None else 0*h])).resize((512,512)).save(f'{OUT}/{name}_r.jpg',quality=85)
# chão: lama molhada, pedrinhas, crosta de sal e poças
big=n01(2.4,1,9); fine=noise(1.1,20); med=noise(2,5,80); wet=ss(.62,.72,1-big); salt=ss(.6,.78,n01(2.2,2,60))*(1-wet)
peb=ss(1.3,1.7,noise(.6,40,90)); h=.5+.07*med+.03*fine+.1*peb; h=h*(1-wet)+.36*wet
c=mix(C('#4b4136'),C('#2c251f'),n01(1.6,4)); c=mix(c,C('#77706a'),peb*.7); c=mix(c,C('#b9b6ac'),salt*(.35+.5*n01(.8,30))); c=mix(c,C('#191613'),wet)
save('chao',c,h,.95-.83*wet-.1*peb,st=7)
# reboco descascado com tijolo por baixo
y,x=np.mgrid[0:N,0:N]; rows=16; bw=N/8; bh=N/rows; r=(y//bh).astype(int); u=(x+(r%2)*bw/2)%N; w=noise(1.5,6,60)*1.3
ex=np.minimum(u%bw,bw-u%bw)+w; ey=np.minimum(y%bh,bh-y%bh)+w; br=ss(2,7,np.minimum(ex,ey)); tone=rs.rand(rows,8)[r%rows,(u//bw).astype(int)%8]
brick=mix(C('#5c5750'),mix(C('#6d3527'),C('#8d4c35'),tone),br); brick*= (.75+.35*n01(1,10))[...,None]
p=n01(2.1,2,300); peel=ss(.66,.70,p); crack=1-ss(.0,.06,np.abs(noise(2.2,3,40))); crack*=ss(.45,.6,p)
pl=mix(C('#a39c8a'),C('#6f695b'),n01(1.9,2)); drip=n01(1.5,2,400,9,1); pl=mix(pl,C('#37342c'),ss(.55,.9,drip)*.75); pl=mix(pl,C('#4b5138'),ss(.72,.95,n01(2.2,2,90))*.55)
c=mix(pl,brick,peel); c=mix(c,C('#1d1b18'),crack*.8*(1-peel)); h=(.72+.018*noise(1.3,8)-.14*crack)*(1-peel)+(.38+.13*br+.02*noise(1,15))*peel
save('parede',c,h,.9-.15*ss(.55,.9,drip),st=6)
# tábuas podres
k=8; pw=N/k; i=(x//pw).astype(int); e=np.minimum(x%pw,pw-x%pw); gap=ss(1,5,e); gr=np.take_along_axis(noise(1.6,3,500,5,.35),((y+i*137)%N),0)
ring=np.sin((gr*1.5+noise(2,1,8)*1.2)*7); t=rs.rand(k)[i]; c=mix(C('#3a2a1e'),C('#705640'),np.clip(.4+.22*ring+.25*t+.1*gr,0,1)); c=mix(c,C('#231b16'),ss(.6,.85,n01(2.2,2,90))*.75); c*=(.15+.85*gap)[...,None]
c=mix(c,C('#3b0b08'),ss(.93,.97,n01(2.4,2,70))*.85)
save('madeira',c,.3+.35*gap+.045*gr+.02*ring,.82-.3*ss(.8,.9,n01(2,2,60)),st=6)
# sal empedrado
g=noise(1.9,4); g2=np.abs(noise(1.8,6,200)); c=mix(C('#8f8f8a'),C('#d5d2c7'),n01(1.4,3)); c=mix(c,C('#6d6353'),ss(.6,.9,n01(2.2,1,40))*.7); save('sal',c,.5+.07*g-.07*g2,.72-.2*ss(1,2,noise(.5,90)),st=9)
# zinco enferrujado (telhado e armários)
wav=.5+.5*np.sin(x/N*2*np.pi*12); rust=ss(.38,.62,n01(1.9,2)); c=mix(C('#5d6263'),mix(C('#4f2617'),C('#8a4523'),n01(1.3,8)),rust); c=mix(c,C('#1c1714'),ss(.6,.9,n01(1.5,2,300,8,1))*.7)
save('zinco',c,.3+.35*wav+.03*noise(1.2,20)*rust,.45+.45*rust,st=5,metal=.75*(1-rust))
# textura para casca de árvore
b=noise(1.5,4,400,5,.5); b2=np.abs(b); save('casca',mix(C('#17130f'),C('#4a4037'),ss(0,1.3,b2)),.3+.25*np.clip(b2,0,1.6),.95*np.ones((N,N)),st=5)
# ---- mapas novos ----
# terra seca com palha (roça)
g=n01(1.7,2,300); fo=ss(.9,1.5,np.abs(noise(.9,30,200,3.5,.5))); cr=1-ss(0,.05,np.abs(noise(2.3,4,30))); c=mix(C('#4a3626'),C('#7d6244'),g); c=mix(c,C('#a98f58'),fo*.6); c=mix(c,C('#2b2018'),cr*.7)
save('terra',c,.5+.06*noise(1.5,8)+.08*fo-.12*cr,.97-.1*g,st=6)
# grama morta pisada (parque)
b=noise(1.1,20,400,2.6,.6); b2=noise(1.1,20,400,.6,2.6); g=n01(2.3,1,30); q=np.maximum(b,b2); c=mix(C('#2f3320'),C('#6b6a40'),ss(-.5,2,q)); c=mix(c,C('#4a3a29'),ss(.55,.8,g)); save('grama',c,.45+.1*ss(-1,2,q)*(1-ss(.55,.8,g)),.95-.15*g,st=6)
# tinta infantil descascando sobre madeira: fica quase branca para receber cor por vértice
p=n01(2.0,2,300); pe=ss(.68,.71,p); dr=n01(1.5,2,400,9,1); k=6; pw=N/k; e=np.minimum(x%pw,pw-x%pw); gp=ss(1,5,e)
c=mix(C('#e9e4d6'),C('#b8ae98'),n01(1.9,2)); c=mix(c,C('#4b4234'),ss(.58,.9,dr)*.7); c=mix(c,C('#4a3a2c'),pe); c*=(.3+.7*gp)[...,None]; save('tinta',c,(.7+.012*noise(1.3,8))*(1-pe)+.5*pe-.25*(1-gp),.62+.3*pe+.1*ss(.5,.9,dr),st=6)
# palha prensada
b=noise(.9,12,400,.35,3.5); c=mix(C('#4d3c1f'),C('#b89a57'),ss(-1.5,1.8,b)); c=mix(c,C('#2c2213'),ss(.6,.9,n01(2.1,2,60))*.6); save('feno',c,.5+.12*b,.95*np.ones((N,N)),st=5)
# fumaça em atlas 2x2, usada nas partículas
M=256; yy,xx=np.mgrid[0:M,0:M]/(M/2)-1; A=np.zeros((512,512))
for i in range(4): w=n01(1.9,4,120)[i*200:i*200+M,i*150:i*150+M]; rr=np.hypot(xx,yy); A[(i//2)*M:(i//2+1)*M,(i%2)*M:(i%2+1)*M]=np.clip(1-rr*1.05,0,1)**.8*ss(.15+.35*0,.95,w*1.1+.25*(1-rr))
Image.fromarray((np.clip(A*1.5,0,1)*255).astype('uint8')).save(f'{OUT}/fumaca.jpg',quality=88)
