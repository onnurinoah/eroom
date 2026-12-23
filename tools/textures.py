# Tileable material textures (albedo + height). All original, procedural.
import numpy as np, sys
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
OUT='tex/'
def fnoise(h,w,beta,seed,ax=1.,ay=1.,lo=0,hi=1e9):
    r=np.random.default_rng(seed);f=np.fft.fft2(r.normal(size=(h,w)))
    ky=np.fft.fftfreq(h)*h*ay;kx=np.fft.fftfreq(w)*w*ax;K=np.sqrt(kx[None]**2+ky[:,None]**2);K[0,0]=1
    m=K**(-beta);m[(K<lo)|(K>hi)]=0;m[0,0]=0
    n=np.fft.ifft2(f*m).real;return (n-n.mean())/n.std()
def save(n,a,q=82):Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8')).save(OUT+n+'.webp',quality=q,method=6)
def hx(s):return np.array([int(s[i:i+2],16)/255 for i in(0,2,4)])
def blur(a,s):
    h,w=a.shape;ky=np.fft.fftfreq(h);kx=np.fft.fftfreq(w);g=np.exp(-2*(np.pi*s)**2*(kx[None]**2+ky[:,None]**2));return np.fft.ifft2(np.fft.fft2(a)*g).real
def carpet():
    N=512;r=np.random.default_rng(1);base=np.zeros((N,N));hgt=np.zeros((N,N))
    rows=128;px=N//rows
    for y in range(rows):
        x=0;off=r.integers(0,N)
        while x<N:
            L=int(r.integers(6,26));v=r.normal();xs=(np.arange(x,min(N,x+L))+off)%N
            base[y*px:(y+1)*px,xs]=v;x+=L
    yy=np.arange(N)%px;hgt=np.sin((yy+.5)/px*np.pi)[:,None]*(.75+.25*np.sin(np.arange(N)*2*np.pi/8)[None])
    base=blur(base,.8);c=.40+.055*base+.02*fnoise(N,N,1.2,2)+.02*r.normal(size=(N,N))
    col=np.stack([c*1.0,c*.985,c*.965],-1);save('carpet',col,72);save('carpet_h',.5+.32*(hgt-.6)+.06*base,60)
def planks(name,H,W,rows,seed,light,dark,minL,maxL,gain=1.):
    r=np.random.default_rng(seed);ph=H//rows;alb=np.zeros((H,W,3));hgt=np.ones((H,W))*.6;L0,D0=hx(light),hx(dark)
    g1=fnoise(H*2,W,1.1,seed+1,ax=9,ay=1);g2=fnoise(H*2,W,.6,seed+2,ax=26,ay=1,lo=20);ring=fnoise(H*2,W,1.9,seed+3,ax=5,ay=1)
    for y in range(rows):
        cuts=[];x=0
        while x<W-minL:
            L=int(r.integers(minL,maxL));cuts.append((x,min(W,x+L)));x+=L
        if x<W:cuts[-1]=(cuts[-1][0],W)
        sh=int(r.integers(0,W))
        for a,b in cuts:
            xs=(np.arange(a,b)+sh)%W;oy=int(r.integers(0,H));ox=int(r.integers(0,W));yy=(np.arange(ph)+oy)[:,None];xx=((np.arange(a,b)*1+ox)%W)[None]
            G1=g1[yy,xx];G2=g2[yy,xx];R=ring[yy,xx];rr=np.sin(R*5+G1*.6)*.5+.5
            tone=np.clip(.5+r.normal()*.2,0,1);t=np.clip(.42+.16*G1*.6+.2*(rr-.5)+.1*G2*.6+(tone-.5)*.6,0,1)[...,None]
            hue=1+np.array([.02,0,-.03])*r.normal();c=(D0*(1-t)+L0*t)*hue
            pores=(G2>1.35)[...,None]*.12;c=c*(1-pores)
            Y=np.arange(y*ph,(y+1)*ph)
            alb[np.ix_(Y,xs)]=c;h=.62+.03*G1-.05*(G2>1.35)+r.normal()*.02
            e=np.minimum(np.arange(ph),np.arange(ph)[::-1])[:,None];ex=np.minimum(np.arange(b-a),np.arange(b-a)[::-1])[None]
            m=np.clip(np.minimum(e,ex)/2.2,0,1);h=h*(.35+.65*m);hgt[np.ix_(Y,xs)]=h
            alb[np.ix_(Y,xs)]*=(.55+.45*np.clip(np.minimum(e,ex)/1.6,0,1))[...,None]
    save(name,alb,84);save(name+'_h',hgt,75)
def pebble():
    N=512;n=fnoise(N,N,0,5,lo=14,hi=52);m=fnoise(N,N,1.,6,lo=30,hi=120);h=np.tanh(np.maximum(n,-.4)*1.1)*.5+.12*m
    h=(h-h.min())/(h.max()-h.min());save('pebble_h',h,72)
def perf():
    N=256;k=16;y,x=np.mgrid[0:N,0:N];d=np.hypot((x%k)-k/2+.5,(y%k)-k/2+.5);dot=np.clip((2.9-d)/1.2,0,1)
    a=.9-.34*dot;a=np.where((x<2)|(y<2),a*.86,a);save('perf',np.stack([a,a*.985,a*.955],-1),88)
def brick():
    H,W=512,1024;r=np.random.default_rng(9);rows=16;bh=H//rows;bw=W//4;alb=np.zeros((H,W,3));hg=np.zeros((H,W));n=fnoise(H,W,1.1,10);f=fnoise(H,W,.4,11)
    mortar=np.array([.60,.575,.54])
    for y in range(rows):
        off=int(r.integers(0,bw)) if y%2 else int(r.integers(0,bw))
        for i in range(4):
            xs=(np.arange(bw)+i*bw+off)%W;Y=np.arange(y*bh,(y+1)*bh);e=np.minimum(np.arange(bh),np.arange(bh)[::-1])[:,None];ex=np.minimum(np.arange(bw),np.arange(bw)[::-1])[None]
            edge=np.minimum(e+n[np.ix_(Y,xs)]*.5,ex+n[np.ix_(Y,xs)]*.5);m=np.clip((edge-1.6)/2.,0,1)
            v=.80+r.normal()*.045;c=np.array([v,v*.975,v*.935])*(1+.02*r.normal()*np.array([1,0,-1]));dep=r.uniform(.72,1)
            tx=(1+.03*n[np.ix_(Y,xs)]+.02*f[np.ix_(Y,xs)])
            alb[np.ix_(Y,xs)]=(c*m[...,None]+mortar*(1-m[...,None]))*tx[...,None];hg[np.ix_(Y,xs)]=m*(dep+.035*f[np.ix_(Y,xs)]+.05*n[np.ix_(Y,xs)]*.5)
    save('brick',alb,82);save('brick_h',hg*.95,78)
def concrete():
    N=1024;a=fnoise(N,N,1.7,21);b=fnoise(N,N,1.0,22);c=fnoise(N,N,.2,23);v=.305+.036*a+.022*b+.012*c
    r=np.random.default_rng(24);sp=(blur((r.random((N,N))>.9993)*1.,.8)*6);v=v+sp*.06
    save('concrete',np.stack([v*1.02,v,v*.965],-1),80)
    rough=.40+.07*a+.05*fnoise(N,N,1.2,25)+.02*c;save('concrete_r',np.clip(rough,.12,.8),75)
def darkc():
    N=512;a=fnoise(N,N,1.4,31);b=fnoise(N,N,.5,32);v=.5+.08*a+.05*b;y=np.arange(N)
    board=np.repeat(np.random.default_rng(33).normal(size=8)*.05,N//8)[:,None];v=v+board;v*=np.where((y%(N//8))<2,.7,1)[:,None];save('board',np.stack([v]*3,-1),78)
jobs=[carpet,pebble,perf,brick,concrete,darkc]
def J(i):
    if i<len(jobs):jobs[i]()
    elif i==6:planks('oak',1024,1024,16,41,'e4bd8a','b58350',150,420)
    else:planks('lam',1024,1024,8,51,'d99a5e','a9683a',340,900)
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex:list(ex.map(J,range(8)))
