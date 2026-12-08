"""HONRO Vita V5: local face correction + independently patterned garment surfaces.
Run beside V4 GLB with inspect_v3.py and recipe/fit.py; no external model dependencies.
"""
from pathlib import Path
import numpy as np, json, struct, io, copy, hashlib
from PIL import Image, ImageDraw
from scipy.spatial.transform import Rotation,Slerp
from functools import lru_cache
from numba import njit
BASE=Path(__file__).parent
SRC=BASE/'sodan-vita-fit-v4.glb'
if not SRC.exists():SRC=BASE.parent/'sodan-vita-fit-v4.glb'
OUT=BASE/'v5';OUT.mkdir(exist_ok=True)
# Load GLB using shared accessor / component reader, replace only input path.
exec((BASE/'inspect_v3.py').read_text().split('if __name__')[0].replace("Path(__file__).with_name('sodan-vita-fit-v3.glb')","SRC"))
source=(BASE/'recipe'/'fit.py').read_text();exec(source[source.index('@njit(cache=True)'):source.index('def render(PP')].replace('@njit(cache=True)','@njit(cache=False)'))
PP=[p.copy() for p in P]; NN=[p.copy() for p in N]; FF=[p.copy() for p in F]; JJ=[p.copy() for p in J]; WW=[p.copy() for p in W]; UU=[p.copy() for p in UV]; CC=[p.copy() for p in C]; doc=copy.deepcopy(d);buf=bytearray(b)
ib=read(d['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); joints=d['skins'][0]['joints']; piv=np.linalg.inv(ib)[:,:3,3]
def ss(x,a,b):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def ga(x,c,s):return np.exp(-((x-c)/s)**2)
# Face: same eye surface transformation for the globe overlays and nearby skin.
# Preserve lips, nose tip, ear, jaw, neck, hair, palette, UVs, and topology.
eye_cx=.0368;eye_cy=.8830
for i in [2,3,4,5,6,7,8,11]:
 p=P[i];x,y,z=p.T;sg=np.sign(x);ax=abs(x);v=p.copy()
 if i in (2,3,4,6,7):
  v[:,0]=sg*(eye_cx+(ax-eye_cx)*1.105-.0060);v[:,1]=eye_cy+(y-eye_cy)*1.19
 elif i==5:
  v[:,0]=sg*(ax-.0057);v[:,1]=y+.0020
 else:
  # Local displacement with taper beyond the eye socket, avoid nasal midline and mouth.
  eye=ga(y,eye_cy,.024)*ss(z,.040,.076)*ss(ax,.004,.017)*(1-ss(ax,.077,.093))
  v[:,0]+=sg*((ax-eye_cx)*.105-.0060)*eye;v[:,1]+=(y-eye_cy)*.19*eye
  # Forehead depth, upper face side outline only; fade into nose bridge and scalp.
  front=ss(z,.031,.085);fore=ss(y,.905,.940)*(1-ss(y,.985,1.025))*front
  v[:,2]-=.0140*fore;v[:,0]*=1-.035*fore
 PP[i]=v
for i in [2,3,4,5,6,7,8,11]:
 n=N[i]+normals(PP[i],F[i])-normals(P[i],F[i]);NN[i]=n/np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-12)
# Rebuild clothing using anatomical body cross sections, wrap-panel collars, independently
# shaped sleeves with finished edges, multiple cut-pattern skirt panels. Retain only hands,
# hair ties, bell and paper from the old mixed surface; no old clothing triangles.
co={a.min():a for a in components(P[0],F[0]) if len(a)>4}
keep_ids=np.concatenate([co[k] for k in [2895,3038,3140,3242,3349,3771,4202,4691]])
# retain paper (includes hidden cast paper in source) plus any other bell attachment vertices
paper=(W[0]*np.isin(J[0],[46,61])).sum(1)>.98
bell=(W[0]*np.isin(J[0],[62,63,64,65,66])).sum(1)>.98
keep=np.zeros(len(P[0]),bool);keep[keep_ids]=1;keep|=paper|bell
oldfaces=F[0][keep[F[0]].all(1)];ids=np.unique(oldfaces);mp=np.full(len(P[0]),-1);mp[ids]=np.arange(len(ids))
V=list(P[0][ids]);faces=[tuple(t) for t in mp[oldfaces]];colors=list(C[0][ids]);weights=[];uvs=list(UV[0][ids]);preserved_n=N[0][ids].copy()
for j,w in zip(J[0][ids],W[0][ids]):
 q=np.zeros(len(joints));np.add.at(q,j,w);weights.append(q)
def wt(**kw):
 q=np.zeros(len(joints));
 for k,v in kw.items():q[int(k[1:])]=v
 return q/q.sum()
def wmix(a,b,t):return a*(1-t)+b*t
IV=np.array([.68,.635,.56]);IVD=np.array([.54,.49,.43]);LA=np.array([.30,.255,.34]);LAD=np.array([.20,.17,.24]);RED=np.array([.29,.047,.04]);REDD=np.array([.16,.023,.023]);DARK=np.array([.055,.042,.044]);WRAP=np.array([.52,.49,.45]);SOLE=np.array([.24,.20,.17]);GOLD=np.array([.55,.34,.10]);SKIN=np.array([.49,.28,.19])
def vert(p,c,w,uv=(0,0)):
 i=len(V);V.append(np.array(p));colors.append(np.array(c));weights.append(w);uvs.append(uv);return i
def quad(a,b,c,e):faces.extend([(a,b,c),(a,c,e)])
def strip(rings,closed=True,reverse=False):
 for a,b in zip(rings,rings[1:]):
  for j in range(len(a) if closed else len(a)-1):
   k=(j+1)%len(a)
   if reverse:quad(a[j],a[k],b[k],b[j])
   else:quad(a[j],b[j],b[k],a[k])
def cap(ring,p,c,w,rev=False):
 m=vert(p,c,w)
 for i in range(len(ring)):
  j=(i+1)%len(ring);faces.append((ring[i],ring[j],m) if rev else (ring[j],ring[i],m))
def tw(y,theta=0):
 # torso deformation follows existing spine/neck/clavicle; no hard-coded donor garment weights.
 if y<.33:return wmix(wt(j1=1),wt(j2=1),ss(y,.18,.33))
 if y<.44:return wmix(wt(j2=1),wt(j3=.35,j4=.65),ss(y,.33,.44))
 if y<.63:return wt(j4=1)
 return wmix(wt(j4=1),wt(j47=1),ss(y,.63,.745)*(.9-.45*abs(np.sin(theta))))
# Independent anatomical core as clothed envelope: waist, ribs, shoulder slope.
# Note: no complete nude mesh is exported; exposed neck and hands use original anatomical donor.
# Section widths (half widths) in the same bind-space as the rig.
levels=np.array([.245,.285,.335,.385,.445,.50,.55,.59,.622,.650,.68,.705,.737,.755]);rx=np.array([.127,.125,.122,.130,.145,.159,.168,.178,.180,.151,.111,.074,.055,.050]);rz=np.array([.100,.100,.091,.094,.105,.115,.121,.113,.102,.084,.060,.047,.042,.039]);zc=np.array([-.014,-.016,-.018,-.017,-.012,-.008,-.010,-.012,-.015,-.013,-.006,.005,.014,.016]);
# broad continuous torso, with V neck at front; high back, no high shoulder ridge.
M=64;aa=np.linspace(0,2*np.pi,M,endpoint=False)
def torpoint(y,a,extra=0):
 r=np.interp(y,levels,rx);z=np.interp(y,levels,rz);cz=np.interp(y,levels,zc);front=max(0,np.cos(a));fold=.0045*np.cos(7*a+.8+2*(y-.245))*np.sin(np.pi*np.clip((y-.245)/.46,0,1));return np.array([(r+extra+fold)*np.sin(a),y,cz+(z+extra+fold)*np.cos(a)+.009*front*ga(y,.49,.10)])
# Top perimeter follows a V neckline rather than sculpting high shoulders toward neck.
# Front V extends downward into chest; open front surface shows inner garment.
# Build full core at y<=.61; above that collapse to contoured neck ring, front dip without pinches.
rings=[]
for y in levels[:10]:
 rings.append([vert(torpoint(y,a),IV*(.98+.025*np.cos(5*a+y*9)),tw(y,a),(j/M,y)) for j,a in enumerate(aa)])
for t in [.26,.55,.8,1.]:
 ring=[]
 for j,a in enumerate(aa):
  an=abs(np.arctan2(np.sin(a),np.cos(a)));bottom=torpoint(.65,a); ytop=.760-.036*(1-ss(an,0,1.3));top=np.array([.056*np.sin(a),ytop,.016+.052*np.cos(a)]);q=bottom*(1-t)+top*t
  # blend from body shoulder to actual neck; no protruding flange
  ring.append(vert(q,IV*(1-ss(t,.8,1))+LA*ss(t,.8,1),tw(q[1],a),(j/M,t)))
 rings.append(ring)
strip(rings)
# Deep, diagonal crossed collar/lapels constructed as separate strips along the body surface.
# For any requested front x, find surface z using actual torso section; high collar is independent.
def frontz(x,y):
 # interpolate surface, then allow trim to sit on top of actual torso
 y0=min(y,.65);r=np.interp(y0,levels,rx);z=np.interp(y0,levels,rz);c=np.interp(y0,levels,zc)
 if y>.65:
  t=ss(y,.65,.760);r=r*(1-t)+.056*t;z=z*(1-t)+.052*t;c=c*(1-t)+.016*t
 return c+z*np.sqrt(max(.035,1-(x/max(r,.01))**2))+.009*ga(y,.49,.10)
# Left inner lapel / right outer lapel with width variation and separate violet edging.
def lapel(points,widths,offset,shade=IV):
 points=np.array(points);rs=[]
 for i,((x,y),w) in enumerate(zip(points,widths)):
  tang=points[min(i+1,len(points)-1)]-points[max(0,i-1)];n=np.array([tang[1],-tang[0]])/np.linalg.norm(tang)
  rr=[]
  for j,s in enumerate([-1,-.70,-.48,.45,.75,1.]):
   a,b=np.array([x,y])+n*w*.5*s;z=frontz(a,b)+offset+.002*np.sin(np.pi*(s+1)/2);c=LA if j<3 else shade
   rr.append(vert([a,b,z],c,tw(b),(j/5,i/max(1,len(points)-1))))
  rs.append(rr)
 strip(rs,False)
lapel([(-.039,.741),(-.066,.690),(-.046,.629),(-.012,.566),(.011,.535)],[.039,.048,.063,.068,.050],.008,IVD)
lapel([(.043,.741),(.069,.690),(.053,.626),(.017,.558),(-.036,.477),(-.078,.388),(-.101,.285)],[.041,.052,.064,.076,.082,.073,.056],.016,IV)
# Small rear collar band with a clean lavender edge, conforming neck donor.
rs=[]
for t in [0,.5,1]:
 rr=[]
 for i,a in enumerate(np.linspace(1.02,2*np.pi-1.02,35)):
  y=.729+.030*t;r=.058-.001*t;z=.016+(.053-.001*t)*np.cos(a);rr.append(vert([r*np.sin(a),y,z],LA if t>.5 else IV,tw(y,a)))
 rs.append(rr)
strip(rs,False)
# Fabric tube generator oriented along joint centerline, with smooth anatomical weights.
def tube(centers,rad,cols,ws,n=28,pleat=.0,edge=False):
 centers=np.array(centers);rr=[]
 for i,(p,(r1,r2),c,w) in enumerate(zip(centers,rad,cols,ws)):
  t=centers[min(i+1,len(centers)-1)]-centers[max(0,i-1)];t/=np.linalg.norm(t);u=np.cross(t,[0,0,1]);u/=np.linalg.norm(u);v=np.cross(t,u)
  ring=[]
  for j,a in enumerate(np.linspace(0,2*np.pi,n,endpoint=False)):
   f=1+pleat*np.cos(5*a+i*.5);q=p+u*r1*np.cos(a)*f+v*r2*np.sin(a)*f;ring.append(vert(q,c*(.98+.025*np.cos(a*3+i*.4)),w,(j/n,i/max(1,len(centers)-1))))
  rr.append(ring)
 strip(rr)
 if edge:
  last=rr[-1];c=centers[-1];inner=[vert(c+(np.asarray(V[k])-c)*.92-(centers[-1]-centers[-2])*.055,cols[-1]*.68,ws[-1]) for k in last];strip([last,inner],True,True)
 return rr
for side,a,bj,cj,cl in [(1,6,7,8,5),(-1,26,27,28,25)]:
 A,B,H=piv[[a,bj,cj]];U=wt(**{f'j{a}':1});L=wt(**{f'j{bj}':1});CL=wt(**{f'j{cl}':.30,f'j{a}':.70});EL=wmix(U,L,.5)
 # White upper outer sleeve: clean shoulder-to-elbow flare, not oversized shoulder cuff.
 pts=[A+np.array([-.075*side,-.035,0]),A+np.array([-.027*side,-.018,0]),A+(B-A)*.22,A+(B-A)*.61,B+(H-B)*.04];rad=[(.039,.042),(.056,.062),(.075,.073),(.106,.096),(.134,.109)]
 tube(pts,rad,[IV]*5,[CL,U,U,wmix(U,L,.13),EL],pleat=.065,edge=True)
 # Lavender inner sleeve visible below outer cut: flare then finished cuff, wrist remains accessible.
 pts2=[A+(B-A)*.45,A+(B-A)*.72,B,B+(H-B)*.31,B+(H-B)*.55];rad2=[(.070,.065),(.088,.080),(.100,.085),(.112,.093),(.117,.090)]
 tube(pts2,rad2,[LAD,LA,LA,LA,LA],[U,wmix(U,L,.18),EL,wmix(U,L,.88),L],pleat=.065,edge=True)
 # Actual forearm underwraps, from elbow through wrist, with hand overlap.
 pts3=[B,B+(H-B)*.28,B+(H-B)*.55,B+(H-B)*.79,H,H+(H-B)*.025];rad3=[(.044,.042),(.043,.039),(.038,.033),(.032,.028),(.029,.026),(.028,.025)]
 tube(pts3,rad3,[DARK]*6,[EL,L,L,L,L,wmix(L,wt(**{f'j{cj}':1}),.30)],pleat=.02)
 for t in [.62,.74,.86,.95]:
  p=B+(H-B)*t;r=.038-.010*t;v=(H-B)*.023;tube([p-v,p+v],[(r,r*.90)]*2,[DARK*1.25,DARK*1.25],[L,L],n=24)
 # concealed leg form: slim tapered trousers; lower wrapped leggings instead of broad old tube.
 th,ca,ft=(51,52,53) if side==1 else (55,56,57);A,B,H=piv[[th,ca,ft]];T=wt(**{f'j{th}':1});K=wt(**{f'j{ca}':1});FWT=wt(**{f'j{ft}':1});KNEE=wmix(T,K,.5)
 tube([A,A+(B-A)*.50,B,B+(H-B)*.20,B+(H-B)*.57,H],[(.076,.071),(.069,.066),(.052,.050),(.052,.049),(.045,.041),(.034,.033)],[LAD,LAD,LAD,LAD,WRAP,WRAP],[T,T,KNEE,K,K,wmix(K,FWT,.3)],n=28,pleat=.025)
 for t in [.60,.69,.78,.87,.95]:
  p=B+(H-B)*t;r=.045-.010*(t-.6)/.4;v=(H-B)*.014;tube([p-v,p+v],[(r+.002,(r+.002)*.94)]*2,[WRAP*.78,WRAP*.78],[K,K],n=24)
 # Footwear: closed toe/heel volume with a thin sole, more natural slope and ankle aperture.
 z0=H[2];cx=H[0];# shoe longitudinal sections with rounded toe; ankle heel aligned to foot joint
 sr=[];ang=np.linspace(0,2*np.pi,28,endpoint=False)
 for z,y,ww,hh in [(z0-.043,-.699,.035,.033),(z0-.030,-.692,.043,.039),(z0+.025,-.692,.045,.039),(z0+.078,-.703,.046,.027),(z0+.126,-.711,.043,.019),(z0+.155,-.715,.027,.014),(z0+.166,-.718,.007,.005)]:
  sr.append([vert([cx+ww*np.sin(t),max(-.7398,y+hh*np.cos(t)),z],DARK*1.45 if np.cos(t)>-.55 else SOLE,FWT) for t in ang])
 strip(sr);cap(sr[0],[cx,-.699,z0-.045],DARK,FWT);cap(sr[-1],[cx,-.718,z0+.169],DARK,FWT,True)
# Separate skirt underlayer and overlapping outer panels. Cut-panel patterns vary in hem height,
# with broad vertical pleats and directional layered hems. Not copied from old mesh.
def skw(t,a):
 # Both skirt bones influence near midline; at waist weight belongs to pelvis/spine.
 s=.5+.5*np.tanh(np.sin(a)*4.5);skt=wt(j59=s,j60=1-s);leg=wt(j51=s,j55=1-s);sh=ss(t,.17,.72)*(.26+.24*abs(np.cos(a)));skt=wmix(skt,leg,sh);return wmix(wt(j1=.45,j2=.55),skt,ss(t,0,.34))
def skirtpt(t,a,hem,radadd=0,phase=0):
 y=.285+(hem-.285)*t;u=np.clip((.285-y)/.85,0,1);rx0=.119+.213*u**.85+.030*ga(u,.63,.25);rz0=.092+.143*u**.86+.069*ga(u,.61,.28)*(.4+.6*max(0,np.cos(a)));wave=(.003+.016*u)*np.cos(8*a)+.005*u*np.cos(15*a)
 return np.array([(rx0+radadd+wave)*np.sin(a),y,-.012+(rz0+radadd+wave)*np.cos(a)])
# Inner lavender layer almost ankle length with separate panels and folds.
rs=[]
for t in [0,.12,.27,.43,.60,.78,.92,1.]:
 rr=[]
 for j,a in enumerate(aa):
  hem=-.543+.035*np.cos(4*a+.4)+.018*np.cos(8*a);q=skirtpt(t,a,hem,-.013);rr.append(vert(q,LA*(.91+.09*np.cos(8*a)),skw((.285-q[1])/.85,a),(j/M,t)))
 rs.append(rr)
strip(rs);last=rs[-1];inner=[vert(np.array(V[k])+np.array([-.005*np.sin(a),.004,-.005*np.cos(a)]),LAD,skw((.285-V[k][1])/.85,a)) for k,a in zip(last,aa)];strip([last,inner],True,True)
# Individually cut overlapping outer panels: slanted/angular hemlines as in source sheet.
for panel,(center,half,hem,tilt,layer) in enumerate([(0,.63,-.48,.10,.015),(.83,.58,-.38,.095,.018),(-.83,.58,-.42,-.10,.011),(1.72,.60,-.47,.08,.023),(-1.72,.60,-.50,-.075,.020),(2.65,.60,-.41,.09,.009),(-2.65,.60,-.44,-.08,.013),(np.pi,.42,-.50,-.045,.018)]):
 rs=[];xx=np.linspace(-1,1,15)
 for t in [0,.13,.28,.43,.59,.74,.89,1.]:
  rr=[]
  for j,u in enumerate(xx):
   a=center+u*half*(.80+.20*t);yh=hem+tilt*u+.055*abs(u);q=skirtpt(t,a,yh,layer*ss(t,.03,.20),phase=0);q[[0,2]]+=np.array([np.sin(a),np.cos(a)])*(.003*t*np.cos(np.pi*u));col=(LA*1.10 if panel in (2,5) else IV)*(.95+.04*np.cos(3*np.pi*u));
   if j in (0,14):col=col*.82
   rr.append(vert(q,col,skw((.285-q[1])/.85,a),(j/14,t)))
  rs.append(rr)
 strip(rs,False);last=rs[-1];inner=[vert(np.array(V[k])+np.array([-.003*np.sin(center+u*half),.003,-.003*np.cos(center+u*half)]),IVD*.75,skw((.285-V[k][1])/.85,center+u*half)) for k,u in zip(last,xx)];strip([last,inner],False,True)
# Waistband: actual layered red fabric, smooth elliptical contour, two cords and brass clasp.
for ly,hh,c,rad in [(.292,.060,REDD,.025),(.316,.020,RED,.034),(.278,.016,RED,.035)]:
 rs=[]
 for y in [ly-hh/2,ly,ly+hh/2]:
  rr=[]
  for a in aa:
   q=torpoint(y,a,rad);q[2]+=.010*np.cos(a);rr.append(vert(q,c*(.95+.06*np.cos(a*3)),wt(j1=.36,j2=.64)))
  rs.append(rr)
 strip(rs)
# hanging wide red tie ribbons, attached to belt and blended into skirt bones
for k,(x,slant,length) in enumerate([(-.038,-.054,.42),(-.015,.029,.34)]):
 rr=[]
 for t in np.linspace(0,1,10):
  y=.300-length*t;theta=(x+slant*t)/(.14+.18*t);z=skirtpt(np.clip((.285-y)/.85,0,1),theta,-.565,.044)[2]+.005
  ring=[]
  for u in [-1,0,1]:ring.append(vert([x+slant*t+u*(.017-.004*t),y,z+.003*(1-abs(u))],RED*(.95+.08*(1-abs(u))),skw(np.clip((.285-y)/.85,0,1),theta)))
  rr.append(ring)
 strip(rr,False)
# small rectangular brass clasp on belt front
x=-.030;y=.307;z=.139
r1=[vert([x+dx,y+dy,z],GOLD,wt(j1=.35,j2=.65)) for dx,dy in [(-.012,-.020),(.012,-.020),(.012,.020),(-.012,.020)]];r2=[vert(np.array(V[k])+[0,0,.008],GOLD*1.12,wt(j1=.35,j2=.65)) for k in r1];strip([r1,r2]);quad(*r2)
# Small belt pouch with gathered top and red fastening, following approved sheet.
# Independent closed-ish cloth bag in same skin-weight space as belt, no donor costume reuse.
pouchw=wt(j1=.36,j2=.64);pc=np.array([.117,.225,.122]);pa=np.linspace(0,2*np.pi,24,endpoint=False);pr=[]
for y,rxp,rzp,czp in [(.143,.025,.021,.136),(.155,.041,.032,.133),(.191,.044,.038,.128),(.224,.038,.032,.126),(.253,.024,.020,.120),(.267,.026,.023,.119)]:
 rr=[]
 for a in pa:
  wave=1+.07*np.cos(5*a);rr.append(vert([pc[0]+rxp*wave*np.sin(a),y,czp+rzp*wave*np.cos(a)],DARK*(1.05+.14*np.cos(5*a)),pouchw))
 pr.append(rr)
strip(pr);cap(pr[0],[pc[0],.140,.136],DARK,pouchw);cap(pr[-1],[pc[0],.270,.119],DARK,pouchw,True)
rr=[]
for y in [.247,.256]:rr.append([vert([pc[0]+.027*np.sin(a),y,.120+.024*np.cos(a)],RED,pouchw) for a in pa])
strip(rr)
# Two short flattened hanging ends of the pouch cord.
for si in [-1,1]:
 rr=[]
 for t in [0,.35,.72,1]:rr.append([vert([pc[0]+si*(.006+.011*t)+dx,.251-.066*t,.149+.005*t],RED,pouchw) for dx in [-.003,.003]])
 strip(rr,False)
# Finalize mesh; generated normals point consistently using oriented face neighbors; flip entire disconnected generated components by checking their centroid radial normals where necessary.
PP[0]=np.array(V);FF[0]=np.array(faces,dtype=int);CC[0]=np.array(colors);UU[0]=np.array(uvs);de=np.array(weights);JJ[0]=np.argsort(-de,axis=1)[:,:4];WW[0]=np.take_along_axis(de,JJ[0],axis=1);WW[0]/=WW[0].sum(1,keepdims=True)
# Surface orientation: generated strips from top to bottom or bottom to top may have inconsistent winding.
# Each strip is oriented analytically; evaluate component sign by radial directions or front direction.
# Original material is double-sided, diagnostic uses abs(light dot normal), but runtime needs outward normals.
# Reorient individual generated components by global local radial reference when possible.
for a in components(PP[0],FF[0]):
 if a.min()<len(ids) or len(a)<8:continue
 mask=np.isin(FF[0],a).all(1);tri=FF[0][mask];p=PP[0][a];center=p.mean(0);n=normals(PP[0],tri)[a];rad=p-center
 # for flat pieces front-facing based on thickness, otherwise radial direction
 if np.mean((n*rad).sum(1))<0:FF[0][mask]=tri[:,[0,2,1]]
NN[0]=normals(PP[0],FF[0]);NN[0][:len(ids)]=preserved_n
# glTF export only replace changed accessor streams; preserve node/animation/skin data byte-for-byte.
def view(raw,target=None):
 buf.extend(b'\0'*((-len(buf))%4));o=len(buf);buf.extend(raw);v={'buffer':0,'byteOffset':o,'byteLength':len(raw)}
 if target:v['target']=target
 doc['bufferViews'].append(v);return len(doc['bufferViews'])-1
def attr(a,t,c,target=None,bounds=False):
 a=np.asarray(a,dtype=ct[c]);q={'bufferView':view(a.tobytes(),target),'componentType':c,'count':len(a),'type':t}
 if bounds:q.update(min=a.min(0).astype(float).tolist(),max=a.max(0).astype(float).tolist())
 doc['accessors'].append(q);return len(doc['accessors'])-1
for i in [0,2,3,4,5,6,7,8,11]:
 p=doc['meshes'][0]['primitives'][i];a=p['attributes'];a['POSITION']=attr(PP[i],'VEC3',5126,34962,True);a['NORMAL']=attr(NN[i],'VEC3',5126,34962);a.pop('TANGENT',None)
 if i==0:
  a['JOINTS_0']=attr(JJ[0],'VEC4',5121,34962);a['WEIGHTS_0']=attr(WW[0],'VEC4',5126,34962);a['TEXCOORD_0']=attr(UU[0],'VEC2',5126,34962);a['COLOR_0']=attr(CC[0],'VEC3',5126,34962);p['indices']=attr(FF[0].ravel(),'SCALAR',5123,34963)
doc['materials'][0]['doubleSided']=True;doc['meshes'][0]['name']='Sodan | Vita V5 independent tailored garment';doc['asset']['generator']='HONRO Vita V5 pattern rebuild review'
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
used=sorted(set(a['bufferView'] for a in doc['accessors'])|set(i['bufferView'] for i in doc['images']));mv={v:i for i,v in enumerate(used)};compact=bytearray();views=[]
for i in used:
 v=copy.deepcopy(doc['bufferViews'][i]);o=v.get('byteOffset',0);compact.extend(b'\0'*((-len(compact))%4));v['byteOffset']=len(compact);v['buffer']=0;compact.extend(buf[o:o+v['byteLength']]);views.append(v)
doc['bufferViews']=views
for a in doc['accessors']:a['bufferView']=mv[a['bufferView']]
for i in doc['images']:i['bufferView']=mv[i['bufferView']]
compact.extend(b'\0'*((-len(compact))%4));doc['buffers']=[{'byteLength':len(compact)}];meta=json.dumps(doc,separators=(',',':')).encode();meta+=b' '*((-len(meta))%4);path=OUT/'sodan-vita-fit-v5.glb';path.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(meta)+8+len(compact))+struct.pack('<I4s',len(meta),b'JSON')+meta+struct.pack('<I4s',len(compact),b'BIN\0')+compact)
print('Exported',path,'vertices',sum(map(len,PP)),'triangles',sum(map(len,FF)),flush=True)
# Actual skinning renderer using unchanged V4 rig, animation samplers and skin.
parents={j:i for i,n in enumerate(d['nodes']) for j in n.get('children',[])}
def local(n):
 if 'matrix'in n:return np.array(n['matrix']).reshape(4,4).T
 m=np.eye(4);m[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
def globs(nodes):
 @lru_cache(None)
 def f(i):return f(parents[i])@local(nodes[i]) if i in parents else local(nodes[i])
 return [f(i) for i in range(len(nodes))]
def posed(vs,ns,js,ws,pose=None):
 nodes=copy.deepcopy(d['nodes'])
 if pose:
  an=next(a for a in d['animations'] if a['name']==pose[0]);time=pose[1]
  for c in an['channels']:
   tar=c['target'];sm=an['samplers'][c['sampler']];ts=read(sm['input']).ravel();val=read(sm['output']);t=np.clip(time,ts[0],ts[-1]);j=max(0,min(len(ts)-2,np.searchsorted(ts,t,side='right')-1));f=(t-ts[j])/max(1e-9,ts[j+1]-ts[j]) if len(ts)>1 else 0
   if len(ts)==1:q=val[0]
   elif sm.get('interpolation')=='STEP':q=val[j if t<ts[-1] else -1]
   elif tar['path']=='rotation':q=Slerp([0,1],Rotation.from_quat(val[j:j+2]))([f]).as_quat()[0]
   else:q=val[j]*(1-f)+val[j+1]*f
   nodes[tar['node']][tar['path']]=q.tolist()
 gs=globs(nodes);m=np.array([gs[j]@ib[i] for i,j in enumerate(joints)]);pp=[];nn=[]
 for p,n,j,w in zip(vs,ns,js,ws):
  mat=(m[j]*w[:,:,None,None]).sum(1);pp.append(np.einsum('nij,nj->ni',mat[:,:3,:3],p)+mat[:,:3,3]);q=np.einsum('nij,nj->ni',mat[:,:3,:3],n);nn.append(q/np.maximum(np.linalg.norm(q,axis=1)[:,None],1e-9))
 return pp,nn
tex=[];fac=[];alpha=[];double=[]
for p in ps:
 m=d['materials'][p['material']];s=m['pbrMetallicRoughness'];fac.append(s.get('baseColorFactor',[1,1,1,1]));alpha.append(int(m.get('alphaMode','OPAQUE')!='OPAQUE'));double.append(m.get('doubleSided',False))
 if 'baseColorTexture'in s:
  im=d['images'][d['textures'][s['baseColorTexture']['index']]['source']];v=d['bufferViews'][im['bufferView']];tex.append(np.asarray(Image.open(io.BytesIO(b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGBA')).astype(np.float32)/255)
 else:tex.append(np.ones((1,1,4),np.float32))
def render(ver,ang,body=False,pose=None,w=400,h=480):
 if ver==4:p,n=posed(P,N,J,W,pose);f=F;uv=UV;cl=C
 else:p,n=posed(PP,NN,JJ,WW,pose);f=FF;uv=UU;cl=CC
 a=np.deg2rad(ang);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);light=np.array([-.35,.55,.76]);light/=np.linalg.norm(light);center=np.array([0,.79,.05]) if body else np.array([0,1.46,.045]);scale=h/(1.80 if body else .40);im=np.full((h,w,3),[32,34,39],np.uint8);dep=np.full((h,w),-1e9)
 for i,(v,no,tri) in enumerate(zip(p,n,f)):
  q=(v-center)@R.T;q[:,0]=q[:,0]*scale+w/2;q[:,1]=-q[:,1]*scale+h/2;u=uv[i].copy();tt=tex[i]
  if i==13:u[:,0]/=2;tt=np.concatenate([tt,tt],axis=1)
  raster(im,dep,q,no@R.T,u,cl[i],tri,tt,np.asarray(fac[i]),alpha[i],True if i==0 else double[i],light)
 return Image.fromarray(im)
def sheet(ims,labs,name,cols):
 w,h=ims[0].size;rows=(len(ims)+cols-1)//cols;im=Image.new('RGB',(w*cols,(h+27)*rows),(22,24,28));dr=ImageDraw.Draw(im)
 for i,(p,l) in enumerate(zip(ims,labs)):x=i%cols*w;y=i//cols*(h+27);im.paste(p,(x,y+27));dr.text((x+10,y+7),l,fill=(235,235,235))
 im.save(OUT/name,quality=94)
if __name__=='__main__':
 sheet([render(v,a,w=400,h=460) for v in [4,5] for a in [0,40,90]],[f'V{v} / {a} deg' for v in [4,5] for a in [0,40,90]],'face-comparison.jpg',3)
 sheet([render(v,a,True,('Idle',.3),w=360,h=580) for v in [4,5] for a in [0,40,90,180]],[f'V{v} / Idle / {a} deg' for v in [4,5] for a in [0,40,90,180]],'body-comparison.jpg',4)
 sheet([render(v,25,True,pose,w=380,h=560) for v in [4,5] for pose in [('Idle',1.),('BellRite',.5),('Spirit',.5)]],[f'V{v} / {pose[0]}' for v in [4,5] for pose in [('Idle',1.),('BellRite',.5),('Spirit',.5)]],'pose-comparison.jpg',3)
