"""wrap.py [out.npz] : non-rigid registration of the GNM head topology onto the user-edited face H01U.
Unknowns: GNM skin control vertices. Data: the Catmull-Clark surface of those vertices lies on H01U (point to plane, normal agreement).
Regulariser: thin plate energy of the displacement from a landmark warp of head_f9, length scale going from 40 mm to a few mm.
All lengths in mm, rig space (Z up, face -Y). Landmarks were picked by hand on orthographic views of H01U's own painted texture and geometry."""
import sys;sys.path.insert(0,'/home/user/human/work/h01n')
from prev import *
import scipy.sparse as sp
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
from scipy.interpolate import RBFInterpolator,PchipInterpolator
OUT=sys.argv[1] if len(sys.argv)>1 else B+'head_h01n.npz'
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));N=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-12)
M=model();D=dict(np.load('/home/user/human/work/final/head_f9.npz'));V0=D['v']*1000;n=len(V0);Q=M.quads[M.faces_of('skin')];sq=D['sq'];SF=tri(sq);sk=np.zeros(n,bool);sk[np.unique(Q)]=1
# ---------------------------------------------------------------- Catmull-Clark as a sparse matrix (same vertex order as gnmlib)
def ccmat(Q,n):
    m=len(Q);e=np.sort(np.stack([Q,np.roll(Q,-1,1)],-1).reshape(-1,2),1);u,inv,cnt=np.unique(e,axis=0,return_inverse=True,return_counts=True);inv=inv.ravel();ne=len(u)
    C=lambda r,c,v,s:sp.csr_matrix((np.broadcast_to(v,len(r)),(r,c)),s)
    F=C(np.repeat(np.arange(m),4),Q.ravel(),.25,(m,n));E=C(np.repeat(np.arange(ne),2),u.ravel(),.5,(ne,n));fs=C(inv,np.repeat(np.arange(m),4),1.,(ne,m))@F;b=cnt==1
    ep=sp.diags(np.where(b,1.,.5))@E+sp.diags(np.where(b,0,.25))@fs
    val=np.bincount(u.ravel(),minlength=n).astype(float);vl=np.maximum(val,1);nf=np.maximum(np.bincount(Q.ravel(),minlength=n),1);FF=C(Q.ravel(),np.repeat(np.arange(m),4),1.,(n,m))@F;RR=C(u.ravel(),np.repeat(np.arange(ne),2),1.,(n,ne))@E
    vp=sp.diags(1/(nf*vl))@FF+sp.diags(2/vl**2)@RR+sp.diags((vl-3)/vl);ub=u[b];isb=np.zeros(n,bool);isb[ub.ravel()]=1;nb=np.maximum(np.bincount(ub.ravel(),minlength=n),1);BB=C(ub.ravel(),np.repeat(np.where(b)[0],2),1.,(n,ne))@E
    vp=sp.diags((~isb)*1.)@vp+sp.diags(isb*.5)+sp.diags(isb*.5/nb)@BB
    return sp.vstack([vp,ep,F]).tocsr()
S=ccmat(Q,n);chk=np.abs(S@V0-1000*G.catmull_clark(D['v'],Q)[0])[np.unique(sq)].max();assert chk<1e-6,chk
DET=(D['sv']*1000-S@V0)                                        # photo detail the new head carries on top of the control cage
used=np.unique(sq);ext=np.zeros(S.shape[0],bool);se=M.mask('skin_exterior');q4=se[Q].all(1);ext[np.unique(sq[np.repeat(q4,4)])]=1;ext[np.unique(sq[np.repeat(~q4,4)])]=0
# ---------------------------------------------------------------- target surface
kk,first,inv=np.unique(np.round(UV*2e5).astype(int),axis=0,return_index=True,return_inverse=True);TV=UV[first]*1000;TF=inv.ravel()[UF];TF=TF[(TF[:,0]!=TF[:,1])&(TF[:,1]!=TF[:,2])&(TF[:,0]!=TF[:,2])];TN=R.normals(TV,TF)
rng=np.random.default_rng(0);ar=np.linalg.norm(np.cross(TV[TF[:,1]]-TV[TF[:,0]],TV[TF[:,2]]-TV[TF[:,0]]),axis=1);m=350000;f=rng.choice(len(TF),m,p=ar/ar.sum());u=rng.random((m,2));a=np.sqrt(u[:,:1]);b=np.concatenate([1-a,a*(1-u[:,1:]),a*u[:,1:]],1)
P=(TV[TF[f]]*b[:,:,None]).sum(1);PN=N((TN[TF[f]]*b[:,:,None]).sum(1));LAMN=9.;ptree=cKDTree(np.concatenate([P,PN*LAMN],1));psurf=cKDTree(P)
def caster(V,F,ax):
    """nearest surface point seen from the front (ax='f', input x,z) or from his right / left side (ax='r','l', input y,z) ; sub-pixel raster lookup, .1 mm"""
    s=8.;c={'f':(V[:,0],V[:,1]),'r':(V[:,1],V[:,0]),'l':(V[:,1],-V[:,0])}[ax];o=-130.;W=int(340*s);H=int(280*s);Px=np.stack([(c[0]-o)*s,(120-V[:,2])*s],1);tid,z,bc=R.raster(Px[F],c[1][F],W,H)
    def g(p):
        p=np.atleast_2d(np.asarray(p,float));i=np.clip(((120-p[:,1])*s).astype(int),0,H-1);j=np.clip(((p[:,0]-o)*s).astype(int),0,W-1);t=tid[i,j];assert (t>=0).all(),(ax,p[t<0]);b_=bc[i,j];return t,np.stack([1-b_.sum(1),b_[:,0],b_[:,1]],1)
    return g
SV0=D['sv']*1000;C9={a:caster(SV0,SF,a) for a in 'frl'};CU={a:caster(TV,TF,a) for a in 'frl'}
def row(ax,p):
    t,b_=C9[ax](p);k=np.arange(len(t));return sp.csr_matrix((b_.ravel(),(np.repeat(k,3),SF[t].ravel())),(len(t),S.shape[0]))
def tgt(ax,p): t,b_=CU[ax](p);return (TV[TF[t]]*b_[:,:,None]).sum(1)
# ---------------------------------------------------------------- landmarks: (view, f9 position, H01U position, weight)
A_,T_,W_=[],[],[]
def lm(ax,p9,pu,w=1.,y=True):
    p9=np.atleast_2d(np.asarray(p9,float));pu=np.atleast_2d(np.asarray(pu,float));A_.append(row(ax,p9)@S);T_.append(tgt(ax,pu));W_.append(np.full(len(p9),w))
def both(ax,p9,pu,w=1.):
    p9=np.atleast_2d(np.asarray(p9,float));pu=np.atleast_2d(np.asarray(pu,float))
    if ax=='f': lm('f',p9*[-1,1],pu*[-1,1],w);lm('f',p9,pu,w)
    else: lm('r',p9,pu,w);lm('l',p9,pu,w)
# brows: centre line and lower edge of the painted brow (x, z), tail to inner end
both('f',[(57,8.6),(50,12.8),(44,14.4),(38,14.2),(32,13),(26,11),(20,8.6),(14,5.6)],[(52.6,12.8),(46.8,13.4),(41.8,12.8),(36.5,11.8),(31,10.8),(25.5,10.1),(20,9.7),(14.3,9.5)],.8)
both('f',[(52,10.0),(44,11.2),(36,10.1),(28,8.4),(20,6.1)],[(48.4,11.9),(41.8,10.9),(35.5,9.8),(28,8.8),(20,8.1)],.8)
both('f',[(50,15.5),(44,17.6),(38,18.4),(32,17.4),(26,15.0),(20,11.5)],[(46.6,15.8),(41.8,15.2),(36.4,14.5),(31,13.2),(25.6,12.3),(20,11.7)],.8)
# nose: bridge, tip, base, wings, nostrils
lm('f',[(0,3),(0,-10),(0,-20),(0,-28),(0,-36),(0,-45),(0,-49)],[(0,2),(0,-10),(0,-19.5),(0,-27),(0,-35),(0,-46.6),(0,-50)],[1,.5,.5,.7,1,.7,1])
both('f',[(17.2,-41),(14,-47.3),(16.5,-36)],[(16.6,-41),(12.8,-48.6),(14.8,-36)],.7)
both('f',[(7.6,-40.2),(9.5,-45.3)],[(6.9,-44.6),(8.2,-48.3)],1.)
# mouth: upper border, lower border (centre, right, left picked separately), lips' contact line comes with the rim below
lm('f',[(0,-61),(-6,-59.3),(6,-59.3),(-12,-61.8),(12,-61.8),(-18,-65),(18,-64.9)],[(0,-65.2),(-5.5,-63.6),(5.8,-63.6),(-11.5,-65.6),(11.5,-65.3),(-16.4,-68.4),(16.3,-68.4)],1.)
lm('f',[(0,-76.1),(-8,-76.4),(8,-76.4),(-13,-75.5),(13,-75.5),(-18,-73.2),(18,-73.2)],[(0,-75.0),(-7.5,-75.0),(7.5,-75.0),(-12,-73.9),(12,-73.9),(-16.6,-72.2),(16.8,-72.2)],1.)
lm('f',[(-24,-70.8),(24,-70.8)],[(-22.4,-72.2),(22.2,-72.4)],1.)
# chin and jaw edge: groove, pogonion, menton line
lm('f',[(0,-83),(0,-95)],[(0,-81),(0,-96.5)],.7);both('f',[(28,-99.5),(14,-105)],[(27.5,-94.5),(14,-100.5)],.5);lm('f',[(0,-107)],[(0,-101.8)],.7)
# ears (y,z) seen from the side
both('r',[(90,-1),(103.3,-18),(96.5,-41),(78.5,-53),(72.5,-48.5),(79,-5),(97,-9.5),(91,-26)],[(89,7),(102,-11),(94,-32.5),(74.5,-46.5),(69.5,-42.5),(77.5,1),(96.5,-1.5),(87.5,-20)],.6)
# ---------------------------------------------------------------- eyeballs: sphere under the painted eye, a little behind the painted skin so that the lids have thickness
EYE={};SC=.93;R0=14.6
PAINT={'R':dict(sg=-1,up=[(43.2,-.7),(41.5,.7),(39.5,2.0),(37,2.95),(34,3.35),(30,3.1),(26,2.55),(23.5,1.6),(21.5,.1),(19.5,-1.9),(18,-3.6),(16.5,-5.0)],lo=[(43.2,-1.05),(41,-1.5),(38.5,-2.5),(36,-3.5),(33,-4.6),(30,-5.05),(27,-5.0),(24,-4.75),(21,-4.75),(18.5,-5.0),(16.5,-5.0)],pu=(28.9,.0)),
       'L':dict(sg=1,up=[(43.0,-.8),(41.3,.7),(39.3,2.0),(37,2.95),(34,3.35),(30,3.05),(26,2.6),(23.5,1.8),(21.5,.1),(19.5,-2.0),(18,-3.7),(16.2,-5.3)],lo=[(43.0,-1.15),(41,-1.7),(38.5,-2.7),(36,-3.8),(33,-4.9),(30,-5.35),(27,-5.3),(24,-5.0),(21,-5.0),(18.5,-5.3),(16.2,-5.3)],pu=(28.9,.0))}
E4=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]);sock=M.mask('eye_sockets');rimv=np.unique(np.concatenate([E4[se[E4[:,0]]&sock[E4[:,1]],0],E4[se[E4[:,1]]&sock[E4[:,0]],1]]));L9=M.landmarks68(V0);Va=V0.copy()
rimI,rimT=[],[];sockI,sockT=[],[]
for s,(o_,i_) in (('R',(36,39)),('L',(45,42))):
    p=PAINT[s];sg=p['sg'];name='right_eye' if s=='R' else 'left_eye';e=M.mask(name);ex=V0[M.mask(name,'eye_exteriors')];c0=(ex.min(0)+ex.max(0))/2;c0[1]=ex[:,1].max()-R0;pu0=V0[M.mask(name,'eye_interiors','pupils')].mean(0)
    up=np.array(p['up'])[::-1];lo=np.array(p['lo'])[::-1];zu=PchipInterpolator(up[:,0],up[:,1]);zl=PchipInterpolator(lo[:,0],lo[:,1])
    g=np.stack(np.meshgrid(np.arange(19,42,.5),np.arange(-5,3.2,.5)),-1).reshape(-1,2);g=g[(g[:,1]<zu(g[:,0])-.3)&(g[:,1]>zl(g[:,0])+.3)&(g[:,1]<2)];h=tgt('f',g*[sg,1]);r=R0*SC;cx,cz=sg*p['pu'][0],p['pu'][1]-(pu0[2]-c0[2])*SC;k=(h[:,0]-cx)**2+(h[:,2]-cz)**2<(r*.93)**2;fy=h[k,1]+np.sqrt(r*r-(h[k,0]-cx)**2-(h[k,2]-cz)**2);cy=np.median(fy)+.4
    c1=np.array([cx,cy,cz]);EYE[s]=(c0,c1);Va[e]=(V0[e]-c0)*SC+c1;print(s,'eyeball centre',c0.round(2),'->',c1.round(2),'radius',round(r,2),'painted eye vs sphere rms',(fy-np.median(fy)).std().round(2))
    # lid outline of head_f9 (|x|, z) -> painted outline; depth is measured from the eyeball, from the canthus depth at both ends
    u9=np.array([(44.6,-2.8),(41,0),(37.5,1.2),(33,1.6),(29,1.2),(26,.4),(23,-.9),(20,-2.4),(17.5,-3.4),(16.2,-4.0)])[::-1];l9=np.array([(44.6,-3.1),(42,-4),(39.5,-4.9),(36,-5.5),(33,-5.6),(29,-5.2),(26,-4.6),(23,-4.1),(20,-4.3),(17.5,-4.4),(16.2,-4.1)])[::-1]
    zu9=PchipInterpolator(u9[:,0],u9[:,1]);zl9=PchipInterpolator(l9[:,0],l9[:,1]);xa=np.abs(V0[:,0]);side=V0[:,0]*sg>0;near=rimv[side[rimv]]
    c_=np.where(se&side&(xa<23.5)&(xa>15.4)&(V0[:,1]<6)&(V0[:,1]>-.2))[0];xc=np.clip(xa[c_],16.2,44.6);c_=c_[(V0[c_,2]<zu9(xc)+.3)&(V0[c_,2]>zl9(xc)-.3)];j=np.union1d(near,c_)
    x_=np.clip(xa[j],16.2,44.6);ex_=xa[j]-x_;a=(x_-16.2)/(44.6-16.2);tx=up[0,0]+(up[-1,0]-up[0,0])*a;z=V0[j,2];U9,L9_,U1,L1=zu9(x_),zl9(x_),zu(tx),zl(tx);bb=np.clip((z-L9_)/np.maximum(U9-L9_,.25),0,1);tz=L1+bb*(U1-L1)+np.where(z>U9,z-U9,0)+np.where(z<L9_,z-L9_,0)
    sph=lambda c,rr,x,z_:c[1]-np.sqrt(np.maximum(rr*rr-(x*sg-c[0])**2-(z_-c[2])**2,4.));k=np.maximum(ss(x_,22,18),ss(x_,42.8,44.4));cu=np.where(a<.5,tgt('f',[[up[0,0]*sg,up[0,1]]])[0,1],tgt('f',[[up[-1,0]*sg,up[-1,1]]])[0,1]);cn9=np.where(a<.5,1.0,6.1)
    r9=sph(c0,R0,x_,z)*(1-k)+cn9*k;r1=sph(c1,r,tx,tz)*(1-k)+cu*k;clr=r9-V0[j,1]
    xs=np.linspace(18,42,25);eu=np.polyfit(xs,np.clip(tgt('f',np.stack([xs*sg,zu(xs)+1.],1))[:,1]+.9-sph(c1,r,xs,zu(xs)),-1.6,0),4);el=np.polyfit(xs,np.clip(tgt('f',np.stack([xs*sg,zl(xs)-.8],1))[:,1]+.35-sph(c1,r,xs,zl(xs)),-1.6,0),4)
    shf=np.where(bb>.5,np.polyval(eu,tx),np.polyval(el,tx)).clip(-1.6,0)*(1-k);y=r1-clr-(-shf)*ss(clr,.1,.6)
    print('  lid forward shift upper/lower',np.polyval(eu,[22,28,34,40]).round(2),np.polyval(el,[22,28,34,40]).round(2),'clearance',np.percentile(clr,[5,50,95]).round(2))
    rimI.append(j);rimT.append(np.stack([(tx+ex_)*sg,y,tz],1))
    so=np.where(sock&sk&side)[0];so=np.setdiff1d(so,j);sockI.append(so);sockT.append((V0[so]-c0)*SC+c1)
rimI,rimT=np.concatenate(rimI),np.concatenate(rimT)
# socket lining: follows the lid margin next to it, the eyeball further in
sockI,sockT=np.concatenate(sockI),np.concatenate(sockT);ds_,nbr=cKDTree(V0[rimI]).query(V0[sockI],k=6);w_=1/(ds_+.2);w_/=w_.sum(1,keepdims=True);b_=ss(ds_[:,0],1.,11.)[:,None];sockT=V0[sockI]+(1-b_)*((rimT-V0[rimI])[nbr]*w_[...,None]).sum(1)+b_*(sockT-V0[sockI]);sockI,sockT=[sockI],[sockT]
ms=np.where(M.mask('mouth_sock')&sk&~se)[0];cA,cB=np.array([0,V0[ms,1].min(),-68.3]),np.array([0,-3.5,-69.3]);sockI.append(ms);sockT.append((V0[ms]-cA)*[.85,.85,.85]+cB+[0,1.5,0]);sockI,sockT=np.concatenate(sockI),np.concatenate(sockT);sockW=ss(cKDTree(np.concatenate([V0[rimI],V0[M.mask('upper_lip')|M.mask('lower_lip')]])).query(V0[sockI])[0],1.,6.)+.02
# lids' contact line of the closed mouth
lipu=M.mask('upper_lip')|M.mask('lower_lip')
LINE9=np.array([(-21.8,-71),(-18,-70.3),(-14,-69),(-8,-68),(-4,-68),(0,-68.2),(4,-68),(8,-68),(14,-69),(18,-70.3),(21.8,-71)]);LINEU=np.array([(-21,-72),(-17.2,-70.6),(-13.5,-69.5),(-7.6,-68.8),(-3.8,-69.0),(0,-69.6),(3.8,-69.1),(7.6,-68.8),(13.5,-69.5),(17.2,-70.6),(20.9,-72.1)])
lm('f',LINE9+[0,.5],LINEU+[0,.35],.6);lm('f',LINE9-[0,.7],LINEU-[0,.55],.6)
AL=sp.vstack(A_).tocsr();TL=np.concatenate(T_);WL=np.concatenate(W_)
# ---------------------------------------------------------------- stage 0: landmark warp (3D biharmonic spline) ; neck and shoulders pinned to f9
src=np.concatenate([AL@V0,V0[rimI]]);dst=np.concatenate([TL,rimT])
nb=np.where(sk&(V0[:,2]<-150))[0];nb=nb[::max(1,len(nb)//60)];crown=lambda V:V[np.abs(V[:,0])<3]
def extp(V,d): return V[(V@np.array(d,float)).argmax()]
ds=[(0,.3,1),(0,1,.6),(0,1,0),(.7,.5,.5),(-.7,.5,.5),(.9,.4,.15),(-.9,.4,.15),(.6,.9,0),(-.6,.9,0),(.5,.2,1),(-.5,.2,1)];ce=np.array([0,70,20.]);nose_=lambda V:V
def hit(V,F,d):
    d=N(np.array(d,float));g=V[F].mean(1)-ce;q=np.linalg.norm(np.cross(g,d),axis=1);k=(g@d>30);i=np.where(k)[0][q[k].argsort()[:4]];return ce+d*np.median(g[i]@d)
src=np.concatenate([src,V0[nb],[hit(SV0,SF,d) for d in ds],V0[sockI][::12]]);dst=np.concatenate([dst,V0[nb],[hit(TV,TF,d) for d in ds],sockT[::12]]);_,iu=np.unique(src.round(1),axis=0,return_index=True)
warp=RBFInterpolator(src[iu],dst[iu],kernel='linear',degree=1,smoothing=.5);VB=V0.copy();VB[sk]=warp(V0[sk]);print('landmark warp rms',np.sqrt(((AL@VB-TL)**2).sum(1).mean()).round(2))
# ---------------------------------------------------------------- weights
SVb=S@VB;x9,y9,z9=SV0[:,0],SV0[:,1],SV0[:,2];wd=np.zeros(S.shape[0]);wd[ext]=1
ear=np.zeros(n,bool);ear[D['ears']]=1;earS=np.asarray(abs(S)@ear.astype(float)).ravel()>.3;wd[earS]*=.0
dr=cKDTree(S[rimI]@V0).query(SV0)[0];dl=cKDTree(S[rimI]@V0).query(SV0)[0]
wd*=ss(dr,.7,2.0)                                 # lid margin: thickness is ours
nos=np.exp(-(((np.abs(x9)-8.5)/4.4)**2+((z9+43.5)/4.2)**2)**2)*(y9<0)*(np.abs(x9)<20);wd*=1-.97*nos                      # nostril opening
ala=np.exp(-(((np.abs(x9)-15.5)/4.5)**2+((z9+42)/7.5)**2)**2)*(y9<4);wd*=1-.4*ala*(1-nos)                      # wing crease is painted, not modelled, in H01U
lipd=cKDTree(np.concatenate([(AL@V0)[-22:]])).query(SV0)[0];wd*=.25+.75*ss(lipd,1.5,3.)
hl=lambda y:np.interp(y,[-12,-5,2,8,25,45,60,70],[50,47,40,30,20,2,-18,-25])                      # painted hairline of H01U: above it there is a hair cap with a step
capw=ss(SVb[:,2]-hl(SVb[:,1]),-6,2);wd*=1-.88*capw
tb=lambda y:ss(y,25,105)                                             # the collar sits higher at the nape: return to head_f9 earlier there
nk=ss(SVb[:,2],-104+42*tb(SVb[:,1]),-146+40*tb(SVb[:,1]));wd*=1-nk;wd[~ext]=0
wf=np.zeros(n);wf[sk]=ss(VB[sk,2],-116+42*tb(VB[sk,1]),-172+52*tb(VB[sk,1]))                    # neck and shoulders: back to head_f9
# ---------------------------------------------------------------- thin plate on the control mesh
idx=np.where(sk)[0];rm=np.full(n,-1);rm[idx]=np.arange(len(idx));T=tri(Q)
def cot(V):
    L=sp.csr_matrix((n,n));ar=np.zeros(n)
    for a,b,c in ((0,1,2),(1,2,0),(2,0,1)):
        i,j,k=T[:,a],T[:,b],T[:,c];u=V[j]-V[i];w=V[k]-V[i];cr=np.linalg.norm(np.cross(u,w),axis=1);ct=np.clip((u*w).sum(1)/(cr+1e-9),.02,6)/2;L=L+sp.csr_matrix((ct,(j,k)),(n,n))+sp.csr_matrix((ct,(k,j)),(n,n));ar+=np.bincount(i,cr/6,n)
    return sp.diags(np.asarray(L.sum(1)).ravel())-L,ar
Lc,Ar=cot(VB);Lc=Lc[idx][:,idx];Ai=np.maximum(Ar[idx],.15);BI=Lc.T@sp.diags(1/Ai)@Lc;SI=S[:,idx];As=np.asarray(S.T@np.zeros(S.shape[0])).ravel()
sar=np.zeros(S.shape[0])
for a in range(3): sar+=np.bincount(SF[:,a],np.linalg.norm(np.cross(SVb[SF[:,1]]-SVb[SF[:,0]],SVb[SF[:,2]]-SVb[SF[:,0]]),axis=1)/6,S.shape[0])
X=VB.copy();base=VB.copy();ALi=AL[:,idx];RI=S[rimI][:,idx];KI=sp.csr_matrix((np.ones(len(sockI)),(np.arange(len(sockI)),rm[sockI])),(len(sockI),len(idx)))
def nearest(sv,i,vn):
    d,j=ptree.query(np.concatenate([sv[i],vn[i]*LAMN],1),k=6,workers=2);w=1/(d+.3);w/=w.sum(1,keepdims=True);return (P[j]*w[...,None]).sum(1),N((PN[j]*w[...,None]).sum(1))
di=np.where(wd>.01)[0]
for ell,wl,wr,it in ((40,1500,1500,6),(20,500,600,8),(10,120,200,12),(6,40,80,14),(4,14,50,18),(3.,7,40,24)):
    al=ell**4;W=wd*sar
    LHS=(SI.T@sp.diags(W)@SI+al*BI+wl*ALi.T@sp.diags(WL*4)@ALi+wr*RI.T@RI+.3*KI.T@sp.diags(sockW)@KI*max(1,ell/6)+sp.diags(wf[idx]*Ai*3)+sp.diags(np.full(len(idx),1e-6))).tocsc();lu=splu(LHS,permc_spec='MMD_AT_PLUS_A',options=dict(SymmetricMode=True),diag_pivot_thresh=0.)
    for k in range(it):
        sv=S@X;vn=R.normals(sv,SF);cp,cn=nearest(sv,di,vn);r=((sv[di]-cp)*cn).sum(1);t=sv.copy();dist=np.linalg.norm(sv[di]-cp,axis=1);t[di]=sv[di]-cn*r[:,None]
        rhs=SI.T@(W[:,None]*(t-S@base))+wl*ALi.T@((WL*4)[:,None]*(TL-AL@base))+wr*RI.T@(rimT-S[rimI]@base)+.3*max(1,ell/6)*KI.T@(sockW[:,None]*(sockT-base[sockI]))+(wf[idx]*Ai*3)[:,None]*(V0[idx]-base[idx])
        d=lu.solve(rhs);Xn=base.copy();Xn[idx]+=d;mv=np.abs(Xn-X).max();X=X+1.0*(Xn-X)
    g=wd[di]>.9;print(f'l={ell} move {mv:.3f} plane rms {np.sqrt((r[g]**2).mean()):.3f} p95 {np.percentile(np.abs(r[g]),95):.3f} lm rms {np.sqrt(((AL@X-TL)**2).sum(1).mean()):.2f} rim rms {np.sqrt(((S[rimI]@X-rimT)**2).sum(1).mean()):.2f}',flush=True)
# ---------------------------------------------------------------- eyes, mouth interior, output
Vn=X.copy();e=M.mask('eyes') if 'eyes' in M.groups else M.mask('left_eye')|M.mask('right_eye');Vn[e]=Va[e]
for g_ in ('upper_teeth_and_gums','lower_teeth_and_gums','tongue'): k=M.mask(g_);Vn[k]=(V0[k]-cA)*[.9,.85,.9]+cB+[0,1.5,0]
sv=S@X;out=dict(D);out.update(v=Vn/1000,sv=sv/1000,lm68=M.landmarks68(Vn)/1000);np.savez(OUT,**out);np.savez(B+'t/w.npz',wd=wd,rimI=rimI,rimT=rimT,TL=TL,LX=AL@X,VB=VB,ext=ext,DET=DET)

q=np.linalg.norm(AL@X-TL,axis=1);i=q.argsort()[::-1][:14];print('worst landmarks',[(tuple((AL@V0)[k].round(0).astype(int)),(AL@X-TL)[k].round(1).tolist()) for k in i])
