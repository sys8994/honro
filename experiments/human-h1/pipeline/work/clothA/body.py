"""Collider body for the garment simulation: GNM body (male shape, posable arms) whose neck/upper chest is replaced by the real head npz.
import body;  B=body.Body(head_npz); V=B.pose(deg)   deg = arm elevation below horizontal (0 = T pose, 78 = relaxed)
body.sdf(V,F,...) -> signed distance grid"""
import sys;sys.path[:0]=['/home/user/human/src','/home/user/human/work/gnm']
import numpy as np,gnmlib as G,numba as nb
from scipy.sparse import coo_matrix,diags
from scipy.sparse.linalg import splu
from scipy.spatial.transform import Rotation as Rot
from scipy.ndimage import distance_transform_edt as edt,gaussian_filter as gf
MAP='/home/user/human/work/gnm/head_to_body.npy'
class Body:
    def __init__(s,head,c0=-.65,c1=-1.9,droop=6.,fwd=(17.,12.)):
        s.fwd=fwd
        s.droop=np.radians(droop)
        D=np.load(head);H=D['v'];hs=D['skin'];b=s.b=G.load('body');s.J={n:i for i,n in enumerate(b.joint_names)};s.id=np.zeros(b.Bid.shape[0]);i0=b.identity_names.index('body_000');s.id[i0]=c0;s.id[i0+1]=c1
        s.F=b.tris[np.isin(b.tris,np.where(b.mask('skin'))[0]).all(1)];s.o=np.zeros(3);s.off=0.
        m=np.load(MAP).astype(int);hs=hs[m[hs]>=0];bid=m[hs];V=s._raw(84.)
        low=H[hs][:,2]<-.14                     # rigid alignment on the neck base / upper chest
        s.o=(H[hs[low]]-V[bid[low]]).mean(0);V=V+s.o;print('body offset',s.o.round(4),'residual mm',1000*np.linalg.norm(H[hs[low]]-V[bid[low]],axis=1).mean())
        n=len(V);E=np.r_[s.F[:,[0,1]],s.F[:,[1,2]],s.F[:,[2,0]]];A=coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(n,n)).tocsr();A=((A+A.T)>0).astype(float);L=diags(np.asarray(A.sum(1)).ravel()+1e-9)-A
        W=np.zeros(n);T=np.zeros((n,3));W[bid]=1e4;T[bid]=H[hs]-V[bid];far=np.linalg.norm(V-np.array([0,.09,-.17]),axis=1);W[(W==0)&(far>.30)]=1e2   # offsets fade out by the armpits
        lu=splu((L@L+diags(W+1e-7)).tocsc());s.off=np.stack([lu.solve(W*T[:,k]) for k in range(3)],1)
    def _raw(s,deg):
        R=np.zeros((len(s.J),3));a=np.radians(45.6-deg)
        for side,sg in (('left',1),('right',-1)):
            fw=np.radians(-s.fwd[0 if side=='left' else 1]*np.clip(deg/84,0,1));R[s.J[side+'_arm']]=(Rot.from_rotvec([fw,0,0])*Rot.from_rotvec([0,0,sg*(a*.93+s.droop)])).as_rotvec();R[s.J[side+'_shoulder'],2]=sg*(a*.07-s.droop);R[s.J[side+'_elbow'],2]=0;R[s.J[side+'_elbow'],1]=-sg*.25   # soft elbow
        v=s.b.verts(s.id,rotations=R);b=s.b;e=(v[b.mask('left_eye','pupils')].mean(0)+v[b.mask('right_eye','pupils')].mean(0))/2;v=v-e;return np.stack([v[:,0],-v[:,2],v[:,1]],1)
    def pose(s,deg): return s._raw(deg)+s.o+s.off
@nb.njit(cache=True)
def _cross(V,F,o,h,nx,ny,nz):
    """signed crossings along y -> winding coverage"""
    D=np.zeros((nx,ny+1,nz),np.float32)
    for t in range(len(F)):
        a,b,c=V[F[t,0]],V[F[t,1]],V[F[t,2]];d=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2])
        if abs(d)<1e-14: continue
        x0=max(0,int(np.ceil((min(a[0],b[0],c[0])-o[0])/h)));x1=min(nx-1,int(np.floor((max(a[0],b[0],c[0])-o[0])/h)));z0=max(0,int(np.ceil((min(a[2],b[2],c[2])-o[2])/h)));z1=min(nz-1,int(np.floor((max(a[2],b[2],c[2])-o[2])/h)))
        for i in range(x0,x1+1):
            for k in range(z0,z1+1):
                x=o[0]+i*h;z=o[2]+k*h;u=((x-a[0])*(c[2]-a[2])-(c[0]-a[0])*(z-a[2]))/d;w=((b[0]-a[0])*(z-a[2])-(x-a[0])*(b[2]-a[2]))/d
                if u<0 or w<0 or u+w>1: continue
                y=(a[1]+u*(b[1]-a[1])+w*(c[1]-a[1])-o[1])/h+.5;s=1. if d>0 else -1.
                j=int(np.floor(y));f=y-j
                if j<0: j=0;f=0.
                if j>=ny: continue
                D[i,j,k]+=s*(1-f);D[i,j+1,k]+=s*f
    return D
def sdf(V,F,o,h,n,smooth=.8):
    """negative inside; (nx,ny,nz) float32"""
    j=np.array([1e-5*.37,0,1e-5*.71]);D=_cross(V+j,F,np.asarray(o,float),h,*n);C=np.cumsum(D,1)[:,:-1];C=C if abs(C.min())<=C.max() else -C
    ins=C>.5;S=(edt(~ins)-edt(ins))*h
    S=S-np.sign(S)*h*.5;return gf(S,smooth).astype(np.float32)
if __name__=='__main__':
    import raster as R,cv2,time
    B=Body(sys.argv[1]);D=np.load(sys.argv[1]);H=D['v'];ims=[]
    for deg in (0,40,78):
        V=B.pose(deg);F=B.F[V[B.F].mean(1)[:,2]>-.62];VV=np.r_[H,V];FF=np.r_[D['tris'],F+len(H)];C=np.r_[np.tile([.9,.7,.6],(len(H),1)),np.tile([.6,.65,.7],(len(V),1))]
        ims.append(np.hstack([R.shade(V,F,R.Cam(a,5,height=.75,center=(0,.05,-.25),W=460,H=460)) for a in (0,45,90,180)]))
    cv2.imwrite('tmp/body.png',np.vstack(ims)[...,::-1])
    t=time.time();o=(-.56,-.14,-.62);n=(281,116,146);S=sdf(V,F,o,.004,n);print(S.shape,S.min(),S.max(),time.time()-t)
    from scipy.ndimage import map_coordinates
    q=V[np.unique(F)];q=q[(q[:,2]<-.12)&(q[:,2]>-.55)&(abs(q[:,0])<.5)];s=map_coordinates(S,((q-np.array(o))/.004).T,order=1);print('surface sdf mm',np.percentile(s*1000,[1,25,50,75,99]))
    for z in (-.14,-.16,-.18,-.2,-.25,-.3,-.35,-.4,-.5):
        s=V[np.abs(V[:,2]-z)<.006];c=s[np.abs(s[:,0])<.02];t=s[np.abs(s[:,0])<.30];print(z,'front',c[:,1].min().round(3),'back',c[:,1].max().round(3),'xmax',t[:,0].max().round(3),t[t[:,0].argmax(),1].round(3))
    for x in (.05,.07,.09,.12,.15,.18,.2,.22): s=V[(np.abs(V[:,0]-x)<.008)&(V[:,2]<-.05)];i=s[:,2].argmax();print('ridge x',x,s[i].round(3))
