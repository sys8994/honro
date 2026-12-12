"""Refine the approved groom only: lower nape 30 mm, tapered sideburns,
and skin-conforming adjustable length endpoints. Preserve face/neck/collar/rig.
"""
import sys,json,struct,hashlib,io,importlib.util
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
from PIL import Image
from seolo_anatomy_glb import GLB,S,T
spec=importlib.util.spec_from_file_location('seolo_neck_anatomy',Path(__file__).with_name('fix-seolo-neck-anatomy.py'))
mod=importlib.util.module_from_spec(spec);sys.modules[spec.name]=mod;spec.loader.exec_module(mod)
ray_surface,triangle_stats,normals_change,norm,smooth=mod.ray_surface,mod.triangle_stats,mod.normals_change,mod.norm,mod.smooth
def sha(b):return hashlib.sha256(b).hexdigest()
def run(source,output):
 gl=GLB(source);g=gl.g;assert sha(gl.src)=='0bbc0111c4187b476502553166a61afecc7a1c3abeb33d389813b2ddff6f3e9c'
 hp=gl.prim(2,1);fp=gl.prim(2,3);ha=hp['attributes'];fa=fp['attributes']
 H=gl.read(ha['POSITION'])*S+T;HN=gl.read(ha['NORMAL']);Fh=gl.raw(hp['indices']).reshape(-1,3).astype('i8')
 P=gl.read(fa['POSITION'])*S+T;F=gl.raw(fp['indices']).reshape(-1,3).astype('i8');UV=gl.read(fa['TEXCOORD_0'])
 assert len(H)==9385 and len(P)==10518
 old=bytes(gl.b);B=H[:3840].reshape(32,120,3)
 th=np.arange(120)*2*np.pi/120;deg=np.abs(np.rad2deg((th+np.pi)%(2*np.pi)-np.pi));rear=smooth(deg,106,149)
 def groom(amount):
  Q=H.copy();G=Q[:3840].reshape(32,120,3)
  # Longer at the centre, blended behind the ear, with irregular fine tips.
  irregular=(.0014*np.sin(19*th)+.0008*np.sin(31*th)+.00065*(np.cos(11*th)+1))*rear
  lowering=(.40+.60*smooth(deg,116,175))*amount*rear+irregular
  for k in range(120):
   if rear[k]<1e-7:continue
   for j in range(12,32):
    v=(j-12)/19;w=smooth(v,0,1);a=B[j,k];y=a[1]-lowering[k]*w
    theta=np.arctan2(a[0],a[2]+.002);r0=np.hypot(a[0],a[2]+.002);s0=ray_surface(P,F,a[1],theta);s1=ray_surface(P,F,y,theta)
    if s0<0 or s1<0:continue
    clearance=r0-s0;blend=smooth(v,.63,1)*rear[k]
    desired=(1-blend)*np.clip(clearance,.00035,.004)+blend*.00025
    target=s1+desired;r=r0+(target-r0)*w*rear[k]
    if v>.8 and rear[k]>.85:r=max(r,s1+.00020)
    G[j,k]=[np.sin(theta)*r,y,np.cos(theta)*r-.002]
  for k in range(6):
   start=8653+122*k;block=H[start:start+122];theta=np.arctan2(block[:,0],block[:,2]+.002);deg0=np.abs(np.rad2deg(theta));w=smooth(deg0,106,149)
   low=(amount-.003+.0025*np.sin(1.7*k+.6))*w
   for i,a in enumerate(block):
    y=a[1]-low[i];t=theta[i];r0=np.hypot(a[0],a[2]+.002);s0=ray_surface(P,F,a[1],t);s1=ray_surface(P,F,y,t)
    if s0<0 or s1<0:continue
    clear=np.clip(r0-s0,-.0010,.00165);r=s1+clear
    Q[start+i]=[np.sin(t)*r,y,np.cos(t)*r-.002]
  return Q
 Q=groom(.030)
 rev,ratio=triangle_stats(H,Q,Fh)
 strength=1.
 while rev or ratio<.12:
  strength*=.75
  if strength<.1:raise ValueError((rev,ratio))
  rev,ratio=triangle_stats(H,H+(Q-H)*strength,Fh)
 Q=H+(Q-H)*strength;N=normals_change(H,Q,HN,Fh)
 moved=np.linalg.norm(Q-H,axis=1)>1e-8;nm=np.linalg.norm(N-HN,axis=1)>1e-6
 allowed=set()
 def store(i,v,mask,bounds=False):
  a=g['accessors'][i];r=gl.raw(i);assert r.dtype==np.dtype('<f4');r[mask]=v[mask].astype('<f4');allowed.add(a['bufferView'])
  if bounds:a.update(min=r.min(0).tolist(),max=r.max(0).tolist())
 store(ha['POSITION'],(Q-T)/S,moved,True);store(ha['NORMAL'],N,nm)
 assert np.array_equal(Q[3840:8653],H[3840:8653])
 # A per-vertex, quantized sparse deformation basis, not a planar stretch.
 # No fixed dark skin pigment below the moving nape border.
 morph=[];endpoint_stats={}
 for label,amount in [('short',.015),('long',.045)]:
  V=groom(amount);NN=normals_change(H,V,HN,Fh)
  for t in np.linspace(0,1,9):
   r,a=triangle_stats(Q,Q+(V-Q)*t,Fh);assert r==0 and a>.1,(label,t,r,a)
  dp=np.rint((V-Q)/S*1e6).astype(int);dn=np.rint((NN-N)*1e4).astype(int)
  rows=np.column_stack([np.arange(len(H)),dp,dn]);rows=rows[np.any(rows[:,1:]!=0,axis=1)]
  morph.append(rows.tolist());endpoint_stats[label]={'centerM':float(V[3780,1]),'vertices':len(rows)}
 hp.setdefault('extras',{})['seoloNapeMorph']={'version':1,'rangeMm':15,'positionUnit':1e-6,'normalUnit':1e-4,'short':morph[0],'long':morph[1]}
 mat=g['materials'][fp['material']];texture=mat['pbrMetallicRoughness']['baseColorTexture']['index']
 def image(t):
  im=g['images'][g['textures'][t]['source']];v=g['bufferViews'][im['bufferView']];o=v['byteOffset'];return np.asarray(Image.open(io.BytesIO(bytes(gl.b[o:o+v['byteLength']]))).convert('RGB')).copy(),im
 pix,_=image(texture);h,w=pix.shape[:2]
 colors=pix[np.clip(np.rint(UV[:,1]*(h-1)).astype(int),0,h-1),np.clip(np.rint(UV[:,0]*(w-1)).astype(int),0,w-1)].astype(float)
 x,y,z=P.T
 clean=(abs(x)>.043)&(abs(x)<.074)&(y>1.55)&(y<1.654)&(z>.025)&(z<.080)&(colors[:,0]>184)&(colors[:,1]>138)&(colors[:,0]-colors[:,1]>14)&(colors[:,0]-colors[:,1]<68)
 refs=P[clean];refcolors=colors[clean];assert len(refs)>80
 tree=cKDTree(refs)
 def fields(pts):
  xx,yy,zz=np.moveaxis(pts,-1,0)
  side=smooth(abs(xx),.047,.055)*smooth(zz,-.019,-.010)*(1-smooth(zz,.076,.086))*smooth(yy,1.561,1.575)*(1-smooth(yy,1.635,1.650))
  edgeZ=np.interp(yy,[1.565,1.583,1.590,1.602,1.615,1.630,1.645],[-.013,-.011,-.007,.000,.009,.025,.050])
  edgeZ+=.0008*np.sin(600*(yy-1.58)+.7*np.sign(xx))
  return side*smooth(zz,edgeZ-.003,edgeZ+.004)
 changes={};stats={}
 def patch(t,normal=False):
  im,info=image(t);hh,ww=im.shape[:2];out=im.copy();weight=np.zeros((hh,ww),np.float32);protect=np.zeros((hh,ww),bool);q=UV*np.array([ww-1,hh-1])
  for f in F:
   xyz=P[f]
   if xyz[:,1].max()<1.565 or xyz[:,1].min()>1.654:continue
   if np.max(abs(xyz[:,0]))<.045 and xyz[:,2].min()>-.035:continue
   a,b,c=q[f];lo=np.maximum(np.floor(np.min([a,b,c],0)).astype(int),0);hi=np.minimum(np.ceil(np.max([a,b,c],0)).astype(int),[ww-1,hh-1]);d=b-a;e=c-a;det=d[0]*e[1]-d[1]*e[0]
   if np.any(hi<lo) or abs(det)<1e-9:continue
   yy,xx=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1];dx=xx-a[0];dy=yy-a[1];r=(dx*e[1]-dy*e[0])/det;s=(d[0]*dy-d[1]*dx)/det;u=1-r-s;ok=(u>=-1e-6)&(r>=-1e-6)&(s>=-1e-6);pts=u[...,None]*xyz[0]+r[...,None]*xyz[1]+s[...,None]*xyz[2]
   strip=fields(pts);px=im[yy,xx].astype(float)
   ear=smooth(abs(pts[...,0]),.075,.081)*(1-smooth(pts[...,2],-.002,.008));strip*=1-ear
   if not normal:strip*=1-smooth(px.mean(2),110,190)
   wgt=strip
   protect[yy[ok&(wgt<.0001)],xx[ok&(wgt<.0001)]]=True
   sel=ok&(wgt>weight[yy,xx])&(wgt>.001)
   if not np.any(sel):continue
   iy,ix=yy[sel],xx[sel];v=im[iy,ix].astype(float);a0=strip[sel,None]
   if normal:
    target=np.broadcast_to([128,128,255],v.shape);new=v*(1-a0*.70)+target*a0*.70
   else:
    pos=pts[sel];dist,near=tree.query(pos,k=8);coef=1/np.maximum(dist,.003)**2;coef/=coef.sum(1,keepdims=True);target=(refcolors[near]*coef[...,None]).sum(1)
    new=v*(1-a0)+target*a0
   out[iy,ix]=np.clip(np.rint(new),0,255).astype('u1');weight[iy,ix]=wgt[sel]
  dist,nn=distance_transform_edt(weight<=.001,return_indices=True);pad=(dist>0)&(dist<=2.5)&~protect&(weight[tuple(nn)]>.18);out[pad]=out[tuple(nn[:,pad])]
  count=int(np.any(out!=im,2).sum());assert count>1000 and count<hh*ww*.20,count
  mem=io.BytesIO();Image.fromarray(out).save(mem,format='PNG',optimize=True);changes[info['bufferView']]=mem.getvalue();stats['normal' if normal else 'albedo']=count
 patch(texture);patch(mat['normalTexture']['index'],True)
 check=bytearray(gl.b)
 for i in allowed:
  v=g['bufferViews'][i];o=v['byteOffset'];n=v['byteLength'];check[o:o+n]=old[o:o+n]
 assert bytes(check)==old
 packed=bytearray()
 for i,v in enumerate(g['bufferViews']):
  assert v['buffer']==0
  o=v['byteOffset'];raw=changes.get(i,bytes(gl.b[o:o+v['byteLength']]))
  packed+=b'\0'*((-len(packed))%4);v['byteOffset']=len(packed);v['byteLength']=len(raw);packed+=raw
 packed+=b'\0'*((-len(packed))%4);g['buffers'][0]['byteLength']=len(packed)
 g['asset']['extras']['honroReview']='Seolo user face and neck retained; lower feathered nape and tapered sideburns'
 j=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*((-len(j))%4);blob=struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(packed),len(j),0x4e4f534a)+j+struct.pack('<II',len(packed),0x004e4942)+packed;Path(output).write_bytes(blob)
 report={'sourceSHA256':sha(gl.src),'sha256':sha(blob),'centerNapeBeforeM':float(H[3780,1]),'centerNapeAfterM':float(Q[3780,1]),'movedHairVertices':int(moved.sum()),'minAreaRatio':ratio,'normalReversals':rev,'strength':strength,'napeMorph':endpoint_stats,'texturePixelsChanged':stats,'facePositionsPreserved':True,'neckAndCollarPreserved':True,'topologyRigClipsPreserved':True}
 Path(output).with_suffix('.json').write_text(json.dumps(report,indent=2));print(report)
if __name__=='__main__':run(*sys.argv[1:])
