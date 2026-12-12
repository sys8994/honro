# Damheo donor R3 — feature painting (exec'd inside paint.py). rest space metres; ax=|x|
def seg_dist(px,pz,A_,B_):
    a0,a1=A_; b0,b1=B_; vx,vz=b0-a0,b1-a1; L=vx*vx+vz*vz
    t=np.clip(((px-a0)*vx+(pz-a1)*vz)/L,0,1); return np.hypot(px-(a0+t*vx),pz-(a1+t*vz)),t
def poly_dist(px,pz,pts):
    d=np.full(px.shape,1e9); tt=np.zeros(px.shape); n=len(pts)-1
    for k in range(n):
        dk,t=seg_dist(px,pz,pts[k],pts[k+1]); m=dk<d; d[m]=dk[m]; tt[m]=(k+t[m])/n
    return d,tt
crease=np.zeros(len(pos),np.float32)
def line(pts,depth,width,mirror=True,mask=None,dark=0.3):
    global height,crease
    for s in ((1,-1) if mirror else (1,)):
        d,t=poly_dist(x,z,[(s*a,b) for a,b in pts])
        g=np.exp(-(d/width)**2)*np.sin(np.pi*np.clip(t,0.02,0.98))**0.6
        if mask is not None: g=g*mask
        height-=depth*g; crease[:]=np.maximum(crease,g*dark)
sat=col.max(1)-col.min(1); lum=col.mean(1)
# ---- masks ----
hair=ss(0.185,0.145,sat)*ss(0.64,0.54,lum)*(1-fw)
# close holes / ragged rims in 3D (majority vote in a 9 mm window), keep the ears skin
_g=0.003; _o=pos.min(0)-0.03; _ijk=np.floor((pos-_o)/_g).astype(int); _sh=tuple(_ijk.max(0)+12)
def _vox(val):
    a=np.zeros(_sh,np.float32); np.add.at(a,(_ijk[:,0],_ijk[:,1],_ijk[:,2]),val); return a
def _box(a,r):
    for axn in range(3): a=sum(np.roll(a,s_,axn) for s_ in range(-r,r+1))
    return a
def _frac(val,r): return (_box(_vox(val),r)/np.maximum(_box(_vox(np.ones(len(pos),np.float32)),r),1))[_ijk[:,0],_ijk[:,1],_ijk[:,2]]
earbox=((ax>0.066)&(y>-0.036)&(y<0.014)&(z>1.512)&(z<1.592)).astype(np.float32)
_f1=_frac(hair.astype(np.float32),1)
hair=np.maximum(hair,ss(0.50,0.68,_f1)*(1-earbox)*(1-fw))
hair=np.maximum(hair,ss(0.20,0.35,_f1)*ss(-0.20,-0.45,nor[:,2])*(y>-0.02)*(1-earbox)*(1-fw))
hair*=np.maximum(ss(1.565,1.585,z),ss(-0.075,-0.045,y))            # never on the face front below the brow
hair=np.where((ax<0.062)&(y<-0.085)&(z<1.585),0,hair)
sb=ss(-0.064,-0.054,y)*ss(-0.026,-0.036,y)*ss(1.530,1.556,z)*ss(1.605,1.585,z)*(ax>0.050)
hair=np.maximum(hair,0.92*sb)
hair=np.where(z<1.560,hair*ss(-0.070,-0.050,y),hair)          # nothing hair-coloured on the cheek/jaw
_cw=cov.astype(np.float32)
def _uvblur(val,iters=3):
    hm=np.zeros((R,R),np.float32); hm[cov]=val
    for _it in range(iters):
        a_=np.zeros_like(hm); n_=np.zeros_like(hm)
        for dx_ in (-2,-1,0,1,2):
            for dy_ in (-2,-1,0,1,2):
                a_+=np.roll(np.roll(hm*_cw,dy_,0),dx_,1); n_+=np.roll(np.roll(_cw,dy_,0),dx_,1)
        hm=np.where(n_>0,a_/np.maximum(n_,1),0)
    return hm[cov]
hair=ss(0.32,0.68,_uvblur(hair))
eye=np.zeros(len(pos))
for sgn in (1,-1): eye=np.maximum(eye,np.exp(-((((x-sgn*0.032)/0.0150)**2+((z-1.5525)/0.0065)**2)**2)))
eyeopen=eye*ss(0.17,0.10,col[:,0]-col[:,2])*ss(-0.2,0.1,-nor[:,1])
# ---- skin: even, lightly tanned, handsome (keep the donor's modelling, drop washed-out patches) ----
tgt=np.array([0.74,0.545,0.435])
ck=(np.abs(ax-0.045)<0.012)&(np.abs(z-1.525)<0.012)&(F>0.5)
med=np.median(col[ck],0); lref=med.mean(); print('cheek median',med.round(3))
shade=np.clip(lum/lref,0.45,1.12)**0.85
flat=tgt[None,:]*shade[:,None]
orig=np.clip(col*(tgt/med),0,1)
washed=ss(0.17,0.10,sat)*ss(0.55,0.70,lum)                         # baked highlights / pale patches
k=np.clip(0.45+0.55*washed,0,1)[:,None]
skin=orig*(1-k)+flat*k
wk=ss(0.25,0.75,washed)[:,None]; skin=skin*(1-wk)+wk*(tgt*np.minimum(shade,1.02)[:,None])
skin*=(0.975+0.05*fbm(pos,45,3,71))[:,None]
# gentle form painting: cheek hollow under the cheekbone, temples
hol=np.exp(-(((ax-0.052)/0.016)**2+((z-1.505)/0.020)**2))*F
skin*=(1-0.07*hol)[:,None]
# ---- wrinkles: present but restrained ----
brk=ss(0.30,0.55,fbm(pos,120,2,91))
for k_,(zz,L,ofs) in enumerate([(1.578,0.034,0.003),(1.587,0.038,-0.004),(1.596,0.030,0.004)]):
    line([(ofs-L,zz-0.0025),(ofs-L/2,zz+0.0004),(ofs,zz+0.0010),(ofs+L/2,zz+0.0004),(ofs+L,zz-0.0024)],0.40,0.0010,mirror=False,mask=F*brk,dark=0.11)
line([(0.0052,1.5655),(0.0042,1.5745)],0.40,0.0012,mask=F,dark=0.11)                       # glabella
for a in (-0.40,-0.05,0.32):
    line([(0.0490,1.5520),(0.0490+0.008*math.cos(a),1.5520+0.008*math.sin(a))],0.35,0.0007,dark=0.07)
line([(0.021,1.5430),(0.031,1.5400),(0.043,1.5420)],0.50,0.0014,mask=F,dark=0.16)          # under-eye
line([(0.0205,1.5140),(0.0265,1.5030),(0.0305,1.4930),(0.0325,1.4840)],0.80,0.0017,mask=F,dark=0.22)   # nasolabial
line([(0.0275,1.4850),(0.0290,1.4770)],0.45,0.0014,mask=F,dark=0.15)
height+=0.05*(fbm(pos,900,2,11)-0.5)*(1-hair)
skin*=(1-0.55*crease)[:,None]
# ---- lips: muted, a little thinner ----
lipm=np.exp(-((ax/0.027)**6))*np.exp(-(((z-1.4865)/0.0050)**2))*F*ss(0.02,0.10,col[:,0]-col[:,1]-0.12)
skin=skin*(1-0.40*lipm[:,None])+0.40*lipm[:,None]*np.array([0.56,0.37,0.31])
line([(0.0240,1.4880),(0.0272,1.4862),(0.0288,1.4832)],0.35,0.0011,mask=F,dark=0.32)        # mouth corners a touch down
out=skin
# ---- eyes: dark brown ----
for sgn in (1,-1):
    m=(eyeopen>0.5)&(x*sgn>0); blue=np.clip(col[:,2]-col[:,0]+0.06,0,None)**2*(lum<0.62)
    wgt=blue[m]+1e-9; cx=(x[m]*wgt).sum()/wgt.sum(); cz=(z[m]*wgt).sum()/wgt.sum(); print('iris centre',sgn,round(cx,4),round(cz,4),int(m.sum()))
    r_=np.hypot(x-cx,z-cz); em=eyeopen*(x*sgn>0)
    sclera=np.array([0.71,0.66,0.61])*np.clip(lum/0.80,0.55,1.0)[:,None]
    out=out*(1-em[:,None])+sclera*em[:,None]
    bluish=ss(-0.05,0.0,col[:,2]-col[:,0])*ss(0.66,0.56,lum)
    iris=em*np.maximum(ss(0.0064,0.0056,r_),bluish*ss(0.0085,0.0070,r_))
    icol=np.array([0.27,0.165,0.095])*(0.70+0.55*ss(0.0018,0.0050,r_))[:,None]*(1-0.55*ss(0.0048,0.0062,r_))[:,None]
    icol=np.where((r_<0.0022)[:,None],np.array([0.03,0.025,0.02]),icol)
    out=out*(1-iris[:,None])+icol*iris[:,None]
    hl=em*np.exp(-(((x-cx-0.0018)/0.0008)**2+((z-cz-0.0015)/0.0008)**2)); out=out*(1-0.8*hl[:,None])+0.8*hl[:,None]
    # upper lid: darker lash line, slightly heavier lid (portrait: narrow, calm eyes) — keep the eye open and attractive
    lp=[]
    for xb in np.arange(-0.014,0.0141,0.004):
        mb_=(eyeopen>0.5)&(np.abs(x-(cx+xb))<0.002)&(x*sgn>0)
        if mb_.sum()>20: lp.append((cx+xb,float(np.percentile(z[mb_],97))))
    if len(lp)<3: lp=[(sgn*0.0185,1.5512),(sgn*0.0260,1.5553),(sgn*0.0360,1.5558),(sgn*0.0460,1.5528)]
    print('lid line',sgn,[(round(a,4),round(b,4)) for a,b in lp])
    d,t=poly_dist(x,z,lp)
    lidsh=em*np.exp(-(d/0.0032)**2); out=out*(1-0.42*lidsh[:,None])
    lash=np.exp(-(d/0.0014)**2)*F; out=out*(1-0.66*lash[:,None])
# ---- brows: dark with grey, firm and slightly angled (inner end low) ----
def strokes(dirx,dirz,freq,seed):
    u=(x*dirz-z*dirx); return 0.5+0.5*np.sin(u*freq+7*fbm(pos,300,2,seed))
for sgn in (1,-1):
    pts=[(sgn*0.0090,1.5612),(sgn*0.0185,1.5652),(sgn*0.0300,1.5686),(sgn*0.0410,1.5690),(sgn*0.0515,1.5650)]
    d,t=poly_dist(x,z,pts)
    wth=0.0036*(1-0.66*t**1.6)+0.0009
    bm_=ss(1.0,0.10,d/wth)*F
    st_=strokes(sgn*0.9,0.45,3600,31)
    g_=0.15+0.05*st_+0.07*t+0.05*(fbm(pos,160,2,33)-0.5)
    bc=np.stack([g_*1.02,g_*0.97,g_*0.93],-1)
    dens=bm_*(0.86+0.14*st_)
    out=out*(1-0.84*dens[:,None])+0.84*dens[:,None]*bc
    height+=0.08*bm_*(st_-0.5)
mst=np.exp(-((ax/0.026)**4))*ss(1.5055,1.5010,z)*ss(1.4885,1.4925,z+0.004*(ax/0.026)**2)*F
chn=np.exp(-((ax/0.017)**4))*ss(1.4785,1.4730,z)*ss(1.4400,1.4500,z)*F
sp_=np.exp(-((ax/0.0075)**2))*ss(1.4830,1.4800,z)*ss(1.4680,1.4740,z)*F
stb=np.clip(np.maximum(np.maximum(mst,chn),sp_),0,1)*(0.70+0.30*ss(0.35,0.65,fbm(pos,900,2,45)))
out=out*(1-0.50*stb[:,None])+0.50*stb[:,None]*np.array([0.50,0.475,0.45])
# ---- hair: painted, flowing up into the top-knot (texture carries the hair; meshes only for knot and loose strands) ----
C_=np.array([0.0,-0.012,1.592]); A_=np.array([0.0,0.25,1.0]); A_/=np.linalg.norm(A_)
e1_=np.array([0.0,-1.0,0.0]); e1_=e1_-A_*(e1_@A_); e1_/=np.linalg.norm(e1_); e2_=np.cross(A_,e1_)
v_=pos-C_; rn=np.linalg.norm(v_,axis=1); th=np.arccos(np.clip(v_@A_/rn,-1,1)); ph=np.arctan2(v_@e2_,v_@e1_)
ph2=ph+0.025*np.sin(3.0*th+6.0*fbm(pos,18,2,61))+0.10*np.sin(ph)*np.clip(th-0.4,0,1.2)      # slight side sweep
q=np.stack([np.cos(ph2),np.sin(ph2),0.10*th],-1)
s_cl=fbm(q,5.0,2,63); s_sub=fbm(q,14.0,2,65); s_str=fbm(q,46.0,2,67)
tone=0.395+0.15*(s_cl-0.5)+0.11*(s_str-0.5)+0.14*ss(0.58,0.74,s_sub)-0.09*ss(0.42,0.28,s_sub)
shd=np.clip(lum/np.median(lum[hair>0.8]),0.75,1.15)**0.5
tone=np.clip(tone*shd,0.08,0.80)
hcol=np.stack([tone,tone*0.945,tone*0.895],-1)
out=out*(1-hair[:,None])+hcol*hair[:,None]
height=height*(1-hair)+hair*(0.9*(s_str-0.5)+1.2*(s_sub-0.5))
# soft nape hairline: short hair fading onto the back of the neck instead of a hard rim
_f3=_frac(hair.astype(np.float32),3)
fuzz=_uvblur(ss(0.10,0.45,_f3)*ss(0.005,0.030,y)*ss(1.565,1.540,z)*(1-earbox)*(1-fw),8)*(1-hair)
out=out*(1-0.55*fuzz[:,None])+0.55*fuzz[:,None]*hcol*0.92
np.save(SCR+'/hair_stats.npy',np.array([np.median(tone[hair>0.8])]))
# ---- neck ----
nm_=(z>1.462)&(z<1.492)&(y>-0.02)&(fw<0.05)&(hair<0.05)
neckcol=np.median(out[nm_],0) if nm_.sum()>200 else tgt*0.9
nb=np.maximum(ss(1.462,1.440,z)*(1-hair),fw)[:,None]; out=out*(1-nb)+nb*(neckcol*(0.97+0.06*fbm(pos,60,2,7))[:,None])
out=out*(0.82+0.18*ss(1.435,1.475,z+0.4*(y+0.06)))[:,None]
out=out*(0.50+0.50*ss(1.405,1.462,z))[:,None]
rough_out=np.clip(rough*0.45+0.50+0.10*crease,0,1)
rough_out=rough_out*(1-eyeopen)+0.80*eyeopen
nobj=nobj*(1-eyeopen[:,None])+nor*eyeopen[:,None]
rough_out=np.where(hair>0.5,0.66,rough_out)
scalp=hair
