"""Decodes the meshes of the original model (rest pose, joints, weights) to work/orig.npz; used as reference for proportions and weights."""
from common import *
g=Glb(ORIG); W,par=world(g.js); n=g.js['nodes']
sk=g.js['skins'][0]; J=[n[j]['name'] for j in sk['joints']]; ibm=g.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
JW=np.array([W[j] for j in sk['joints']])
out={}
k=0
for m in g.js['meshes']:
    for pi,p in enumerate(m['primitives']):
        a=p['attributes']; P=g.acc(a['POSITION']).astype(float); I=g.acc(p['indices']).reshape(-1,3).astype(int)
        N=g.acc(a['NORMAL']); C=g.acc(a['COLOR_0']) if 'COLOR_0' in a else None; UV=g.acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else None
        if 'JOINTS_0' in a:
            j=g.acc(a['JOINTS_0'],False).astype(int); w=g.acc(a['WEIGHTS_0']).astype(float); w/=w.sum(1,keepdims=True)
            M=np.einsum('vi,vijk->vjk',w,(JW@ibm)[j]); Pw=np.einsum('vij,vj->vi',M,np.c_[P,np.ones(len(P))])[:,:3]
        else: j=w=None; Pw=P*1.157+[0,.621,.2387]
        key='%s_%d'%(m['name'].replace(' ','_'),pi); out[key+'_v']=Pw; out[key+'_f']=I; out[key+'_n']=N
        if C is not None: out[key+'_c']=C
        if UV is not None: out[key+'_uv']=UV
        if j is not None: out[key+'_j']=j; out[key+'_w']=w
        print(key,len(Pw),len(I),Pw.min(0).round(3),Pw.max(0).round(3))
out['joints']=np.array(J); out['JW']=JW
np.savez(f'{WORK}/orig.npz',**out)
