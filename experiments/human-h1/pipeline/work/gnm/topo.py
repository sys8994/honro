import sys,json; sys.path.insert(0,'/home/user/human/work/gnm')
import numpy as np, gnmlib as G
import scipy.sparse as sp, scipy.sparse.csgraph as cg
m=G.load(); v=m.template; out={}
E=np.concatenate([m.quads[:,[a,(a+1)%4]] for a in range(4)])
E=E[E[:,0]!=E[:,1]]
n,lab=cg.connected_components(sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(m.n,m.n)),False)
print('connected comps',n)
for c in range(n):
    s=lab==c; ids=np.where(s)[0]
    qs=s[m.quads].all(1)
    gn=[g for g in m.group_names if m.mask(g)[s].mean()>.99]
    print(c,'V',s.sum(),'range',ids.min(),ids.max(),'Q',qs.sum(),gn[:6],'bbox mm',(v[s].min(0)*1000).round(1),(v[s].max(0)*1000).round(1))
# boundary
Es=np.sort(E,1); u,cnt=np.unique(Es,axis=0,return_counts=True); b=u[cnt==1]
nb,lb=cg.connected_components(sp.coo_matrix((np.ones(len(b)),(b[:,0],b[:,1])),(m.n,m.n)),False)
for c in range(nb):
    s=np.where(lb==c)[0]
    if len(s)>2: print('boundary loop',len(s),'verts; y range mm',(v[s,1].min()*1000).round(1),(v[s,1].max()*1000).round(1),'comp',lab[s[0]])
print('degenerate quads (tris)',sum(len(set(q))<4 for q in m.quads.tolist()))
for g in m.group_names: 
    k=m.mask(g); print(f'{g}: {k.sum()}',end='; ')
print()
for part in G.COMPONENTS:
    r=m.faces_of(part); uv=m.quad_uvs[r].reshape(-1,2); print(part,'quads',len(r),'uv',uv.min(0).round(3),uv.max(0).round(3))
# edge lengths by region
le=np.linalg.norm(v[u[:,0]]-v[u[:,1]],axis=1)*1000
for g in ('left_orbital_region','upper_lip_region','lower_lip_region','nose_region','ears','forehead_region','left_cheek_region','skin_exterior'):
    k=m.mask(g)[u].all(1); print(g,'edge mm median',np.median(le[k]).round(2),'min',le[k].min().round(2),'max',le[k].max().round(2))
print('id basis rms mm per comp (first 12)',(np.sqrt((m.Bid[:12]**2).sum(2).mean(1))*1000).round(2))
print(m.identity_names[:3],m.identity_names[168:175],m.identity_names[-2:]); print([m.expression_names[i] for i in (0,99,100,200,349,350,381,382)])
print('skull width/height mm', (np.ptp(v[m.mask('skin')],0)*1000).round(1))
