"""quick numba previews (textured / clay) of H01U and GNM heads through the common camera"""
import sys;sys.path[:0]=['/home/user/human/src','/home/user/human/work/gnm']
import numpy as np,cv2,raster as R,gnmlib as G
B='/home/user/human/work/h01n/'
U=np.load(B+'t/h01u.npz');UV,UF,UT=U['H01U_head_v'],U['H01U_head_f'],U['H01U_head_uv']
ALB=cv2.imread(B+'t/H01U_Seolo_shortened_nape_skin_albedo.png')[...,::-1]
def weldn(V,F):
    """normals with coincident vertices welded"""
    k=np.unique(np.round(V*2e5).astype(int),axis=0,return_inverse=True)[1].ravel();n=np.zeros((k.max()+1,3));fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for a in range(3): np.add.at(n,k[F[:,a]],fn)
    n=n[k];return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-20)
def tex(V,F,T,img,cam,lit=0.):
    tid,z,bc=cam.raster(V,F);t=np.maximum(tid,0);b=bc[...,:1];c=bc[...,1:];uv=T[t,0]*(1-b-c)+T[t,1]*b+T[t,2]*c;S=img.shape[0]
    im=cv2.remap(img,(uv[...,0]*S-.5).astype(np.float32),((1-uv[...,1])*S-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP).astype(float)
    if lit: n=R.interp(weldn(V,F),F,tid,bc);k=np.array([-.4,-.8,.45]);im*=(1-lit+lit*np.clip(n@k,0,1)*1.2)[...,None]
    im[tid<0]=60;return im.clip(0,255).astype(np.uint8),tid,bc
def cc(v,lv=1):
    M=model();q=M.quads[M.faces_of('skin')];return G.catmull_clark(v,q,M.quad_uvs[M.faces_of('skin')],lv)
_M=None
def model():
    global _M
    if _M is None:_M=G.load()
    return _M
tri=lambda q:np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]])
