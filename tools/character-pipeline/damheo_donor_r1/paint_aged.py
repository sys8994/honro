# Damheo aged-skin painter. Pure numpy. Resamples the CC0 donor textures into the new UV
# and adds age (skin tone, creases as height->normal, spots, roughness), grey hair & beard paint.
import os as _os
SCR=_os.environ.get('SCRATCH','/tmp/damheo-donor'); DON=_os.environ.get('DONOR_DIR','/tmp/donor'); REPO=_os.environ.get('HONRO_REPO','.')
import numpy as np, sys, math
from PIL import Image
R=int(sys.argv[1]) if len(sys.argv)>1 else 2048
D=np.load(SCR+'/tri.npz')
co,nr,tv,tl,uo,un=D['co'],D['nr'],D['tri_v'],D['tri_l'],D['uo'],D['un']
def load(p,lin=False):
    a=np.asarray(Image.open(p).convert('RGB'),dtype=np.float32)/255.0
    return a[::-1]  # row 0 = v 0
dif=load(DON+'/tex_diffuse.png'); nrm=load(DON+'/tex_normal.png'); orm=load(DON+'/tex_orm.png')
SH=dif.shape[0]
# ---------- rasterize new UV ----------
tid=-np.ones((R,R),np.int32); bary=np.zeros((R,R,3),np.float32)
P=un[tl]*R  # (n,3,2)
for i in range(len(tl)):
    a,b,c=P[i]
    x0=int(max(0,math.floor(min(a[0],b[0],c[0])))); x1=int(min(R-1,math.ceil(max(a[0],b[0],c[0]))))
    y0=int(max(0,math.floor(min(a[1],b[1],c[1])))); y1=int(min(R-1,math.ceil(max(a[1],b[1],c[1]))))
    if x1<x0 or y1<y0: continue
    xs,ys=np.meshgrid(np.arange(x0,x1+1)+0.5,np.arange(y0,y1+1)+0.5)
    den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(den)<1e-12: continue
    l1=((b[1]-c[1])*(xs-c[0])+(c[0]-b[0])*(ys-c[1]))/den
    l2=((c[1]-a[1])*(xs-c[0])+(a[0]-c[0])*(ys-c[1]))/den
    l3=1-l1-l2
    m=(l1>=-1e-4)&(l2>=-1e-4)&(l3>=-1e-4)
    if not m.any(): continue
    sub=tid[y0:y1+1,x0:x1+1]; sb=bary[y0:y1+1,x0:x1+1]
    sub[m]=i; sb[m]=np.stack([l1[m],l2[m],l3[m]],-1)
cov=tid>=0
print('coverage',cov.mean())
T=tid[cov]; B=bary[cov]
pos=(co[tv[T]]*B[...,None]).sum(1)
nor=(nr[tv[T]]*B[...,None]).sum(1); nor/=np.linalg.norm(nor,axis=1,keepdims=True)
ouv=(uo[tl[T]]*B[...,None]).sum(1)
def sample(img,uv):
    h,w,_=img.shape; x=np.clip(uv[:,0]*w-0.5,0,w-1.001); y=np.clip(uv[:,1]*h-0.5,0,h-1.001)
    x0=x.astype(int); y0=y.astype(int); fx=(x-x0)[:,None]; fy=(y-y0)[:,None]
    return (img[y0,x0]*(1-fx)*(1-fy)+img[y0,x0+1]*fx*(1-fy)+img[y0+1,x0]*(1-fx)*fy+img[y0+1,x0+1]*fx*fy)
col=sample(dif,ouv); rough=sample(orm,ouv)[:,1]
# tangent frames per triangle for old and new UV -> transfer donor normal map
def tbn(uvs):
    p0,p1,p2=co[tv[:,0]],co[tv[:,1]],co[tv[:,2]]
    u0,u1,u2=uvs[tl[:,0]],uvs[tl[:,1]],uvs[tl[:,2]]
    e1,e2=p1-p0,p2-p0; d1,d2=u1-u0,u2-u0
    r=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; r=np.where(abs(r)<1e-12,1e-12,r)
    Tt=(e1*d2[:,1:2]-e2*d1[:,1:2])/r[:,None]; Bt=(e2*d1[:,0:1]-e1*d2[:,0:1])/r[:,None]
    return Tt,Bt
To,Bo=tbn(uo); Tn,Bn=tbn(un)
def ortho(Tt,Bt,N):
    Tt=Tt-N*(Tt*N).sum(1,keepdims=True); Tt/=np.linalg.norm(Tt,axis=1,keepdims=True)+1e-12
    s=np.sign((np.cross(N,Tt)*Bt).sum(1,keepdims=True)); s[s==0]=1
    return Tt, np.cross(N,Tt)*s
to,bo=ortho(To[T],Bo[T],nor); tn,bn=ortho(Tn[T],Bn[T],nor)
nts=sample(nrm,ouv)*2-1
nobj=to*nts[:,0:1]+bo*nts[:,1:2]+nor*nts[:,2:3]
NFLAT_PENDING=True
# ---------- face-space helpers ----------
x,y,z=pos[:,0],pos[:,1],pos[:,2]; ax=np.abs(x)
def ss(a,b,t): t=np.clip((t-a)/(b-a),0,1); return t*t*(3-2*t)
rng=np.random.default_rng(7)
def vnoise(p,scale,seed=0):
    # smooth 3D value noise
    g=np.random.default_rng(seed).random((64,64,64)).astype(np.float32)
    q=p*scale; i=np.floor(q).astype(int); f=q-i; f=f*f*(3-2*f)
    out=0
    for dx in (0,1):
        for dy in (0,1):
            for dz in (0,1):
                w=(f[:,0] if dx else 1-f[:,0])*(f[:,1] if dy else 1-f[:,1])*(f[:,2] if dz else 1-f[:,2])
                out=out+w*g[(i[:,0]+dx)%64,(i[:,1]+dy)%64,(i[:,2]+dz)%64]
    return out
def fbm(p,scale,oct=4,seed=0):
    s=0;a=0.5;t=0
    for k in range(oct): s+=a*vnoise(p,scale*(2**k),seed+k); t+=a; a*=0.5
    return s/t
front=ss(0.0,0.35,-nor[:,1])  # faces forward
lum0=col.mean(1)
_C=np.array([0.0,-0.0335,1.575]); _q=pos-_C
_phi=np.degrees(np.arctan2(np.abs(_q[:,0]),-_q[:,1])); _el=np.degrees(np.arctan2(_q[:,2],np.hypot(_q[:,0],_q[:,1])))
hair_pre=ss(-1,1,_el-np.interp(_phi,[0,20,35,50,62,72,85,100,120,150,180],[30,29.5,26,12,-5,-6,-8,-14,-38,-50,-56]))
cheek=(np.abs(np.abs(x)-0.045)<0.01)&(np.abs(z-1.515)<0.01)&(nor[:,1]<-0.3)
neckref=(z>1.455)&(z<1.47)&(np.abs(x)<0.03)
fore=(np.abs(x)<0.03)&(z>1.572)&(z<1.598)&(nor[:,1]<-0.5)&(col.mean(1)>0.45)
skin_avg=np.median(col[fore],0)*np.array([0.94,0.93,0.94]); neck_avg=np.median(col[neckref],0)
print('skin avg',skin_avg,'neck avg',neck_avg)
featz=(np.abs(x)<0.06)&(z<1.575)&(nor[:,1]<-0.2)   # eyes/brows/mouth zone keeps donor colour
darkfill=ss(0.50,0.30,lum0)*(~featz)
nfill=ss(1.458,1.448,z)
fillc=skin_avg*(0.96+0.08*fbm(pos,80,2,5))[:,None]
fillc=np.where((z<1.50)[:,None],neck_avg*(0.97+0.06*fbm(pos,80,2,6))[:,None],fillc)
forez=ss(1.578,1.590,z)*(1-hair_pre)*ss(0.3,0.6,-nor[:,1])
fw=np.maximum(np.maximum(darkfill,nfill),forez)[:,None]
col=col*(1-fw)+fillc*fw
nflat=fw[:,0]
rough=rough*(1-nflat)+0.55*nflat
height=np.zeros(len(pos),np.float32)   # metres-ish relief in mm units
crease=np.zeros(len(pos),np.float32)   # colour darkening 0..1
def seg_dist(px,pz,A,Bq):
    ax_,az=A; bx,bz=Bq; vx,vz=bx-ax_,bz-az; L=vx*vx+vz*vz
    t=np.clip(((px-ax_)*vx+(pz-az)*vz)/L,0,1)
    return np.hypot(px-(ax_+t*vx),pz-(az+t*vz)),t
def poly_dist(px,pz,pts):
    d=np.full(px.shape,1e9); tt=np.zeros(px.shape)
    for k in range(len(pts)-1):
        dk,t=seg_dist(px,pz,pts[k],pts[k+1]); m=dk<d; d[m]=dk[m]; tt[m]=(k+t[m])/(len(pts)-1)
    return d,tt
def line(pts,depth,width,mirror=True,mask=None,taper=True,fold=0.0,fold_side=None,dark=0.35):
    global height,crease
    for s in ((1,-1) if mirror else (1,)):
        P2=[(s*a,b) for a,b in pts]
        d,t=poly_dist(x,z,P2)
        amp=np.sin(np.pi*np.clip(t,0,1))**0.6 if taper else 1.0
        g=np.exp(-(d/width)**2)*amp
        if mask is not None: g=g*mask
        height-=depth*g
        crease[:]=np.maximum(crease,g*dark)
        if fold>0:
            # soft bulge offset to one side (e.g. cheek side of nasolabial)
            off=width*2.2
            sx,sz=fold_side; P3=[(a+s*sx*off,b+sz*off) for a,b in P2]
            d2,t2=poly_dist(x,z,P3); height+=fold*np.exp(-(d2/(width*2.2))**2)*(amp if taper else 1)*(mask if mask is not None else 1)
F=front
# forehead lines (gently arched)
brk=ss(0.35,0.6,fbm(pos,140,2,91))   # broken, irregular forehead lines
for k,(zz,L,ofs) in enumerate([(1.587,0.040,0.004),(1.5955,0.046,-0.003),(1.6045,0.036,0.006),(1.6125,0.026,-0.004)]):
    pts=[(ofs-L,zz-0.0028),(ofs-L/2,zz+0.0006),(ofs,zz+0.0012),(ofs+L/2,zz+0.0003),(ofs+L,zz-0.0025)]
    line(pts,0.36-0.05*k,0.0010,mirror=False,mask=F*brk,dark=0.12)
# glabella '11' frown lines
line([(0.0055,1.566),(0.0045,1.581)],0.55,0.0009,mask=F,dark=0.30)
line([(0.0,1.571),(0.0,1.575)],0.18,0.0012,mirror=False,mask=F,dark=0.12)
# crow's feet from outer canthus
for a in (-0.35,0.0,0.35):
    ox,oz=0.049,1.553
    line([(ox,oz),(ox+0.013*math.cos(a),oz+0.013*math.sin(a))],0.6,0.0008,mask=ss(0.035,0.045,ax),dark=0.28)
# lower lid crease + tear trough
line([(0.020,1.5445),(0.030,1.5405),(0.042,1.5425),(0.050,1.547)],1.1,0.0016,mask=F,fold=0.7,fold_side=(0,1),dark=0.36)
line([(0.016,1.540),(0.024,1.533),(0.036,1.530)],0.6,0.0020,mask=F,dark=0.22)
# upper lid hooding fold
line([(0.020,1.5605),(0.032,1.5625),(0.046,1.5585)],0.30,0.0012,mask=F,dark=0.24)
# nasolabial folds (strong), cheek-side bulge
line([(0.0150,1.514),(0.021,1.501),(0.027,1.488),(0.030,1.476)],1.6,0.0019,mask=F,fold=0.9,fold_side=(1,0.25),dark=0.50)
# marionette lines
line([(0.026,1.479),(0.027,1.468),(0.025,1.458)],0.9,0.0016,mask=F,dark=0.34)
# lip vertical lines (subtle)
for xx in (0.004,0.010,0.016):
    line([(xx,1.494),(xx,1.499)],0.12,0.0005,mask=F,dark=0.08)
# cheek age lines (faint diagonal)
line([(0.040,1.520),(0.050,1.500),(0.054,1.488)],0.22,0.0016,mask=F,dark=0.12)
# neck bands
neckm=ss(1.40,1.42,z)*(1-ss(1.455,1.47,z))*ss(-0.02,0.2,-nor[:,1]+0.2)
for zz in (1.425,1.440):
    height-=0.25*np.exp(-((z-zz-0.004*np.cos(x*40))/0.0016)**2)*neckm; crease=np.maximum(crease,0.18*np.exp(-((z-zz)/0.0016)**2)*neckm)
# pores / fine skin texture & sagging micro relief
height+=0.07*(fbm(pos,900,3,11)-0.5)+0.10*(fbm(pos,260,3,21)-0.5)
# ---------- hair mask (scalp) ----------
C=np.array([0.0,-0.0335,1.575])
q=pos-C; phi=np.degrees(np.arctan2(np.abs(q[:,0]),-q[:,1]))  # 0 front .. 180 back
elev=np.degrees(np.arctan2(q[:,2],np.hypot(q[:,0],q[:,1])))
tab_phi=[0,20,35,50,62,72,85,100,120,150,180]
tab_el =[30,29.5,26,12,-5,-6,-8,-14,-38,-50,-56]
hl=np.interp(phi,tab_phi,tab_el)+2.2*(fbm(pos,180,2,31)-0.5)*2
earzone=(ax>0.062)&((((y+0.013)/0.021)**2+((z-1.532)/0.036)**2)<1.0)
hair=ss(hl-2.6,hl+2.8,elev)*(~earzone)*ss(1.43,1.46,z)
# strand field radiating to the top-knot K
K=np.array([0.0,0.004,1.668])
r=pos-K; ang=np.arctan2(r[:,0],-r[:,1])
clump=fbm(pos,70,2,44)
strand=0.5+0.5*np.sin(ang*48+9*fbm(pos,45,2,41))
fine=0.5+0.5*np.sin(ang*150+7*fbm(pos,160,2,43))
salt=fbm(pos*np.array([1,1,1]),420,2,51)
grey=0.34+0.09*strand+0.03*fine+0.10*(clump-0.5)-0.12*ss(0.42,0.28,salt)+0.05*ss(0.62,0.78,salt)
hc=np.stack([grey*0.98,grey*0.98,grey*1.0],-1)*np.array([0.88,0.86,0.84])
# hairline sparse edge: skin shows through
edge=hair*(1-ss(0.35,0.9,hair))
# ---------- beard / moustache / brows ----------
lipz=1.4975-0.010*(ax/0.03)**2          # moustache follows lip line and droops at corners
mou=ss(0.0,0.0025,z-lipz+0.0010)*(1-ss(0.0045,0.0075,z-lipz))*np.exp(-((ax/0.031)**6))*F
mou*=(1-ss(0.0,0.0025,0.0016-ax))*0.0+1   # keep philtrum
mou+=np.exp(-((ax-0.029)/0.0040)**2)*ss(1.474,1.479,z)*(1-ss(1.489,1.492,z))*F*0.85
goat=np.exp(-((ax/0.017)**4))*(1-ss(1.469,1.476,z))*ss(1.446,1.452,z)*F
soul=np.exp(-((ax/0.0065)**2))*ss(1.4735,1.4755,z)*(1-ss(1.481,1.483,z))*F
beardjaw=(1-ss(1.50,1.512,z))*ss(1.44,1.455,z)*F*(1-ss(0.06,0.07,ax))
bm=np.clip(np.maximum.reduce([mou,goat,soul]),0,1)
stubble=beardjaw*ss(0.5,0.62,fbm(pos,1500,1,61))*0.6
brow=np.exp(-(((z-(1.5655+0.0020*np.cos((ax-0.030)*60)))/0.0034)**2))*np.exp(-(((ax-0.030)/0.016)**4))*F
# ---------- skin colour ageing ----------
lum=col.mean(1,keepdims=True)
skin=col.copy()
target=np.array([0.64,0.49,0.385])   # weathered warm tan, matches the hands' vertex colour (sRGB)
skin=skin/ (np.array([0.93,0.80,0.74]))*target
skin=0.75*skin+0.25*skin.mean(1,keepdims=True)  # desaturate
blot=fbm(pos,60,3,71); skin*= (0.93+0.12*blot)[:,None]
skin*=np.array([1.0,0.985,0.97])*(1+0.05*(fbm(pos,25,2,72)-0.5))[:,None]
# reduce donor lip red / cheek pink
red=np.clip((col[:,0]-col[:,1])-0.12,0,1)[:,None]
skin=skin*(1-0.6*red)+0.6*red*skin.mean(1,keepdims=True)*np.array([1.05,0.92,0.88])
# eye-socket darkening & under-eye
sock=np.exp(-(((ax-0.031)/0.016)**2+((z-1.551)/0.010)**2))*F
skin*= (1-0.12*sock)[:,None]
# age spots
sp=fbm(pos,140,1,81); spots=ss(0.74,0.80,sp)*ss(0.2,0.4,front)*(1-hair)
skin=skin*(1-0.18*spots[:,None])+0.18*spots[:,None]*np.array([0.45,0.32,0.22])
# crease darkening
skin*= (1-0.55*crease)[:,None]
skin=np.clip(skin,0,1)
# protect eyes (white sclera / iris) from tone change
eyem=np.exp(-(((ax-0.031)/0.010)**2+((z-1.553)/0.0045)**2))*ss(0.4,0.7,lum[:,0])*(F>0.5)
skin=skin*(1-eyem[:,None])+col*eyem[:,None]*np.array([0.92,0.90,0.86])
out=skin
# beard & brows colour
bcol=np.stack([grey,grey,grey],-1)*np.array([0.86,0.85,0.84])*1.0
bd=bm*(0.88+0.12*fine)
out=out*(1-0.96*bd[:,None])+0.96*bd[:,None]*bcol
out=out*(1-stubble[:,None]*0.5)+stubble[:,None]*0.5*np.array([0.42,0.41,0.40])
browc=np.stack([grey,grey,grey],-1)*0.55
out=out*(1-0.9*brow[:,None])+0.9*brow[:,None]*browc
# hair over scalp
dens=hair*(0.35+0.65*ss(0.35,0.75,fine*0.6+strand*0.4))
dens=np.where(hair>0.9,1.0,dens)
out=out*(1-dens[:,None])+dens[:,None]*hc
out=np.clip(out,0,1)
# hair relief
height+=hair*(0.22*(strand-0.5)+0.10*(fine-0.5)+0.25*(clump-0.5))+bm*0.18*(fine-0.5)
rough_out=np.clip(rough*0.6+0.42+0.15*crease,0,1); rough_out=np.where(hair>0.5,0.62,rough_out)
rough_out=rough_out*(1-bm)+0.65*bm
# ---------- height -> normal (gradient on surface) ----------
# finite differences via texel neighbours in UV space of the new atlas
Hm=np.zeros((R,R),np.float32); Hm[cov]=height
Pm=np.zeros((R,R,3),np.float32); Pm[cov]=pos
def grad_axis(dx,dy):
    Hs=np.roll(np.roll(Hm,-dy,0),-dx,1); Ps=np.roll(np.roll(Pm,-dy,0),-dx,1); Cs=np.roll(np.roll(cov,-dy,0),-dx,1)
    ok=cov&Cs&(np.linalg.norm(Ps-Pm,axis=2)<0.002)
    return np.where(ok,Hs-Hm,0)[cov], np.where(ok[...,None],Ps-Pm,0)[cov]
dhu,dpu=grad_axis(1,0); dhv,dpv=grad_axis(0,1)
# least squares surface gradient: g such that g.dp = dh for both directions, in tangent plane
def solve(dp1,dh1,dp2,dh2):
    e1=dp1-nor*(dp1*nor).sum(1,keepdims=True); e2=dp2-nor*(dp2*nor).sum(1,keepdims=True)
    a11=(e1*e1).sum(1); a12=(e1*e2).sum(1); a22=(e2*e2).sum(1)
    det=a11*a22-a12*a12; det=np.where(det<1e-16,1e16,det)
    # g = alpha e1 + beta e2 ; g.e1=dh1, g.e2=dh2
    al=(dh1*a22-dh2*a12)/det; be=(dh2*a11-dh1*a12)/det
    return al[:,None]*e1+be[:,None]*e2
g=solve(dpu,dhu,dpv,dhv)*1e-3   # height in mm -> m ; g dimensionless slope
nflat=np.maximum(nflat,hair)
nobj=nobj*(1-nflat[:,None])+nor*nflat[:,None]
nfin=nobj-g*1.0
nfin/=np.linalg.norm(nfin,axis=1,keepdims=True)
nts_new=np.stack([(nfin*tn).sum(1),(nfin*bn).sum(1),(nfin*nor).sum(1)],-1)
# ---------- write maps with dilation ----------
def to_img(vals,fill):
    im=np.zeros((R,R,3),np.float32); im[...]=fill; im[cov]=vals
    m=cov.copy()
    for it in range(14):
        acc=np.zeros_like(im); n=np.zeros((R,R),np.float32)
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            sm=np.roll(np.roll(m,dy,0),dx,1); si=np.roll(np.roll(im,dy,0),dx,1)
            acc+=si*sm[...,None]; n+=sm
        new=(~m)&(n>0); im[new]=acc[new]/n[new][:,None]; m=m|new
    return im
outd=to_img(out,(0.5,0.4,0.35))
outn=to_img(nts_new*0.5+0.5,(0.5,0.5,1.0))
ormv=np.stack([np.ones_like(rough_out),rough_out,np.zeros_like(rough_out)],-1)
outr=to_img(ormv,(1,0.6,0))
def save(im,p,q=None):
    a=(np.clip(im[::-1],0,1)*255+0.5).astype(np.uint8); Image.fromarray(a).save(p)
save(outd,SCR+'/aged_diffuse.png'); save(outn,SCR+'/aged_normal.png'); save(outr,SCR+'/aged_orm.png')
print('done')
