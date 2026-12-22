"""hairfill.py head.npz hair.npz : closes the thin patch above his right temple where the low density groom lets the scalp through: copies of the neighbouring base strands are bent over the exposed spots"""
import sys;sys.path.insert(0,'/home/user/human/work/h01n')
from prev import *
from scipy.spatial import cKDTree
D=np.load(sys.argv[1]);H=dict(np.load(sys.argv[2]));V=D['sv'];F=tri(D['sq']);E=[]
if 'fill_36_p' in H: del H['fill_36_p'],H['fill_36_r']
for az in (-45,-70,0,45):
    cam=R.Cam(az,5,.24,(0,.06,.04),85,800,800);tid,zb,bc=cam.raster(V,F);cov=np.zeros(tid.shape,np.uint8)
    for k in H:
        if not k.endswith('_p'): continue
        P=H[k].astype(float);p,z=cam.project(P.reshape(-1,3));i=np.clip(p.astype(int),0,799);ok=(z<zb[i[:,1],i[:,0]]+.0002).reshape(P.shape[:2]);p=(p.reshape(P.shape[:2]+(2,))*8).astype(int);ok=ok[:,1:]&ok[:,:-1]
        for a,o in zip(p,ok):
            for j in np.where(o)[0]: cv2.line(cov,a[j],a[j+1],255,1,cv2.LINE_8,3)
    X=R.interp(V,F,tid,bc);y,z=X[...,1]*1000,X[...,2]*1000;hl=np.interp(y,[-12,-5,2,8,25,45,60,70],[50,47,40,30,20,2,-18,-25]);fr=cv2.blur((cov==0).astype(np.float32),(9,9));e=(tid>=0)&(cov==0)&(z>hl+np.where(X[...,0]<-.012,4,12))&(z>12)&(fr>.12)&((np.abs(X[...,0])*1000>22)|((X[...,0]<-.012)&(az<-1)));E.append(X[e])
E=np.concatenate(E);rng=np.random.default_rng(2);print('exposed scalp samples',len(E),E.mean(0).round(3) if len(E) else '')
if len(E):
    b=H['base_36_p'].astype(float);rb=H['base_36_r'];K_=b.shape[1];e=E[rng.integers(0,len(E),2600)];ds,j=cKDTree(b.reshape(-1,3)).query(e,k=24);c=rng.integers(0,24,len(e));j=j[np.arange(len(e)),c];ok=ds[np.arange(len(e)),c]<.009;e,j=e[ok],j[ok];i,m=j//K_,j%K_
    o=e-np.array([0,.07,.02]);o/=np.linalg.norm(o,axis=1,keepdims=True);sh=e+o*rng.uniform(.0006,.0022,(len(e),1))-b[i,m];w=np.exp(-((np.arange(K_)[None]-m[:,None])/9.)**2)[...,None];q=b[i]+sh[:,None]*w;n=len(np.unique(i))
    H['fill_36_p']=q.astype(np.float32);H['fill_36_r']=rb[i];print('strands near',n,'added',len(i))
np.savez(sys.argv[2],**H)
