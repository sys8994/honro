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
zw_=z+0.0018*(fbm(pos,75,2,97)-0.5)          # wrinkles wander a little instead of running ruler-straight
def line(pts,depth,width,mirror=True,mask=None,dark=0.3):
    global height,crease
    for s in ((1,-1) if mirror else (1,)):
        d,t=poly_dist(x,zw_,[(s*a,b) for a,b in pts])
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
def _tri(grid,p):
    q=(p-_o)/_g-0.5; i0=np.floor(q).astype(int); t=q-i0; out_=0
    for dx_ in (0,1):
        for dy_ in (0,1):
            for dz_ in (0,1):
                w_=(t[:,0] if dx_ else 1-t[:,0])*(t[:,1] if dy_ else 1-t[:,1])*(t[:,2] if dz_ else 1-t[:,2])
                ii=np.clip(i0+np.array([dx_,dy_,dz_]),0,np.array(_sh)-1); out_=out_+w_*grid[ii[:,0],ii[:,1],ii[:,2]]
    return out_
def _fgrid(val,r): return _box(_vox(val),r)/np.maximum(_box(_vox(np.ones(len(pos),np.float32)),r),1)
def _frac(val,r): return _tri(_fgrid(val,r),pos)
earbox=((ax>0.066)&(y>-0.036)&(y<0.014)&(z>1.512)&(z<1.592)).astype(np.float32)
_f1=_frac(hair.astype(np.float32),1)
hair=np.maximum(hair,ss(0.50,0.68,_f1)*(1-earbox)*(1-fw))
hair=np.maximum(hair,ss(0.20,0.35,_f1)*ss(-0.20,-0.45,nor[:,2])*(y>-0.02)*(1-earbox)*(1-fw))
hair*=np.maximum(ss(1.565,1.585,z),ss(-0.075,-0.045,y))            # never on the face front below the brow
hair=np.where((ax<0.062)&(y<-0.085)&(z<1.585),0,hair)
sb=ss(-0.064,-0.054,y)*ss(-0.026,-0.036,y)*ss(1.530,1.556,z)*ss(1.605,1.585,z)*(ax>0.050)
hair=np.maximum(hair,0.92*sb)
hair=np.where(z<1.560,hair*ss(-0.070,-0.050,y),hair)          # nothing hair-coloured on the cheek/jaw
# front hairline by formula (straight, very slight V), matching the reshaped geometry
exec(open(os.path.dirname(os.path.abspath(__file__))+'/hairline.py').read())
# sides of the head: same hair cover left and right (the donor's parting leaves one temple barer than the other)
_fm=_tri(_fgrid(hair.astype(np.float32),1),pos*np.array([-1,1,1]))
hair=np.maximum(hair,ss(0.40,0.60,_fm)*ss(1.586,1.596,z)*(1-earbox)*(1-fw)*ss(-0.080,-0.060,y))
donor_hair=hair.copy()
_fw=front_w(x,z)*ss(-0.020,-0.040,y)
_hl=ss(-0.0010,0.0012,z-zline(x)+side_lift(x,y)-0.0011*(fbm(pos,260,2,57)-0.5)*2)
hair=hair*(1-_fw)+_hl*_fw
hair=np.maximum(hair,ss(0.053,0.059,ax)*ss(1.5835,1.5885,z)*ss(-0.020,-0.040,y)*ss(1.64,1.62,z))      # temple corners: hair comes down to the ear line
skinfill=np.clip(donor_hair-hair,0,1)*_fw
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
tgt=np.array([0.715,0.548,0.402])
ck=(np.abs(ax-0.045)<0.012)&(np.abs(z-1.525)<0.012)&(F>0.5)
med=np.median(col[ck],0); lref=med.mean(); print('cheek median',med.round(3))
shade=np.clip(lum/lref,0.45,1.12)**0.85
flat=tgt[None,:]*shade[:,None]
orig=np.clip(col*(tgt/med),0,1)
washed=ss(0.17,0.10,sat)*ss(0.55,0.70,lum)                         # baked highlights / pale patches
k=np.clip(0.45+0.55*washed,0,1)[:,None]
skin=orig*(1-k)+flat*k
wk=ss(0.25,0.75,washed)[:,None]; skin=skin*(1-wk)+wk*(tgt*np.minimum(shade,1.02)[:,None])
# upper forehead: one even tone (the donor texture has the old fringe and its baked shadow there)
_uf=(_fw*ss(1.5835,1.5925,z)*ss(0.070,0.058,ax)*ss(-0.045,-0.065,y))[:,None]
_fm_=(np.abs(z-1.583)<0.004)&(ax<0.036)&(F>0.6)
fref=np.median(skin[_fm_],0); print('forehead ref',fref.round(3))
skin=skin*(1-_uf)+_uf*fref*(1+0.035*(fbm(pos,45,3,71)-0.5))[:,None]
nobj=nobj*(1-_uf)+nor[:,None,:].reshape(-1,3)*_uf
skin*=(1-0.10*_fw*ss(-0.0045,-0.0005,z-zline(x))*ss(-0.012,-0.004,z-zline(x)))[:,None]      # soft shadow under the hairline
skin*=(0.975+0.05*fbm(pos,45,3,71))[:,None]
# gentle form painting: cheek hollow under the cheekbone, temples
hol=np.exp(-(((ax-0.052)/0.016)**2+((z-1.505)/0.020)**2))*F
skin*=(1-0.13*hol)[:,None]
spots=ss(0.71,0.80,fbm(pos,150,1,81))*ss(0.2,0.5,F)
skin=skin*(1-0.13*spots[:,None])+0.13*spots[:,None]*np.array([0.45,0.31,0.22])       # age spots
skin=skin*0.93+0.07*skin.mean(1,keepdims=True)                                                       # a little less colour
# upper lid and socket: fuller and lighter, a heavy lid instead of a deep shadowed socket
sock=np.exp(-(((ax-0.033)/0.015)**2+((z-1.5603)/0.0040)**2))*F
skin=skin*(1-0.50*sock[:,None])+0.50*sock[:,None]*(fref*0.97)[None,:]
# ---- wrinkles: present but restrained ----
brk=ss(0.30,0.55,fbm(pos,120,2,91))
for k_,(zz,L,ofs) in enumerate([(1.5745,0.030,0.002),(1.5820,0.037,-0.003),(1.5895,0.040,0.003),(1.5970,0.034,-0.002)]):
    line([(ofs-L,zz-0.0025),(ofs-L/2,zz+0.0004),(ofs,zz+0.0010),(ofs+L/2,zz+0.0004),(ofs+L,zz-0.0024)],0.75,0.0016,mirror=False,mask=F*(0.55+0.45*brk),dark=0.15)
line([(0.0056,1.5655),(0.0046,1.5735)],0.50,0.0012,mask=F,dark=0.14)                       # glabella: one soft pair of frown lines
# crow's feet: a fan of five, longer and deeper (old eyes)
for a,L_ in ((-0.62,0.011),(-0.30,0.013),(0.02,0.014),(0.34,0.012),(0.66,0.009)):
    line([(0.0478,1.5522+0.0035*math.sin(a)),(0.0478+L_*0.55*math.cos(a),1.5522+L_*0.60*math.sin(a)),(0.0478+L_*math.cos(a),1.5522+L_*1.05*math.sin(a))],0.65,0.0008,dark=0.15)
# under the eye: two bag lines and a soft shadow; upper lid crease and the fold at the outer corner
line([(0.019,1.5440),(0.031,1.5405),(0.044,1.5425)],0.60,0.0014,mask=F,dark=0.15)
line([(0.018,1.5392),(0.030,1.5350),(0.045,1.5376)],0.38,0.0015,mask=F,dark=0.09)
line([(0.024,1.5352),(0.034,1.5312),(0.046,1.5330)],0.18,0.0013,mask=F,dark=0.05)
line([(0.0205,1.5515),(0.0255,1.5538),(0.0320,1.5550),(0.0395,1.5551),(0.0450,1.5539),(0.0482,1.5528)],0.65,0.0010,mask=F,dark=0.16)   # single lid fold lying low over the lid, level at the outer corner
line([(0.0196,1.5522),(0.0179,1.5502),(0.0176,1.5482)],0.45,0.0009,mask=F,dark=0.11)                                             # fold over the inner corner
bag=np.exp(-(((ax-0.032)/0.015)**2+((z-1.5405)/0.0055)**2))*F
skin=skin*(1-0.08*bag[:,None])+0.08*bag[:,None]*np.array([0.50,0.34,0.30])
# nasolabial fold, marionette lines, cheek lines (lean old face)
line([(0.0180,1.5160),(0.0238,1.5045),(0.0276,1.4940),(0.0295,1.4850)],0.70,0.0020,mask=F,dark=0.17)     # rev 5: softer and closer in (smaller nose and mouth)
line([(0.0244,1.4862),(0.0262,1.4780),(0.0270,1.4700)],0.45,0.0016,mask=F,dark=0.12)
line([(0.0390,1.5300),(0.0452,1.5150),(0.0470,1.4990),(0.0445,1.4860)],0.40,0.0018,mask=F,dark=0.09)
line([(0.0500,1.5340),(0.0570,1.5180),(0.0585,1.5010)],0.40,0.0018,dark=0.09)
line([(0.0100,1.4735),(0.0000,1.4722)],0.45,0.0014,mask=F,dark=0.10)            # crease under the lower lip
for zz in (1.4560,1.4415):
    line([(-0.036,zz+0.004),(-0.018,zz),(0.0,zz-0.0012),(0.018,zz),(0.036,zz+0.004)],0.55,0.0015,mirror=False,dark=0.12)   # neck
height+=0.11*(fbm(pos,900,2,11)-0.5)*(1-hair)+0.10*(fbm(pos,330,2,13)-0.5)*(1-hair)*F
skin*=(1-0.55*crease)[:,None]
# ---- lips: muted, a little thinner ----
lipm=np.exp(-((ax/0.0235)**6))*np.exp(-(((z-1.4865)/0.0050)**2))*F*ss(0.02,0.10,col[:,0]-col[:,1]-0.12)
skin=skin*(1-0.50*lipm[:,None])+0.50*lipm[:,None]*np.array([0.60,0.42,0.35])
line([(0.0208,1.4890),(0.0236,1.4878),(0.0250,1.4858)],0.22,0.0011,mask=F,dark=0.26)        # mouth corners a touch down
out=skin
# ---- eyes: dark brown ----
eye_new=np.zeros(len(pos))
for sgn in (1,-1):
    m=(eyeopen>0.5)&(x*sgn>0); blue=np.clip(col[:,2]-col[:,0]+0.06,0,None)**2*(lum<0.62)
    wgt=blue[m]+1e-9; cx=(x[m]*wgt).sum()/wgt.sum(); cz=(z[m]*wgt).sum()/wgt.sum(); print('iris centre',sgn,round(cx,4),round(cz,4),int(m.sum()))
    r_=np.hypot(x-cx,z-cz); emf=eyeopen*(x*sgn>0); t_=sgn*(x-cx)
    # narrow, hooded old eye: the upper lid comes down over the top of the iris and droops toward the outer corner, the lower lid rises a little
    # rev 5: the whole eye 12% smaller (about 29 -> 25.5 mm wide, 4.7 -> 4.1 mm open)
    lidpts=[(-0.0123,-0.0018),(-0.0075,0.0007),(-0.0018,0.0018),(0.0044,0.0021),(0.0092,0.0014),(0.0132,0.0000)]
    lowpts=[(-0.0123,-0.0019),(-0.0053,-0.0023),(0.0026,-0.0022),(0.0088,-0.0015),(0.0132,-0.0003)]
    lz=cz+np.interp(t_,[p[0] for p in lidpts],[p[1] for p in lidpts])
    loz=cz+np.interp(t_,[p[0] for p in lowpts],[p[1] for p in lowpts])
    cut=ss(-0.0002,0.0003,lz-z)*ss(-0.0002,0.0003,z-loz)*ss(0.0138,0.0128,np.abs(t_))
    em=emf*cut; lidm=emf*(1-cut)
    lm_=(np.abs(t_)<0.009)&(z>cz+0.0060)&(z<cz+0.0082)&(F>0.5)&(x*sgn>0)
    lidc=np.median(skin[lm_],0)*np.array([0.95,0.93,0.92]) if lm_.sum()>50 else fref*0.9
    out=out*(1-lidm[:,None])+lidc[None,:]*lidm[:,None]
    eye_new=np.maximum(eye_new,em)
    sclera=np.array([0.62,0.57,0.52])*np.clip(lum/0.80,0.55,1.0)[:,None]*(1-0.25*ss(0.006,0.014,np.abs(t_)))[:,None]
    out=out*(1-em[:,None])+sclera*em[:,None]
    bluish=ss(-0.05,0.0,col[:,2]-col[:,0])*ss(0.66,0.56,lum)
    iris=em*np.maximum(ss(0.0064,0.0056,r_),bluish*ss(0.0085,0.0070,r_))*ss(0.0062,0.0054,r_*0.92)
    icol=np.array([0.20,0.120,0.070])*(0.70+0.55*ss(0.0018,0.0050,r_))[:,None]*(1-0.55*ss(0.0048,0.0062,r_))[:,None]
    icol=np.where((r_<0.0022)[:,None],np.array([0.03,0.025,0.02]),icol)
    out=out*(1-iris[:,None])+icol*iris[:,None]
    hl=em*np.exp(-(((x-cx-0.0018)/0.0008)**2+((z-cz-0.0004)/0.0008)**2)); out=out*(1-0.7*hl[:,None])+0.7*hl[:,None]
    lp=[(cx+sgn*a_,cz+b_) for a_,b_ in lidpts]
    d,t=poly_dist(x,z,lp); inx=ss(0.0144,0.0124,np.abs(t_))
    lidsh=em*np.exp(-(d/0.0028)**2); out=out*(1-0.45*lidsh[:,None])                    # the lid's shadow on the eye
    lash=np.exp(-(d/0.0012)**2)*F*inx*(x*sgn>0); out=out*(1-0.70*lash[:,None])
    lidband=np.exp(-((d-0.0012)/0.0016)**2)*F*inx*(x*sgn>0)*(z>lz); out=out*(1-0.10*lidband[:,None])
    d2_,_t=poly_dist(x,z,[(cx+sgn*a_,cz+b_) for a_,b_ in lowpts])
    lowl=np.exp(-(d2_/0.0009)**2)*F*inx*(x*sgn>0); out=out*(1-0.22*lowl[:,None])
eyeopen=eye_new
# ---- brows: dark with grey, firm and slightly angled (inner end low) ----
def strokes(dirx,dirz,freq,seed):
    u=(x*dirz-z*dirx); return 0.5+0.5*np.sin(u*freq+7*fbm(pos,300,2,seed))
for sgn in (1,-1):
    # rev 5: the heavy angled brow (and the donor's own brow under it) is painted out first, then a thinner, greyer, flatter brow goes on
    d0,t0=poly_dist(x,z,[(sgn*0.0085,1.5602),(sgn*0.0190,1.5642),(sgn*0.0310,1.5674),(sgn*0.0420,1.5684),(sgn*0.0520,1.5656)])
    er=ss(0.0072,0.0036,d0)*F*0.72
    out=out*(1-er[:,None])+er[:,None]*(fref*0.965*(1+0.03*(fbm(pos,60,2,37)-0.5))[:,None])
    pts=[(sgn*0.0105,1.5613),(sgn*0.0200,1.5640),(sgn*0.0310,1.5663),(sgn*0.0405,1.5668),(sgn*0.0485,1.5648)]
    d,t=poly_dist(x,z,pts)
    wth=0.0047*(1-0.58*t**1.6)+0.0010
    bm_=ss(1.0,0.10,d/wth)*F
    st_=strokes(sgn*0.9,0.45,3600,31)
    g_=0.25+0.08*st_+0.10*t+0.06*(fbm(pos,160,2,33)-0.5)
    bc=np.stack([g_*1.02,g_*0.97,g_*0.93],-1)
    dens=bm_*(0.86+0.14*st_)
    out=out*(1-0.84*dens[:,None])+0.84*dens[:,None]*bc
    height+=0.08*bm_*(st_-0.5)
mst=np.exp(-((ax/0.0225)**4))*ss(1.5055,1.5010,z)*ss(1.4885,1.4925,z+0.004*(ax/0.026)**2)*F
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
