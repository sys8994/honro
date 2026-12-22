"""poke.py parts.npz head.npz : skin pixels that show through cloth (visible skin islands not connected to the head/neck), 24 azimuths x 3 elevations, 1 mm pixels"""
import sys;sys.path[:0]=['/home/user/human/src'];import numpy as np,raster as R,cv2
Z=np.load(sys.argv[1]);D=np.load(sys.argv[2])
def tri(k): q=Z[k+'|q'];return np.r_[q[:,:3],q[:,[0,2,3]],Z[k+'|t']]
names=[k for k in {q.split('|')[0] for q in Z.files} if 'stitch' not in k and k not in('cap','white_inner')];Vs=[D['v']];Fs=[D['tris']];I=[np.zeros(len(D['tris']),int)];n=len(D['v'])
for i,k in enumerate(names): v=Z[k+'|v'].astype(float);t=tri(k);Vs.append(v);Fs.append(t+n);I.append(np.full(len(t),i+1));n+=len(v)
V=np.concatenate(Vs);F=np.concatenate(Fs);I=np.concatenate(I);bad=[]
for el in (-15,5,30):
    for az in range(0,360,15):
        cam=R.Cam(az,el,height=.62,center=(0,.05,-.2),W=620,H=620);t,z,_=cam.raster(V,F);m=t>=0;s=np.zeros(t.shape,np.uint8);s[m]=(I[t[m]]==0);c=np.full(t.shape+(3,),9.);c[m]=V[F[t[m]]].mean(1)
        k,l,st,_=cv2.connectedComponentsWithStats(s,connectivity=8);big=1+st[1:,4].argmax()
        for j in range(1,k):
            if j!=big and c[l==j][:,2].mean()<-.10: bad.append((int(st[j,4]),az,el,c[l==j].mean(0).round(3).tolist()))
bad.sort(key=lambda q:-q[0]);print('islands',len(bad),'largest',bad[:6])
