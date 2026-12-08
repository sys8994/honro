from inspect_v3 import *
import copy,hashlib
from scipy.interpolate import PchipInterpolator
from scipy.spatial.transform import Slerp
from scipy.ndimage import gaussian_filter1d
from PIL import ImageDraw
from numba import njit
s=(Path(__file__).parent/'recipe'/'fit.py').read_text();exec(s[s.index('@njit(cache=True)'):s.index('def render(PP')].replace('@njit(cache=True)','@njit(cache=False)'))
OUT=Path(__file__).parent/'v4';OUT.mkdir(exist_ok=True)
PP=[p.copy() for p in P];NN=[n.copy() for n in N];FF=[f.copy() for f in F];UU=[u.copy() for u in UV];CC=[c.copy() for c in C];JJ=[j.copy() for j in J];WW=[w.copy() for w in W];doc=copy.deepcopy(d);buf=bytearray(b)
co={a.min():a for a in components(P[0],F[0]) if len(a)>4};hc={a.min():a for a in components(P[13],F[13]) if len(a)>4}
def ss(x,a,b):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def g(x,c,s):return np.exp(-((x-c)/s)**2)
def ip(x,a,b):return PchipInterpolator(a,b)(np.clip(x,a[0],a[-1]))
foot=P[0][np.concatenate([co[i] for i in [993,1045,1680,1732]]),1].min();crown=max(P[8][:,1].max(),P[11][:,1].max());chin=P[8][:,1].min();anchor=np.array([0,.8356,.0163])
def face(p,i):
 v=p.copy();x,y,z=p.T;ax=abs(x);sign=np.sign(x);front=ss(z,.025,.065);eye=g(y,.875,.024)*ss(z,.038,.07)
 v[:,0]-=.31*(ax-.0325)*sign*eye*g(ax,.0325,.034);v[:,1]-=.34*(y-.875)*eye*g(ax,.0325,.039);v[:,1]+=.0038*ss(ax,.022,.055)*g(y,.875,.018)*front
 v[:,1]-=.0085*g(y,.794,.021)*ss(z,.025,.073);v[:,1]-=.32*(y-.826)*g(y,.826,.012)*g(x,0,.030)*front;v[:,0]*=1+.045*g(y,.806,.018)*front;v[:,2]+=.0032*g(x,0,.012)*g(y,.855,.019)*front;v[:,2]-=.0018*g(x,0,.028)*g(y,.827,.012)*front
 if i in [6,7]:
  for sign0 in [-1,1]:
   m=sign==sign0;c=np.array([sign0*.0308,.8761]);v[m,:2]=c+(v[m,:2]-c)*[.86,.85]
 if i==5:v[:,0]+=sign*.008*ss(ax,.023,.057);v[:,1]-=.0015*g(ax,.033,.022)+.002*ss(ax,.03,.057);v[:,2]-=.003*ss(ax,.04,.065)
 return v
# Solve actual target head length/stature; protect shared skin seams with same transform.
chin4=face(P[8],8)[:,1].min();ratio=.2236/1.59;k=ratio*(anchor[1]-foot)/((crown-chin4)-ratio*(crown-anchor[1]));hs=np.array([k*1.015,k,k*.985]);print('head scale',hs,flush=True)
def ha(p):return anchor+(p-anchor)*hs
def skin(p,i):
 x,y,z=p.T;t=ss(y,.755,.822);v=p.copy();shaft=ss(y,.713,.765);v[:,0]*=1+.30*shaft;v[:,2]=.016+(z-.016)*(1+.58*shaft);v[:,1]-=.009*ss(y,.710,.771);return v*(1-t[:,None])+ha(face(p,i))*t[:,None]
for i in range(1,13):PP[i]=skin(P[i],i)
ys=[.12,.16,.18,.21,.23,.27,.35,.45,.55,.60,.63,.65,.67,.69,.71,.73,.75,.77,.78];wx0=np.array([.38,.368,.36,.347,.334,.302,.28,.301,.393,.478,.476,.444,.326,.247,.184,.137,.109,.088,.085]);dz0=np.array([.258,.264,.266,.270,.272,.279,.29,.285,.258,.217,.191,.183,.142,.114,.10,.076,.065,.045,.045]);wx1=np.array([.330,.326,.324,.322,.321,.324,.335,.365,.398,.425,.412,.386,.322,.25,.197,.151,.133,.112,.11]);dz1=np.array([.246,.246,.245,.245,.245,.247,.256,.258,.249,.221,.20,.184,.153,.126,.115,.102,.084,.071,.07])
def lift(y):return .119*(1-ss(y,.205,.52))
def top(p):
 x,y,z=p.T;v=p.copy();v[:,0]*=ip(y,ys,wx1/wx0);v[:,2]=-.014+(z+.014)*ip(y,ys,dz1/dz0);v[:,1]+=lift(y)-.028*g(y,.642,.07)*ss(abs(x),.075,.215)-.010*ss(y,.70,.77);return v
for i in [0,247,3718,3758,4767]:PP[0][co[i]]=top(P[0][co[i]])
for i in [495,1183]:
 a=co[i];p=P[0][a];x,y,z=p.T;v=p+(top(p)-p)*(ss(y,.44,.66)*(1-ss(abs(x),.25,.42)))[:,None];v[:,1]-=.026*g(y,.651,.055)*g(abs(x),.245,.115);v[:,0]-=np.sign(x)*.014*g(y,.63,.07)*g(abs(x),.225,.10);PP[0][a]=v
def skirt(p):
 x,y,z=p.T;v=p.copy();yy=[-.50,-.40,-.30,-.20,-.10,0,.05,.10,.15,.18,.23];v[:,0]*=ip(y,yy,[.92,.91,.88,.84,.77,.70,.69,.66,.66,.67,.77]);v[:,2]=-.014+(z+.014)*ip(y,yy,[.92,.90,.87,.82,.73,.65,.64,.63,.62,.64,.77]);v[:,1]+=.119*ss(y,-.30,.18);return v
def belt(p):
 v=p.copy();v[:,0]*=.82;v[:,2]=-.014+(v[:,2]+.014)*.82;v[:,1]+=.119;return v
for i in [3382,3467,3553,3639]:PP[0][co[i]]=skirt(P[0][co[i]])
for i in [324,3364]:PP[0][co[i]]=belt(P[0][co[i]])
for i in [422,458]:
 a=co[i];p=P[0][a];t=ss(p[:,1],.07,.18)[:,None];PP[0][a]=skirt(p)*(1-t)+belt(p)*t
paper=(WW[0]*(JJ[0]==61)).sum(1)>.95;PP[0][paper]=belt(P[0][paper])
def blendw(a,t):
 de=np.zeros((len(a),len(jn)))
 for c in range(4):np.add.at(de,(np.arange(len(a)),JJ[0][a,c]),WW[0][a,c])
 de*=1-t[:,None];de[:,2]+=t;j=np.argsort(-de,axis=1)[:,:4];w=np.take_along_axis(de,j,1);JJ[0][a]=j;WW[0][a]=w/w.sum(1,keepdims=True)
for i in [3382,3467,3553,3639,324,3364,422,458]:blendw(co[i],.62*ss(P[0][co[i],1],.04,.18))
# Correct V4 first-pass intersections with actual skin and waist section envelopes.
from scipy.spatial import cKDTree
# Fit collar to true post-deformation neck triangles, not a guessed cylindrical radius.
def ray_section(p,f,h,o,theta):
 tri=p[f];a=tri.reshape(-1,3);b=tri[:,[1,2,0]].reshape(-1,3);ok=((a[:,1]<=h)&(b[:,1]>h))|((b[:,1]<=h)&(a[:,1]>h));idx=np.flatnonzero(ok)
 if not len(idx):return 0.
 hit=np.zeros_like(a);hit[idx]=a[idx]+(b[idx]-a[idx])*((h-a[idx,1])/(b[idx,1]-a[idx,1]))[:,None];segs=[]
 for row in np.unique(idx//3):
  loc=idx[idx//3==row]
  if len(loc)==2:segs.append(hit[loc][:,[0,2]])
 if not segs:return 0.
 seg=np.array(segs);a=seg[:,0]-o;b=seg[:,1]-seg[:,0];v=np.array([np.sin(theta),np.cos(theta)]);den=v[0]*b[:,1]-v[1]*b[:,0];valid=abs(den)>1e-10;rr=np.divide(a[:,0]*b[:,1]-a[:,1]*b[:,0],den,out=np.zeros_like(den),where=valid);u=np.divide(a[:,0]*v[1]-a[:,1]*v[0],den,out=np.zeros_like(den),where=valid);good=valid&(rr>0)&(u>=0)&(u<=1);return rr[good].max() if good.any() else 0.
# Fit yoke ring order and keep original fabric lapel/turned edge. Extend back collar only as needed.
angles=np.arange(100)*2*np.pi/100;origin=np.array([0,.016]);st=np.array([0,.11,.23,.36,.50,.64,.76,.86,.93,.975,1.]);neck_tree=cKDTree(PP[10]);skin_dense=np.zeros((len(PP[10]),len(jn)))
for l in range(4):np.add.at(skin_dense,(np.arange(len(PP[10])),JJ[10][:,l]),WW[10][:,l])
for n0,t in enumerate(st):
 ids=np.arange(4767+100*n0,4867+100*n0);v=PP[0][ids].copy();back=(1-np.cos(angles))/2;v[:,1]+=.013*t*t*back;v[:,1]-=.004*t*t*(1-back)
 for j,ang in enumerate(angles):
  q=v[j,[0,2]]-origin;rad=np.linalg.norm(q);theta=np.arctan2(q[0],q[1]);required=ray_section(PP[10],F[10],v[j,1],origin,theta)
  if required>0:
   desired=required+.0065+.002*np.sin(np.pi*t)
   if rad<desired:v[j,[0,2]]=origin+q/max(rad,1e-9)*desired
 PP[0][ids]=v
 # match neckline's deformation to true skin: prevent pose-dependent separation.
 dist,ni=neck_tree.query(v,k=4);wt=1/np.maximum(dist,.001)**2;wt/=wt.sum(1,keepdims=True);target=np.sum(skin_dense[ni]*wt[:,:,None],axis=1);old=np.zeros((len(ids),len(jn)))
 for l in range(4):np.add.at(old,(np.arange(len(ids)),JJ[0][ids,l]),WW[0][ids,l])
 z=ss(t,.45,.90);ww=old*(1-z)+target*z;js=np.argsort(-ww,axis=1)[:,:4];ww=np.take_along_axis(ww,js,1);JJ[0][ids]=js;WW[0][ids]=ww/ww.sum(1,keepdims=True)
# Turned inner edge follows outer ring; keep width small to avoid skin clipping.
outer=np.arange(5767,5867);inner=np.arange(5867,5967);PP[0][inner]=PP[0][outer];qq=PP[0][outer][:,[0,2]]-origin;PP[0][inner[:,None],[0,2]]=origin+qq*(1-.0025/np.maximum(np.linalg.norm(qq,axis=1),.01))[:,None];PP[0][inner,1]-=.003;JJ[0][inner]=JJ[0][outer];WW[0][inner]=WW[0][outer]
# Smooth outer waist under belt, fit sash as a continuous closed wrap. Same belt-region skin weights on layers.
# Keep a narrow waist (about 30-32cm external width); prevent both under-garments from cutting through the sash.
waist_center=np.array([0,-.014]);
for cid in [0,247,3718,3758,3382,3467,3553,3639]:
 a=co[cid];v=PP[0][a];y=v[:,1];f=ss(y,.205,.265)*(1-ss(y,.348,.395));v[:,0]*=1-.065*f;v[:,2]=-.014+(v[:,2]+.014)*(1-.065*f);PP[0][a]=v
# Red belt outer shell: enough clearance for folded fabric; preserve geometry detail and clasp.
a=co[324];v=PP[0][a];q=v[:,[0,2]]-waist_center;v[:,0]*=1.09;v[:,2]=-.014+(v[:,2]+.014)*1.09;PP[0][a]=v
for cid in [3364,422,458]:
 a=co[cid];v=PP[0][a];t=ss(v[:,1],.19,.29);v[:,0]*=1+.09*t;v[:,2]=-.014+(v[:,2]+.014)*(1+.09*t);PP[0][a]=v
PP[0][paper,0]*=1.09;PP[0][paper,2]=-.014+(PP[0][paper,2]+.014)*1.09
# Equal seam-region blend of pelvis and lower spine across shirt, sash and skirt.
for cid in [0,247,3718,3758,324,3364,422,458,3382,3467,3553,3639]:
 a=co[cid];y=PP[0][a,1];t=ss(y,.18,.258)*(1-ss(y,.355,.43))
 if cid==324:t[:]=1
 dense=np.zeros((len(a),len(jn)))
 for l in range(4):np.add.at(dense,(np.arange(len(a)),JJ[0][a,l]),WW[0][a,l])
 dense*=1-t[:,None];dense[:,1]+=.34*t;dense[:,2]+=.66*t;js=np.argsort(-dense,axis=1)[:,:4];ww=np.take_along_axis(dense,js,1);JJ[0][a]=js;WW[0][a]=ww/ww.sum(1,keepdims=True)
# Groom: fine meridional fibre flow with pole at tie; preserve hair meshes and ribbon identity.
PP[13]=ha(P[13]);
for i in [2895,3038,3140]:
 a=co[i];p=P[0][a];PP[0][a]=p+(ha(p)-p)*ss(p[:,1],.60,.818)[:,None]
cap=hc[0];center=np.array([0,.810,.025]);tie=P[0][co[2895]].mean(0);axis=tie-center;axis/=np.linalg.norm(axis);e1=np.array([0.,1.,0.])-axis*axis[1];e1/=np.linalg.norm(e1);e2=np.cross(axis,e1);q=P[13][cap]-center;q/=np.linalg.norm(q,axis=1)[:,None];UU[13][cap]=np.c_[np.arctan2(q@e2,q@e1)/(2*np.pi)+.5,np.arccos(np.clip(q@axis,-1,1))/np.pi]
for i,a in hc.items():
 if i==0:continue
 p=P[13][a];_,_,axes=np.linalg.svd(p-p.mean(0),full_matrices=False);q=(p-p.mean(0))@axes.T;UU[13][a]=np.c_[.18+.64*(q[:,1]-q[:,1].min())/(np.ptp(q[:,1])+1e-9),(q[:,0]-q[:,0].min())/(np.ptp(q[:,0])+1e-9)]
rng=np.random.default_rng(1208);size=1024;u=np.arange(size)/size;vv=np.linspace(0,1,512)[:,None];a=gaussian_filter1d(rng.normal(size=size),.65,mode='wrap');a/=a.std();c=gaussian_filter1d(rng.normal(size=size),7,mode='wrap');c/=c.std();ix=((u[None,:]+.002*np.sin(2*np.pi*vv)*np.sin(2*np.pi*u[None,:]*3))*size).astype(int)%size;val=36+3*a[ix]+2.1*c[ix]+1.2*np.sin(2*np.pi*vv+2*np.pi*u[None,:]*5);hair=Image.fromarray(np.uint8(np.clip(np.stack([val*1.02,val*.93,val*.85],-1),0,255)))
arr=[list(PP[13]),list(NN[13]),list(UU[13]),list(CC[13]),list(JJ[13]),list(WW[13])];cache={};caps=set(cap)
for tri in FF[13]:
 u=UU[13][tri,0]
 if np.ptp(u)>.5 and all(i in caps for i in tri):
  for j,i in enumerate(tri):
   if UU[13][i,0]<u.max()-.5:
    if i not in cache:
     cache[i]=len(arr[0]);
     for k0,a in enumerate(arr):a.append(np.array(a[i])+([1.,0.] if k0==2 else 0))
    tri[j]=cache[i]
PP[13],NN[13],UU[13],CC[13],JJ[13],WW[13]=map(np.array,arr)
parents={c:i for i,n in enumerate(d['nodes']) for c in n.get('children',[])};joints=d['skins'][0]['joints'];ib=read(d['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float)
def local(n):
 if 'matrix'in n:return np.array(n['matrix']).reshape(4,4).T
 m=np.eye(4);m[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
def globs(nodes):
 @lru_cache(None)
 def f(i):return f(parents[i])@local(nodes[i]) if i in parents else local(nodes[i])
 return [f(i) for i in range(len(nodes))]
oldg=globs(d['nodes']);rest=oldg[joints[0]]@ib[0];scale0=rest[1,1];piv=np.linalg.inv(ib)[:,:3,3];newib=ib.copy();cr=max(PP[8][:,1].max(),PP[11][:,1].max());ch=PP[8][:,1].min();sc=1.59/(scale0*(cr-foot));bs=.7/sc;grip=piv[63];bm=(WW[0]*np.isin(JJ[0],[62,63,64,65,66])).sum(1)>.99;PP[0][bm]=grip+bs*(P[0][bm]-grip)
def move(j,p):
 i=joints[j];g0=globs(doc['nodes']);t=(rest@np.r_[p,1])[:3];doc['nodes'][i]['translation']=(np.linalg.inv(g0[parents[i]])@np.r_[t,1])[:3].tolist();newib[j]=np.linalg.inv(globs(doc['nodes'])[i])@oldg[i]@ib[j]
for i in [64,65,66]:move(i,grip+bs*(piv[i]-grip))
for i in [49,50]:move(i,ha(piv[i]))
stow=belt(piv[61:62])[0];stow[0]*=1.09;stow[2]=-.014+(stow[2]+.014)*1.09;move(61,stow);arm=doc['nodes'][68];arm['scale']=[sc]*3;arm['translation']=[0,-sc*(scale0*foot+rest[1,3]),0]
for i in range(len(PP)):
 n=N[i]+normals(PP[i][:len(P[i])],F[i])-normals(P[i],F[i]);n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-9);NN[i][:len(n)]=n
 if i==13:
  for a,c in cache.items():NN[i][c]=NN[i][a]
for i,fa in [(3,[.045,.032,.023,1]),(4,[.037,.026,.020,1]),(5,[.048,.033,.024,1]),(7,[.26,.24,.21,1])]:doc['materials'][i]['pbrMetallicRoughness']['baseColorFactor']=fa
def view(raw,target=None):
 buf.extend(b'\0'*((-len(buf))%4));o=len(buf);buf.extend(raw);v={'buffer':0,'byteOffset':o,'byteLength':len(raw)}
 if target:v['target']=target
 doc['bufferViews'].append(v);return len(doc['bufferViews'])-1
def attr(a,t,c,target=None,bounds=False):
 a=np.asarray(a,dtype=ct[c]);q={'bufferView':view(a.tobytes(),target),'componentType':c,'count':len(a),'type':t}
 if bounds:q.update(min=a.min(0).astype(float).tolist(),max=a.max(0).astype(float).tolist())
 doc['accessors'].append(q);return len(doc['accessors'])-1
for i,p in enumerate(doc['meshes'][0]['primitives']):
 a=p['attributes'];a['POSITION']=attr(PP[i],'VEC3',5126,34962,True);a['NORMAL']=attr(NN[i],'VEC3',5126,34962)
 if i in [0,13]:a['JOINTS_0']=attr(JJ[i],'VEC4',5121,34962);a['WEIGHTS_0']=attr(WW[i],'VEC4',5126,34962)
 if i==13:a['TEXCOORD_0']=attr(UU[i],'VEC2',5126,34962);a['COLOR_0']=attr(CC[i],'VEC3',5126,34962);p['indices']=attr(FF[i].ravel(),'SCALAR',5123,34963)
 a.pop('TANGENT',None)
doc['skins'][0]['inverseBindMatrices']=attr(newib.transpose(0,2,1).reshape(-1,16),'MAT4',5126);raw=io.BytesIO();hair.save(raw,format='PNG');doc['images'][8]['bufferView']=view(raw.getvalue());doc['images'][8]['name']='Sodan V4 | fine directional fibres';doc['meshes'][0]['name']='Sodan | Vita fitted review V4';doc['asset']['generator']='HONRO Vita V4 review'
# Compact only superseded mesh buffers; animation accessor contents untouched.
ua=set()
for p in doc['meshes'][0]['primitives']:ua.update(p['attributes'].values());ua.add(p['indices'])
for sk in doc['skins']:ua.add(sk['inverseBindMatrices'])
for an in doc['animations']:
 for sm in an['samplers']:ua.update([sm['input'],sm['output']])
ma={v:i for i,v in enumerate(sorted(ua))};doc['accessors']=[doc['accessors'][i] for i in sorted(ua)]
for p in doc['meshes'][0]['primitives']:p['attributes']={k:ma[v] for k,v in p['attributes'].items()};p['indices']=ma[p['indices']]
for sk in doc['skins']:sk['inverseBindMatrices']=ma[sk['inverseBindMatrices']]
for an in doc['animations']:
 for sm in an['samplers']:sm['input']=ma[sm['input']];sm['output']=ma[sm['output']]
uv=sorted(set(a['bufferView'] for a in doc['accessors'])|set(i['bufferView'] for i in doc['images']));mv={v:i for i,v in enumerate(uv)};compact=bytearray();views=[]
for i in uv:
 v=copy.deepcopy(doc['bufferViews'][i]);o=v.get('byteOffset',0);compact.extend(b'\0'*((-len(compact))%4));v['byteOffset']=len(compact);v['buffer']=0;compact.extend(buf[o:o+v['byteLength']]);views.append(v)
doc['bufferViews']=views
for a in doc['accessors']:a['bufferView']=mv[a['bufferView']]
for i in doc['images']:i['bufferView']=mv[i['bufferView']]
compact.extend(b'\0'*((-len(compact))%4));doc['buffers']=[{'byteLength':len(compact)}];meta=json.dumps(doc,separators=(',',':')).encode();meta+=b' '*((-len(meta))%4);path=OUT/'sodan-vita-fit-v4.glb';path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(meta)+8+len(compact))+struct.pack('<I4s',len(meta),b'JSON')+meta+struct.pack('<I4s',len(compact),b'BIN\0')+compact);print('exported',path,flush=True)
# Diagnostic renderer, skinned directly using original animation samplers.
def posed(vs,ns,js,ws,model,ibs,pose=None):
 nodes=copy.deepcopy(model['nodes'])
 if pose:
  an=next(a for a in d['animations'] if a['name']==pose[0]);time=pose[1]
  for c in an['channels']:
   tar=c['target'];sm=an['samplers'][c['sampler']];ts=read(sm['input']).ravel();val=read(sm['output']);t=np.clip(time,ts[0],ts[-1]);j=max(0,min(len(ts)-2,np.searchsorted(ts,t,side='right')-1));f=(t-ts[j])/max(1e-9,ts[j+1]-ts[j]) if len(ts)>1 else 0
   if len(ts)==1:q=val[0]
   elif sm.get('interpolation')=='STEP':q=val[j if t<ts[-1] else -1]
   elif tar['path']=='rotation':q=Slerp([0,1],Rotation.from_quat(val[j:j+2]))([f]).as_quat()[0]
   else:q=val[j]*(1-f)+val[j+1]*f
   nodes[tar['node']][tar['path']]=q.tolist()
 gs=globs(nodes);m=np.array([gs[j]@ibs[i] for i,j in enumerate(joints)]);pp=[];nn=[]
 for p,n,j,w in zip(vs,ns,js,ws):
  mat=(m[j]*w[:,:,None,None]).sum(1);pp.append(np.einsum('nij,nj->ni',mat[:,:3,:3],p)+mat[:,:3,3]);q=np.einsum('nij,nj->ni',mat[:,:3,:3],n);nn.append(q/np.maximum(np.linalg.norm(q,axis=1)[:,None],1e-9))
 return pp,nn
tex=[];fac=[];alpha=[];double=[]
for p in ps:
 m=d['materials'][p['material']];s=m['pbrMetallicRoughness'];fac.append(s.get('baseColorFactor',[1,1,1,1]));alpha.append(int(m.get('alphaMode','OPAQUE')!='OPAQUE'));double.append(m.get('doubleSided',False))
 if 'baseColorTexture'in s:
  im=d['images'][d['textures'][s['baseColorTexture']['index']]['source']];v=d['bufferViews'][im['bufferView']];tex.append(np.asarray(Image.open(io.BytesIO(b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGBA')).astype(np.float32)/255)
 else:tex.append(np.ones((1,1,4),np.float32))
tex2=tex.copy();tex2[13]=np.asarray(hair.convert('RGBA')).astype(np.float32)/255;fac2=[doc['materials'][p['material']]['pbrMetallicRoughness'].get('baseColorFactor',[1,1,1,1]) for p in ps]
def render(ver,ang,body=False,pose=None,w=400,h=480):
 if ver==3:p,n=posed(P,N,J,W,d,ib,pose);f=F;uv=UV;cl=C;tx=tex;fa=fac
 else:p,n=posed(PP,NN,JJ,WW,doc,newib,pose);f=FF;uv=UU;cl=CC;tx=tex2;fa=fac2
 a=np.deg2rad(ang);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);light=np.array([-.35,.55,.76]);light/=np.linalg.norm(light);center=np.array([0,.79,.05]) if body else np.array([0,1.46,.045]);scale=h/(1.80 if body else .40);im=np.full((h,w,3),[32,34,39],np.uint8);dep=np.full((h,w),-1e9)
 for i,(v,no,tri) in enumerate(zip(p,n,f)):
  q=(v-center)@R.T;q[:,0]=q[:,0]*scale+w/2;q[:,1]=-q[:,1]*scale+h/2;u=uv[i].copy();tt=tx[i]
  if i==13:u[:,0]/=2;tt=np.concatenate([tt,tt],axis=1)
  raster(im,dep,q,no@R.T,u,cl[i],tri,tt,np.asarray(fa[i]),alpha[i],double[i],light)
 return Image.fromarray(im)
def sheet(ims,labs,name,cols):
 w,h=ims[0].size;rows=(len(ims)+cols-1)//cols;im=Image.new('RGB',(w*cols,(h+27)*rows),(22,24,28));dr=ImageDraw.Draw(im)
 for i,(p,l) in enumerate(zip(ims,labs)):x=i%cols*w;y=i//cols*(h+27);im.paste(p,(x,y+27));dr.text((x+10,y+7),l,fill=(235,235,235))
 im.save(OUT/name,quality=94)
def sect(p,f,y):
 t=p[f];a=t.reshape(-1,3);bb=t[:,[1,2,0]].reshape(-1,3);ok=((a[:,1]<=y)&(bb[:,1]>y))|((bb[:,1]<=y)&(a[:,1]>y));a=a[ok];bb=bb[ok];return a+(bb-a)*((y-a[:,1])/(bb[:,1]-a[:,1]))[:,None]
def spans(p,f,y):
 a=sect(p,f,y);return np.ptp(a,axis=0)[[0,2]].tolist() if len(a) else None
def subset(ids):return F[0][np.isin(F[0],np.concatenate([co[i] for i in ids])).all(1)]
def stat(p,scale,offset,v):
 f=foot*scale+offset;cr=max(p[8][:,1].max(),p[11][:,1].max());ch=p[8][:,1].min();return {'stature_m':float(cr-f),'head_vertical_m':float(cr-ch),'head_count':float((cr-f)/(cr-ch)),'hair_inclusive_m':float(p[13][:,1].max()-f),'bell_aabb_m':np.ptp(p[0][bm],axis=0).tolist(),'belt_section_m':spans(p[0],subset([324]),(.19+(.119 if v==4 else 0))*scale+offset),'skirt_top_section_m':spans(p[0],subset([3382,3467,3553,3639]),(.17+(.119*ss(.17,-.30,.18) if v==4 else 0))*scale+offset),'shoulder_section_m':spans(p[0],subset([0,247,3718,3758,4767]),(.61 if v==3 else .59)*scale+offset),'neck_section_m':spans(p[10],F[10],(.769 if v==3 else .763)*scale+offset)}
if __name__=='__main__':
 p0,_=posed(P,N,J,W,d,ib);p1,_=posed(PP,NN,JJ,WW,doc,newib);old=stat(p0,scale0,rest[1,3],3);new=stat(p1,scale0*sc,rest[1,3]*sc+arm['translation'][1],4);report={'source_sha256':hashlib.sha256(Path(__file__).with_name('sodan-vita-fit-v3.glb').read_bytes()).hexdigest(),'output_sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'animations':len(doc['animations']),'joints':len(joints),'triangles':sum(len(f) for f in FF),'head_scale':hs.tolist(),'actor_scale':sc,'old':old,'new':new,'bell_ratio':(np.array(new['bell_aabb_m'])/old['bell_aabb_m']).tolist(),'changed_nodes':[doc['nodes'][i]['name'] for i in range(len(doc['nodes'])) if doc['nodes'][i]!=d['nodes'][i]]};(OUT/'measurements.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2),flush=True)
 sheet([render(v,a,w=400,h=460) for v in [3,4] for a in [0,40,90,180]],[f'V{v} / {a} deg' for v in [3,4] for a in [0,40,90,180]],'face-comparison.jpg',4)
 sheet([render(v,a,True,('Idle',.3),w=380,h=560) for v in [3,4] for a in [0,40,90,180]],[f'V{v} / Idle / {a} deg' for v in [3,4] for a in [0,40,90,180]],'body-comparison.jpg',4)
 sheet([render(v,25,True,pose,w=380,h=560) for v in [3,4] for pose in [('Idle',1.),('BellRite',.5),('Spirit',.5)]],[f'V{v} / {pose[0]}' for v in [3,4] for pose in [('Idle',1.),('BellRite',.5),('Spirit',.5)]],'pose-comparison.jpg',3)
