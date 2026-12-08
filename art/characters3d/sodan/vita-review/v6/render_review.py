"""Diagnostic CPU rasterization of GLB assets, not an engine or Blender screenshot.
Uses the existing HONRO V3 raster algorithm (recipe/fit.py) as a reference;
standalone rendering with alpha MASK cutoff and texture wrapping. No external textures.
"""
from pathlib import Path
import sys,io
import numpy as np
from PIL import Image,ImageDraw
from scipy.spatial.transform import Rotation,Slerp
from functools import lru_cache
from numba import njit
from retexture_v6 import load,read,viewbytes
@njit(cache=True)
def raster(img,depth,V,norm,uv,col,tri,tex,factor,cutoff,flip,repeat,light):
 H,W=depth.shape;th,tw,_=tex.shape
 for k in range(len(tri)):
  a,b,c=tri[k];x0,y0,z0=V[a];x1,y1,z1=V[b];x2,y2,z2=V[c];den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
  if abs(den)<1e-10:continue
  loX=max(0,int(np.floor(min(x0,x1,x2))));hiX=min(W-1,int(np.ceil(max(x0,x1,x2))));loY=max(0,int(np.floor(min(y0,y1,y2))));hiY=min(H-1,int(np.ceil(max(y0,y1,y2))))
  for y in range(loY,hiY+1):
   for x in range(loX,hiX+1):
    u=((y1-y2)*(x+.5-x2)+(x2-x1)*(y+.5-y2))/den;v=((y2-y0)*(x+.5-x2)+(x0-x2)*(y+.5-y2))/den;w=1-u-v
    if min(u,v,w)<-1e-6:continue
    z=u*z0+v*z1+w*z2
    if z<depth[y,x]-1e-7:continue
    st=u*uv[a]+v*uv[b]+w*uv[c];tx=st[0];ty=st[1];tx=tx%1 if repeat[0] else tx;ty=ty%1 if repeat[1] else ty;tx=min(tw-1,max(0,int(tx*tw)));ty=min(th-1,max(0,int(ty*th)));t=tex[ty,tx]
    if cutoff>0 and t[3]<cutoff:continue
    n=u*norm[a]+v*norm[b]+w*norm[c];n=n/max(np.sqrt((n*n).sum()),1e-6);lam=np.dot(n,light);lam=abs(lam) if flip else max(0,lam);shade=.55+.50*lam;clr=u*col[a]+v*col[b]+w*col[c]
    for j in range(3):
     s=t[j];linear=s/12.92 if s<=.04045 else ((s+.055)/1.055)**2.4;val=min(1,max(0,linear*factor[j]*clr[j]*shade));img[y,x,j]=int((12.92*val if val<=.0031308 else 1.055*val**(1/2.4)-.055)*255+.5)
    depth[y,x]=z

def get_model(path):
 d,b=load(path);ps=d['meshes'][0]['primitives'];P=[read(d,b,p['attributes']['POSITION']) for p in ps];N=[read(d,b,p['attributes']['NORMAL']) for p in ps];F=[read(d,b,p['indices'],False).reshape(-1,3) for p in ps];UV=[read(d,b,p['attributes']['TEXCOORD_0']) for p in ps];J=[read(d,b,p['attributes']['JOINTS_0'],False).astype(int) for p in ps];W=[read(d,b,p['attributes']['WEIGHTS_0']) for p in ps];C=[read(d,b,p['attributes']['COLOR_0'])[:,:3] if 'COLOR_0'in p['attributes'] else np.ones_like(P[i]) for i,p in enumerate(ps)];ib=read(d,b,d['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);joints=d['skins'][0]['joints'];parents={j:i for i,n in enumerate(d['nodes']) for j in n.get('children',[])}
 def local(n):
  if 'matrix'in n:return np.array(n['matrix']).reshape(4,4).T
  m=np.eye(4);m[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
 def posed(pose):
  import copy
  nodes=copy.deepcopy(d['nodes'])
  if pose:
   an=next(a for a in d['animations'] if a['name']==pose[0]);time=pose[1]
   for c in an['channels']:
    tar=c['target'];sm=an['samplers'][c['sampler']];ts=read(d,b,sm['input']).ravel();val=read(d,b,sm['output']);t=np.clip(time,ts[0],ts[-1]);j=max(0,min(len(ts)-2,np.searchsorted(ts,t,side='right')-1));f=(t-ts[j])/max(1e-9,ts[j+1]-ts[j]) if len(ts)>1 else 0
    if len(ts)==1:q=val[0]
    elif sm.get('interpolation')=='STEP':q=val[j if t<ts[-1] else -1]
    elif tar['path']=='rotation':q=Slerp([0,1],Rotation.from_quat(val[j:j+2]))([f]).as_quat()[0]
    else:q=val[j]*(1-f)+val[j+1]*f
    nodes[tar['node']][tar['path']]=q.tolist()
  @lru_cache(None)
  def glob(i):return glob(parents[i])@local(nodes[i]) if i in parents else local(nodes[i])
  m=np.array([glob(j)@ib[i] for i,j in enumerate(joints)]);pp=[];nn=[]
  for p,n,j,w in zip(P,N,J,W):
   mat=(m[j]*w[:,:,None,None]).sum(1);pp.append(np.einsum('nij,nj->ni',mat[:,:3,:3],p)+mat[:,:3,3]);q=np.einsum('nij,nj->ni',mat[:,:3,:3],n);nn.append(q/np.maximum(np.linalg.norm(q,axis=1)[:,None],1e-9))
  return pp,nn
 mat=[]
 for p in ps:
  m=d['materials'][p['material']];s=m['pbrMetallicRoughness'];fac=np.asarray(s.get('baseColorFactor',[1,1,1,1]),float);cutoff=m.get('alphaCutoff',.5) if m.get('alphaMode')=='MASK' else (.35 if m.get('alphaMode')=='BLEND' else 0);repeat=np.zeros(2,dtype=np.bool_)
  if 'baseColorTexture'in s:
   t=d['textures'][s['baseColorTexture']['index']];im=d['images'][t['source']];tex=np.asarray(Image.open(io.BytesIO(viewbytes(d,b,im['bufferView']))).convert('RGBA')).astype(np.float32)/255;sam=d['samplers'][t['sampler']];repeat=np.array([sam.get('wrapS',10497)==10497,sam.get('wrapT',10497)==10497])
  else:tex=np.ones((1,1,4),np.float32)
  mat.append((tex,fac,cutoff,m.get('doubleSided',False),repeat))
 def render(ang,body=False,pose=None,w=400,h=460):
  p,n=posed(pose);a=np.deg2rad(ang);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);light=np.array([-.35,.55,.76]);light/=np.linalg.norm(light);center=np.array([0,.79,.05]) if body else np.array([0,1.46,.045]);scale=h/(1.80 if body else .40);im=np.full((h,w,3),[32,34,39],np.uint8);dep=np.full((h,w),-1e9)
  for i,(v,no,tri) in enumerate(zip(p,n,F)):
   q=(v-center)@R.T;q[:,0]=q[:,0]*scale+w/2;q[:,1]=-q[:,1]*scale+h/2;tex,fac,cutoff,double,repeat=mat[i];raster(im,dep,q,no@R.T,UV[i],C[i],tri,tex,fac,cutoff,double,repeat,light)
  return Image.fromarray(im)
 return render

def sheet(ims,labs,path,cols):
 w,h=ims[0].size;rows=(len(ims)+cols-1)//cols;im=Image.new('RGB',(w*cols,(h+26)*rows),(22,24,28));dr=ImageDraw.Draw(im)
 for i,(p,l) in enumerate(zip(ims,labs)):x=i%cols*w;y=i//cols*(h+26);im.paste(p,(x,y+26));dr.text((x+10,y+7),l,fill=(235,235,235))
 im.save(path,quality=93)
if __name__=='__main__':
 out=Path(sys.argv[2]).parent;models=[get_model(x) for x in sys.argv[1:3]];sheet([r(a) for r in models for a in [0,40,90]],[f'V{v} / {a} deg' for v in [5,6] for a in [0,40,90]],out/'local-face-comparison.jpg',3);r=models[1];sheet([r(a,True,('Idle',.3),w=320,h=520) for a in [0,40,90,180]],[f'V6 / Idle / {a} deg' for a in [0,40,90,180]],out/'v6-body.jpg',4);sheet([r(25,True,(a,t),w=320,h=520) for a,t in [('Idle',1.),('BellRite',.5),('Spirit',.5)]],[f'V6 / {a}' for a in ['Idle','BellRite','Spirit']],out/'v6-poses.jpg',3);sheet([r(a) for a in [0,40,90]],[f'V6 / {a} deg' for a in [0,40,90]],out/'v6-face.jpg',3)
