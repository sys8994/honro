"""R4 neck axis, continuous skin/hair geometry and head pivot correction.
Run after tune_face_r4.py, with the original HCE part map available.
"""
import argparse,hashlib,json,struct
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.sparse import coo_matrix

def sha(b):return hashlib.sha256(b).hexdigest()
def norm(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def smooth(t):t=np.clip(t,0,1);return t*t*(3-2*t)
def deriv(t):return 6*np.clip(t,0,1)*(1-np.clip(t,0,1))
def matrices(g):
 parents={k:i for i,n in enumerate(g['nodes']) for k in n.get('children',[])}; cache={}
 def rec(i):
  if i in cache:return cache[i]
  n=g['nodes'][i];m=np.eye(4)
  if 'matrix' in n:m=np.array(n['matrix']).reshape(4,4).T
  else:m[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0])
  cache[i]=rec(parents[i])@m if i in parents else m
  return cache[i]
 return [rec(i) for i in range(len(g['nodes']))]

def run(source,parts,output,shift=.024):
 src=Path(source).read_bytes();n=struct.unpack_from('<I',src,12)[0];g=json.loads(src[20:20+n]);buf=bytearray(src[28+n:]);old=bytes(buf);allowed=[]
 assert g['asset']['extras']['honroReview'].startswith('Seolo donor R4')
 def acc(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];return np.ndarray((a['count'],c),dt,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize))
 def read(i):
  v=acc(i);return np.maximum(v.astype(float)/np.iinfo(v.dtype).max,-1.) if g['accessors'][i].get('normalized') else v.astype(float)
 def write(i,values,ids=None,bounds=False):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];raw=acc(i);v2=np.rint(np.clip(values,-1,1)*np.iinfo(raw.dtype).max).astype(raw.dtype) if a.get('normalized') else values.astype(raw.dtype)
  if ids is None:ids=np.arange(len(raw))
  raw[ids]=v2[ids];allowed.append((v.get('byteOffset',0),v['byteLength']))
  if bounds:a['min']=raw.min(0).tolist();a['max']=raw.max(0).tolist()
 M=matrices(g);skin=g['skins'][0];ibidx=skin['inverseBindMatrices'];ib=read(ibidx).reshape(-1,4,4).transpose(0,2,1);T=M[skin['joints'][0]]@ib[0];A=T[:3,:3];Ai=np.linalg.inv(A);t0=T[:3,3]
 # Author a continuous neck centerline displacement; keep shoulder and collar root fixed.
 # A broad low-amplitude width change removes the cylindrical, over-thick upper neck.
 def field(P):
  y=P[:,1];u=(y-1.433)/.107;v=(y-1.478)/.036
  w=smooth(u);dw=deriv(u)/.107
  # neck-only taper, fades before the chin/head. Same map for both sides of seams.
  taper=.047*np.exp(-v*v)*(1-smooth((y-1.515)/.025));taper*=smooth((y-1.429)/.025)
  # derivative computed directly from the scalar map to ensure matching normals.
  def k(yy):return 1-.047*np.exp(-((yy-1.478)/.036)**2)*(1-smooth((yy-1.515)/.025))*smooth((yy-1.429)/.025)
  scale=1-taper;ds=(k(y+1e-5)-k(y-1e-5))/2e-5
  Q=P.copy();Q[:,0]*=scale;Q[:,2]-=shift*w
  return Q,scale,ds,-shift*dw
 prims=g['meshes'][2]['primitives'];own=np.fromfile(parts,dtype=np.uint8)[95:95+7319];assert len(own)==7319
 records=[];report={};total=0
 for i,p in enumerate(prims):
  at=p['attributes'];P=read(at['POSITION'])@A.T+t0;N=norm(read(at['NORMAL'])@Ai);F=acc(p['indices']).reshape(-1,3).astype(int);ids=np.unique(F)
  if i==0:ids=ids[np.isin(own[ids],[32,38])]
  Q,k,dk,dz=field(P);N2=N.copy();N2[:,0]/=k;N2[:,1]-=dk*P[:,0]*N2[:,0]+dz*N2[:,2];N2=norm(N2)
  mask=np.zeros(len(P),bool);mask[ids]=True;Q[~mask]=P[~mask];N2[~mask]=N[~mask]
  moved=np.linalg.norm(Q-P,axis=1)>1e-8;total+=int(moved.sum())
  f0=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);f1=np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]]);s0=np.linalg.norm(f0,axis=1);s1=np.linalg.norm(f1,axis=1);aff=np.any(moved[F],axis=1)&(s0>1e-10);dot=np.sum(f0[aff]*f1[aff],axis=1)
  assert np.count_nonzero(dot<0)==0,(i,int(np.count_nonzero(dot<0)))
  report[str(i)]={'moved':int(moved.sum()),'maxMm':float(np.linalg.norm(Q-P,axis=1).max()*1e3),'normalReversals':0,'minAreaRatio':float((s1[aff]/s0[aff]).min()) if np.any(aff) else None}
  records.append((at,P,Q,N2,F,ids))
 # Weld the three skin primitives for a common neck shading field, including both cut rings.
 # Only normal arrays change in this seam treatment, not UV or skin weights.
 selected=records[2:5];offs=np.cumsum([0]+[len(r[2]) for r in selected]);P=np.concatenate([r[2] for r in selected]);N=np.concatenate([r[3] for r in selected]);F=np.concatenate([r[4]+offs[i] for i,r in enumerate(selected)]);U,ix=np.unique(np.round(P,5),axis=0,return_inverse=True);cnt=np.bincount(ix);wn=np.zeros((len(U),3));np.add.at(wn,ix,N);wn=norm(wn)
 edges=np.unique(np.sort(np.concatenate([ix[F[:,[0,1]]],ix[F[:,[1,2]]],ix[F[:,[2,0]]]]),axis=1),axis=0);edges=edges[edges[:,0]!=edges[:,1]];r,c=edges.T;rr=np.r_[r,c];cc=np.r_[c,r];dist=np.linalg.norm(U[rr]-U[cc],axis=1);weights=np.exp(-(dist/.012)**2);adj=coo_matrix((weights,(rr,cc)),shape=(len(U),len(U))).tocsr();mass=np.asarray(adj.sum(1)).ravel()
 seam=(1-smooth((np.abs(U[:,1]-1.471)-.006)/.027));seam*=smooth((U[:,1]-1.426)/.018)
 sm=wn.copy()
 for _ in range(5):
  neighbor=norm(adj@sm);valid=mass>1e-10;sm[valid]=norm(sm[valid]*(1-.50*seam[valid,None])+neighbor[valid]*(.50*seam[valid,None]))
 blend=seam[ix,None];Nout=norm(N*(1-blend)+sm[ix]*blend)
 for i,r in enumerate(selected):r[3][:]=Nout[offs[i]:offs[i+1]]
 for i,(at,P,Q,N2,F,ids) in enumerate(records):
  write(at['POSITION'],(Q-t0)@Ai.T,ids,True);write(at['NORMAL'],norm(N2@A),ids)
 # Head pivot follows the new world-space head position, keeping neck base and all animation tracks.
 head=41;parent=42;assert g['nodes'][head]['name']=='head' and g['nodes'][parent]['name']=='neck_01';assert not any(c['target'].get('node')==head and c['target'].get('path')=='translation' for a in g['animations'] for c in a['channels'])
 offset=np.array([0.,0.,-shift]);g['nodes'][head]['translation']=(np.array(g['nodes'][head]['translation'])+np.linalg.solve(M[parent][:3,:3],offset)).tolist();newM=matrices(g)
 newib=ib.copy();affected=[]
 for i,j in enumerate(skin['joints']):
  if np.max(np.abs(newM[j]-M[j]))>1e-9:
   newib[i]=np.linalg.inv(newM[j])@M[j]@ib[i];affected.append(i)
 assert set(affected)=={44,45},affected
 write(ibidx,newib.transpose(0,2,1).reshape(-1,16),np.array(affected))
 bind_error=max(float(np.max(np.abs(newM[j]@newib[i]-M[j]@ib[i]))) for i,j in enumerate(skin['joints']));assert bind_error<1e-7
 protect=bytearray(buf)
 for off,length in allowed:protect[off:off+length]=old[off:off+length]
 assert bytes(protect)==old
 def angle(m):
  q=m[head][:3,3]-m[parent][:3,3];return float(np.rad2deg(np.arctan2(q[2],q[1])))
 g['asset']['extras']['honroReview']='Seolo donor R4 — refined face and corrected head/neck placement, review only'
 j=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*((-len(j))%4);out=struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(buf),len(j),0x4e4f534a)+j+struct.pack('<II',len(buf),0x004e4942)+buf;Path(output).write_bytes(out)
 result={'reviewOnly':True,'sha256':sha(out),'sourceSHA256':sha(src),'bytes':len(out),'headShiftMm':shift*1000,'neckAxisForwardDegreesBefore':angle(M),'neckAxisForwardDegreesAfter':angle(newM),'headAndHairJointInverseBindUpdates':affected,'bindMatrixError':bind_error,'primitives':report,'neckAndHeadMovedVertices':total,'normalReversals':0,'protectedBinaryIdentical':True,'animations':len(g['animations']),'joints':len(skin['joints'])}
 Path(output).with_suffix('.json').write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('parts');p.add_argument('output');p.add_argument('--shift',type=float,default=.024);a=p.parse_args();run(a.source,a.parts,a.output,a.shift)
