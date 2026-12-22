import sys;from sim import *;import pickle
head=sys.argv[1];stage=sys.argv[2];H_=float(sys.argv[3]) if len(sys.argv)>3 else .006
B=BD.Body(head);V=B.pose(DEG);S78=bodysdf(B,DEG);zr0=lambda u:-.148-.045*smooth(.06,.17,u);W0=waist(V,B.F,-.54)
STRAP_A=np.array([.168,.12,-.195]);_d=np.array([-.235,0,-.41]);STRAP_N=np.array([-_d[2],0,_d[0]])/np.linalg.norm(_d);STRAP_W=.030
STROKES=[  # (u,v): v>0 front, v<0 back; + his left
 ([(.140,-.03),(.126,.05),(.062,.20)],.26,.010),([(.150,.02),(.185,.09),(.235,.19)],.26,.011),([(.118,.06),(.150,.16),(.200,.27)],.22,.011),([(.060,.19),(.105,.29),(.125,.42)],.20,.012),([(.190,-.01),(.228,.07),(.262,.16)],.12,.013),
 ([(-.128,-.02),(-.150,.07),(-.215,.19)],.28,.010),([(-.112,.07),(-.150,.17),(-.215,.27)],.26,.011),([(-.078,.13),(-.115,.24),(-.140,.40)],.22,.012),([(-.180,-.02),(-.222,.06),(-.262,.15)],.09,.013),([(-.030,.24),(-.070,.34),(-.085,.45)],.18,.011),
 ([(.130,-.05),(.165,-.13),(.235,-.21)],.22,.011),([(-.125,-.05),(-.160,-.12),(-.235,-.20)],.24,.011),([(.060,-.08),(.095,-.20),(.130,-.36)],.18,.013),([(-.050,-.08),(-.090,-.22),(-.110,-.38)],.18,.013)]
def hem(g,front,back,z=-.54,over=.006,under=.002,wrap=.2,pleat=0.,zb=0.):
    """hem vertices and their waist targets; us -> side"""
    P=g['P'];pan=np.isnan(g['sd'][:,0]);i=np.where((pan&(np.abs(np.abs(P[:,1])-g['V'])<1e-6)))[0];S=g['S'];e=np.where(np.abs(P[S[:,0],1])>=g['V']-g['h']*.6)[0]
    q=np.pi/2*P[i,0]/g['us'];q=q-np.where(P[i,1]>0,g['side'][i]*wrap*smooth(g['us'],0,np.abs(P[i,0])),0);a=np.where(P[i,1]>0,q,np.sign(q+1e-9)*np.pi-q);o=np.where(P[i,1]>0,np.where(g['side'][i]>0,over,under),.004);o=o+pleat*(1+np.sin(26*a+1.4*np.sin(5.3*a+1)+.8*np.sin(11.*a+2.5)));t=W0(a,o);zz=z+zb*np.where(P[i,1]>0,smooth(.10,.0,P[i,0]*g['side'][i]),0);return i,np.c_[t,zz]
if stage=='white':
    V_=.44;L=[(0,-.044),(.050,-.044),(.088,-.012),(.091,.045),(.0,.192),(-.122,.42)];R_=[(0,-.044),(.050,-.044),(.088,-.012),(.093,.045),(.0,.198),(-.118,.42)]
    g=PT.garment(L,R_,H_,.13,.5,.13,V_,.14,.060,int(round(.060/H_)),-.03);x=embed(g,zr0,.137,lambda u:.137+.0*u,lambda u:.115+.0*u,.010)
    c=Cloth(g,dens=.18,kb=5e-5,kband=1.2e-3,noise=.004,seed=3);pi,pt=hem(g,1,1);f=lambda t:(S78,S78,0.)
    x=c.run(x,2.0,f,O,HG,off=.0027,mu=.35,pin=pi,pinT=pt,th=.0040,log='white',damp=3.)
    pickle.dump(dict(g=g,x=x,R=c.R),open('tmp/white.pkl','wb'))

def whitesdf(d,h=.0025,band=.012,t=.0011):
    g,x,r=d['g'],d['x'],d['R'];T=r['tri'];o=np.array([-.24,-.10,-.56]);n=(193,137,193);b=[]
    for i in range(4):
        for j in range(4-i):b.append((i/3,j/3,1-(i+j)/3))
    b=np.array(b);p=np.einsum('bk,tkc->tbc',b,x[T]).reshape(-1,3);import raster;N=raster.normals(x,T);q=np.einsum('bk,tkc->tbc',b,N[T]).reshape(-1,3);q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9
    from collections import Counter
    E=Counter(map(tuple,np.sort(np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]],1).tolist()));bd=np.zeros(len(x),bool);bd[np.array([k for k,c in E.items() if c==1]).ravel()]=1;pb=np.einsum('bk,tk->tb',b,bd[T].astype(float)).ravel()>.99
    G=np.stack(np.meshgrid(*[o[k]+h*np.arange(n[k]) for k in range(3)],indexing='ij'),-1);D=np.ones(n,np.float32)
    lo=x.min(0)-band;hi=x.max(0)+band;m=np.all((G>lo)&(G<hi),-1);I=np.where(m);dd,ii=cKDTree(p).query(G[m],distance_upper_bound=band,workers=2);ok=np.isfinite(dd);dd=np.where(ok,dd,1.);ii=np.minimum(ii,len(p)-1)
    sg=np.where(pb[ii]|(((G[m]-p[ii])*q[ii]).sum(1)>=0),1,-1);D[m]=np.where(ok,dd*sg-t,1.);return D,o,h
if stage=='green':
    V_=.47;d=pickle.load(open('tmp/white.pkl','rb'));WS,wo,wh=whitesdf(d);print('white sdf',WS.min(),flush=True)
    L=[(0,-.052),(.050,-.052),(.092,-.020),(.103,.04),(.0,.250),(-.107,.47)];R_=[(0,-.052),(.050,-.052),(.090,-.020),(.086,.04),(.0,.207),(-.125,.47)]
    g=PT.garment(L,R_,H_,.295,.205,.55,V_,.16,.045,int(round(.045/H_)),-.10);zr=lambda u:-.140-.05*smooth(.06,.2,u);Df=lambda u:.150-.060*smooth(.17,.28,u);Db=lambda u:.125-.03*smooth(.17,.28,u)
    x=embed(g,zr,.137,Df,Db,.012);c=Cloth(g,dens=.23,kb=1.6e-5,kband=6e-4,noise=.014,seed=5,strokes=STROKES);pi,pt=hem(g,1,1,over=.015,under=.006,pleat=.010,zb=-.075)
    # closing seams: under-sleeve and side
    P=g['P'];pan=np.isnan(g['sd'][:,0]);key={(int(round(a/H_)),int(round(b/H_))):i for i,(a,b) in enumerate(P) if pan[i] and abs(a)>.2};iu,iv,ie=[int(round(g[k]/H_)) for k in ('us','va','ue')];se=[]
    for sg in (1,-1):
        for a in range(iu,ie+1): se.append((key[(sg*a,iv)],key[(sg*a,-iv)]))
        for b in range(iv+1,int(round(g['V']/H_))): se.append((key[(sg*iu,b)],key[(sg*iu,-b)]))
    se=np.array(se);cache={};A=np.arange(0,DEG+.1,DEG/20)
    def S(k):
        if k not in cache:
            for q in [q for q in cache if q<k-1]: cache.pop(q)
            cache[k]=bodysdf(B,A[k])
        return cache[k]
    def f(t):
        a=20*smooth(0,1,(t-.45)/1.6);k=min(int(a),19);return S(k),S(k+1),a-k
    def drift(t,x):                                   # the loaded strap drags the front cloth down along its own direction
        if not 2.05<t<2.65: return 0
        l=np.abs((x-STRAP_A)@STRAP_N);m=smooth(STRAP_W/2+.004,STRAP_W/2-.004,l)*(x[:,2]>-.42)*(x[:,1]<.13)*smooth(-.16,-.20,x[:,2]);return m[:,None]*(_d/np.linalg.norm(_d))*(.016/.6*.006)
    def comp(t,x): return np.where((np.abs((x-STRAP_A)@STRAP_N)<STRAP_W/2),.0062,0.)*(t>2.05)
    x=c.run(x,.45+1.6+1.5,f,O,HG,WS,wo,wh,off=.0030,mu=.35,pin=pi,pinT=pt,seam=se,close=lambda t:max(0,1-t/.4),th=max(.0048,H_*1.0),log='green',damp=3.,comp=comp,drift=drift)
    pickle.dump(dict(g=g,x=x,R=c.R,seam=se,rest=(c.L,c.ea,c.ha),w=c.w),open('tmp/green.pkl','wb'))
