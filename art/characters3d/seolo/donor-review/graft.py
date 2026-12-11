"""HONRO Seolo donor proof, review only. Preserves original animation/accessor bytes."""
import sys, json, struct, copy, hashlib, pathlib
import numpy as np
from scipy.spatial import cKDTree
from inspect_mesh import GLB
D=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else pathlib.Path(__file__).parent
OUT=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else D/'seolo-donor-r2.glb'
def smooth(x):
 x=np.clip(x,0,1);return x*x*(3-2*x)
def norm(x):return x/np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1e-12)
def s2l(x):return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def clip(V,F,s):
 data=[]; faces=[]; lookup={}; border=[]
 def vert(i):
  k=(i,i)
  if k not in lookup:lookup[k]=len(data);data.append(V[i])
  return lookup[k]
 def crossing(i,j):
  k=tuple(sorted((i,j)))
  if k not in lookup:
   t=s[i]/(s[i]-s[j]);lookup[k]=len(data);data.append(V[i]*(1-t)+V[j]*t);border.append(lookup[k])
  return lookup[k]
 for t in F:
  o=[]
  for i,j in zip(t,np.roll(t,-1)):
   if s[i]>=0:o.append(vert(int(i)))
   if (s[i]>=0)!=(s[j]>=0):o.append(crossing(int(i),int(j)))
  for k in range(1,len(o)-1):faces.append([o[0],o[k],o[k+1]])
 return np.array(data),np.array(faces),np.array(border)
def ring(P,ids,center=None):
 _,ii=np.unique(np.round(P[ids,:3],6),axis=0,return_index=True);ids=ids[ii];xz=P[ids][:,[0,2]];c=xz.mean(0) if center is None else center
 t=np.arctan2(xz[:,1]-c[1],xz[:,0]-c[0]);o=np.argsort(t);return ids[o],t[o],c
def periodic(t,x,q):return np.interp(q,t,x,period=2*np.pi)
def interp_ring(t,x,q):return np.stack([periodic(t,x[:,i],q) for i in range(x.shape[1])],axis=-1)
def recalc(P,F):
 _,idx=np.unique(np.round(P,6),axis=0,return_inverse=True);v=np.zeros((idx.max()+1,3));n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
 for i in range(3):np.add.at(v,idx[F[:,i]],n)
 return norm(v[idx])
def tex_sample(im,uv):
 pix=np.array(im)/255.;h,w=pix.shape[:2];u=np.clip(np.rint(uv[:,0]*(w-1)),0,w-1).astype(int);v=np.clip(np.rint(uv[:,1]*(h-1)),0,h-1).astype(int);return s2l(pix[v,u])
def compact_weights(dense):
 ix=np.argsort(dense,axis=1)[:,-4:][:,::-1];w=np.take_along_axis(dense,ix,axis=1);w/=np.maximum(w.sum(1,keepdims=True),1e-10);return ix.astype('u1'),w.astype('<f4')
def sha(p):return hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
b=GLB(D/'decoded.glb');d=GLB(D/'donor.glb');g=b.g;prim=g['meshes'][2]['primitives'][0];A=prim['attributes'];meta=json.loads((D/'seolo-parts.json').read_text());own=np.fromfile(D/'seolo-parts.bin',dtype=np.uint8)[95:95+7319]
assert sha(D/'base.glb')==meta['baseAssetHash'];assert sha(D/'donor.glb')=='deb1173369cd5b089fa4403ae03342167f7b3c27352eed7f974bb93742766341'
T=np.array(meta['meshes'][1]['transform']).reshape(4,4).T;inv=np.linalg.inv(T);P=b.acc(A['POSITION'])@T[:3,:3].T+T[:3,3];N=norm(b.acc(A['NORMAL'])@T[:3,:3].T);C=b.acc(A['COLOR_0']);J=b.acc(A['JOINTS_0']);W=b.acc(A['WEIGHTS_0']);F=b.acc(prim['indices']).reshape(-1,3);assert not np.any(own[F]!=own[F][:,:1]);dense=np.zeros((len(P),len(g['skins'][0]['joints'])));np.add.at(dense,(np.arange(len(P))[:,None],J),W)
# Retain the original lower neck and every non-face triangle.
oldcut=1.465;donorcut=-.66;newcut=1.477
v0=np.c_[P,N,C,dense];oldF=F[np.all(own[F]==1,axis=1)];O,OF,ob=clip(v0,oldF,oldcut-P[:,1]);oi,ot,oc=ring(O,ob)
Q=d.acc(0).astype(float);UV=d.acc(2);DF=d.acc(3).reshape(-1,3);q=Q[:,1]+.68*Q[:,2];H,HF,hb=clip(np.c_[Q,UV],DF,q-donorcut);orig=H[:,:3].copy();uv=H[:,3:5];x,y,z=orig.T;q=y+.68*z
x=x*(1-.115*np.exp(-((y+.28)/.21)**2)*smooth((z+.04)/.4));
y=y-.013*np.exp(-((y+.43)/.18)**2)*np.exp(-(x/.27)**2)*smooth(z/.45)
y=y+.019*np.exp(-((np.abs(x)-.30)/.10)**2-((y-.16)/.10)**2)*smooth((z-.32)/.2)
z=z-.012*np.exp(-((y+.25)/.12)**2-(x/.25)**2)*smooth((z-.35)/.18)
# Tuck donor hair beneath the established Seolo silhouette.
tex=tex_sample(d.image(0),uv);dark=1-smooth((tex.mean(1)-.035)/.09)
scalp=dark*np.clip(smooth((y-.20)/.25)+smooth((-z+.02)/.35),0,1)
x=x*(1-.07*scalp);z=z-.045*scalp*np.sign(z);y=y-.025*scalp*smooth((y-.25)/.5)
hair=(smooth((y-.28)/.28)+smooth((-z-.05)/.32));hair=np.clip(hair,0,1);x=x*(1-.035*hair);z=z*(1-.10*hair*(z<0));y=y-.045*smooth((y-.50)/.4)
HP=np.c_[.152*x,1.587+.151*y,.145*z+.026]
# Match both cut rings in world rest space.
hi,ht,hc=ring(HP,hb);dr=HP[hi][:,[0,2]]-hc;orr=O[oi][:,[0,2]]-oc
phi=np.arctan2(HP[:,2]-hc[1],HP[:,0]-hc[0]);rd=np.linalg.norm(dr,axis=1);ro=np.linalg.norm(orr,axis=1);delta=periodic(ot,ro,phi)-periodic(ht,rd,phi);dy=newcut-periodic(ht,HP[hi,1],phi);w=1-smooth((q-donorcut)/.31)
HP[:,0]+=w*((oc[0]-hc[0])+delta*np.cos(phi));HP[:,2]+=w*((oc[1]-hc[1])+delta*np.sin(phi));HP[:,1]+=w*dy
HP[hb,1]=newcut
hi,ht,hc=ring(HP,hb,oc)
HN=recalc(HP,HF)
# Transfer original rig influences; make the upper head rigid to head joint.
ids=np.where(own==1)[0];dist,ix=cKDTree(P[ids]).query(HP,k=4);coef=1/np.maximum(dist,1e-5)**2;coef/=coef.sum(1,keepdims=True);hd=np.sum(dense[ids[ix]]*coef[:,:,None],axis=1);wh=smooth((HP[:,1]-1.48)/.055);hd*=1-wh[:,None];hd[:,44]+=wh;hd[hb]=interp_ring(ot,O[oi,9:],np.arctan2(HP[hb,2]-oc[1],HP[hb,0]-oc[0]));
source=tex_sample(d.image(0),uv);oldcol=np.median(O[oi,6:9],axis=0);newcol=np.median(source[hi],axis=0);factor=np.clip(oldcol/np.maximum(newcol,.04),.45,1.0);cv=np.ones_like(source)*np.array([.83,.79,.75]);cv=(1-w[:,None])*cv+w[:,None]*factor
lip=np.exp(-((y+.25)/.08)**2-(x/.27)**2)*smooth((z-.35)/.15);cv[:,0]*=1-.07*lip
edge=interp_ring(ot,O[oi,6:9],phi);ew=(1-smooth((q-donorcut)/.09))[:,None];cv=cv*(1-ew)+ew*np.clip(edge/np.maximum(source,.015),0,1)
donorcolors=source*cv
# Bridge both seam rings with a monotonic zipper; preserve attributes at each edge.
B=np.vstack((np.c_[O[oi,:9],O[oi,9:]],np.c_[HP[hi],HN[hi],donorcolors[hi],hd[hi]]));na=len(oi);nb=len(hi);BF=[];i=j=0
while i<na or j<nb:
 aa=ot[i+1] if i+1<na else (ot[0]+2*np.pi if i<na else 100);bb=ht[j+1] if j+1<nb else (ht[0]+2*np.pi if j<nb else 100)
 if i<na and (j==nb or aa<=bb):BF.append([i%na,(i+1)%na,na+j%nb]);i+=1
 else:BF.append([i%na,na+(j+1)%nb,na+j%nb]);j+=1
BF=np.array(BF);cent=B[BF,:3].mean(1);fn=np.cross(B[BF[:,1],:3]-B[BF[:,0],:3],B[BF[:,2],:3]-B[BF[:,0],:3]);out=cent[:,[0,2]]-oc;flip=(fn[:,[0,2]]*out).sum(1)<0;BF[flip]=BF[flip][:,[0,2,1]]
bin=bytearray(b.bin)
def view(raw,target=None):
 while len(bin)%4:bin.append(0)
 o=len(bin);bin.extend(raw);v={'buffer':0,'byteOffset':o,'byteLength':len(raw)}
 if target:v['target']=target
 g['bufferViews'].append(v);return len(g['bufferViews'])-1
def acc(a,kind,comp,target=None,bounds=False):
 a=np.ascontiguousarray(a);v={'bufferView':view(a.tobytes(),target),'componentType':comp,'count':len(a),'type':kind}
 if bounds:v.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
 g['accessors'].append(v);return len(g['accessors'])-1
def idx(f):return acc(f.reshape(-1).astype('<u4'),'SCALAR',5125,34963)
def newprim(p,n,c,dense,f,mat,uv=None):
 j,w=compact_weights(dense);p=(p-inv.shape[0]*0)@inv[:3,:3].T+inv[:3,3];n=norm(n@T[:3,:3]);a={'POSITION':acc(p.astype('<f4'),'VEC3',5126,34962,True),'NORMAL':acc(n.astype('<f4'),'VEC3',5126,34962),'COLOR_0':acc(c.astype('<f4'),'VEC3',5126,34962),'JOINTS_0':acc(j,'VEC4',5121,34962),'WEIGHTS_0':acc(w,'VEC4',5126,34962)}
 if uv is not None:a['TEXCOORD_0']=acc(uv.astype('<f4'),'VEC2',5126,34962)
 return {'attributes':a,'indices':idx(f),'mode':4,'material':mat}
def texture(k):
 im=d.g['images'][k];v=d.g['bufferViews'][im['bufferView']];raw=d.bin[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];g.setdefault('images',[]).append({'mimeType':im['mimeType'],'bufferView':view(raw),'name':'Seolo donor '+im['name']});g.setdefault('textures',[]).append({'source':len(g['images'])-1});return len(g['textures'])-1
base_tex=texture(0);norm_tex=texture(2);g['materials'][1]['pbrMetallicRoughness']['baseColorFactor']=[.61,.67,.75,1.0];g['materials'].append({'name':'Seolo donor skin | review R2','doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':base_tex},'metallicFactor':0,'roughnessFactor':.85},'normalTexture':{'index':norm_tex,'scale':.22}});mat=len(g['materials'])-1
keep=F[~np.isin(own[F[:,0]],np.arange(1,9))];prim['indices']=idx(keep);g['meshes'][2]['primitives']+=[newprim(O[:,:3],norm(O[:,3:6]),O[:,6:9],O[:,9:],OF,0),newprim(HP,HN,cv,hd,HF,mat,uv),newprim(B[:,:3],norm(B[:,3:6]),B[:,6:9],B[:,9:],BF,0)]
g['asset'].setdefault('extras',{}).update({'honroReview':'Seolo donor R2 — not runtime approved','donor':'Mint East Asian Man Head, CC0 1.0','donorSHA256':sha(D/'donor.glb')});g['buffers'][0]['byteLength']=len(bin);j=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*((-len(j))%4);bin+=b'\0'*((-len(bin))%4);blob=struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(bin),len(j),0x4e4f534a)+j+struct.pack('<II',len(bin),0x004e4942)+bin;OUT.write_bytes(blob)
report={'reviewOnly':True,'sha256':sha(OUT),'oldRemovedTriangles':int(len(F)-len(keep)),'oldNeckTriangles':len(OF),'donorTriangles':len(HF),'bridgeTriangles':len(BF),'oldRing':len(oi),'donorRing':len(hi),'clips':len(g['animations']),'joints':len(g['skins'][0]['joints']),'originalDecodedBinaryPrefixIdentical':bytes(bin[:len(b.bin)])==b.bin,'donorSkinColorFactor':factor.tolist(),'donorNeckRange':HP[hb].min(0).tolist()+HP[hb].max(0).tolist()};OUT.with_suffix('.json').write_text(json.dumps(report,indent=2));print(report)
