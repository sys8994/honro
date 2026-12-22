"""penetration report: tv python check.py head.npz hair.npz [cloth.npz]"""
import sys,numpy as np;from lib import *
H=Head(sys.argv[1]);Z=np.load(sys.argv[2])
for k in Z.files:
    if not k.endswith('_p'): continue
    P=Z[k].astype(float);d=H.sd(P)[:,2:];c=np.where(d<.001);q=P[:,2:][c];
    if len(q): D,i=H.tree.query(q,workers=2);h=((q-H.S[i])*H.Sn[i]).sum(1)
    else: h=np.zeros(1);i=np.zeros(1,int)
    b=h<-.0003;print(k,P.shape,'points under skin %.3f%%'%(100*b.sum()/d.size),'deepest mm %.2f'%(h.min()*1000),'in ear %d'%(H.Sear[i][b].sum() if len(q) else 0),'jump mm %.1f'%(np.linalg.norm(np.diff(P,axis=1),axis=2).max()*1000),'nan',np.isnan(P).any())

if len(sys.argv)>3:
    import trimesh;C=np.load(sys.argv[3]);v=C['v'].astype(float);t=C['t'];t=t[v[t][:,:,2].max(1)>-.32];RT=trimesh.Trimesh(v,t,process=False).ray;T=cKDTree(v[np.unique(t)])
    for k in Z.files:
        if not k.endswith('_p'): continue
        P=Z[k].astype(float);S,K=P.shape[:2];a=P[:,:-1].reshape(-1,3);w=(P[:,1:]-P[:,:-1]).reshape(-1,3);L=np.linalg.norm(w,axis=1);j=np.where((a[:,2]<-.08)&(L>1e-7))[0]
        if not len(j): continue
        loc,ir,_=RT.intersects_location(a[j],w[j],multiple_hits=False);hit=np.linalg.norm(loc-a[j][ir],axis=1)<L[j][ir];d=T.query(P[:,:,:].reshape(-1,3)[P[:,:,2].ravel()<-.08])[0];print(k,'strands through the cloth',len(np.unique(j[ir[hit]]//(K-1))),'of',S,'closest mm %.1f'%(d.min()*1000),'lowest z %.3f'%P[:,:,2].min())
