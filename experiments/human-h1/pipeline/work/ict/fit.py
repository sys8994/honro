"""Joint MAP fit of one symmetric ICT identity (100 modes) + per view expression (53) + per view rigid pose to the 4 photo views.
Targets: 729 dense landmarks of work/fit/m_F.npz carried to the ICT surface by corr.npz.  fit.py out.npz [k] [s_id] [s_ex]"""
import sys;sys.path[:0]=['/home/user/human/work/ict','/home/user/human/work/gnm'];import numpy as np,torch,ictlib as I,gnmlib as G
torch.set_default_dtype(torch.float64);torch.set_num_threads(2);T=lambda a:torch.as_tensor(np.asarray(a),dtype=torch.float64)
m=I.load();C=np.load('/home/user/human/work/ict/corr.npz');mi=I.mirror(m)[0];FX=np.array([-1.,1,1])
sym=lambda a:(a+a[...,mi,:]*FX)/2            # mirror average of positions or of offsets
V0=sym(m.v0)*.01;B=sym(m.idn.astype(float))*.01;X=m.ex.astype(float)*.01
D=np.load('/home/user/human/work/fit/m_F.npz',allow_pickle=True);keys=[str(k) for k in D['keys']];FO=float(D['focal'][0]);PP=T(D['pp'][0])
def rodr(r):
    th=torch.sqrt((r*r).sum(-1)+1e-16)[...,None,None];k=r/th[...,0];z=torch.zeros_like(k[...,0])
    K=torch.stack([torch.stack([z,-k[...,2],k[...,1]],-1),torch.stack([k[...,2],z,-k[...,0]],-1),torch.stack([-k[...,1],k[...,0],z],-1)],-2);return torch.eye(3)+torch.sin(th)*K+(1-torch.cos(th))*K@K
FL=T(np.diag([1.,-1,-1]));PIV=T(V0[:9409].mean(0)-[0,0,.03])
tri,bc=C['tri'][:663],C['bc'][:663];at=lambda A:np.einsum('...kjc,kj->...kc',A[...,tri,:],bc)
def weights(gnm):
    """per landmark weight: bad correspondences 0, neck 0, jaw line and hidden scalp low (contour and hair are uncertain)"""
    g=gnm;w=np.ones(663);w[C['dist'][:663]>.06]=0;p=at(V0);lo=V0[m.lm68[8]];ear=np.abs(p[:,0])>.066
    jaw=(p[:,1]<lo[1]+.012)&(p[:,2]<lo[2]-.012);w[jaw]=0;lat=(np.abs(p[:,0])>.052)&~ear;w[lat]=.35;top=p[:,1]>V0[m.lm68[19],1]+.035;w[top]=np.minimum(w[top],.25);w[ear&(p[:,1]>.0-.05)]=np.minimum(w[ear&(p[:,1]>-.05)],.5);return w
ALLOW=np.array([not n.startswith(('eyeLook','jawLeft','jawRight','cheekPuff')) and n not in('mouthLeft','mouthRight') for n in m.exn])
NEUT={'jawOpen':.15,'mouthFunnel':.2,'mouthPucker':.2,'eyeWide_L':.3,'eyeWide_R':.3,'jawForward':.2,'mouthShrugUpper':.3,'mouthShrugLower':.4,'mouthRollUpper':.3,'mouthRollLower':.3,'mouthPress_L':.4,'mouthPress_R':.4,'mouthUpperUp_L':.3,'mouthUpperUp_R':.3,'noseSneer_L':.5,'noseSneer_R':.5,'eyeBlink_L':.3,'eyeBlink_R':.3,'eyeSquint_L':.5,'eyeSquint_R':.5,'browDown_L':.45,'browDown_R':.45,'mouthClose':.1}   # what all four photos share belongs to the identity
def rod(r):
    return rodr(T(r)[None])[0].numpy()
def run(out,k=1.6,s_id=1.,s_ex=.35,R=9.,modes=100,iters=24,verbose=True,vw=None,extra=None):
    """Gauss-Newton with iteratively reweighted robust loss (R = where a residual, in sigmas^2, starts to count as an outlier)"""
    lm=np.asarray(D['lm'][:,:663],float);n=len(keys);sg=np.stack([np.sqrt(.5/np.maximum(np.load(f'/home/user/human/work/fit/lm_{q}.npz')['w'][:663],1e-6))*.75 for q in keys])
    w0=weights(None);v0=at(V0);b=at(B)[:modes];x=at(X)*ALLOW[:,None,None];sx=np.array([NEUT.get(a,1.)*s_ex for a in m.exn]);piv=PIV.numpy();pp=PP.numpy();VW=np.ones(n) if vw is None else np.asarray(vw)
    yaw={'clean_f':0.,'front_b':0.,'photo34':.45,'side_b':-1.4};Rs=[rod([0.,yaw[q],0.]) for q in keys];t=np.array([[0,0,1.25]]*n,float);z=np.zeros(modes);e=np.zeros((n,53));fl=np.array([1.,-1,-1]);N=modes+n*59
    Lp=[(i,m.exn.index(a[:-1]+'R')) for i,a in enumerate(m.exn) if a.endswith('_L')]
    def proj(f):
        v=v0+np.tensordot(z,b,1)+np.tensordot(e[f],x,1);y=(v-piv)@Rs[f].T;c=y*fl+t[f];return y,c,FO*c[:,:2]/c[:,2:]+pp
    U,Lw=m.lm68[[61,62,63]],m.lm68[[67,66,65]];gap0=(V0[U]-V0[Lw])[:,1:]-[.0004,.0];gapB=(B[:modes,U]-B[:modes,Lw])[...,1:];SG=np.array([.00025,.0007])
    for it in range(iters):
        H=np.zeros((N,N));g=np.zeros(N);E=0
        stage=0 if it<6 else (1 if it<12 else 2)
        for f in range(n):
            y,c,p=proj(f);res=p-lm[f];r2=(res**2).sum(1)/(sg[f]*k)**2;w=VW[f]*w0/(sg[f]*k)**2/(1+r2/R);E+=(VW[f]*w0*R*np.log1p(r2/R)).sum()*.5
            Z=c[:,2:];J=np.zeros((len(p),2,3));J[:,0,0]=J[:,1,1]=FO/Z[:,0];J[:,:,2]=-FO*c[:,:2]/Z**2
            M=(Rs[f].T*fl)     # d c = (dv R^T) * fl
            cols=np.zeros((N,len(p),3));o=modes+f*59
            if stage>0: cols[:modes]=b@M
            if stage>1: cols[o+6:o+59]=x@M
            for a in range(3): ax=np.zeros(3);ax[a]=1;cols[o+a]=np.cross(ax,y)*fl;cols[o+3+a]=ax
            A=np.einsum('kij,nkj->nki',J,cols).reshape(N,-1);ww=np.repeat(w,2);H+=(A*ww)@A.T;g+=(A*ww)@res.ravel()
        P=np.zeros(N);P[:modes]=1/s_id**2;q=np.r_[z,np.zeros(n*59)]
        for f in range(n):
            o=modes+f*59+6;P[o:o+53]=1/sx**2;q[o:o+53]=e[f];lo=e[f]<0;hi=e[f]>.8;P[o:o+53]+=lo*400+hi*400;g[o:o+53]-=hi*320.;E+=((e[f]/sx)**2).sum()/2
            for i,j in Lp: u=1/.15**2;d=e[f,i]-e[f,j];H[o+i,o+i]+=u;H[o+j,o+j]+=u;H[o+i,o+j]-=u;H[o+j,o+i]-=u;g[o+i]+=u*d;g[o+j]-=u*d
        # calm closed mouth of the identity itself: inner lip points meet (sigma .25 mm)
        gp=gap0+np.tensordot(z,gapB,1);E+=((gp/SG)**2).sum()/2;Gb=(gapB/SG).reshape(modes,-1);H[:modes,:modes]+=Gb@Gb.T;g[:modes]+=Gb@(gp/SG).ravel()
        E+=(z**2).sum()/s_id**2/2;g+=P*q;H[np.diag_indices(N)]+=P+1e-6
        dlt=-np.linalg.solve(H,g);st=1.;z=z+st*dlt[:modes]
        for f in range(n):
            o=modes+f*59;Rs[f]=rod(st*dlt[o:o+3])@Rs[f];t[f]+=st*dlt[o+3:o+6];e[f]+=st*dlt[o+6:o+59]
    pr=np.stack([proj(f)[2] for f in range(n)]);err=np.linalg.norm(pr-lm,axis=-1);mm=err*(t[:,2]/FO)[:,None]*1000;core=w0>=.99;i68=np.load('/home/user/human/work/ict/near68.npy')
    gp=gap0+np.tensordot(z,gapB,1)
    if verbose:
        print('inner lip gap y mm',(gp[:,0]*1000+.4).round(2))
        print('E %.1f (step %.1e) |z| rms %.2f max %.2f #|z|>2: %d'%(E,np.abs(dlt).max(),np.sqrt((z**2).mean()),np.abs(z).max(),(np.abs(z)>2).sum()),'mean core %.2f px %.2f mm, all %.2f px'%(err[:,core].mean(),mm[:,core].mean(),err[:,w0>0].mean()))
        for f,q in enumerate(keys):
            top=np.argsort(-e[f])[:6];print(' %-8s core %.2f px = %.2f mm | all %.2f px | inner-51 %.2f px %.2f mm |'%(q,err[f][core].mean(),mm[f][core].mean(),err[f][w0>0].mean(),err[f][i68[17:]].mean(),mm[f][i68[17:]].mean()),' '.join(f'{m.exn[a]} {e[f][a]:.2f}' for a in top))
    zf=np.zeros(100);zf[:modes]=z;np.savez(out,identity=zf,expression=e*ALLOW,rot=np.stack(Rs),translation=t,pivot=piv,focal=FO,pp=pp,keys=np.array(keys),proj=pr,lm=lm,err_px=err,err_mm=mm,weight=w0);return zf,e
def verts(z,e=None):
    v=V0+np.tensordot(z,B,1)
    return v if e is None else v+np.tensordot(e,X,1)
def posed(r,i,v):
    """neutral-frame metres -> OpenCV camera"""
    return (v-r['pivot'])@r['rot'][i].T*[1,-1,-1]+r['translation'][i]
if __name__=='__main__':
    g=G.load();P=g.landmarks68(g.template);L=g.template[g.lm_index[:663]];d=np.linalg.norm(P[:,None]-L[None],axis=-1);np.save('/home/user/human/work/ict/near68.npy',d.argmin(1));print('68 -> dense nearest, mm: inner mean %.2f max %.2f, jaw mean %.2f'%(d[17:].min(1).mean()*1000,d[17:].min(1).max()*1000,d[:17].min(1).mean()*1000))
    a=sys.argv[2:];run(sys.argv[1],*[float(q) for q in a[:4]])
