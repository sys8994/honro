import numpy as np, json, struct, copy, os, pathlib, sys
from PIL import Image, ImageDraw, ImageFont
from numba import njit
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
src=pathlib.Path(os.environ.get('HONRO_DONOR_DIR', str(pathlib.Path(__file__).parent/'donor-v2-vita'))); out=pathlib.Path(os.environ.get('HONRO_OUTPUT_DIR', str(pathlib.Path(__file__).parent/'output'))); out.mkdir(parents=True,exist_ok=True)
d=json.loads((src/'sodan-vita-draft.gltf').read_text()); bins=[bytearray((src/b['uri']).read_bytes()) for b in d['buffers']]
ct={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; sz={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def read(i,doc=d,bufs=bins):
 a=doc['accessors'][i];b=doc['bufferViews'][a['bufferView']];t=np.dtype(ct[a['componentType']]);n=sz[a['type']];v=np.ndarray((a['count'],n),dtype=t,buffer=bufs[b['buffer']],offset=b.get('byteOffset',0)+a.get('byteOffset',0),strides=(b.get('byteStride',n*t.itemsize),t.itemsize)).copy();
 if a.get('normalized'): return v.astype(float)/np.iinfo(t).max
 return v
ps=d['meshes'][0]['primitives']; P=[read(p['attributes']['POSITION']).astype(float) for p in ps]; N=[read(p['attributes']['NORMAL']).astype(float) for p in ps]; F=[read(p['indices']).reshape(-1,3).astype(int) for p in ps]; UV=[read(p['attributes']['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in p['attributes'] else np.zeros((len(P[j]),2)) for j,p in enumerate(ps)]; C=[read(p['attributes']['COLOR_0'])[:,:3].astype(float) if 'COLOR_0' in p['attributes'] else np.ones_like(P[j]) for j,p in enumerate(ps)]
# vertex component map for original costume and groom, connectivity including split UV seams
parent=np.arange(len(P[0]));
def root(a):
 while parent[a]!=a: parent[a]=parent[parent[a]];a=parent[a]
 return a
def union(a,b): parent[root(b)]=root(a)
for f in F[0]: union(f[0],f[1]);union(f[1],f[2])
seen={}
for i,p in enumerate(P[0]):
 k=tuple(np.round(p,5));union(i,seen.setdefault(k,i))
comps={}
for i in range(len(parent)): comps.setdefault(root(i),[]).append(i)
comp={min(v):np.array(v) for v in comps.values()}
tex=[];fac=[];alpha=[];double=[]
for p in ps:
 m=d['materials'][p['material']];s=m['pbrMetallicRoughness'];fac.append(s.get('baseColorFactor',[1,1,1,1]));alpha.append(0 if m.get('alphaMode','OPAQUE')=='OPAQUE' else 1);double.append(m.get('doubleSided',False))
 if 'baseColorTexture' in s:
  ti=d['textures'][s['baseColorTexture']['index']]['source']; im=np.array(Image.open(src/d['images'][ti]['uri']).convert('RGBA')).astype(np.float32)/255
 else: im=np.ones((1,1,4),np.float32)
 tex.append(im)
@njit(cache=True)
def raster(img,depth,V,norm,uv,col,tri,tex,factor,alpha,flip,light):
 H,W=depth.shape;th,tw,_=tex.shape
 for k in range(len(tri)):
  a,b,c=tri[k];x0,y0,z0=V[a];x1,y1,z1=V[b];x2,y2,z2=V[c];den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
  if abs(den)<1e-10:continue
  loX=max(0,int(np.floor(min(x0,x1,x2))));hiX=min(W-1,int(np.ceil(max(x0,x1,x2))));loY=max(0,int(np.floor(min(y0,y1,y2))));hiY=min(H-1,int(np.ceil(max(y0,y1,y2))))
  for y in range(loY,hiY+1):
   for x in range(loX,hiX+1):
    u=((y1-y2)*(x+.5-x2)+(x2-x1)*(y+.5-y2))/den; v=((y2-y0)*(x+.5-x2)+(x0-x2)*(y+.5-y2))/den;w=1-u-v
    if min(u,v,w)<-1e-6:continue
    z=u*z0+v*z1+w*z2
    if z<depth[y,x]-1e-7:continue
    st=u*uv[a]+v*uv[b]+w*uv[c];tx=min(tw-1,max(0,int(st[0]*tw)));ty=min(th-1,max(0,int(st[1]*th)));t=tex[ty,tx]
    if alpha and t[3]<.35:continue
    n=u*norm[a]+v*norm[b]+w*norm[c];nl=np.sqrt((n*n).sum());n=n/max(nl,1e-6);lam=np.dot(n,light);lam=abs(lam) if flip else max(0,lam);shade=.55+.50*lam
    clr=u*col[a]+v*col[b]+w*col[c]
    for j in range(3):
     s=t[j];linear=s/12.92 if s<=.04045 else ((s+.055)/1.055)**2.4
     val=min(1,max(0,linear*factor[j]*clr[j]*shade));img[y,x,j]=int((12.92*val if val<=.0031308 else 1.055*val**(1/2.4)-.055)*255+.5)
    depth[y,x]=z

def normals(p,f):
 v=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);n=np.zeros_like(p)
 for i in range(3):np.add.at(n,f[:,i],v)
 return n/np.maximum(1e-12,np.linalg.norm(n,axis=1)[:,None])
def render(PP,NN,FF=F,texx=tex,factors=fac,angles=(0,40,90,180),body=False,W=420,H=420):
 imgs=[]
 for angle in angles:
  a=np.deg2rad(angle);r=np.array([np.cos(a),0,-np.sin(a)]);v=np.array([np.sin(a),0,np.cos(a)]);up=np.array([0,1,0]);R=np.stack((r,up,v));cent=np.array([0,0 if body else .841,0.0 if body else .027]);sc=H/(2.12 if body else .355);img=np.full((H,W,3),[32,34,39],np.uint8);depth=np.full((H,W),-1e9);light=np.array([-.35,.55,.76]);light=light/np.linalg.norm(light)
  for j,(p,n,f) in enumerate(zip(PP,NN,FF)):
   q=(p-cent)@R.T;q[:,0]=q[:,0]*sc+W/2;q[:,1]=-q[:,1]*sc+H/2
   raster(img,depth,q,n@R.T,UV[j],C[j],f,texx[j],np.array(factors[j]),alpha[j],double[j],light)
  imgs.append(Image.fromarray(img))
 return imgs
if __name__=='__main__':
 for i in [0,247,3717,3753,1870,2466,2609,2752,2895,3038,3140]:
  a=P[0][comp[i]];print(i,len(a),a.min(0),a.max(0))
  if i in [0,247,3717,3753]:
   print('high',a[a[:,1]>.64].round(4).tolist())
 print('skin top/bottom');
 for i in [8,9,10,11,12]:print(i,P[i].min(0),P[i].max(0))
 ims=render(P,N);sheet=Image.new('RGB',(420*4,420));
 for i,im in enumerate(ims):sheet.paste(im,(420*i,0))
 sheet.save(out/'original_vita.png')
