import numpy as np
from PIL import Image
import sys;sys.path.insert(0,'tools')
from textures import fnoise
H,W=480,2560
y,x=np.mgrid[0:H,0:W];u=x/W;v=y/H
def c(s):return np.array([int(s[i:i+2],16)/255 for i in(0,2,4)])
base=c('7f86ea')*(1-v[...,None])+c('a9b2fb')*v[...,None]
base=base*(1-.35*np.exp(-((u-.5)/.35)**2)[...,None])+c('8f9bf6')*.35*np.exp(-((u-.5)/.35)**2)[...,None]
# sky inside soft circles
n=fnoise(H*2,W,1.75,77,ax=1,ay=2.4)[:H];n2=fnoise(H*2,W,1.2,78,ay=1.6)[:H]
cl=np.clip((n+.35*n2-.1+ (v-.45)*1.6)*.9,0,1)[...,None]
sky=(c('6fa9f5')*(1-v[...,None])+c('cfe4ff')*v[...,None]);warm=c('ffe9d6')
cloud=np.clip(.92+.1*n2,0,1)[...,None]*(c('ffffff')*(1-v[...,None]*.5)+warm*v[...,None]*.5)
inside=sky*(1-cl)+cloud*cl
m=np.zeros((H,W))
for cx,cy,r in[(330,150,210),(560,300,235),(2050,170,230),(2290,330,200)]:
    d=np.hypot(x-cx,y-cy);m=np.maximum(m,np.clip((r-d)/2.5,0,1)*(.96-.25*np.clip((d/r-.75)/.25,0,1)))
    base=base+ (np.exp(-((d-r)/26)**2)*(d>r)*.12)[...,None]
img=base*(1-m[...,None])+inside*m[...,None]
wv=(.012*np.sin(u*61+np.sin(u*17)*2))[...,None];img=img*(1+wv)
Image.fromarray((np.clip(img,0,1)*255).astype('uint8')).save('/tmp/banner_bg.png')
