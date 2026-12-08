from pathlib import Path
import numpy as np, struct, json, hashlib
root=Path(__file__).parent

def load(path):
 p=path.read_bytes(); magic,version,size=struct.unpack_from('<4sII',p);assert magic==b'glTF' and version==2 and size==len(p)
 n,typ=struct.unpack_from('<I4s',p,12);assert typ==b'JSON'; d=json.loads(p[20:20+n]);bl,bt=struct.unpack_from('<I4s',p,20+n);assert bt==b'BIN\0'; b=p[28+n:];assert len(b)==bl==d['buffers'][0]['byteLength'];return d,b

def read(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];t=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; stride=v.get('byteStride',n*t.itemsize); off=v.get('byteOffset',0)+a.get('byteOffset',0); assert off+(a['count']-1)*stride+n*t.itemsize<=v.get('byteOffset',0)+v['byteLength'];return np.ndarray((a['count'],n),dtype=t,buffer=b,offset=off,strides=(stride,t.itemsize))
src=root/'sodan-vita-fit-v4.glb'
if not src.exists():src=root.parent/'sodan-vita-fit-v4.glb'
out=root/'v5'; old,ob=load(src);new,nb=load(out/'sodan-vita-fit-v5.glb')
assert old['nodes']==new['nodes'];assert old['skins'][0]['joints']==new['skins'][0]['joints'];assert len(old['animations'])==len(new['animations'])==52
assert read(old,ob,old['skins'][0]['inverseBindMatrices']).tobytes()==read(new,nb,new['skins'][0]['inverseBindMatrices']).tobytes()
count=0
for a,c in zip(old['animations'],new['animations']):
 assert a['name']==c['name'] and a['channels']==c['channels'] and len(a['samplers'])==len(c['samplers'])
 for s,t in zip(a['samplers'],c['samplers']):
  assert s.get('interpolation','LINEAR')==t.get('interpolation','LINEAR')
  for k in ['input','output']:
   x=read(old,ob,s[k]);y=read(new,nb,t[k]);assert x.shape==y.shape and x.dtype==y.dtype and x.tobytes()==y.tobytes();count+=1
err=0;triangles=0;verts=0;deg=[]
for k,p in enumerate(new['meshes'][0]['primitives']):
 a=p['attributes'];v=read(new,nb,a['POSITION']);i=read(new,nb,p['indices']);j=read(new,nb,a['JOINTS_0']);w=read(new,nb,a['WEIGHTS_0']);wa=new['accessors'][a['WEIGHTS_0']];w=w/np.iinfo(w.dtype).max if wa.get('normalized') else w;assert i.max()<len(v) and j.max()<len(new['skins'][0]['joints']);assert np.isfinite(v).all() and np.isfinite(w).all() and (w>=0).all();err=max(err,float(np.max(np.abs(w.sum(1)-1))));assert np.isfinite(read(new,nb,a['NORMAL'])).all();triangles+=i.size//3;verts+=len(v);p3=v[i.reshape(-1,3)];deg.append(int((np.linalg.norm(np.cross(p3[:,1]-p3[:,0],p3[:,2]-p3[:,0]),axis=1)<1e-10).sum()))
assert err<.015
# unchanged original geometry streams for mouth, ears, neck, hair
for k in [1,9,10,12,13]:
 for a,b in [(old['meshes'][0]['primitives'][k],new['meshes'][0]['primitives'][k])]:
  for attr in a['attributes']:
   assert read(old,ob,a['attributes'][attr]).tobytes()==read(new,nb,b['attributes'][attr]).tobytes()
# exact preservation of all embedded textures
for a,c in zip(old['images'],new['images']):
 x=old['bufferViews'][a['bufferView']];y=new['bufferViews'][c['bufferView']];assert ob[x.get('byteOffset',0):x.get('byteOffset',0)+x['byteLength']]==nb[y.get('byteOffset',0):y.get('byteOffset',0)+y['byteLength']]
def measure(doc,buf,k):
 a=doc['meshes'][0]['primitives'][k]['attributes'];p=read(doc,buf,a['POSITION']);l=p[p[:,0]<0];r=p[p[:,0]>0];return {'left_right_center_separation_bind':float(r[:,0].mean()-l[:,0].mean()),'mean_width_bind':float((np.ptp(l[:,0])+np.ptp(r[:,0]))/2),'mean_height_bind':float((np.ptp(l[:,1])+np.ptp(r[:,1]))/2)}
r={'status':'PASS: structural checks only','source_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'sha256':hashlib.sha256((out/'sodan-vita-fit-v5.glb').read_bytes()).hexdigest(),'animations':len(new['animations']),'animation_sampler_arrays_exactly_identical':count,'joint_count':len(new['skins'][0]['joints']),'all_nodes_including_sockets_and_transforms_identical':True,'inverse_bind_matrices_identical':True,'mouth_ears_neck_hair_attributes_identical':True,'all_textures_identical':True,'triangles':triangles,'vertex_records':verts,'degenerate_triangles_by_primitive':deg,'max_skin_weight_sum_error':err,'eye_white_geometry_v4':measure(old,ob,2),'eye_white_geometry_v5':measure(new,nb,2),'iris_geometry_v4':measure(old,ob,6),'iris_geometry_v5':measure(new,nb,6),'brow_geometry_v4':measure(old,ob,5),'brow_geometry_v5':measure(new,nb,5),'not_verified':['Blender import','HONRO runtime / HPX','all-motion garment intersections','art approval','complete anatomical body under clothes']};(out/'validation.json').write_text(json.dumps(r,indent=2));print(json.dumps(r,indent=2))
