"""Turn the simulated garments into render geometry: panels (welded, quads), folded collar bands, stitches, leather strap, cap.
tv/bin/python build.py white.pkl green.pkl head.npz parts.npz"""
import sys;sys.path[:0]=['/home/user/human/work/clothA','/home/user/human/src'];import numpy as np,pickle,raster as RA
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d as g1,gaussian_filter as gf,maximum_filter1d as mx1
from scipy.spatial import cKDTree
ZC=-.43                                           # bust cut
N=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-12)
OUT={}
def put(name,V,F,uv,uv2,mat,thick=0.,sub=0,F3=None):
    """F quads (n,4); uv per vertex or per corner"""
    OUT[name+'|v']=V.astype(np.float32);OUT[name+'|q']=np.asarray(F,int);OUT[name+'|t']=np.zeros((0,3),int) if F3 is None else np.asarray(F3,int);OUT[name+'|uv']=uv.astype(np.float32);OUT[name+'|uv2']=uv2.astype(np.float32);OUT[name+'|i']=np.array([mat,str(thick),str(sub)])
def nz(u,f,seed,oct=4):
    r=np.random.default_rng(seed);return sum(np.sin(u*2*np.pi*f*r.uniform(.6,1.7)*(1.5**k)+r.uniform(0,6.28))/(1.4**k) for k in range(oct))/2.
def smoothed(d,boost=0.):
    g,x,r=d['g'],d['x'].copy(),d['R'];P=g['P'];pan=np.isnan(g['sd'][:,0]);ue_=g['ue'];Q=g['Q'];T=g['T'];sm=np.unique(np.r_[Q.ravel(),T.ravel()])
    ij=np.r_[Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]],T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]];S0=g['S'][:,0];fix=np.zeros(len(x),bool);fix[S0]=1
    for lam in (.5,-.52,.5,-.52):                 # Taubin: remove solver noise, keep folds
        a=np.zeros_like(x);c=np.zeros(len(x));np.add.at(a,ij[:,0],x[ij[:,1]]);np.add.at(a,ij[:,1],x[ij[:,0]]);np.add.at(c,ij.ravel(),1);m=(c>0)&~fix;x[m]+=lam*(a[m]/c[m,None]-x[m])
    if 'seam' in d: a,b=d['seam'].T;m=(x[a]+x[b])/2;x[a]=m;x[b]=m
    if boost:                                      # exaggerate the folds: offset from a heavily smoothed copy, less inwards than outwards
        tr=r['tri'][r['kind']==0];b0=x.copy();c=np.zeros(len(x));np.add.at(c,ij.ravel(),1);m=(c>0)&~fix
        for _ in range(int(3.2e-3/g['h']**2)): a=np.zeros_like(x);np.add.at(a,ij[:,0],b0[ij[:,1]]);np.add.at(a,ij[:,1],b0[ij[:,0]]);b0[m]+=.5*(a[m]/c[m,None]-b0[m])
        n=RA.normals(b0,tr);h=((x-b0)*n).sum(1);dd=np.where(pan,cKDTree(P[S0]).query(P)[0],0);t=np.clip(dd/.03,0,1);t=t*t*(3-2*t)*np.clip((ue_-np.abs(P[:,0]))/.04,0,1);x+=(n*(np.where(h>0,boost,boost*.45)*np.clip(h,-.012,.012)*t)[:,None]);print('fold rms mm',1000*h[m].std())
    return x
def panel(d,x,name,mat,thick,crop=None):
    g=d['g'];P=g['P'];Q=g['Q'];T=g['T'];S0=g['S'][:,0]
    C=P[S0];side=np.sign(g['s']+1e-9);u2=np.zeros((len(x),2));u2[:,1]=1.
    for sg in (1,-1):                              # distance to the collar seam and position along it
        k=np.where(side==sg)[0];ii=np.where(g['side']==sg)[0];t=cKDTree(C[k]);dd,j=t.query(P[ii]);u2[ii]=np.c_[g['s'][k[j]],dd]
    mp=np.arange(len(x))
    if 'seam' in d:
        a,b=d['seam'].T;mp[b]=a
    uvc=np.r_[P[Q].reshape(-1,2),P[T].reshape(-1,2)];uvd=np.r_[u2[Q].reshape(-1,2),u2[T].reshape(-1,2)];Q=mp[Q];T=mp[T]
    if crop is not None:                          # only a margin beyond the seam is ever visible
        kq=(u2[g['Q']][:,:,1].min(1)<crop);kt=(u2[g['T']][:,:,1].min(1)<crop);uvc=np.r_[P[g['Q'][kq]].reshape(-1,2),P[g['T'][kt]].reshape(-1,2)];uvd=np.r_[u2[g['Q'][kq]].reshape(-1,2),u2[g['T'][kt]].reshape(-1,2)];Q=Q[kq];T=T[kt]
    ids=np.unique(np.r_[Q.ravel(),T.ravel()]);rm=np.full(len(x),-1);rm[ids]=np.arange(len(ids));put(name,x[ids],rm[Q],uvc,uvd,mat,thick,2,rm[T])
def band(d,name,mat,t,seed,ds=.0018,wob=.0004,trim=None):
    """folded strip: outer face, rounded neckline fold, inner face back to the seam"""
    g,x=d['g'],d['x'];S=g['S'];X=x[S];m=len(S);k=g1(np.eye(1)[0],1) if 0 else None
    X=np.stack([g1(X[...,c],.8,axis=0,mode='nearest') for c in range(3)],-1);s=g['s'];dd=g['d'];w=g['band'];ss=np.arange(s[0],s[-1],ds);Y=CubicSpline(s,X,axis=0)(ss);D2=CubicSpline(dd,Y,axis=1)
    nc=30;a=np.linspace(0,1,nc);dm=w*(a-.0);mid=D2(dm);Ts=N(np.gradient(mid,axis=0));Wd=N(np.gradient(mid,axis=1));Nn=N(np.cross(Ts,Wd))                  # surface normal
    out=np.array([0,.09,-.17]);sg=np.sign((Nn*(mid-out)).sum(-1).mean());Nn=Nn*sg
    r=t/2;e=np.clip(np.minimum(dm,w-dm)/r,0,1);prof=r*np.sqrt(np.clip(1-(1-e)**2,0,1))      # half thickness with round edges
    dfine=np.r_[np.linspace(0,1,7)**2*r*1.2,np.linspace(r*1.6,w-r*1.6,22),w-(np.linspace(1,0,7)**2*r*1.2)];mid=D2(dfine);Wd=N(D2(dfine,1));Ts=N(np.gradient(mid,axis=0));Nn=N(np.cross(Ts,Wd))*sg
    e=np.clip(np.minimum(dfine,w-dfine)/r,0,1);prof=r*np.sqrt(np.clip(1-(1-e)**2,0,1));U=ss[:,None];
    edge=np.exp(-dfine/.0035)[None];pk=(.00022*np.sin(ss*2*np.pi/.0052+1.3*nz(ss,30,seed+5))*(1+.5*nz(ss,18,seed)))[:,None]*np.exp(-np.abs(dfine-.0035)/.0035)[None]   # stitch puckers near the seam
    soft=(.00035*nz(ss,16,seed+1)[:,None]+.0003*nz(ss,38,seed+2)[:,None])*np.sin(np.pi*dfine/w)[None]                  # hand pressed unevenness
    fold=wob*(1.1*nz(ss,14,seed+3,3)+.30*nz(ss,60,seed+4))[:,None]*np.exp(-(w-dfine)/.004)[None]
    top=mid+Nn*(prof[None]+(pk-.00025*np.exp(-((dfine-.0035)/.0010)**2)[None]*0+soft)*(prof/r)[None])[...,None]+Wd*fold[...,None];bot=mid-Nn*(prof[None]-soft*(prof/r)[None])[...,None]+Wd*fold[...,None]
    loop=np.concatenate([top,bot[:,-2:0:-1]],1);n,c=loop.shape[:2];ln=np.r_[0,np.cumsum(np.linalg.norm(np.diff(loop[n//2],axis=0),axis=1))];i=np.arange(n*c).reshape(n,c);j=np.roll(i,-1,1)
    q=np.stack([i[:-1],i[1:],j[1:],j[:-1]],-1).reshape(-1,4);uu=np.stack(np.broadcast_arrays(ss[:,None],ln[None]),-1).reshape(-1,2)
    A=loop.reshape(-1,3);nn=np.cross(A[q[:,1]]-A[q[:,0]],A[q[:,2]]-A[q[:,0]]);tn=np.repeat((Nn[:-1,3][:,None]),c,1).reshape(-1,3);good=(np.arange(len(q))%c)<len(dfine)-1;q=q[:,::-1] if (nn[good]*tn[good]).sum()<0 else q
    uc=uu[q].copy();wr=uc[...,1].max(1)-uc[...,1].min(1)>.5*ln[-1];uc[wr]=np.where(uc[wr][...,1:]<.25*ln[-1],uc[wr]+[0,ln[-1]+.001],uc[wr])
    dd2=np.r_[dfine,dfine[-2:0:-1]];face=np.r_[np.zeros(len(dfine)),np.ones(len(dfine)-2)];u2=np.stack(np.broadcast_arrays(dd2[None],face[None]*1.+0*ss[:,None]),-1).reshape(-1,2);put(name,A,q,uc.reshape(-1,2),u2[q].reshape(-1,2),mat,0,0)
    return dict(ss=ss,D2=D2,Nn=Nn,Ts=Ts,Wd=Wd,mid=mid,d=dfine,t=t,w=w,top=top)
def tube(P,Nr,rad,name,mat,sect=6,cap=True):
    """P (n,k,3) many short polylines -> capsules"""
    n,k,_=P.shape;T=N(np.gradient(P,axis=1));Nr=N(Nr-(Nr*T).sum(-1,keepdims=True)*T);B=np.cross(T,Nr);a=np.arange(sect)/sect*2*np.pi;rr=rad*np.sqrt(np.clip(1-np.linspace(-1,1,k)**2*.92,0,1)) if cap else np.full(k,rad)
    V=P[:,:,None]+(Nr[:,:,None]*np.cos(a)[:,None]+B[:,:,None]*np.sin(a)[:,None])*rr[None,:,None,None];i=np.arange(n*k*sect).reshape(n,k,sect);j=np.roll(i,-1,2);q=np.stack([i[:,:-1],j[:,:-1],j[:,1:],i[:,1:]],-1).reshape(-1,4)
    uv=np.stack([np.repeat(np.arange(n),k*sect)*.013,np.tile(np.repeat(np.linspace(0,1,k),sect),n)],1);put(name,V.reshape(-1,3),q,uv[q].reshape(-1,2),uv[q].reshape(-1,2),mat,0,0)
def stitches(b,name,mat,off,pitch,length,rad,seed,lift=.00015,sel=None):
    r=np.random.default_rng(seed);ss=b['ss'];c=np.arange(ss[0]+.01,ss[-1]-.01,pitch);c=c+r.normal(0,pitch*.05,len(c));L=length*(1+r.normal(0,.08,len(c)));sl=r.normal(0,.0002,len(c));k=7;a=np.linspace(-.5,.5,k)
    s=c[:,None]+L[:,None]*a;dv=off+sl[:,None]*a*2+r.normal(0,.00015,len(c))[:,None];j=np.abs(b['d']-off).argmin();f=lambda A:np.stack([np.interp(s,ss,A[:,j,q]) for q in range(3)],-1)
    base=f(b['top']);W=f(b['Wd']);n=f(b['Nn']);P=base+W*(dv-b['d'][j])[...,None]+n*(lift-rad*1.6*(2*np.abs(a))**4)[None,:,None];tube(P,n,rad,name,mat)
A0=np.array([.168,.12,-.195]);_d=np.array([-.235,0,-.41]);E2=-_d/np.linalg.norm(_d);E1=np.array([0,1.,0]);EN=np.array([-_d[2],0,_d[0]])/np.linalg.norm(_d)
WS_,TS=.0300,.0034;CC=(.0,-.175)
def polar(p): q=p-A0;a=q@E1-CC[0];b=q@E2-CC[1];return np.arctan2(a,b),np.hypot(a,b),q@EN          # angle from the shoulder top, front negative
def strap(pts,seed=5):
    """taut leather strap in the plane shoulder -> opposite hip, laid on the outer envelope of the cloth"""
    from scipy.spatial import ConvexHull
    th,r,l=polar(pts);m=(np.abs(l)<WS_/2+.002)&(pts[:,0]>-.10)&(pts[:,2]>-.41);th,r,l=th[m],r[m],l[m];nb=241;tb=np.radians(np.linspace(-162,162,nb));it=np.clip(((th-tb[0])/(tb[1]-tb[0])+.5).astype(int),0,nb-1);il=np.clip(((l+WS_/2)/WS_*7).astype(int),0,6);R=np.full((nb,7),np.nan)
    np.fmax.at(R,(it,il),r);lc=(np.arange(7)+.5)/7*WS_-WS_/2
    has=np.isfinite(R).any(1);mid=nb//2;i0=mid
    while i0>0 and has[max(0,i0-4):i0].any(): i0-=1
    i1=mid
    while i1<nb-1 and has[i1+1:i1+5].any(): i1+=1
    i0+=2;i1-=2;R[:i0]=np.nan;R[i1+1:]=np.nan
    for j in range(7):
        ok=~np.isnan(R[:,j]);R[:,j]=np.interp(tb,tb[ok],R[ok,j])
        for i,rg in ((i0,range(0,i0)),(i1,range(i1+1,nb))):                 # below the garment the strap simply runs on straight
            rr=np.median(R[max(i0,i-4):min(i1,i+4)+1,j]);p=np.array([rr*np.sin(tb[i]),rr*np.cos(tb[i])]);ib=max(i0,min(i1,i+(14 if i==i0 else -14)));rb=np.median(R[max(i0,ib-3):min(i1,ib+3)+1,j]);d=N(p-np.array([rb*np.sin(tb[ib]),rb*np.cos(tb[ib])]));d=d*.6+.4*np.array([-.06*np.sign(tb[i]),-1.]);d[0]*=.6
            for k in rg: M_=np.array([[np.sin(tb[k]),-d[0]],[np.cos(tb[k]),-d[1]]]);R[k,j]=np.clip(np.linalg.solve(M_,p)[0],.02,.6)
    env=g1(mx1(R.max(1),5),2.2,mode='nearest');P=np.stack([env*np.sin(tb),env*np.cos(tb)],1);h=ConvexHull(P).vertices;h=np.sort(h[h<nb]);hu=np.stack([np.interp(tb,tb[h],P[h,k]) for k in range(2)],1)
    rh=np.empty(nb)                                    # hull radius along each ray
    for i,t in enumerate(tb):
        k=np.clip(np.searchsorted(tb[h],t),1,len(h)-1);a,b=P[h[k-1]],P[h[k]];d=np.array([np.sin(t),np.cos(t)]);M_=np.array([d,a-b]).T;rh[i]=np.linalg.solve(M_,a)[0]
    rc=g1(.72*rh+.28*env,3.,mode='nearest');sl=g1((R*lc).sum(1)/(lc**2).sum(),7.,mode='nearest');sl=np.clip(sl,-.55,.55);rc=np.maximum(rc,g1(mx1((R-sl[:,None]*lc).max(1)*.6+.4*(R-sl[:,None]*lc).mean(1),3),2.));rc=g1(rc,1.5)
    rad=lambda t,l:np.interp(t,tb,rc)+np.interp(t,tb,sl)*l                                                       # underside radius
    tf=np.linspace(tb[0],tb[-1],6000);p2=np.stack([np.interp(tf,tb,rc)*np.sin(tf),np.interp(tf,tb,rc)*np.cos(tf)],1);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p2,axis=0),axis=1))];ss=np.arange(0,L[-1],.0015);tt=np.interp(ss,L,tf)
    pos=lambda t,l:A0+(rad(t,l)*np.sin(t)+CC[0])[...,None]*E1+(rad(t,l)*np.cos(t)+CC[1])[...,None]*E2+l[...,None]*EN
    n=len(ss);w=WS_/2;v=np.concatenate([np.linspace(-1,1,33)]);v=np.sign(v)*(1-(1-np.abs(v))**1.35);C0=pos(tt,np.zeros(n));T=N(np.gradient(C0,axis=0));Bv=N(pos(tt,np.full(n,.002))-pos(tt,np.full(n,-.002)));Nn=N(np.cross(T,Bv));Nn*=np.sign((Nn*(C0-(A0+CC[1]*E2))).sum(1).mean())
    ew=w*(1+.020*nz(ss,9,seed)+.010*nz(ss,40,seed+1));ew2=w*(1+.020*nz(ss,9,seed+2)+.010*nz(ss,40,seed+3));X=np.where(v[None]>0,v[None]*ew[:,None],v[None]*ew2[:,None])
    ed=w-np.abs(X);e=np.clip((1-np.abs(v))*w/.0014,0,1)[None];prof=TS/2*np.sqrt(np.clip(1-(1-e)**2,0,1));groove=-.00045*np.exp(-((ed-.0036)/.0009)**2);dome=.0006*(1-v**2)[None];curl=.0009*(np.abs(v)**3)[None]*nz(ss,7,seed+4)[:,None]
    mid=C0[:,None]+Bv[:,None]*X[...,None]+Nn[:,None]*(TS/2+curl)[...,None];top=mid+Nn[:,None]*(prof+groove+dome)[...,None];bot=mid-Nn[:,None]*prof[...,None]
    loop=np.concatenate([top,bot[:,-2:0:-1]],1);c=loop.shape[1];i=np.arange(n*c).reshape(n,c);j=np.roll(i,-1,1);q=np.stack([i[:-1],i[1:],j[1:],j[:-1]],-1).reshape(-1,4);xx=np.r_[v*w,v[-2:0:-1]*w];eg=np.r_[np.abs(v),np.ones(len(v)-2)*.6]
    uu=np.stack(np.broadcast_arrays(ss[:,None],xx[None]),-1).reshape(-1,2);u2=np.stack(np.broadcast_arrays(np.clip((eg-.80)/.2,0,1)[None],ss[:,None]*0),-1).reshape(-1,2);V=loop.reshape(-1,3);nn=np.cross(V[q[:,1]]-V[q[:,0]],V[q[:,2]]-V[q[:,0]]);k=(np.arange(len(q))%c)==16
    if (nn[k]*Nn[:-1]).sum()<0: q=q[:,::-1]
    put('strap',V,q,uu[q].reshape(-1,2),u2[q].reshape(-1,2),'leather')
    b=dict(ss=ss,d=X.mean(0)+w,top=top,Wd=np.repeat(Bv[:,None],len(v),1),Nn=np.repeat(Nn[:,None],len(v),1))
    for q_,off in enumerate((.0036,WS_-.0036)): stitches(b,f'strap_stitch{q_}','thread_leather',off,.0050,.0034,.00040,31+q_,lift=.00025)
    return rad,tb,rc,sl
def press(x,rad):
    """cloth yields under the strap, with a soft shoulder on both sides"""
    th,r,l=polar(x);lim=rad(th,np.clip(l,-WS_/2,WS_/2))-.0010;w=np.clip((np.abs(l)-WS_/2)/.010,0,1);w=1-w*w*(3-2*w);ex=np.maximum(0,r-lim)*w*(np.abs(th)<np.radians(148))*(r-lim<.03);a,b=np.sin(th),np.cos(th);print('strap press max mm',1000*ex.max(),'verts',(ex>1e-4).sum());return x-(a*ex)[:,None]*E1-(b*ex)[:,None]*E2
def cap(tris,z,name='cap',inset=.0016,h=.001):
    """flat dark base closing the inside of the bust just above the cut"""
    import cv2;from scipy.ndimage import binary_fill_holes,binary_closing;from scipy.spatial import Delaunay
    d=tris[...,2]-z;o=np.array([-.45,-.25]);im=np.zeros((900,900),np.uint8)
    for t,q in zip(tris[(d.min(1)<0)&(d.max(1)>0)],d[(d.min(1)<0)&(d.max(1)>0)]):
        p=[t[i][:2]+(t[j][:2]-t[i][:2])*q[i]/(q[i]-q[j]) for i,j in ((0,1),(1,2),(2,0)) if q[i]*q[j]<0]
        if len(p)==2: a,b=[tuple(int(v) for v in ((c-o)/h*16).round()) for c in p];cv2.line(im,a,b,255,1,cv2.LINE_8,4)
    m=binary_fill_holes(cv2.morphologyEx(im,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))>0);m=cv2.erode(m.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3)),iterations=1);cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);V=[];T=[];n=0
    for c in cs:
        c=c[:,0].astype(float)
        if len(c)<60: continue
        c=g1(c,3.,axis=0,mode='wrap')[::2];t=Delaunay(c).simplices;mm=np.array([cv2.pointPolygonTest(c.astype(np.float32),tuple(map(float,c[k].mean(0))),False)>0 for k in t]);V.append(np.c_[c*h+o,np.full(len(c),z)]);T.append(t[mm]+n);n+=len(c)
    V=np.concatenate(V);T=np.concatenate(T);uv=V[T].reshape(-1,3)[:,:2];put(name,V,np.zeros((0,4),int),uv,uv,'cap',0,0,T);print('cap',len(cs),len(V))
CREASE=[  # (u,v) polyline in the pattern, height m, half width m, second ridge
 ([(.142,-.035),(.128,.05),(.098,.125),(.058,.195)],.0050,.0075,.55),([(.196,.015),(.214,.10),(.250,.185)],.0042,.0080,.6),([(.120,.115),(.150,.19),(.178,.27)],.0036,.0085,.5),
 ([(-.120,-.03),(-.132,.055),(-.168,.135),(-.225,.205)],.0050,.0078,.6),([(-.092,.075),(-.118,.150),(-.170,.225),(-.21,.275)],.0044,.0085,.5),([(-.062,.150),(-.085,.23),(-.125,.31)],.0032,.0090,.5),
 ([(.118,-.060),(.150,-.13),(.215,-.20)],.0036,.0085,.5),([(-.112,-.065),(-.150,-.14),(-.220,-.215)],.0042,.0085,.6),([(-.050,-.075),(-.085,-.16),(-.120,-.27)],.0026,.0100,.4)]
def crease(d,x,amp=1.):
    """hand placed soft fold lines from collar and shoulder toward the armpit (outward only, so nothing below is touched)"""
    g=d['g'];P=g['P'];pan=np.isnan(g['sd'][:,0]);tr=d['R']['tri'][d['R']['kind']==0];n=RA.normals(x,tr);h=np.zeros(len(x));w0=np.stack([nz(P[:,0]*1.0+P[:,1]*.7,7,71),nz(P[:,1]-.4*P[:,0],8,72)],1)*.0045;ds=cKDTree(P[g['S'][:,0]]).query(P)[0]
    for k,(c,a,w,b) in enumerate(CREASE):
        c=np.array(c);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))];s=np.linspace(0,t[-1],160);q=g1(np.stack([np.interp(s,t,c[:,j]) for j in range(2)],1),16,axis=0,mode='nearest');T=N(np.gradient(q,axis=0));m=pan&((np.sign(q[0,1])*P[:,1]>-.05)&(g['side']==np.sign(q[0,0])))
        dd,i=cKDTree(q).query(P[m]+w0[m]);sd=np.einsum('ij,ij->i',P[m]+w0[m]-q[i],np.stack([-T[i,1],T[i,0]],1));r=i/159.;end=(dd-np.abs(sd))<.002;ta=np.clip(r/.18,0,1)*np.clip((1-r)/.45,0,1);ta=ta*ta*(3-2*ta);ww=w*(.8+.7*r);u=sd/ww
        h[m]+=a*ta*(np.exp(-np.where(u>0,u*1.35,u*.85)**2)+b*np.exp(-((u+2.7)/1.15)**2))*np.exp(-(np.maximum(0,dd-np.abs(sd))/w)**2)
    h*=np.clip((ds-.002)/.014,0,1);return x+n*(amp*h)[:,None]
def dense(x,T,k=3):
    b=np.array([(i/k,j/k,1-(i+j)/k) for i in range(k+1) for j in range(k+1-i)]);return np.einsum('bk,tkc->tbc',b,x[T]).reshape(-1,3)
if __name__=='__main__':
    w,g=[pickle.load(open(p,'rb')) for p in sys.argv[1:3]];head=np.load(sys.argv[3])
    xw=smoothed(w);xg=crease(g,smoothed(g,.8))
    panel(w,xw,'white_panel','white',.0009,crop=.075);bw=band(w,'white_band','white',.0021,11);stitches(bw,'white_stitch','thread_white',.0032,.0050,.0030,.00020,21)
    bg=band(g,'robe_band','green_band',.0028,12);stitches(bg,'robe_stitch','thread_green',.0036,.0056,.0036,.00028,22)
    pt=g['R']['kind']==0;nr=RA.normals(xg,g['R']['tri'][pt]);env=np.r_[dense(xg+nr*.0007,g['R']['tri'][pt]),bg['top'].reshape(-1,3)];rad,*_=strap(env);xp=press(xg,rad);panel(g,xp,'robe_panel','green',.0013);cap(xp[g['R']['tri'][pt]],ZC+.004)
    import body as BD;from sim import DEG         # thin inner layer that continues where the skin mesh ends, so nothing is see-through inside the V
    B=BD.Body(sys.argv[3]);Vb=B.pose(DEG);nb_=RA.normals(Vb,B.F);c=Vb[B.F].mean(1);k=(c[:,2]<-.195)&(c[:,2]>-.41)&(c[:,1]<.10)&(np.abs(c[:,0])<.165)&(nb_[B.F].mean(1)[:,1]<-.15);ids=np.unique(B.F[k]);rm=np.full(len(Vb),-1);rm[ids]=np.arange(len(ids));vi=Vb[ids]-nb_[ids]*.0018;T_=rm[B.F[k]];put('white_inner',vi,np.zeros((0,4),int),vi[T_].reshape(-1,3)[:,[0,2]],np.full((3*len(T_),2),.05),'white',0,0,T_)
    np.savez(sys.argv[4],**OUT);print({k:v.shape for k,v in OUT.items() if k.endswith('|v')})
