"""Seolo R2 -> R4 restrained facial shape and expression. No AI imagery baked in."""
import argparse, hashlib, json, struct
from pathlib import Path
import numpy as np
from PIL import Image
import io
from scipy.spatial import cKDTree

def sha(b):return hashlib.sha256(b).hexdigest()
def smooth(x):
 x=np.clip(x,0,1);return x*x*(3-2*x)
def gauss(x,s):return np.exp(-(x/s)**2)
def norm(x):return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-12)

def load(p):
 b=Path(p).read_bytes();n=struct.unpack_from('<I',b,12)[0];return b,json.loads(b[20:20+n]),bytearray(b[28+n:])

def run(source, output, strength=1.):
 src,g,buf=load(source);assert sha(src)=='a6b5f73deb82d9e5f120ef4b3335f2b8061db459b9bf4c9a9522a4ebb8a1b414'
 saved=bytes(buf);p=g['meshes'][2]['primitives'][3];A=p['attributes']; changed=[]
 def acc(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];return np.ndarray((a['count'],c),dt,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize))
 def record(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];assert v.get('byteStride') is None;changed.append((v.get('byteOffset',0),v['byteLength']))
 pos=acc(A['POSITION']); n=acc(A['NORMAL']); col=acc(A['COLOR_0']); uv=acc(A['TEXCOORD_0']);F=acc(p['indices']).reshape(-1,3).astype(int)
 T=np.array([[1.1570430994033813,0,0,.00001683831214904785],[0,1.1570430597994832,-3.960390214804821e-8,.6209568623911419],[0,3.960389806768806e-8,1.1570431790087687,.23867818529878132],[0,0,0,1]])
 P=pos.astype(float)@T[:3,:3].T+T[:3,3];P0=P.copy();N0=norm(n.astype(float)@np.linalg.inv(T[:3,:3]));C0=col.copy()
 # Pixel coordinates of the actual fixed 512px orthographic R2 review, +Z front.
 x=P[:,0]*1280; y=(1.63-P[:,1])*1280+256; z=P[:,2]; a=np.abs(x)
 # Front gate prevents any change to the rear cranium. Neck boundary protected exactly.
 front=smooth((z-.035)/.045); protect=smooth((P[:,1]-1.481)/.028)
 dx=np.zeros(len(P));dy=dx.copy();dz=dx.copy()
 # Expression: brow inner ends lower, outer ends slightly up; mild brow ridge tension.
 brow=gauss(y-257,12)*gauss(a-27,28)*smooth(a/10)
 dy+=(2.0*np.exp(-((a-15)/17)**2)+0.3*np.exp(-((a-48)/15)**2))*brow
 dx+=-np.sign(x)*0.4*gauss(a-20,16)*gauss(y-256,12)
 dz+=.00035*gauss(a-16,17)*gauss(y-260,11)
 # Glabella tension is a broad low-amplitude ridge, not deep wrinkles.
 dz+=.00010*gauss(x,8)*gauss(y-260,15)
 dz-=.00004*(gauss(x-5,2.8)+gauss(x+5,2.8))*gauss(y-251,10)
 # Focused eye aperture: slant outer corner up, inner down, lid aperture reduced.
 eyeCenter=278.5
 eye=gauss(a-37,26)*gauss(y-eyeCenter,15)*smooth((a-10)/9)
 dy+=eye*(-.10*(y-eyeCenter)+.25*np.clip((35-a)/23,-1,1))
 dz+=.0002*gauss(a-35,23)*gauss(y-286,8)
 # Mouth: undo upturned commissures and smile-cheek lift, flatten and de-emphasize lip volume.
 mouth=gauss(y-359,15)*gauss(a-18,33)
 corner=gauss(a-31,11)*gauss(y-357,11)
 dy+=3.3*corner+0.05*gauss(x,13)*gauss(y-359,10)
 dx+=np.sign(x)*-0.4*corner
 dy-=.20*(y-359)*gauss(x,35)*gauss(y-359,11)
 dz-=.0018*gauss(x,28)*gauss(y-358,12)
 # Preserve high cheekbone, reduce soft cheeks, define mandibular angle and longer chin.
 cheek=gauss(y-327,37)*gauss(a-59,28)
 dx-=np.sign(x)*3.1*cheek
 dz-=.0015*gauss(a-49,21)*gauss(y-344,28)
 jaw=gauss(y-379,21)*gauss(a-49,20)
 dx-=np.sign(x)*3.6*jaw
 dy+=.3*jaw
 chin=gauss(y-394,19)*gauss(x,36)
 dy+=4.8*chin
 dz+=.0013*gauss(y-392,16)*gauss(x,30)
 dx-=np.sign(x)*2.0*gauss(a-18,15)*gauss(y-397,14)
 # More defined nose bridge, less rounded alae and tip, no wholesale nose replacement.
 dx-=np.sign(x)*3.2*gauss(a-13,10)*gauss(y-325,14)
 dz+=.0011*gauss(x,8)*gauss(y-300,25)
 dz-=.0020*gauss(x,17)*gauss(y-329,10)
 # Apply smooth displacement, anchored in observed front surface and above original neck.
 gate=front*protect*strength
 P+=np.c_[dx/1280,-dy/1280,dz]*gate[:,None]
 side=smooth((z+.025)/.08)*protect*strength
 P[:,0]-=np.sign(x)*.0028*gauss(a-65,26)*gauss(y-365,31)*side
 # Recompute change in area-weighted normals on welded UV duplicate vertices.
 _,weld=np.unique(np.round(P0,6),axis=0,return_inverse=True)
 def area_norm(V):
  f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);s=np.zeros((weld.max()+1,3));
  for k in range(3):np.add.at(s,weld[F[:,k]],f)
  return norm(s[weld]),f
 a0,fn0=area_norm(P0);a1,fn1=area_norm(P);N=norm(N0+(a1-a0));
 # Local skin color adjustment; UV and the original CC0 textures remain unchanged.
 mat=g['materials'][p['material']];im=g['images'][g['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['source']];bv=g['bufferViews'][im['bufferView']];tex=np.array(Image.open(io.BytesIO(bytes(buf[bv['byteOffset']:bv['byteOffset']+bv['byteLength']]))).convert('RGB'))/255.;h,w=tex.shape[:2];rgb=tex[np.clip((uv[:,1]*(h-1)).astype(int),0,h-1),np.clip((uv[:,0]*(w-1)).astype(int),0,w-1)]
 red=smooth((rgb[:,0]-rgb[:,1]-.03)/.24)
 lipmask=gauss(x,34)*gauss(y-358,11)*red*front*strength
 lidmask=gauss(a-37,25)*gauss(y-279,10)*red*front*strength
 # Reduce rosy makeup-like color and increase focused dark eye/brow contrast subtly.
 factor=np.ones_like(C0);noseRed=gauss(x,22)*gauss(y-325,18)*red*front*strength
 factor[:,0]-=.20*lipmask+.22*lidmask+.16*noseRed;factor[:,1]+=.06*lipmask+.08*lidmask+.06*noseRed;factor[:,2]+=.03*lipmask+.05*lidmask+.04*noseRed
 dark=1-smooth((rgb.mean(1)-.10)/.29);browcol=dark*gauss(a-31,29)*gauss(y-258,10)*front;irismask=dark*gauss(a-36,13)*gauss(y-278,8)*front
 factor*=1-strength*(.15*browcol+.10*irismask)[:,None]
 C=np.clip(C0*factor,0,1)
 # Do not rewrite unaffected vertices or other arrays.
 moved=np.linalg.norm(P-P0,axis=1)>1e-8;normalChanged=np.linalg.norm(N-N0,axis=1)>1e-7;colored=np.max(np.abs(C-C0),axis=1)>1e-7
 pos[moved]=((P[moved]-T[:3,3])@np.linalg.inv(T[:3,:3]).T).astype('f4');n[normalChanged]=norm(N[normalChanged]@T[:3,:3]).astype('f4');col[colored]=C[colored].astype('f4')
 for k in ('POSITION','NORMAL','COLOR_0'):record(A[k])
 g['accessors'][A['POSITION']]['min']=pos.min(0).tolist();g['accessors'][A['POSITION']]['max']=pos.max(0).tolist()
 # Basic geometry diagnostics: local deformation, triangle orientation and area.
 s0=np.linalg.norm(fn0,axis=1);s1=np.linalg.norm(fn1,axis=1);affected=np.any(moved[F],axis=1)&(s0>1e-10);ratios=s1[affected]/s0[affected];dots=(fn0[affected]*fn1[affected]).sum(1)/(s0[affected]*np.maximum(s1[affected],1e-20));assert np.all(np.isfinite(pos));assert np.all(np.isfinite(n));assert np.all(np.isfinite(col));assert np.count_nonzero(dots<0)==0, f'normal reversals: {(dots<0).sum()}'
 protected=bytearray(buf)
 for off,length in changed:protected[off:off+length]=saved[off:off+length]
 assert protected==saved
 g['asset'].setdefault('extras',{})['honroReview']='Seolo donor R4 — restrained facial shape, review only';g['materials'][p['material']]['name']='Seolo donor skin | review R4'
 j=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*((-len(j))%4);blob=struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(buf),len(j),0x4e4f534a)+j+struct.pack('<II',len(buf),0x004e4942)+buf
 Path(output).write_bytes(blob)
 report=dict(reviewOnly=True,sourceSHA256=sha(src),sha256=sha(blob),strength=strength,bytes=len(blob),vertices=len(P),positionChanged=int(moved.sum()),normalChanged=int(normalChanged.sum()),colorChanged=int(colored.sum()),maxDisplacementMm=float(np.linalg.norm(P-P0,axis=1).max()*1000),affectedTriangles=int(affected.sum()),normalReversals=int((dots<0).sum()),minAreaRatio=float(ratios.min()),neckBoundaryMaxMm=float(np.linalg.norm((P-P0)[P0[:,1]<1.478],axis=1).max()*1000),protectedBinaryIdentical=True,animations=len(g['animations']),joints=len(g['skins'][0]['joints']))
 Path(output).with_suffix('.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('output');p.add_argument('--strength',type=float,default=1);a=p.parse_args();run(a.source,a.output,a.strength)
