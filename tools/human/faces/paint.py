import sys;sys.path.insert(0,__import__('os').environ['HONRO_FACE_WORK'])
from lib import *;from fit import *
from lopsided import field,FACE
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import gaussian_filter,map_coordinates,distance_transform_edt
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def soft_poly(polys,size,box_blur):
  im=Image.new('L',size,0);d=ImageDraw.Draw(im)
  for p in polys:d.polygon([tuple(q) for q in p],fill=255)
  return np.array(im)/255.
from scipy.interpolate import PchipInterpolator
# The portraits look aside. An eye copied from them and mirrored looks outward on
# both sides, so what lies between the lids is painted anew, looking ahead.
EYES={'hwigyeom':dict(up=[(-84,713.6),(-80,714.8),(-74,715.5),(-68,715.3),(-62,714),(-58,712),(-55,710.1)],lo=[(-84,713.4),(-81,710.8),(-76,709.2),(-70,709),(-64,709.4),(-58,709.6),(-55,710)],at=(-69.3,712.5),r=6.1,iris=(.23,.145,.10),white=(.80,.74,.70)),
'damheo':dict(up=[(-47,1552.6),(-42,1553.3),(-36,1553.9),(-30,1554),(-25,1553.6),(-21,1552.3),(-18,1550.3)],lo=[(-47,1552),(-44,1550),(-40,1548.9),(-35,1548.3),(-29,1548.7),(-24,1549.2),(-18,1550)],at=(-32.2,1551.3),r=5.9,iris=(.27,.22,.18),white=(.78,.72,.65)),
'sodan':dict(up=[(-47.5,1447.6),(-43,1449),(-37,1449.9),(-31,1449.9),(-26,1449),(-21,1447.4),(-17,1445.2),(-14.5,1443.6)],lo=[(-47.5,1447.3),(-44,1445.2),(-41,1443.8),(-36,1442.9),(-31,1442.9),(-25,1443.4),(-19,1443.1),(-14.5,1443.4)],at=(-31.0,1446.5),r=6.2,iris=(.30,.20,.17),white=(.84,.78,.76))}
def gaze(k,P,x0,o,z0):
  if k not in EYES:return o
  E=EYES[k];side=np.where(P[:,0]>x0,1.,-1.);x=np.where(side>0,2*x0-P[:,0],P[:,0]);y=P[:,1]
  u=np.array(E['up']);l=np.array(E['lo']);inr=(x>u[0,0])&(x<u[-1,0])&(P[:,2]>z0)&(y>l[:,1].min()-3)&(y<u[:,1].max()+3)
  top=PchipInterpolator(*u.T)(x.clip(u[0,0],u[-1,0]));low=PchipInterpolator(*l.T)(x.clip(l[0,0],l[-1,0]))
  st=lambda v,a,b:(lambda t:t*t*(3-2*t))(((v-a)/(b-a)).clip(0,1))
  cover=st(np.minimum(top-y,y-low),-.22,.22)*inr
  dx=x-E['at'][0];dy=y-E['at'][1];r=np.hypot(dx,dy);R=E['r']
  c=np.array(E['white'])[None]*(1-.20*st(np.abs(dx),R,R+7))[:,None];c=c*[[1,1,1]]
  corner=st(x,u[-1,0]-4.2,u[-1,0]-.6)[:,None];c=c*(1-corner)+np.array([.62,.36,.32])*corner
  ang=np.arctan2(dy,dx);fib=1+.10*np.sin(ang*23)+.07*np.sin(ang*41+1.3)
  ir=np.array(E['iris'])[None]*(fib*(.78+.75*st(-dy,-R*.4,R*.9)))[:,None];ir*=(1-.62*st(r,R*.74,R*.98))[:,None];ir*=(1-.94*st(-r,-R*.46,-R*.36))[:,None]
  m=st(-r,-R-.25,-R+.25)[:,None];c=c*(1-m)+ir*m
  # the lid's shade lies on the ball; the light sits on the same side of both
  c=c*(1-.55*st(-(top-y),-2.6,.1))[:,None]*(1-.18*st(-(y-low),-1.,.1))[:,None]
  gx=P[:,0]-(np.where(side>0,2*x0-E['at'][0],E['at'][0])-1.9);g=st(-np.hypot(gx,dy-1.35),-1.15,-.6)[:,None];c=c*(1-g)+np.array([.93,.93,.92])*g
  # a fine dark line where the upper lashes grow
  lash=st(-np.abs(y-top-.35),-.75,-.25)*inr*(x<u[-1,0]-1);o=o*(1-.85*lash)[:,None]
  return o*(1-cover[:,None])+c*cover[:,None]
def main(k,src,out):
  ms=load(k);m=[m for m in ms if SK[k][0] in m['mat']][0];M=marks[k];x0=SK[k][1]
  A,mask=lookup(m,k);sh=np.array([a[0] for a in M['pts']],float);P2=np.array([a[1] for a in M['pts']],float);w=np.array([a[2] if len(a)>2 else 1 for a in M['pts']],float)
  P3=np.array([at(A,mask,*s) for s in sh]);q,proj,_=pose(P3,P2,w)
  W=sh.copy();far=np.array([(60,60),(60,130),(60,200),(100,60),(128,60),(100,205),(128,205)],float)
  warp=RBFInterpolator(np.r_[W,far],np.r_[P2-proj(P3),np.zeros((len(far),2))],kernel='thin_plate_spline',smoothing=np.r_[M.get('stiff',2)/w,np.full(len(far),1)])
  atlas=np.array(Image.open(src).convert('RGB')).astype(float)/255;H,Wd=atlas.shape[:2]
  G,mk=raster(m['U']*[Wd,H],m['I'],np.c_[m['P'],m['N']],Wd,H)
  P=G[mk][:,:3];N=G[mk][:,3:]
  dx,dy,tone=field(k,(P[:,0]-x0)*1000,P[:,1]*1000);P0=P;P=P+np.c_[dx,dy,dx*0]/1000
  mirror=P[:,0]>x0;Q=P.copy();NN=N.copy();Q[mirror,0]=2*x0-Q[mirror,0];NN[mirror,0]*=-1
  s=cyl(Q,k)
  uv=np.zeros((len(P),2));face=(Q[:,2]>SK[k][3]-.01)&(s[:,1]>50)&(s[:,1]<215)
  uv[face]=proj(Q[face])+warp(s[face])
  rot=R.from_euler('yxz',q[:3]).as_matrix();facing=(NN@rot.T)[:,2]
  art=np.array(Image.open(M['art']).convert('RGB')).astype(float)/255
  ok=soft_poly(M['use'],(art.shape[1],art.shape[0]),0);ok=gaussian_filter(np.where(distance_transform_edt(ok)>M.get('feather',5),1.,0),M.get('feather',5)*.55)
  if 'hair' in M:
    # the cap of combed hair that is part of this head: known by its grey
    hr=soft_poly(M['hair'],(art.shape[1],art.shape[0]),0);hr=gaussian_filter(np.where(distance_transform_edt(hr)>4,1.,0),3)
    o_=gaussian_filter(atlas,(1.5,1.5,0));sat=((o_.max(2)-o_.min(2))/np.maximum(o_.max(2),.02))[mk]
    cap=np.clip((.30-sat)/.08,0,1)*(s[:,1]<118);top=cap>0
    uv[top]=proj(Q[top])+np.array(M['comb'])
  smp=np.stack([map_coordinates(art[...,c],[uv[:,1]-.0,uv[:,0]-.0],order=3,mode='nearest') for c in range(3)],1).clip(0,1)
  if 'plain' in M: # marks one cheek only
    a2=np.array(Image.open(M['plain']).convert('RGB')).astype(float)/255;other=np.stack([map_coordinates(a2[...,c],[uv[:,1],uv[:,0]],order=3,mode='nearest') for c in range(3)],1).clip(0,1)
    smp=np.where((G[mk][:,0]>x0)[:,None],other,smp)
  # below the nose the portrait shows some of its other side: use it, unmirrored
  if k in FACE:
    xx=(P[:,0]-x0)*1000;yy=P[:,1]*1000;far=(xx>-2)&(yy<FACE[k][2]-11)&(yy>FACE[k][2]-46)&(P[:,2]>SK[k][3]+.02);t=np.clip((15.5-xx)/8,0,1)*np.clip((FACE[k][2]-12-yy)/5,0,1)*np.clip((yy-FACE[k][2]+46)/8,0,1)
    fc=np.clip(((N@rot.T)[:,2]-.22)/.25,0,1);t=(t*fc)[far];t=t*t*(3-2*t);u2=proj(P[far])+warp(cyl(P[far],k));t=t*map_coordinates(ok,[u2[:,1],u2[:,0]],order=1)
    c2=np.stack([map_coordinates(art[...,c],[u2[:,1],u2[:,0]],order=3,mode='nearest') for c in range(3)],1).clip(0,1)
    # its shade is evened out, its drawing kept
    lo=lambda im_,u_:np.stack([map_coordinates(gaussian_filter(im_[...,c],9),[u_[:,1],u_[:,0]],order=1,mode='nearest') for c in range(3)],1)
    c2=(c2*(lo(art,uv[far])/np.maximum(lo(art,u2),.03))**.85).clip(0,1);smp[far]=smp[far]*(1-t[:,None])+c2*t[:,None]
  a=map_coordinates(ok,[uv[:,1],uv[:,0]],order=1)*face*np.clip((facing-.12)/.25,0,1)
  # one skin tone: the art takes the tone the neck and hands already have
  if 'hair' in M:
    b=map_coordinates(hr,[uv[:,1],uv[:,0]],order=1)*cap*np.clip((facing-.15)/.3,0,1);a=np.maximum(a*(1-cap),b);hold=np.median(atlas[mk][b>.8],0)/np.median(smp[b>.8],0);smp[top]*=hold
  old=atlas[mk]
  # where the art gives way to the old skin the two must agree
  edge=(a>.05)&(a<.6)&(s[:,1]>M.get('edge',(98,150))[0])&(s[:,1]<M.get('edge',(98,150))[1])&(facing>.4);lum=smp.mean(1);edge&=lum>np.median(lum[edge])*.8
  gain=np.median(old[edge],0)/np.median(smp[edge],0);gain=gain**M.get('tone',1.);print('gain',gain,'edge',edge.sum(),'art px',a.sum())
  if 'drop' in M:
    for (x,y,rx,ry) in M['drop']:a=a*(1-np.exp(-(((s[:,0]-x)/rx)**2+((s[:,1]-y)/ry)**2)**2))
  for (x,y,rx,ry,g) in M.get('ink',[]):smp=smp**(1+(g-1)*np.exp(-(((s[:,0]-x)/rx)**2+((s[:,1]-y)/ry)**2)**2)*np.clip((np.median(smp.mean(1)[edge])-smp.mean(1))/.12,0,1))[:,None]
  new=(smp*np.where((cap>.5)[:,None],1,gain) if 'hair' in M else smp*gain).clip(0,1)
  o=old*(1-a[:,None])+new*a[:,None]
  o=(o*np.where(face,1+(tone-1)*np.clip((facing-.1)/.4,0,1),1)[:,None]).clip(0,1)
  o=gaze(k,P0*1000,x0*1000,o,SK[k][3]*1000)
  if 'bag' in M: # behind the lips it is dark and red, whatever the portrait shows there
    bx,y0b,y1b,z0b=M['bag'];g_=m['P'];q=np.c_[(g_[:,0]*1000+50)*4,(y1b*1000+8-g_[:,1]*1000)*4];hh=int((y1b-y0b)*4000+64);fz,fm=raster(q,m['I'],g_[:,2:3],400,hh,g_[:,2])
    X=G[mk][:,0];Y=G[mk][:,1];Zz=G[mk][:,2];qi=((X*1000+50)*4).astype(int).clip(0,399);qj=((y1b*1000+8-Y*1000)*4).astype(int).clip(0,hh-1)
    deep=np.clip((fz[qj,qi,0]-Zz-.0035)/.002,0,1)*fm[qj,qi]*(np.abs(X)<bx)*(Y>y0b)*(Y<y1b)*(Zz>z0b)
    o=o*(1-deep[:,None])+np.array([.20,.075,.065])*deep[:,None]
  res=atlas.copy();res[mk]=o
  # gutters follow their nearest painted texel
  idx=distance_transform_edt(~mk,return_distances=False,return_indices=True);res2=res[idx[0],idx[1]];d=distance_transform_edt(~mk);res=np.where((d<6)[...,None],res2,res)
  Image.fromarray((res*255+.5).astype('u1')).save(out);np.save(S+f'alpha_{k}.npy',np.zeros(1))
if __name__=='__main__':main(*sys.argv[1:4])
