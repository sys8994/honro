from fit import *
from scipy.interpolate import interp1d

def ss(x,a,b):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def g(x,c,s):return np.exp(-((x-c)/s)**2)
# shared world-space deformation of every donor facial material, keeping UV and eye surfaces together.
def transform(p,strength=1):
 x,y,z=p.T; p=p.copy(); X,Y,Z=p.T; ax=np.abs(x);side=np.sign(x); front=ss(z,.02,.075)
 # lower midface length and a less pointed, oval adult jaw. anchored above the orbits and at upper neck.
 lower=ss(y,.775,.811)*(1-ss(y,.837,.872));Y-=strength*.012*lower
 X*=1+strength*(-.05*g(y,.850,.030)*front+.045*g(y,.805,.019)*front)
 # eye opening: squeeze vertical aperture and soften the exaggerated upward/outward wing; shared by globe, lashes and skin.
 eyeX=.035;eyeY=.877; e=g(ax,eyeX,.022)*g(y,eyeY,.023)*ss(z,.035,.074)
 Y-=strength*.25*(y-eyeY)*e
 X-=strength*.10*(ax-eyeX)*side*e
 Y-=strength*.003*ss(ax,.041,.070)*g(y,.880,.014)*front
 # nose projection with smooth bridge: keep actual donor nose topology and mouth.
 Z+=strength*(.008*g(x,0,.011)*g(y,.854,.018)+.0035*g(x,0,.011)*g(y,.872,.020))*front
 # closer mouth posture, not an unrelated painted patch: lip/inner mouth geometry transforms together.
 mouth=g(y,.833,.015)*g(x,0,.030)*front
 Y-=strength*.17*(y-.833)*mouth
 X+=strength*.13*x*mouth
 Z+=strength*.0025*g(y,.833,.009)*g(x,0,.026)*front
 return p

def skinfit(p,k=1):
 p=p.copy(); x,y,z=p.T; xx=x.copy();yy=y.copy();zz=z.copy()
 # Tuck the authentic donor shoulder/chest into the existing upper torso, no extra skin rings.
 # peripheral shoulder slope down; front chest and cut edge retract into robe, taper to untouched neck.
 shoulder=(1-ss(yy,.766,.795))*ss(abs(xx),.028,.075)
 low=1-ss(yy,.713,.775)
 y-=k*.041*shoulder
 x*=1-k*.09*shoulder
 z-=k*.037*low*ss(zz,.015,.074)
 # slightly turn upper chest backwards, keep natural neck shaft unchanged
 z-=k*.012*(1-ss(yy,.752,.790))*ss(zz,.018,.055)
 return p

# horizontal section of transformed neck mesh: solve intersections using actual donor triangles.
def section(pts,fs,y):
 seg=[]
 for p in pts[fs]:
  hits=[]
  for a,b in zip(p,np.roll(p,-1,axis=0)):
   if (a[1]-y)*(b[1]-y)<0 or (abs(a[1]-y)<1e-9 and abs(b[1]-y)>1e-9):
    q=a+(b-a)*(y-a[1])/(b[1]-a[1]);hits.append(q[[0,2]])
  if len(hits)==2:seg.append(hits)
 return np.array(seg)
def ray_on_sec(segs,angle,origin=np.array([0,.016])):
 v=np.array([np.sin(angle),np.cos(angle)]);a=segs[:,0]-origin;b=segs[:,1]-segs[:,0];den=v[0]*b[:,1]-v[1]*b[:,0];valid=abs(den)>1e-9
 r=np.divide(a[:,0]*b[:,1]-a[:,1]*b[:,0],den,out=np.zeros(len(a)),where=valid);s=np.divide(a[:,0]*v[1]-a[:,1]*v[0],den,out=np.zeros(len(a)),where=valid);ok=valid&(r>0)&(s>=0)&(s<=1)
 return float(np.max(r[ok])) if ok.any() else .037

def candidate(strength=1,fit=1,collar=1):
 PP=[p.copy() for p in P];NN=[n.copy() for n in N]; FF=[f.copy() for f in F];factors=copy.deepcopy(fac)
 for j in range(1,len(PP)):
  PP[j]=skinfit(transform(PP[j],strength),fit)
 # improve base color, subdued brown eyes, reduce cartoon bright orange.
 factors[6]=[.32,.25,.18,1];factors[7]=[.55,.55,.55,1]
 # donor face's texture tone at lower cheek: choose neck pigment against actual face sampled median.
 skin=PP[8]; mask=(skin[:,1]<.838)&(skin[:,1]>.802)&(abs(skin[:,0])<.045)&(skin[:,2]>.040)
 st=UV[8][mask];im=tex[8];vals=im[np.clip((st[:,1]*im.shape[0]).astype(int),0,im.shape[0]-1),np.clip((st[:,0]*im.shape[1]).astype(int),0,im.shape[1]-1),:3];lin=np.where(vals<=.04045,vals/12.92,((vals+.055)/1.055)**2.4);tone=np.median(lin,axis=0)*np.array(factors[8][:3]);factors[10]=[*tone,1];factors[12]=[*tone,1]
 # Refit upper shell neckline against the actual donor cross-section. Original top ring on flat y=.736; fit a higher back collar.
 cloth=P[0];idx=comp[0]; original=cloth[idx]; rim=idx[original[:,1]>.719]; rim=rim[(abs(cloth[rim,0])<.125)&(cloth[rim,2]<.036)]
 # angle from old neck aperture center. forward sides have a lower collar opening.
 p=cloth[rim];angles=np.arctan2(p[:,0],p[:,2]+.045);new=p.copy();
 for i,a in enumerate(angles):
  front=(1+np.cos(a))*.5; y=.778-.024*front**2
  segments=section(PP[10],F[10],y);r=ray_on_sec(segments,a)
  # neck edge just exterior to actual skin with a small intersecting margin to avoid open back slit
  r=max(.014,r-.001)
  new[i]=[np.sin(a)*r,y,.016+np.cos(a)*r]
 # smooth displacement into existing upper garment, local to neckline, preserve shoulders and all other vertices
 # normalized weighted RBF interpolation with exact boundary anchors and near-edge continuity.
 dr=(new-p)*collar
 targets=np.concatenate([comp[i] for i in [0,247,3717,3753]])
 for k in targets:
  v=cloth[k]; dist=np.linalg.norm(p-v,axis=1); m=dist.argmin()
  if dist[m]<1e-6:PP[0][k]=v+dr[m];continue
  w=np.exp(-(dist/.055)**2)/(dist+.006)**2; shift=np.sum(dr*w[:,None],axis=0)/max(w.sum(),1e-10)
  fall=(ss(v[1],.63,.72))*(1-ss(abs(v[0]),.11,.18))*np.exp(-(dist[m]/.075)**2)
  PP[0][k]+=shift*fall
 # front of wrap near the top: retain the V seam but ensure it sits in front of actual chest.
 front_idx=np.concatenate([comp[247],comp[3717],comp[3753]])
 v=PP[0][front_idx];v[:,2]+=collar*.017*ss(v[:,1],.64,.719)*ss(v[:,2],.018,.06)*(1-ss(abs(v[:,0]),.08,.13));PP[0][front_idx]=v
 # fit the original hair cap more closely to the new head, preserving ribbon, tie and side lock identity.
 for id in [1870,2466,2609]:
  i=comp[id];v=PP[0][i];x,y,z=v.T;f=ss(y,.81,.925);x*=1-.065*f
  # bring the large side cap a little toward scalp, retain scalp clearance at crown and forehead
  z+=.004*(1-ss(z,-.025,.04))*g(y,.90,.064)
  PP[0][i]=v
 # preserve original normals away from touched areas, recompute geometry normals for edited regions, welded smoothing across UV duplicates.
 for j in range(len(PP)):
  changed=np.linalg.norm(PP[j]-P[j],axis=1)>1e-7
  if not np.any(changed):continue
  n=normals(PP[j],FF[j]);q=normals(P[j],F[j]);
  # Rotate old authored smooth normals using approximate area-normal delta rather than flattening seams.
  delta=n-q;nn=NN[j]+delta;NN[j]=nn/np.maximum(np.linalg.norm(nn,axis=1)[:,None],1e-9)
 return PP,NN,FF,factors,rim

def sheet(sets,names,path,angles=(0,40,90,180),W=340,H=380):
 canvas=Image.new('RGB',(W*len(angles), (H+28)*len(sets)),(22,24,28));dr=ImageDraw.Draw(canvas)
 for k,(a,n,f,fa) in enumerate(sets):
  ims=render(a,n,f,factors=fa,angles=angles,W=W,H=H)
  dr.text((10,k*(H+28)+6),names[k],fill=(235,237,240))
  for j,im in enumerate(ims):canvas.paste(im,(W*j,k*(H+28)+28))
 canvas.save(path)
if __name__=='__main__':
 sets=[(P,N,F,fac)]; names=['Vita V2 - before']
 for i,(s,fit,c) in enumerate([(0.65,1,1), (1,1,1),(1.35,1,1)]):
  a,n,f,fa,rim=candidate(s,fit,c);sets.append((a,n,f,fa));names.append(f'Candidate {i+1}, facial tuning {s}')
 sheet(sets,names,out/'iteration1.jpg',angles=(0,40,90,180),W=300,H=330)
 print('rim vertices',len(rim),'skin tone',fa[10])
