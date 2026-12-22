"""overlay: photo | shaded fit | 50/50   ov.py fit.npz key [k] [crop y0 y1 x0 x1 fractions]"""
import sys;sys.path[:0]=['.','../../src'];import numpy as np,fit_map as F,raster as R,gnmlib as G,cv2,images
M=F.M;QS=np.concatenate([M.quads[M.faces_of('skin')],M.quads[M.faces_of('left_eye','eye_interiors')],M.quads[M.faces_of('right_eye','eye_interiors')]])
IR=[M.faces_of(s,'eye_interiors','irises') for s in('left_eye','right_eye')]
def posed(r,i,z=None,e=None):
    z=r['identity'] if z is None else z;v=M.verts(z,r['expression'][i] if e is None else e,r['rotations'][i])-np.array([0,.27,.05])
    # rotations[0] is the root rotation about the neck joint of fit_map (r0) followed by Rx(pi)
    return v*np.array([1,-1,-1])+r['translation'][i]
def shade(vc,f,c,W,H,lv=1):
    v2,q2=G.catmull_clark(vc,QS,levels=lv)[:2];F_=G.quads_to_tris(q2);p=v2[:,:2]/v2[:,2:]*f+c;tid,zb,bc=R.raster(p[F_],v2[:,2][F_],W,H);n=R.interp(R.normals(v2,F_),F_,tid,bc);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9
    k=np.array([-.45,-.55,-.7]);k/=np.linalg.norm(k);l=np.clip(n@k,0,1)*.75+np.clip(n@np.array([.8,-.1,-.55]),0,1)*.2+.17;im=np.clip(np.array([.72,.68,.64])*l[...,None],0,1)**(1/2.2)*255;im[tid<0]=50;return im.astype(np.uint8),tid
if __name__=='__main__':
    out=[]
    for a in sys.argv[2:]:
        r=dict(np.load(sys.argv[1],allow_pickle=True));i=list(r['keys']).index(a);im=images.load(a);H=1536 if a=='portrait' else 1152;im=cv2.resize(im,(H*2//3,H));f=float(r['focal'][i]);c=r['pp'][i];s,t=shade(posed(r,i),f,c,H*2//3,H)
        lm=r['lm'][i][:663];x0,y0=lm.min(0);x1,y1=lm.max(0);h=(y1-y0)*.75;cx,cy=(x0+x1)/2,(y0+y1)/2-(y1-y0)*.04;b=[max(0,int(v)) for v in (cy-h,cy+h,cx-h*.8,cx+h*.8)];cr=lambda q:cv2.resize(q[b[0]:b[1],b[2]:b[3]],(560,700),interpolation=cv2.INTER_CUBIC)
        out.append(np.hstack([cr(im),cr(s),cr((im*.5+s*.5).astype(np.uint8))]))
    cv2.imwrite('/home/user/human/work/s.jpg',np.vstack(out)[...,::-1],[1,92])
