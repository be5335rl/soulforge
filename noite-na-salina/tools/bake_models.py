"""Esculpe as criaturas e os sobreviventes com campos de distância e exporta malhas com esqueleto.
Uso: python tools/bake_models.py   (numpy, scikit-image, fast-simplification)"""
import numpy as np, base64, json, os, sys
from multiprocessing import Pool
from skimage.measure import marching_cubes
import fast_simplification as fs
OUT=os.path.join(os.path.dirname(__file__),'..','assets')
BONES=['hips','spine','chest','neck','head','jaw','uaL','faL','haL','uaR','faR','haR','thL','shL','ftL','thR','shR','ftR']
V=lambda *a:np.array(a,float)
def hexc(h): return np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
# ruído 3D de valor, suave
_rs=np.random.RandomState(3); _T=_rs.rand(64,64,64).astype('f4')
def noise(p,f):
    q=p*f+91.7; i=np.floor(q).astype(int); t=q-i; t=t*t*(3-2*t); r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):
                w=(t[...,0] if a else 1-t[...,0])*(t[...,1] if b else 1-t[...,1])*(t[...,2] if c else 1-t[...,2]); r=r+w*_T[(i[...,0]+a)&63,(i[...,1]+b)&63,(i[...,2]+c)&63]
    return r*2-1
def fbm(p,f,n=3): return sum(noise(p,f*2**i)/2**i for i in range(n))
class M:
    def __init__(s): s.parts={'body':[], 'head':[], 'hands':[]}; s.J={}; s.cfg={'body':(.014,16000),'head':(.006,15000),'hands':(.0075,8000)}; s.rough=.55; s.disp={}
    def add(s,part,kind,bone,col,k,*a,**kw): s.parts[part].append((kind,bone,hexc(col),k,a,kw)); return s
    def cap(s,part,bone,col,a,b,ra,rb,k=.03,**kw): return s.add(part,'cap',bone,col,k,V(*a),V(*b),ra,rb,**kw)
    def ell(s,part,bone,col,c,r,k=.03,**kw): return s.add(part,'ell',bone,col,k,V(*c),V(*r),**kw)
    def box(s,part,bone,col,c,r,rd=.01,k=.005,**kw): return s.add(part,'box',bone,col,k,V(*c),V(*r),rd,**kw)
def rot(p,c,e):
    if e is None: return p-c
    q=p-c; x,y,z=e
    for ax,an in((0,-x),(1,-y),(2,-z)):
        if an: i,j=[(1,2),(2,0),(0,1)][ax]; ca,sa=np.cos(an),np.sin(an); qi=q[...,i]*ca-q[...,j]*sa; qj=q[...,i]*sa+q[...,j]*ca; q=q.copy(); q[...,i]=qi; q[...,j]=qj
    return q
def sd(prim,p):
    kind,_,_,_,a,kw=prim
    if kind=='cap':
        A,B,ra,rb=a; ba=B-A; h=np.clip(((p-A)@ba)/max(ba@ba,1e-9),0,1); return np.linalg.norm(p-A-h[...,None]*ba,axis=-1)-(ra+(rb-ra)*h)
    if kind=='ell':
        c,r=a; q=rot(p,c,kw.get('rot')); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1); return np.where(k0<1e-4,-r.min(),k0*(k0-1)/np.maximum(k1,1e-6))
    c,r,rd=a; q=np.abs(rot(p,c,kw.get('rot')))-r+rd; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-rd
def field(prims,p,disp=None):
    d=None
    for pr in prims:
        x=sd(pr,p); k=pr[3]; kw=pr[5]
        if kw.get('wr'): f=kw.get('wf',16); x=x+kw['wr']*np.sin(p[...,1]*f*2.1+3*noise(p,5)+p[...,0]*f*.5)*(.5+.5*noise(p,3))
        if kw.get('cut'): h=np.clip(.5-.5*(d+x)/k,0,1); d=d*(1-h)-x*h+k*h*(1-h); continue
        if d is None: d=x; continue
        h=np.clip(.5+.5*(d-x)/k,0,1); d=x*h+d*(1-h)-k*h*(1-h)
    if disp: d=d+disp(p)
    return d
def mesh(m,part):
    prims=m.parts[part]
    if not prims: return None
    res,tri=m.cfg[part]; lo=V(9,9,9); hi=-lo
    for pr in prims:
        if pr[5].get('cut'): continue
        a=pr[4]
        if pr[0]=='cap': r=max(a[2],a[3]); l=np.minimum(a[0],a[1])-r; h=np.maximum(a[0],a[1])+r
        else: r=a[1].max() if pr[5].get('rot') else a[1]; l=a[0]-r; h=a[0]+r
        lo=np.minimum(lo,l); hi=np.maximum(hi,h)
    lo-=.06; hi+=.06
    # blocos: só calcula perto da superfície
    n=np.ceil((hi-lo)/res).astype(int)+1; vol=np.full(n,1.,'f4'); B=24; disp=m.disp.get(part)
    for i in range(0,n[0],B):
        for j in range(0,n[1],B):
            for k in range(0,n[2],B):
                e=np.minimum([i+B,j+B,k+B],n); c=lo+(V(i,j,k)+(e-V(i,j,k))/2)*res; R=np.linalg.norm(e-V(i,j,k))*res/2+.1
                near=[pr for pr in prims if sd(pr,c[None])[0]<R*1.5+.05]
                if not any(not pr[5].get('cut') for pr in near): continue
                g=np.stack(np.meshgrid(*[lo[a]+np.arange([i,j,k][a],e[a])*res for a in range(3)],indexing='ij'),-1)
                while near and near[0][5].get('cut'): near=near[1:]+near[:1]
                vol[i:e[0],j:e[1],k:e[2]]=field(near,g,disp)
    v,f,_,_=marching_cubes(vol,0,spacing=(res,)*3); v=v+lo; f=f[:,::-1] if False else f
    if len(f)>tri: v,f=fs.simplify(v.astype('f4'),f.astype('i4'),target_reduction=1-tri/len(f)); 
    v=v.astype(float); e=.004; vn=np.stack([field(prims,v+V(*(np.eye(3)[a]*e)),disp)-field(prims,v-V(*(np.eye(3)[a]*e)),disp) for a in range(3)],-1); vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-9
    t=v[f]; fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); 
    if (np.einsum('ij,ij->i',fn,vn[f].mean(1))<0).mean()>.5: f=f[:,::-1]
    # pesos e cor pela proximidade de cada peça
    W=np.zeros((len(v),len(BONES))); CW=np.zeros(len(v)); col=np.zeros((len(v),3)); 
    for pr in prims:
        d=np.abs(sd(pr,v)) if pr[5].get('cut') else np.maximum(sd(pr,v),-.004); w=np.exp(-np.clip(d,-.05,9)/.018)
        if not pr[5].get('cut'): W[:,BONES.index(pr[1])]+=np.exp(-d/.02)+1e-12
        s=pr[5].get('cw',1); w2=np.exp(-np.clip(d,-.05,9)/.006)*s+1e-12; col+=w2[:,None]*pr[2]; CW+=w2
    col/=CW[:,None]; ao=np.zeros(len(v)); 
    for h in(.012,.03,.07,.14): ao+=np.clip(field(prims,v+vn*h,disp)/h,0,1)/4
    col=m.paint(v,vn,col,part) if hasattr(m,'paint') else col; col=col*(.18+.82*ao[:,None]**1.3); fu=m.fur(v,vn,part) if hasattr(m,'fur') else np.zeros(len(v)); return v,vn,np.hstack([np.clip(col,0,1),np.clip(fu,0,1)[:,None]]),W,f
def skeleton(m,hip,sh,arm,leg,neck,head,spread=.16,hw=.1,splay=.12):
    """hip: altura do quadril; sh: altura/largura do ombro; comprimentos dos membros"""
    J=m.J; J['hips']=V(0,hip,0); J['spine']=V(0,hip+(sh-hip)*.33,0); J['chest']=V(0,hip+(sh-hip)*.68,0); J['neck']=V(0,sh+.02,0); J['head']=V(0,neck,.02); J['jaw']=V(0,neck+head*.25,.03)
    for s,x in(('L',1),('R',-1)):
        J['ua'+s]=V(x*spread,sh-.04,0); J['fa'+s]=J['ua'+s]+V(x*arm*splay,-arm*.5,.0); J['ha'+s]=J['fa'+s]+V(x*arm*splay*.6,-arm*.48,.05)
        J['th'+s]=V(x*hw,hip-.02,0); J['sh'+s]=V(x*hw*1.05,hip*.53,.015); J['ft'+s]=V(x*hw*1.05,.075,-.02)
def hand(m,s,skin,L=.09,r=.009,curl=.3,claw=None,cl=.03,palm=(.038,.05,.018)):
    x=1 if s=='L' else -1; h=m.J['ha'+s]; f=m.J['fa'+s]; d=(h-f)/np.linalg.norm(h-f); b='ha'+s
    m.cap('hands','fa'+s,skin,h-d*.07,h,.026,.022); c=h+d*palm[1]; m.ell('hands',b,skin,c,(palm[2],palm[1],palm[0]),.02)
    for i in range(4):
        o=V(0,0,(1.5-i)*palm[0]*.5); a=c+d*palm[1]*.8+o; l=L*(1,.96,1.05,.8)[i]; q=a+d*l*.5+V(-x*.006,0,o[2]*.3); e=q+d*l*.45+V(-x*l*curl,0,.01+o[2]*.3)
        m.cap('hands',b,skin,a,q,r*1.15,r*1.05,.008); m.cap('hands',b,skin,q,e,r*1.12,r*.8,.005)
        if claw: m.cap('hands',b,claw,e,e+d*cl+V(-x*cl*.45,0,0),r*.85,.0015,.003)
    a=c+V(0,0,palm[0]*.8); q=a+d*L*.35+V(0,0,.03); m.cap('hands',b,skin,a,q,r*1.3,r*1.1,.012); m.cap('hands',b,skin,q,q+d*L*.38,r*1.1,r*.8,.006)
    if claw: m.cap('hands',b,claw,q+d*L*.38,q+d*(L*.38+cl),r*.8,.0015,.003)
def legs(m,col,r,foot,flen=.13,boot=.045,part='body',**kw):
    J=m.J
    for s in'LR':
        m.cap(part,'th'+s,col,J['th'+s],J['sh'+s],r[0],r[1],.05,**kw); m.cap(part,'sh'+s,col,J['sh'+s],J['ft'+s],r[1]*1.02,r[2],.03,**kw); m.ell(part,'sh'+s,col,(J['sh'+s]+J['ft'+s])/2+V(0,.07,-.022),(r[1]*.85,.13,r[1]*.9),.05)
        f=J['ft'+s]; m.cap(part,'ft'+s,foot,f+V(0,-.02,-.02),f+V(0,-.035,flen),boot,boot*.8,.03); m.cap(part,'sh'+s,foot,f,f+V(0,.1,0),boot*1.05,boot*1.1,.02)
def arms(m,col,r,part='body',upto=1.,**kw):
    J=m.J
    for s in'LR':
        h=J['fa'+s]+(J['ha'+s]-J['fa'+s])*upto; m.cap(part,'ua'+s,col,J['ua'+s],J['fa'+s],r[0],r[1],.05,**kw); m.cap(part,'fa'+s,col,J['fa'+s],h,r[1]*1.05,r[2],.03,**kw)
def skull(m,c,s,skin,jaw=1,eyes='socket',eyec='#d8d2c4',mouth=True,thin=0.,nose=True,part='head'):
    """cabeça humana proporcional; c: centro, s: escala"""
    p=lambda x,y,z:c+V(x,y,z)*s; r=lambda *a:V(*a)*s; A=m.ell
    A(part,'head',skin,p(0,.035,-.012),r(.076,.09,.096)); A(part,'head',skin,p(0,-.03,.028),r(.058-thin*.012,.072,.062),.03*s)
    for x in(1,-1): A(part,'head',skin,p(x*.05,-.018,.05),r(.02,.014,.026),.022*s); m.cap(part,'head',skin,p(x*.014,.026,.083),p(x*.055,.03,.06),.013*s,.011*s,.016*s)
    if thin:
        for x in(1,-1): A(part,'head',skin,p(x*.058,-.055,.042),r(.022,.034,.036),.02*s,cut=1); A(part,'head',skin,p(x*.085,.03,.02),r(.016,.04,.04),.02*s,cut=1)
    A(part,'jaw',skin,p(0,-.075*jaw-.006,.045),r(.044,.026+.01*jaw,.04),.025*s); m.cap(part,'jaw',skin,p(.05,-.05,.0),p(.02,-.09*jaw,.06),.016*s,.015*s,.02*s); m.cap(part,'jaw',skin,p(-.05,-.05,.0),p(-.02,-.09*jaw,.06),.016*s,.015*s,.02*s)
    for x in(1,-1): A(part,'head','#120a08' if eyes=='void' else skin,p(x*.031,.006,.083),r(.02,.015 if eyes!='void' else .022,.024),.012*s,cut=1)
    if eyes=='eye':
        for x in(1,-1): A(part,'head',eyec,p(x*.031,.004,.066),r(.0135,.0135,.0135),.002*s); A(part,'head','#1a0f0a',p(x*.031,.004,.0785),r(.0058,.0058,.003),.001); A(part,'head',skin,p(x*.031,.0155,.07),r(.018,.006,.0145),.004*s); A(part,'head',skin,p(x*.031,-.0085,.07),r(.017,.0045,.0135),.004*s)
    if nose: m.cap(part,'head',skin,p(0,.016,.084),p(0,-.022,.104),.0075*s,.0115*s,.012*s); A(part,'head',skin,p(.011,-.025,.092),r(.008,.007,.01),.008*s); A(part,'head',skin,p(-.011,-.025,.092),r(.008,.007,.01),.008*s)
    for x in(1,-1): A(part,'head',skin,p(x*.077,-.004,-.006),r(.008,.029,.019),.008*s)
def teeth(m,c,w,n,l,r,col='#b8a578',up=True,bone='head',depth=.03,part='head',jag=.4,seed=1):
    q=np.random.RandomState(seed)
    for i in range(n):
        a=(i/(n-1)-.5)*2; x=a*w; z=-depth*a*a; L=l*(1-jag*q.rand()); m.cap(part,bone,col,c+V(x,0,z),c+V(x+(q.rand()-.5)*r,-L if up else L,z+.004),r*(.8+.4*q.rand()),r*.35,.002,cw=3)
def grime(v,c,amt=.5,col='#1d1510',f=7): t=np.clip(.5+fbm(v,f)*1.3,0,1)[:,None]*amt; return c*(1-t)+hexc(col)*t
def veins(v,c,col,f=11,w=.07,a=.6): n=np.abs(fbm(v+.25*fbm(v,3)[:,None],f,2)); t=np.clip(1-n/w,0,1)[:,None]*a; return c*(1-t)+hexc(col)*t
def blood(v,c,cen,r,a=.9): d=np.linalg.norm(v-V(*cen),axis=1)/r+fbm(v,14)*.6; t=np.clip(1.25-d,0,1)[:,None]*a; return c*(1-t)+hexc('#3a0604')*t

def inquilino():
    m=M(); skeleton(m,1.1,1.8,1.3,1,1.99,.25,.2,.1,.1); J=m.J; sk='#8f8672'
    m.ell('body','hips',sk,(0,1.1,0),(.13,.1,.09)); m.cap('body','spine',sk,(0,1.1,0),(0,1.45,-.01),.082,.095,.06); m.ell('body','chest',sk,(0,1.62,-.01),(.165,.2,.115),.07)
    for i in range(7):
        y=1.49+i*.045
        for x in(1,-1): m.cap('body','chest',sk,(x*.03,y-.02,.1),(x*.15,y+.012,.03),.011,.011,.012); m.cap('body','chest',sk,(x*.15,y+.012,.03),(x*.06,y+.03,-.11),.011,.011,.012)
    for i in range(16): m.ell('body','spine' if i<8 else 'chest',sk,(0,1.1+i*.045,-.095-.02*np.sin(i/15*3)),(.014,.014,.026),.012)
    for x in(1,-1): m.cap('body','chest',sk,(x*.02,1.77,.06),(x*.2,1.79,.01),.016,.02,.02)
    arms(m,sk,(.045,.034,.024)); legs(m,sk,(.066,.045,.03),sk,.16,.034)
    # trapos do casaco
    co='#4a3d1f'
    for x in(1,-1): m.ell('body','chest',co,(x*.15,1.72,-.02),(.095,.1,.12),.02,wr=.008); m.cap('body','ua'+('L' if x>0 else 'R'),co,J['uaL' if x>0 else 'uaR'],J['faL' if x>0 else 'faR']*.8+J['uaL' if x>0 else 'uaR']*.2,.07,.056,.03,wr=.01)
    m.ell('body','hips',co,(0,.98,-.01),(.17,.23,.13),.02,wr=.012); m.ell('body','spine',co,(0,1.3,-.06),(.14,.3,.09),.02,wr=.01)
    for a in np.linspace(0,6.28,11): L=.28+.3*abs(np.sin(a*2.3)); m.cap('body','hips',co,(.15*np.cos(a),.92,.115*np.sin(a)),(.2*np.cos(a),.92-L,.16*np.sin(a)),.034,.008,.025,wr=.006)
    m.cap('head','neck',sk,(0,1.76,-.02),(0,2.0,.0),.047,.045)
    for x in(1,-1): m.cap('head','neck',sk,(x*.05,1.78,.02),(x*.045,1.97,-.0),.012,.013,.015)
    c=V(0,2.08,.03); skull(m,c,1.18,sk,1.35,eyes='none',thin=1,nose=False)
    # o rosto é um buraco de fechadura com bordas de carne e latão
    m.ell('head','head','#7d5a22',c+V(0,.005,.085),(.074,.118,.035),.012); m.ell('head','head',sk,c+V(0,0,.098),(.055,.1,.024),.02)
    m.ell('head','head','#1a0503',c+V(0,.045,.11),(.034,.036,.09),.01,cut=1); m.box('head','head','#1a0503',c+V(0,-.03,.11),(.013,.07,.07),.006,.014,cut=1); m.ell('head','head','#1a0503',c+V(0,-.085,.115),(.026,.022,.07),.014,cut=1)
    for a in np.linspace(.2,6,9): m.cap('head','head','#8a8378',c+V(.036*np.cos(a),.045+.038*np.sin(a),.118),c+V(.02*np.cos(a),.045+.022*np.sin(a),.1),.005,.0015,.003,cw=3)
    for x,y in((.055,.09),(-.055,.09),(.05,-.085),(-.05,-.085)): m.ell('head','head','#a67b2e',c+V(x,y,.108),(.009,.009,.01),.002)
    for s in'LR':
        hand(m,s,sk,.16,.0095,.15); h=J['ha'+s]; x=1 if s=='L' else -1
        for i in range(4): a=h+V(x*.02,-.3-.01*i,.06+(1.5-i)*.035); m.cap('hands','ha'+s,'#5b4a30',a,a+V(0,-.17,.02),.0055,.0045,.003); m.box('hands','ha'+s,'#5b4a30',a+V(0,-.15,.035),(.004,.008,.018),.002); m.box('hands','ha'+s,'#5b4a30',a+V(0,-.12,.03),(.004,.006,.013),.002)
    m.disp={'body':lambda p:.004*fbm(p,22,2),'head':lambda p:.0018*fbm(p,45,2)}
    def paint(v,n,c,part): c=veins(v,c,'#3d3a46',9,.06,.45); c=grime(v,c,.5); c=blood(v,c,(0,1.98,.13),.16,.85); c=blood(v,c,(0,1.6,.12),.2,.6); return c*np.clip(.55+v[:,1:2]*.9,.45,1)
    m.paint=paint; return m
def garca():
    m=M(); J=m.J; sk='#56605a'; bo='#a89d80'; m.cfg['body']=(.018,20000); m.cfg['head']=(.0085,16000)
    J.update(hips=V(0,2.3,0),spine=V(0,2.5,.05),chest=V(0,2.75,.15),neck=V(0,3.0,.3),head=V(0,4.05,.62),jaw=V(0,4.02,.7))
    for s,x in(('L',1),('R',-1)): J.update({'ua'+s:V(x*.26,2.92,.16),'fa'+s:V(x*.5,2.2,.0),'ha'+s:V(x*.55,1.45,.3),'th'+s:V(x*.17,2.25,0),'sh'+s:V(x*.24,1.25,.22),'ft'+s:V(x*.2,.1,-.05)})
    m.ell('body','hips',sk,(0,2.3,-.02),(.19,.17,.15)); m.cap('body','spine',sk,(0,2.3,0),(0,2.62,.07),.1,.12,.08); m.ell('body','chest',sk,(0,2.82,.14),(.25,.3,.2),.08)
    for i in range(8):
        y=2.6+i*.058
        for x in(1,-1): m.cap('body','chest',sk,(x*.03,y-.04,.34),(x*.24,y,.17),.014,.016,.014); m.cap('body','chest',sk,(x*.24,y,.17),(x*.06,y+.06,-.05),.016,.014,.014)
    for i in range(14): t=i/13; m.cap('body','spine' if t<.5 else 'chest',sk,(0,2.25+t*.8,-.13+.16*t),(0,2.3+t*.8,-.22+.12*t),.02,.008,.02)
    m.ell('body','spine','#2a1d1c',(0,2.55,.24),(.13,.14,.12),.05,cut=1)
    for x,s in((1,'L'),(-1,'R')):
        m.cap('body','th'+s,sk,J['th'+s],J['sh'+s],.085,.038,.06); m.cap('body','sh'+s,sk,J['sh'+s],J['ft'+s],.045,.027,.03); m.ell('body','sh'+s,sk,J['sh'+s],(.055,.07,.06),.03)
        for a in(-.5,0,.5,3.1): d=V(np.sin(a)*.3,-.07,np.cos(a)*(.34 if a<3 else .2)); m.cap('body','ft'+s,sk,J['ft'+s],J['ft'+s]+d,.026,.013,.02); m.cap('body','ft'+s,'#1d1a16',J['ft'+s]+d,J['ft'+s]+d*1.25+V(0,-.005,0),.012,.002,.004)
        m.cap('body','ua'+s,sk,J['ua'+s],J['fa'+s],.06,.033,.05); m.cap('body','fa'+s,sk,J['fa'+s],J['ha'+s],.036,.022,.02)
        for i in range(9): t=i/8; b=J['fa'+s]*(1-t)+J['ha'+s]*t; L=.62-.3*t; m.cap('body','fa'+s,'#23282a',b,b+V(x*.1,-L,-.28+.1*t),.022,.004,.012,wr=.004); m.cap('body','ua'+s,'#23282a',J['ua'+s]*(1-t)+J['fa'+s]*t,J['ua'+s]*(1-t)+J['fa'+s]*t+V(x*.07,-.4,-.3),.022,.004,.012,wr=.004)
        hand(m,s,sk,.2,.011,.1,'#17130f',.1,(.04,.06,.02))
    pts=[V(0,2.98,.26),V(0,3.3,.55),V(0,3.62,.55),V(0,3.88,.42),V(0,4.08,.55)]
    for i in range(4):
        m.cap('head','neck' if i<3 else 'head',sk,pts[i],pts[i+1],.085-.012*i,.073-.012*i,.04)
        for q in range(4): t=q/4; a=pts[i]*(1-t)+pts[i+1]*t; m.ell('head','neck',sk,a+V(0,.02,-.07+.008*i),(.018,.022,.035),.02)
    # bocas humanas presas na garganta
    for x,y,z in((.045,3.32,.62),(-.05,3.48,.63),(.03,3.66,.615),(-.03,3.2,.52)):
        m.ell('head','neck','#6b3b34',(x,y,z),(.04,.024,.02),.012); m.ell('head','neck','#200807',(x,y,z+.018),(.03,.012,.03),.006,cut=1); teeth(m,V(x,y+.011,z+.014),.022,6,.01,.0042,depth=.004,bone='neck'); teeth(m,V(x,y-.011,z+.014),.022,6,.01,.0042,depth=.004,up=False,bone='neck')
    c=V(0,4.1,.62); m.ell('head','head',bo,c,(.095,.1,.16),.05); 
    for x in(1,-1): m.ell('head','head','#0c0807',c+V(x*.07,.02,.06),(.042,.038,.045),.015,cut=1); m.cap('head','head',bo,c+V(x*.05,.07,.0),c+V(x*.05,.05,.14),.02,.014,.02)
    for i in range(8): z=.13+i*.09; m.cap('head','head',bo,c+V(0,-.005-i*.006,z),c+V(0,-.011-i*.006,z+.09),.05-i*.0055,.0445-i*.0055,.02); m.cap('head','jaw',bo,c+V(0,-.07-i*.012,z-.03),c+V(0,-.082-i*.012,z+.055),.034-i*.0038,.03-i*.0038,.012)
    for i in range(9):
        for x in(1,-1): z=.17+i*.055; m.cap('head','head','#c7b68c',c+V(x*(.034-.002*i),-.03-.004*i,z),c+V(x*(.034-.002*i),-.062-.004*i,z),.0095,.006,.002,cw=3); m.cap('head','jaw','#c7b68c',c+V(x*(.024-.0015*i),-.075-.008*i,z-.03),c+V(x*(.026-.0015*i),-.052-.007*i,z-.03),.008,.005,.002,cw=3)
    for i in range(12): a=i*.9; m.cap('head','head','#171a1b',c+V(.04*np.cos(a),.07,-.09),c+V(.16*np.cos(a),.02-.1*(i%3),-.36),.011,.002,.01)
    m.disp={'body':lambda p:.006*fbm(p,16,2),'head':lambda p:.003*fbm(p,30,2)}
    def paint(v,n,c,part): c=veins(v,c,'#2c1f27',7,.07,.55); c=grime(v,c,.5); c=blood(v,c,(0,2.58,.3),.2); c=blood(v,c,(0,4.02,1.2),.35,.8); return c
    m.paint=paint; return m
def sapo():
    m=M(); skeleton(m,.78,1.5,1.05,1,1.72,.3,.36,.24,.3); J=m.J; sk='#5f6238'; be='#8d8460'; m.cfg['head']=(.0085,18000)
    m.ell('body','hips',sk,(0,.85,0),(.4,.28,.32)); m.ell('body','spine',be,(0,1.02,.12),(.4,.36,.34),.1); m.ell('body','chest',sk,(0,1.3,-.02),(.4,.3,.3),.12); m.ell('body','neck',sk,(0,1.5,0),(.27,.16,.24),.1)
    legs(m,sk,(.17,.11,.07),sk,.24,.06); arms(m,sk,(.12,.09,.06))
    q=np.random.RandomState(4)
    for i in range(60): a=q.rand()*6.28; y=.7+q.rand()*.85; r=.02+q.rand()*.035; w=.4*np.sqrt(max(.05,1-((y-1.1)/.55)**2)); m.ell('body','chest' if y>1.15 else 'spine',sk,(w*np.cos(a),y,w*.8*np.sin(a)),(r,r,r),.02)
    # farda podre, costurada na pele
    fa='#3a1620'; m.ell('body','chest',fa,(0,1.3,-.06),(.44,.3,.33),.02,wr=.012)
    for x in(1,-1): m.cap('body','chest','#8a6a2a',(x*.28,1.5,0),(x*.48,1.47,0),.06,.05,.02); m.cap('body','ua'+('L' if x>0 else 'R'),fa,J['uaL' if x>0 else 'uaR'],J['faL' if x>0 else 'faR'],.15,.12,.03,wr=.012)
    for i in range(5): m.ell('body','chest','#9a7a30',(.05,1.1+i*.09,.34-.02*abs(i-2)),(.018,.018,.012),.003)
    c=V(0,1.84,.06); H='head'
    m.ell(H,'head',sk,c,(.35,.22,.3),.05); m.cap(H,'neck',sk,(0,1.5,0),(0,1.72,.0),.27,.25,.08); m.ell(H,'jaw',be,c+V(0,-.15,.06),(.31,.1,.27),.04)
    m.ell(H,'head','#2a0a0c',c+V(0,-.075,.17),(.3,.062,.24),.02,cut=1); teeth(m,c+V(0,-.035,.27),.26,17,.06,.0165,depth=.16,jag=.45); teeth(m,c+V(0,-.125,.275),.25,16,.055,.0155,depth=.16,up=False,bone='jaw',jag=.5,seed=5)
    m.ell(H,'jaw','#6d2a2c',c+V(.03,-.125,.2),(.1,.026,.17),.02)
    for x in(1,-1):
        e=c+V(x*.2,.19,.1); m.ell(H,'head',sk,e,(.115,.11,.115),.05); m.ell(H,'head','#b9ab83',e+V(x*.01,.012,.05),(.088,.088,.088),.006); m.ell(H,'head','#0d0705',e+V(x*.025,.0,.128),(.034,.02,.014),.002,cw=4); m.ell(H,'head',sk,e+V(0,.075,.05),(.1,.035,.1),.015); m.ell(H,'head',sk,c+V(x*.05,.06,.29),(.016,.012,.012),.01)
    for i in range(34): a=q.rand()*6.28; b=q.rand()*1.3; r=.012+q.rand()*.02; m.ell(H,'head',sk,c+V(.35*np.cos(a)*np.cos(b),.22*np.sin(b),.3*np.sin(a)*np.cos(b)),(r,r,r),.012)
    m.cap(H,'head',fa,c+V(.03,.2,-.05),c+V(.07,.52,-.1),.14,.17,.006,wr=.008); m.cap(H,'head','#8a6a2a',c+V(.03,.22,-.05),c+V(.034,.25,-.052),.155,.155,.004); m.ell(H,'head','#15080a',c+V(.11,.62,-.12),(.13,.1,.13),.02,cut=1)
    for s in'LR': hand(m,s,sk,.15,.021,.3,'#2b2416',.045,(.07,.075,.035))
    m.disp={'body':lambda p:.009*fbm(p,13,3),'head':lambda p:.004*fbm(p,24,3),'hands':lambda p:.003*fbm(p,30,2)}
    def paint(v,n,c,part): c=veins(v,c,'#2b2a14',8,.08,.6); c=grime(v,c,.5); c=blood(v,c,(0,1.68,.33),.24); c=blood(v,c,(.1,1.2,.35),.22,.7); return c
    m.paint=paint; return m
def rei():
    m=M(); skeleton(m,1.05,1.78,1.15,1,1.93,.25,.25,.12,.18); J=m.J; sk='#70454e'; ca='#17161a'
    m.ell('body','hips',sk,(0,1.05,0),(.16,.12,.12)); m.cap('body','spine',sk,(0,1.05,0),(0,1.4,.0),.1,.13,.07); m.ell('body','chest',sk,(0,1.58,0),(.24,.24,.17),.08); arms(m,sk,(.075,.052,.036)); legs(m,sk,(.088,.06,.042),sk,.17,.042)
    q=np.random.RandomState(8)
    for i in range(18): a=q.rand()*6.28; y=1.25+q.rand()*.5; r=.03+q.rand()*.05; m.ell('body','chest',sk,(.2*np.cos(a),y,.14*np.sin(a)),(r,r,r),.03)
    for i in range(22): a=q.rand()*6.28; b=a+q.rand()*2; y=1.75-q.rand()*.3; z=1.0+q.rand()*.5; m.cap('body','chest',ca,(.22*np.cos(a),y,.17*np.sin(a)),(.21*np.cos(b),z,.17*np.sin(b)),.013,.013,.006)
    for i in range(9): a=i*.7+2; m.cap('body','hips',ca,(.13*np.cos(a),1.0,.11*np.sin(a)),(.2*np.cos(a),.4+.25*q.rand(),.2*np.sin(a)),.014,.01,.006)
    m.ell('body','chest','#1a0407',(0,1.5,.17),(.07,.15,.08),.03,cut=1); m.ell('body','chest','#7e1d2b',(0,1.52,.1),(.06,.08,.05),.01)
    for x in(1,-1):
        for i in range(5): m.cap('body','chest','#a8977c',(x*.1,1.4+i*.055,.16),(x*.025,1.39+i*.055,.19),.011,.004,.006,cw=3)
    c=V(0,2.12,.02); m.cap('head','neck',sk,(0,1.72,0),(0,2.0,.0),.07,.085)
    for a in np.linspace(0,6.28,10): m.cap('head','neck',ca,(.1*np.cos(a),1.72,.09*np.sin(a)),(.09*np.cos(a+.6),1.99,.09*np.sin(a+.6)),.014,.014,.006)
    pc='#4c4638'; m.box('head','head',pc,c,(.215,.18,.15),.03); m.box('head','head',pc,c+V(0,.0,-.16),(.15,.125,.09),.04,.04); m.box('head','head','#08070a',c+V(0,.015,.17),(.165,.128,.06),.03,.008,cut=1); m.ell('head','head','#1b1a20',c+V(0,.015,.09),(.17,.135,.035),.004)
    # dentes brotando da moldura e coroa de placas quebradas
    teeth(m,c+V(0,.14,.145),.15,13,.05,.0105,depth=.0,jag=.6); teeth(m,c+V(0,-.11,.145),.15,13,.055,.0105,depth=.0,up=False,jag=.6,seed=9)
    for i in range(11): a=(i/10-.5)*2; h=.1+.14*abs(np.sin(i*1.9)); m.cap('head','head','#54616a' if i%2 else '#8c7a5a',c+V(a*.19,.17,.05-.1*(i%2)),c+V(a*.27,.18+h,.03-.1*(i%2)),.022,.003,.006)
    for i in range(14): a=q.rand()*6.28; r=.02+.035*q.rand(); m.ell('head','head',sk,c+V(.2*np.cos(a),-.15+.1*q.rand(),.11*np.sin(a)),(r*1.4,r,r),.03)
    for s in'LR': hand(m,s,sk,.15,.012,.2,'#14100d',.08,(.045,.055,.022))
    m.disp={'body':lambda p:.008*fbm(p,15,3),'hands':lambda p:.002*fbm(p,40,2)}
    def paint(v,n,c,part): c=veins(v,c,'#241325',9,.08,.6); c=grime(v,c,.45); c=blood(v,c,(0,1.5,.16),.2); c=blood(v,c,(0,1.99,.16),.14,.8); return c
    m.paint=paint; return m
def banido():
    m=M(); skeleton(m,.98,1.68,1.18,1,1.85,.25,.23,.11,.3); J=m.J; sk='#837c84'; cl='#26242c'; pa='#a69f8c'
    m.ell('body','hips',cl,(0,1.0,0),(.19,.16,.15)); m.cap('body','spine',cl,(0,1,0),(0,1.35,-.02),.15,.17,.07,wr=.008); m.ell('body','chest',cl,(0,1.52,-.03),(.24,.24,.18),.08,wr=.01); m.ell('body','chest',cl,(0,1.66,-.1),(.18,.13,.13),.08)
    arms(m,cl,(.085,.066,.055),upto=.8,wr=.008); legs(m,cl,(.095,.065,.05),'#151318',.16,.048,wr=.006)
    for a in np.linspace(0,6.28,15): L=.45+.25*abs(np.sin(a*3.1)); m.cap('body','hips',cl,(.16*np.cos(a),1.0,.13*np.sin(a)),(.24*np.cos(a),1.0-L,.2*np.sin(a)),.05,.012,.03,wr=.008)
    q=np.random.RandomState(2)
    for i in range(34): a=q.rand()*6.28; y=.75+q.rand()*.95; r=.2 if y>1.2 else .185; m.box('body','chest' if y>1.35 else 'spine' if y>1 else 'hips',pa,(r*1.05*np.cos(a),y,-.02+r*.85*np.sin(a)),(.05,.075,.0075),.003,.004,rot=(q.rand()*.7-.35,1.57-a,q.rand()*1.2-.6),cw=3)
    c=V(0,1.95,.06); m.ell('head','head',cl,c+V(0,.015,-.035),(.145,.19,.17),.02,wr=.006); m.cap('head','neck',cl,c+V(0,-.12,-.07),c+V(0,-.27,-.1),.125,.17,.06,wr=.008); m.ell('head','head','#0a090b',c+V(0,-.035,.12),(.1,.155,.17),.02,cut=1); m.cap('head','neck',sk,(0,1.64,-.02),(0,1.88,.03),.05,.047,.004); skull(m,c+V(0,-.01,-.01),1.08,sk,1.2,eyes='void',thin=1)
    m.ell('head','jaw','#1a0506',c+V(0,-.066,.11),(.036,.022,.05),.01,cut=1); teeth(m,c+V(0,-.046,.098),.032,8,.02,.005,depth=.02); teeth(m,c+V(0,-.086,.094),.03,8,.018,.005,depth=.02,up=False,bone='jaw',seed=6)
    for i in range(5): x=(i-2)*.014; m.cap('head','jaw','#0d0a0b',c+V(x,-.04,.113-abs(x)*.4),c+V(x+.005,-.095,.106-abs(x)*.4),.0028,.0028,.002,cw=4)
    hand(m,'L',sk,.14,.01,.2,'#1c1714',.05)
    h=J['haR']; m.cap('hands','faR',sk,J['faR']*.3+h*.7,h,.04,.05); ir='#3a3330'  # carimbo de ferro fundido no braço
    for i in range(8): a=i*.78; m.ell('hands','haR',sk,h+V(.05*np.cos(a),-.02,.05*np.sin(a)),(.026,.05,.026),.02)
    m.cap('hands','haR',ir,h,h+V(0,-.26,0),.036,.036,.01); m.cap('hands','haR',ir,h+V(0,-.26,0),h+V(0,-.34,0),.07,.12,.02); m.box('hands','haR',ir,h+V(0,-.42,0),(.145,.06,.145),.02,.01); m.box('hands','haR','#4a0907',h+V(0,-.487,0),(.13,.016,.13),.006,.004)
    m.disp={'body':lambda p:.004*fbm(p,20,2),'head':lambda p:.0013*fbm(p,55,2),'hands':lambda p:.002*fbm(p,35,2)}
    def paint(v,n,c,part):
        c=veins(v,c,'#2e2433',10,.06,.5); c=grime(v,c,.45); c=blood(v,c,(0,1.87,.17),.1)
        if part=='hands': c=blood(v,c,tuple(h+V(0,-.5,0)),.2)
        if part=='head': # marca de proibido queimada na testa
            d=np.hypot(v[:,0],v[:,1]-c0[1]-.065); t=((np.abs(d-.03)<.0045)|((d<.03)&(np.abs(v[:,0]-(v[:,1]-c0[1]-.065))<.005)))&(v[:,2]>c0[2]+.04); c[t]=hexc('#7a0d08')
        return c
    c0=c; m.paint=paint; return m
def soneca():
    # Mascote de um programa infantil de ninar: fantasia de lua crescente com gente dentro
    m=M(); skeleton(m,.84,1.5,1.12,1,1.72,.3,.3,.17,.26); J=m.J; az='#24434c'; lu='#a3966c'; sk='#a9a39a'; es='#a8862f'; ca='#4a1512'; m.cfg['head']=(.0068,20000); m.cfg['body']=(.014,18000)
    m.ell('body','hips',az,(0,.88,0),(.3,.25,.25)); m.ell('body','spine',az,(0,1.06,.03),(.31,.3,.27),.1); m.ell('body','chest',az,(0,1.33,-.01),(.28,.25,.22),.1); m.ell('body','neck',az,(0,1.5,0),(.18,.12,.16),.08)
    legs(m,az,(.15,.115,.1),az,.15,.095); arms(m,az,(.105,.085,.07))
    q=np.random.RandomState(12)
    for i in range(16): a=q.rand()*6.28; y=.7+q.rand()*.7; r=.05+q.rand()*.05; w=.27*np.sqrt(max(.1,1-((y-1.05)/.62)**2)); m.ell('body','chest' if y>1.15 else 'spine',az,(w*np.cos(a),y,w*.85*np.sin(a)),(r,r*.7,r),.05)
    # ziper arrebentado: carne e costelas onde devia haver enchimento
    m.ell('body','chest','#2a0707',(.03,1.2,.27),(.06,.24,.1),.03,cut=1,cw=2); m.ell('body','spine',ca,(.03,1.16,.16),(.075,.2,.06),.02)
    for i in range(8):
        y=1.02+i*.05
        for x in(1,-1): m.cap('body','chest' if y>1.15 else 'spine','#b3a486',(.03+x*.085,y,.235),(.03+x*.012,y-.012,.262),.0085,.004,.004,cw=3)
    for i in range(19):
        y=.97+i*.026; w=.072*np.sqrt(max(.02,1-((y-1.2)/.25)**2))
        for x in(1,-1): m.box('body','chest' if y>1.15 else 'spine','#77745f',(.03+x*(w+.012),y,.283-.55*(y-1.15)**2-.02*(y>1.3)),(.011,.0055,.008),.002,.002,cw=4)
    # estrelas de feltro costuradas
    for X,Y,Z,rr,b in((-.17,1.32,.17,.055,'chest'),(.19,1.05,.2,.05,'spine'),(-.19,.93,.19,.045,'hips'),(.14,1.42,.15,.035,'chest')):
        for k in range(5): a=k*1.2566+.3; m.cap('body',b,es,(X,Y,Z),(X+rr*1.5*np.cos(a),Y+rr*1.5*np.sin(a),Z-.02),.024,.006,.008,cw=3)
    # capuz em meia-lua
    c=V(0,1.84,.03); H='head'; m.cap(H,'neck',az,(0,1.5,0),(0,1.68,0),.15,.13,.06); m.ell(H,'head',lu,c+V(0,.02,-.05),(.235,.275,.2),.05)
    arc=[V(0,2.0,-.02),V(.0,2.17,.0),V(0,2.31,.09),V(0,2.38,.22),V(0,2.36,.33)]
    for i in range(4): m.cap(H,'head',lu,arc[i],arc[i+1],(.19,.135,.09,.055)[i],(.135,.09,.055,.018)[i],.05)
    m.cap(H,'jaw',lu,c+V(0,-.2,.03),c+V(0,-.25,.17),.12,.07,.06); m.cap(H,'jaw',lu,c+V(0,-.25,.17),c+V(0,-.215,.27),.07,.018,.03)
    m.cap(H,'head','#3b3426',arc[4],arc[4]+V(0,-.1,.01),.003,.003,.002)
    for k in range(5): a=k*1.2566+.31; z=arc[4]+V(0,-.14,.01); m.cap(H,'head',es,z,z+V(.05*np.cos(a),.05*np.sin(a),0),.017,.005,.006,cw=3)
    # abertura rasgada e o rosto preso dentro
    m.ell(H,'head','#1a0807',c+V(0,-.03,.2),(.168,.215,.155),.022,cut=1); f=c+V(0,.02,.03); G=m.ell
    G(H,'head',sk,f+V(0,.045,.01),(.125,.125,.11),.02); G(H,'head',sk,f+V(0,-.06,.03),(.105,.11,.09),.05); G(H,'jaw',sk,f+V(0,-.235,.045),(.075,.05,.075),.05)
    for x in(1,-1):
        m.cap(H,'head',sk,f+V(x*.012,.052,.128),f+V(x*.088,.075,.085),.02,.016,.02); G(H,'head',sk,f+V(x*.082,-.025,.08),(.032,.026,.036),.03)
        m.cap(H,'head',sk,f+V(x*.088,-.04,.08),f+V(x*.066,-.2,.075),.018,.016,.025); G(H,'head','#1b0f0e',f+V(x*.047,.02,.125),(.037,.034,.05),.014,cut=1); G(H,'head','#cfcabb',f+V(x*.047,.016,.088),(.023,.023,.023),.002,cw=4); G(H,'head','#0b0706',f+V(x*.046,.013,.11),(.0065,.0065,.004),.001,cw=4)
        G(H,'head',sk,f+V(x*.047,-.02,.098),(.03,.006,.014),.008); G(H,'head',sk,f+V(x*.047,.049,.1),(.031,.007,.016),.008)
        for i in range(3): m.cap(H,'head',sk,f+V(x*.01,.085+i*.02,.118-i*.01),f+V(x*.075,.092+i*.022,.08-i*.01),.005,.004,.008); m.cap(H,'head',sk,f+V(x*(.03+i*.014),-.03-i*.012,.118-i*.012),f+V(x*(.066+i*.009),-.1-i*.02,.095-i*.008),.006,.005,.009)
    m.cap(H,'head',sk,f+V(0,.045,.12),f+V(0,-.03,.148),.012,.019,.016)
    for x in(1,-1): G(H,'head',sk,f+V(x*.019,-.034,.13),(.013,.012,.014),.01); G(H,'head','#160807',f+V(x*.01,-.045,.142),(.006,.006,.01),.003,cut=1)
    G(H,'head','#150304',f+V(0,-.145,.12),(.062,.09,.09),.014,cut=1)
    for k in range(18): a=k/18*6.28; b=a+.36; P=lambda a:f+V(.066*np.cos(a),-.145+.094*np.sin(a),.108+.012*np.sin(a)-.025*abs(np.cos(a))); m.cap(H,'head' if np.sin(a)>-.3 else 'jaw','#5b3836',P(a),P(b),.0095,.0095,.006)
    teeth(m,f+V(0,-.06,.113),.044,9,.026,.0075,depth=.022,jag=.25); teeth(m,f+V(0,-.228,.098),.038,8,.022,.007,depth=.018,up=False,bone='jaw',jag=.3,seed=7)
    for k in range(26):
        a=k/26*6.28; u=V(np.cos(a)*.172,np.sin(a)*.218-.03,0); z=.115-.05*abs(np.cos(a))+.02*np.sin(a); m.cap(H,'head' if u[1]>-.15 else 'jaw','#1c1512',c+u+V(0,0,z),c+u*.8+V(0,-.005,z-.02),.0042,.0035,.003,cw=4)
    for s in'LR':
        x=1 if s=='L' else -1; h=J['ha'+s]; g=(h-J['fa'+s])/np.linalg.norm(h-J['fa'+s]); m.ell('hands','ha'+s,az,h+g*.03,(.085,.1,.085),.03); hand(m,s,sk,.15,.0115,.22,'#2a2118',.04,(.05,.085,.024))
        for i in range(8): a=i*.785; b=h+g*.085+V(.065*np.cos(a),0,.065*np.sin(a)); m.cap('hands','ha'+s,az,b,b+g*(.05+.04*q.rand()),.018,.003,.012)
    m.disp={'body':lambda p:.008*fbm(p,11,3),'head':lambda p:.0018*fbm(p,34,2)}
    def fur(v,n,part):
        if part=='hands': return np.clip(1-np.minimum(*[np.linalg.norm(v-J['ha'+s],axis=1) for s in'LR'])/.13,0,1)**.5
        if part=='body': return 1-np.clip(1.35-np.hypot((v[:,0]-.03)/.1,(v[:,1]-1.2)/.27),0,1)*(v[:,2]>.05)
        d=np.hypot(v[:,0]/.18,(v[:,1]-c[1]+.03)/.228); return np.where(v[:,2]>.06,np.clip((d-.95)*5,0,1),1.)
    m.fur=fur
    def paint(v,n,c_,part):
        k=c_; k=grime(v,k,.5,'#1a1712',5); k=blood(v,k,(.03,1.1,.28),.24,.9); k=k*np.where((k[:,0]>2*k[:,1]),.55,1)[:,None]; k=blood(v,k,(0,1.6,.17),.13,.8)
        if part=='head': k=veins(v,k,'#4a3a4a',14,.05,.35)
        for s in'LR': k=blood(v,k,tuple(J['ha'+s]+V(0,-.16,.02)),.15,.8)
        return k
    m.paint=paint; return m
def person(id):
    cfg=dict(iara=dict(sk='#8a5a40',top='#7d807c',leg='#39424c',h=.96,f=1),tonho=dict(sk='#a87c5e',top='#5a4b28',leg='#2b3340',h=1.03,f=0),bia=dict(sk='#5d3d2c',top='#34453a',leg='#23252b',h=.95,f=1),celso=dict(sk='#6f4a35',top='#242f42',leg='#1e222b',h=1.02,f=0))[id]
    m=M(); skeleton(m,.93,1.42,.56,1,1.53,.23,.19 if cfg['f'] else .21,.095,.3); J=m.J; sk,tp,lg=cfg['sk'],cfg['top'],cfg['leg']; w=.9 if cfg['f'] else 1.06
    m.ell('body','hips',lg,(0,.95,0),(.155,.12,.115)); m.cap('body','spine',tp,(0,1.02,0),(0,1.2,0),.125*w,.135*w,.05,wr=.007); m.ell('body','chest',tp,(0,1.3,-.005),(.185*w,.17,.128),.07,wr=.007)
    if cfg['f']: m.ell('body','chest',tp,(.065,1.28,.09),(.06,.06,.05),.05); m.ell('body','chest',tp,(-.065,1.28,.09),(.06,.06,.05),.05)
    m.cap('body','chest',tp,(-.13,1.415,0),(.13,1.415,0),.06,.06,.05); arms(m,tp,(.066*w,.052*w,.044),upto=.88,wr=.007,wf=22); legs(m,lg,(.088,.062,.052),'#16130f',.13,.047,wr=.006,wf=20)
    m.cap('head','neck',sk,(0,1.4,-.01),(0,1.55,.01),.056*w,.052*w); c=V(0,1.63,.015); skull(m,c,1.,sk,.92 if cfg['f'] else 1.05,eyes='eye')
    for dy,z,cc in((-.052,.0865,'#6b3a30'),(-.062,.084,'#7a4438')): m.cap('head','jaw' if dy<-.055 else 'head',cc,c+V(-.019,dy,z),c+V(.019,dy,z),.0058,.0058,.004)
    for x in(1,-1): m.cap('head','head','#17100c',c+V(x*.016,.03,.0935),c+V(x*.048,.032,.078),.0042,.003,.003,cw=3)
    ha='#15100d'; hr=dict(wr=.006,wf=60)
    if id!='celso': m.ell('head','head',ha,c+V(0,.056,-.028),(.085,.085,.099),.008,**hr)
    if id=='iara': m.ell('head','head',ha,c+V(0,.03,-.14),(.045,.05,.045),.02,**hr); m.box('body','chest','#8b1d1a',(.08,1.33,.118),(.022,.007,.02),.003,.002,cw=4); m.box('body','chest','#8b1d1a',(.08,1.33,.118),(.007,.022,.02),.003,.002,cw=4)
    if id=='tonho': m.ell('head','head','#a3561e',c+V(0,.075,-.01),(.098,.085,.115),.006); m.cap('head','head','#a3561e',c+V(-.05,.055,.1),c+V(.05,.055,.1),.012,.012,.02); m.cap('head','jaw','#241a14',c+V(-.03,-.085,.07),c+V(.03,-.085,.07),.018,.018,.02,**hr); m.ell('body','hips','#4b331f',(0,1.0,0),(.168,.028,.132),.008)
    if id=='bia': m.cap('head','neck',ha,c+V(0,.02,-.09),c+V(0,-.2,-.13),.05,.02,.02,**hr); m.ell('head','head','#6e1d17',c+V(0,.066,-.01),(.09,.074,.105),.005); m.cap('head','head','#6e1d17',c+V(-.035,.05,.11),c+V(.035,.05,.11),.016,.016,.02); m.box('body','chest','#6e1d17',(0,1.24,-.2),(.155,.19,.09),.04,.01,wr=.006)
    if id=='celso': m.cap('head','head','#1a2234',c+V(0,.06,-.01),c+V(0,.1,-.01),.096,.1,.006); m.cap('head','head','#0c0d10',c+V(-.045,.05,.095),c+V(.045,.05,.095),.011,.011,.015); m.cap('head','head','#201612',c+V(-.022,-.04,.099),c+V(.022,-.04,.099),.0065,.0065,.004,cw=3); m.ell('body','hips','#0e0e10',(0,1.0,0),(.168,.028,.132),.008)
    for s in'LR': hand(m,s,sk,.075,.0088,.35)
    m.disp={'body':lambda p:.0025*fbm(p,24,2),'head':lambda p:.0005*fbm(p,90,1)}
    def paint(v,n,c,part): c=grime(v,c,.32); return blood(v,c,(.1,1.1,.12),.09,.6) if part=='body' else c*(1+.1*fbm(v,40,2)[:,None])
    m.paint=paint; return m
ALL=dict(inquilino=inquilino,garca=garca,sapo=sapo,rei=rei,banido=banido,soneca=soneca,**{i:(lambda i=i:person(i)) for i in('iara','tonho','bia','celso')})
def pack(ps):
    v,n,c,W,f=[np.concatenate([p[i] for p in ps]) for i in range(4)]+[None]; o=0; F=[]
    for p in ps: F.append(p[4]+o); o+=len(p[0])
    f=np.concatenate(F); lo,hi=v.min(0),v.max(0); idx=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,idx,1)**1.5; w/=w.sum(1,keepdims=True); w8=np.round(w*255).astype(int); w8[:,0]+=255-w8.sum(1)
    z=lambda a,t:np.ascontiguousarray(a.astype(t)).tobytes(); four=lambda a:np.hstack([a,np.zeros((len(a),1),a.dtype)])
    raw=z(four(np.round((v-lo)/(hi-lo)*65535)),'<u2')+z(four(np.round(n*127)),'i1')+z(np.round(np.hstack([c[:,:3]**2.2,c[:,3:]])*255),'u1')+z(idx,'u1')+z(w8,'u1')+z(f,'<u4' if len(v)>65535 else '<u2')
    return dict(n=len(v),i=f.size,lo=lo.round(4).tolist(),hi=hi.round(4).tolist(),d=base64.b64encode(raw).decode())
def run(k):
    m=ALL[k](); b=[p for p in(mesh(m,'body'),mesh(m,'hands')) if p]; h=[mesh(m,'head')]; r=dict(j={a:m.J[a].round(4).tolist() for a in BONES},body=pack(b),head=pack(h)); print(k,r['body']['n'],r['head']['n'],flush=True); return k,r
if __name__=='__main__':
    ks=sys.argv[1:] or list(ALL)
    with Pool(4) as p: R=dict(p.imap_unordered(run,ks))
    for k in ks: open(f'{OUT}/m_{k}.js','w').write(f'(self.MALHAS=self.MALHAS||{{}}).{k}='+json.dumps(R[k],separators=(',',':'))+';\n')
