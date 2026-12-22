"""Small-step XPBD cloth solver (single thread numba): warp/weft + shear edges, linear quadratic bending (Bergou hinges), SDF colliders with friction,
particle self collision with rest-distance exclusion, kinematic pins, closing seams."""
import numpy as np,numba as nb
F64=nb.float64
@nb.njit(cache=True,fastmath=True)
def samp(S,o,h,x,y,z):
    a=(x-o[0])/h;b=(y-o[1])/h;c=(z-o[2])/h;nx,ny,nz=S.shape
    if a<1 or b<1 or c<1 or a>nx-2 or b>ny-2 or c>nz-2: return 1.,0.,0.,0.
    i=int(a);j=int(b);k=int(c);u=a-i;v=b-j;w=c-k
    c000=S[i,j,k];c100=S[i+1,j,k];c010=S[i,j+1,k];c110=S[i+1,j+1,k];c001=S[i,j,k+1];c101=S[i+1,j,k+1];c011=S[i,j+1,k+1];c111=S[i+1,j+1,k+1]
    x00=c000*(1-u)+c100*u;x10=c010*(1-u)+c110*u;x01=c001*(1-u)+c101*u;x11=c011*(1-u)+c111*u
    y0=x00*(1-v)+x10*v;y1=x01*(1-v)+x11*v;d=y0*(1-w)+y1*w
    gx=((c100-c000)*(1-v)+(c110-c010)*v)*(1-w)+((c101-c001)*(1-v)+(c111-c011)*v)*w
    gy=(x10-x00)*(1-w)+(x11-x01)*w;gz=y1-y0
    return d,gx,gy,gz
@nb.njit(cache=True,fastmath=True)
def neighbours(x,P,r,rex,maxn):
    """pairs closer than r in 3D whose pattern distance is larger than rex (P 3D pattern coordinate incl. piece offset)"""
    n=len(x);lo=np.array([x[:,k].min() for k in range(3)]);inv=1/r;hsz=2*n;head=np.full(hsz,-1,np.int64);nxt=np.full(n,-1,np.int64);cell=np.empty((n,3),np.int64)
    for i in range(n):
        for k in range(3): cell[i,k]=int((x[i,k]-lo[k])*inv)
        hsh=((cell[i,0]*92837111)^(cell[i,1]*689287499)^(cell[i,2]*283923481))%hsz;nxt[i]=head[hsh];head[hsh]=i
    out=np.empty((n*maxn,2),np.int32);m=0;r2=r*r;e2=rex*rex
    for i in range(n):
        for a in range(-1,2):
            for b in range(-1,2):
                for c in range(-1,2):
                    p=cell[i,0]+a;q=cell[i,1]+b;s=cell[i,2]+c;j=head[((p*92837111)^(q*689287499)^(s*283923481))%hsz]
                    while j>=0:
                        if j>i and cell[j,0]==p and cell[j,1]==q and cell[j,2]==s:
                            d=(x[i,0]-x[j,0])**2+(x[i,1]-x[j,1])**2+(x[i,2]-x[j,2])**2
                            if d<r2 and (P[i,0]-P[j,0])**2+(P[i,1]-P[j,1])**2+(P[i,2]-P[j,2])**2>e2 and m<len(out): out[m,0]=i;out[m,1]=j;m+=1
                        j=nxt[j]
    return out[:m]
@nb.njit(cache=True,fastmath=True)
def steps(x,v,w,ei,L,ea,hi,hk,ha,pi,pt,seam,sL,sk,S0,S1,tt,o,h,S2,o2,h2,off,mu,pairs,th,nsub,dt,g,damp,vmax,comp,over,hf,hfo,hfh,gap):
    """nsub substeps.  ea/ha compliances; S0->S1 blended by tt (body), S2 static; off = per vertex clearance; pt pin targets; comp: per vertex inward pull (strap)"""
    n=len(x);p=np.empty_like(x);dt2=dt*dt;hx,hz=hf.shape
    for s in range(nsub):
        for i in range(n):
            for k in range(3): p[i,k]=x[i,k]
            if w[i]>0:
                v[i,2]-=g*dt
                for k in range(3): x[i,k]+=v[i,k]*dt
        for a in range(len(pi)):
            i=pi[a]
            for k in range(3): x[i,k]=p[i,k]+(pt[a,k]-p[i,k])/(nsub-s)
        ne=len(ei)
        for q in range(ne):
            e=q
            i=ei[e,0];j=ei[e,1];W=w[i]+w[j]
            if W==0: continue
            dx=x[i,0]-x[j,0];dy=x[i,1]-x[j,1];dz=x[i,2]-x[j,2];l=np.sqrt(dx*dx+dy*dy+dz*dz)+1e-12;f=-(l-L[e])/(W+ea[e]/dt2)/l
            x[i,0]+=w[i]*f*dx;x[i,1]+=w[i]*f*dy;x[i,2]+=w[i]*f*dz;x[j,0]-=w[j]*f*dx;x[j,1]-=w[j]*f*dy;x[j,2]-=w[j]*f*dz
        for e in range(len(hi)):
            a,b,c,d=hi[e];k0,k1,k2,k3=hk[e];W=w[a]*k0*k0+w[b]*k1*k1+w[c]*k2*k2+w[d]*k3*k3+ha[e]/dt2
            for k in range(3):
                f=-(k0*x[a,k]+k1*x[b,k]+k2*x[c,k]+k3*x[d,k])/W
                x[a,k]+=w[a]*k0*f;x[b,k]+=w[b]*k1*f;x[c,k]+=w[c]*k2*f;x[d,k]+=w[d]*k3*f
        for e in range(len(seam)):
            i=seam[e,0];j=seam[e,1];W=w[i]+w[j]
            if W==0: continue
            dx=x[i,0]-x[j,0];dy=x[i,1]-x[j,1];dz=x[i,2]-x[j,2];l=np.sqrt(dx*dx+dy*dy+dz*dz)+1e-12
            if l<sL[e]*sk: continue
            f=-(l-sL[e]*sk)/(W+1e-4/dt2)/l
            x[i,0]+=w[i]*f*dx;x[i,1]+=w[i]*f*dy;x[i,2]+=w[i]*f*dz;x[j,0]-=w[j]*f*dx;x[j,1]-=w[j]*f*dy;x[j,2]-=w[j]*f*dz
        t2=th*th
        for e in range(len(pairs)):
            i=pairs[e,0];j=pairs[e,1];dx=x[i,0]-x[j,0];dy=x[i,1]-x[j,1];dz=x[i,2]-x[j,2];d2=dx*dx+dy*dy+dz*dz
            if d2>=t2 or d2<1e-16: continue
            W=w[i]+w[j]
            if W==0: continue
            l=np.sqrt(d2);f=.5*(th-l)/l/W
            x[i,0]+=w[i]*f*dx;x[i,1]+=w[i]*f*dy;x[i,2]+=w[i]*f*dz;x[j,0]-=w[j]*f*dx;x[j,1]-=w[j]*f*dy;x[j,2]-=w[j]*f*dz
            for k in range(3):      # friction between layers
                m=.15*((x[i,k]-p[i,k])-(x[j,k]-p[j,k]));x[i,k]-=m*w[i]/W;x[j,k]+=m*w[j]/W
        for q in range(len(over)):              # over panel stays in front (-y) of the under panel (front height field)
            i=over[q];a_=(x[i,0]-hfo[0])/hfh;b_=(x[i,2]-hfo[1])/hfh
            if w[i]==0 or a_<0 or b_<0 or a_>=hx-1 or b_>=hz-1: continue
            y_=hf[int(a_+.5),int(b_+.5)]-gap
            if x[i,1]>y_ and x[i,1]<y_+.04: x[i,1]-=min(x[i,1]-y_,.0004)
        for i in range(n):
            if w[i]==0: continue
            for pas in range(2):
                if pas==0:
                    d,a,b,c=samp(S0,o,h,x[i,0],x[i,1],x[i,2]);d1,a1,b1,c1=samp(S1,o,h,x[i,0],x[i,1],x[i,2]);d=d*(1-tt)+d1*tt;a=a*(1-tt)+a1*tt;b=b*(1-tt)+b1*tt;c=c*(1-tt)+c1*tt
                    lim=off[i]
                else:
                    if S2.shape[0]<4: break
                    d,a,b,c=samp(S2,o2,h2,x[i,0],x[i,1],x[i,2]);lim=off[i]
                if pas==0 and comp[i]>0 and d<.05:                    # strap / belt: pull the cloth down to comp clearance
                    if d>comp[i]:
                        l=np.sqrt(a*a+b*b+c*c)+1e-9;m=min((d-comp[i])*.02,.00005);x[i,0]-=m*a/l;x[i,1]-=m*b/l;x[i,2]-=m*c/l
                if d<lim:
                    l=np.sqrt(a*a+b*b+c*c)+1e-9;a/=l;b/=l;c/=l;m=min(lim-d,.004);x[i,0]+=m*a;x[i,1]+=m*b;x[i,2]+=m*c
                    dx=x[i,0]-p[i,0];dy=x[i,1]-p[i,1];dz=x[i,2]-p[i,2];dn=dx*a+dy*b+dz*c;tx=dx-dn*a;ty=dy-dn*b;tz=dz-dn*c;tl=np.sqrt(tx*tx+ty*ty+tz*tz)+1e-12
                    f=min(1.,mu*m/tl);x[i,0]-=f*tx;x[i,1]-=f*ty;x[i,2]-=f*tz
        kd=np.exp(-damp*dt)
        for i in range(n):
            if w[i]==0:
                for k in range(3): v[i,k]=0
                continue
            sp=0.
            for k in range(3): v[i,k]=(x[i,k]-p[i,k])/dt*kd;sp+=v[i,k]**2
            sp=np.sqrt(sp)
            if sp>vmax:
                for k in range(3): v[i,k]*=vmax/sp
