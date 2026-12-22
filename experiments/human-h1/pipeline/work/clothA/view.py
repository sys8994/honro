"""view.py out.png az[:el],.. pkl... : raster preview with the head mesh"""
import sys;sys.path[:0]=['/home/user/human/src','.'];import numpy as np,raster as R,cv2,pickle
D=np.load('/home/user/human/work/final/head_base.npz')
def draw(items,views,W=560,H=700,height=.5,center=(0,.03,-.08),key=(-.5,-.7,.55)):
    Vs=[];Fs=[];Cs=[];n=0
    for v,f,c in items: Vs.append(v);Fs.append(f+n);Cs.append(np.broadcast_to(c,(len(v),3)));n+=len(v)
    V=np.concatenate(Vs);F=np.concatenate(Fs);C=np.concatenate(Cs);out=[]
    k=np.array(key)/np.linalg.norm(key);N=R.normals(V,F)
    for a in views:
        az,el=(float(q) for q in (a.split(':')+['5'])[:2]);cam=R.Cam(az,el,height=height,center=center,W=W,H=H);tid,z,bc=cam.raster(V,F);nn=R.interp(N,F,tid,bc);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)+1e-9
        vd=(cam.pos-V[F[np.maximum(tid,0)][...,0]]);back=(nn*vd).sum(-1)<0;nn=np.where(back[...,None],-nn,nn);l=np.clip(nn@k,0,1)*.8+np.clip(nn@np.array([.8,-.55,.1]),0,1)*.2+.12+.12*nn[...,2]
        c=R.interp(C,F,tid,bc);c=np.where(back[...,None],c*np.array([.8,.7,1.1]),c);im=np.clip(c*l[...,None],0,1)**(1/2.2);im[tid<0]=.2;out.append((im*255).astype(np.uint8))
    return np.hstack(out)
if __name__=='__main__':
    it=[(D['v'],D['tris'],(.62,.42,.32))]
    for p in sys.argv[3:]:
        if '=' in p: continue
        if p.endswith('.npz'):
            Z=np.load(p);col=dict(white=(.8,.76,.68),green=(.13,.21,.15),green_band=(.15,.24,.17),leather=(.35,.18,.10),thread_leather=(.7,.55,.35),thread_green=(.2,.3,.2),thread_white=(.9,.9,.8),cap=(.05,.05,.05))
            for k in {q.split('|')[0] for q in Z.files}: q=Z[k+'|q'];it.append((Z[k+'|v'].astype(float),np.r_[q[:,:3],q[:,[0,2,3]],Z[k+'|t']],col[str(Z[k+'|i'][0])]))
            continue
        d=pickle.load(open(p,'rb'));g,x,r=d['g'],d['x'],d['R'];band=~np.isnan(g['sd'][:,0]);w='white' in p;c=np.where(band[:,None],(.80,.76,.68) if w else (.17,.26,.19),(.6,.57,.52) if w else (.10,.17,.12));it.append((x,r['tri'],c))
    h=[float(p[2:]) for p in sys.argv if p.startswith('h=')];im=draw(it,sys.argv[2].split(','),height=h[0] if h else .5,center=(0,.05,([float(p[2:]) for p in sys.argv if p.startswith('c=')]+[-.08])[0]),key=(-1,-.3,.45) if 'g=1' in sys.argv else (-.5,-.7,.55));cv2.imwrite(sys.argv[1],im[...,::-1])
