import numpy as np,json,struct,io
from PIL import Image
from scipy.spatial.transform import Rotation
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from pathlib import Path
from functools import lru_cache
p=Path(__file__).with_name('sodan-vita-fit-v3.glb').read_bytes(); l=struct.unpack_from('<I',p,12)[0];d=json.loads(p[20:20+l]);b=bytearray(p[28+l:]);ct={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};sz={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def read(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];t=np.dtype(ct[a['componentType']]);n=sz[a['type']];r=np.ndarray((a['count'],n),dtype=t,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',n*t.itemsize),t.itemsize)).copy();return r/np.iinfo(t).max if a.get('normalized') else r
ps=d['meshes'][0]['primitives']; P=[read(p['attributes']['POSITION']).astype(float) for p in ps];N=[read(p['attributes']['NORMAL']).astype(float) for p in ps];F=[read(p['indices']).reshape(-1,3).astype(int) for p in ps];UV=[read(p['attributes']['TEXCOORD_0']).astype(float) for p in ps];C=[read(p['attributes']['COLOR_0'])[:,:3].astype(float) if 'COLOR_0' in p['attributes'] else np.ones_like(P[j]) for j,p in enumerate(ps)];J=[read(p['attributes']['JOINTS_0']).astype(int) for p in ps];W=[read(p['attributes']['WEIGHTS_0']).astype(float) for p in ps]
jn=[d['nodes'][i]['name'] for i in d['skins'][0]['joints']]
def components(p,f):
 # exact connectivity plus spatially duplicated seams
 _,inv=np.unique(np.round(p,5),axis=0,return_inverse=True);v=inv[f];a=v.ravel();bb=v[:,[1,2,0]].ravel();n,labels=connected_components(coo_matrix((np.ones(len(a)),(a,bb)),shape=(inv.max()+1,)*2),directed=False);return [np.flatnonzero(labels[inv]==i) for i in range(n)]
if __name__=='__main__':
 for i,(p,f) in enumerate(zip(P,F)):
  print('PRIM',i,len(p),len(f),d['materials'][ps[i]['material']]['name'],p.min(0).round(4),p.max(0).round(4))
  if i in (0,13):
   for a in sorted(components(p,f),key=lambda a:a.min()):
    j=J[i][a];w=W[i][a];wt=np.bincount(j.ravel(),weights=w.ravel(),minlength=len(jn));print('  ',a.min(),len(a),p[a].min(0).round(4),p[a].max(0).round(4),[(jn[k],round(wt[k]/len(a),2)) for k in np.argsort(wt)[-3:][::-1]],'col',C[i][a].mean(0).round(2))
