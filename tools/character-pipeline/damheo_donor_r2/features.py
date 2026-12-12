# paint in pre-narrowing coordinates (build.py scales x by 0.95 above the neck)
x=x/(1-0.05*np.clip((z-1.43)/0.04,0,1)); ax=np.abs(x); pos=np.stack([x,y,z],-1)
# feature painting (exec'd inside paint.py). Coordinates: rest space metres; ax=|x|
rng=np.random.default_rng(5)
def seg_dist(px,pz,A,Bq):
    ax_,az=A; bx,bz=Bq; vx,vz=bx-ax_,bz-az; L=vx*vx+vz*vz
    t=np.clip(((px-ax_)*vx+(pz-az)*vz)/L,0,1); return np.hypot(px-(ax_+t*vx),pz-(az+t*vz)),t
def poly_dist(px,pz,pts):
    d=np.full(px.shape,1e9); tt=np.zeros(px.shape); n=len(pts)-1
    for k in range(n):
        dk,t=seg_dist(px,pz,pts[k],pts[k+1]); m=dk<d; d[m]=dk[m]; tt[m]=(k+t[m])/n
    return d,tt
crease=np.zeros(len(pos),np.float32)
def line(pts,depth,width,mirror=True,mask=None,dark=0.3,side=None):
    global height,crease
    for s in ((1,-1) if mirror else ((side or 1),)):
        d,t=poly_dist(x,z,[(s*a,b) for a,b in pts])
        g=np.exp(-(d/width)**2)*np.sin(np.pi*np.clip(t,0.02,0.98))**0.6
        if mask is not None: g=g*mask
        height-=depth*g; crease[:]=np.maximum(crease,g*dark)
# ---- skin tone rework (smooth) ----
skin=col*np.array([0.90,0.855,0.79])
rg=col[:,0]-col[:,1]
wr=(ss(0.17,0.32,rg)*0.62)[:,None]
skin=skin*(1-wr)+wr*(skin.mean(1,keepdims=True)*np.array([1.17,0.95,0.79]))
skin=0.86*skin+0.14*skin.mean(1,keepdims=True)*np.array([1.12,0.97,0.84])
ck=(np.abs(ax-0.045)<0.012)&(np.abs(z-1.525)<0.012)&(F>0.5)
med=np.median(skin[ck],0); tgt=np.array([0.72,0.525,0.41]); print('cheek median',med.round(3),'->',tgt)
skin=np.clip(skin*(tgt/med),0,1)
skin*= (0.97+0.06*fbm(pos,45,3,71))[:,None]
sp=ss(0.80,0.86,fbm(pos,260,1,81))*ss(0.2,0.5,F)*ss(0.02,0.045,ax)
skin=skin*(1-0.10*sp[:,None])+0.10*sp[:,None]*np.array([0.40,0.28,0.20])
# cheek hollow / temple shading (painted form, portrait is strongly modelled)
hol=np.exp(-(((ax-0.050)/0.016)**2+((z-1.505)/0.020)**2))*F
skin*= (1-0.13*hol)[:,None]
sock=np.exp(-(((ax-0.030)/0.019)**2+((z-1.556)/0.0085)**2))*F
skin*= (1-0.16*sock)[:,None]
# ---- wrinkles (added on top of the donor's own lines) ----
brk=ss(0.30,0.55,fbm(pos,120,2,91))
for k,(zz,L,ofs) in enumerate([(1.590,0.040,0.003),(1.600,0.045,-0.004),(1.611,0.038,0.005),(1.621,0.028,-0.003)]):
    line([(ofs-L,zz-0.003),(ofs-L/2,zz+0.0005),(ofs,zz+0.0012),(ofs+L/2,zz+0.0004),(ofs+L,zz-0.0028)],0.55,0.0011,mirror=False,mask=F*brk,dark=0.16)
line([(0.0050,1.566),(0.0042,1.580)],0.7,0.0010,mask=F,dark=0.30)
for a in (-0.45,-0.1,0.3):
    line([(0.049,1.553),(0.049+0.013*math.cos(a),1.553+0.013*math.sin(a))],0.55,0.0008,dark=0.24)
line([(0.021,1.5435),(0.031,1.540),(0.043,1.542),(0.051,1.5465)],0.9,0.0015,mask=F,dark=0.30)
line([(0.018,1.537),(0.027,1.531),(0.040,1.529)],0.5,0.0020,mask=F,dark=0.16)
line([(0.0205,1.517),(0.026,1.505),(0.031,1.494),(0.034,1.483)],1.2,0.0018,mask=F,dark=0.34)
line([(0.029,1.487),(0.031,1.476),(0.029,1.466)],0.8,0.0016,mask=F,dark=0.26)
line([(0.046,1.528),(0.055,1.508),(0.058,1.494)],0.35,0.0018,mask=F,dark=0.12)
height+=0.06*(fbm(pos,900,2,11)-0.5)*(1-scalp)
skin*= (1-0.55*crease)[:,None]
lum_=skin.mean(1); cap_=tgt.mean()*1.20; skin=skin*np.minimum(1.0,(cap_+0.35*np.clip(lum_-cap_,0,None))/np.maximum(lum_,1e-4))[:,None]
# ---- mouth: thin, muted, corners down ----
lipm=np.exp(-((ax/0.027)**6))*np.exp(-(((z-1.4868)/0.0052)**2))*F
skin=skin*(1-0.45*lipm[:,None])+0.45*lipm[:,None]*np.array([0.50,0.335,0.275])
line([(0.0245,1.4885),(0.0285,1.4862),(0.0305,1.4822)],0.6,0.0013,mask=F,dark=0.55)
# ---- eyes: dark brown iris, slightly dimmer sclera ----
rb=col[:,0]-col[:,2]
out=skin
for sgn in (1,-1):
    ell=np.exp(-((((x-sgn*0.0322)/0.0135)**2+((z-1.5538)/0.0052)**2)**2))
    ell=np.exp(-((((x-sgn*0.0322)/0.0150)**2+((z-1.5538)/0.0060)**2)**2)); openm=ell*ss(0.17,0.09,rb)*ss(-0.2,0.1,-nor[:,1])
    blue=(col[:,2]-col[:,0]); m=openm>0.5
    if m.sum()>20:
        wgt=np.clip(blue[m]+0.12,0,None)**2+1e-6; cx=(x[m]*wgt).sum()/wgt.sum(); cz=(z[m]*wgt).sum()/wgt.sum()
    else: cx,cz=sgn*0.0322,1.5538
    print('iris centre',sgn,round(cx,4),round(cz,4),int(m.sum()))
    r_=np.hypot(x-cx,z-cz)
    sclera=np.array([0.60,0.54,0.48])*np.clip(col.mean(1,keepdims=True)/0.75,0.6,1.05)
    out=out*(1-openm[:,None])+sclera*openm[:,None]
    iris=openm*ss(0.0060,0.0052,r_)
    icol=np.array([0.20,0.13,0.085])*(0.8+0.5*ss(0.0015,0.005,r_))[:,None]*(1-0.5*ss(0.0044,0.0058,r_))[:,None]
    icol=np.where((r_<0.0021)[:,None],np.array([0.03,0.025,0.02]),icol)
    out=out*(1-iris[:,None])+icol*iris[:,None]
    hl=openm*np.exp(-(((x-cx-0.0017)/0.0008)**2+((z-cz-0.0014)/0.0008)**2)); out=out*(1-0.8*hl[:,None])+0.8*hl[:,None]
    dxn=(x-cx)/0.0135; zlid=cz+0.0019-0.0011*dxn*dxn+0.0005*sgn*dxn      # new, lower upper-lid edge (hooded)
    cover=openm*ss(-0.0002,0.0005,z-zlid)
    lidc=tgt*np.array([0.74,0.70,0.68])
    out=out*(1-cover[:,None])+cover[:,None]*lidc
    lashl=np.exp(-((z-zlid)/0.0006)**2)*ell*F; out=out*(1-0.80*lashl[:,None])
    # upper lash / lid shadow, makes the eye narrower and heavier
    d,t=poly_dist(x,z,[(sgn*0.0185,1.5528),(sgn*0.026,1.5572),(sgn*0.036,1.5578),(sgn*0.0465,1.5545)])
    lash=np.exp(-(d/0.0013)**2)*F; out=out*(1-0.55*lash[:,None])
# ---- hair-like strokes helper ----
def strokes(dirx,dirz,freq,seed):
    u=(x*dirz-z*dirx); n1=fbm(pos,300,2,seed)
    return 0.5+0.5*np.sin(u*freq+7*n1)
# ---- brows: thick, dark, low inner ends (stern) ----
for sgn in (1,-1):
    pts=[(sgn*0.0065,1.5595),(sgn*0.016,1.5632),(sgn*0.029,1.5672),(sgn*0.040,1.5672),(sgn*0.0500,1.5635)]
    d,t=poly_dist(x,z,pts)
    wth=0.0042*(1-0.60*t**1.4)+0.0008
    bm_=ss(1.0,0.35,d/wth)*F
    st=strokes(sgn*0.9,0.45,5200,31)
    dens=bm_*(0.72+0.28*st)
    g_=0.14+0.08*st+0.22*ss(0.66,0.78,fbm(pos,700,1,33))   # mostly dark, a few grey hairs
    bc=np.stack([g_*1.02,g_*0.98,g_*0.95],-1)
    out=out*(1-0.90*dens[:,None])+0.90*dens[:,None]*bc
    height+=0.25*bm_*(st-0.5)
# ---- scalp: donor buzz-cut becomes dark roots under the hair shell ----
zl=np.interp(y,[-0.200,-0.100,-0.085,-0.066,-0.052,-0.004,0.012,0.030,0.045,0.200],[1.611,1.611,1.604,1.578,1.558,1.577,1.532,1.508,1.497,1.497])
scalp=np.maximum(scalp*ss(-0.010,0.0,z-zl),ss(-0.006,0.006,z-zl+0.006*(fbm(pos,900,1,43)-0.5)))
out=out*(1-fw[:,None])+fw[:,None]*(tgt*0.97*(0.97+0.06*fbm(pos,80,2,6))[:,None])
root=np.array([0.23,0.215,0.20])*(0.85+0.3*fbm(pos,500,2,41))[:,None]
out=out*(1-0.88*scalp[:,None])+0.88*scalp[:,None]*root
# ---- beard: dense grey short beard on jaw/chin/upper lip (longer hair is mesh) ----
edge=1.4935+ (0.052)*ss(0.026,0.074,ax)          # upper border: mouth corner -> sideburn
jaw=ss(edge+0.004,edge-0.008,z)*ss(0.024,0.031,ax)
chin=ss(1.4815,1.4775,z)*(ax<0.032)
mous=ss(1.4905,1.4935,z)*ss(1.5105,1.5065,z)*ss(0.034,0.029,ax)*(1-np.exp(-(ax/0.0022)**2)*ss(1.500,1.506,z)*0.6)
side=ss(1.585,1.570,z)*ss(1.49,1.51,z)*ss(-0.072,-0.060,y)*ss(-0.040,-0.050,y)*ss(0.060,0.068,ax)   # sideburn in front of ear
under=ss(1.437,1.449,z-0.75*(y+0.10))*ss(-0.75,-0.35,nor[:,2])
bmask=np.clip(np.maximum.reduce([jaw,chin,mous,side]),0,1)*under*ss(0.0,0.3,F+0.6*(ax>0.05))
bmask*= (1-lipm*0.9)
st=strokes(0.15,1.0,2600,51); sal=fbm(pos,420,2,53)
bden=bmask*(0.93+0.07*st)
bg=0.41+0.015*st+0.05*ss(0.50,0.75,fbm(pos,160,2,53))-0.04*ss(0.45,0.25,fbm(pos,160,2,54))
bcol=np.stack([bg,bg*0.975,bg*0.95],-1)
out=out*(1-0.80*bden[:,None])+0.80*bden[:,None]*bcol
height+=0.3*bmask*(st-0.5)
nm_=(z>1.462)&(z<1.492)&(y>-0.02)&(fw<0.05)&(scalp<0.05)&(bmask<0.05)
neckcol=np.median(out[nm_],0) if nm_.sum()>200 else tgt*0.86
print('neck colour',neckcol.round(3),int(nm_.sum()))
nb=np.maximum(ss(1.462,1.440,z)*(1-bmask),fw)[:,None]; out=out*(1-nb)+nb*(neckcol*(0.97+0.06*fbm(pos,60,2,7))[:,None])
out=out*(0.80+0.20*ss(1.435,1.475,z+0.4*(y+0.06)))[:,None]
out=out*(0.50+0.50*ss(1.405,1.462,z))[:,None]      # contact shadow where the neck enters the collar
rough_out=np.clip(rough*0.45+0.52+0.10*crease,0,1)
eyeall=np.zeros(len(pos))
for sgn in (1,-1): eyeall=np.maximum(eyeall,np.exp(-((((x-sgn*0.0322)/0.0135)**2+((z-1.5538)/0.0052)**2)**2))*ss(0.17,0.09,rb)*F)
rough_out=rough_out*(1-eyeall)+0.30*eyeall
rough_out=rough_out*(1-bmask)+0.7*bmask; rough_out=np.where(scalp>0.5,0.7,rough_out)
