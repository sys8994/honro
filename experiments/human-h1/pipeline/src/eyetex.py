"""Planar eye map, 2048 px over a 34 mm square centred on the optical axis. Dark warm grey-brown iris as in the portrait."""
import numpy as np,sys
from PIL import Image,ImageFilter
from scipy.ndimage import gaussian_filter as gf,map_coordinates
S=2048;mm=34/S;r_=np.random.default_rng(5);y,x=np.mgrid[:S,:S];X=(x-S/2+.5)*mm;Y=(S/2-y-.5)*mm;R=np.hypot(X,Y);A=np.arctan2(Y,X)
RI=float(sys.argv[2]) if len(sys.argv)>2 else 6.0;RP=RI*.36
def polar(shape,sig,seed):  # periodic noise in (radius, angle)
    n=np.random.default_rng(seed).normal(size=shape);n=gf(n,sig,mode=('nearest','wrap'));n/=n.std();return map_coordinates(n,[np.clip((R/RI)*(shape[0]-1),0,shape[0]-1),((A/(2*np.pi))%1)*shape[1]],order=1,mode='grid-wrap')
fib=polar((200,1600),(14,1.6),1)*.55+polar((200,700),(9,2.2),2)*.45;fine=polar((300,2600),(10,1.2),3);wav=polar((60,90),(3,2.2),4)
t=np.clip((R-RP)/(RI-RP),0,1);col0=np.array([.115,.070,.043]);col1=np.array([.068,.045,.032]);col2=np.array([.030,.022,.018])
mix=lambda a,b,k:a*(1-k[...,None])+b*k[...,None];ss=lambda x,a,b:(lambda q:q*q*(3-2*q))(np.clip((x-a)/(b-a),0,1))
iris=mix(np.broadcast_to(col0,(S,S,3)),col1,ss(t+wav*.05,.16,.62));iris=mix(iris,col2,ss(t+wav*.03,.70,1.02))
iris=iris*np.clip(1+.34*fib+.20*fine,.25,2.4)[...,None];col=np.exp(-((t-.30-wav*.035)/.045)**2);iris=iris*(1+.55*col[...,None]);iris*=(1-.75*np.exp(-t/.05))[...,None]
import os
DN='/home/user/human/work/donors/iris/'
if os.path.exists(DN+'iris_darkbrown_2k.png'):   # Reom iris (CC-BY), regraded: radius and pupil remapped
    d=np.asarray(Image.open(DN+'iris_darkbrown_2k.png').convert('RGB')).astype(float)/255;d=np.where(d<=.04045,d/12.92,((d+.055)/1.055)**2.4);n=d.shape[0];rp0=.245;rn=np.where(t>0,rp0+t*(.985-rp0),rp0)*n/2;yy=n/2-rn*np.sin(A);xx=n/2+rn*np.cos(A);dn=np.stack([map_coordinates(d[...,c],[yy,xx],order=1,mode='nearest') for c in range(3)],-1);lu=dn.mean(-1,keepdims=True);md=np.median(lu[(R<RI*.8)&(R>RP*1.3)]);dn=dn/md;hu=np.array([1.10,.97,.84]);base=np.array([.034,.0225,.0165]);iris=base*(dn*.45+lu/md*hu*.55)**1.15;iris*=(1+.35*np.exp(-((t-.22)/.13)**2)-.62*ss(t,.70,1.0))[...,None];iris*=(1-.75*np.exp(-t/.05))[...,None]
g=lambda s,q:(lambda n:n/n.std())(gf(np.random.default_rng(q).normal(size=(S,S)),s))
scl=np.array([.60,.545,.495])*np.ones((S,S,1));scl*=(1+.012*g(30,8)+.008*g(8,9))[...,None];side=ss(np.abs(X),6.5,14.5);scl=mix(scl,np.array([.52,.30,.235]),side*.75)
v=np.zeros((S,S),np.float32)   # veins creep in from both corners
from PIL import ImageDraw
im=Image.new('L',(S,S),0);d=ImageDraw.Draw(im)
for k in range(150):
    sg=r_.choice([-1,1]);px,py=sg*r_.uniform(12.5,15.5),r_.normal()*6.5;an=np.pi*(sg>0)+r_.normal()*.35;w=r_.uniform(1.,3.2);L=r_.uniform(2.5,7.5);st=.12
    for i in range(int(L/st)):
        nx,ny=px+np.cos(an)*st,py+np.sin(an)*st;d.line([(px/mm+S/2,S/2-py/mm),(nx/mm+S/2,S/2-ny/mm)],fill=int(150*(1-i*st/L)+30),width=max(1,int(w*(1-.6*i*st/L))));px,py=nx,ny;an+=r_.normal()*.19
v=gf(np.asarray(im)/255.,1.3);scl=mix(scl,np.array([.58,.16,.12]),np.clip(v*.42,0,.5)*ss(np.abs(X),6.3,9.5))
k=ss(R+.12*g(26,12)*.5,RI-.62,RI+.78);im=mix(iris,scl,k);im*=(1-.42*np.exp(-((R-RI)/.42)**2))[...,None];pup=ss(R+.02*g(20,14),RP-.06,RP+.10);im=mix(np.full((S,S,3),.0035),im,pup)
im=np.clip(im,0,1);s=np.where(im<=.0031308,im*12.92,1.055*im**(1/2.4)-.055);Image.fromarray((s*255+.5).astype(np.uint8)).save(sys.argv[1])
