"""check.py parts.npz head.npz : intersections and see-through tests on the render geometry (raster based, all azimuths)"""
import sys;sys.path[:0]=['/home/user/human/src'];import numpy as np,raster as R,trimesh
Z=np.load(sys.argv[1]);D=np.load(sys.argv[2]);ZC=-.43
def tri(k): q=Z[k+'|q'];return np.r_[q[:,:3],q[:,[0,2,3]],Z[k+'|t']]
names=[k for k in {q.split('|')[0] for q in Z.files} if 'stitch' not in k and k!='cap'];Vs=[D['v']];Fs=[D['tris']];I=[np.zeros(len(D['tris']),int)];n=len(D['v'])
for i,k in enumerate(names): v=Z[k+'|v'].astype(float);t=tri(k);Vs.append(v);Fs.append(t+n);I.append(np.full(len(t),i+1));n+=len(v)
V=np.concatenate(Vs);F=np.concatenate(Fs);I=np.concatenate(I);fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);tot={}
for el in (5,28):
    for az in range(0,360,20):
        cam=R.Cam(az,el,height=.62,center=(0,.05,-.2),W=620,H=620);t,z,_=cam.raster(V,F);m=t>=0;c=V[F[t[m]]].mean(1);b=((cam.pos-c)*fn[t[m]]).sum(1)<0
        for i,k in enumerate(names):
            if k in('robe_panel','white_panel'): s=b&(I[t[m]]==i+1)&(c[:,2]>ZC);tot.setdefault(k,[]).append((int(s.sum()),az,el,c[s].mean(0).round(3).tolist() if s.any() else None))
for k,l in tot.items(): print(k,'backfaces seen (px at 1 mm):',sorted(l,key=lambda q:-q[0])[:4])
H=trimesh.Trimesh(D['v'],D['tris'],process=False);sk=D['v'][np.unique(D['tris'])];N=H.vertex_normals
from scipy.spatial import cKDTree
for k in names:
    v=Z[k+'|v'].astype(float);t=cKDTree(D['v']);d,i=t.query(v);m=d<.03;s=((v-D['v'][i])*N[i]).sum(1);print(k,'closest to skin %.1f mm'%(1000*d.min()),'verts below the skin surface',int((m&(s<-.0004)&(D['v'][i][:,2]>-.235)).sum()),'deepest %.2f mm'%(1000*(-s[m]).max() if m.any() else 0))
gv=np.r_[Z['robe_panel|v'],Z['robe_band|v']].astype(float)
