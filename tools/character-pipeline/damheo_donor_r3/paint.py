# Damheo donor R3 — step 2: skin maps in the new UV (numpy only). Donor maps are CC0.
import os, sys, math, numpy as np
from PIL import Image
SCR=os.environ.get('SCRATCH','/tmp/damheo-donor-r3'); DON=os.environ.get('DONOR_DIR','/tmp/donors/european-man-head')
R=int(sys.argv[1]) if len(sys.argv)>1 else 2048
D=np.load(SCR+'/tri.npz'); co,nr,tv,tl,uo,un,extv=D['co'],D['nr'],D['tri_v'],D['tri_l'],D['uo'],D['un'],D['ext']
def load(p): return (np.asarray(Image.open(p).convert('RGB'),dtype=np.float32)/255.0)[::-1]
dif=load(DON+'/tex_diffuse.png'); nrm=load(DON+'/tex_normal.png'); orm=load(DON+'/tex_orm.png')
tid=-np.ones((R,R),np.int32); bary=np.zeros((R,R,3),np.float32)
P=un[tl]*R
for i in range(len(tl)):
    a,b,c=P[i]
    x0=int(max(0,math.floor(min(a[0],b[0],c[0])))); x1=int(min(R-1,math.ceil(max(a[0],b[0],c[0]))))
    y0=int(max(0,math.floor(min(a[1],b[1],c[1])))); y1=int(min(R-1,math.ceil(max(a[1],b[1],c[1]))))
    if x1<x0 or y1<y0: continue
    xs,ys=np.meshgrid(np.arange(x0,x1+1)+0.5,np.arange(y0,y1+1)+0.5)
    den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(den)<1e-12: continue
    l1=((b[1]-c[1])*(xs-c[0])+(c[0]-b[0])*(ys-c[1]))/den; l2=((c[1]-a[1])*(xs-c[0])+(a[0]-c[0])*(ys-c[1]))/den; l3=1-l1-l2
    m=(l1>=-1e-4)&(l2>=-1e-4)&(l3>=-1e-4)
    if not m.any(): continue
    tid[y0:y1+1,x0:x1+1][m]=i; bary[y0:y1+1,x0:x1+1][m]=np.stack([l1[m],l2[m],l3[m]],-1)
cov=tid>=0; T=tid[cov]; B=bary[cov]
pos=(co[tv[T]]*B[...,None]).sum(1); nor=(nr[tv[T]]*B[...,None]).sum(1); nor/=np.linalg.norm(nor,axis=1,keepdims=True)
ouv=(uo[tl[T]]*B[...,None]).sum(1); ext=(extv[tv[T]]*B).sum(1)
def sample(img,uv):
    h,w,_=img.shape; x=np.clip(uv[:,0]*w-0.5,0,w-1.001); y=np.clip(uv[:,1]*h-0.5,0,h-1.001)
    x0=x.astype(int); y0=y.astype(int); fx=(x-x0)[:,None]; fy=(y-y0)[:,None]
    return img[y0,x0]*(1-fx)*(1-fy)+img[y0,x0+1]*fx*(1-fy)+img[y0+1,x0]*(1-fx)*fy+img[y0+1,x0+1]*fx*fy
col=sample(dif,ouv); rough=sample(orm,ouv)[:,1]
def tbn(uvs):
    p0,p1,p2=co[tv[:,0]],co[tv[:,1]],co[tv[:,2]]; u0,u1,u2=uvs[tl[:,0]],uvs[tl[:,1]],uvs[tl[:,2]]
    e1,e2=p1-p0,p2-p0; d1,d2=u1-u0,u2-u0
    r=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; r=np.where(abs(r)<1e-12,1e-12,r)
    return (e1*d2[:,1:2]-e2*d1[:,1:2])/r[:,None],(e2*d1[:,0:1]-e1*d2[:,0:1])/r[:,None]
def ortho(Tt,Bt,N):
    Tt=Tt-N*(Tt*N).sum(1,keepdims=True); Tt/=np.linalg.norm(Tt,axis=1,keepdims=True)+1e-12
    s=np.sign((np.cross(N,Tt)*Bt).sum(1,keepdims=True)); s[s==0]=1
    return Tt,np.cross(N,Tt)*s
To,Bo=tbn(uo); Tn,Bn=tbn(un)
to,bo=ortho(To[T],Bo[T],nor); tn,bn=ortho(Tn[T],Bn[T],nor)
nts=sample(nrm,ouv)*2-1
nobj=to*nts[:,0:1]+bo*nts[:,1:2]+nor*nts[:,2:3]
x,y,z=pos[:,0],pos[:,1],pos[:,2]; ax=np.abs(x)
def ss(a,b,t): t=np.clip((t-a)/(b-a),0,1); return t*t*(3-2*t)
def vnoise(p,scale,seed=0):
    g=np.random.default_rng(seed).random((64,64,64)).astype(np.float32)
    q=p*scale; i=np.floor(q).astype(int); f=q-i; f=f*f*(3-2*f); out=0
    for dx in (0,1):
        for dy in (0,1):
            for dz in (0,1):
                w=(f[:,0] if dx else 1-f[:,0])*(f[:,1] if dy else 1-f[:,1])*(f[:,2] if dz else 1-f[:,2])
                out=out+w*g[(i[:,0]+dx)%64,(i[:,1]+dy)%64,(i[:,2]+dz)%64]
    return out
def fbm(p,scale,oct=3,seed=0):
    s=0;a=0.5;t=0
    for k in range(oct): s+=a*vnoise(p,scale*(2**k),seed+k); t+=a; a*=0.5
    return s/t
F=ss(0.0,0.35,-nor[:,1])
lum0=col.mean(1); sat0=col.max(1)-col.min(1)
height=np.zeros(len(pos),np.float32)
# ---------- neck extension + shirt-edge residue fill ----------
ringm=(ext>0.02)&(ext<0.3)
nref=(z>1.43)&(z<1.47)&(ax<0.045)&(y<0.0)&(sat0>0.15)
neck_avg=np.median(col[nref],0); print('neck avg',neck_avg)
resid=ss(0.10,0.04,sat0)*ss(0.70,0.80,lum0)*ss(1.47,1.45,z)*(ax<0.09)
fw=np.maximum(ss(0.0,0.5,ext),resid)
col=col*(1-fw[:,None])+(neck_avg*(0.97+0.06*fbm(pos,80,2,6))[:,None])*fw[:,None]
rough=rough*(1-fw)+0.55*fw
nobj=nobj*(1-fw[:,None])+nor*fw[:,None]
# ---------- hair / stubble masks from donor paint (grey, low saturation) ----------
grey=ss(0.17,0.08,col.max(1)-col.min(1))*(1-fw)
scalp=grey*np.maximum(ss(1.575,1.60,z),ss(-0.035,0.0,y)*ss(1.50,1.53,z))     # buzz-cut area
beard0=grey*(1-scalp)*ss(1.53,1.50,z)
# ---------- skin tone: weathered tan (portrait lit skin ~ .77 .59 .48) ----------
skin=col*np.array([0.90,0.86,0.80])
red=np.clip((col[:,0]-col[:,1])-0.19,0,1)[:,None]*3.0
neutral=skin.mean(1,keepdims=True)*np.array([1.16,0.95,0.80])
skin=skin*(1-np.clip(red,0,0.75))+neutral*np.clip(red,0,0.75)
skin*= (0.95+0.10*fbm(pos,55,3,71))[:,None]
spots=ss(0.72,0.80,fbm(pos,150,1,81))*ss(0.2,0.4,F)
skin=skin*(1-0.16*spots[:,None])+0.16*spots[:,None]*np.array([0.42,0.30,0.21])
exec(open(os.path.dirname(os.path.abspath(__file__))+'/features.py').read())
out=np.clip(out,0,1)
# ---------- height -> normal ----------
Hm=np.zeros((R,R),np.float32); Hm[cov]=height; Pm=np.zeros((R,R,3),np.float32); Pm[cov]=pos
def grad_axis(dx,dy):
    Hs=np.roll(np.roll(Hm,-dy,0),-dx,1); Ps=np.roll(np.roll(Pm,-dy,0),-dx,1); Cs=np.roll(np.roll(cov,-dy,0),-dx,1)
    ok=cov&Cs&(np.linalg.norm(Ps-Pm,axis=2)<0.002)
    return np.where(ok,Hs-Hm,0)[cov],np.where(ok[...,None],Ps-Pm,0)[cov]
dhu,dpu=grad_axis(1,0); dhv,dpv=grad_axis(0,1)
e1=dpu-nor*(dpu*nor).sum(1,keepdims=True); e2=dpv-nor*(dpv*nor).sum(1,keepdims=True)
a11=(e1*e1).sum(1); a12=(e1*e2).sum(1); a22=(e2*e2).sum(1); det=a11*a22-a12*a12; det=np.where(det<1e-16,1e16,det)
g=(((dhu*a22-dhv*a12)/det)[:,None]*e1+((dhv*a11-dhu*a12)/det)[:,None]*e2)*1e-3
nfin=nobj-g; nfin/=np.linalg.norm(nfin,axis=1,keepdims=True)
nts_new=np.stack([(nfin*tn).sum(1),(nfin*bn).sum(1),(nfin*nor).sum(1)],-1)
def to_img(vals,fill):
    im=np.zeros((R,R,3),np.float32); im[...]=fill; im[cov]=vals; m=cov.copy()
    for it in range(14):
        acc=np.zeros_like(im); n=np.zeros((R,R),np.float32)
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            sm=np.roll(np.roll(m,dy,0),dx,1); si=np.roll(np.roll(im,dy,0),dx,1); acc+=si*sm[...,None]; n+=sm
        new=(~m)&(n>0); im[new]=acc[new]/n[new][:,None]; m=m|new
    return im
def save(im,p): Image.fromarray((np.clip(im[::-1],0,1)*255+0.5).astype(np.uint8)).save(p)
save(to_img(out,(0.5,0.4,0.35)),SCR+'/aged_diffuse.png'); save(to_img(nts_new*0.5+0.5,(0.5,0.5,1.0)),SCR+'/aged_normal.png')
save(to_img(np.stack([np.ones_like(rough_out),rough_out,np.zeros_like(rough_out)],-1),(1,0.6,0)),SCR+'/aged_orm.png')
print('painted')
save(to_img(np.stack([scalp,scalp,scalp],-1),(0,0,0)),SCR+'/scalp_mask.png')
