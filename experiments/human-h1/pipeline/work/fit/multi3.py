import sys;sys.path.insert(0,'.');import numpy as np,fit_map as F;from sym import symz
F.torch.set_num_threads(3);m=F.M;o=dict(np.load('obs.npz',allow_pickle=True));z0=np.load('../gnm/seolo_fit_all.npz')['identity'];Y=dict(clean_f=0.,clean_34=.45,clean_s=-1.4,q45l=-.7,portrait=.45,photo34=.45,front_b=0.,side_b=-1.4)
# silhouette-side points of a profile are the least certain in x but the visible contour matters: keep the detector sigmas
for k in sys.argv[2:]:
    if k+'/lm' not in o: d=np.load(f'lm_{k}.npz');o[k+'/lm']=d['p']*.75;o[k+'/sig']=(np.sqrt(.5/np.maximum(d['w'],1e-6))*.75)[:,None]
ks=sys.argv[2:];k=1.2;sid=.6;sex=.35
r=F.fit(o,ks,z0,s_id=sid,s_ex=sex,k=k,iters=(50,260),focal_scale=2.6,yaw0=[Y[a] for a in ks]);z=symz(m,r['identity'])[0];r2=F.fit(o,ks,z0,fixed_z=z,k=k,s_ex=sex,iters=(50,160),focal_scale=2.6,yaw0=[Y[a] for a in ks]);r2['identity']=z;np.savez(sys.argv[1],**r2)
