"""grey neutral previews front / art angle / side:  cmp.py out.jpg a.npz b.npz ... (GNM = work/final/head.npz)"""
import sys;sys.path[:0]=['/home/user/human/work/ict','/home/user/human/src','/home/user/human/work/gnm'];import numpy as np,cv2,fit as X,ictlib as I,raster as R,gnmlib as G
m=X.m;FF=I.tris(m.F[I.part_faces(m.F,'face','head','mouth','sockL','sockR','eyeL','eyeR')])
def pupil(v,s):
    a,b=I.IRIS[s];q=v[a:b];c=(q.min(0)+q.max(0))/2;k=(np.hypot(q[:,0]-c[0],q[:,1]-c[1])<.0016)&(q[:,2]>c[2]+.006);return np.r_[c[:2],q[k,2].max()]
def rig(v): w=v-(pupil(v,'L')+pupil(v,'R'))/2;return np.stack([w[:,0],-w[:,2],w[:,1]],1)
rows=[]
for a in sys.argv[2:]:
    if a=='GNM': d=np.load('/home/user/human/work/final/head.npz');V,F=d['sv'],G.quads_to_tris(d['sq'])
    else:
        d=np.load(a)
        if 'F' in d.files: V,F=d['V'].astype(float),d['F']
        else: V,F=rig(d['verts'] if 'verts' in d.files else X.verts(d['identity'])),FF
    rows.append(np.hstack([R.shade(V,F,R.Cam(az,e,height=h,center=c,W=520,H=620),key=ky) for az,e,h,c,ky in ((0,0,.245,(0,0,-.025),(-.5,-.7,.55)),(-38,3,.245,(0,.02,-.025),(.5,-.7,.5)),(90,0,.27,(0,.03,-.025),(.6,-.7,.4)))]))
cv2.imwrite(sys.argv[1],np.vstack(rows)[...,::-1],[1,93])
