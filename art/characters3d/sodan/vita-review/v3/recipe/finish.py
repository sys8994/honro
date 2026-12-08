from yoke import *
from scipy.spatial.transform import Slerp
from PIL import ImageFilter
import hashlib, io
# candidate 4: less exaggerated iris pigment, collar seam follows old purple wrap edges.
def final_candidate():
 result=list(yoke_candidate(.92,.719,.773,.0048))
 PP,NN,FF,fa,CC,UU,JJ,WW,rings=result
 # Reduce deep, artificial orange iris while retaining the donor's real iris, pupil and UVs.
 iris=(tex[6]*255).astype(np.uint8); rgb=iris[:,:,:3].astype(float)/255; lum=rgb@np.array([.2126,.7152,.0722]); sat=rgb.max(2)-rgb.min(2)
 # turn vivid painted regions into muted umber, preserve highlights/pupil contrast.
 mix=np.clip(sat*2.5,0,1)[...,None]; warm=np.stack([.075+.63*lum,.055+.49*lum,.042+.37*lum],axis=-1)
 iris[:,:,:3]=np.round(np.clip(rgb*(1-mix)+warm*mix,0,1)*255).astype(np.uint8)
 iris_img=Image.fromarray(iris); fa[6]=[.74,.68,.60,1]; fa[7]=[.52,.52,.52,1];fa[11]=fa[10].copy();fa[12]=fa[10].copy()
 # add a continuous violet lapel trace from the original upper wrap strips toward the V rim.
 # Geometric width tapers smoothly; purple fabric is not a floating sticker.
 for k,ring in enumerate(rings):
  t=[0,.11,.23,.36,.50,.64,.76,.86,.93,.975,1.][k]
  for i in ring:
   x,y,z=PP[0][i];target=.069*(1-t)+.028*t
   width=.0135*(1-.15*t)
   front=ss(z,.012,.037);stroke=(1-ss(abs(abs(x)-target),width*.92,width*1.08))*front
   col=np.array([.235,.175,.255]); CC[i]=CC[i]*(1-stroke)+col*stroke
 # Hair fibre atlas: use directional pattern already used in HCE R3, recolour to soft black/brown.
 gray=np.asarray(Image.open(pathlib.Path(__file__).with_name('hair-fibre-source.png')).convert('L')).astype(float)/255
 gray=np.clip(gray,0,1); rgb=np.stack([25+37*gray,21+32*gray,18+29*gray],-1).astype(np.uint8); hair_img=Image.fromarray(rgb)
 # Split retained original hair triangles into a material-specific primitive. Preserve ribbon, skeleton, costume, etc.
 hparts=[1870,2466,2609,2752];hset=set(np.concatenate([comp[i] for i in hparts]));hmask=np.array([all(int(i) in hset for i in t) for t in FF[0]])
 hf=FF[0][hmask];FF[0]=FF[0][~hmask];hidx=np.unique(hf);local={j:i for i,j in enumerate(hidx)};hf=np.vectorize(local.__getitem__)(hf);hp=PP[0][hidx].copy();hn=NN[0][hidx].copy();hj=JJ[hidx].copy();hw=WW[hidx].copy();hu=np.zeros((len(hidx),2));hc=np.ones_like(hp)
 for cid in hparts:
  ii=np.array([local[i] for i in comp[cid] if i in local]);v=hp[ii]
  if cid==1870:
   q=v-np.array([0,.903,.027]);phi=np.arctan2(q[:,0],q[:,2]);theta=np.arccos(np.clip(q[:,1]/np.maximum(np.linalg.norm(q,axis=1),1e-8),-1,1)); hu[ii]=np.stack([(phi+np.pi)/(2*np.pi)+.16*theta,theta/np.pi],axis=1)
  else:
   c=v.mean(0);u,e,V=np.linalg.svd(v-c,full_matrices=False);q=(v-c)@V.T;hu[ii,1]=(q[:,0]-q[:,0].min())/(np.ptp(q[:,0])+1e-9);hu[ii,0]=.25+.65*(q[:,1]-q[:,1].min())/(np.ptp(q[:,1])+1e-9)
 # Texture coordinates use repeat U, duplicate seam vertices only when necessary.
 hp0=list(hp);hn0=list(hn);hj0=list(hj);hw0=list(hw);hu0=list(hu);hc0=list(hc);cache={}
 for t in hf:
  u=hu[t,0]
  if np.ptp(u)>.5:
   for k,i in enumerate(t):
    if hu[i,0]<u.max()-.5:
     if i not in cache:
      cache[i]=len(hp0);hp0.append(hp[i]);hn0.append(hn[i]);hj0.append(hj[i]);hw0.append(hw[i]);hu0.append(hu[i]+[1,0]);hc0.append(hc[i])
     t[k]=cache[i]
 hp,hn,hj,hw,hu,hc=map(np.array,[hp0,hn0,hj0,hw0,hu0,hc0]);PP.append(hp);NN.append(hn);FF.append(hf);fa.append([1,1,1,1]);CCs=[CC,*C[1:],hc];UUs=[UU,*UV[1:],hu];JJs=[JJ,*[read(p['attributes']['JOINTS_0']).astype(int) for p in ps[1:]],hj];WWs=[WW,*[read(p['attributes']['WEIGHTS_0']).astype(float) for p in ps[1:]],hw]
 for j in [8,9,10,11,12]:
  # Shared anatomical weights on the lower skin and neck; preserve original head/face weights above the jaw.
  sel=PP[j][:,1]<.803
  y=PP[j][sel,1];head=ss(y,.778,.803);neck=ss(y,.717,.765)*(1-head)
  JJs[j][sel]=[4,47,48,0]; WWs[j][sel]=np.stack([1-head-neck,neck,head,np.zeros_like(head)],axis=1)
 for i,w in enumerate(WWs):WWs[i]=w/np.maximum(w.sum(1,keepdims=True),1e-9)
 return PP,NN,FF,fa,CCs,UUs,JJs,WWs,iris_img,hair_img,rings

def render_any(data,angles=(0,40,90,180),body=False,W=480,H=480,pose=None):
 PP,NN,FF,fa,CC,UU,JJ,WW,iris_img,hair_img,_=data
 if pose:
  PP,NN=pose_mesh(PP,NN,JJ,WW,pose[0],pose[1]);
 # Sample images, wrapping UVs for hair only. The source iris PNG alpha mask is retained.
 tt=tex.copy();tt[6]=np.asarray(iris_img).astype(np.float32)/255;himg=np.asarray(hair_img.convert('RGBA')).astype(np.float32)/255;tt.append(np.concatenate([himg,himg],axis=1))
 alpha1=alpha+[0];double1=double+[True]
 imgs=[]
 for angle in angles:
  a=np.deg2rad(angle);r=np.array([np.cos(a),0,-np.sin(a)]);v=np.array([np.sin(a),0,np.cos(a)]);R=np.stack((r,[0,1,0],v));
  # normalize world pose to bind-local units for the same scale; center on current head if needed
  cent=np.array([0,0 if body else .841,0.0 if body else .027]);sc=H/(2.12 if body else .355)
  if pose and not body:cent=np.concatenate(PP[8:10]).mean(0);cent[1]-=.055
  img=np.full((H,W,3),[32,34,39],np.uint8);depth=np.full((H,W),-1e9);light=np.array([-.35,.55,.76]);light/=np.linalg.norm(light)
  for j,(p,n,f) in enumerate(zip(PP,NN,FF)):
   q=(p-cent)@R.T;q[:,0]=q[:,0]*sc+W/2;q[:,1]=-q[:,1]*sc+H/2
   # UV repeats across hair seam are sampled separately (per triangle unwrapped); small seam less visible at back.
   uv=UU[j].copy();
   if j==len(PP)-1:uv[:,0]/=2
   raster(img,depth,q,n@R.T,uv,CC[j],f,tt[j],np.array(fa[j]),alpha1[j],double1[j],light)
  imgs.append(Image.fromarray(img))
 return imgs

def pose_mesh(PP,NN,JJ,WW,name,time):
 nodes=copy.deepcopy(d['nodes']); parents={c:i for i,n in enumerate(nodes) for c in n.get('children',[])};anim=next(a for a in d['animations'] if a['name']==name)
 for c in anim['channels']:
  target=c['target']; s=anim['samplers'][c['sampler']];times=read(s['input']).reshape(-1);values=read(s['output']);t=float(np.clip(time,times[0],times[-1]));j=max(0,min(len(times)-2,np.searchsorted(times,t)-1));f=(t-times[j])/max(1e-9,times[j+1]-times[j]) if len(times)>1 else 0
  if target['path']=='rotation':
   vals=Rotation.from_quat(values[j:j+2]);value=Slerp([0,1],vals)([f]).as_quat()[0] if len(values)>1 else values[0]
  else:value=values[j]*(1-f)+values[min(j+1,len(values)-1)]*f
  nodes[target['node']][target['path']]=value.tolist()
 def local(n):
  if 'matrix' in n:return np.array(n['matrix']).reshape(4,4).T
  M=np.eye(4);M[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0]);return M
 @lru_cache(None)
 def glob(i):return glob(parents[i])@local(nodes[i]) if i in parents else local(nodes[i])
 ibm=read(d['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);mx=np.array([glob(i)@ibm[j] for j,i in enumerate(d['skins'][0]['joints'])]);sc=.93039942;shift=np.array([.00007263,.69039942,.02969484]);outp=[];outn=[]
 for p,n,j,w in zip(PP,NN,JJ,WW):
  mat=(mx[j]*w[:,:,None,None]).sum(1); q=np.einsum('nij,nj->ni',mat[:,:3,:3],p)+mat[:,:3,3];nor=np.einsum('nij,nj->ni',mat[:,:3,:3],n);outp.append((q-shift)/sc);outn.append(nor/np.maximum(np.linalg.norm(nor,axis=1)[:,None],1e-9))
 return outp,outn

def export_glb(data,path):
 PP,NN,FF,fa,CC,UU,JJ,WW,iris_img,hair_img,_=data
 doc=copy.deepcopy(d); buf=bytearray(); offset=[]
 # existing animation and rig data preserved byte-for-byte; remap bufferViews to a single buffer
 for b in bins:
  while len(buf)%4:buf.append(0)
  offset.append(len(buf));buf.extend(b)
 for b in doc['bufferViews']:
  b['byteOffset']=b.get('byteOffset',0)+offset[b.get('buffer',0)];b['buffer']=0
 def view(raw,target=None):
  while len(buf)%4:buf.append(0)
  start=len(buf);buf.extend(raw);v={'buffer':0,'byteOffset':start,'byteLength':len(raw)}
  if target:v['target']=target
  doc['bufferViews'].append(v);return len(doc['bufferViews'])-1
 def attr(v,typ,component,target,bounds=False):
  v=np.asarray(v,dtype=ct[component]);q={'bufferView':view(v.tobytes(),target),'componentType':component,'count':len(v),'type':typ};
  if bounds:q['min']=v.min(0).astype(float).tolist();q['max']=v.max(0).astype(float).tolist()
  doc['accessors'].append(q);return len(doc['accessors'])-1
 for j,p0 in enumerate(ps):
  doc['materials'][p0['material']]['pbrMetallicRoughness']['baseColorFactor']=[float(a) for a in fa[j]]
 # Embed original source images, with a revised iris image. Unused source images retained for provenance.
 for i,im in enumerate(doc['images']):
  if im['uri']=='clean-iris-source.png':bio=io.BytesIO();iris_img.save(bio,format='PNG');raw=bio.getvalue()
  else:raw=(src/im['uri']).read_bytes()
  im['bufferView']=view(raw);im['mimeType']='image/png';del im['uri']
 bio=io.BytesIO();hair_img.save(bio,format='PNG');imgidx=len(doc['images']);doc['images'].append({'name':'HONRO Sodan hair fibres','bufferView':view(bio.getvalue()),'mimeType':'image/png'});sam=len(doc.setdefault('samplers',[]));doc['samplers'].append({'wrapS':10497,'wrapT':10497,'minFilter':9987,'magFilter':9729});texidx=len(doc['textures']);doc['textures'].append({'source':imgidx,'sampler':sam});matidx=len(doc['materials']);doc['materials'].append({'name':'Sodan | directional dark hair','pbrMetallicRoughness':{'baseColorTexture':{'index':texidx},'roughnessFactor':.78,'metallicFactor':0,'baseColorFactor':[1,1,1,1]},'doubleSided':True})
 prim=[]
 for j,(p,n,f,c,uv,ji,wt) in enumerate(zip(PP,NN,FF,CC,UU,JJ,WW)):
  # Hair uses a dedicated image/material; other materials are retained; original animations refer only to node targets.
  at={'POSITION':attr(p,'VEC3',5126,34962,True),'NORMAL':attr(n,'VEC3',5126,34962),'TEXCOORD_0':attr(uv,'VEC2',5126,34962),'JOINTS_0':attr(ji,'VEC4',5121,34962),'WEIGHTS_0':attr(wt,'VEC4',5126,34962)}
  if j in [0,len(PP)-1]:at['COLOR_0']=attr(c,'VEC3',5126,34962)
  prim.append({'attributes':at,'indices':attr(f.ravel(),'SCALAR',5123 if p.shape[0]<65536 else 5125,34963),'material':ps[j]['material'] if j<len(ps) else matidx,'mode':4})
 doc['meshes'][0]['primitives']=prim;doc['meshes'][0]['name']='Sodan | Vita fitted review v3';doc['buffers']=[{'byteLength':len(buf)}];doc['asset']['generator']='HONRO Vita donor fit - independent review'
 # A single-file GLB; keep existing 52 animations, skins, nodes and all referenced binary data.
 while len(buf)%4:buf.append(0)
 doc['buffers'][0]['byteLength']=len(buf);meta=json.dumps(doc,separators=(',',':'),ensure_ascii=True).encode();meta+=b' '*((-len(meta))%4)
 raw=struct.pack('<4sII',b'glTF',2,12+8+len(meta)+8+len(buf))+struct.pack('<I4s',len(meta),b'JSON')+meta+struct.pack('<I4s',len(buf),b'BIN\0')+buf;path.write_bytes(raw)
 return doc,hashlib.sha256(raw).hexdigest()

def montage(imgs,labels,path,columns=4):
 w,h=imgs[0].size;rows=(len(imgs)+columns-1)//columns;im=Image.new('RGB',(w*columns,(h+30)*rows),(22,24,28));draw=ImageDraw.Draw(im)
 for i,(p,l) in enumerate(zip(imgs,labels)):
  x=(i%columns)*w;y=(i//columns)*(h+30);draw.text((x+9,y+8),l,fill=(242,243,245));im.paste(p,(x,y+30))
 im.save(path,quality=92)
if __name__=='__main__':
 data=final_candidate();outpath=out/'sodan-vita-fit-v3.glb';doc,digest=export_glb(data,outpath)
 ims=render_any(data,angles=(0,40,90,180),W=400,H=430);montage(ims,['Front','40 degrees','Profile','Back'],out/'sodan-vita-v3-views.jpg')
 old=render(P,N,angles=(0,40,90,180),W=400,H=430);montage(old+ims,['V2 front','V2 40 deg','V2 profile','V2 back','V3 front','V3 40 deg','V3 profile','V3 back'],out/'sodan-vita-before-after.jpg')
 body=[];lab=[]
 for pose in [None,('Idle',.3),('Idle',1.0),('BellRite',.5)]:
  im=render_any(data,angles=(20,),body=True,W=440,H=580,pose=pose)[0];body.append(im);lab.append('Rest bind' if pose is None else f'{pose[0]} {pose[1]:.2f}s')
 montage(body,lab,out/'sodan-vita-v3-poses.jpg')
 clos=[];labs=[]
 for pose in [('Idle',.3),('Idle',1.0),('BellRite',.5)]:
  clos+=render_any(data,angles=(0,90,180),W=330,H=390,pose=pose);labs += [f'{pose[0]} {pose[1]:.2f}s / {x}' for x in ['front','profile','back']]
 montage(clos,labs,out/'sodan-vita-v3-pose-neck.jpg',columns=3)
 print('GLB',outpath, outpath.stat().st_size,'sha256',digest, 'triangles',sum(len(f) for f in data[2]),'animations',len(doc['animations']),'nodes',len(doc['nodes']))
