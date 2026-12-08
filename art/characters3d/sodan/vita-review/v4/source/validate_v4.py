from pathlib import Path
import numpy as np, struct, json, hashlib
root=Path(__file__).parent

def load(path):
 p=path.read_bytes(); magic,version,size=struct.unpack_from('<4sII',p);assert magic==b'glTF' and version==2 and size==len(p)
 n,typ=struct.unpack_from('<I4s',p,12);assert typ==b'JSON'; d=json.loads(p[20:20+n]);bl,bt=struct.unpack_from('<I4s',p,20+n);assert bt==b'BIN\0'; b=p[28+n:];assert len(b)==bl==d['buffers'][0]['byteLength'];return d,b

def read(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];t=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; stride=v.get('byteStride',n*t.itemsize); off=v.get('byteOffset',0)+a.get('byteOffset',0); assert off+(a['count']-1)*stride+n*t.itemsize<=v.get('byteOffset',0)+v['byteLength'];return np.ndarray((a['count'],n),dtype=t,buffer=b,offset=off,strides=(stride,t.itemsize))
old,ob=load(root/'sodan-vita-fit-v3.glb');new,nb=load(root/'v4'/'sodan-vita-fit-v4.glb')
assert [n.get('name') for n in old['nodes']]==[n.get('name') for n in new['nodes']];assert [n.get('children',[]) for n in old['nodes']]==[n.get('children',[]) for n in new['nodes']];assert old['skins'][0]['joints']==new['skins'][0]['joints'];assert len(old['animations'])==len(new['animations'])
count=0
for a,c in zip(old['animations'],new['animations']):
 assert a['name']==c['name'] and a['channels']==c['channels'] and len(a['samplers'])==len(c['samplers'])
 for s,t in zip(a['samplers'],c['samplers']):
  assert s.get('interpolation','LINEAR')==t.get('interpolation','LINEAR')
  for k in ['input','output']:
   x=read(old,ob,s[k]);y=read(new,nb,t[k]);assert x.shape==y.shape and x.dtype==y.dtype and x.tobytes()==y.tobytes();count+=1
err=0;triangles=0;verts=0
for p in new['meshes'][0]['primitives']:
 a=p['attributes'];v=read(new,nb,a['POSITION']);i=read(new,nb,p['indices']);j=read(new,nb,a['JOINTS_0']);w=read(new,nb,a['WEIGHTS_0']);wa=new['accessors'][a['WEIGHTS_0']];w=w/np.iinfo(w.dtype).max if wa.get('normalized') else w;assert i.max()<len(v) and j.max()<len(new['skins'][0]['joints']);assert np.isfinite(v).all() and np.isfinite(w).all() and (w>=0).all();err=max(err,float(np.max(np.abs(w.sum(1)-1))));assert np.isfinite(read(new,nb,a['NORMAL'])).all();triangles+=i.size//3;verts+=len(v)
assert err<.015
r={'status':'PASS: structural checks only','animations':len(new['animations']),'animation_sampler_arrays_exactly_identical':count,'joint_count':len(new['skins'][0]['joints']),'node_names_and_hierarchy_preserved':True,'triangles':triangles,'vertex_records':verts,'max_skin_weight_sum_error':err,'sha256':hashlib.sha256((root/'v4'/'sodan-vita-fit-v4.glb').read_bytes()).hexdigest(),'not_verified':['Blender import','HONRO runtime / HPX','all motion poses','mesh intersections in all poses','art approval']};(root/'v4'/'validation.json').write_text(json.dumps(r,indent=2));print(r)
