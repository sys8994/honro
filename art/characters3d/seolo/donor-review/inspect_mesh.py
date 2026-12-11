import struct,json,numpy as np,pathlib
from PIL import Image
class GLB:
 def __init__(self,p):
  b=pathlib.Path(p).read_bytes();n=struct.unpack_from('<I',b,12)[0];self.g=json.loads(b[20:20+n]);self.bin=b[28+n:]
 def acc(self,i,normalized=True):
  a=self.g['accessors'][i];v=self.g['bufferViews'][a['bufferView']];dt=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];out=np.ndarray((a['count'],c),dt,buffer=self.bin,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize)).copy()
  if a.get('normalized') and normalized:
   info=np.iinfo(dt);out=np.maximum(out.astype(float)/info.max,-1.)
  return out
 def image(self,i):
  import io
  v=self.g['bufferViews'][self.g['images'][i]['bufferView']];return Image.open(io.BytesIO(self.bin[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB')
