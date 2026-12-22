"""pack.py refined.npz out.npz : refined GNM skin -> rig space head file (GNM layout + subdivided skin)"""
import sys;sys.path[:0]=['/home/user/human/src','/home/user/human/work/gnm'];import numpy as np,headio,gnmlib as G
M=headio.M;d=np.load(sys.argv[1]);V=M.verts(d['identity']);qi=M.faces_of('skin');_,q,uv=G.catmull_clark(V,M.quads[qi],M.quad_uvs[qi]);assert (q==d['quads1']).all()
import scipy.sparse as sp;from scipy.spatial import cKDTree
def relax(v0,d):
    """the photo normals leave hard creases beside the nose, at the temples and in front of the ears: relax the offset there, keep lids and lips crisp"""
    n=len(v0);E=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]);E=np.concatenate([E,E[:,::-1]]);A=sp.csr_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n));A.data[:]=1;dg=np.asarray(A.sum(1)).ravel();A=sp.diags(1/np.maximum(dg,1))@A
    L=M.landmarks68(V);seg=np.concatenate([L[36:48],L[48:68]]);ds=cKDTree(np.concatenate([(L[a]*(1-t)+L[b]*t)[None] for a,b in [(i,i+1) for i in list(range(36,41))+list(range(42,47))+list(range(48,59))] for t in (0,.33,.66)])).query(v0)[0];k=np.clip((ds-.004)/.006,0,1)
    x=np.abs(v0[:,0]);side=np.clip((x-.048)/.010,0,1);side=np.maximum(side,np.clip((v0[:,1]-(L[19,1]+.012))/.02,0,1));K=float(sys.argv[4]) if len(sys.argv)>4 else 1.
    for i in range(int(26*K)): a=(k*.5*(np.maximum(side,(i<8*K)*1.)))[:,None];d=d+a*(A@d-d)
    return d
dd=relax(d['v0'],d['v1']-d['v0']);d=dict(d);d['v1']=d['v0']+dd
o=(V[M.mask('left_eye','pupils')].mean(0)+V[M.mask('right_eye','pupils')].mean(0))/2;ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def art(P):
    """art direction in metres around the pupil origin: leaner jaw corners and cheeks as in the portrait, slightly finer chin"""
    A=float(sys.argv[3])/1000 if len(sys.argv)>3 else .0026
    x,y,z=P[:,0]-o[0],P[:,1]-o[1],P[:,2]-o[2];Q=P.copy();ax=np.abs(x);jaw=ss(y,-.022,-.060)*ss(y,-.150,-.108)*ss(z,-.105,-.060);chin=np.exp(-((y+.100)/.020)**2)*ss(z,-.045,-.015)
    Q[:,0]-=np.sign(x)*(A*jaw*ss(ax,.018,.056)+A*.35*chin*ss(ax,.004,.020));return Q
V2=V.copy();sk=M.mask('skin');used=np.zeros(M.n,bool);used[np.unique(M.quads[qi])]=True;V2[used]=V[used]+(d['v1']-d['v0'])[:M.n][used]
V2=np.where(M.mask('skin')[:,None],art(V2),V2);d1=art(d['v1'])
T=M.tris[np.isin(M.tris,np.where(sk)[0]).all(1)]
np.savez(sys.argv[2],v=headio.rig(V2,o),tris=T,lm68=headio.rig(M.landmarks68(V2),o),origin=o,ears=np.where(M.mask('ears'))[0],skin=np.where(sk)[0],sv=headio.rig(d1,o),sq=q,suv=uv,identity=d['identity']);print('ok',V2.shape,d['v1'].shape)
