import numpy as np,json,struct
from pathlib import Path
class GLB:
 def __init__(self,path):
  self.src=Path(path).read_bytes();l=struct.unpack_from('<I',self.src,12)[0];self.g=json.loads(self.src[20:20+l]);self.b=bytearray(self.src[28+l:])
 def raw(self,i):
  a=self.g['accessors'][i];v=self.g['bufferViews'][a['bufferView']];dt=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];return np.ndarray((a['count'],c),dt,buffer=self.b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize))
 def read(self,i):
  a=self.raw(i).astype(float);d=self.g['accessors'][i];return np.maximum(a/np.iinfo(self.raw(i).dtype).max,-1.) if d.get('normalized') else a
 def prim(self,m,i):return self.g['meshes'][m]['primitives'][i]
S=1.1570430994033813;T=np.array([.00001683831214904785,.6209568623911419,.23867818529878132]);
