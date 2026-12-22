"""Offline light transport for the viewer (embree on the CPU): area light visibility, sky and bounced light, skin diffusion.
tv/bin/python bake.py --cache dir --albedo a.png --hair hair_low.npz --strands strands.npz --face face.npz [--res 1024] [--quality 1]
Everything view independent is solved here for the light setups of rig.json and for hair on/off x cloth on/off; the browser only adds the view dependent part."""
import argparse,json,time,numpy as np,numba as nb,cv2
from scipy.spatial import cKDTree
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
A=argparse.ArgumentParser();A.add_argument('--cache',required=True);A.add_argument('--albedo',required=True);A.add_argument('--hair',required=True);A.add_argument('--strands',required=True);A.add_argument('--face',required=True);A.add_argument('--res',type=int,default=1024);A.add_argument('--quality',type=float,default=1.);A=A.parse_args()
C=A.cache;T0=time.time();log=lambda *a:print(f'[{time.time()-T0:6.0f}s]',*a,flush=True);rng=np.random.default_rng(1)
unit=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-20)
RIG=json.load(open(f'{C}/rig.json'));SETUPS=['studio','tavern','forest'];LIGHTS=[(s,l) for s in SETUPS for l in RIG[s]['lights']];COL=np.array([l['color'] for _,l in LIGHTS]);nL=len(LIGHTS)
COMBO=[(1,1),(1,0),(0,1),(0,0)]                       # (hair, cloth)
g=np.load(f'{C}/geom.npz');cl=np.load(f'{C}/cloth.npz')
# ---- occluders ----------------------------------------------------------------------------------------------------------
def ribbons(P,R,step=1,wide=1.):
    """two crossed strips per strand"""
    P=np.concatenate([P[:,:-1:step],P[:,-1:]],1) if step>1 else P;R=np.concatenate([R[:,:-1:step],R[:,-1:]],1) if step>1 else R;n,k,_=P.shape;t=unit(np.gradient(P,axis=1));a=rng.normal(size=(n,1,3));u=unit(np.cross(t,a));w=np.cross(t,u);r=(R*wide)[...,None];V=np.stack([P-u*r,P+u*r,P-w*r,P+w*r],2).reshape(-1,3)
    i=np.arange(n*k).reshape(n,k)[:,:-1].ravel()*4;F=np.concatenate([np.stack(x,1) for x in ((i,i+1,i+5),(i,i+5,i+4),(i+2,i+3,i+7),(i+2,i+7,i+6))]);return V.astype(np.float32),F.astype(np.int32)
class Scene:
    def __init__(s,parts):
        s.s=rs.EmbreeScene();s.v=[];o=0;f=[];v=[]
        for a,b in parts: v.append(a);f.append(b+o);o+=len(a)
        s.V=np.concatenate(v).astype(np.float32);s.F=np.concatenate(f).astype(np.int32);s.m=TriangleMesh(s.s,s.V,s.F);log('scene',len(s.F),'triangles')
    def occ(s,o,d,tmax=None):
        r=s.s.run(o,d,query='INTERSECT',output=1) if tmax is not None else None
        return s.s.run(o,d,query='OCCLUDED')>=0 if r is None else (r['primID']>=0)&(r['tfar']<tmax)
    def hit(s,o,d): r=s.s.run(o,d,query='INTERSECT',output=1);return r['primID'],r['tfar']
F0=g['s0_q'][:,[0,1,2,0,2,3]].reshape(-1,3);eyeV=np.concatenate([g[f'{s}_int_v'] for s in ('left_eye','right_eye')]);eyeT=np.concatenate([g['left_eye_int_t'],g['right_eye_int_t']+len(g['left_eye_int_v'])])
fc=np.load(A.face);fr=[ribbons(fc[k+'_p'],fc[k+'_r']) for k in ('brow','lash') if k+'_p' in fc.files]
body=Scene([(g['s1_v'],g['s1_t']),(eyeV,eyeT)]+fr)
H=np.load(A.hair);hp=[ribbons(H[k],H[k[:-2]+'_r'],2 if H[k].shape[1]>20 else 1) for k in H.files if k.endswith('_p')];hair=Scene(hp);del hp
names=sorted({k.split('|')[0] for k in cl.files});CV=[];CF=[];CN=[];o=0
for k in names: CV.append(cl[k+'|v']);CN.append(cl[k+'|n']);CF.append(cl[k+'|t']+o);o+=len(CV[-1])
cloth=Scene([(np.concatenate(CV),np.concatenate(CF))]) if names else None
if names:                                             # drop cloth triangles nobody can see: no free path out of the bust
    v,f=cloth.V,cloth.F;n=unit(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]));c=v[f].mean(1);see=np.zeros(len(f),bool)
    for _ in range(40):
        i=np.where(~see)[0];d=unit(n[i]+unit(rng.normal(size=(len(i),3)))*.98).astype(np.float32);o=(c[i]+n[i]*4e-4).astype(np.float32);h=cloth.occ(o,d);k=np.where(~h)[0];h[k]|=body.occ(o[k],d[k]);see[i[~h]]=True
    log('cloth triangles visible',see.sum(),'of',len(f));vis=np.zeros(len(v),bool);vis[f[see]]=True
    for _ in range(1): m=vis[f].any(1)&(see|(vis[f].all(1)));
    keep=m;np.save(f'{C}/cloth_keep.npy',keep)
# ---- sampling ------------------------------------------------------------------------------------------------------------
def sobol(n,seed): from scipy.stats import qmc;return qmc.Sobol(2,seed=seed).random(n)
def trace(o,d,tmax=None):
    """three occlusion tests with the same ray -> (body,hair,cloth) hit flags; hair and cloth only where still needed"""
    b=body.occ(o,d);i=np.where(~b)[0];h=np.zeros(len(o),bool);c=np.zeros(len(o),bool);h[i]=hair.occ(o[i],d[i])
    if cloth: c[i]=cloth.occ(o[i],d[i])
    return b,h,c
def direct(P,N,spp,off=3e-4,batch=400000):
    """returns D[light,combo,n] and U[light,n] (unshadowed): outgoing radiance of a white diffuser per light (scalar)"""
    n=len(P);D=np.zeros((nL,4,n),np.float32);U=np.zeros((nL,n),np.float32)
    for li,(_,l) in enumerate(LIGHTS):
        lp,lx,ly,ln=[np.array(l[k]) for k in ('p','x','y','n')];q=sobol(spp,li) if spp&(spp-1)==0 else rng.random((spp,2))
        for a in range(0,n,batch):
            p=P[a:a+batch];nn=N[a:a+batch];m=len(p);cp=rng.random((m,2))
            for s in range(spp):
                u=(q[s]+cp)%1.
                if l['type']=='AREA':
                    x=lp+lx*((u[:,:1]-.5)*l['size'][0])+ly*((u[:,1:]-.5)*l['size'][1]);d=x-p;r2=(d*d).sum(1);d/=np.sqrt(r2)[:,None];w=l['power']/np.pi*np.maximum(-(d@ln),0)/r2/np.pi
                else:
                    c=lp-p;dc=unit(c);t=unit(np.cross(dc,[.3,.2,.9]));b=np.cross(dc,t);rr=np.sqrt(u[:,:1])*l['size'][0];ph=u[:,1:]*2*np.pi;x=lp+t*rr*np.cos(ph)+b*rr*np.sin(ph);d=x-p;r2=(c*c).sum(1);d=unit(d);w=l['power']/(4*np.pi)/r2/np.pi
                w=w*np.maximum((d*nn).sum(1),0);i=np.where(w>1e-7)[0]
                if not len(i): continue
                b_,h,c=trace((p[i]+nn[i]*off).astype(np.float32),d[i].astype(np.float32));w=(w[i]/spp).astype(np.float32);U[li,a+i]+=w
                for k,(hh,cc) in enumerate(COMBO): D[li,k,a+i]+=w*~(b_|(h&bool(hh))|(c&bool(cc)))
    return D,U
def skyrad(z,setup):
    R=RIG[setup];p=[e[0] for e in R['ramp']];x=np.clip(z*.5+.5,0,1);return np.stack([np.interp(x,p,[e[1][k] for e in R['ramp']]) for k in range(3)],-1)*R['strength']
class Gather:
    """cosine hemisphere: which radiosity vertex (or sky) each ray sees, for the four combinations"""
    def __init__(s,P,N,rays,off=3e-4,keep=True):
        n=len(P);s.n=n;s.id=np.full((4,rays,n),-1,np.int32);s.sky=[np.zeros((4,n,3),np.float32) for _ in SETUPS];s.ao=np.zeros((4,n),np.float32);q=sobol(rays,77) if rays&(rays-1)==0 else rng.random((rays,2));cp=rng.random((n,2));t=unit(np.cross(N,np.where(np.abs(N[:,2:])<.9,[[0,0,1.]],[[1.,0,0]])));b=np.cross(N,t);O=(P+N*off).astype(np.float32)
        for r in range(rays):
            u=(q[r]+cp)%1.;ph=2*np.pi*u[:,1:];rr=np.sqrt(u[:,:1]);d=(t*rr*np.cos(ph)+b*rr*np.sin(ph)+N*np.sqrt(1-u[:,:1])).astype(np.float32);ib,tb=body.hit(O,d);ih,th=hair.hit(O,d);ic,tc=cloth.hit(O,d) if cloth else (np.full(n,-1),np.full(n,1e30));sk=[skyrad(d[:,2],x) for x in SETUPS]
            for k,(hh,cc) in enumerate(COMBO):
                tt=np.where(ib>=0,tb,1e30);idd=np.where(ib>=0,body_rad[np.maximum(ib,0)],-1)
                if cc: m=(ic>=0)&(tc<tt);tt=np.where(m,tc,tt);idd=np.where(m,cloth_rad[np.maximum(ic,0)],idd)
                if hh: m=(ih>=0)&(th<tt);idd=np.where(m,HAIR,idd)
                s.id[k,r]=idd;f=(idd<0)[:,None]
                for j in range(3): s.sky[j][k]+=sk[j]*f/rays
                s.ao[k]+=(idd<0)/rays
    def bounce(s,rad):
        """rad (4,setup,verts,3) outgoing radiance per combination"""
        out=np.zeros((4,3,s.n,3),np.float32)
        for k in range(4):
            for r in range(s.id.shape[1]):
                i=s.id[k,r];m=i>=0
                for j in range(3): out[k,j]+=rad[k,j][np.maximum(i,0)]*m[:,None]
        return out/s.id.shape[1]
# radiosity vertices: skin level 0, eyes, hair (one entry), cloth
nS=len(g['s0_v']);n1=len(g['s1_v']);near=np.empty(n1,int);near[:nS]=np.arange(nS);near[nS:]=cKDTree(g['s0_v']).query(g['s1_v'][nS:])[1]
eN=len(eyeV);HAIR=nS+1;oC=nS+2;tri=body.F[:,0];body_rad=np.where(tri<n1,near[np.minimum(tri,n1-1)],np.where(tri<n1+eN,nS,HAIR)).astype(np.int32)
if cloth: cloth_rad=(cloth.F[:,0]+oC).astype(np.int32);cN=np.concatenate(CN);nC=len(cloth.V)
else: nC=0
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
alb=lin(cv2.imread(A.albedo)[:,:,::-1].astype(np.float32)/255.);ah,aw=alb.shape[:2]
def tap(img,uv): h,w=img.shape[:2];return img[np.clip(((1-uv[:,1])*h).astype(int),0,h-1),np.clip((uv[:,0]*w).astype(int),0,w-1)]
uv0=np.zeros((nS,2));uv0[g['s0_q'].ravel()]=g['s0_uv'].reshape(-1,2);RHO=np.zeros((nS+2+nC,3),np.float32);RHO[:nS]=tap(cv2.blur(alb.astype(np.float32),(9,9)),uv0);RHO[nS]=(.45,.42,.38);RHO[HAIR]=.012
CCOL=dict(white=(.70,.66,.58),green=(.050,.066,.048),leather=(.09,.042,.024),base=(.012,.01,.009))
def ccol(m): m=m.lower();return CCOL['leather'] if 'leather' in m else CCOL['white'] if 'white' in m or 'ramie' in m or 'linen' in m else CCOL['base'] if 'base' in m or 'cap' in m else CCOL['green']
if cloth: RHO[oC:]=np.concatenate([np.tile(np.float32(ccol(str(cl[k+'|m']))),(len(cl[k+'|v']),1)) for k in names])
Q=lambda n:max(1,int(round(n*A.quality)))
# ---- vertices ------------------------------------------------------------------------------------------------------------
def tosetup(D):
    """(light,4,n) -> (4,setup,n,3)"""
    out=np.zeros((4,3,D.shape[2],3),np.float32)
    for li,(s,_) in enumerate(LIGHTS): out[:,SETUPS.index(s)]+=D[li][...,None]*COL[li].astype(np.float32)
    return out
D0,_=direct(g['s0_v'],g['s0_n'],Q(16));log('skin vertices direct');G0=Gather(g['s0_v'].astype(np.float64),unit(g['s0_n'].astype(np.float64)),Q(128));log('skin vertices gather')
if cloth: DC,UC=direct(cloth.V.astype(np.float64),cN,Q(24),8e-4);log('cloth direct');GC=Gather(cloth.V.astype(np.float64),unit(cN.astype(np.float64)),Q(64),8e-4);log('cloth gather')
rad=np.zeros((4,3,nS+2+nC,3),np.float32);S0=tosetup(D0)+np.stack(G0.sky,1);base0=np.stack(G0.sky,1)
if cloth: SC=tosetup(DC)+np.stack(GC.sky,1);baseC=SC.copy()
ind0=base0
for it in range(3):
    rad[:,:,:nS]=S0*RHO[:nS];rad[:,:,nS]=.12*S0.mean(2)
    rad[:,:,HAIR]=.01*S0.mean(2)
    if cloth: rad[:,:,oC:]=SC*RHO[oC:]
    ind0=base0+G0.bounce(rad);S0=tosetup(D0)+ind0
    if cloth: SC=baseC+GC.bounce(rad)
    log('bounce',it,S0.mean((0,2)).round(3).tolist())
# level 0 -> level 1 vertices (edge points between their two corners, face points between edge points)
def lift(x,smooth=2):
    f=np.concatenate([g['s1_t'][:,[0,1]],g['s1_t'][:,[1,2]],g['s1_t'][:,[2,0]]]);f=np.concatenate([f,f[:,::-1]]);sh=x.shape;y=np.zeros((sh[0]*sh[1]*sh[3],n1),np.float32);y[:,:nS]=np.moveaxis(x,2,3).reshape(-1,nS);have=np.zeros(n1);have[:nS]=1
    for _ in range(4):
        m=have[f[:,1]]>0;c=np.bincount(f[m,0],minlength=n1);new=(have==0)&(c>0)
        if not new.any(): break
        for q in range(len(y)): a=np.bincount(f[m,0],y[q][f[m,1]],n1);y[q][new]=a[new]/c[new]
        have[new]=1
    c=np.maximum(np.bincount(f[:,0],minlength=n1),1)
    for _ in range(smooth):
        for q in range(len(y)): y[q]=.5*y[q]+.5*np.bincount(f[:,0],y[q][f[:,1]],n1)/c
    return np.moveaxis(y.reshape(sh[0],sh[1],sh[3],n1),3,2)
IND1=lift(ind0);AO1=lift(np.tile(G0.ao[:,None,:,None],(1,1,1,1)));log('lift')
# ---- texels --------------------------------------------------------------------------------------------------------------
@nb.njit(cache=True)
def ras(P,W):
    tid=np.full((W,W),-1,np.int32);bc=np.zeros((W,W,2),np.float32)
    for t in range(len(P)):
        x0,y0=P[t,0];x1,y1=P[t,1];x2,y2=P[t,2];a=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(a)<1e-12: continue
        for y in range(max(0,int(np.floor(min(y0,y1,y2)-.5))),min(W-1,int(np.ceil(max(y0,y1,y2)+.5)))+1):
            for x in range(max(0,int(np.floor(min(x0,x1,x2)-.5))),min(W-1,int(np.ceil(max(x0,x1,x2)+.5)))+1):
                px=x+.5;py=y+.5;b=((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/a;c=((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/a
                if b<-1e-4 or c<-1e-4 or b+c>1.0001: continue
                tid[y,x]=t;bc[y,x,0]=b;bc[y,x,1]=c
    return tid,bc
W=A.res;uv=g['s1_uv'].astype(np.float64);tid,bc=ras(np.stack([uv[...,0]*W,(1-uv[...,1])*W],-1),W);ok=tid>=0;ti=tid[ok];b,c=bc[ok].T.astype(np.float64);f=g['s1_t'][ti];ww=np.stack([1-b-c,b,c],1)
it=lambda X:np.einsum('nk,nk...->n...',ww,X[f]);P=it(g['s1_v'].astype(np.float64));N=unit(it(g['s1_n'].astype(np.float64)))
v=g['s1_v'][g['s1_t']];wa=np.linalg.norm(np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]),axis=1);e=uv;ua=np.abs((e[:,1,0]-e[:,0,0])*(e[:,2,1]-e[:,0,1])-(e[:,2,0]-e[:,0,0])*(e[:,1,1]-e[:,0,1]))*W*W;area=(wa/np.maximum(ua,1e-9))[ti];log('texels',len(P),'mm per texel in the face',1e3*np.sqrt(np.median(area[(P[:,1]<.03)&(P[:,2]>-.1)])))
DT,UT=direct(P,N,Q(16));log('texel direct')
def flat_(img,passes=1,gate=False):                   # light 3x3 smoothing inside the chart
    m=cv2.GaussianBlur(ok.astype(np.float32),(3,3),.7);return [cv2.GaussianBlur(np.where(ok,x,0).astype(np.float32),(3,3),.7)[ok]/m[ok] for x in img]
def grid(x): a=np.zeros((W,W)+x.shape[1:],np.float32);a[ok]=x;return a
for li in range(nL):
    UT[li]=flat_([grid(UT[li])])[0]
    for k in range(4): DT[li,k]=flat_([grid(DT[li,k])])[0]
ST=tosetup(DT)
for k in range(4):
    for j in range(3): ST[k,j]+=it(IND1[k,j])
AOT=np.stack([it(AO1[k,0,:,0]) for k in range(4)]);log('texel total')
@nb.njit(cache=True,fastmath=True)
def diffuse(X,Y,cs,order,cx,cy,cz,start,cnt,dims,lo,h,rad2,d,E,area,out):
    """Burley normalised diffusion gathered over a hash grid. X query, Y sources, E (C,n)"""
    C=E.shape[0]
    for i in range(len(X)):
        x,y,z=X[i];gx=int((x-lo[0])/h);gy=int((y-lo[1])/h);gz=int((z-lo[2])/h);W=0.;acc=np.zeros(C)
        for a in range(max(0,gx-1),min(dims[0]-1,gx+1)+1):
            for b in range(max(0,gy-1),min(dims[1]-1,gy+1)+1):
                for c in range(max(0,gz-1),min(dims[2]-1,gz+1)+1):
                    q=(a*dims[1]+b)*dims[2]+c
                    for s in range(start[q],start[q]+cnt[q]):
                        j=order[s];r2=(Y[j,0]-x)**2+(Y[j,1]-y)**2+(Y[j,2]-z)**2
                        if r2>rad2: continue
                        r=np.sqrt(r2);rr=max(r,3e-5);w=area[j]*(np.exp(-r/d)+np.exp(-r/(3*d)))/rr;W+=w
                        for k in range(C): acc[k]+=w*E[k,j]
        if W>0:
            for k in range(C): out[k,i]=acc[k]/W
def sss(P,E,area,l,rmax,sub,valid2d):
    """E (C,n)"""
    keep=np.zeros((W,W),bool);keep[::sub,::sub]=True;k=np.where(keep[ok])[0]
    if sub>1:                                         # sources averaged over the sub x sub block
        m=cv2.blur(ok.astype(np.float32),(sub,sub),anchor=(0,0),borderType=cv2.BORDER_CONSTANT)[ok];Es=np.stack([cv2.blur(grid(e),(sub,sub),anchor=(0,0),borderType=cv2.BORDER_CONSTANT)[ok]/m for e in E])[:,k]
    else: Es=E[:,k]
    Y=P[k];ar=area[k];lo=P.min(0)-1e-6;h=rmax;dims=np.ceil((P.max(0)-lo)/h).astype(int)+1;ci=((Y-lo)/h).astype(int);q=(ci[:,0]*dims[1]+ci[:,1])*dims[2]+ci[:,2];order=np.argsort(q,kind='stable');cnt=np.bincount(q,minlength=dims.prod());start=np.concatenate([[0],np.cumsum(cnt)[:-1]]);out=np.empty_like(E);diffuse(P,Y,0,order,0,0,0,start,cnt,dims,lo,h,rmax**2,l,Es.astype(np.float64),ar,out);return out
meanA=np.median(tap(alb,np.stack([(np.where(ok)[1]+.5)/W,1-(np.where(ok)[0]+.5)/W],1))[(P[:,1]<.03)],0);sh=1.9-meanA+3.5*(meanA-.8)**2;mfp=.003*np.array([1.,.32,.16]);dd=mfp/sh;log('albedo',meanA.round(3),'burley d mm',(dd*1e3).round(3))
SRC=np.clip((AOT[3]-.015)/.06,0,1).astype(np.float64)+1e-4      # closed mouth, eye sockets: unlit inner skin is no neighbour of the visible surface
SS=np.empty_like(ST);E=ST.reshape(12,-1,3)
for c_,(rm,sb) in enumerate(((.008,2),(.0030,1),(.0015,1))): SS.reshape(12,-1,3)[...,c_]=sss(P,E[...,c_],area*SRC,dd[c_],rm,sb,ok);log('diffusion channel',c_)
VIS=np.clip(DT/np.maximum(UT[:,None],1e-5),0,1);VIS=np.where(UT[:,None]>2e-4,VIS,0).astype(np.float16)
np.savez(f'{C}/bake_skin.npz',ok=ok,raw=ST.astype(np.float16),sss=SS.astype(np.float16),vis=VIS,ao=AOT.astype(np.float16));del ST,SS,DT,VIS,E
if cloth: np.savez(f'{C}/bake_cloth.npz',S=SC[[0,2]].astype(np.float16),ao=GC.ao[[0,2]].astype(np.float16),vis=np.clip(DC/np.maximum(UC[:,None],1e-5),0,1)[:,[0,2]].astype(np.float16));del GC
# ---- eyes: planar 34 mm maps ----------------------------------------------------------------------------------------------
eR=96;yy,xx=np.mgrid[0:eR,0:eR];EY={}
for s in ('left_eye','right_eye'):
    pu=g[s+'_c'];vv=g[s+'_int_v'];nn=g[s+'_int_n'];m=nn[:,1]<-.05;px=pu[0]+((xx.ravel()+.5)/eR-.5)*.034;pz=pu[2]+(.5-(yy.ravel()+.5)/eR)*.034;dq,ii=cKDTree(vv[m][:,[0,2]]).query(np.c_[px,pz],k=4);w=1/(dq+1e-5);w/=w.sum(1,keepdims=True);yq=(vv[m][ii][...,1]*w).sum(1);nq=unit((nn[m][ii]*w[...,None]).sum(1))
    r=np.hypot(px-pu[0],pz-pu[2]);x=vv[m][ii[:,0]][:,0];Pe=np.c_[px,yq,pz].astype(np.float64);far=dq[:,0]>.0015;Pe[far]=vv[m][ii[far,0]]
    De,Ue=direct(Pe,nq.astype(np.float64),Q(32),4e-4);Ge=Gather(Pe,nq.astype(np.float64),Q(128),4e-4);S=tosetup(De)+np.stack(Ge.sky,1)+Ge.bounce(rad)
    gb=lambda a:cv2.GaussianBlur(a.reshape(eR,eR,-1).astype(np.float32),(0,0),.8).reshape(a.shape)
    EY[s+'_S']=np.stack([[gb(S[k,j]) for j in range(3)] for k in range(4)]);EY[s+'_vis']=np.stack([[gb(np.clip(De[l,k]/np.maximum(Ue[l],1e-6),0,1)) for k in range(4)] for l in range(nL)]);EY[s+'_ao']=np.stack([gb(Ge.ao[k]) for k in range(4)]);EY[s+'_irisy']=vv[m][np.hypot(vv[m][:,0]-pu[0],vv[m][:,2]-pu[2])<.005][:,1].mean()
np.savez(f'{C}/bake_eye.npz',**EY);log('eyes')
# ---- strands: visibility of each light and of the sky at every control point -----------------------------------------------
ST=np.load(A.strands);out={}
for k in ST.files:
    if not k.endswith('_p'): continue
    p=ST[k].astype(np.float64);n,K,_=p.shape;t=unit(np.gradient(p,axis=1)).reshape(-1,3);p=p.reshape(-1,3);face=k.startswith('face');V=np.zeros((nL+1,len(p)),np.float32);off=2.5e-4 if face else 5.5e-4;spp=Q(8)
    for li,(_,l) in enumerate(LIGHTS):
        lp,lx,ly=[np.array(l[q]) for q in ('p','x','y')];sm=sobol(8,200+li)
        for s_ in range(spp):
            u=(sm[s_%8]+rng.random((len(p),2)))%1.-.5;x=lp+(lx*u[:,:1]*l['size'][0]+ly*u[:,1:]*l['size'][1])*(1. if l['type']=='AREA' else 1.7);d=unit(x-p);b_,h,c=trace((p+d*off).astype(np.float32),d.astype(np.float32));V[li]+=~(b_|h|c)
        V[li]/=spp
    ns=Q(24)
    for s_ in range(ns):
        z=rng.normal(size=(len(p),3));z=unit(z-t*(z*t).sum(1,keepdims=True)*.6);b_,h,c=trace((p+z*off).astype(np.float32),z.astype(np.float32));V[nL]+=(~(b_|h|c))/ns
    out[k[:-2]]=(np.clip(V.reshape(nL+1,n,K),0,1)*255+.5).astype(np.uint8);log('strands',k,n,K,'mean visibility',V.mean(1).round(2).tolist())
np.savez(f'{C}/bake_strands.npz',**out);json.dump(dict(lights=[[s,l['name']] for s,l in LIGHTS]),open(f'{C}/bake.json','w'));log('done')
