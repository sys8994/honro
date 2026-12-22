"""neck.py in.npz out.npz [k] : neck anatomy the scan average lacks: sternomastoid, larynx, jugular notch, medial collarbone (rig space, metres)"""
import sys,numpy as np
from scipy.spatial import cKDTree
d=dict(np.load(sys.argv[1]));K=float(sys.argv[3]) if len(sys.argv)>3 else 1.;q=d['sq'];sv=d['sv'].copy()
def normals(v,f):
    n=np.zeros_like(v)
    T=np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]]) if f.shape[1]==4 else f
    fn=np.cross(v[T[:,1]]-v[T[:,0]],v[T[:,2]]-v[T[:,0]])
    for k in range(3): np.add.at(n,T[:,k],fn)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
N=normals(sv,q);us=np.unique(q);tr=cKDTree(sv[us]);snap=lambda p:sv[us][tr.query(p)[1]]
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def path(P,n=400):
    P=np.array(P,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];u=np.linspace(0,t[-1],n);c=np.stack([np.interp(u,t,P[:,k]) for k in range(3)],1)
    for _ in range(200): c[1:-1]=(c[:-2]+c[2:])/2*.5+c[1:-1]*.5
    c=snap(c)
    for _ in range(500): c[1:-1]=(c[:-2]+c[2:])/2*.5+c[1:-1]*.5   # snapping to vertices leaves steps
    return c
def dist(v,c): 
    dd,i=cKDTree(c).query(v);return dd,i/(len(c)-1),c[i]
L=d['lm68'];chin=L[8][2]
def disp(v,n):
    h=np.zeros(len(v));x=np.abs(v[:,0]);front=ss(n[:,1],.55,-.05)
    for s in (-1,1):
        c=path([[s*.060,.100,-.062],[s*.050,.083,-.100],[s*.040,.068,-.135],[s*.024,.060,-.170],[s*.0125,.061,-.194]]);r,t,p=dist(v,c)
        w=np.interp(t,[0,.25,.7,1],[.0135,.0130,.0105,.0070]);a=np.interp(t,[0,.12,.45,.85,1],[0,.0014,.0030,.0032,.0016]);h+=a*np.exp(-(r/w)**2)
        med=(p[:,0]-v[:,0])*s;g=np.interp(t,[0,.2,.5,.9,1],[0,.0006,.0022,.0026,.0010]);h-=g*np.exp(-((r-w*1.75)/(w*.85))**2)*ss(med,-.002,.004)
        h-=np.interp(t,[0,.3,.7,1],[0,.0010,.0028,.0030])*np.exp(-((r-w*1.9)/(w*1.0))**2)*ss(med,.002,-.004)*front
        c=path([[s*.012,.060,-.200],[s*.040,.062,-.196],[s*.078,.080,-.186]]);r,t,p=dist(v,c);h+=np.interp(t,[0,.1,.6,1],[.0010,.0024,.0022,.0])*np.exp(-(r/.0080)**2)
    m=lambda z,rx,rz,z0=0:np.exp(-(v[:,0]/rx)**2-((v[:,2]-z)/np.where(v[:,2]>z,rz,rz*1.5))**2)*(v[:,1]<.09)
    h+=.0036*m(-.1395,.0095,.0095)+.0016*m(-.1585,.0100,.0055)-.0010*m(-.1495,.0120,.0030)-.0028*m(-.1935,.0110,.0095)
    pass
    return h*np.clip((chin+.030-v[:,2])/.02,0,1)*K
# nothing on the lower face: fade above the jaw line
def under(v):
    J=L[:17];zj=np.interp(np.abs(v[:,0]),np.abs(J[8:,0]),J[8:,2]);back=ss(v[:,1],.052,.075);return np.maximum(ss(zj-v[:,2],.002,.016),back)
import scipy.sparse as sp
def relax(h,f,n,it):
    E=np.concatenate([f[:,[a,(a+1)%f.shape[1]]] for a in range(f.shape[1])]);E=np.concatenate([E,E[:,::-1]]);A=sp.csr_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n));A.data[:]=1;A=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
    for _ in range(it): h=.5*h+.5*(A@h)
    return h
d['sv']=sv+relax(N,q,len(sv),30)*relax(disp(sv,N)*under(sv),q,len(sv),24)[:,None]
v=d['v'];sk=np.zeros(len(v),bool);sk[d['skin']]=True;nv=normals(v,d['tris']);dv=relax(disp(v,nv)*under(v)*sk,d['tris'],len(v),4)*sk;d['v']=v+nv*dv[:,None];np.savez(sys.argv[2],**d);print('neck mm',dv.min()*1000,dv.max()*1000)
