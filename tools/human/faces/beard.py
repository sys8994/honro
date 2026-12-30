import sys;S=__import__('os').environ['HONRO_FACE_WORK'].rstrip('/')+'/';sys.path.insert(0,S)
from lib import *
from scipy.spatial import cKDTree
rng=np.random.default_rng(7)
ms=load('damheo');H=[m for m in ms if 'Head' in m['name']][0];B=[m for m in ms if 'eard' in m['name']][0]
P=H['P'];N=H['N'];sel=(P[:,2]>.03)&(P[:,1]<1.52)&(P[:,1]>1.40);T=cKDTree(P[sel]);PP,NN=P[sel],N[sel]
def surf(x,y):
  q=PP[(np.abs(PP[:,0]-x)<.004)&(np.abs(PP[:,1]-y)<.004)]
  z=q[:,2].max() if len(q) else .1
  return np.array([x,y,z])
def push(p,d):
  # stay in front of the skin
  dist,i=T.query(p);n=NN[i];h=(p-PP[i])@n
  return p+n*max(0,d-h) if dist<.02 else p
V=[];U=[];I=[];No=[]
def lock(path,w,t,u):
  path=np.array(path);n=len(path);b=sum(map(len,V));vs=[]
  for r in range(n-1):
    d=path[min(r+1,n-1)]-path[max(r-1,0)];d/=np.linalg.norm(d);out=np.array([path[r][0]*9,.15,1.]);out-=d*(out@d);out/=np.linalg.norm(out);s=np.cross(d,out)
    f=[.18,.72,1,.74,.40][r];
    for a in range(4):
      c,q=[(1,0),(0,1),(-1,0),(0,-1)][a];vs.append(path[r]+s*w*f*c+out*t*f*q);No.append(s*c*.9+out*(q if q else .55));U.append((u+[.0,.09,.18,.09][a],.08+.70*r/(n-1)))
  vs.append(path[-1]);No.append(out);U.append((u+.09,.84));V.append(np.array(vs))
  for r in range(n-2):
    for a in range(4):
      A,Bb=b+r*4+a,b+r*4+(a+1)%4;I.extend([(A,Bb,A+4),(Bb,Bb+4,A+4)])
  tip=b+(n-1)*4
  for a in range(4):I.append((b+(n-2)*4+a,b+(n-2)*4+(a+1)%4,tip))
# chin: three rows, the lower the longer, all drawn to one point
rows=[(1.4585,[-.012,0.0,.012],.030),(1.4505,[-.0215,-.0125,-.004,.0045,.013,.0215],.045),(1.4425,[-.024,-.0165,-.0085,0.,.0085,.0165,.024],.050)]
rows.append((1.434,[-.010,.010],.044))
for y,xs,L in rows:
  for x in xs:
    x+=rng.normal(0,.0012);yy=y+rng.normal(0,.0012)-abs(x)*.05;r=surf(x,yy+.004);r[2]-=.0015;ln=L*(1-.42*(abs(x)/.024)**1.5)*rng.uniform(.88,1.12);bend=rng.normal(0,.0022)
    pts=[]
    for k in range(6):
      t=k/5;p=np.array([x*(1-.62*t**1.15)+bend*np.sin(t*3.1),r[1]-ln*t,r[2]+.0060*np.sin(min(1,t*1.5)*1.57)-.004*t*t+(.103-r[2])*.75*t**1.6]);p[2]=min(p[2],.1245)
      pts.append(push(p,.0014) if k else p)
    lock(pts,.0040,.0021,rng.uniform(.05,.8))
for sg in (-1,1):
  for j,(x0,y0,x1,y1) in enumerate([(.004,1.4985,.0265,1.4835),(.010,1.4965,.0335,1.4735),(.0175,1.4945,.0355,1.466)]):
    pts=[]
    for k in range(6):
      t=k/5;x=x0+(x1-x0)*t;y=y0+(y1-y0)*(t**1.7);p=surf(sg*x,max(y,1.462));p[1]=y;p[2]+=.0004;pts.append(push(p,.0012) if k else p-[0,0,.001])
    lock(pts,.0027,.0015,rng.uniform(.05,.8))
V=np.concatenate(V);U=np.array(U);No=np.array(No);No/=np.linalg.norm(No,axis=1)[:,None];I=np.array(I)
print(len(V),len(I),V.min(0),V.max(0))
n=540-len(V);assert n>=0 and len(I)<=880
V=np.r_[V,np.repeat(V[-1:],n,0)];U=np.r_[U,np.repeat(U[-1:],n,0)];No=np.r_[No,np.repeat(No[-1:],n,0)]
json.dump({B['name']:dict(p=V.round(6).ravel().tolist(),n=No.round(5).ravel().tolist(),i=I.ravel().tolist(),u=U.round(5).ravel().tolist())},open(S+'../base/_p/hair_damheo.json','w'))
