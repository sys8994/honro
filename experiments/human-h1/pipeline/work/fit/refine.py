"""Bend the fitted GNM surface toward normals read from the photographs (DAViD), solved as one sparse system on a subdivided mesh.
unknown: displacement d of every vertex (level-1 mesh). Energy: per view, edges of visible triangles become orthogonal to the target normal;
smoothness = thin-plate on d; anchor to the statistical shape; left-right symmetry of d.   refine.py fit.npz out.npz"""
import sys;sys.path[:0]=['.','../../src','/home/user/human/work/gnm'];import numpy as np,scipy.sparse as sp,scipy.sparse.linalg as sl,cv2,ov,images,raster as R,gnmlib as G
from scipy.spatial import cKDTree
M=ov.M;r=dict(np.load(sys.argv[1],allow_pickle=True));keys=[str(k) for k in r['keys']];VW=[a for a in sys.argv[3].split(',')]
import nrm_run
qi=M.faces_of('skin');Q=M.quads[qi];z=r['identity'];V0=M.verts(z);W=lambda v:G.catmull_clark(v,Q)[:2]
v0,q=W(V0);F=G.quads_to_tris(q);n=len(v0);E=np.unique(np.sort(np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]),1),axis=0)
def samp(I,xy):
    h,w=I.shape[:2];x=np.clip(xy[:,0]-.5,0,w-1.001);y=np.clip(xy[:,1]-.5,0,h-1.001);a=x.astype(int);b=y.astype(int);fx,fy=x-a,y-b
    if I.ndim==3: fx,fy=fx[:,None],fy[:,None]
    return I[b,a]*(1-fx)*(1-fy)+I[b,a+1]*fx*(1-fy)+I[b+1,a]*(1-fx)*fy+I[b+1,a+1]*fx*fy
used=np.unique(q);rows=[];rhs=[];wt=[]
# rigid+expression pose of each view: per-vertex rotation from neutral to posed is approximated by the head rotation
lv=lambda g:W(np.repeat(np.asarray(g).astype(float)[:,None],3,1))[0][:,0]
earw=lv(M.mask('ears'));de=cKDTree(v0[earw>.05]).query(v0)[0];CH=M.landmarks68(V0)[8,1];FW=(np.clip((de-.002)/.012,0,1)*np.clip((v0[:,1]-(CH-.045))/.02,0,1))[F].mean(1)
A=[];B=[];tot=0;BZ=M.landmarks68(V0)[17:27,1].min()-.004
for a in VW:
    i=keys.index(a);H=1536 if a=='portrait' else 1152;im=images.load(a);im=cv2.resize(im,(H*2//3,H),interpolation=cv2.INTER_AREA if im.shape[0]>H else cv2.INTER_CUBIC)[...,::-1];f=float(r['focal'][i]);c=r['pp'][i]
    vp=W(ov.posed(r,i))[0];P,S=v0[used],vp[used];hm=np.where(P[:,1]>V0[M.mask('hockey_mask')][:,1].min())[0];p0,s0=P[hm].mean(0),S[hm].mean(0);U,_,Vt=np.linalg.svd((P[hm]-p0).T@(S[hm]-s0));Rm=(Vt.T@np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))])@U.T)
    lm=r['lm'][i][:663];x0,y0=lm.min(0);x1,y1=lm.max(0);h=y1-y0;tiles=[((x0+x1)/2,(y0+y1)/2-.02*h,1.45*h),((x0+x1)/2,y0+.30*h,.80*h),((x0+x1)/2,y0+.72*h,.75*h)]
    p=vp[:,:2]/vp[:,2:]*f+c;tid,zb,bc=R.raster(p[F],vp[:,2][F],H*2//3,H);vis=np.zeros(len(F),bool);t,ct=np.unique(tid[tid>=0],return_counts=True);vis[t]=True
    nv=R.normals(vp,F);NT=np.zeros((H,H*2//3,3),np.float32);NW=np.zeros((H,H*2//3),np.float32)
    for k,(cx,cy,s) in enumerate(tiles):
        s=int(s);x,y=int(cx-s/2),int(cy-s/2);pad=s;big=cv2.copyMakeBorder(im,pad,pad,pad,pad,cv2.BORDER_REPLICATE);nn=nrm_run.run(big[y+pad:y+pad+s,x+pad:x+pad+s]);nn=nrm_run.to_cam(nn);nn=cv2.resize(nn,(s,s),interpolation=cv2.INTER_CUBIC)
        g=np.linspace(-1,1,s);w=np.clip((1-np.abs(g))/.22,0,1);w=np.outer(w,w)*(1 if k==0 else 3.)
        X0,Y0,X1,Y1=max(x,0),max(y,0),min(x+s,NT.shape[1]),min(y+s,H);sl_=(slice(Y0,Y1),slice(X0,X1));q_=(slice(Y0-y,Y1-y),slice(X0-x,X1-x));NT[sl_]+=nn[q_]*w[q_][...,None];NW[sl_]+=w[q_]
    NT/=np.linalg.norm(NT,axis=-1,keepdims=True)+1e-9
    nm=R.interp(nv,F,tid,bc);nm/=np.linalg.norm(nm,axis=-1,keepdims=True)+1e-9
    # remove the predictor's low-order bias: match its broad component to the fitted surface, keep mid and fine relief
    m=((tid>=0)&(NW>.05)).astype(np.float32);sg=h*.085;bl=lambda x:cv2.GaussianBlur(x*m[...,None],(0,0),sg)/np.maximum(cv2.GaussianBlur(m,(0,0),sg),1e-3)[...,None]
    TN=NT+.75*(bl(nm)-bl(NT));TN/=np.linalg.norm(TN,axis=-1,keepdims=True)+1e-9
    # hair, brows and dark strands corrupt the normals: weight by brightness
    L=cv2.GaussianBlur(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),h*.004);hair=np.clip((L-58)/35,0,1);hair=cv2.GaussianBlur(cv2.erode(hair,np.ones((13,13)) if a.startswith('clean') else np.ones((5,5))),(0,0),2.5)
    cv2.imwrite(f'dbg_{a}.jpg',np.hstack([im,((nm*[1,-1,-1])*.5+.5)[...,::-1]*255,((TN*[1,-1,-1])*.5+.5)[...,::-1]*255*np.clip(hair[...,None]+.2,0,1)]))
    ce=p[F].mean(1);tn=samp(TN,ce);wf=samp(hair*np.clip(NW,0,1),ce)*FW
    fn=np.cross(vp[F[:,1]]-vp[F[:,0]],vp[F[:,2]]-vp[F[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12;cz=-(fn*vp[F].mean(1)/np.linalg.norm(vp[F].mean(1),axis=1,keepdims=True)).sum(1);cz=np.clip((cz-.30)/.4,0,1)*(2. if a.startswith('clean') else .7);
    if not a.startswith('clean'): cz=cz*np.clip((BZ-v0[F].mean(1)[:,1])/.006,0,1)
    agree=np.clip(((fn*tn).sum(1)-.60)/.25,0,1)
    w=wf*cz*vis*agree;k=np.where(w>.02)[0];tn=tn@Rm    # back to the neutral frame
    for e0,e1 in ((0,1),(1,2),(2,0)):
        i0,i1=F[k,e0],F[k,e1];ed=v0[i1]-v0[i0];ln=np.linalg.norm(ed,axis=1)+1e-9;ww=np.sqrt(w[k])/ln**.5;rr=np.arange(len(k));t_=tn[k];A.append(sp.csr_matrix((np.concatenate([(-t_*ww[:,None]).ravel(),(t_*ww[:,None]).ravel()]),(np.tile(np.repeat(rr,3),2),np.concatenate([(i0[:,None]*3+np.arange(3)).ravel(),(i1[:,None]*3+np.arange(3)).ravel()]))),(len(k),3*n)));B.append(-(ed*t_).sum(1)*ww)
    print(a,'triangles used',len(k),'mean angle before',np.degrees(np.arccos(np.clip((fn[k]*(tn[k]@Rm.T)).sum(1),-1,1))).mean().round(2))
# regularisers
deg=np.bincount(E.ravel(),minlength=n).astype(float);La=sp.csr_matrix((np.concatenate([np.ones(len(E)),np.ones(len(E))]),(np.concatenate([E[:,0],E[:,1]]),np.concatenate([E[:,1],E[:,0]]))),(n,n));La=sp.diags(1/np.maximum(deg,1))@La-sp.eye(n)
inner=W(np.repeat((~M.mask('skin_exterior')).astype(float)[:,None],3,1))[0][:,0]>.3;lam=float(sys.argv[4]) if len(sys.argv)>4 else 1.
sock=W(np.repeat(M.mask('eye_sockets').astype(float)[:,None],3,1))[0][:,0]>.02;sock|=(lv(M.mask('mouth_sock'))>.02);lid=v0[sock];dl=cKDTree(lid).query(v0)[0];an=np.where(inner,60.,1.2*lam);an=np.maximum(an,40.*np.clip(1-dl/.0022,0,1));A.append(sp.kron(sp.diags(np.sqrt(np.full(n,240.*lam))),sp.eye(3))@sp.kron(La,sp.eye(3)));B.append(np.zeros(3*n));A.append(sp.kron(sp.diags(an),sp.eye(3)));B.append(np.zeros(3*n))
mv=v0*np.array([-1,1,1]);dd,mi=cKDTree(v0).query(mv);sy=sp.csr_matrix((np.ones(n),(np.arange(n),mi)),(n,n));Fx=sp.diags(np.tile([-1.,1,1],n));ws=14.*lam;A.append(ws*(sp.eye(3*n)-Fx@sp.kron(sy,sp.eye(3))));B.append(np.zeros(3*n))
A=sp.vstack(A).tocsr();B=np.concatenate(B);AtA=(A.T@A).tocsc();d=sl.cg(AtA,A.T@B,maxiter=900,rtol=1e-6,M=sp.diags(1/AtA.diagonal()))[0].reshape(-1,3)
v=v0+d;j=np.argmax(np.linalg.norm(d*(~inner)[:,None],axis=1));print('max at',v0[j],inner.sum());print('disp mm mean/max',np.linalg.norm(d[~inner],axis=1).mean()*1000,np.linalg.norm(d,axis=1).max()*1000);np.savez(sys.argv[2],v1=v,v0=v0,quads1=q,identity=z)
