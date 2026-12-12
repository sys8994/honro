"""Seolo: preserve user face, sculpt rear neck into shoulder and shape nape to reference.
Reproducible GLB-only correction. All coordinates are shipping bind-world metres.
"""
import sys, json,struct,hashlib,io
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, distance_transform_edt
from scipy.spatial import cKDTree
from PIL import Image
from numba import njit
from seolo_anatomy_glb import GLB,S,T

def smooth(x,a,b):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def norm(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def sha(x):return hashlib.sha256(x).hexdigest()
# The original back profile is approximately -65 mm at 1.53 m and -53 mm at
# 1.44 m. Bring upper nape inward and broaden lower neck/trapezius towards back.
ys=np.array([1.385,1.405,1.425,1.445,1.465,1.485,1.505,1.525,1.545,1.565,1.585,1.605,1.63])
zs=np.array([0,-.014,-.039,-.038,-.028,-.017,-.008,.001,.007,.008,.003,0,0])
curve=PchipInterpolator(ys,zs,extrapolate=False)

def neck_field(P,scale=1.):
 x,y,z=P.T
 rear=smooth(-z,.007,.039);lateral=1-smooth(abs(x),.081,.14)
 d=np.nan_to_num(curve(y),nan=0.)*rear*lateral*scale
 # Broaden base of neck only; maintain face, throat, ear and shoulder ends.
 w=smooth(y,1.385,1.445)*(1-smooth(y,1.475,1.555))*smooth(-z,.007,.030)*lateral
 return P+np.c_[x*(.065*w-.13*(1-smooth(y,1.423,1.457))*smooth(y,1.38,1.41)*smooth(-z,.007,.032))*scale,np.zeros(len(P)),d]

def transport(P,N,fn):
 eps=.00008;J=np.empty((len(P),3,3))
 for j in range(3):
  d=np.zeros(3);d[j]=eps;J[:,:,j]=(fn(P+d)-fn(P-d))/(2*eps)
 assert np.min(np.linalg.det(J))>.16, np.min(np.linalg.det(J))
 return norm(np.linalg.solve(J.transpose(0,2,1),N[:,:,None])[:,:,0])

def triangle_stats(P,Q,F):
 A=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);B=np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]]);s=np.linalg.norm(A,axis=1);ok=s>1e-10;ratio=np.linalg.norm(B[ok],axis=1)/s[ok];dot=np.sum(A[ok]*B[ok],axis=1);return int(np.sum(dot<=0)),float(ratio.min())

def normals_change(P,Q,N,F):
 _,w=np.unique(np.round(P,6),axis=0,return_inverse=True)
 def accum(V):
  f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);a=np.zeros((w.max()+1,3))
  for j in range(3):np.add.at(a,w[F[:,j]],f)
  return norm(a[w])
 return norm(N+accum(Q)-accum(P))

@njit(cache=True)
def ray_surface(P,F,yy,theta):
 # Ray through actual triangle at fixed Y. x/z plane origin at (0,-.002).
 dx=np.sin(theta);dz=np.cos(theta);best=-1.
 for k in range(len(F)):
  a=P[F[k,0]];b=P[F[k,1]];c=P[F[k,2]]
  if yy<min(a[1],b[1],c[1]) or yy>max(a[1],b[1],c[1]):continue
  # Solve for barycentrics from y and transverse projection.
  ay=a[1]-yy;by=b[1]-yy;cy=c[1]-yy
  at=a[0]*dz-(a[2]+.002)*dx;bt=b[0]*dz-(b[2]+.002)*dx;ct=c[0]*dz-(c[2]+.002)*dx
  det=(by-ay)*(ct-at)-(cy-ay)*(bt-at)
  if abs(det)<1e-13:continue
  u=(-ay*(ct-at)+(cy-ay)*at)/det;v=(-(by-ay)*at+ay*(bt-at))/det
  if u>=-1e-6 and v>=-1e-6 and u+v<=1.000001:
   p=a+u*(b-a)+v*(c-a);r=p[0]*dx+(p[2]+.002)*dz
   if r>best:best=r
 return best

def weld_rear_seam(P,Q,N,F):
 # Pair the two UV-split copies of actual boundary edges, not nearby interior vertices.
 U,ix=np.unique(np.round(Q,6),axis=0,return_inverse=True);f=ix[F]
 E=np.sort(np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]],axis=1);e,count=np.unique(E,axis=0,return_counts=True);e=e[count==1];pts=U[e].mean(1);sel=(pts[:,1]>1.493)&(pts[:,1]<1.615)&(pts[:,2]<-.023);edges=e[sel];mid=U[edges].mean(1);tree=cKDTree(mid);pairs=[]
 for i,neighbors in enumerate(tree.query_ball_point(mid,.0017)):
  a,b=edges[i]
  if np.linalg.norm(U[a]-U[b])<.0007:continue
  for j in neighbors:
   if j<=i:continue
   c,d=edges[j]
   for c,d in [(c,d),(d,c)]:
    d0=np.linalg.norm(U[a]-U[c]);d1=np.linalg.norm(U[b]-U[d]);
    if max(d0,d1)<.00135 and max(d0,d1)<.45*np.linalg.norm(U[a]-U[b]):pairs.append((d0+d1,i,j,a,b,c,d))
 parent=np.arange(len(U));used=set()
 def root(a):
  while parent[a]!=a:a=parent[a]
  return a
 for _,i,j,a,b,c,d in sorted(pairs):
  if i in used or j in used:continue
  used.update([i,j]);parent[root(a)]=root(c);parent[root(b)]=root(d)
 groups={}
 for a in set(edges.ravel()):groups.setdefault(root(a),[]).append(a)
 target=Q.copy();seamGroups=[]
 for v in groups.values():
  if len(v)<2:continue
  ids=np.flatnonzero(np.isin(ix,v));prior=target[ids].copy();target[ids]=Q[ids].mean(0);rev,ratio=triangle_stats(P,target,F)
  if rev or ratio<.13:target[ids]=prior
  else:seamGroups.append(ids)
 rev,ratio=triangle_stats(P,target,F)
 if rev or ratio<.13:raise ValueError(('rear weld',rev,ratio))
 return target,seamGroups,len(seamGroups)

def run(source,output):
 gl=GLB(source);g=gl.g;orig=bytes(gl.b);allowed=set();prims=g['meshes'][2]['primitives'];records={}
 for i in [0,1,2,3,4]:
  p=prims[i];a=p['attributes'];P=gl.read(a['POSITION'])*S+T;N=norm(gl.read(a['NORMAL']));F=gl.raw(p['indices']).reshape(-1,3).astype('i8');records[i]=(p,a,P,N,F)
 assert sha(gl.src)=='99a563d9141ad755f8d5bd409b24c7942d5ba18c026a0259789f37e577d249ba'
 def write(i,val,ids,bounds=False):
  a=g['accessors'][i];r=gl.raw(i);v=g['bufferViews'][a['bufferView']];allowed.add(a['bufferView']);
  if a.get('normalized'):
   new=np.rint(np.clip(val,-1,1)*np.iinfo(r.dtype).max).astype(r.dtype)
  else:new=val.astype(r.dtype)
  r[ids]=new[ids]
  if bounds:a.update(min=r.min(0).tolist(),max=r.max(0).tolist())
 def store(a,P,Q,N,N2,ids):
  moved=ids[np.linalg.norm(Q[ids]-P[ids],axis=1)>1e-8];nc=ids[np.linalg.norm(N2[ids]-N[ids],axis=1)>1e-6];write(a['POSITION'],(Q-T)/S,moved,True);write(a['NORMAL'],N2,nc);return len(moved)
 scale=1.;metrics={};new={}
 # Test complete affected surfaces before committing. Body collar shares the field,
 # not an independent rear-neck shift; garment outer shoulders are pinned.
 while True:
  bad=False
  for i in [0,2,3,4]:
   _,a,P,N,F=records[i];Q=neck_field(P,scale);idx=np.unique(F);mask=np.zeros(len(P),bool);mask[idx]=True;Q[~mask]=P[~mask];rev,ratio=triangle_stats(P,Q,F)
   if rev or ratio<.13:bad=True
   new[i]=Q;metrics[str(i)]={'reversed':rev,'minAreaRatio':ratio}
  if not bad:break
  scale*=.85
  if scale<.4:raise ValueError(metrics)
 # Refit the upper garment opening to surround the enlarged neck.
 _,a,P,N,F=records[0];Q=new[0];own=np.fromfile(Path(source).with_name('seolo-parts.bin'),'u1')[95:7414];assert len(own)==len(P)
 preFit=Q.copy();ids=np.unique(F);m=ids[np.isin(own[ids],[18,19,20])&(P[ids,1]>1.433)&(P[ids,2]<.006)&(np.abs(P[ids,0])<.085)]
 for k in m:
  old=P[k];p=Q[k];w=smooth(old[1],1.434,1.454)*smooth(-old[2],.002,.028)
  # Raise the center-rear collar 5 mm; its edge is placed on the neck surface.
  y=p[1]+.005*w*(own[k]==20);theta=np.arctan2(p[0],p[2]+.002);r=np.hypot(p[0],p[2]+.002)
  rr=max(ray_surface(new[i],records[i][4],y,theta) for i in [2,3,4]);
  if rr>0:
   r+=w*max(0.,rr+.0038-r);Q[k]=[np.sin(theta)*r,y,np.cos(theta)*r-.002]
 fitted=Q.copy();fitStrength=1.
 while True:
  Q[:]=preFit+(fitted-preFit)*fitStrength;rev,ratio=triangle_stats(P,Q,F)
  if rev==0 and ratio>.13:break
  fitStrength*=.65
  if fitStrength<.1:raise ValueError(('collar',rev,ratio))
 print('collar fit strength',fitStrength)
 metrics['0'].update(reversed=rev,minAreaRatio=ratio)
 # Neck/chest donor penetrated the old wrap below its opening. Tuck only that
 # hidden lower skin into the actual deformed shoulder shell. No throat edits.
 shell=F[np.all(own[F]==20,axis=1)];O=new[2];oldO=records[2][2];fO=records[2][4];before=O.copy();theta=np.arctan2(O[:,0],O[:,2]+.002);angle=np.abs(theta);R=np.hypot(O[:,0],O[:,2]+.002)
 for k in range(len(O)):
  if angle[k]<1.5 or O[k,1]>1.452:continue
  edge=1.426+.025*smooth(angle[k],1.5,2.7);weight=(1-smooth(O[k,1],edge-.016,edge-.002))*smooth(angle[k],1.45,1.88)
  if weight<1e-6:continue
  r=ray_surface(Q,shell,O[k,1],theta[k]);
  if r>0 and R[k]>r-.0018:
   v=R[k]-weight*max(0,R[k]-r+.0018);O[k,0]=np.sin(theta[k])*v;O[k,2]=np.cos(theta[k])*v-.002
 target=O.copy();tuck=1.
 while True:
  O[:]=before+tuck*(target-before);rev,ratio=triangle_stats(oldO,O,fO)
  if rev==0 and ratio>.13:break
  tuck*=.65
  if tuck<.1:raise ValueError(('tuck',rev,ratio))
 metrics['2'].update(reversed=rev,minAreaRatio=ratio);print('under-collar tuck strength',tuck)
 new[3],seamGroups,seamPairs=weld_rear_seam(records[3][2],new[3],records[3][3],records[3][4]);metrics['3'].update(zip(['reversed','minAreaRatio'],triangle_stats(records[3][2],new[3],records[3][4])));print('paired rear UV edges',seamPairs)
 for i in [0,2,3,4]:
  _,a,P,N,F=records[i];Q=new[i];ids=np.unique(F);N2=normals_change(P,Q,N,F) if i in [0,2,3] else transport(P,N,lambda p:neck_field(p,scale));
  if i==3:
   for group in seamGroups:N2[group]=norm(N2[group].mean(0))
  metrics[str(i)]['moved']=store(a,P,Q,N,N2,ids)
 # Construct curved nape edge with discrete, asymmetric tapered locks integrated
 # in the existing scalp topology. Keep all front strands, bun, ears intact.
 _,a,H,HN,HF=records[1];skin=new[3];skin0=records[3][2];F=records[3][4];grid=H[:3840].reshape(32,120,3);Q=H.copy();G=Q[:3840].reshape(32,120,3)
 th=np.arange(120)*2*np.pi/120;ang=np.abs((th+np.pi)%(2*np.pi)-np.pi);deg=np.rad2deg(ang);signed=np.rad2deg(th-np.pi)
 # Character sheet: short pointed nape strands, not a shaved straight line.
 # Main curve climbs behind the ears; center is lower, with a small split and
 # varied lock endpoints. Broad negative lobes are blended into the cap itself.
 base=np.interp(deg,[0,112,125,137,150,165,180],[1.62,1.619,1.608,1.599,1.593,1.588,1.589]);
 for c,amp,w in [(-47,.003,9),(-27,.003,8),(-9,.003,8),(12,.0035,8),(32,.0025,8),(49,.003,7)]:
  base-=amp*np.exp(-((signed-c)/w)**2)
 base+=.0018*np.exp(-(signed/5.5)**2)
 # At rear only. Existing edges already align to ears. Ease the shift over
 # lower half of cap, while using the *new* skin intersections to fit it.
 rear=smooth(deg,112,135)
 for k in range(120):
  if rear[k]<1e-6:continue
  target=grid[-1,k,1]+rear[k]*(base[k]-grid[-1,k,1]);delta=target-grid[-1,k,1]
  for j in range(14,32):
   s=(j-14)/17;w=smooth(s,0,1);old=grid[j,k];y=old[1]+w*delta
   theta=np.arctan2(old[0],old[2]+.002);oldr=np.hypot(old[0],old[2]+.002)
   r0=ray_surface(skin0,F,old[1],theta);r1=ray_surface(skin,F,y,theta)
   if r0<0 or r1<0:continue
   # The outer lip is fine, not a thick shelf. At tips leave 0.4-0.7mm clearance.
   clear=np.clip(oldr-r0,.00045,.0040);tip=smooth(s,.72,1);clear=(1-tip)*clear+tip*.00065
   # A subtle diagonal lean in the final lock gives the nape some hair flow.
   phase=theta+.025*np.sin((signed[k]+10)*np.pi/35)*w*rear[k]
   r=ray_surface(skin,F,y,phase)
   if r<0:r=r1;phase=theta
   radial=(1-rear[k]*w)*oldr+rear[k]*w*(r+clear)
   # For rows near edge make fit exact to surface despite changing skin shape.
   radial=max(radial,r+.00035) if rear[k]>.95 and s>.45 else radial
   G[j,k]=[np.sin(phase)*radial,y,np.cos(phase)*radial-.002]
 rev,ratio=triangle_stats(H,Q,HF)
 assert rev==0 and ratio>.10,('hair',rev,ratio)
 hairN=normals_change(H,Q,HN,HF);metrics['1']={'reversed':rev,'minAreaRatio':ratio,'moved':store(a,H,Q,HN,hairN,np.unique(HF))}
 # Small discrete locks combed toward the nape, based on the rear character sheet.
 # Use real depth intersections: these are not floating planar bangs.
 hp=prims[1];ha=hp['attributes'];Padd=[];Nadd=[];Cadd=[];Uadd=[];Fadd=[]
 # angle in degrees relative to posterior center, ending Y, half width metres, sweep degrees
 guides=[(-54,1.596,.0055,-7),(-33,1.581,.0105,-8),(-9,1.575,.0110,-8),(13,1.582,.0070,5),(31,1.577,.0090,9),(52,1.595,.0060,8)]
 rng=np.random.default_rng(1212)
 for k,(ang,tip,wide,lean) in enumerate(guides):
  t=np.linspace(0,1,15);theta=np.deg2rad(180+ang+lean*t*t);y=tip+.027*(1-t)
  c=np.array([[np.sin(th)*(ray_surface(skin,F,yy,th)+.0015),yy,np.cos(th)*(ray_surface(skin,F,yy,th)+.0015)-.002] for yy,th in zip(y,theta)])
  # Variable thin oval section with rooted beginning and natural tapered tip.
  # Rear-facing axis points radially outward, not toward camera.
  tangent=norm(np.gradient(c,axis=0));rad=norm(np.c_[np.sin(theta),np.zeros_like(theta),np.cos(theta)]);side=norm(np.cross(rad,tangent));out=norm(np.cross(tangent,side));
  envelope=(.48+.52*smooth(t,0,.18))*np.maximum((1-t)**.76,.035);width=wide*envelope;thick=.00095*envelope
  phi=np.arange(8)*2*np.pi/8;co=np.cos(phi);si=np.sin(phi);rings=c[:,None]+width[:,None,None]*co[None,:,None]*side[:,None]+thick[:,None,None]*si[None,:,None]*out[:,None]
  # Root belongs to the cap. Ensure all exposed lower rings sit against the skin.
  for j in range(len(t)):
   if t[j]<.22:continue
   for l in range(8):
    v=rings[j,l];tt=np.arctan2(v[0],v[2]+.002);r=ray_surface(skin,F,v[1],tt);cur=np.hypot(v[0],v[2]+.002)
    if r>=0 and cur<r+.00025:
     rings[j,l,[0,2]]=[np.sin(tt)*(r+.00025),np.cos(tt)*(r+.00025)-.002]
  pp=rings.reshape(-1,3);nn=norm((co[None,:,None]*side[:,None]/width[:,None,None]+si[None,:,None]*out[:,None]/thick[:,None,None]).reshape(-1,3));uv=np.c_[np.tile(np.arange(8)/8,len(t)),.51+.49*np.repeat(t,8)]
  col=np.broadcast_to(np.array([.016,.0148,.0138])*(1+rng.uniform(-.07,.07)),(len(pp),3)).copy();ff=[]
  for j in range(len(t)-1):
   for l in range(8):
    a0=j*8+l;b=j*8+(l+1)%8;ff.extend([[a0,b,a0+8],[b,b+8,a0+8]])
  pp=np.r_[pp,c[[0,-1]]];nn=np.r_[nn,-tangent[0:1],tangent[-1:]];uv=np.r_[uv,[[.5,.51],[.5,1]]];col=np.r_[col,col[[0,-1]]]
  for l in range(8):ff.extend([[len(pp)-2,(l+1)%8,l],[len(pp)-1,(len(t)-1)*8+l,(len(t)-1)*8+(l+1)%8]])
  ff=np.array(ff,dtype='i8');fn=np.cross(pp[ff[:,1]]-pp[ff[:,0]],pp[ff[:,2]]-pp[ff[:,0]]);flip=(fn*nn[ff].mean(1)).sum(1)<0;ff[flip]=ff[flip][:,[0,2,1]]
  off=len(H)+sum(len(x) for x in Padd);Padd.append(pp);Nadd.append(nn);Cadd.append(col);Uadd.append(uv);Fadd.append(ff+off)
 # Extend only hair primitive, leaving all existing attributes byte-exact.
 # Append fresh packed accessors; old arrays are retained for source provenance.
 hairP=np.concatenate(Padd);hairNAdd=np.concatenate(Nadd);hairC=np.concatenate(Cadd);hairUV=np.concatenate(Uadd);hairF=np.concatenate(Fadd)
 originalAttrs={key:gl.raw(i).copy() for key,i in ha.items()};originalIndices=gl.raw(hp['indices']).copy();hairCount=len(H)+len(hairP)
 metrics['1']['newLocks']=len(guides);metrics['1']['newLockVertices']=len(hairP);metrics['1']['newLockTriangles']=len(hairF)
 def append_access(arr,kind,component,normalized=False,target=34962,bounds=False):
  arr=np.ascontiguousarray(arr);gl.b.extend(b'\0'*((-len(gl.b))%4));off=len(gl.b);gl.b.extend(arr.tobytes());g['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':arr.nbytes,'target':target});a={'bufferView':len(g['bufferViews'])-1,'componentType':component,'count':len(arr),'type':kind};
  if normalized:a['normalized']=True
  if bounds:a.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
  g['accessors'].append(a);return len(g['accessors'])-1
 # Delay appending until all base preservation checks are complete.
 newj=np.zeros((len(hairP),4),'u1');newj[:,0]=44;neww=np.zeros((len(hairP),4),'<f4');neww[:,0]=1
 additions={'POSITION':((hairP-T)/S).astype('<f4'),'NORMAL':hairNAdd.astype('<f4'),'COLOR_0':hairC.astype('<f4'),'TEXCOORD_0':hairUV.astype('<f4'),'JOINTS_0':newj,'WEIGHTS_0':neww}
 assert all(originalAttrs[k].shape[1]==v.shape[1] and originalAttrs[k].dtype==v.dtype for k,v in additions.items()),[(k,originalAttrs[k].dtype,v.dtype) for k,v in additions.items()]

 # Rear collar band: reconnect the existing green shoulder shell and narrow
 # ivory lining to the new neck. The front overlap is preserved. UV/skin donor
 # seam under the nape is repainted only in posterior texels.
 skinP=np.concatenate([new[i] for i in [2,3,4]])
 skinF=np.concatenate([records[i][4]+sum(len(new[k]) for k in [2,3,4][:j]) for j,i in enumerate([2,3,4])]);weights=[];joints=[]
 for i in [2,3,4]:
  at=records[i][1];weights.append(gl.read(at['WEIGHTS_0']));joints.append(gl.raw(at['JOINTS_0']).astype(int))
 ws=np.concatenate(weights);js=np.concatenate(joints);tree=cKDTree(skinP)
 # The lining rises behind the neck and blends into the current cream lapels.
 # Keep a narrow exposed ivory edge and green outer cloth below.
 angles=np.deg2rad(np.linspace(66,294,65));rows=9;t=np.linspace(0,1,rows);verts=[];cols=[]
 for j,v in enumerate(t):
  for th in angles:
   ang=abs((th+np.pi)%(2*np.pi)-np.pi);rear=smooth(ang,1.25,2.75);end=smooth(ang,1.12,1.48)
   top=1.457+.010*rear;bottom=1.418+.011*rear;yy=top*(1-v)+bottom*v
   rr=ray_surface(skinP,skinF,yy,th)
   if rr<=0:
    # Open/hidden lower neck surface: interpolate from the nearby joined sections.
    good=[(abs(d)+.06*abs(a),r) for d in [-.006,-.003,0,.003,.006,.012,.02] for a in [-.08,-.04,0,.04,.08] if (r:=ray_surface(skinP,skinF,yy+d,th+a))>0]
    if not good:
     r=ray_surface(new[0],shell,yy,th)
     if r>0:good=[(0,r-.001)]
     else:good=[(abs(d)+.06*abs(a),r) for d in [.025,.03,.04,.05] for a in [-.08,0,.08] if (r:=ray_surface(skinP,skinF,yy+d,th+a))>0]
    if not good:raise ValueError((yy,th))
    good.sort();rr=np.mean([r for _,r in good[:4]])
   cloth=ray_surface(new[0],shell,yy,th);r=rr+.0025+.0012*v
   if cloth>0:r=max(r,cloth+.0018)
   # Embed endpoints in the existing front lapel, not as floating patches.
   r-=.0018*(1-end)
   verts.append([np.sin(th)*r,yy,np.cos(th)*r-.002])
   cream=np.array([.38,.303,.204]);green=np.array([.056,.061,.045]);blend=smooth(v,.18,.35);color=cream*(1-blend)+green*blend;cols.append(color)
 collar=np.array(verts).reshape(rows,len(angles),3);rr=np.hypot(collar[:,:,0],collar[:,:,2]+.002);rsm=gaussian_filter(rr,(.5,1.1),mode='nearest');rr=np.maximum(rr,rsm-.00025)
 collar[:,:,0]=np.sin(angles)[None,:]*rr;collar[:,:,2]=np.cos(angles)[None,:]*rr-.002;collar=collar.reshape(-1,3);colC=np.array(cols);cf=[];nc=len(angles)
 for j in range(rows-1):
  for k in range(nc-1):
   a0=j*nc+k;b0=a0+1;cf.extend([[a0,b0,a0+nc],[b0,b0+nc,a0+nc]])
 cf=np.array(cf,dtype='i8');fn=np.cross(collar[cf[:,1]]-collar[cf[:,0]],collar[cf[:,2]]-collar[cf[:,0]]);rad=collar[cf].mean(1);rad[:,1]=0;rad[:,2]+=.002;flip=(fn*rad).sum(1)<0;cf[flip]=cf[flip][:,[0,2,1]];cn=np.zeros_like(collar);fn=np.cross(collar[cf[:,1]]-collar[cf[:,0]],collar[cf[:,2]]-collar[cf[:,0]])
 for k in range(3):np.add.at(cn,cf[:,k],fn)
 cn=norm(cn);dist,near=tree.query(collar,k=4);w=1/np.maximum(dist,.0004)**2;w/=w.sum(1,keepdims=True);dense=np.zeros((len(collar),len(g['skins'][0]['joints'])))
 for k in range(4):
  np.add.at(dense,(np.arange(len(collar))[:,None],js[near[:,k]]),ws[near[:,k]]*w[:,k,None])
 cj=np.argsort(dense,axis=1)[:,-4:][:,::-1];cw=np.take_along_axis(dense,cj,axis=1);cw/=np.maximum(cw.sum(1,keepdims=True),1e-10)
 collarAttrs={'POSITION':((collar-T)/S).astype('<f4'),'NORMAL':cn.astype('<f4'),'COLOR_0':colC.astype('<f4'),'JOINTS_0':cj.astype('u1'),'WEIGHTS_0':cw.astype('<f4')}
 # Paint a continuous low-frequency skin tone over the previous U-shaped UV
 # repair border. Expand only the posterior island's texel gutters (5 px).
 fp=prims[3];at=fp['attributes'];P=records[3][2];uv=gl.read(at['TEXCOORD_0']);F=records[3][4];mat=g['materials'][fp['material']];imgChanges={}
 def patch_image(index,normal=False):
  img=g['images'][g['textures'][index]['source']];bv=g['bufferViews'][img['bufferView']];off=bv['byteOffset'];pix=np.array(Image.open(io.BytesIO(bytes(gl.b[off:off+bv['byteLength']]))).convert('RGB'));hh,ww=pix.shape[:2];out=pix.copy();weight=np.zeros((hh,ww),np.float32);q=uv*np.array([ww-1,hh-1]);protected=np.zeros((hh,ww),bool)
  for f in F:
   xyz=P[f];a,b,c=q[f];lo=np.maximum(np.floor(np.min([a,b,c],0)).astype(int),0);hi=np.minimum(np.ceil(np.max([a,b,c],0)).astype(int),[ww-1,hh-1]);d=b-a;e=c-a;det=d[0]*e[1]-d[1]*e[0]
   if np.any(hi<lo) or abs(det)<1e-9:continue
   yy,xx=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1];dx=xx-a[0];dy=yy-a[1];r=(dx*e[1]-dy*e[0])/det;v=(d[0]*dy-d[1]*dx)/det;u=1-r-v;ok=(u>=-1e-6)&(r>=-1e-6)&(v>=-1e-6);pts=u[...,None]*xyz[0]+r[...,None]*xyz[1]+v[...,None]*xyz[2];x,y,z=np.moveaxis(pts,-1,0);angle=np.abs(np.arctan2(x,z+.002));w=smooth(angle,1.65,2.2)*smooth(-z,.015,.036)*smooth(y,1.477,1.495)*(1-smooth(y,1.603,1.616));protected[yy[ok&(w<1e-5)],xx[ok&(w<1e-5)]]=True
   sel=ok&(w>weight[yy,xx])&(w>.001)
   if not np.any(sel):continue
   iy,ix=yy[sel],xx[sel];alpha=w[sel,None];Y=y[sel];X=x[sel];oldrgb=pix[iy,ix].astype(float)
   if normal:target=np.broadcast_to([128,128,255],oldrgb.shape)
   else:
    # Colors measured from actual clean rear skin at several heights.
    stops=[1.477,1.49,1.52,1.55,1.58,1.604,1.62];tones=np.array([[216,175,154],[215,173,152],[208,164,142],[208,165,143],[209,164,142],[209,165,143],[209,165,143]])
    target=np.stack([np.interp(Y,stops,tones[:,k]) for k in range(3)],1);target-=4*(np.abs(X)/.065)[:,None]**2;target+=np.clip(oldrgb-target,-2,2)*.45
   out[iy,ix]=np.clip(np.rint(oldrgb*(1-alpha)+target*alpha),0,255).astype('u1');weight[iy,ix]=w[sel]
  dist,nn=distance_transform_edt(weight<=.001,return_indices=True);pad=(dist>0)&(dist<=5.25)&(~protected)&(weight[tuple(nn)]>.25);out[pad]=out[tuple(nn[:,pad])]
  changed=int(np.any(out!=pix,2).sum());assert 1000<changed<hh*ww*.20,changed;mem=io.BytesIO();Image.fromarray(out).save(mem,format='PNG',optimize=True);imgChanges[img['bufferView']]=mem.getvalue();return changed
 changedDiffuse=patch_image(mat['pbrMetallicRoughness']['baseColorTexture']['index']);changedNormal=patch_image(mat['normalTexture']['index'],True)
 # Soften the bottom rows' colour variation toward dark-brown fine hair; use
 # the existing swept fibre texture. Do not paint a dark strip onto the skin.
 # Record posterior profile before and after using actual surface intersections.
 yvals=[1.445,1.465,1.485,1.505,1.525,1.545,1.565,1.585,1.605];profiles=[]
 # Extract all skin primitive triangles. Their shared mapped seams stay coincident.
 for y in yvals:
  oldr=max(ray_surface(records[i][2],records[i][4],y,np.pi) for i in [2,3,4]);nr=max(ray_surface(new[i],records[i][4],y,np.pi) for i in [2,3,4]);profiles.append({'heightM':y,'beforeRearZ':-.002-oldr,'afterRearZ':-.002-nr})
 # Assert no movement in the user's anterior face, unchanged indices/weights,
 # materials, textures, skeleton, and original animation arrays.
 P=records[3][2];assert np.array_equal(new[3][P[:,2]>=-.007],P[P[:,2]>=-.007]);assert np.array_equal(Q[3840:],H[3840:])
 check=bytearray(gl.b)
 for i in allowed:
  v=g['bufferViews'][i];off=v.get('byteOffset',0);length=v['byteLength'];check[off:off+length]=orig[off:off+length]
 assert bytes(check)==orig
 for key,extra in additions.items():
  a=g['accessors'][ha[key]];ha[key]=append_access(np.concatenate([originalAttrs[key],extra]),a['type'],a['componentType'],a.get('normalized',False),bounds=key=='POSITION')
 hp['indices']=append_access(np.r_[originalIndices.ravel(),hairF.ravel()].astype('<u4').reshape(-1,1),'SCALAR',5125,target=34963)
 # Append the rear collar to the same skinned body, preserving primitive indices
 # for HCE face/hair and all original equipment.
 attrs={key:append_access(arr,'VEC4' if key in ('JOINTS_0','WEIGHTS_0') else 'VEC3',5121 if key=='JOINTS_0' else 5126,bounds=key=='POSITION') for key,arr in collarAttrs.items()}
 prims.append({'attributes':attrs,'indices':append_access(cf.astype('<u4').reshape(-1,1),'SCALAR',5125,target=34963),'material':0,'mode':4,'extras':{'name':'Seolo rear neckline continuity'}})
 # Repack only changed image payloads; untouched buffer views byte-identical.
 packed=bytearray()
 for i,v in enumerate(g['bufferViews']):
  raw=imgChanges.get(i,bytes(gl.b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]))
  packed+=b'\0'*((-len(packed))%4);v['byteOffset']=len(packed);v['byteLength']=len(raw);packed+=raw
 packed+=b'\0'*((-len(packed))%4);gl.b=packed
 g['buffers'][0]['byteLength']=len(gl.b)
 g['asset']['extras']['honroReview']='Seolo user face preserved; curved nape and neck/trapezius anatomical correction';j=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*((-len(j))%4);blob=struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(gl.b),len(j),0x4e4f534a)+j+struct.pack('<II',len(gl.b),0x004e4942)+gl.b;Path(output).write_bytes(blob)
 report={'sourceSHA256':sha(gl.src),'sha256':sha(blob),'neckStrength':scale,'primitives':metrics,'profile':profiles,'hairEdgeCenterBeforeM':float(H[31*120+60,1]),'hairEdgeCenterAfterM':float(Q[31*120+60,1]),'hairEdgeMinAfterM':float(Q[31*120+42:31*120+79,1].min()),'anteriorFacePreserved':True,'rigClipsPreserved':True,'rearSeamEdgePairs':seamPairs,'hairCount':hairCount,'collarTriangles':len(cf),'rearDiffusePixelsChanged':changedDiffuse,'rearNormalPixelsChanged':changedNormal,'collarFitStrength':fitStrength,'underCollarTuckStrength':tuck,'joints':len(g['skins'][0]['joints']),'clips':len(g['animations'])};Path(output).with_suffix('.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if __name__=='__main__':run(*sys.argv[1:])
