"""Flat (T-cut, Joseon style) sewing patterns meshed for simulation.  Pattern plane: u = lateral from the back centre line, v = along the body
over the shoulder fold (v>0 front, v<0 back, v=0 shoulder fold, no shoulder seam).  Collar band (git) = a straight strip sewn to the neck seam."""
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import Delaunay
def inside(poly,q):
    q=np.atleast_2d(q);a=poly;b=np.roll(poly,-1,0);x,y=q[:,0:1],q[:,1:2];c=((a[:,1]>y)!=(b[:,1]>y));xi=a[:,0]+(y-a[:,1])*(b[:,0]-a[:,0])/np.where(b[:,1]==a[:,1],1e-30,b[:,1]-a[:,1]);return ((c&(x<xi)).sum(1)&1).astype(bool)
def seam_curve(ctrl,h,sm=.013):
    """control polygon, corners rounded by a gaussian of width sm (m), resampled with constant spacing"""
    c=np.array(ctrl,float);c=np.r_[[[-c[1,0],c[1,1]]],c,[c[-1]+(c[-1]-c[-2])]];L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))];x=np.arange(0,L[-1],.0005);q=gaussian_filter1d(np.stack([np.interp(x,L,c[:,k]) for k in range(2)],1),sm/.0005,axis=0,mode='nearest')
    i0=int(np.argmin(np.abs(q[:len(q)//3,0])));e=np.linalg.norm(q-np.array(ctrl[-1],float),axis=1).argmin();q=q[i0:e+1];q[0,0]=0
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];n=int(round(L[-1]/h));x=np.linspace(0,L[-1],n+1);return np.stack([np.interp(x,L,q[:,k]) for k in range(2)],1),L[-1]
def half(ctrl,h,us,va,ue,V,ov):
    """one half garment. returns points (n,2), quads, tris, seam index list (nape->front), boundary dict"""
    C,L=seam_curve(ctrl,h);g=lambda x:np.round(np.asarray(x)/h)*h
    us,va,ue,V,ov=[float(g(x)) for x in (us,va,ue,V,ov)]
    # grid points inside: right of the seam curve (outer side), inside the T outline
    U,Vv=np.meshgrid(np.arange(round(-ov/h),round(max(ue,us)/h)+1)*h,np.arange(round(-V/h),round(V/h)+1)*h,indexing='ij');P=np.stack([U.ravel(),Vv.ravel()],1)
    ok=(P[:,0]<=us+1e-9)|((np.abs(P[:,1])<=va+1e-9)&(P[:,0]<=ue+1e-9))
    poly=np.r_[[[0,-V-1]],C,[[C[-1,0],V+1],[9,V+1],[9,-V-1]]] if C[-1,1]>=V-1e-6 else np.r_[[[0,-V-1]],C,[[-ov-1,C[-1,1]],[-ov-1,V+1],[9,V+1],[9,-V-1]]]
    ins=inside(poly,P);bc=(np.abs(P[:,0])<1e-9)&(P[:,1]<=C[0,1]-.5*h);ins|=bc;ins&=~((P[:,0]<-1e-9)&(P[:,1]<=0))
    dd=np.min(np.linalg.norm(P[:,None]-C[None,::1],axis=2),1);ok&=ins&(dd>.55*h);P=P[ok]
    keep=(np.arange(len(C)));A=np.r_[C,P];nc=len(C);key={(int(round(a/h)),int(round(b/h))):nc+i for i,(a,b) in enumerate(P)}
    quads=[];cell=set()
    for (i,j),k in key.items():
        q=[key.get((i,j)),key.get((i+1,j)),key.get((i+1,j+1)),key.get((i,j+1))]
        if None not in q:
            m=((i+.5)*h,(j+.5)*h)
            if (m[0]<us or abs(m[1])<va): quads.append(q);cell.add((i,j))
    T=Delaunay(A).simplices;tr=[];okt=inside(poly,A[T].mean(1))
    for it,t in enumerate(T):
        m=A[t].mean(0);i,j=int(np.floor(m[0]/h)),int(np.floor(m[1]/h))
        a,b,c=A[t];ar=.5*((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))
        if (i,j) in cell and all(x>=nc for x in t): continue
        if abs(ar)<.02*h*h or not okt[it] or m[0]>us and abs(m[1])>va or m[0]>ue: continue
        if max(np.linalg.norm(a-b),np.linalg.norm(b-c),np.linalg.norm(a-c))>2.2*h: continue
        tr.append(t if ar>0 else t[::-1])
    # triangles may overlap accepted quads when Delaunay used the other cells: remove those whose centroid lies in a quad cell
    tr=np.array([t for t in tr if (int(np.floor(A[t].mean(0)[0]/h)),int(np.floor(A[t].mean(0)[1]/h))) not in cell],int).reshape(-1,3)
    return dict(P=A,Q=np.array(quads,int),T=tr,nc=nc,L=L,us=us,va=va,ue=ue,V=V,ov=ov,h=h)
def garment(left,right,h,us,va,ue,V,ov,band,nd,flare=0.):
    """merge a left (+x, over) and a right (-x, under) half and add the band strip. band = width, nd = rows"""
    a=half(left,h,us,va,ue,V,ov);b=half(right,h,us,va,ue,V,ov);na=len(a['P']);nb=len(b['P'])
    P=np.r_[a['P'],b['P']*[-1,1]];side=np.r_[np.ones(na),-np.ones(nb)];uv=np.r_[a['P'],b['P']*[-1,1]]
    # merge the back centre
    mp=np.arange(na+nb);ka={int(round(p[1]/h*1000)):i for i,p in enumerate(a['P']) if abs(p[0])<1e-9 and p[1]<=left[0][1]+1e-6}
    for i,p in enumerate(b['P']):
        if abs(p[0])<1e-9 and p[1]<=right[0][1]+1e-6:
            k=int(round(p[1]/h*1000))
            if k in ka: mp[na+i]=ka[k]
    seam=np.r_[(na+np.arange(b['nc']))[::-1],np.arange(1,a['nc'])];seam=mp[seam]        # right front end ... nape ... left front end
    s=np.r_[-np.linspace(0,b['L'],b['nc'])[::-1],np.linspace(0,a['L'],a['nc'])[1:]]
    Q=np.r_[a['Q'],(b['Q']+na)[:,::-1]];T=np.r_[a['T'],(b['T']+na)[:,::-1]];Q=mp[Q][:,::-1];T=mp[T][:,::-1]
    # strip
    d=np.linspace(0,band,nd+1);m=len(seam);n0=na+nb;S=np.empty((m,nd+1),int);S[:,0]=seam;S[:,1:]=n0+np.arange(m*nd).reshape(m,nd)
    n=n0+m*nd;P2=np.zeros((n,2));P2[:n0]=P;sd=np.full((n,2),np.nan);sd[S.ravel()]=np.stack(np.meshgrid(s,d,indexing='ij'),-1).reshape(-1,2)
    sidev=np.r_[side,np.repeat(np.sign(s+1e-12),nd)]
    q=np.stack([S[:-1,:-1],S[1:,:-1],S[1:,1:],S[:-1,1:]],-1).reshape(-1,4)          # orientation fixed later
    used=np.zeros(n,bool);used[Q]=1;used[T]=1;used[S]=1;rm=np.full(n,-1);ids=np.where(used)[0];rm[ids]=np.arange(len(ids))
    return dict(P=P2[ids],sd=sd[ids],side=sidev[ids],Q=rm[Q],T=rm[T],S=rm[S],SQ=rm[q][:,::-1],s=s,d=d,h=h,us=a['us'],va=a['va'],ue=a['ue'],V=a['V'],ov=a['ov'],band=band,flare=flare)
def rest(g):
    """edges (rest, class), hinges with cotangent weights, vertex areas"""
    P=g['P'];tri=[];loc=[];kind=[]
    def quad2(q,X,k):
        for a,(i,j,l,m) in enumerate(q):
            alt=(int(round(X[i][0]/g['h']))+int(round(X[i][1]/g['h'])))&1
            for t in (((i,j,l),(i,l,m)) if alt else ((i,j,m),(j,l,m))): tri.append(t);loc.append([X[x] for x in t]);kind.append(k)
    quad2(g['Q'],P,0)
    for t in g['T']: tri.append(tuple(t));loc.append([P[x] for x in t]);kind.append(0)
    sd=g['sd'].copy();X=np.c_[sd[:,0],sd[:,1]];quad2(g['SQ'],X,1)
    tri=np.array(tri);loc=np.array(loc);kind=np.array(kind)
    E={};ln=lambda a,b:np.linalg.norm(a-b)
    H={}
    for t in range(len(tri)):
        for e in range(3):
            i,j,o=tri[t][e],tri[t][(e+1)%3],tri[t][(e+2)%3];k=(min(i,j),max(i,j));H.setdefault(k,[]).append((t,e))
            dv=loc[t][(e+1)%3]-loc[t][e];L=ln(loc[t][e],loc[t][(e+1)%3]);c=np.abs(dv)/L;ax=max(c)**2-min(c)**2     # 1 along the yarns, 0 on the bias
            if kind[t]==1 and L>0: sm=np.clip((.24-abs(loc[t][e][0]))/.12,0,1);f=1+g['flare']*sm*sm*(3-2*sm)*(loc[t][e][1]+loc[t][(e+1)%3][1])/2/g['band'];L=L*(f if c[0]>.9 else (1+f)/2)
            E[k]=(L,ax,kind[t]) if k not in E else (E[k][0],max(E[k][1],ax),max(E[k][2],kind[t]))
    for q,X,k in ((g['Q'],P,0),(g['SQ'],X,1)):              # both diagonals carry shear
        for i,j,l,m in q:
            for a,b in ((i,l),(j,m)): E.setdefault((min(a,b),max(a,b)),(ln(X[a],X[b]),0.,k))
    ed=np.array(list(E.keys()));ev=np.array(list(E.values()))
    hi=[];hk=[];ha=[];hb=[]
    cot=lambda a,b:np.dot(a,b)/(abs(a[0]*b[1]-a[1]*b[0])+1e-12)
    area=lambda q:.5*abs((q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1]))
    for k,l in H.items():
        if len(l)!=2: continue
        (t,e),(r,f)=l;x0,x1=tri[t][e],tri[t][(e+1)%3];a0,a1,a2=[loc[t][(e+q)%3] for q in range(3)];x2=tri[t][(e+2)%3];x3=tri[r][(f+2)%3]
        b=[loc[r][(f+q)%3] for q in range(3)];b0,b1=(b[0],b[1]) if tri[r][f]==x0 else (b[1],b[0]);b2=b[2]
        c01=cot(a1-a0,a2-a0);c02=cot(b1-b0,b2-b0);c03=cot(a0-a1,a2-a1);c04=cot(b0-b1,b2-b1);A=area(loc[t])+area(loc[r])
        hi.append((x0,x1,x2,x3));hk.append((c03+c04,c01+c02,-c01-c03,-c02-c04));ha.append(A);hb.append(kind[t]+kind[r])
    va=np.zeros(len(P));np.add.at(va,tri.ravel(),np.repeat([area(q)/3 for q in loc],3))
    return dict(tri=tri,kind=kind,E=ed,L=ev[:,0],ax=ev[:,1],ek=ev[:,2],H=np.array(hi),K=np.array(hk),HA=np.array(ha),hb=np.array(hb),area=va)
