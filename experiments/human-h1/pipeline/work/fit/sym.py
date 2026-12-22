import sys; sys.path.insert(0,'.')
import numpy as np, gnmlib as G
def symz(m,z,amount=1.):
    """mirror-symmetrise the skin inside identity space (ridge projection); eyeballs/teeth kept."""
    v=m.verts(np.r_[z[:170],np.zeros(83)]); s=m.symmetrize(v,amount); k=m.mask('skin')
    A=m.Bid[:170][:,k].reshape(170,-1).astype(float); b=(s-m.template)[k].reshape(-1); H=A@A.T
    x=np.linalg.solve(H+1e-9*np.trace(H)/170*np.eye(170),A@b); r=np.r_[x,z[170:]]
    e=np.linalg.norm(m.verts(np.r_[x,np.zeros(83)])-s,axis=1)[m.mask('hockey_mask')]*1000
    return r,e.mean(),e.max(),np.linalg.norm(v-s,axis=1)[m.mask('hockey_mask')].mean()*1000
if __name__=='__main__':
    m=G.load()
    for f in ('gmr_port_f2.npz','t1_port.npz','map_edge_xxs_port.npz'):
        z=np.load(f)['identity']; r,a,b,c=symz(m,z); print(f,'asym mm',c.round(2),'proj err',a.round(3),b.round(3),'rms',np.sqrt((r[:170]**2).mean()).round(2))
    np.savez('t1_sym.npz',identity=symz(m,np.load('t1_port.npz')['identity'])[0])
