"""GNM coefficients -> head npz in rig space (m, Z up, face -Y, pupils' midpoint at origin)."""
import sys;sys.path.insert(0,'/home/user/human/work/gnm')
import numpy as np,gnmlib as G
M=G.load()
def rig(v,o): v=v-o;return np.stack([v[:,0],-v[:,2],v[:,1]],1)
def make(identity,expression=None,rotations=None,out=None,v=None):
    v=M.verts(identity,expression,rotations) if v is None else v
    pu=M.mask('pupils')if 'pupils' in M.groups else None
    o=(v[M.mask('left_eye','pupils')].mean(0)+v[M.mask('right_eye','pupils')].mean(0))/2
    w=rig(v,o);l=rig(M.landmarks68(v),o)
    if out: np.savez(out,v=w,tris=M.tris[np.isin(M.tris,np.where(M.mask('skin'))[0]).all(1)],lm68=l,origin=o,ears=np.where(M.mask('ears'))[0],skin=np.where(M.mask('skin'))[0])
    return w,l,o
if __name__=='__main__':
    d=np.load(sys.argv[1]);make(d[sys.argv[2]][0],out=sys.argv[3])
