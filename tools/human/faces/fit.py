import sys;sys.path.insert(0,__import__('os').environ['HONRO_FACE_WORK'])
from lib import *
from PIL import Image,ImageDraw
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as R
from marks import marks
def lookup(m,k):
  """sheet pixel -> 3d of the outermost skin; map at 4 px per step over 78..178 x 56..216"""
  _,x0,y0,z0=SK[k];c=cyl(m['P'],k);I=m['I'];z=m['P'][:,2]
  keep=(z[I]>z0-.0).all(1);r=np.hypot(m['P'][:,0]-x0,m['P'][:,2]-z0)
  A,mask=raster((c-[48,40])*4,I[keep],m['P'],160*4,190*4,r);return A,mask
def at(A,mask,x,y):
  i,j=int(round((y-40)*4)),int(round((x-48)*4))
  for q in range(0,12):
    s=mask[max(0,i-q):i+q+1,max(0,j-q):j+q+1]
    if s.any():return A[max(0,i-q):i+q+1,max(0,j-q):j+q+1][s].mean(0)
  raise ValueError((x,y))
def pose(P3,P2,w):
  c=P3.mean(0)
  def proj(q,P):
    r=R.from_euler('yxz',q[:3]).as_matrix();v=(P-c)@r.T;f=1+q[6]*v[:,2];return np.stack([q[4]+q[3]*v[:,0]*f,q[5]-q[3]*v[:,1]*f],1)
  best=None
  for y0 in (-.6,.6):
    s=least_squares(lambda q:np.append(((proj(q,P3)-P2)*w[:,None]).ravel(),[(q[6]-1.0)*3,q[1]*8,q[2]*8]),[y0,0,0,1000,*P2.mean(0),1.0],x_scale=[.1,.1,.1,100,10,10,.3],loss='soft_l1',f_scale=6)
    if best is None or s.cost<best.cost:best=s
  return best.x,lambda P:proj(best.x,P),best
if __name__=='__main__':
  k=sys.argv[1];ms=load(k);m=[m for m in ms if SK[k][0] in m['mat']][0]
  A,mask=lookup(m,k);M=marks[k];sh=np.array([a[0] for a in M['pts']],float);P2=np.array([a[1] for a in M['pts']],float);w=np.array([a[2] if len(a)>2 else 1 for a in M['pts']],float)
  P3=np.array([at(A,mask,*s) for s in sh]);q,proj,s=pose(P3,P2,w)
  print('pose deg',np.degrees(q[:3]).round(1),'scale',q[3].round(1),'persp',q[6].round(2));e=proj(P3)
  for a,b,c,d in zip(sh,P2,e,w):print(a,b,'proj',c.round(1),'d',(b-c).round(1),d)
  x0,y0,x1,y1=M['box'];z=4;im=Image.open(M['art']).convert('RGB').crop(M['box']).resize(((x1-x0)*z,(y1-y0)*z),3);d=ImageDraw.Draw(im)
  # depth-shaded overlay: silhouette outline of the skin
  v=proj(m['P']);rot=R.from_euler('yxz',q[:3]).as_matrix();depth=((m['P']-P3.mean(0))@rot.T)[:,2]
  B,mk=raster((v-[x0,y0])*z,m['I'],np.c_[m['N']@rot.T],(x1-x0)*z,(y1-y0)*z,depth)
  sh_=np.clip(.25+.75*(B@np.array([-.4,.5,.75])),0,1);g=np.repeat((sh_*255*mk)[...,None],3,2).astype('u1');g=Image.fromarray(g)
  ov=np.array(im).astype(float);edge=mk^np.roll(mk,2,0)|mk^np.roll(mk,2,1);ov[edge]=[0,255,0];im=Image.fromarray(ov.astype('u1'));d=ImageDraw.Draw(im);d2=ImageDraw.Draw(g)
  for a,b in zip(P2,e):
    A_=(a-[x0,y0])*z;B_=(b-[x0,y0])*z;d.line([tuple(A_),tuple(B_)],fill=(255,0,0),width=3);d.ellipse([*(A_-4),*(A_+4)],fill=(255,255,0));d2.ellipse([*(A_-4),*(A_+4)],fill=(255,255,0));d2.line([tuple(A_),tuple(B_)],fill=(255,0,0),width=3)
  o=Image.new('RGB',(im.width*2,im.height));o.paste(im,(0,0));o.paste(g,(im.width,0));o.thumbnail((1900,1900));o.save(S+f'fit_{k}.jpg',quality=88)
