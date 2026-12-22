"""Correspondence GNM dense landmarks (729 vertices of the GNM template) -> points on the ICT surface.
ICT is registered to the GNM template: 68 landmarks + closest points, first inside the ICT identity space, then free-form (thin plate). -> corr.npz"""
import sys;sys.path[:0]=['/home/user/human/work/ict','/home/user/human/src','/home/user/human/work/gnm'];import numpy as np,scipy.sparse as sp,scipy.sparse.linalg as sl,cv2,ictlib as I,gnmlib as G,raster as R
from scipy.spatial import cKDTree
m=I.load();g=G.load();NV=11248
F=I.tris(m.F[I.part_faces(m.F,'face','head')]);F=F[(F<NV).all(1)]
print('ICT symmetric? ',end='');mv=m.v0*[-1,1,1];dd,mi=cKDTree(m.v0).query(mv);print('max mirror distance cm',dd.max().round(5),'face',dd[:9409].max().round(5))
# GNM target surface (outer skin only), cm
gv=g.template*100;ext=g.mask('skin_exterior');gt=g.tris[np.isin(g.tris,np.where(g.mask('skin'))[0]).all(1)];gt=gt[ext[gt].all(1)]
def dense(v,T,k=3):
    """sample points and normals over triangles"""
    P=[];b=[(1/3,1/3,1/3),(2/3,1/6,1/6),(1/6,2/3,1/6),(1/6,1/6,2/3)]
    n=G.vertex_normals(v,T);N=[]
    for w in b: P.append(sum(w[i]*v[T[:,i]] for i in range(3)));N.append(sum(w[i]*n[T[:,i]] for i in range(3)))
    P=np.concatenate([v[np.unique(T)]]+P);N=np.concatenate([n[np.unique(T)]]+N);return P,N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
tp,tn=dense(gv,gt);tt=cKDTree(tp);l68=g.landmarks68(g.template)*100;use68=np.r_[17:68]   # inner points only, jaw list is view dependent
# the inner lip points 60-67 of the GNM table lie on the red of the lips, those of ICT on the seam: use the visible seam of the closed GNM mouth instead
ul,ll=[np.where(g.mask(q,'skin_exterior'))[0] for q in('upper_lip','lower_lip')];du,iu=cKDTree(gv[ll]).query(gv[ul]);sm_=du<.13;sU=gv[ul[sm_]];sL=gv[ll[iu[sm_]]]
def seam(x):
    k=np.where(np.abs(sU[:,0]-x)<.4)[0];j=k[np.argmax(sU[k,2])];c=(sU[j]+sL[j])/2*[0,1,1]+[x,0,0];return c+[0,.02,0],c-[0,.02,0]
for u,l_,x in((61,67,-.55),(62,66,0.),(63,65,.55)): l68[u],l68[l_]=seam(x)
print('seam points cm',l68[[61,62,63]].round(2).tolist(),l68[[67,66,65]].round(2).tolist(),'corners',l68[[48,54]].round(2).tolist());use68=np.setdiff1d(use68,[60,64])
LV=m.lm68
def simil(A,B,w=None):
    w=np.ones(len(A)) if w is None else w;w=w/w.sum();a=w@A;b=w@B;H=((A-a)*w[:,None]).T@(B-b);U,S,Vt=np.linalg.svd(H);D=np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))]);Rm=Vt.T@D@U.T;s=np.trace(np.diag(S)@D)/((w[:,None]*(A-a)**2).sum());return s,Rm,b-s*Rm@a
s,Rm,t=simil(m.v0[LV[use68]],l68[use68]);print('similarity scale',round(s,3),'rot deg',np.degrees(np.arccos((np.trace(Rm)-1)/2)).round(2))
X0=(s*m.v0@Rm.T+t);B=s*m.idn@Rm.T
z=np.zeros(100);fc=np.arange(NV);outer=np.ones(NV,bool)
def cp(v,mx,cosm=.5):
    n=G.vertex_normals(v[:NV],F);d,i=tt.query(v[:NV],k=6);c=np.einsum('ijk,ik->ij',tn[i],n);d=np.where(c>cosm,d,1e3);j=d.argmin(1);dm=d.min(1);return tp[i[np.arange(NV),j]],tn[i[np.arange(NV),j]],(dm<mx)
for it in range(30):
    v=X0+np.tensordot(z,B,1);q,qn,ok=cp(v,3. if it<8 else 1.2)
    # point to plane on the surface, points on the landmarks
    k=np.where(ok&(X0[:NV,1]>18))[0];w=.6;A=np.concatenate([np.einsum('ijk,jk->ji',B[:,k],qn[k])*w,(B[:,LV[use68]].reshape(100,-1).T)*3]);b=np.concatenate([((q[k]-X0[k])*qn[k]).sum(1)*w,((l68[use68]-X0[LV[use68]]).ravel())*3])
    z=np.linalg.solve(A.T@A+4*np.eye(100),A.T@b)
    # refresh the similarity
    v=X0+np.tensordot(z,B,1);q,qn,ok=cp(v,1.5);k=np.where(ok&(X0[:NV,1]>18))[0];P=np.concatenate([v[k],v[LV[use68]]]);Q=np.concatenate([v[k]+((q[k]-v[k])*qn[k]).sum(1,keepdims=True)*qn[k],l68[use68]]);ww=np.r_[np.ones(len(k)),np.full(len(use68),30.)];s1,R1,t1=simil(P,Q,ww);X0=s1*X0@R1.T+t1;B=s1*B@R1.T
v=X0+np.tensordot(z,B,1);print('identity registration: |z|rms',np.sqrt((z**2).mean()).round(2),'landmark mm',(np.linalg.norm(v[LV[use68]]-l68[use68],axis=1).mean()*10).round(2),'surface mm',(np.abs(((q-v[:NV])*qn).sum(1))[k].mean()*10).round(3))
# free form
vf=v[:NV].copy();E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0)
A_=sp.csr_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(NV,NV));L=sp.diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_-sp.eye(NV)
base=vf.copy()
for lam in (30,30,10,10,4,4,2,2,1,1):
    q,qn,ok=cp(vf,.8,.6);w=np.where(ok&(vf[:,1]>16),1.,0.);W=sp.diags(w);cl=sp.csr_matrix((np.full(len(use68),1.),(np.arange(len(use68)),LV[use68])),(len(use68),NV))
    H=W+20*cl.T@cl+lam*20*(L.T@L)+1e-4*sp.eye(NV);r=W@(q-base)+20*cl.T@(l68[use68]-base[LV[use68]]);vf=base+sl.splu(H.tocsc()).solve(r)
q,qn,ok=cp(vf,.8);print('free form: landmark mm',(np.linalg.norm(vf[LV[use68]]-l68[use68],axis=1).mean()*10).round(2),'surface mm',(np.linalg.norm(q-vf,axis=1)[ok&(vf[:,1]>18)].mean()*10).round(2))
# landmark vertices -> triangles of the registered ICT
def closest(P,v,F,nrm,k=40):
    c=v[F].mean(1);t=cKDTree(c);_,I_=t.query(P,k=k);fn=np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12;T=np.zeros(len(P),int);Bc=np.zeros((len(P),3));D=np.zeros(len(P))
    for i,p in enumerate(P):
        best=1e9
        for f in I_[i]:
            if fn[f]@nrm[i]<.2: continue
            a,b,c_=v[F[f]];M=np.stack([b-a,c_-a],1);uv=np.linalg.lstsq(M,p-a,rcond=None)[0];bc=np.array([1-uv.sum(),*uv]);bc=np.clip(bc,0,None);bc/=bc.sum();d=np.linalg.norm(bc@v[F[f]]-p)
            if d<best: best=d;T[i]=f;Bc[i]=bc;D[i]=d
        if best==1e9: D[i]=9
    return T,Bc,D
li=g.lm_index;gn=G.vertex_normals(gv,g.tris);T,Bc,D=closest(gv[li],vf,F,gn[li]);print('landmark -> surface mm: median',np.median(D[:663])*10,'90%',np.percentile(D[:663],90)*10,'>2mm',(D[:663]>.2).sum())
np.savez('/home/user/human/work/ict/corr.npz',tri=F[T],bc=Bc,dist=D,mirror=mi,reg=vf)
S=lambda v:np.stack([v[:,0],-v[:,2],v[:,1]],-1)*.01;o=gv[g.mask('left_eye')|g.mask('right_eye')].mean(0)
gg=S(gv-o);ii=S(vf-o);nn=S(m.v0-(m.v0[21451:23021].mean(0)+m.v0[23021:24591].mean(0))/2);out=[]

col=cv2.cvtColor(np.stack([np.linspace(0,179,663),np.full(663,255),np.full(663,235)],-1).astype(np.uint8)[None],cv2.COLOR_HSV2RGB)[0].astype(int)
for az in(0,-45,90):
    c=R.Cam(az,0,height=.27,W=560,H=700)
    for vv,ff,pp in ((gg,gt,gg[li]),(ii,F,None),(nn[:NV],F,None)):
        im=R.shade(vv,ff,c);P=pp if pp is not None else (vv[F[T]]*Bc[...,None]).sum(1);p=c.project(P)[0];n_=R.normals(vv,ff);N=n_[li] if pp is not None else (n_[F[T]]*Bc[...,None]).sum(1);vis=((c.pos-P)*N).sum(1)>0
        for i in range(663):
            if vis[i]: cv2.circle(im,(int(p[i,0]*8),int(p[i,1]*8)),10,tuple(int(x) for x in col[i]),-1,cv2.LINE_AA,3)
        out.append(im)
cv2.imwrite('/home/user/human/work/ict/corr.jpg',np.vstack([np.hstack(out[i:i+3]) for i in(0,3,6)])[...,::-1],[1,92])
