#!/usr/bin/env python3
"""HONRO Sodan V6: independently authored procedural materials for the CC0 donor shape.
No external texture, pixel, mask, traced artwork, VRoid Studio or network access is used.
Source GLB is used only for existing geometry, UVs, rig, animations and verification hashes.
Dependencies: numpy, scipy, Pillow. python retexture_v6.py INPUT.glb OUTPUT.glb
"""
from pathlib import Path
import argparse, copy, hashlib, io, json, struct
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter1d

CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
SZ={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
EXPECTED='b18960696c7658ca089bfbb95091e336fb89235486171f058a13fd3f3c5d1ef1'
def sha(b): return hashlib.sha256(b).hexdigest()
def load(p):
 raw=Path(p).read_bytes(); magic,ver,n=struct.unpack_from('<4sII',raw)
 assert (magic,ver,n)==(b'glTF',2,len(raw))
 l,k=struct.unpack_from('<I4s',raw,12); assert k==b'JSON'
 d=json.loads(raw[20:20+l]);bl,bt=struct.unpack_from('<I4s',raw,20+l);assert bt==b'BIN\0';b=raw[28+l:];assert len(b)==bl==d['buffers'][0]['byteLength']
 return d,b

def read(d,b,i,normalize=True):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);n=SZ[a['type']];stride=v.get('byteStride',n*t.itemsize);off=v.get('byteOffset',0)+a.get('byteOffset',0)
 assert off+(a['count']-1)*stride+n*t.itemsize<=v.get('byteOffset',0)+v['byteLength']
 x=np.ndarray((a['count'],n),dtype=t,buffer=b,offset=off,strides=(stride,t.itemsize)).copy()
 if normalize and a.get('normalized'):
  return np.maximum(-1,x.astype(float)/np.iinfo(t).max)
 return x

def viewbytes(d,b,i):
 v=d['bufferViews'][i];o=v.get('byteOffset',0);return b[o:o+v['byteLength']]
def ga(x,c,s):return np.exp(-((x-c)/s)**2)
def smooth(x,a,b):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def grid(w,h):return np.meshgrid((np.arange(w)+.5)/w,(np.arange(h)+.5)/h)
def rgba(rgb,a):
 rgb=np.asarray(rgb);a=np.broadcast_to(a,rgb.shape[:2]);return np.uint8(np.clip(np.concatenate([rgb,a[...,None]],axis=-1)*255+.5,0,255))
def solid(w,h,c):return np.broadcast_to(np.array(c,dtype=float)/255,(h,w,3)).copy()
def png(array):
 o=io.BytesIO();Image.fromarray(array).save(o,format='PNG',compress_level=9);return o.getvalue()

class Surface:
 def __init__(self,d,b):
  self.ps=d['meshes'][0]['primitives'];self.P=[read(d,b,p['attributes']['POSITION']) for p in self.ps];self.U=[read(d,b,p['attributes']['TEXCOORD_0']) for p in self.ps];self.F=[read(d,b,p['indices'],False).reshape(-1,3) for p in self.ps]
 def bake(self,indices,w,h):
  """UV triangle raster of existing 3-D position, not original texture pixels."""
  values=np.zeros((h,w,3),np.float32);mask=np.zeros((h,w),bool)
  for i in indices:
   uv=self.U[i]*[w,h];p=self.P[i]
   for tri in self.F[i]:
    a,c,e=uv[tri];lo=np.maximum(np.floor(np.min([a,c,e],0)-.5).astype(int),0);hi=np.minimum(np.ceil(np.max([a,c,e],0)-.5).astype(int),[w-1,h-1]);
    if np.any(hi<lo):continue
    X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5);den=(c[1]-e[1])*(a[0]-e[0])+(e[0]-c[0])*(a[1]-e[1]);
    if abs(den)<1e-10:continue
    s=((c[1]-e[1])*(X-e[0])+(e[0]-c[0])*(Y-e[1]))/den;t=((e[1]-a[1])*(X-e[0])+(a[0]-e[0])*(Y-e[1]))/den;r=1-s-t;hit=(s>=-1e-6)&(t>=-1e-6)&(r>=-1e-6);sl=np.s_[lo[1]:hi[1]+1,lo[0]:hi[0]+1];values[sl][hit]=(s[...,None]*p[tri[0]]+t[...,None]*p[tri[1]]+r[...,None]*p[tri[2]])[hit];mask[sl]|=hit
  assert mask.any()
  # Extend generated colors across UV island borders to avoid mipmap seams.
  _,near=distance_transform_edt(~mask,return_indices=True);return values[near[0],near[1]],mask

# Muted warm skin; procedural regional pigments in bind-space, not photographed or copied.
SKIN=np.array([202,170,151],float)/255

def skin(surface):
 w=h=1024;p,_=surface.bake([8,9,11],w,h);x,y,z=np.moveaxis(p,-1,0);ax=np.abs(x)
 front=smooth(z,.045,.095);cheek=ga(ax,.058,.026)*ga(y,.852,.024)*front;nose=ga(x,0,.015)*ga(y,.857,.016)*front;eye=ga(ax,.034,.028)*ga(y,.893,.010)*front
 ear=smooth(ax,.065,.098)*ga(y,.864,.030)*(1-front);jaw=ga(y,.793,.020)*front;fore=ga(y,.96,.04)*front
 pigment=np.zeros_like(p)+SKIN
 pigment+=cheek[...,None]*np.array([.018,-.022,-.030]);pigment+=nose[...,None]*np.array([.014,-.023,-.028]);pigment+=eye[...,None]*np.array([-.034,-.047,-.049]);pigment+=ear[...,None]*np.array([.035,-.032,-.045]);pigment+=fore[...,None]*np.array([.018,.021,.020]);pigment-=jaw[...,None]*.014
 # Subtle, shape-aware lip pigment. Geometry and existing aperture determine the mouth line.
 lipx=smooth(ax,.028,.020);upper=lipx*ga(y,.818+.0009*ga(ax,.008,.006),.0024)*smooth(z,.085,.105);lower=lipx*ga(y,.8145,.0028)*smooth(z,.085,.105);seam=lipx*ga(y,.817,.00085)*smooth(z,.085,.105)
 pigment+=upper[...,None]*np.array([-.045,-.104,-.099]);pigment+=lower[...,None]*np.array([.006,-.060,-.055]);pigment+=seam[...,None]*np.array([-.054,-.077,-.076])
 # Small deterministic analytic fine-grain variation (no source image sampling).
 u,v=grid(w,h);grain=(np.sin(u*1231+v*123.1)*np.sin(v*1021-u*31.7))*.0019;pigment+=grain[...,None]
 return rgba(pigment,1)

def mouth():
 w=h=512;u,v=grid(w,h);rgb=solid(w,h,[100,49,52]);
 # Four independent UV islands: upper/lower teeth, tongue, oral cavity. Deliberately muted.
 teeth=(u<.49)&(v<.50);shade=.94+.06*np.cos(v*40);rgb[teeth]=np.array([220,210,196])/255*shade[teeth,None]
 tongue=(u>=.50)&(v<.50);t=ga(u,.75,.20)*ga(v,.27,.21);rgb[tongue]=(np.array([112,52,55])/255+ t[...,None]*np.array([.16,.08,.075]))[tongue]
 cavity=v>=.50;rgb[cavity]=(np.array([77,35,40])/255+ga(v,.84,.23)[...,None]*np.array([.10,.05,.05]))[cavity]
 return rgba(rgb,1)

def sclera(surface):
 w,h=768,384;p,_=surface.bake([2],w,h);x,y,z=np.moveaxis(p,-1,0);ax=np.abs(x);rgb=solid(w,h,[244,239,230]);edge=ga(ax,.020,.006)+ga(ax,.049,.005);upper=ga(y,.891,.0045);rgb-=upper[...,None]*np.array([.070,.067,.058]);rgb+=edge[...,None]*np.array([-.012,-.042,-.042]);return rgba(rgb,1)

# Curve independently defined using eye mesh rim landmarks, with restrained tapered liner.
def eye_curve(x):
 return np.interp(x,[.016,.020,.0248,.03099,.0381,.0436,.0461,.0476,.053,.060],[.8820,.8834,.8858,.8883,.8901,.8905,.8901,.8893,.8914,.8943])
def eyeliner(surface):
 w,h=1024,256;p,_=surface.bake([3],w,h);x,y,z=np.moveaxis(p,-1,0);ax=np.abs(x);yu=eye_curve(ax);t=smooth(ax,.018,.024)*(1-smooth(ax,.053,.060));th=(.00075+.00100*ga(ax,.041,.016))*t
 a=(1-smooth(np.abs(y-yu-.00035),th*.75+.00005,th+.00045))*t
 low=np.interp(ax,[.020,.0244,.0307,.0336,.0366,.0423,.047],[.881,.8774,.8763,.8762,.8767,.8806,.887]);al=(1-smooth(np.abs(y-low),.00013,.00058))*.42*smooth(ax,.034,.042)*(1-smooth(ax,.046,.048))
 return rgba(solid(w,h,[57,38,32]),np.maximum(a,al))

def lashes(surface):
 w,h=1024,256;p,_=surface.bake([4],w,h);x,y,z=np.moveaxis(p,-1,0);ax=np.abs(x);a=np.zeros((h,w));
 # Three short tapered outer lashes; no exaggerated anime eyeliner wings.
 for k in range(3):
  x0=.0395+.0042*k;y0=eye_curve(x0)+.00015;dx=.0040+.00045*k;dy=.0027-.00025*k;vx=ax-x0;vy=y-y0;t=np.clip((vx*dx+vy*dy)/(dx*dx+dy*dy),0,1);dist=np.sqrt((vx-t*dx)**2+(vy-t*dy)**2);a=np.maximum(a,(1-smooth(dist,.00013,.00066*(1-t)+.00017))*(1-smooth(t,.65,1)))
 return rgba(solid(w,h,[47,32,28]),a*.88)

def brows(surface):
 w,h=1024,256;p,_=surface.bake([5],w,h);x,y,z=np.moveaxis(p,-1,0);ax=np.abs(x);t=np.clip((ax-.017)/.047,0,1);line=.9038+.0064*np.sin(np.pi*t*.88)+.0010*t;th=(.00178+.00030*np.sin(np.pi*t))*(1-.77*t**2);ends=smooth(ax,.015,.021)*(1-smooth(ax,.061,.065));a=(1-smooth(np.abs(y-line),th*.70,th+.00035))*ends
 strand=.86+.14*np.sin(ax*3800+y*1700+np.sin(y*1800)*.4);rgb=solid(w,h,[57,39,33])*(.92+.08*strand[...,None]);return rgba(rgb,a*strand)

def iris():
 w,h=1024,512;u,v=grid(w,h);cx=np.where(u<.5,.25,.75);X=(u-cx)/.154;Y=(v-.4925)/.322;r=np.hypot(X,Y);ang=np.arctan2(Y,X);a=1-smooth(r,.985,1.025)
 # Hazel-brown radial stromal pattern, dark limbal ring and pupil.
 fil=(np.sin(ang*39+5*r)+.48*np.sin(ang*73-17*r)+.28*np.sin(ang*121+22*r))/1.76
 base=np.array([77,48,31])/255;rgb=solid(w,h,[77,48,31]);light=ga(r,.60,.27)*(.75+.20*np.cos(ang-1.3));rgb+=light[...,None]*np.array([.145,.105,.056]);rgb+=fil[...,None]*.036*ga(r,.65,.30)[...,None];rim=smooth(r,.78,1.0);rgb=rgb*(1-rim[...,None])+(np.array([30,22,20])/255)*rim[...,None];pupil=1-smooth(r,.43,.48);rgb=rgb*(1-pupil[...,None])+np.array([19,15,14])/255*pupil[...,None];rgb*=1-.23*ga(Y,-.78,.42)[...,None]
 xx=X*np.where(u<.5,-1,1);spark=.90*(1-smooth(np.hypot((xx+.24)/.13,(Y+.29)/.11),.62,1.07));rgb=rgb*(1-spark[...,None])+spark[...,None]*np.array([.96,.93,.87]);return rgba(rgb,a)

def catchlight():
 w,h=1024,512;u,v=grid(w,h);cx=np.where(u<.5,.25,.75);X=(u-cx)/.154;Y=(v-.4925)/.322
 # Both eyes share the same world-space lighting direction; UV islands are mirrored.
 xx=X*np.where(u<.5,-1,1);a=.0*(1-smooth(np.hypot((xx+.26)/.115,(Y+.35)/.092),.62,1.06));a+=.43*(1-smooth(np.hypot((xx-.25)/.057,(Y-.20)/.052),.55,1.02));return rgba(solid(w,h,[244,232,215]),np.clip(a,0,1))

def hair():
 w,h=1024,512;u,v=grid(w,h);rng=np.random.default_rng(1209);a=gaussian_filter1d(rng.normal(size=w),.7,mode='wrap');a/=a.std();c=gaussian_filter1d(rng.normal(size=w),8,mode='wrap');c/=c.std();ix=((u+.0018*np.sin(v*2*np.pi)*np.sin(u*6*np.pi))*w).astype(int)%w;val=34+3.2*a[ix]+2.5*c[ix]+1.1*np.sin(2*np.pi*v+10*np.pi*u);return np.uint8(np.clip(np.stack([val*1.02,val*.94,val*.86],-1)+.5,0,255))

NAMES=['oral surfaces','sclera','eyeliner','lashes','brows','brown iris','catchlight','face skin','directional hair']
def build(input_path,output_path):
 input_path=Path(input_path);output_path=Path(output_path);assert sha(input_path.read_bytes())==EXPECTED,'exact V5 source required';d,b=load(input_path);assert len(d['images'])==9 and len(d['materials'])==12;assert len(d['meshes'][0]['primitives'])==14
 source=Surface(d,b);arrays=[mouth(),sclera(source),eyeliner(source),lashes(source),brows(source),iris(),catchlight(),skin(source),hair()];raws=[png(a) for a in arrays];out=copy.deepcopy(d)
 # Keep geometry and animation buffer views only; explicitly drop every old image and unused view.
 old_img_views={i['bufferView'] for i in d['images']};used=sorted({a['bufferView'] for a in d['accessors']});assert not (set(used)&old_img_views);assert all('sparse' not in a for a in d['accessors']);buf=bytearray();views=[]
 def append(raw,proto=None):
  buf.extend(b'\0'*((-len(buf))%4));v=copy.deepcopy(proto or {});v.update(buffer=0,byteOffset=len(buf),byteLength=len(raw));buf.extend(raw);views.append(v);return len(views)-1
 mv={v:append(viewbytes(d,b,v),d['bufferViews'][v]) for v in used}
 for a in out['accessors']:a['bufferView']=mv[a['bufferView']]
 out['images']=[{'name':'HONRO original | '+name,'bufferView':append(raw),'mimeType':'image/png'} for name,raw in zip(NAMES,raws)]
 for i,m in enumerate(out['materials']):
  if 1<=i<=8:
   m['name']='HONRO original | '+NAMES[i-1];m['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,1]
  elif i in [9,10]:
   m['name']='HONRO | neck skin' if i==9 else 'HONRO | anatomical closure';linear=np.where(SKIN<=.04045,SKIN/12.92,((SKIN+.055)/1.055)**2.4);m['pbrMetallicRoughness']['baseColorFactor']=[*linear.tolist(),1]
  elif i==11:m['name']='HONRO original | '+NAMES[8]
 out['materials'][3]['alphaMode']='MASK';out['materials'][3]['alphaCutoff']=.28;out['materials'][4]['alphaMode']='MASK';out['materials'][4]['alphaCutoff']=.28;out['materials'][5]['alphaMode']='MASK';out['materials'][5]['alphaCutoff']=.35
 out['materials'][7]['alphaMode']='MASK';out['materials'][7]['alphaCutoff']=.35
 out['materials'][6]['pbrMetallicRoughness']['roughnessFactor']=.50;out['materials'][2]['pbrMetallicRoughness']['roughnessFactor']=.60
 out['asset']['generator']='HONRO Sodan V6 original procedural materials';out['meshes'][0]['name']='Sodan V6 | CC0 Vita shape, original HONRO materials'
 out['bufferViews']=views;buf.extend(b'\0'*((-len(buf))%4));out['buffers']=[{'byteLength':len(buf)}];meta=json.dumps(out,separators=(',',':')).encode();meta+=b' '*((-len(meta))%4);output_path.parent.mkdir(parents=True,exist_ok=True);output_path.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(meta)+len(buf))+struct.pack('<I4s',len(meta),b'JSON')+meta+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
 # Reopen the exported binary, prove all accessors and structural contracts unchanged.
 q,c=load(output_path);assert d['nodes']==q['nodes'] and d['skins']==q['skins'] and d['animations']==q['animations'];assert d['meshes'][0]['primitives']==q['meshes'][0]['primitives'];assert len(d['accessors'])==len(q['accessors']);assert all(np.array_equal(read(d,b,i,False),read(q,c,i,False)) for i in range(len(d['accessors'])))
 old_png=[viewbytes(d,b,v) for v in old_img_views];assert all(x not in c for x in old_png);assert len({sha(x) for x in raws})==9;assert all(viewbytes(q,c,m['bufferView'])==x for m,x in zip(q['images'],raws));assert set(v['bufferView'] for v in q['accessors'])|set(v['bufferView'] for v in q['images'])==set(range(len(q['bufferViews'])))
 report={'status':'PASS: texture replacement and structural preservation only','source_sha256':sha(input_path.read_bytes()),'output_sha256':sha(output_path.read_bytes()),'output_bytes':output_path.stat().st_size,'old_images_removed':len(old_png),'new_images_generated':len(raws),'old_image_payloads_absent_from_bin':True,'unused_buffer_views_removed':True,'all_accessor_values_identical':len(q['accessors']),'nodes_skins_animations_identical':True,'animations':len(q['animations']),'joints':len(q['skins'][0]['joints']),'triangles':sum(len(f) for f in source.F),'new_images':[{'name':name,'sha256':sha(raw),'bytes':len(raw)} for name,raw in zip(NAMES,raws)],'retained_geometry':'V5, including CC0 Vita donor mesh/UV; not a from-scratch geometry replacement','not_verified':['user art approval','Blender import','HONRO runtime / HPX','pre-existing garment intersections']}
 (output_path.parent/'validation.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2));return report
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('input');p.add_argument('output');a=p.parse_args();build(a.input,a.output)
