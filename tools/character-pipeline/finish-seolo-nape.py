"""Seolo R6: shorten cap and remove inherited nape pigment and embossed seam.
Input is the exact HCE user-baked shipping GLB; no front-face edits.
"""
import sys,json,struct,hashlib,io
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
from PIL import Image
def smooth(x,a,b):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def norm(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def sha(b):return hashlib.sha256(b).hexdigest()
S=1.1570430994033813;T=np.array([.00001683831214904785,.6209568623911419,.23867818529878132])
def run(source,output):
 src=Path(source).read_bytes();n=struct.unpack_from('<I',src,12)[0];g=json.loads(src[20:20+n]);buf=bytearray(src[28+n:]);old=bytes(buf);allowed=[];replacements={}
 def acc(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];return np.ndarray((a['count'],c),dt,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize))
 def read(i):return acc(i).astype(float)
 def write(i,v,bounds=False):
  a=g['accessors'][i];bv=g['bufferViews'][a['bufferView']];r=acc(i);assert r.dtype==np.dtype('<f4') and not bv.get('byteStride');r[:]=v.astype('<f4');allowed.append((bv.get('byteOffset',0),bv['byteLength']))
  if bounds:a.update(min=r.min(0).tolist(),max=r.max(0).tolist())
 def texture(t):
  i=g['textures'][t]['source'];bv=g['bufferViews'][g['images'][i]['bufferView']];return np.asarray(Image.open(io.BytesIO(bytes(buf[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]))).convert('RGB')).copy()
 def replace_texture(t,pix,name):
  i=g['textures'][t]['source'];im=io.BytesIO();Image.fromarray(pix).save(im,format='PNG',optimize=True);replacements[g['images'][i]['bufferView']]=im.getvalue();g['images'][i].update(name=name,mimeType='image/png')
 def tri(P,F):return np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
 def normal_delta(P,Q,N,F):
  f0=tri(P,F);f1=tri(Q,F);m=np.linalg.norm(f0,axis=1)>1e-10;ratio=np.linalg.norm(f1[m],axis=1)/np.linalg.norm(f0[m],axis=1);dot=np.sum(f0[m]*f1[m],axis=1);assert np.all(dot>0) and ratio.min()>.1,(int((dot<=0).sum()),ratio.min())
  _,w=np.unique(np.round(P,6),axis=0,return_inverse=True)
  def accum(f):
   out=np.zeros((w.max()+1,3))
   for k in range(3):np.add.at(out,w[F[:,k]],f)
   return norm(out[w])
  return norm(N+accum(f1)-accum(f0)),float(ratio.min())
 prims=g['meshes'][2]['primitives'];hp=prims[1];fp=prims[3];ha=hp['attributes'];fa=fp['attributes'];H=read(ha['POSITION'])*S+T;P=read(fa['POSITION'])*S+T;HN=read(ha['NORMAL']);PN=read(fa['NORMAL']);HF=acc(hp['indices']).reshape(-1,3).astype(int);F=acc(fp['indices']).reshape(-1,3).astype(int);UV=read(fa['TEXCOORD_0']);assert len(H)==8653 and len(P)==10518
 # Resample the original 32 x 120 scalp grid along its own curved surface.
 nt,nr=120,32;theta=np.arange(nt)*2*np.pi/nt;a=np.abs((theta+np.pi)%(2*np.pi)-np.pi);rear=smooth(a,1.83,2.58);edge=1.594+.013*(1-rear)+.004*np.sin(theta)**2+.0012*np.sin(7*theta+.3)**2
 Q=H.copy();grid=H[:nt*nr].reshape(nr,nt,3);s=np.linspace(0,1,nr)
 for k in range(nt):
  line=grid[:,k];cut=np.interp(edge[k],line[::-1,1],s[::-1]);cut=1-rear[k]*(1-cut);q=s-(1-cut)*s**2
  Q[:nt*nr].reshape(nr,nt,3)[:,k]=np.stack([np.interp(q,s,line[:,j]) for j in range(3)],1)
 hn,hr=normal_delta(H,Q,HN,HF);moved=np.linalg.norm(Q-H,axis=1)>1e-9
 newpos=read(ha['POSITION']);newpos[moved]=(Q[moved]-T)/S;newn=HN.copy();nm=np.linalg.norm(hn-HN,axis=1)>1e-6;newn[nm]=hn[nm];write(ha['POSITION'],newpos,True);write(ha['NORMAL'],newn)
 mat=g['materials'][fp['material']];t=mat['pbrMetallicRoughness']['baseColorTexture']['index'];pix=texture(t);h,w=pix.shape[:2]
 rgb=pix[np.clip(np.rint(UV[:,1]*(h-1)).astype(int),0,h-1),np.clip(np.rint(UV[:,0]*(w-1)).astype(int),0,w-1)].astype(float)
 x,y,z=P.T;clean=(y>1.48)&(y<1.583)&(z<-.018)&(np.abs(x)<.069)&(rgb[:,0]>199)&(rgb[:,1]>150)&(rgb[:,0]-rgb[:,2]>27);assert clean.sum()>40
 ref=P[clean];colors=rgb[clean];tree=cKDTree(ref)
 def mask_for(pp):
  xx,yy,zz=np.moveaxis(pp,-1,0);aa=np.abs(np.arctan2(xx,zz+.002));rear=smooth(aa,1.78,2.48)*smooth(-zz,.014,.038);line=1.600+.013*(1-smooth(aa,1.83,2.58))+.004*np.sin(aa)**2;return rear*(1-smooth(yy,line-.0015,line+.0025))*smooth(yy,1.485,1.505)
 def patch(image,normal=False):
  hh,ww=image.shape[:2];out=image.copy();weight=np.zeros((hh,ww),np.float32);UVpx=UV*np.array([ww-1,hh-1])
  for f in F:
   xyz=P[f]
   if xyz[:,2].min()>-.012 or xyz[:,1].min()>1.621 or xyz[:,1].max()<1.484:continue
   a,b,c=UVpx[f];lo=np.maximum(np.floor(np.min([a,b,c],0)).astype(int),0);hi=np.minimum(np.ceil(np.max([a,b,c],0)).astype(int),[ww-1,hh-1]);d=b-a;e=c-a;det=d[0]*e[1]-d[1]*e[0]
   if np.any(hi<lo) or abs(det)<1e-9:continue
   yy,xx=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1];dx=xx-a[0];dy=yy-a[1];r=(dx*e[1]-dy*e[0])/det;s=(d[0]*dy-d[1]*dx)/det;u=1-r-s;ok=(u>=-1e-6)&(r>=-1e-6)&(s>=-1e-6);pts=u[...,None]*xyz[0]+r[...,None]*xyz[1]+s[...,None]*xyz[2];blend=mask_for(pts)
   sel=ok&(blend>weight[yy,xx])&(blend>.001)
   if not np.any(sel):continue
   pos=pts[sel];alpha=blend[sel,None];iy,ix=yy[sel],xx[sel]
   if normal:target=np.broadcast_to([128,128,255],(len(pos),3))
   else:
    dist,idx=tree.query(pos,k=9);coef=1/np.maximum(dist,.003)**2;coef/=coef.sum(1,keepdims=True);target=np.sum(colors[idx]*coef[...,None],axis=1)
   out[iy,ix]=np.clip(np.rint((1-alpha)*image[iy,ix]+alpha*target),0,255).astype('u1');weight[iy,ix]=blend[sel]
  dist,nn=distance_transform_edt(weight<=.001,return_indices=True);pad=(dist>0)&(dist<=2.25)&(weight[tuple(nn)]>.08);out[pad]=out[tuple(nn[:,pad])];return out,int(np.any(out!=image,2).sum())
 out,changed=patch(pix);assert 1000<changed<h*w*.20,changed
 normal=texture(mat['normalTexture']['index']);nout,nchanged=patch(normal,True)
 # Smooth the inherited embossed hair border, preserve the rear silhouette.
 def design(xx,yy):
  a=xx/.05;b=(yy-1.56)/.075
  return np.stack([np.ones_like(a),b,b*b,b**3,b**4,a*a,a*a*b,a*a*b*b,a**4,a**4*b],-1)
 fit=(z<-.035)&(np.abs(x)<.057)&(y>1.48)&(y<1.635)
 X=design(x[fit],y[fit]);target=z[fit];weights=np.ones(len(target))
 for _ in range(5):
  coeff=np.linalg.lstsq(X*weights[:,None],target*weights,rcond=None)[0];err=target-X@coeff;weights=1/np.sqrt(1+(err/.0015)**2)
 def surface(xx,yy):return design(xx,yy)@coeff
 W=mask_for(P)*smooth(-z,.026,.044)*(1-smooth(abs(x),.047,.066));D=np.zeros_like(P);D[:,2]=np.clip(surface(x,y)-z,-.006,.006)*W
 strength=1.
 while True:
  P2=P+D*strength
  try:pn,pr=normal_delta(P,P2,PN,F);break
  except AssertionError:
   strength*=.65
   if strength<.015:raise
 mask=np.linalg.norm(D,axis=1)>1e-8;pos=read(fa['POSITION']);pos[mask]=(P2[mask]-T)/S
 eps=.0001;gx=(surface(x+eps,y)-surface(x-eps,y))/(2*eps);gy=(surface(x,y+eps)-surface(x,y-eps))/(2*eps);analytic=norm(np.c_[gx,gy,-np.ones(len(x))]);blend=W[:,None]*.90;nn=PN.copy();normalmask=(W>1e-9)|(np.linalg.norm(pn-PN,axis=1)>1e-6);nn[normalmask]=norm(pn*(1-blend)+analytic*blend)[normalmask];write(fa['POSITION'],pos,True);write(fa['NORMAL'],nn)
 check=bytearray(buf)
 for off,k in allowed:check[off:off+k]=old[off:off+k]
 assert bytes(check)==old
 replace_texture(t,out,'Seolo shortened nape skin albedo');replace_texture(mat['normalTexture']['index'],nout,'Seolo shortened nape skin normal')
 # Compact replacement images in place; all other buffer views preserve exact bytes.
 packed=bytearray()
 for i,v in enumerate(g['bufferViews']):
  assert v['buffer']==0 and not v.get('extensions',{}).get('EXT_meshopt_compression')
  raw=replacements.get(i,bytes(buf[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]))
  packed+=b'\0'*((-len(packed))%4);v['byteOffset']=len(packed);v['byteLength']=len(raw);packed+=raw
 packed+=b'\0'*((-len(packed))%4)
 g['asset'].setdefault('extras',{})['honroReview']='Seolo R6 user default + shortened natural nape';g['buffers'][0]['byteLength']=len(packed);j=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*((-len(j))%4);blob=struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(packed),len(j),0x4e4f534a)+j+struct.pack('<II',len(packed),0x004e4942)+packed;Path(output).write_bytes(blob)
 report={'sha256':sha(blob),'sourceSHA256':sha(src),'rearCapCenterBeforeM':float(H[31*120+60,1]),'rearCapCenterAfterM':float(Q[31*120+60,1]),'capMovedVertices':int(moved.sum()),'skinMovedVertices':int(mask.sum()),'diffusePixelsChanged':changed,'normalPixelsChanged':nchanged,'minHairTriangleAreaRatio':hr,'minSkinTriangleAreaRatio':pr,'skinSmoothStrength':strength,'protectedBinaryIdentical':True};Path(output).with_suffix('.json').write_text(json.dumps(report,indent=2));print(report)
if __name__=='__main__':run(*sys.argv[1:])
