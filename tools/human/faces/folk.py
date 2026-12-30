# Paint one townsperson's head sheet from an approved portrait. Everything is
# found by facial landmarks: folk.py id head portrait key=value...
import sys,pickle;S=__import__('os').environ['HONRO_FACE_WORK'].rstrip('/')+'/';sys.path.insert(0,S)
from heads import *;from fit import pose,R;from lopsided import field,_noise;import lopsided
from scipy.interpolate import RBFInterpolator,PchipInterpolator
from scipy.ndimage import map_coordinates
import cv2
st=lambda v,a,b:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
ART=__import__('os').getcwd()+'/art/portraits/npc-game-tone-v3/'
OPEN=json.load(open(__import__('os').getcwd()+'/tools/human/faces/openings.json'))
LO=[33,7,163,144,145,153,154,155,133];UP=[33,246,161,160,159,158,157,173,133]
LO2=[263,249,390,373,374,380,381,382,362];UP2=[263,466,388,387,386,385,384,398,362]
def paint(name,head,art,hair=(.10,.085,.08),skin=None,seed=None,uneven=1.,grey=0.,nape=0,wipe=None,soft=0,clean=(),out=None,smooth=0.,line=0):
  b=pickle.load(open(S+'heads.pkl','rb'))[head];h=b['base'];donor=D[h][0];z0=D[h][3];A,mk=b['cyl'];ss=2;seed=seed if seed is not None else sum(map(ord,name))
  im=np.array(Image.open(ART+art+'.png').convert('RGB'));p=np.load(S+f'lm_{art}.npy');d3=np.load(S+f'd3_{donor}.npy').copy()
  # correspondences: head point ↔ portrait point. Lids by the exact opening of the head.
  P3=[];P2=[];wt=[]
  vis=np.concatenate([p[:468]]);skip=set(LO+UP+LO2+UP2)
  front=raster(np.stack([(b['full'][0][:,0]+.1)*1500,(b['full'][0][:,1].max()-b['full'][0][:,1])*1500],1),b['full'][3],b['full'][0],300,600,b['full'][0][:,2]);top=b['full'][0][:,1].max()
  def on(x,y):
    i,j=int(round((top-y)*1500)),int(round((x+.1)*1500));return np.array([x,y,front[0][i,j,2]])
  for i in range(468):
    if i in skip or 474<=i:continue
    P3.append(d3[i]);P2.append(p[i]);wt.append(1.)
  O=OPEN[donor];up,lo=np.array(O['upper'],float),np.array(O['lower'],float);fu,fl=PchipInterpolator(*up.T),PchipInterpolator(*lo.T);xa,xb=up[0,0],up[-1,0]
  E=[p[468:539],p[544:615]]
  for s_,e in ((1,E[0]),(-1,E[1])):
    c=e[:16];low,upp=c[:9],np.r_[c[:1],c[9:16],c[8:9]];ax=c[8]-c[0];L=ax@ax
    for q,f in ((low,fl),(upp,fu)):
      for v in q:
        t=np.clip((v-c[0])@ax/L,0,1);x=xa+(xb-xa)*t;P3.append(on(s_*x/1000,f(x)/1000));P2.append(v);wt.append(3.)
  P3=np.array(P3);P2=np.array(P2);wt=np.array(wt);wt*=np.where(P3[:,0]>.012,.35,1.)
  sub=wt>0;q,proj,_=pose(P3[sub],P2[sub],wt[sub]);X3,Y3=unit(P3,h);rot=R.from_euler('yxz',q[:3]).as_matrix()
  far=np.array([(-62,40),(0,40),(62,40),(-62,205),(0,212),(62,205),(-70,120),(70,120)],float);_,uq=np.unique(np.round(np.c_[X3,Y3]*2),axis=0,return_index=True)
  warp=RBFInterpolator(np.r_[np.c_[X3,Y3][uq],far],np.r_[(P2-proj(P3))[uq],np.zeros((8,2))],kernel='thin_plate_spline',smoothing=np.r_[1.2/wt[uq],np.full(8,1.)])
  G=A[mk];P,N,hr=G[:,:3],G[:,3:6],G[:,6]
  ex=abs(O['iris'][0]);my={'damheo':1487,'sodan':1384}[donor];ny={'damheo':1508,'sodan':1400}[donor]
  rg=np.random.default_rng(seed);sg=rg.choice([-1,1]);ch=[1.8*rg.uniform(.6,1.2),-1.*rg.uniform(.3,1.2),rg.uniform(.4,1.1),1.4*rg.uniform(.4,1.1),.9*rg.uniform(.4,1),1.2*rg.uniform(.4,1),1.*rg.uniform(.5,1.2),.8,.055];ch=[c*uneven for c in ch]
  dx,dy,tone=field(name,sg*P[:,0]*1000,P[:,1]*1000,face=(ex,O['iris'][1],my,ny),char=ch,seed=seed);dx=dx*sg
  Q=P+np.c_[dx,dy,dx*0]/1000;NN=N.copy();mir=Q[:,0]>0;Q[mir,0]*=-1;NN[mir,0]*=-1
  X,Y=unit(Q,h);uv=proj(Q);nearby=(np.abs(X)<80)&(Y>30)&(Y<222);uv[nearby]+=warp(np.c_[X,Y][nearby]);facing=(NN@rot.T)[:,2]
  # what of the portrait is face
  a=im.astype(float)/255;Lb=cv2.cvtColor(im,cv2.COLOR_RGB2LAB).astype(float);hull=cv2.convexHull(p[:468].astype('f4')).astype(int);M=np.zeros(im.shape[:2],'u1');cv2.fillConvexPoly(M,hull,255)
  eyel,eyer=p[33],p[263];size=np.hypot(*(p[10]-p[152]));M=cv2.erode(M,cv2.getStructuringElement(2,(max(3,int(size*.05))|1,)*2))
  yy,xx=np.mgrid[:im.shape[0],:im.shape[1]];cheek=Lb[(M>0)&(yy>p[33,1]+size*.06)&(yy<p[2,1])&(xx<p[4,0])];med=np.median(cheek,0)
  brow=p[:468][[70,63,105,66,107]];browy=np.interp(xx[0],brow[:,0],brow[:,1])
  d=np.sqrt(((Lb-med)[...,1:]**2).sum(2)*1.6+np.minimum(0,Lb[...,0]-med[0]+18)**2);skinny=d<17
  away=(yy<browy[None]-size*.055)|(xx<p[70,0]-size*.03)&(yy<p[2,1])|(xx<p[234,0]+size*.14);bad=away&~skinny;bad=cv2.dilate(bad.astype('u1'),cv2.getStructuringElement(2,(7,7)))
  ok=(M>0)&(bad==0);n,lab,sts,_=cv2.connectedComponentsWithStats(ok.astype('u1'));ok=lab==1+sts[1:,4].argmax();ok=gaussian_filter(np.where(distance_transform_edt(ok)>5,1.,0),4)
  smp=np.stack([map_coordinates(a[...,c],[uv[:,1],uv[:,0]],order=3,mode='nearest') for c in range(3)],1).clip(0,1)
  al=map_coordinates(ok,[uv[:,1],uv[:,0]],order=1)*st(facing,.10,.36)*nearby
  XX,YY=unit(P,h)
  if soft: # a young skin keeps its features, not the lines between them
    g=lambda x,y,rx,ry:np.exp(-(((np.abs(XX)-x)/rx)**2+((YY-y)/ry)**2)**2);keepf=np.clip(g(32,104,23,12)+g(24,91,25,8)+g(0,138,15,17)+g(0,167,24,13),0,1);al=al*(1-soft*(1-keepf))
  for x,y,rx,ry in clean:al=al*(1-np.exp(-(((np.abs(XX)-x)/rx)**2+((YY-y)/ry)**2)**2))
  if wipe:al=al*(1-np.exp(-(((XX-wipe[0])/wipe[2])**2+((YY-wipe[1])/wipe[3])**2)**2))
  # the skin beneath: one tone, warmer at ears and nose, darker under the jaw
  tonep=np.median(smp[(al>.9)&(Y>112)&(Y<150)],0);base=np.repeat(tonep[None],len(P),0);ear=st(np.abs(P[:,0]),.068,.074)*st(YY,*((88,92) if head=='woman' else (80,84)))*(1-st(YY,150,165));base*=1-ear[:,None]*np.array([.02,.10,.10]);base*=(1-.16*st(YY,190,240)-.10*np.clip(-N[:,1],0,1))[:,None];base*=(1+.014*_noise(seed+9,P[:,0]*1000,P[:,1]*1000,30))[:,None]
  # portraits are lit from one side: the paint keeps the drawing, less of the lamp
  im2=np.zeros((H*ss,W*ss,4));im2[mk]=np.c_[smp*al[:,None],al];lowf=gaussian_filter(im2,(26,26,0));lo_=lowf[...,:3]/np.maximum(.02,lowf[...,3:]);smp=smp*(tonep/np.maximum(.05,lo_[mk]))**.45
  o=base*(1-al[:,None])+smp.clip(0,1)*al[:,None]
  # hair drawn in strands, from the brow line up and back
  if head!='bald':
    top=88 if head=='woman' else 80;hl=PchipInterpolator(*(([0,14,32,46,55,62,67,72,77,97,104,112,130,165],[42+line,47+line,56+line,63+line,70+line,84,97,98,90,88,100,124,166,170]) if head=='woman' else ([0,14,32,46,55,62,67,72,77,97,104,112,130,165],[47+line,44+line,38+line,48+line,61+line,82,103,105,86,80,92,116,140,146])))
    hm=st(hl(np.abs(XX).clip(0,165))+1.2*_noise(seed+5,P[:,0]*1000,P[:,2]*1000,16)-YY,-3.2,5.2)
    r=np.random.default_rng(seed+3);tile=np.zeros((256,256));tile=gaussian_filter(r.normal(size=(256,256)),(.7,26),mode='wrap');tile+=.8*gaussian_filter(r.normal(size=(256,256)),(2.2,40),mode='wrap')*2;tile/=tile.std()
    # strands run back over the skull: along them |x| grows, across them height
    if head=='woman':cr,alng=YY+.30*np.abs(XX),np.abs(XX)
    else:cr,alng=np.where(XX<0,XX+326.73,XX)*256/326.73*2,YY
    s_=map_coordinates(tile,[(cr*(2.2 if head=='woman' else 1))%256,(alng*1.1)%256],order=1,mode='wrap');hc=np.array(hair)[None]*(1+(.30-.18*bool(grey))*s_+.35*np.clip(N[:,1],0,1))[:,None]
    if head=='woman': # parted in the middle
      part=np.exp(-((P[:,0]*1000-1.2)/1.15)**2)*st(P[:,2]*1000,-25,15);hc=hc*(1-.72*part[:,None])+np.array([.66,.47,.37])[None]*.72*part[:,None]
    if grey:hc=hc*(1-grey*st(s_,.2,1.2))[:,None]+np.array([.50,.48,.46])*(grey*st(s_,.2,1.2))[:,None]
    edge=hm+.42*s_*(4*hm*(1-hm));hm=st(edge,.2,.8);o=o*(1-hm[:,None])+hc.clip(0.02,1)*hm[:,None]
  else:
    o=o*(1-(.13*hrb(b,P,h,XX,YY)*(1-ear)))[:,None]
  if skin:o=o*np.array(skin)
  o=(o*np.where(np.abs(XX)<75,tone,1)[:,None]).clip(0,1)
  # eyes stay open: the shader turns a ball behind them
  x=-np.abs(P[:,0])*1000;y=P[:,1]*1000;ins=(x>xa)&(x<xb)&(P[:,2]>z0+.02);t=fu(x.clip(xa,xb));l=fl(x.clip(xa,xb));op=st(np.minimum(t-y,y-l),-.15,.3)*ins
  lash=st(-np.abs(y-t-.3),-.7,-.2)*ins*(x<xb-1);o*=(1-.8*lash)[:,None]
  full=np.zeros((H*ss,W*ss,4));full[mk]=np.c_[o,1-op];idx=distance_transform_edt(~mk,return_distances=False,return_indices=True);full=full[idx[0],idx[1]]
  small=cv2.resize(full,(W,H),interpolation=cv2.INTER_AREA);Image.fromarray((small*255+.5).astype('u1')).save(S+f'folk_{name}.png');print(name,'yaw',round(np.degrees(q[0])),'cover',round(al.mean(),3),'tone',tonep.round(2));return b,small
def hrb(b,P,h,X,Y):return st(100-Y+np.abs(X)*0,0,10)*st(np.abs(X)+(75-Y)*2,20,50)
FOLK={ 'worker':('man','worker_mature',{}),'young':('man','worker_young',{}),'elder':('man','man_elder',dict(hair=(.42,.40,.39),grey=.4)),
 'keeper':('man','keeper',dict(hair=(.13,.12,.12),grey=.25)),'abbot':('bald','monk_elder',{}),'monk':('bald','monk_young',{}),
 'wife':('woman','woman_mature',dict(soft=.15)),'maid':('woman','yeonsil',dict(soft=.45,clean=[(35,88,4.2,9),(30.5,80,5,5)])),'kid':('woman','yeonsil',dict(soft=.85,clean=[(35,88,4.2,9),(30.5,80,5,5)],uneven=.7,seed=5)),'seer':('woman','woman_mature',dict(hair=(.60,.58,.56),grey=.2)),'shade':('man','guard_spirit',dict(wipe=(44,168,19,27)))}
if __name__=='__main__':
  k=sys.argv[1];h,a,kw=FOLK[k];paint(k,h,a,**kw)
