from iteration2 import *
from collections import defaultdict

# Use original, unchanged rest costume below shoulder seam. Rebuild ONLY neckline/yoke.
# A continuous fitted collar transitions from real original torso sections to real donor neck sections.
def yoke_candidate(s=.9,front_y=.724,back_y=.778,margin=.0045):
 PP,NN,FF,fa,rim=improved(s)
 PP[0]=P[0].copy();NN[0]=N[0].copy(); FF[0]=F[0].copy()
 for id in [1870,2466,2609]:
  ii=comp[id];v=PP[0][ii];v[:,0]*=1-.025*ss(v[:,1],.87,.96); v[:,2]+=.004*g(v[:,1],.89,.065)*(1-ss(v[:,2],-.03,.04));PP[0][ii]=v
 # reduce cheek width slightly and make relaxed mouth smaller in vertical opening without damaging topology.
 # Existing mouth mask aligned with genuine donor UV/geometry. Do not paint a second mouth.
 ids=set(np.concatenate([comp[i] for i in [0,247,3717,3753]]))
 sel=np.array([t[0] in ids for t in F[0]])
 ycut=.652; low=.638
 # Original cloth attributes plus generated vertices. All skin indices use skin joint-array indices.
 W0=read(ps[0]['attributes']['WEIGHTS_0']).astype(float);J0=read(ps[0]['attributes']['JOINTS_0']).astype(int)
 if not d['accessors'][ps[0]['attributes']['WEIGHTS_0']].get('normalized') and W0.max()>1:W0/=255
 nJ=len(d['skins'][0]['joints']); dense=np.zeros((len(P[0]),nJ));
 for k in range(4):np.add.at(dense,(np.arange(len(P[0])),J0[:,k]),W0[:,k])
 skinDense=np.zeros((len(P[10]),nJ)); jw=read(ps[10]['attributes']['JOINTS_0']).astype(int); ww=read(ps[10]['attributes']['WEIGHTS_0']).astype(float)
 if ww.max()>1:ww/=255
 for k in range(4):np.add.at(skinDense,(np.arange(len(P[10])),jw[:,k]),ww[:,k])
 pbuf=list(PP[0]); nbuf=list(NN[0]); cbuf=list(C[0]); uvbuf=list(UV[0]); wbuf=list(dense); faces=[];cutmap={}
 def add(p,n,c,uv,w):
  k=len(pbuf);pbuf.append(np.array(p));nbuf.append(np.array(n));cbuf.append(np.array(c));uvbuf.append(np.array(uv));wbuf.append(np.array(w));return k
 def cut(a,b):
  key=tuple(sorted((a,b)))
  if key in cutmap:return cutmap[key]
  t=(ycut-P[0][a,1])/(P[0][b,1]-P[0][a,1]);k=add(*[np.asarray(q[a])*(1-t)+np.asarray(q[b])*t for q in (pbuf,nbuf,cbuf,uvbuf,wbuf)]);cutmap[key]=k;return k
 for t,selected in zip(F[0],sel):
  if not selected or max(P[0][t,1])<=ycut:faces.append(tuple(t));continue
  if min(P[0][t,1])>=ycut:continue
  poly=[]
  for a,b in zip(t,np.roll(t,-1)):
   ina=P[0][a,1]<=ycut;inb=P[0][b,1]<=ycut
   if ina:poly.append(a)
   if ina!=inb:poly.append(cut(a,b))
  for k in range(1,len(poly)-1):faces.append((poly[0],poly[k],poly[k+1]))
 orig_faces=F[0][sel]; origin=np.array([0.,-.025]); ncol=100;angles=np.arange(ncol)*2*np.pi/ncol;skin_origin=np.array([0.,.016]);outer_sec=section(P[0],orig_faces,low)
 outer_next=section(P[0],orig_faces,.670)
 clothTree=cKDTree(P[0][list(ids)]); clothIds=np.array(list(ids));skinTree=cKDTree(PP[10]);
 lowerP=[];upperP=[]
 for a in angles:
  v=np.array([np.sin(a),np.cos(a)])
  r=ray_on_sec(outer_sec,a,origin);l=origin+v*(r+.0015)
  # V-shaped front opening, round behind; blend from front dip to side/backs.
  fy=front_y+(back_y-front_y)*ss(abs(np.arctan2(np.sin(a),np.cos(a))),0,1.33)
  sec=section(PP[10],F[10],fy);rad=ray_on_sec(sec,a,skin_origin)
  u=skin_origin+v*(rad+margin)
  lowerP.append([l[0],low,l[1]]);upperP.append([u[0],fy,u[1]])
 lowerP=np.array(lowerP);upperP=np.array(upperP)
 # ensure profile smooth enough: avoid a disconnected radial outlier from sparse section sampling.
 # the top is sampled at 100 stations; 3-point smoothing of radius preserves body shape while reducing triangle artifacts.
 rr=np.linalg.norm(upperP[:,[0,2]]-skin_origin,axis=1)
 rr=np.maximum(rr,.25*np.roll(rr,1)+.5*rr+.25*np.roll(rr,-1))
 upperP[:,0]=np.sin(angles)*rr;upperP[:,2]=skin_origin[1]+np.cos(angles)*rr
 stations=[0,.11,.23,.36,.50,.64,.76,.86,.93,.975,1.]
 rings=[]
 cut_ids=np.array(list(cutmap.values()),dtype=int)
 cut_tree=cKDTree(np.array(pbuf)[cut_ids])
 def anatomical_weights(y):
  w=np.zeros(nJ);h=ss(y,.778,.803);neck=ss(y,.717,.765)*(1-h);w[48]=h;w[47]=neck;w[4]=1-h-neck
  return w
 for t in stations:
  ring=[]
  for j,a in enumerate(angles):
   l=lowerP[j];u=upperP[j];v=np.array([np.sin(a),np.cos(a)])
   # convex shoulder silhouette: keep width near shoulder at the low end and ease into collar.
   k=1-(1-t)**1.65
   # use a smooth loft with variable neckline height
   pt=l+(u-l)*k;pt[1]=l[1]+(u[1]-l[1])*t
   # The lower seam follows the original shoulder envelope in its actual local plane.
   # Keep the fitted collar outside the preserved costume over the small fabric overlap.
   if pt[1]<.673:
    old_section=section(P[0],orig_faces,pt[1]); q0=pt[[0,2]]-origin;th=np.arctan2(q0[0],q0[1]);r0=np.linalg.norm(q0)
    rr0=ray_on_sec(old_section,th,origin)+.0022
    influence=1-ss(pt[1],.652,.673)
    pt[[0,2]]+=q0/max(r0,1e-9)*max(0,rr0-r0)*influence
   # explicit surface clearance outside donor along all intermediate sections, no skin reshaping to cover gap.
   sec=section(PP[10],F[10],pt[1]);
   if len(sec):
    q=pt[[0,2]]-skin_origin;theta=np.arctan2(q[0],q[1]);r=np.linalg.norm(q);actual=ray_on_sec(sec,theta,skin_origin)
    wanted=actual+margin*(1+0.45*np.sin(np.pi*t))
    if r<wanted:pt[[0,2]]=skin_origin+q/max(r,1e-9)*wanted
   # subtle underlying ivory and restrained violet collar edge.
   _,ci=clothTree.query(l)
   dist,ind=cut_tree.query([pt[0],ycut,pt[2]],k=min(3,len(cut_ids)));weights0=1/np.maximum(dist,.0005)**2;weights0/=weights0.sum();wlo=np.sum(np.array(wbuf)[cut_ids[ind]]*weights0[:,None],axis=0)
   whi=anatomical_weights(pt[1]);blend=ss(t,.38,.90);w=(1-blend)*wlo+blend*whi
   base=np.array([.60,.55,.465]);origcol=C[0][clothIds[ci]];color=(1-ss(t,0,.18))*origcol+ss(t,0,.18)*base
   violet=np.array([.235,.175,.255]);trim=ss(t,.86,.93);color=(1-trim)*color+trim*violet
   ring.append(add(pt,[0,1,0],color,[j/ncol,t],w))
  rings.append(ring)
 for a,b in zip(rings,rings[1:]):
  for j in range(ncol):
   k=(j+1)%ncol;faces.extend([(a[j],b[j],b[k]),(a[j],b[k],a[k])])
 # Turned-in finished edge thickness (only cloth); no skin extension. Small inner return sits near the neck.
 top=rings[-1];inner=[]
 for i,j in enumerate(top):
  p=np.array(pbuf[j]);q=p[[0,2]]-skin_origin;p[[0,2]]=skin_origin+q*max(.85,1-.0038/max(np.linalg.norm(q),.01));p[1]-=.0035
  inner.append(add(p,[0,1,0],np.array([.19,.14,.21]),[i/ncol,1.],wbuf[j]))
 for j in range(ncol):
  k=(j+1)%ncol;faces.extend([(top[j],inner[j],inner[k]),(top[j],inner[k],top[k])])
 PP[0]=np.array(pbuf);FF[0]=np.array(faces,dtype=int); CC=np.array(cbuf);UU=np.array(uvbuf); WW=np.array(wbuf); NN[0]=np.array(nbuf)
 # recalc only new/clipped vertices; original lower body normals stay unchanged
 newN=normals(PP[0],FF[0]); NN[0][len(P[0]):]=newN[len(P[0]):]
 # check orientation on yoke outward normals; winding might be reversed for ring. Fix only generated section if needed.
 start=rings[0][0];test=np.array(rings[3]);rad=PP[0][test].copy();rad[:,1]=0;rad[:,2]-=.016
 if np.mean(np.sum(NN[0][test]*rad,axis=1))<0:
  mask=np.min(FF[0],axis=1)>=start; FF[0][mask]=FF[0][mask][:,[0,2,1]];NN[0][start:]*=-1
 # preserve normals on changed hair too
 dh=np.linalg.norm(PP[0][:len(P[0])]-P[0],axis=1)>1e-7
 nn=normals(PP[0],FF[0])[:len(P[0])]; old=normals(P[0],F[0]);tmp=N[0]+nn-old;NN[0][:len(P[0])][dh]=tmp[dh]/np.maximum(np.linalg.norm(tmp[dh],axis=1)[:,None],1e-9)
 # choose 4 largest influences and normalize
 order=np.argsort(-WW,axis=1)[:,:4];weights=np.take_along_axis(WW,order,axis=1);weights/=np.maximum(weights.sum(1,keepdims=True),1e-12)
 return PP,NN,FF,fa,CC,UU,order,weights,rings

def show(result,path):
 PP,NN,FF,fa,CC,UU,*_=result
 oldC=C[0];oldU=UV[0];C[0]=CC;UV[0]=UU
 try:
  ims=render(PP,NN,FF,factors=fa,angles=(0,40,90,180),W=400,H=440)
  body=render(PP,NN,FF,factors=fa,angles=(0,40),body=True,W=440,H=560)
 finally:C[0]=oldC;UV[0]=oldU
 canvas=Image.new('RGB',(1600,440),(32,34,39));
 for i,im in enumerate(ims):canvas.paste(im,(400*i,0))
 canvas.save(path)
 body[0].save(out/'body_temp.png')
if __name__=='__main__':
 r=yoke_candidate(.9,.724,.778,.0035);show(r,out/'iteration3.jpg');print('vertices',len(r[0][0]),'triangles',len(r[2][0]))
