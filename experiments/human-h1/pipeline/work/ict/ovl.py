"""photo | fitted ICT | 50/50 + outline for each view   ovl.py fit.npz out.jpg [neutral]"""
import sys;sys.path[:0]=['/home/user/human/work/ict','/home/user/human/src'];import numpy as np,cv2,fit as X,ictlib as I,raster as R
def shade(vc,F,f,c,W,H,flip=True):
    p=vc[:,:2]/vc[:,2:]*f+c;tid,zb,bc=R.raster(p[F],vc[:,2][F],W,H);n=R.interp(R.normals(vc,F),F,tid,bc);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9;k=np.array([-.45,-.55,-.7]);k/=np.linalg.norm(k)
    l=np.clip(n@k,0,1)*.75+np.clip(n@np.array([.8,-.1,-.55]),0,1)*.2+.17;im=np.clip(np.array([.72,.68,.64])*l[...,None],0,1)**(1/2.2)*255;return im.astype(np.uint8),tid
def panels(r,V=None,keys=None,size=(560,700),FF=None):
    m=X.m;FF=I.tris(m.F[I.part_faces(m.F,'face','head','mouth','sockL','sockR','eyeL','eyeR')]) if FF is None else FF;out=[]
    for i,k in enumerate([str(q) for q in r['keys']]):
        if keys and k not in keys: continue
        v=X.verts(r['identity'],r['expression'][i]) if V is None else (V(i) if callable(V) else V);vc=X.posed(r,i,v);im=cv2.resize(cv2.imread(f'/home/user/human/work/fit/{k}.png'),(768,1152))[...,::-1];s,t=shade(vc,FF,float(r['focal']),r['pp'],768,1152);a=t>=0;s=np.where(a[...,None],s,45).astype(np.uint8);mx=np.where(a[...,None],(im*.5+s*.5),im).astype(np.uint8)
        ed=(a^cv2.erode(a.astype(np.uint8),np.ones((3,3))).astype(bool));mx[ed]=(60,255,90)
        lm=r['lm'][i];x0,y0=lm.min(0);x1,y1=lm.max(0);h=(y1-y0)*.62;cx,cy=(x0+x1)/2,(y0+y1)/2-(y1-y0)*.0;hw=h*size[0]/size[1];M=np.float32([[size[1]/2/h,0,size[0]/2-cx*size[1]/2/h],[0,size[1]/2/h,size[1]/2-cy*size[1]/2/h]]);cr=lambda q:cv2.warpAffine(q,M,size,flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);out.append(np.hstack([cr(im),cr(s),cr(mx)]))
    return out
if __name__=='__main__':
    r=dict(np.load(sys.argv[1]));o=panels(r,V=(X.verts(r['identity']) if 'neutral' in sys.argv else None));cv2.imwrite(sys.argv[2],np.vstack(o)[...,::-1],[1,92]);print(len(o))
