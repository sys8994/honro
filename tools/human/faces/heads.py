# The two heads the townsfolk share, cut from the party's own: cylinder layout, few triangles
import subprocess,sys;S=__import__('os').environ['HONRO_FACE_WORK'].rstrip('/')+'/';sys.path.insert(0,S)
from lib import *;from PIL import Image
from scipy.ndimage import gaussian_filter,distance_transform_edt
W,H=576,512;D={'man':('damheo',0,1.442,.020),'woman':('sodan',0,1.3485,.038)}
def lay(X,Y):
  a=np.abs(X);u=288+np.sign(X)*np.where(a<=50,a*2.4,120+(a-50)*1.485);v=np.where(Y<56,100-(56-Y)*1.23,np.where(Y<=196,100+(Y-56)*2.4,436+(Y-196)*.54));return np.stack([u,v],-1)
def unit(P,h):
  _,x0,y0,z0=D[h];return np.arctan2(P[:,0]-x0,P[:,2]-z0)*52,202-(P[:,1]-y0)*980
def seam(I,X):
  """triangles across the nape get their own copy of the vertices"""
  I=I.copy();extra=[];n=len(X);m={}
  for t in I:
    x=X[t]
    if np.ptp(x)>150:
      for j in range(3):
        if x[j]<0:
          if t[j] not in m:m[t[j]]=n+len(extra);extra.append(t[j])
          t[j]=m[t[j]]
  return I,np.array(extra,int)
def weld(P,N,T,I):
  key,idx,inv=np.unique(np.round(np.c_[P*2e5,T*10]).astype(int),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();n=np.zeros((len(key),3));np.add.at(n,inv,N);n/=np.maximum(1e-9,np.linalg.norm(n,axis=1))[:,None];I=inv[I];I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])];return P[idx],n,T[idx],I
def raw(h):
  k=D[h][0];ms=load(k);parts=[]
  if h=='man':
    m=[m for m in ms if 'aged head skin' in m['mat']][0];parts=[(m['P'],m['N'],m['I'],0,m['U'])]
  else:
    for m in ms:
      if 'SkinInk' in m['mat'] or 'NapeSkin' in m['mat'] or 'ScalpSkin' in m['mat']:parts.append((m['P'],m['N'],m['I'],0,m['U']))
      elif 'Undercoat' in m['mat'] or 'FlowHair' in m['mat']:parts.append((m['P'],m['N'],m['I'],1,m['U']))
      elif 'ExposedSkin' in m['mat']:
        c=m['P'][m['I']].mean(1);parts.append((m['P'],m['N'],m['I'][(c[:,1]>1.24)&(np.abs(c[:,0])<.085)],0,m['U']))
  P=np.concatenate([p[0] for p in parts]);N=np.concatenate([p[1] for p in parts]);T=np.concatenate([np.full(len(p[0]),float(p[3])) for p in parts]);o=np.cumsum([0]+[len(p[0]) for p in parts]);I=np.concatenate([p[2]+o[i] for i,p in enumerate(parts)])
  return weld(P,N,T,I)
def outer(P,I,h,slack=.007):
  """drop what lies behind the visible skin: bag of the mouth, sockets"""
  X,Y=unit(P,h);r=np.hypot(P[:,0]-D[h][1],P[:,2]-D[h][3]);c=np.stack([X[I].mean(1),Y[I].mean(1)],1);ok=np.ptp(X[I],axis=1)<150
  A,mk=raster(np.stack([(X+170)*2,(Y+40)*2],1),I[ok],r[:,None],680,800,r);i=((c[:,1]+40)*2).astype(int).clip(0,799);j=((c[:,0]+170)*2).astype(int).clip(0,679)
  far=A[i,j,0]-r[I].mean(1);side=(np.abs(P[I].mean(1)[:,0])>.062)|(c[:,1]<88)
  return I[(~ok)|side|(far<slack)]
def build(h,n):
  P,N,T,I=raw(h);I=outer(P,I,h)
  if h=='woman':
    # scalp under the hair is never seen
    X,Y=unit(P,h);hair=T[I[:,0]]>.5;r=np.hypot(P[:,0],P[:,2]-D[h][3]);ok=np.ptp(X[I],axis=1)<150
    A,mk=raster(np.stack([(X+170)*2,(Y+40)*2],1),I[ok&hair],r[:,None],680,800,r);c=np.stack([X[I].mean(1),Y[I].mean(1)],1);i=((c[:,1]+40)*2).astype(int).clip(0,799);j=((c[:,0]+170)*2).astype(int).clip(0,679)
    from scipy.ndimage import binary_erosion
    e=binary_erosion(mk,iterations=9);ear=(np.abs(P[I].mean(1)[:,0])>.066)&(P[I].mean(1)[:,1]<1.475);I=I[hair|ear|~(e[i,j]&(r[I].mean(1)<A[i,j,0]))]
  # the face keeps more of its triangles than nape and crown
  face=(P[:,2]>D[h][3]+.03);json.dump(dict(P=P.ravel().tolist(),A=np.c_[N,T,face].ravel().tolist(),a=5,w=[.012,.012,.012,.05,.0],I=I.ravel().tolist(),n=n),open(S+'_s.json','w'))
  print(subprocess.run(['node',__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'simplify.mjs'),S+'_s.json',S+'_o.json'],capture_output=True,text=True));I2=np.array(json.load(open(S+'_o.json'))).reshape(-1,3)
  used=np.unique(I2);re=np.full(len(P),-1);re[used]=np.arange(len(used));P2,N2,T2,I2=P[used],N[used],T[used],re[I2]
  X,Y=unit(P2,h);I2,ex=seam(I2,X);X=np.r_[X,X[ex]+2*np.pi*52];P2=np.r_[P2,P2[ex]];N2=np.r_[N2,N2[ex]];T2=np.r_[T2,T2[ex]];Y=np.r_[Y,Y[ex]]
  uv=lay(np.where(X>163.4,0,X),Y);o=X>163.4;uv[o]=lay(X[o]-326.73,Y[o])+[W,0]
  return dict(P=P2,N=N2,T=T2,I=I2,uv=uv/[W,H],full=(P,N,T,I))
def cylinder(h,full,ss=2):
  """position, normal and hair tag of the outermost skin at each texel"""
  P,N,T,I=full;X,Y=unit(P,h);I,ex=seam(I,X);X=np.r_[X,X[ex]+326.73];q=lambda a:np.concatenate([a,a[ex]]);P,N,T,Y=q(P),q(N),q(T),q(Y)
  uv=lay(np.where(X>163.4,0,X),Y);o=X>163.4;uv[o]=lay(X[o]-326.73,Y[o])+[W,0];r=np.hypot(P[:,0],P[:,2]-D[h][3])+.002*T
  A=np.zeros((H*ss,W*ss,7));z=np.full((H*ss,W*ss),-1.)
  for sh in (0,-W):
    B,mk=raster((uv+[sh,0])*ss,I,np.c_[P,N,T,r][:,:8],W*ss,H*ss,r);t=mk&(B[...,7]>z);A[t]=B[t][:,:7];z[t]=B[t][:,7]
  return A,z>0
if __name__=='__main__':
  import pickle;out={}
  for h,n in (('man',2500),('woman',3000)):
    b=build(h,n);b['cyl']=cylinder(h,b['full']);out[h]=b;print(h,len(b['P']),len(b['I']),b['cyl'][1].mean(),b['P'].min(0),b['P'].max(0))
    A,mk=b['cyl'];Image.fromarray(((A[...,3:6]*.5+.5)*mk[...,None]*255).astype('u1')).save(S+f'../shots/cyl_{h}.png')
  pickle.dump(out,open(S+'heads.pkl','wb'))
