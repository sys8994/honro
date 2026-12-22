"""MAP fit of ONE shared GNM identity to the dense landmarks of several art images (torch, CPU, seconds).
Energy = sum rho(|proj-lm|^2/(sigma*k)^2) + |z-z0|^2/s_id^2 + |e|^2/s_ex^2 + pose priors.
z0 = class mean of the bundled semantic sampler (Asian male) instead of the global mean.
fit(obs, keys, ...) -> dict(identity, expression, rotations, translation, focal)
"""
import sys; sys.path.insert(0,'/home/user/human/work/fit');sys.path.append('/home/user/human/work/gnm')
import numpy as np, torch, gnmlib as G, json
torch.set_default_dtype(torch.float64); torch.set_num_threads(3)
M=G.load(); LI=M.lm_index
T=lambda a:torch.as_tensor(np.asarray(a),dtype=torch.float64)
_v0,_B,_X,_W=T(M.template[LI]),T(M.Bid[:,LI]),T(M.Bex[:,LI]),T(M.weights[:,LI])
_J0,_BJ=T(M.joints0),T(M.Bjoint); _PC=T(M.posecorr.reshape(36,-1,3)[:,LI])
SIZE={'portrait':(1024,1536)}
def rodr(r):
    th=torch.sqrt((r*r).sum(-1)+1e-16)[...,None,None]; k=r/th[...,0]
    z=torch.zeros_like(k[...,0]); K=torch.stack([torch.stack([z,-k[...,2],k[...,1]],-1),torch.stack([k[...,2],z,-k[...,0]],-1),torch.stack([-k[...,1],k[...,0],z],-1)],-2)
    return torch.eye(3)+torch.sin(th)*K+(1-torch.cos(th))*K@K
def lmverts(z,e,rot,t):
    """z (253), e (F,383), rot (F,4,3), t (F,3) -> (F,729,3)"""
    F=len(e); v=_v0+torch.einsum('i,ivk->vk',z,_B)+torch.einsum('fe,evk->fvk',e,_X); J=_J0+torch.einsum('i,ijk->jk',z,_BJ)
    R=rodr(rot); v=v+torch.einsum('fp,pvk->fvk',(R-torch.eye(3)).reshape(F,36),_PC)
    Rw=[R[:,0]]; tw=[J[0].expand(F,3)]
    for j in (1,2,3):
        p=int(M.parents[j]); Rw.append(Rw[p]@R[:,j]); tw.append((Rw[p]@(J[j]-J[p])[:,None])[...,0]+tw[p])
    Rw=torch.stack(Rw,1); tw=torch.stack(tw,1); off=tw-torch.einsum('fjab,jb->fja',Rw,J)
    return torch.einsum('jv,fjab,fvb->fva',_W,Rw,v)+torch.einsum('jv,fja->fva',_W,off)+t[:,None]
def fit(obs,keys,z0=None,focal_scale=2.,k=4.,s_id=1.,s_ex=.6,s_eye=.5,iters=(60,250),weight=None,scale=None,verbose=True,z_free=slice(0,173),robust=9.,s_head=.35,fixed_z=None,yaw0=None):
    """focal in units of image height 1536-equivalent; obs[k+'/lm'] px, obs[k+'/sig'] px."""
    F=len(keys); lm=T(np.stack([obs[q+'/lm'] for q in keys])); sg=T(np.stack([obs[q+'/sig'][:,0] for q in keys]))
    H=T([1536. if q=='portrait' else 1152. for q in keys]); f=(H*focal_scale)[:,None]; c=torch.stack([H*2/3/2,H/2],-1)[:,None]
    w=torch.ones(729); w[663:]=0  # tongue points: mouth is closed
    if weight is not None: w=w*T(weight)
    z0=torch.zeros(253) if z0 is None else T(z0)
    z=z0.clone().requires_grad_(fixed_z is None)
    if fixed_z is not None: z=T(fixed_z)
    e=torch.zeros(F,383,requires_grad=True); base=T([np.pi,0,0]).expand(F,3)
    # initial yaw guess: nose to camera right; Rx(pi) composed with yaw about y
    r0=torch.zeros(F,3,requires_grad=True); rj=torch.zeros(F,3,3,requires_grad=True)
    sz=(lm[:,:663].amax(1)-lm[:,:663].amin(1)).amax(1); t=torch.zeros(F,3); t[:,2]=f[:,0]*.30/sz
    ctr=lm[:,:663].mean(1); t[:,:2]=(ctr-c[:,0])/f*t[:,2:3]; t=t.clone().requires_grad_(True)
    Rx=rodr(T([np.pi,0,0])); 
    def fwd():
        # posed verts in model frame about neck, then Rx(pi) and translate
        rot=torch.cat([r0[:,None],rj],1); v=lmverts(z,e,rot,torch.zeros(F,3))-T([0,.27,.05])
        vc=v@Rx.T+t[:,None]; return f[:,None]*vc[...,:2]/vc[...,2:]+c, rot
    def energy():
        p,rot=fwd(); r2=((p-lm)**2).sum(-1)/(sg*k)**2; E=(w*robust*torch.log1p(r2/robust)).sum()*.5
        P=((z-z0)**2).sum()/s_id**2*.5+(e**2).sum()/s_ex**2*.5+(rj[:,0]**2).sum()/s_head**2*.5+(rj[:,1:]**2).sum()/s_eye**2*.5
        # both eyes look the same way (cartoon gaze can be ambiguous)
        P=P+((rj[:,1]-rj[:,2])**2).sum()/.05**2*.5
        return E+P,E,p
    def run(ps,n):
        o=torch.optim.LBFGS(ps,max_iter=n,history_size=30,line_search_fn='strong_wolfe',tolerance_grad=1e-9,tolerance_change=1e-12)
        def cl():
            o.zero_grad(); l=energy()[0]; l.backward(); return l
        o.step(cl)
    with torch.no_grad(): r0[:,1]=T([.6]*F if yaw0 is None else yaw0)      # he turns to HIS LEFT = +yaw in model frame (nose to image right)
    run([r0,t],iters[0]); run([r0,t,rj,e]+([z] if fixed_z is None else []),iters[1])
    with torch.no_grad():
        l,E,p=energy(); err=torch.sqrt(((p-lm)**2).sum(-1)); core=(sg<sg.median())
        if verbose: print('E',round(float(l),1),'data',round(float(E),1),'err px/face-height(%) core',[round(float(err[i][core[i]].mean()/sz[i]*100),2) for i in range(F)],'|z-z0| rms',round(float(((z-z0)[:170]**2).mean().sqrt()),2),'max',round(float(z[:170].abs().max()),2),'|e| rms',[round(float((x**2).mean().sqrt()),2) for x in e],'yaw deg',np.degrees(r0[:,1].numpy()).round(0))
        rot=torch.cat([r0[:,None],rj],1)
    return dict(identity=z.detach().numpy().copy(),expression=e.detach().numpy().copy(),rotations=rot.numpy().copy(),translation=t.detach().numpy().copy(),focal=f[:,0].numpy(),pp=c[:,0].numpy(),proj=p.numpy(),lm=lm.numpy(),keys=np.array(keys))
def verts(res,i=None,neutral=True):
    z=res['identity']
    return M.verts(z) if neutral else M.verts(z,res['expression'][i])
if __name__=='__main__':
    import images
    preset=sys.argv[1]; obs=np.load(f'obs_{preset}.npz',allow_pickle=True); z0=M.sample_identity('male','asian',sigma=0)
    allk=list(images.SETS)
    for name,keys,kw in (('port',['portrait'],{}),('all',allk,{}),('all_tight',allk,dict(s_id=.6))):
        print(name); r=fit(obs,keys,z0,**kw); np.savez(f'map_{preset}_{name}.npz',**r)
