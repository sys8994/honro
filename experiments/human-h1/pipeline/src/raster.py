"""numba triangle rasteriser + camera helpers shared by projection, fitting previews and baking (rig space: Z up, face -Y)."""
import numpy as np,numba as nb,math
@nb.njit(cache=True)
def _ras(P,Z,W,H):
    tid=np.full((H,W),-1,np.int32);zb=np.full((H,W),1e9,np.float32);bc=np.zeros((H,W,2),np.float32)
    for t in range(len(P)):
        x0,y0=P[t,0];x1,y1=P[t,1];x2,y2=P[t,2];a=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(a)<1e-12: continue
        lx=max(0,int(math.floor(min(x0,x1,x2)-.5)));hx=min(W-1,int(math.ceil(max(x0,x1,x2)+.5)));ly=max(0,int(math.floor(min(y0,y1,y2)-.5)));hy=min(H-1,int(math.ceil(max(y0,y1,y2)+.5)))
        for y in range(ly,hy+1):
            for x in range(lx,hx+1):
                px=x+.5;py=y+.5;b=((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/a;c=((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/a;w=1-b-c
                if b<-1e-4 or c<-1e-4 or w<-1e-4: continue
                z=w*Z[t,0]+b*Z[t,1]+c*Z[t,2]
                if z<zb[y,x]: zb[y,x]=z;tid[y,x]=t;bc[y,x,0]=b;bc[y,x,1]=c
    return tid,zb,bc
def raster(P,Z,W,H):
    """P (T,3,2) pixels, Z (T,3) depth -> triangle id, depth, barycentric (b,c)"""
    return _ras(P.astype(np.float64),Z.astype(np.float64),W,H)
def interp(A,F,tid,bc):
    """vertex attribute A (N,C) over a raster"""
    t=np.maximum(tid,0);f=F[t];b=bc[...,:1];c=bc[...,1:];return A[f[...,0]]*(1-b-c)+A[f[...,1]]*b+A[f[...,2]]*c
class Cam:
    """same convention as rig.camera: vertical film height in metres at the centre distance"""
    def __init__(s,az,el,height=.36,center=(0,.02,-.03),lens=85,W=900,H=1125):
        a,e=math.radians(az),math.radians(el);v=np.array([math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)])
        s.pos=np.array(center)+v*height*lens/36;f=-v;r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f);s.R=np.stack([r,u,f]);s.f=lens/36*H;s.W,s.H=W,H
    def project(s,p):
        q=(p-s.pos)@s.R.T;z=q[...,2];return np.stack([s.W/2+s.f*q[...,0]/z,s.H/2-s.f*q[...,1]/z],-1),z
    def raster(s,V,F):
        p,z=s.project(V);return raster(p[F],z[F],s.W,s.H)
def normals(V,F):
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);n=np.zeros_like(V)
    for k in range(3):
        for c in range(3): n[:,c]+=np.bincount(F[:,k],fn[:,c],len(V))
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-20)
def shade(V,F,cam,col=(.72,.68,.64),key=(-.5,-.7,.55)):
    """quick grey preview"""
    tid,z,bc=cam.raster(V,F);n=interp(normals(V,F),F,tid,bc);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9
    k=np.array(key)/np.linalg.norm(key);l=np.clip(n@k,0,1)*.75+np.clip(n@np.array([.8,-.55,.1]),0,1)*.22+.16+.1*n[...,2]
    im=np.clip(np.array(col)*l[...,None],0,1)**(1/2.2);im[tid<0]=.2;return (im*255).astype(np.uint8)
