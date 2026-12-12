"""R5 -> R6: straight brows, restrained features, cohesive 3D scalp groom.
The CC0 donor UV/skin and R5 body, neck, skeleton and motion remain unchanged
except limited face shape/color and replacement of the hair primitives.
"""
import argparse,hashlib,json,struct,io
from pathlib import Path
import numpy as np
from scipy.spatial import ConvexHull
from scipy.spatial.transform import Rotation
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d
from PIL import Image

def sha(b):return hashlib.sha256(b).hexdigest()
def norm(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def smooth(t):t=np.clip(t,0,1);return t*t*(3-2*t)
def gauss(x,s):return np.exp(-(x/s)**2)
def matrices(g):
 par={c:i for i,n in enumerate(g['nodes']) for c in n.get('children',[])};cache={}
 def rec(i):
  if i in cache:return cache[i]
  n=g['nodes'][i];m=np.eye(4)
  if 'matrix' in n:m=np.array(n['matrix']).reshape(4,4).T
  else:m[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0])
  cache[i]=rec(par[i])@m if i in par else m;return cache[i]
 return [rec(i) for i in range(len(g['nodes']))]
def run(source,output,parts):
 src=Path(source).read_bytes();assert sha(src)=='fea9d27232678481e91d3b483d236d85f2e7ac338028a35f9e688386264add53';l=struct.unpack_from('<I',src,12)[0];g=json.loads(src[20:20+l]);buf=bytearray(src[28+l:]);old=bytes(buf);orig=json.loads(json.dumps(g));allowed=[]
 def raw(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];return np.ndarray((a['count'],c),dt,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize))
 def read(i):
  r=raw(i).copy();return np.maximum(r.astype(float)/np.iinfo(r.dtype).max,-1.) if g['accessors'][i].get('normalized') else r.astype(float)
 def write(i,v,idx=None,bounds=False):
  a=g['accessors'][i];bv=g['bufferViews'][a['bufferView']];r=raw(i);assert r.dtype.kind=='f' and not bv.get('byteStride');r[:]=v.astype(r.dtype) if idx is None else r
  if idx is not None:r[idx]=v[idx].astype(r.dtype)
  allowed.append((bv.get('byteOffset',0),bv['byteLength']))
  if bounds:a.update(min=r.min(0).tolist(),max=r.max(0).tolist())
 def append(a,kind,comp,target=None,bounds=False):
  a=np.ascontiguousarray(a);off=(len(buf)+3)&~3;buf.extend(b'\0'*(off-len(buf)));buf.extend(a.tobytes());bv={'buffer':0,'byteOffset':off,'byteLength':a.nbytes};
  if target:bv['target']=target
  g['bufferViews'].append(bv);ac={'bufferView':len(g['bufferViews'])-1,'componentType':comp,'count':len(a),'type':kind};
  if bounds:ac.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  g['accessors'].append(ac);return len(g['accessors'])-1
 skin=g['skins'][0];T=matrices(g)[skin['joints'][0]]@read(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)[0];A=T[:3,:3];Ai=np.linalg.inv(A);tr=T[:3,3];assert g['nodes'][skin['joints'][44]]['name']=='head'
 prims=g['meshes'][2]['primitives'];face=prims[3];at=face['attributes'];P=read(at['POSITION'])@A.T+tr;P0=P.copy();N0=norm(read(at['NORMAL'])@Ai);C0=read(at['COLOR_0']);UV=read(at['TEXCOORD_0']);F=raw(face['indices']).reshape(-1,3).copy().astype(int)
 # Actual 640px front camera: brow centreline measured from R5 unoccluded skin.
 S=1600.;x=P[:,0]*S+320;y=(1.63-P[:,1])*S+320;a=np.abs(x-320);z=P[:,2]
 knots=np.array([19,25,36,48,60,72,80,87]);srcL=np.array([331,326,322,320,320,322,326,331]);srcR=np.array([331,326,322,319,319,320,323,329]);srcy=np.where(x<320,np.interp(a,knots,srcL),np.interp(a,knots,srcR));dsty=328-.123*(a-25)
 bw=smooth((a-17)/10)*smooth((89-a)/12)*gauss(y-srcy,9.5);dy=(dsty-srcy)*bw
 dx=-np.sign(x-320)*1.8*gauss(a-13,10)*gauss(y-405,16)
 dy+=.9*gauss(a-47,26)*gauss(y-340,6)*smooth((a-18)/10)
 dz=-.0012*gauss(x-320,21)*gauss(y-405,14)+.00065*gauss(x-320,9)*gauss(y-374,24)
 dx-=np.sign(x-320)*1.65*gauss(a-54,26)*gauss(y-470,32)
 dy-=.65*gauss(a-35,9)*gauss(y-456,8)
 gate=smooth((z-.015)/.045)*smooth((P[:,1]-1.49)/.035);D=np.c_[dx/S,-dy/S,dz]*gate[:,None]
 _,weld=np.unique(np.round(P0,6),axis=0,return_inverse=True)
 def an(V):
  fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);n=np.zeros((weld.max()+1,3))
  for k in range(3):np.add.at(n,weld[F[:,k]],fn)
  return norm(n[weld]),fn
 n0,f0=an(P0);area0=np.linalg.norm(f0,axis=1);scale=1.
 while True:
  P=P0+D*scale;n1,f1=an(P);area1=np.linalg.norm(f1,axis=1);af=np.any(np.linalg.norm(P-P0,axis=1)[F]>1e-8,axis=1)&(area0>1e-10);dot=(f0[af]*f1[af]).sum(1);rat=area1[af]/area0[af]
  if np.all(dot>=0) and rat.min()>.22:break
  scale*=.8;assert scale>.2
 N=norm(N0+n1-n0);moved=np.linalg.norm(P-P0,axis=1)>1e-8;nc=np.linalg.norm(N-N0,axis=1)>1e-7
 mat=g['materials'][face['material']];im=g['images'][g['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['source']];bv=g['bufferViews'][im['bufferView']];tex=np.asarray(Image.open(io.BytesIO(bytes(buf[bv['byteOffset']:bv['byteOffset']+bv['byteLength']]))).convert('RGB'))/255.;h,w=tex.shape[:2];rgb=tex[np.clip((UV[:,1]*(h-1)).astype(int),0,h-1),np.clip((UV[:,0]*(w-1)).astype(int),0,w-1)];dark=1-smooth((rgb.mean(1)-.13)/.35);red=smooth((rgb[:,0]-rgb[:,1]-.07)/.25)
 C=C0.copy();brow=dark*bw*gate;C*=1-.12*brow[:,None];warm=(gauss(a-23,12)*gauss(y-348,10)+.45*gauss(x-320,24)*gauss(y-410,15))*red*gate;C[:,0]*=1-.10*warm;C[:,1]*=1+.03*warm;C[:,2]*=1+.025*warm;C=np.clip(C,0,1);cc=np.max(abs(C-C0),1)>1e-7
 write(at['POSITION'],(P-tr)@Ai.T,np.flatnonzero(moved),True);write(at['NORMAL'],norm(N@A),np.flatnonzero(nc));write(at['COLOR_0'],C,np.flatnonzero(cc))
 # 3D scalp envelope derived from the actual donor, not stacked frontal projections.
 center=np.array([0.,1.635,-.002]);pts=P[(P[:,1]>1.56)&(np.abs(P[:,0])<.0755)];planes=ConvexHull(pts).equations;nn=planes[:,:3];rhs=-(nn@center+planes[:,3]);assert rhs.min()>0
 def radius(d):
  z=d@nn.T;return np.min(np.divide(rhs[None,:],z,out=np.full_like(z,np.inf),where=z>1e-9),axis=1)
 def direction(theta,p):return np.c_[np.sin(p)*np.sin(theta),np.cos(p),np.sin(p)*np.cos(theta)]
 def edge(theta):
  a=np.abs((theta+np.pi)%(2*np.pi)-np.pi);return np.interp(a,[0,.35,.72,1.12,1.5,1.9,2.4,np.pi],[1.12,1.19,1.36,1.54,1.47,1.78,2.27,2.43])+.025*np.sin(5*theta+.3)+.018*np.sin(9*theta-1.)
 def cap(theta,p,extra=0):
  d=direction(theta,p);r=radius(d);s=np.clip(p/edge(theta),0,1);phase=theta+(.58*np.sin(theta+.3)+.48)*s*s+.08*np.sin(3*theta)*s
  rib=(.00056*np.cos(22*phase)+.00018*np.cos(54*phase+1.5))*np.sin(np.pi*np.clip(s,.06,.96))
  shell=.0018+.0027*np.sin(np.pi*s)**.7+.0011*np.cos(theta-.3)*np.sin(p);shell*=.44+.56*smooth((1-s)/.15)
  return center+d*(r+shell+rib+extra)[:,None],phase,s
 verts=[];colors=[];faces=[];uvs=[];joints=[]
 def add(v,c,f,uv,joint=44):
  off=sum(map(len,verts));verts.append(np.asarray(v));colors.append(np.asarray(c));faces.append(np.asarray(f,int)+off);uvs.append(np.asarray(uv));joints.extend([joint]*len(v))
 def grid(rows,cols,wrap=True):
  f=[]
  for i in range(rows-1):
   for k in range(cols if wrap else cols-1):
    a=i*cols+k;b=i*cols+(k+1)%cols;c=b+cols;d=a+cols;f.extend([[a,b,d],[b,c,d]])
  return np.array(f,int)
 nt,nr=120,32;theta=np.tile(np.arange(nt)*2*np.pi/nt,nr);s=np.repeat(np.linspace(.018,1,nr),nt);p=s*edge(theta);V,phase,_=cap(theta,p);tone=.89+.12*np.cos(22*phase+.4)+.055*np.cos(54*phase)+.04*np.sin(7*phase);tone*=.94+.06*np.sin(np.pi*s);col=np.array([.015,.014,.0135])[None,:]*tone[:,None];fc=grid(nr,nt)
 pole=V[:nt].mean(0)+[0,.0002,0];V=np.r_[V,pole[None,:]];col=np.r_[col,[[.044,.036,.03]]];uv=np.c_[theta/(2*np.pi),s*.49];uv=np.r_[uv,[[.5,0]]];fc=np.r_[fc,[[len(V)-1,k,(k+1)%nt] for k in range(nt)]];add(V,col,fc,uv)
 # A few flowing, tapered 3D locks and two temple wisps.
 guides=[
  ([(.016,1.719,.024),(-.014,1.717,.049),(-.043,1.696,.060),(-.065,1.668,.055),(-.073,1.631,.034),(-.066,1.602,.043)],.010,.0030),
  ([(.026,1.720,.025),(.001,1.714,.056),(-.028,1.694,.076),(-.047,1.668,.073),(-.052,1.641,.064),(-.055,1.622,.056)],.008,.0025),
  ([(.034,1.714,.035),(.012,1.702,.066),(-.010,1.681,.084),(-.025,1.654,.089),(-.031,1.635,.087)],.0059,.0018),
  ([(.039,1.709,.032),(.022,1.691,.070),(.006,1.674,.085),(-.004,1.652,.087),(-.011,1.632,.085)],.0034,.0012),
  ([(.032,1.716,.030),(.052,1.697,.049),(.064,1.669,.055),(.071,1.642,.047),(.073,1.610,.023)],.010,.0030),
  ([(.043,1.704,.035),(.053,1.677,.065),(.062,1.655,.067),(.067,1.631,.056),(.062,1.605,.050)],.007,.0021),
  ([(.027,1.710,.049),(.032,1.687,.077),(.039,1.666,.083),(.045,1.642,.076),(.049,1.627,.066)],.0049,.0016),
  ([(.018,1.711,.048),(.007,1.683,.085),(.001,1.665,.089),(.008,1.640,.087)],.0022,.0008),
  ([(-.04,1.676,.071),(-.057,1.649,.066),(-.064,1.624,.059),(-.060,1.597,.057)],.0015,.00065),
  ([( .064,1.660,.048),(.076,1.638,.036),(.078,1.612,.023),(.067,1.592,.037)],.0016,.00065),
  ([(-.053,1.678,.043),(-.071,1.655,.028),(-.075,1.625,.020),(-.071,1.605,.023)],.006,.0014),
  ([(.055,1.679,.042),(.070,1.655,.025),(.076,1.626,.018),(.071,1.605,.025)],.006,.0014)]
 def loft(guide,width,thick,k):
  g0=np.array(guide,float);dist=np.r_[0,np.cumsum(np.linalg.norm(np.diff(g0,axis=0),axis=1))];dist/=dist[-1];t=np.linspace(0,1,30);v=CubicSpline(dist,g0,axis=0,bc_type='natural')(t);rad=v-center;d=norm(rad);p=np.arccos(np.clip(d[:,1],-1,1));theta=np.arctan2(d[:,0],d[:,2]);cp,_,_=cap(theta,np.minimum(p,edge(theta)));need=np.where(p<=edge(theta),np.linalg.norm(cp-center,axis=1),radius(d));
  rr=np.maximum(np.linalg.norm(rad,axis=1),need+.0006+thick*.45);rr=gaussian_filter1d(rr,.8);v=center+d*rr[:,None];v[:3]-=d[:3]*np.linspace(.002,0,3)[:,None]
  tangent=norm(np.gradient(v,axis=0));dep=norm(d-(d*tangent).sum(1)[:,None]*tangent);side=norm(np.cross(tangent,dep));dep=norm(np.cross(side,tangent));env=(.30+.70*smooth(t/.22))*np.maximum((1-t)**.55,.035);theta2=np.arange(8)*2*np.pi/8;co=np.cos(theta2);si=np.sin(theta2);rings=v[:,None,:]+width*env[:,None,None]*co[None,:,None]*side[:,None,:]+thick*env[:,None,None]*si[None,:,None]*dep[:,None,:];pp=rings.reshape(-1,3);ff=grid(len(t),8);uv=np.c_[np.tile(np.arange(8)/8,len(t)),(.51+.49*np.repeat(t,8))];tones=(.92+.07*np.sin(2*np.pi*t+.7*k))[:,None]*(.9+.14*si[None,:]);c=np.array([.018,.0165,.0155])[None,:]*tones.reshape(-1,1);pp=np.r_[pp,v[[0,-1]]];uv=np.r_[uv,[[.5,.51],[.5,1]]];c=np.r_[c,c[[0,-1]]];ff=np.r_[ff,[[len(pp)-2,(j+1)%8,j] for j in range(8)],[[len(pp)-1,8*(len(t)-1)+j,8*(len(t)-1)+(j+1)%8] for j in range(8)]];add(pp,c,ff,uv)
 for k,(guide,wid,th) in enumerate(guides):loft(guide,wid,th,k)
 # Rounded tied crown seated directly on scalp.
 def ellipsoid(c,r,rows,cols,lobes,joint,color,tilt=0):
  th=np.tile(np.arange(cols)*2*np.pi/cols,rows);p=np.repeat(np.linspace(.025,np.pi-.025,rows),cols);d=direction(th,p);lobe=1+(.023*np.cos(lobes*th+.85*np.sin(p*2))+.032*np.sin(3*th+.7))*np.sin(p)**.7;v=d*np.array(r)*lobe[:,None];v=v@Rotation.from_rotvec([tilt,0,0]).as_matrix().T+np.array(c);tone=.9+.12*np.cos(lobes*th+.65*np.sin(p*2));C=np.array(color)[None,:]*tone[:,None];f=grid(rows,cols);uv=np.c_[th/(2*np.pi),.51+.49*p/np.pi];v=np.vstack([v,np.array(c)+[0,r[1],0],np.array(c)-[0,r[1],0]]);C=np.r_[C,[color,color]];uv=np.r_[uv,[[.5,.51],[.5,1]]];f=np.r_[f,[[len(v)-2,k,(k+1)%cols] for k in range(cols)],[[len(v)-1,(rows-1)*cols+(k+1)%cols,(rows-1)*cols+k] for k in range(cols)]];add(v,C,f,uv,joint)
 ellipsoid([.008,1.715,-.032],[.021,.014,.020],12,36,11,44,[.013,.011,.009],-.26)
 ellipsoid([.006,1.735,-.039],[.027,.023,.029],23,64,11,45,[.016,.0145,.0135],-.36)
 H=np.concatenate(verts);HC=np.concatenate(colors);HF=np.concatenate(faces);HU=np.concatenate(uvs);J=np.array(joints)
 fo=np.cumsum([0]+[len(f) for f in faces])
 for k in range(len(verts)):
  f=HF[fo[k]:fo[k+1]];v=H[f];fn=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]);c0=center if k==0 else verts[k].mean(0);test=(fn*(v.mean(1)-c0)).sum(1)
  if np.median(test)<0:HF[fo[k]:fo[k+1]]=f[:,[0,2,1]]
 fn=np.cross(H[HF[:,1]]-H[HF[:,0]],H[HF[:,2]]-H[HF[:,0]]);HN=np.zeros_like(H)
 for k in range(3):np.add.at(HN,HF[:,k],fn)
 HN=norm(HN);assert np.isfinite(H).all() and np.isfinite(HN).all();assert np.min(np.linalg.norm(fn,axis=1))>1e-12
 check=bytearray(buf)
 for off,n in allowed:check[off:off+n]=old[off:off+n]
 assert bytes(check)==old
 # Remove original crown tie/tails from mixed body via exact HCE part map.
 body=prims[0];bf=raw(body['indices']).reshape(-1,3).copy().astype(int);owners=np.fromfile(parts,'u1')[95:7414];assert len(owners)==7319 and np.all(owners[bf]==owners[bf][:,:1]);keep=~np.isin(owners[bf[:,0]],[32,38]);assert int((~keep).sum())==100;body['indices']=append(bf[keep].reshape(-1).astype('<u4'),'SCALAR',5125,34963)
 # Self-authored directional microfibre atlas.
 yy,xx=np.mgrid[0:512,0:1024];th=xx/1023*2*np.pi;ss=np.clip(yy/250,0,1);ph=th+(.58*np.sin(th+.3)+.48)*ss*ss+.08*np.sin(3*th)*ss;ph=np.where(yy<256,ph,th+.025*np.sin(yy/40));fiber=.91+.035*np.cos(91*ph)+.026*np.cos(157*ph+.3)+.015*np.sin(211*ph+yy*.015);pix=np.uint8(np.clip(fiber*255,0,255));im=Image.fromarray(np.repeat(pix[...,None],3,axis=2));mem=io.BytesIO();im.save(mem,format='PNG',optimize=True);payload=np.frombuffer(mem.getvalue(),dtype='u1')
 off=(len(buf)+3)&~3;buf.extend(b'\0'*(off-len(buf)));buf.extend(payload.tobytes());g['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(payload)});g['images'].append({'name':'R6 original directional microfibre','mimeType':'image/png','bufferView':len(g['bufferViews'])-1});g['textures'].append({'source':len(g['images'])-1});g['materials'].append({'name':'Seolo R6 swept matte hair','doubleSided':True,'pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.84,'baseColorTexture':{'index':len(g['textures'])-1}}});hm=len(g['materials'])-1
 js=np.zeros((len(H),4),'u1');js[:,0]=J;ws=np.zeros((len(H),4),'<f4');ws[:,0]=1
 attr={'POSITION':append(((H-tr)@Ai.T).astype('<f4'),'VEC3',5126,34962,True),'NORMAL':append(norm(HN@A).astype('<f4'),'VEC3',5126,34962),'COLOR_0':append(HC.astype('<f4'),'VEC3',5126,34962),'TEXCOORD_0':append(HU.astype('<f4'),'VEC2',5126,34962),'JOINTS_0':append(js,'VEC4',5121,34962),'WEIGHTS_0':append(ws,'VEC4',5126,34962)}
 hp={'attributes':attr,'indices':append(HF.reshape(-1).astype('<u4'),'SCALAR',5125,34963),'material':hm,'mode':4,'extras':{'name':'R6 coherent swept scalp and crown groom'}};g['meshes'][2]['primitives']=[prims[0],hp,prims[2],face,prims[4]]
 mat['name']='Seolo donor skin | R6';g['asset']['extras']['honroReview']='Seolo R6 — straight brows and coherent scalp groom';g['buffers'][0]['byteLength']=len(buf)
 for k in ['animations','nodes','skins']:assert g[k]==orig[k]
 j=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*((-len(j))%4);buf+=b'\0'*((-len(buf))%4);out=struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(buf),len(j),0x4e4f534a)+j+struct.pack('<II',len(buf),0x004e4942)+buf;Path(output).write_bytes(out)
 result={'sourceSHA256':sha(src),'sha256':sha(out),'bytes':len(out),'facePositionsChanged':int(moved.sum()),'faceNormalReversals':0,'minFaceAreaRatio':float(rat.min()),'faceScale':scale,'maxFaceDisplacementMm':float(np.linalg.norm(P-P0,axis=1).max()*1000),'neckBoundaryMaxMm':float(np.linalg.norm((P-P0)[P0[:,1]<1.478],axis=1).max()*1000),'hairTriangles':len(HF),'hairVertices':len(H),'hairLocks':len(guides),'hairBounds':np.round([H.min(0),H.max(0)],5).tolist(),'triangles':int(sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'])),'animations':len(g['animations']),'joints':len(skin['joints']),'protectedOriginalBinaryIdentical':True};Path(output).with_suffix('.json').write_text(json.dumps(result,indent=2));print(result)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('output');p.add_argument('parts');a=p.parse_args();run(a.source,a.output,a.parts)
