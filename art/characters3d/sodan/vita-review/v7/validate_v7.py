from pathlib import Path
import sys,json,hashlib,copy
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'v6'))
from retexture_v6 import load,read,viewbytes,sha

def git_sha(raw):return hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
def validate(src,dst):
 a,b=load(src);d,e=load(dst);raw=Path(dst).read_bytes();orig=Path(src).read_bytes();assert sha(orig)=='3fff8364882b966e9b55aee581f6feda71b6ba25531f665a217a8ba1a9a80172'
 assert a['nodes']==d['nodes'] and a['skins']==d['skins'] and a['animations']==d['animations'] and a['meshes'][0]['primitives']==d['meshes'][0]['primitives'] and a['scenes']==d['scenes'];assert a['bufferViews']==d['bufferViews'] and a['images']==d['images'] and a['textures']==d['textures'] and a['samplers']==d['samplers'];assert len(a['accessors'])==len(d['accessors'])==2973
 ps=d['meshes'][0]['primitives'];allowed={p['attributes'][k] for i,p in enumerate(ps) if i not in (0,12) for k in ('POSITION','NORMAL')};changed=[]
 for i in range(len(d['accessors'])):
  x,y=read(a,b,i,False),read(d,e,i,False)
  if not np.array_equal(x,y):assert i in allowed;changed.append(i)
  else:assert a['accessors'][i]==d['accessors'][i]
  if i in allowed:
   x,y=copy.deepcopy(a['accessors'][i]),copy.deepcopy(d['accessors'][i]);x.pop('min',None);x.pop('max',None);y.pop('min',None);y.pop('max',None);assert x==y
  else:assert a['accessors'][i]==d['accessors'][i]
 for im in d['images']:assert viewbytes(a,b,im['bufferView'])==viewbytes(d,e,im['bufferView'])
 m=copy.deepcopy(a['materials']);m[6]['pbrMetallicRoughness']['baseColorFactor']=[.79,.75,.72,1];assert m==d['materials']
 geom=[];ntri=0
 for i,p in enumerate(ps):
  at=p['attributes'];P=read(a,b,at['POSITION']).astype(float);Q=read(d,e,at['POSITION']).astype(float);N=read(d,e,at['NORMAL']).astype(float);F=read(d,e,p['indices'],False).reshape(-1,3);ntri+=len(F);assert np.isfinite(Q).all() and np.isfinite(N).all() and F.max()<len(Q)
  if i in (0,12):assert np.array_equal(P,Q)
  if i==10:assert np.array_equal(P[P[:,1]<=.774],Q[P[:,1]<=.774])
  assert np.array_equal(read(a,b,at['JOINTS_0'],False),read(d,e,at['JOINTS_0'],False)) and np.array_equal(read(a,b,at['WEIGHTS_0'],False),read(d,e,at['WEIGHTS_0'],False))
  old=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);new=np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]]);oldA=np.linalg.norm(old,axis=1);newA=np.linalg.norm(new,axis=1);nz=oldA>1e-10;dot=(old[nz]*new[nz]).sum(1)/(oldA[nz]*np.maximum(newA[nz],1e-20));flip=int((dot<0).sum());collapsed=int((newA[nz]<oldA[nz]*.1).sum());assert collapsed==0 and flip==0,(i,collapsed,flip)
  delta=np.linalg.norm(Q-P,axis=1);geom.append({'primitive':i,'triangles':len(F),'changed_vertices':int((delta>0).sum()),'max_displacement_bind':float(delta.max()),'new_collapsed_triangles':collapsed,'face_normal_reversal_gt_90deg':flip})
 def bounds(i,doc,buf):return read(doc,buf,ps[i]['attributes']['POSITION']).astype(float)
 def span_eye(P):return (P[P[:,0]>0].max(0)-P[P[:,0]>0].min(0)).tolist()
 f0=bounds(8,a,b);f1=bounds(8,d,e);nmask=(abs(f0[:,0])<.02)&(abs(f0[:,1]-.85)<.016)
 h0=bounds(13,a,b);h1=bounds(13,d,e)
 r={'status':'PASS: structural and local deformation checks; visual candidate only','source_sha256':sha(orig),'output_sha256':sha(raw),'output_git_blob_sha':git_sha(raw),'output_bytes':len(raw),'accessors_total':len(d['accessors']),'accessors_unchanged':len(d['accessors'])-len(changed),'changed_accessors':changed,'primitives_unchanged':len(ps),'triangles':ntri,'animations':len(d['animations']),'joints':len(d['skins'][0]['joints']),'embedded_images_byte_identical':len(d['images']),'nodes_skins_animations_unchanged':True,'skin_weights_and_uv_and_indices_unchanged':True,'body_and_lower_neck_closure_byte_identical':True,'neck_vertices_below_bind_y_0_774_unchanged':True,'mesh_metrics':geom,'measurements_bind_space':{'nose_tip_max_z_v6_v7':[float(f0[nmask,2].max()),float(f1[nmask,2].max())],'right_sclera_extent_xyz_v6_v7':[span_eye(bounds(2,a,b)),span_eye(bounds(2,d,e))],'hair_top_y_v6_v7':[float(h0[:,1].max()),float(h1[:,1].max())],'hair_width_v6_v7':[float(np.ptp(h0[:,0])),float(np.ptp(h1[:,0]))]},'not_verified':['Blender import / source .blend','actual game rendering / HPX','exhaustive intersection or motion tests','user artistic approval','pre-existing clothing issues']};return r
if __name__=='__main__':
 r=validate(*sys.argv[1:3]);Path(sys.argv[2]).with_name('validation-v7.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
