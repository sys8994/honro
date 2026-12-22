"""Second stage on the ICT topology (vertex ids kept): one symmetric smooth offset d of the skin (face, head, mouth and eye sockets) that
follows the dense landmarks of the four photos and the DAViD normals. Same idea and same normals as the GNM candidate (work/fit/refine.py).
refine.py fit.npz out.npz [lm weight] [normal weight] [smooth] [rounds]"""
import sys;sys.path[:0]=['/home/user/human/work/ict','/home/user/human/src'];import numpy as np,scipy.sparse as sp,scipy.sparse.linalg as sl,cv2,fit as X,ictlib as I,raster as R
from scipy.spatial import cKDTree
m=X.m;N=14062;a=sys.argv;WL,WN,LAM=[float(q) for q in (a[3:6]+['300','1','1'][len(a[3:6]):])];ROUNDS=int(a[6]) if len(a)>6 else 3
r=dict(np.load(a[1]));keys=[str(k) for k in r['keys']];FO=float(r['focal']);PP=r['pp'];Vn=X.verts(r['identity']);v0=Vn[:N]
PF=I.part_faces(m.F,'face','head','mouth','sockL','sockR');Fq=m.F[PF];F=I.tris(Fq);FA=I.tris(m.F[I.part_faces(m.F,'face','head','mouth','sockL','sockR','eyeL','eyeR')]);outer=(F<11248).all(1)
q=np.where(Fq<0,Fq[:,:1],Fq);E=np.unique(np.sort(np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]),1),axis=0);E=E[E[:,0]!=E[:,1]]
mi=X.mi[:N];assert (mi<N).all()
# symmetric parametrisation: one unknown vector per mirror pair, midline has no x
rep=np.minimum(np.arange(N),mi);ur,inv=np.unique(rep,return_inverse=True);n=len(ur);sg=np.where(np.arange(N)==rep,1.,-1.);mid=mi==np.arange(N)
S=sp.csr_matrix((np.concatenate([np.where(mid,0,sg),np.ones(N),np.ones(N)]),(np.concatenate([np.arange(N)*3+c for c in range(3)]),np.concatenate([inv*3+c for c in range(3)]))),(3*N,3*n))
deg=np.bincount(E.ravel(),minlength=N).astype(float);La=sp.diags(1/np.maximum(deg,1))@sp.csr_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(N,N))-sp.eye(N)
lo=v0[m.lm68[8]];brow=v0[m.lm68[17:27],1].min()-.004
inner=np.zeros(N,bool);inner[11248:]=True
# nostrils/mouth inside of the face sheet: hidden, keep; ears: no normals; neck fades out
ear=np.zeros(N);C_=np.load('corr.npz');import gnmlib as G;g=G.load();ev=g.template[g.mask('ears')]*100;ear=(cKDTree(ev).query(C_['reg'])[0]<.12).astype(float);ear=np.r_[ear,np.zeros(N-len(ear))];dear=cKDTree(v0[ear>.5]).query(v0)[0]
rim=np.unique(Fq[((Fq>=13294).any(1))&((Fq<9409)&(Fq>=0)).any(1)]);rim=rim[rim<9409];dlid=cKDTree(v0[rim]).query(v0)[0]
mouthc=v0[m.lm68[48:60]];dm=cKDTree(mouthc).query(v0)[0];nos=v0[m.lm68[31:36]]+[0,.002,0];dn=cKDTree(nos).query(v0)[0]
# inside of the nostrils: vertices near the nose base that no outside view sees; they only follow smoothly
vt=X.V0-X.V0[m.lm68[33]];vt=np.stack([vt[:,0],-vt[:,2],vt[:,1]],1);seen=np.zeros(N,bool)
for az in(0,35,-35,70,-70):
    for el in(20,0,-25):
        cam=R.Cam(az,el,height=.09,center=(0,0,.005),W=900,H=1100);ti,zb,_=cam.raster(vt,F);t_=np.unique(ti[ti>=0]);seen[np.unique(F[t_])]=True
nin=(~seen)&(cKDTree(v0[m.lm68[31:36]]+[0,.004,-.002]).query(v0)[0]<.018)&(np.arange(N)<9409);print('nostril inside vertices',nin.sum())
st=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));hl=1-.9*st(np.abs(v0[:,0]),.047,.060)*st(v0[:,1],v0[m.lm68[36],1]+.012,v0[m.lm68[36],1]+.022)   # hairline at the temples: no trustworthy normals
FWv=(~nin)*hl*np.clip((dn-.004)/.004,.25,1)*np.clip((dear-.008)/.020,0,1)*np.clip((v0[:,1]-(lo[1]-.045))/.02,0,1)*np.clip((dlid-.0012)/.003,.0,1);FW=FWv[F].mean(1)*outer
print('eyelid rim vertices',len(rim),'unknowns',3*n)
def samp(A,xy):
    h,w=A.shape[:2];x=np.clip(xy[:,0]-.5,0,w-1.001);y=np.clip(xy[:,1]-.5,0,h-1.001);i=x.astype(int);j=y.astype(int);fx,fy=x-i,y-j
    if A.ndim==3: fx,fy=fx[:,None],fy[:,None]
    return A[j,i]*(1-fx)*(1-fy)+A[j,i+1]*fx*(1-fy)+A[j+1,i]*(1-fx)*fy+A[j+1,i+1]*fx*fy
tri,bc=X.tri,X.bc.copy();bc[bc.sum(1)<.5]=1/3;w0=r['weight'].copy();w0[nin[X.tri].any(1)]=0;d=np.zeros((N,3));fl=np.array([1.,-1,-1])
# seam pairs: facing vertices of the closed mouth of the template
mth=np.where((np.abs(m.v0[:N,0])<2.6)&(np.abs(m.v0[:N,1]-m.v0[m.lm68[62],1])<.35)&(m.v0[:N,2]>m.v0[m.lm68[48],2]-.6))[0];mth=mth[(mth<9409)|((mth>=11248)&(mth<13294))]
vn=R.normals(m.v0[:N],F);uu=mth[vn[mth,1]<-.75];ll=mth[vn[mth,1]>.75];dd_,ii_=cKDTree(m.v0[ll][:,[0,2]]).query(m.v0[uu][:,[0,2]]);k_=(dd_<.12)&(m.v0[uu,1]>m.v0[ll[ii_],1]-.02)&(m.v0[uu,1]-m.v0[ll[ii_],1]<.12);up,lw=uu[k_],ll[ii_[k_]];print('seam pairs',len(up),'template gap mm',((m.v0[up]-m.v0[lw])[:,1]*10).mean().round(2))
print('fit gap mm',((v0[up]-v0[lw])[:,1]*1000).mean().round(2),((v0[up]-v0[lw])[:,1]*1000).max().round(2))
NRM={k:np.load(f'nrm_{k}.npz') for k in keys};IM={k:cv2.imread(f'/home/user/human/work/fit/{k}.png') for k in keys}
# lids: every skin vertex that lies within 3 mm of the eyeball in the template keeps that clearance to the (translated) eyeball
EYE={}
def ball(V,s):
    A0,ir=I.PARTS['eye'+s][0],I.IRIS[s];q_=V[A0:ir[0]];c=np.linalg.lstsq(np.c_[2*q_,np.ones(len(q_))],(q_**2).sum(1),rcond=None)[0][:3];u=V[A0:ir[1]]-c;ru=np.linalg.norm(u,axis=1);return c,cKDTree(u/ru[:,None]),ru
def clr(P,b,t=0.):
    w=P-b[0]-t;rw=np.linalg.norm(w,axis=1);nr=w/rw[:,None];return rw-b[2][b[1].query(nr,k=14)[1]].max(1),nr
for s in 'LR':
    bt=ball(X.V0,s);cand=np.where((dlid<.012)&((v0[:,0]>0)==(s=='L')))[0];ct,_=clr(X.V0[cand],bt);j=ct<.003;EYE[s]=dict(id=cand[j],ct=ct[j],b=ball(Vn,s),t=np.zeros(3));print('lid contact vertices',s,j.sum(),'template clearance mm',(ct[j]*1000).min().round(2),(ct[j]*1000).max().round(2))
def seat(s,P):
    """eyeball translation that brings the clearances back"""
    e=EYE[s];w=np.exp(-(e['ct']/.0012)**2)+.05
    for _ in range(12):
        c,nr=clr(P[e['id']],e['b'],e['t']);g=c-e['ct'];e['t']=e['t']+np.linalg.solve((nr*w[:,None]).T@nr+.03*w.sum()*np.eye(3),(nr*w[:,None]).T@g)
    return clr(P[e['id']],e['b'],e['t'])
for rd in range(ROUNDS):
    A=[];B=[]
    for s in 'LR':
        e=EYE[s];c,nr=seat(s,v0+d);k_=np.arange(len(c));wg=30*np.exp(-(e['ct']/.002)**2);A.append(sp.csr_matrix(((nr*wg[:,None]).ravel(),(np.repeat(k_,3),(e['id'][:,None]*3+np.arange(3)).ravel())),(len(c),3*N)));B.append(wg*((nr*d[e['id']]).sum(1)+e['ct']-c))
    for f,k in enumerate(keys):
        full=Vn+np.tensordot(r['expression'][f],X.X,1);full[:N]+=d;vp=X.posed(r,f,full);M=r['rot'][f].T*fl;H,W=1152,768
        # landmarks
        P=np.einsum('kjc,kj->kc',vp[tri],bc);p=FO*P[:,:2]/P[:,2:]+PP;res=p-r['lm'][f];s=np.sqrt(.5/np.maximum(np.load(f'/home/user/human/work/fit/lm_{k}.npz')['w'][:663],1e-6))*.75;r2=(res**2).sum(1)/(s*1.2)**2;w=np.sqrt(WL*w0*(4./s)**2/(1+r2/9.))*(P[:,2]/FO)
        J=np.zeros((663,2,3));J[:,0,0]=J[:,1,1]=FO/P[:,2];J[:,:,2]=-FO*P[:,:2]/P[:,2:]**2;J=np.einsum('kab,cb->kac',J,M)*w[:,None,None]
        ii=np.arange(663*2);rows=np.repeat(ii,9);cols=(tri[:,None,:,None]*3+np.arange(3)[None,None,None]);cols=np.broadcast_to(cols,(663,2,3,3)).ravel();vals=(J[:,:,None,:]*bc[:,None,:,None]).ravel();Al=sp.csr_matrix((vals,(rows,cols)),(1326,3*N));A.append(Al);B.append(-(res*w[:,None]).ravel()+Al@d.ravel())
        if rd==0 or rd==ROUNDS-1: ok=w0>.99;print(f' round {rd} {k}: core {np.linalg.norm(res,axis=1)[ok].mean():.2f} px')
        # normals
        im=IM[k];NT=NRM[k]['n'].astype(np.float32);NW=NRM[k]['w'].astype(np.float32);lm=r['lm'][f];h=lm[:,1].max()-lm[:,1].min();q2=vp[:,:2]/vp[:,2:]*FO+PP
        tid,zb,b_=R.raster(q2[FA],vp[:,2][FA],W,H);vis=np.zeros(len(FA),bool);t,c=np.unique(tid[tid>=0],return_counts=True);vis[t]=True;nm=R.interp(R.normals(vp,FA),FA,tid,b_);nm/=np.linalg.norm(nm,axis=-1,keepdims=True)+1e-9
        key={tuple(sorted(x)):i for i,x in enumerate(FA.tolist())};vis=vis[[key[tuple(sorted(x))] for x in F.tolist()]]
        mk=((tid>=0)&(NW>.05)).astype(np.float32);sgm=h*.085;bl=lambda x:cv2.GaussianBlur(x*mk[...,None],(0,0),sgm)/np.maximum(cv2.GaussianBlur(mk,(0,0),sgm),1e-3)[...,None];TN=NT+.75*(bl(nm.astype(np.float32))-bl(NT));TN/=np.linalg.norm(TN,axis=-1,keepdims=True)+1e-9
        L=cv2.GaussianBlur(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),h*.004);hair=np.clip((L-58)/35,0,1);cl=k.startswith('clean');hair=cv2.GaussianBlur(cv2.erode(hair,np.ones((13,13) if cl else (5,5))),(0,0),2.5)
        ce=q2[F].mean(1);tn=samp(TN,ce);wf=samp(hair*np.clip(NW,0,1),ce)*FW;vv=vp[:N];fn=np.cross(vv[F[:,1]]-vv[F[:,0]],vv[F[:,2]]-vv[F[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12;cc=vv[F].mean(1);cz=-(fn*cc).sum(1)/np.linalg.norm(cc,axis=1);cz=np.clip((cz-.30)/.4,0,1)*(2. if cl else .7)
        if not cl: cz=cz*np.clip((brow-v0[F].mean(1)[:,1])/.006,0,1)
        wt=wf*cz*vis*np.clip(((fn*tn).sum(1)-.60)/.25,0,1)*WN;j=np.where(wt>.02)[0];Tn=tn[j]@M.T    # neutral frame; expression offsets are small rotations, ignored
        if rd in(0,ROUNDS-1): print('   normals: triangles',len(j),'mean angle',np.degrees(np.arccos(np.clip((fn[j]*tn[j]).sum(1),-1,1))).mean().round(2))
        nx=full[:N]-d
        for e0,e1 in((0,1),(1,2),(2,0)):
            i0,i1=F[j,e0],F[j,e1];ed=nx[i1]-nx[i0];ww=np.sqrt(wt[j]/(np.linalg.norm(ed,axis=1)+1e-9));rr=np.arange(len(j));tt=Tn*ww[:,None]
            A.append(sp.csr_matrix((np.concatenate([-tt.ravel(),tt.ravel()]),(np.tile(np.repeat(rr,3),2),np.concatenate([(i0[:,None]*3+np.arange(3)).ravel(),(i1[:,None]*3+np.arange(3)).ravel()]))),(len(j),3*N)));B.append(-(ed*Tn).sum(1)*ww)
    I3=sp.eye(3);sm=np.full(N,240.*LAM);sm[(dlid<.004)]*=2.;A.append(sp.kron(sp.diags(np.sqrt(sm)),I3)@sp.kron(La,I3));B.append(np.zeros(3*N))
    # the total offset from the ICT mean head must be smooth too: takes out the ripples that high identity modes put on lips and nostrils
    base_=X.V0[:N]*(np.linalg.norm(v0[m.lm68[36]]-v0[m.lm68[45]])/np.linalg.norm(X.V0[m.lm68[36]]-X.V0[m.lm68[45]]));od=v0-base_;s2=240*LAM*(.15+3.*np.exp(-(dm/.012)**4)+4.*np.exp(-(dn/.007)**4)+1.*np.exp(-(dlid/.006)**2)+2.*np.exp(-(cKDTree(v0[m.lm68[[21,22,27]]]).query(v0)[0]/.014)**4)+.6*(1-hl)+15.*nin);Q_=sp.kron(sp.diags(np.sqrt(s2)),I3)@sp.kron(La,I3);A.append(Q_);B.append(-Q_@od.ravel())
    an=np.full(N,1.2);an[inner]=.6;an=np.maximum(an,30*np.clip((lo[1]-.03-v0[:,1])/.04,0,1));A.append(sp.kron(sp.diags(np.sqrt(an)),I3));B.append(np.zeros(3*N))
    # closed calm mouth: inner lip points of the neutral shape meet
    kk=np.arange(len(up));gp0=np.zeros(len(up))   # subdivision opens the seam a little again
    wg=8.;A.append(sp.csr_matrix((np.r_[np.full(len(kk),wg),np.full(len(kk),-wg)],(np.r_[kk,kk],np.r_[up*3+1,lw*3+1])),(len(kk),3*N)));B.append(wg*(gp0-(v0[up]-v0[lw])[:,1]))
    AA=(sp.vstack(A)@S).tocsr();b=np.concatenate(B);K=(AA.T@AA).tocsc();K=K+1e-6*sp.eye(3*n);x=sl.cg(K,AA.T@b,maxiter=1500,rtol=1e-6,M=sp.diags(1/K.diagonal()))[0];d=(S@x).reshape(-1,3)
face=(np.arange(N)<9409);nd=np.linalg.norm(d,axis=1)*1000;print('offset mm: face mean %.2f 95%% %.2f max %.2f | all max %.2f'%(nd[face].mean(),np.percentile(nd[face],95),nd[face].max(),nd.max()))
# parts that are not in the system: eyeballs rigid (keep contact with the lid rim), lid helpers and lashes follow the lid, teeth follow the lips softly
V=Vn.copy();V[:N]+=d
for s in 'LR':
    e=EYE[s];c,nr=seat(s,V[:N]);A0,B0=I.PARTS['eye'+s];V[A0:B0]+=e['t'];g=e['ct']-c;w=np.exp(-(e['ct']/.002)**2);print('eyeball',s,'moves mm',(e['t']*1000).round(2),'lid clearance error before the last push mm',(g*1000*(w>.5)).min().round(2),(g*1000*(w>.5)).max().round(2))
    o_=np.where((dlid<.014)&((v0[:,0]>0)==(s=='L')))[0];K=lambda P,sc:(lambda D2:(lambda W:W/(W.sum(1,keepdims=True)+1e-9))(np.exp(-(D2/sc)**2)*w))(np.linalg.norm(P[:,None]-v0[e['id']][None],axis=-1));push=nr*g[:,None];f_=np.exp(-(cKDTree(v0[e['id'][w>.5]]).query(v0[o_])[0]/.004)**2);V[o_]+=K(v0[o_],.0014)@push*f_[:,None]
    for p in('lac','blend','occ','lash'):
        x0,x1=I.PARTS[p+s];V[x0:x1]+=K(Vn[x0:x1],.002)@(d[e['id']]+push)
    c2,_=clr(V[e['id']],e['b'],e['t']);print('   after',((c2-e['ct'])*1000*(w>.5)).min().round(2),((c2-e['ct'])*1000*(w>.5)).max().round(2))
lip=np.unique(np.r_[m.lm68[48:]]);V[I.PARTS['gums'][0]:I.PARTS['teeth'][1]]+=d[lip].mean(0)*[0,1,1]
V=X.sym(V);np.savez(a[2],verts=V,d=d,identity=r['identity'],base=Vn)
