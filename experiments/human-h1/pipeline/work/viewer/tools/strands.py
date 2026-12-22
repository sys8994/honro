"""Choose and resample the strands the browser draws.
tv/bin/python strands.py --hair hair.npz --hair-low hair_low.npz --face face.npz --out cache/strands.npz [--count 48000]
Dense layers are thinned from the full groom (coverage kept by width), the sparse outline layers come unthinned from the low groom. Random order, so a prefix is a level of detail."""
import argparse,numpy as np
from scipy.interpolate import CubicSpline
A=argparse.ArgumentParser();A.add_argument('--hair',required=True);A.add_argument('--hair-low',required=True);A.add_argument('--face',required=True);A.add_argument('--out',required=True);A.add_argument('--count',type=int,default=48000);A=A.parse_args()
rng=np.random.default_rng(5);SPARSE=('knotfly','side','nape','baby','stray')
def arc(P): s=np.concatenate([np.zeros((len(P),1)),np.cumsum(np.linalg.norm(np.diff(P,axis=1),axis=2)+1e-9,1)],1);return s/s[:,-1:]
def cr(C,m):
    """uniform Catmull-Rom through control points, m samples per span: exactly what the vertex shader does"""
    E=np.concatenate([2*C[:,:1]-C[:,1:2],C,2*C[:,-1:]-C[:,-2:-1]],1);t=(np.arange(m)/m)[None,None,:,None];a,b,c,d=[E[:,i:i+C.shape[1]-1,None] for i in range(4)];return (.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)).reshape(len(C),-1,3)
def resample(P,R,K):
    n,k,_=P.shape;s=arc(P)
    # knots pulled towards bends: density ~ 1 + curvature
    t=np.diff(P,axis=1);t/=np.linalg.norm(t,axis=2,keepdims=True)+1e-12;an=np.concatenate([np.zeros((n,1)),np.linalg.norm(np.diff(t,axis=1),axis=2),np.zeros((n,1))],1);w=1/(k-1)+.55*(an/(an.sum(1,keepdims=True)+.6));w=(w[:,1:]+w[:,:-1])/2;c=np.concatenate([np.zeros((n,1)),np.cumsum(w,1)],1);c/=c[:,-1:];q=np.linspace(0,1,K);out=np.empty((n,K,3),np.float32);r=np.empty((n,K),np.float32)
    for i in range(n): x=np.interp(q,c[i],s[i]);out[i]=CubicSpline(s[i],P[i])(x);r[i]=np.interp(x,s[i],R[i])
    return out,r
def err(P,C):
    from scipy.spatial import cKDTree
    d=cr(C,60);e=[cKDTree(d[i]).query(P[i])[0].max() for i in rng.integers(0,len(P),200)];return 1e3*np.percentile(e,[50,90,99])
H=np.load(A.hair);L=np.load(A.hair_low);O={}
bulk=[k[:-2] for k in H.files if k.endswith('_p') and not k.startswith(SPARSE)];tot=sum(len(H[k+'_p']) for k in bulk);A.count=min(A.count,tot);PP=[];RR=[]
for k in bulk:
    P,R=H[k+'_p'],H[k+'_r'];n=int(round(len(P)*A.count/tot));i=rng.choice(len(P),n,replace=False);c,r=resample(P[i].astype(np.float64),R[i],20);PP.append(c);RR.append(r);print(k,len(P),'->',n,'radius um',1e6*np.median(R).round(7),'fit error mm',err(P[i],c).round(3))
P=np.concatenate(PP);R=np.concatenate(RR);o=rng.permutation(len(P));O['bulk_p'],O['bulk_r']=P[o],R[o]
PP=[];RR=[]
for k in [k[:-2] for k in L.files if k.endswith('_p') and k.startswith(SPARSE)]: P,R=L[k+'_p'],L[k+'_r'];c,r=resample(P.astype(np.float64),R,20);PP.append(c);RR.append(r);print(k,len(P),'radius um',1e6*np.median(R).round(7),'fit error mm',err(P,c).round(3))
P=np.concatenate(PP);R=np.concatenate(RR);o=rng.permutation(len(P));O['fly_p'],O['fly_r']=P[o],R[o]
F=np.load(A.face)
for k,K in (('lash',8),('brow',7),('stubble',3),('vellus',4)):
    P,R=F[k+'_p'],F[k+'_r'];c,r=(P,R) if P.shape[1]==K else resample(P.astype(np.float64),R,K);o=rng.permutation(len(P))[:9000 if k=='vellus' else None];O[f'face_{k}_p'],O[f'face_{k}_r']=c[o].astype(np.float32),r[o].astype(np.float32);print(k,len(o),'radius um',1e6*np.median(R))
O['total']=np.array(tot);np.savez(A.out,**O);print({k:v.shape for k,v in O.items()})
