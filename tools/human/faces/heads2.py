# man: as cut · bald: hair ridge ironed out · woman: the same closed head wrapped to her face
from heads import *;import heads,pickle
from scipy.interpolate import RBFInterpolator
from scipy.sparse import coo_matrix,diags
from scipy.ndimage import map_coordinates
from look import view
def lap(P,I,w,n,lam=.6):
  e=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]);e=np.r_[e,e[:,::-1]];A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(P),len(P))).tocsr();A.data[:]=1;A=diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A;P=P.copy()
  for _ in range(n):P+=lam*w[:,None]*(A@P-P)
  return P
def normals(P,I):
  n=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);N=np.zeros_like(P)
  for j in range(3):np.add.at(N,I[:,j],n)
  return N/np.maximum(1e-12,np.linalg.norm(N,axis=1))[:,None]
st=lambda v,a,b:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
P,N,T,I=raw('man');I=outer(P,I,'man');u=np.unique(I);re=np.full(len(P),-1);re[u]=np.arange(len(u));P,T,I=P[u],T[u],re[I];N=N[u]
from half import mirror
P,N,T,I=mirror(P,N,T,I)
# hair of the man's head, by the grey of its paint (sampled in cylinder space)
import colorsys
ms=load('damheo');m=[m for m in ms if 'aged head skin' in m['mat']][0];at=np.array(Image.open(S+'new_damheo.png').convert('RGB')).astype(float)/255;at=gaussian_filter(at,(2,2,0))
from scipy.spatial import cKDTree
j=cKDTree(m['P']).query(P)[1];c=at[(m['U'][j,1]*at.shape[0]).astype(int).clip(0,at.shape[0]-1),(m['U'][j,0]*at.shape[1]).astype(int).clip(0,at.shape[1]-1)];sat=(c.max(1)-c.min(1))/np.maximum(.02,c.max(1))
X,Y=unit(P,'man');hair=np.clip((.30-sat)/.08,0,1)*(Y<112)*(1-(np.abs(P[:,0])>.0745)*(Y>76)*1.);hair=np.where(Y<48,1,hair);hair=lap(np.c_[hair,hair,hair],I,np.ones(len(P)),6)[:,0]
out={}
# bald
w=st(103+57*st(np.abs(X),98,125)-Y,0,16)*(1-st(np.abs(P[:,0]),.070,.076)*st(Y,70,80));Q=lap(P,I,w,70);X1,Y1=unit(Q,'man')
M_=lap(Q,I,w,20);out['man']=dict(full=(M_,normals(M_,I)*.6+N*.4*1.0 if 0 else normals(M_,I),hair,I),base='man')
Q=Q-normals(Q,I)*(.0045*st(np.where(hair>.4,1.,0),0,1)*w)[:,None];Q=lap(Q,I,w,40);out['bald']=dict(full=(Q,normals(Q,I),hair*0,I),base='man')
# woman
a,b=np.load(S+'d3_damheo.npy'),np.load(S+'d3_sodan.npy');keep=np.r_[np.arange(468)];a,b=a[keep],b[keep]
sa=(a+a[:,[0,1,2]])/2;ok=np.abs(a[:,0])<.066;a,b=a[ok],b[ok]
flip=lambda q:q*[-1,1,1];a,b=np.r_[a,flip(a)],np.r_[b,flip(b)]
aff=np.linalg.lstsq(np.c_[a,np.ones(len(a))],b,rcond=None)[0];print(aff.round(2))
sc=np.array([1.0,.98,1.0]);ca=np.array([0,1.551,.0]);cb=np.array([0,1.4465,.014]);skull=lambda q:(q-ca)*sc+cb
Q=lap(P,I,w,120);far=Q[(Q[:,2]<.03)|(Y<40)][::25];neck=skull(far);k=st(1.43-far[:,1],0,.05);neck[:,0]*=1-.20*k;neck[:,2]=neck[:,2]*(1-.12*k)
f=RBFInterpolator(np.r_[a,far],np.r_[b,neck],kernel='linear',smoothing=np.r_[np.full(len(a),.02),np.full(len(far),.002)],neighbors=70)
Q2=f(Q)
sP,sN,sT,sI=heads.raw('woman');A,mk=cylinder('woman',(sP[:],sN,sT*0,sI[sT[sI[:,0]]<.5]),1)
X2,Y2=unit(Q2,'woman');uv=lay(X2,Y2);r2=np.hypot(Q2[:,0],Q2[:,2]-.038);rA=np.hypot(A[...,0],A[...,2]-.038);rs=map_coordinates(rA,[uv[:,1]-.5,uv[:,0]-.5],order=1,mode='nearest');cov=map_coordinates(gaussian_filter((mk&(rA>.03)).astype(float),3),[uv[:,1],uv[:,0]],order=1)
t=(1-st(np.abs(X2),46,64))*st(Y2,64,78)*(1-st(Y2,186,198))*st(cov,.93,.99)*(Q2[:,2]>.06);t=lap(np.c_[t,t,t],I,np.ones(len(P)),3)[:,0]
g=1+t*(rs/r2-1);Q3=Q2.copy();Q3[:,0]*=g;Q3[:,2]=.038+(Q2[:,2]-.038)*g
Q3=lap(Q3,I,.35+0*t,2);out['woman']=dict(full=(Q3,normals(Q3,I),hair,I),base='woman')
def light(o,h,n):
  P,N,T,I=o['full'];D_=heads.D[h];json.dump(dict(P=P.ravel().tolist(),A=np.c_[N,T].ravel().tolist(),a=4,w=[.02,.02,.02,.02],I=I.ravel().tolist(),n=n),open(S+'_s.json','w'))
  print(subprocess.run(['node',__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'simplify.mjs'),S+'_s.json',S+'_o.json'],capture_output=True,text=True).stdout.strip())
  I2=np.array(json.load(open(S+'_o.json'))).reshape(-1,3);used=np.unique(I2);re=np.full(len(P),-1);re[used]=np.arange(len(used));P2,N2,T2,I2=P[used],N[used],T[used],re[I2]
  X,Y=unit(P2,h);I2,ex=seam(I2,X);X=np.r_[X,X[ex]+326.73];q=lambda a:np.concatenate([a,a[ex]]);P2,N2,T2,Y=q(P2),q(N2),q(T2),q(Y);uv=lay(np.where(X>163.4,0,X),Y);s=X>163.4;uv[s]=lay(X[s]-326.73,Y[s])+[W,0]
  o.update(P=P2,N=N2,T=T2,I=I2,uv=uv/[W,H]);o['cyl']=cylinder(h,o['full'])
# the neck goes down inside a collar
for k,o in out.items():
  P_,N_,T_,I_=o['full'];w_=o['base']=='woman';y_=1.35 if w_ else 1.436;t_=st(y_-P_[:,1],0,.055);P_=P_.copy();P_[:,0]*=1-(.13 if w_ else .17)*t_;zc=.022;P_[:,2]=zc+(P_[:,2]-zc)*(1-(.36 if w_ else .30)*t_);o['full']=(P_,normals(P_,I_),T_,I_)
for k in out:light(out[k],out[k]['base'],2400)
pickle.dump(out,open(S+'heads.pkl','wb'))
if __name__=='__main__':Image.fromarray(np.vstack([np.hstack([view(out[h],y) for y in (0,-35,-90,-140,180)]) for h in out])).save(S+'../shots/d.jpg')
