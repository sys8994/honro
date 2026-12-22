"""Finish the skin set in UV space.  skinfin.py head.npz tex_raw_prefix out_prefix size
in: <prefix>.png/_raw.npz from skintex.py ; out: _albedo.png _rough.png _bump.png (16 bit) ; scar and warm/cool zones painted from 3D landmarks"""
import sys;sys.path[:0]=['/home/user/human/src','/home/user/human/work/gnm'];import numpy as np,cv2,raster as R,texproj as TP,gnmlib as G
hd,pre,out,S=sys.argv[1:5];S=int(S);D=np.load(hd);v,q,uv=D['sv'],D['sq'],D['suv'];T=np.concatenate([uv[:,[0,1,2]],uv[:,[0,2,3]]]);Fq=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]);s=1536;tid,_,bc=R.raster(T*np.array([s,-s])+np.array([0,s]),np.zeros((len(T),3)),s,s);P=R.interp(v,Fq,tid,bc).astype(np.float32);mask=tid>=0
up=lambda a,i=cv2.INTER_LINEAR:cv2.resize(a.astype(np.float32),(S,S),interpolation=i)
P=np.stack([up(TP.fillholes(P,mask.astype(np.float32))[...,k]) for k in range(3)],-1);L=D['lm68'];mm=S/1536*2.6
Pq=cv2.resize(P,(768,768),interpolation=cv2.INTER_AREA)
def g(c,r,raw=False):
    a=np.exp(-(((Pq-np.asarray(c,np.float32))/np.asarray(r,np.float32))**2).sum(-1)).astype(np.float32);return a if raw else up(a)

rng=np.random.default_rng(5)
Z=np.load(pre+'_raw.npz');A=TP.lin(cv2.imread(pre+'.png')[...,::-1].astype(np.float32)/255);S0=A.shape[0];w=np.clip(cv2.GaussianBlur(np.clip(Z['w'].astype(np.float32)/.02,0,1),(0,0),3*S0/1536),0,1);A=np.stack([up(A[...,k],cv2.INTER_CUBIC) for k in range(3)],-1);w=up(w);feat=up(Z['feat'].astype(np.float32))
N=lambda sc,seed:up(cv2.GaussianBlur(np.random.default_rng(seed).normal(size=(1024,1024)).astype(np.float32),(0,0),sc)*sc*3.5,cv2.INTER_CUBIC)
def tile(f,px=1.6,k=1,seed=0):
    t=cv2.imread(f,-1).astype(np.float32);n=int(2048/px*S/4096);t=cv2.resize(t,(n,n),interpolation=cv2.INTER_AREA);r=int(np.ceil(S/n))+1;return np.tile(t,(r,r)+((1,) if t.ndim==3 else ()))[seed:seed+S,seed*2:seed*2+S]
O='/home/user/human/work/donors/pore/'
mid=lambda i,j:(L[i]+L[j])/2;nose=L[30];tip=g(nose,(.016,.016,.016));bridge=g(L[28],(.012,.016,.022));alar=np.maximum(g(L[31]+[-.006,.004,.004],(.010,.012,.012)),g(L[35]+[.006,.004,.004],(.010,.012,.012)));chR=g(L[36]+[.004,.004,-.034],(.021,.03,.018));chL=g(L[45]+[-.004,.004,-.034],(.021,.03,.018));cheek=np.maximum(chR,chL);fore=g((L[21]+L[22])/2+np.array([0,.01,.035]),(.055,.05,.028));chin=g(L[8]+[0,.004,.012],(.026,.03,.018));ear=np.zeros_like(w)
Ev=D['v'][D['ears']];ear=np.maximum(np.clip(1-np.abs(P[...,0]-Ev[:,0].max())/.03,0,1),np.clip(1-np.abs(P[...,0]-Ev[:,0].min())/.03,0,1))*((P[...,1]>Ev[:,1].min()+.006)&(P[...,1]<Ev[:,1].max()+.004)&(P[...,2]<Ev[:,2].max()+.004)&(P[...,2]>Ev[:,2].min()-.004));ear=cv2.GaussianBlur(ear.astype(np.float32),(0,0),2*mm)
beardz=np.clip(np.maximum(chin,np.maximum(g(mid(33,51),(.024,.02,.006)),.75*np.maximum(g(L[5]+[.004,0,.006],(.02,.03,.018)),g(L[11]+[-.004,0,.006],(.02,.03,.018))))),0,1);eyez=np.maximum(g(mid(37,40)+[0,0,-.001],(.022,.02,.013)),g(mid(43,46)+[0,0,-.001],(.022,.02,.013)));lip=np.maximum.reduce([g(L[i],(.0055,.012,.0045)) for i in (49,50,51,52,53,55,56,57,58,59,61,62,63,65,66,67)])
# --- colour -------------------------------------------------------------------------------------------------
lg=np.log(np.clip(A,2e-3,1));md=np.array([np.median(lg[...,k][(w>.9)&(feat<.1)]) for k in range(3)],np.float32);TGT=np.log(np.array([.435,.268,.184],np.float32));lg=lg-md+TGT
sc_=[a for a in sys.argv if a.endswith('_scalp.npz')];Q0=G.load()
if sc_:
    sv_=np.load(sc_[0])['scalp'];sm_=G.catmull_clark(np.repeat(sv_[:,None],3,1),Q0.quads[Q0.faces_of('skin')])[0];scalp=up(TP.fillholes(R.interp(sm_,Fq,tid,bc).astype(np.float32),mask.astype(np.float32))[...,0])
else: scalp=np.zeros_like(w)
cut=np.clip((P[...,2]-(L[8][2]-.040-.25*np.clip(P[...,1]-.0,0,.08)*-1.))/.030,0,1)*np.clip((Ev[:,1].max()+.004-P[...,1])/.010,0,1)*(1-np.clip(scalp*4,0,1));w=w*cv2.GaussianBlur(cut.astype(np.float32),(0,0),1.2*mm)*(1-.75*np.clip(ear,0,1))
JR,JL=L[8:17],L[8::-1];zj=np.where(P[...,0]>0,np.interp(P[...,1],np.maximum.accumulate(JR[:,1]),JR[:,2]),np.interp(P[...,1],np.maximum.accumulate(JL[:,1]),JL[:,2]));w=w*np.clip(1-(zj+.001-P[...,2])/.009,0,1)
tmp=np.clip((np.abs(P[...,0])-.052)/.006,0,1)*np.clip((P[...,2]-.000)/.010,0,1);w=w*(1-tmp)
blr=lambda a,sg:cv2.GaussianBlur(a,(0,0),sg)
sm=lambda a,sg:cv2.resize(cv2.GaussianBlur(cv2.resize(a.astype(np.float32),(S//8,S//8),interpolation=cv2.INTER_AREA),(0,0),sg/8),(S,S),interpolation=cv2.INTER_LINEAR)
for sg,k in ((7*mm,.80),(3.2*mm,.55)):   # flatten what is left of broad light and shade; painted zones follow below
    m_=(np.clip((w-.3)/.5,0,1)*(1-np.clip(feat*1.6,0,1))).astype(np.float32);e_=np.clip(lg-TGT,-.9,.6);d_=sm(m_,sg);lp=np.stack([sm(e_[...,c]*m_,sg) for c in range(3)],-1)/(d_[...,None]+1e-3);lg=lg-lp*k*(np.clip(d_/.08,0,1)*(1-.8*np.clip(feat*1.3,0,1)))[...,None]
yt=TGT@np.array([.3,.6,.1],np.float32);y0=lg@np.array([.3,.6,.1],np.float32);lg=lg-(np.clip(y0-(yt+.05),0,None)*.75)[...,None]
bw=np.zeros((768,768),np.float32)
for a_,b_ in ((17,22),(22,27)):
    for i in range(a_,b_-1):
        for t_ in np.linspace(0,1,5): bw=np.maximum(bw,g(L[i]*(1-t_)+L[i+1]*t_,(.007,.02,.0085),True))
bi=np.zeros((768,768),np.float32)   # inner brow half: the photograph is a smear there, strands carry it instead
for a_,b_ in ((21,19),(22,24)):
    for t_ in np.linspace(0,1,9): bi=np.maximum(bi,g(L[a_]*(1-t_)+L[b_]*t_,(.0065,.02,.0095),True)*np.interp(t_,[0,.6,1],[1,1,.35]))
bw=np.clip(up(bw)*1.6,0,1);bi=np.clip(up(bi)*1.7,0,1);e_=lg-TGT;lg=lg-e_*(np.clip(-e_.mean(-1,keepdims=True)-.05,0,1)>0)*np.maximum(bw*.62,bi*.86)[...,None]
yb=lg@np.array([.3,.6,.1],np.float32);kb=(np.clip(bw*1.2,0,1)*np.clip((TGT@np.array([.3,.6,.1],np.float32)-yb-.15)/.4,0,1))[...,None];lg=lg*(1-kb*.8)+(yb[...,None]+np.array([.10,-.02,-.12],np.float32))*kb*.8
ec=np.clip(eyez*1.3,0,1)[...,None];y2=lg@np.array([.3,.6,.1],np.float32);c2=lg-y2[...,None];cT=TGT-(TGT@np.array([.3,.6,.1],np.float32));lg=y2[...,None]+c2*(1-ec*.6)+cT*ec*.6;yt=TGT@np.array([.3,.6,.1],np.float32);lg=lg+(np.clip(yt-y2,0,.5)*.40*(1-kb[...,0]))[...,None]*ec*(y2>yt-.9)[...,None]
# leftovers of the photographs: hard shade edge on the nose bridge, single hairs over ear and cheek, grey gloss patches
wy=np.array([.3,.6,.1],np.float32);yT=float(TGT@wy);nz_=np.clip(g(L[28]+[0,.004,.002],(.017,.03,.021))*1.5,0,1)*(1-np.clip(eyez*1.2,0,1));m2=np.clip(w,0,1)
lpf=np.stack([blr(np.clip(lg[...,c]-TGT[c],-.5,.5)*m2,1.7*mm) for c in range(3)],-1)/(blr(m2.astype(np.float32),1.7*mm)[...,None]+1e-3);lg=lg-lpf*(.85*nz_)[...,None]
prot=np.clip(np.maximum.reduce([bw*1.3,eyez*1.6,lip*1.5,beardz*1.2,g(L[33],(.014,.02,.008))*1.6]),0,1);yy_=lg@wy;lg=lg+(np.clip(yT-.13-yy_,0,None)*.93*(1-prot))[...,None]
gx=np.full((800,800),0,np.uint8);cv2.fillPoly(gx,[np.round((L[48:60][:,[0,2]]-L[62][[0,2]])*10000*[1,-1]+400).astype(np.int32)],255);gx=cv2.GaussianBlur(cv2.dilate(gx,np.ones((3,3))),(0,0),5).astype(np.float32)/255
lipk=cv2.remap(gx,((P[...,0]-L[62][0])*10000+400).astype(np.float32),((L[62][2]-P[...,2])*10000+400).astype(np.float32),cv2.INTER_LINEAR,borderValue=0)*(P[...,1]<L[48][1]+.004);y3=lg@wy;c3=lg-y3[...,None];kc=((.55+.30*np.clip(lip*1.6,0,1))*(1-lipk)*(1-kb[...,0]))[...,None];lg=y3[...,None]+c3*(1-kc)+(TGT-yT)*kc
LT=np.log(np.array([.345,.165,.128],np.float32));yl=lg@wy;lc=yl[...,None]-yT+LT+.18;rd=np.clip(1-((lg[...,0]-lg[...,1])-(TGT[0]-TGT[1])-.02)/.16,0,1);lk=lipk*(.62+.36*rd);lc=lc-(.16*rd)[...,None];lg=lg*(1-lk[...,None])+(lc*.55+np.minimum(lc,LT+.12)*.45)*lk[...,None]
fill=TGT*(1-lipk[...,None])+LT*lipk[...,None];lg=lg*w[...,None]+(fill)*(1-w[...,None])
al=np.stack([cv2.GaussianBlur(tile(O+'albedo_detail_cheek.png',1.3)[...,2-k]/255.,(0,0),.6) for k in range(3)],-1);al=np.log(np.clip(al/np.median(al.reshape(-1,3),axis=0),.6,1.6));lg=lg+al*(1.0-.35*w)[...,None]
mot=N(5,1)*.5+N(14,2)*.8;mot2=N(9,3)*.8;lg=lg+(mot*.030)[...,None]*np.array([.6,1.2,1.1],np.float32)+(mot2*.020)[...,None]*np.array([1,1,1],np.float32)
red=.13*tip+.13*alar+.10*cheek+.05*chin+.16*ear;lg=lg+red[...,None]*np.array([.15,-.75,-.60],np.float32)
lg=lg+(fore*.035)[...,None]*np.array([.6,1.,.6],np.float32);lg=lg+(beardz*.075)[...,None]*np.array([-1.15,-.55,-.30],np.float32);lg=lg+(eyez*.035)[...,None]*np.array([-.7,-1.25,-.85],np.float32)
lg=lg*(1-scalp[...,None]*.62)+np.log(np.array([.085,.068,.062],np.float32))*scalp[...,None]*.62
neck=np.clip((L[8][2]-.004-P[...,2])/.03,0,1);lg=lg+(neck*.05)[...,None]*np.array([-.5,-.9,-1.1],np.float32)
# moles / freckles
for i in range(26):
    j=rng.integers(0,S,2);
    if mask[j[0]*1536//S,j[1]*1536//S] and feat[j[0],j[1]]<.05:
        r=rng.uniform(.25,.6)*mm;y,x=j;a=int(r*4);sl=(slice(max(y-a,0),y+a),slice(max(x-a,0),x+a));yy,xx=np.mgrid[sl[0].start:min(sl[0].stop,S),sl[1].start:min(sl[1].stop,S)];b=np.exp(-(((yy-y)**2+(xx-x)**2)/r**2)**1.5);lg[yy,xx]-=(b*rng.uniform(.12,.5))[...,None]*np.array([.7,1,1.2],np.float32)
# scar on his right cheek, thin old scratch rising toward the nose, plus a nick on the bridge
def seg(a,b,wd,wob=.0008,seed=0):
    a,b=np.array(a),np.array(b);d=b-a;t=((P[...,0]-a[0])*d[0]+(P[...,2]-a[1])*d[1])/(d@d);off=((P[...,0]-a[0])*d[1]-(P[...,2]-a[1])*d[0])/np.linalg.norm(d)+wob*np.sin(t*7+seed)+wob*.5*np.sin(t*17+seed*3);tp=np.clip(t/.18,0,1)*np.clip((1-t)/.25,0,1);tp=np.where((t>0)&(t<1),tp,0);return (np.exp(-(off/(wd*(.35+.65*tp)))**2)*np.sqrt(tp)*(P[...,1]<.02)).astype(np.float32)
brk=np.clip(1.15+N(5,21)*1.1,.25,1);sc=np.maximum.reduce([seg((-.0560,-.0365),(-.0290,-.0190),.00036,.00030)*brk,.80*seg((-.0520,-.0330),(-.0370,-.0225),.00024,.00022,seed=2)*brk,.45*seg((-.0410,-.0290),(-.0330,-.0232),.00020,.0002,seed=4),.30*seg((-.0045,-.0165),(.0070,-.0095),.00022,.0002,seed=1)]);halo=cv2.GaussianBlur(sc,(0,0),1.3*mm)
lg=lg+(sc*.62)[...,None]*np.array([-.22,-.95,-.80],np.float32)+(halo*.55)[...,None]*np.array([.03,-.30,-.24],np.float32)
M=G.load();Q=M.quads[M.faces_of('skin')];rim=lambda n:up(R.interp(np.repeat(G.catmull_clark(np.repeat(M.mask(n).astype(float)[:,None],3,1),Q)[0][:,:1],3,1),Fq,tid,bc)[...,0])
for n,col,a0,a1 in (('eye_sockets',(.46,.215,.165),.02,.45),('mouth_sock',(.24,.075,.062),.12,.6)):
    a=np.clip((rim(n)-a0)/(a1-a0),0,1)[...,None];lg=lg*(1-a)+np.log(np.array(col,np.float32))*a
A=np.clip(np.exp(lg),0,1);cv2.imwrite(out+'_albedo.png',(np.clip(TP.srgb(A),0,1)*255+rng.uniform(0,.999,A.shape)).astype(np.uint8)[...,::-1])
# --- height (mm) --------------------------------------------------------------------------------------------
pt=lambda n,px,sd:(lambda t:(t-np.median(t))/(np.percentile(t,84)-np.percentile(t,16))*2)(tile(O+f'pore_{n}_height16.png',px,seed=sd));pc,pf,ph=pt('cheek',1.45,0),pt('forehead',1.5,31),pt('chin',1.5,77);wf=np.clip(fore*1.6,0,1);wc=np.clip(chin*1.5,0,1)*(1-wf);b=pc*(1-wf-wc)+pf*wf+ph*wc
amp=.025+.015*np.maximum(tip,alar)+.007*np.clip(cheek,0,1)-.013*eyez;hgt=np.clip(b,-3,3)*amp*(1-lip)
Yl=lg@np.array([.3,.6,.1],np.float32);hp=lambda a,b_:cv2.GaussianBlur(Yl,(0,0),a*mm)-cv2.GaussianBlur(Yl,(0,0),b_*mm);sk=(1-np.clip(feat*1.2,0,1));hgt+=np.clip(hp(.12,.6),-.08,.08)*.12*w*(sk+.0)+np.clip(hp(.12,.8),-.25,.25)*.35*w*lip;hgt+=sc*-.10+halo*.03
hgt+=N(2.2,8)*.010+N(6,9)*.020;print('height mm std',hgt.std(),hgt.min(),hgt.max());cv2.imwrite(out+'_bump.png',(np.clip(hgt/.6+.5,0,1)*65535).astype(np.uint16))
ro=.47-.085*np.clip(fore+tip+bridge,0,1)-.03*cheek-.03*eyez+.03*beardz+.05*neck-.10*lip+.05*ear+N(7,11)*.018+np.clip(-b,-1,2)*.018-sc*.08;cv2.imwrite(out+'_rough.png',(np.clip(ro,.2,.8)*65535).astype(np.uint16));print('done')
