"""Quantise, reorder and compress everything for the browser.
tv/bin/python pack.py --cache dir --albedo a.png --rough r.png --bump b.png --bump-mm .6 --eye eye.png --weave-green h.png --weave-white h.png --out dist/data [--phone 13000]"""
import argparse,json,os,gzip,io,numpy as np,cv2
from PIL import Image
from scipy.spatial import cKDTree
A=argparse.ArgumentParser()
for k in ('cache','albedo','rough','bump','eye','out'): A.add_argument('--'+k,required=True)
A.add_argument('--weave-green',default='');A.add_argument('--weave-white',default='');A.add_argument('--bump-mm',type=float,default=.6);A.add_argument('--phone',type=int,default=13000);A=A.parse_args()
C,O=A.cache,A.out;os.makedirs(O,exist_ok=True)
for f in os.listdir(O): os.remove(f'{O}/{f}')
g=np.load(f'{C}/geom.npz');cl=np.load(f'{C}/cloth.npz');bs=np.load(f'{C}/bake_skin.npz');RIG=json.load(open(f'{C}/rig.json'));LI=json.load(open(f'{C}/bake.json'))['lights'];SET=['studio','tavern','forest'];COMBO=['hc','h','c','n']   # hair+cloth, hair, cloth, neither
LID={s:[i for i,(a,_) in enumerate(LI) if a==s] for s in SET};META=dict(setups={},files={},tex={})
unit=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-20)
# ---- container: json header + gzip of byte-plane split, delta coded sections -------------------------------------------------
class Bin:
    def __init__(s): s.h=[];s.b=[]
    def add(s,name,a,delta=0,planes=True):
        """delta: 0 none, 1 along axis 0 per component, 2 = second order (strands)"""
        a=np.asarray(a);sh=list(a.shape);x=a.reshape(sh[0],-1)
        if x.dtype.itemsize>1 and delta:
            t=x.dtype;y=x.astype(np.int64)
            for _ in range(delta): y=np.diff(y,axis=0,prepend=0)
            b=x.dtype.itemsize*8;y=((y+(1<<(b-1)))%(1<<b))-(1<<(b-1));x=np.where(y<0,-2*y-1,2*y).astype({16:np.uint16,32:np.uint32}[b])
        elif delta: x=np.diff(x.astype(np.int16),axis=0,prepend=0).astype(np.uint8)
        x=x.T.copy();raw=x.view(np.uint8).reshape(x.size,x.itemsize).T.tobytes() if planes else x.tobytes();s.h.append(dict(n=name,t=a.dtype.name,s=sh,d=delta));s.b.append(raw)
    def save(s,name):
        h=json.dumps(s.h).encode();h+=b' '*((-len(h)-4)%4);z=gzip.compress(np.uint32(len(h)).tobytes()+h+b''.join(s.b),9,mtime=0);open(f'{O}/{name}.bin','wb').write(z);print(f'{name}.bin',len(z)//1024,'KB from',sum(map(len,s.b))//1024)
def q16(v,lo,hi): return np.clip(np.round((v-lo)/(hi-lo)*65535),0,65535).astype(np.uint16)
def octa(n):
    n=unit(n);n=n/np.abs(n).sum(1,keepdims=True);x=n[:,:2].copy();m=n[:,2]<0;s=np.where(x>=0,1,-1);x[m]=((1-np.abs(n[:,1::-1]))*s)[m];return np.clip(np.round(x*32767),-32767,32767).astype(np.int16)
def order_tris(F,n):
    """vertices in order of first use by spatially walked triangles"""
    u,i=np.unique(F.ravel(),return_index=True);o=u[np.argsort(i)];rm=np.full(n,-1);rm[o]=np.arange(len(o));return o,rm[F]
def morton(c):
    q=((c-c.min(0))/(np.ptp(c,axis=0).max()+1e-9)*1023).astype(np.int64);k=np.zeros(len(c),np.int64)
    for b in range(10):
        for a in range(3): k|=((q[:,a]>>b)&1)<<(3*b+a)
    return np.argsort(k)
def tri_index(B,name,F): B.add(name,F.astype(np.uint32).reshape(-1,1),1)
def enc(x,m): return np.clip(np.round(np.sqrt(np.clip(x,0,None)/m)*255),0,255).astype(np.uint8)
def save(img,name,q,mode=None): Image.fromarray(img).save(f'{O}/{name}.webp',quality=q,method=6,use_sharp_yuv=img.ndim==3);return os.path.getsize(f'{O}/{name}.webp')
def fill(img,ok):
    """push-pull into the empty texels"""
    a=img.astype(np.float32);a=a if a.ndim==3 else a[...,None];w=ok.astype(np.float32);P=[(a*w[...,None],w)]
    while P[-1][1].shape[0]>4: x,m=P[-1];h=m.shape[0]//2;P.append((x.reshape(h,2,h,2,-1).sum((1,3)),m.reshape(h,2,h,2).sum((1,3))))
    x,m=P[-1];c=x/np.maximum(m,1e-6)[...,None]
    for x,m in P[-2::-1]: u=cv2.resize(c,(m.shape[1],m.shape[0]),interpolation=cv2.INTER_LINEAR);u=u if u.ndim==3 else u[...,None];mm=np.minimum(m,1)[...,None];c=np.where(mm>0,x/np.maximum(m,1e-6)[...,None],u)
    return c
# ---- light setups ----------------------------------------------------------------------------------------------------------
for s in SET: R=RIG[s];META['setups'][s]=dict(exposure=R['exposure'],ramp=R['ramp'],strength=R['strength'],bg=R['bg'],lights=[{k:l[k] for k in ('name','type','p','x','y','n','size','power','color')} for l in R['lights']])
META['claybg']=RIG['clay']['bg']
# ---- skin maps ---------------------------------------------------------------------------------------------------------------
ok=bs['ok'];W=ok.shape[0];raw,sss,vis,ao=[bs[k].astype(np.float32) for k in ('raw','sss','vis','ao')]
def full(x): a=np.zeros((W,W)+x.shape[1:],np.float32);a[ok]=x;return fill(a,ok)
tot=0
for j,s in enumerate(SET):
    m=float(np.percentile(sss[:,j],99.97))*1.05;META['setups'][s]['Emax']=m;ids=LID[s]
    for k,c in enumerate(COMBO):
        tot+=save(enc(full(sss[k,j]),m),f'lm_{s}_{c}',90)
        x=np.zeros((len(vis[0,0]),6),np.float32);x[:,:len(ids)]=np.sqrt(vis[ids,k].T);x[:,5]=np.sqrt(ao[k]);h=W//2;y=np.stack([cv2.resize(c,(h,h),interpolation=cv2.INTER_AREA) for c in np.moveaxis(full(x),2,0)],2);y=np.clip(y*255+.5,0,255).astype(np.uint8);t=np.concatenate([np.concatenate([y[...,0],y[...,1],y[...,2]],1),np.concatenate([y[...,3],y[...,4],y[...,5]],1)],0);tot+=save(t,f'vis_{s}_{c}',84,'L')
m=float(np.percentile(raw[:,0],99.97))*1.05;META['clayMax']=m
for k,c in enumerate(COMBO): tot+=save(enc(full(raw[k,0].mean(1,keepdims=True)),m)[...,0],f'lm_clay_{c}',90,'L')
print('light maps KB',tot//1024)
ar=lambda im,n:im if im.shape[0]==n else cv2.resize(im,(n,n),interpolation=cv2.INTER_AREA if im.shape[0]>n else cv2.INTER_CUBIC)
def readmap(p): a=cv2.imread(p,-1).astype(np.float32);a/=65535. if a.max()>255 else 255.;return a if a.ndim==2 else a[...,0]
# window of the uv square that holds the face: it gets the full resolution, the rest half of it
v0,q0,u0=g['s0_v'],g['s0_q'],g['s0_uv'];fc=(v0[q0][:,:,1].max(1)<.035)&(v0[q0][:,:,2].min(1)>-.115)&(v0[q0][:,:,2].max(1)<.075)&(np.abs(v0[q0][:,:,0]).max(1)<.068)&(g['s0_n'][q0][:,:,1].max(1)<.2);uu=u0[fc].reshape(-1,2);uu=uu[(uu>np.percentile(uu,1,0)).all(1)&(uu<np.percentile(uu,99,0)).all(1)];cu=(uu.min(0)+uu.max(0))/2;S=4096;wx,wy=[int(np.clip(round(c*S/64)*64-1024,0,S-2048)) for c in (cu[0],1-cu[1])];META['win']=[wx/S,wy/S,.5];print('face window',META['win'],'face uv',uu.min(0).round(3),uu.max(0).round(3));FW=np.s_[wy:wy+2048,wx:wx+2048]
al=cv2.imread(A.albedo)[:,:,::-1];big=al.shape[0]>=4096;META['big']=bool(big);print('albedo KB',save(ar(al,2048),'albedo',95)//1024,'face',save(np.ascontiguousarray(ar(al,S)[FW]),'albedo_f',94)//1024 if big else 0)
b=readmap(A.bump)*A.bump_mm*1e-3
def slopes(b,name,q):
    n=b.shape[0];gx=(np.roll(b,-1,1)-np.roll(b,1,1))/2*n;gy=-(np.roll(b,-1,0)-np.roll(b,1,0))/2*n;w=FW if name else np.s_[:,:];sc=float(np.percentile(np.abs(np.r_[gx[w][::5,::5].ravel(),gy[w][::5,::5].ravel()]),99.8));f=lambda a:np.ascontiguousarray(np.clip(np.sign(a[w])*np.sqrt(np.clip(np.abs(a[w])/sc,0,1))*127+128,0,255).round().astype(np.uint8));print('bump',name,'KB',save(f(gx),'bump_x'+name,q)//1024,save(f(gy),'bump_y'+name,q)//1024,'metres per unit uv',round(sc,3));return sc
META['slope']=slopes(ar(b,2048),'',50);META['slopeF']=slopes(ar(b,S),'_f',56) if big else 0
ro=readmap(A.rough);print('rough KB',save((ar(ro,1024)*255).round().astype(np.uint8),'rough',84)//1024,save(np.ascontiguousarray((ar(ro,2048)*255).round().astype(np.uint8)[wy//2:wy//2+1024,wx//2:wx//2+1024]),'rough_f',84)//1024 if big else 0)
ey=cv2.imread(A.eye)[:,:,::-1];h=ey.shape[0];k=int(h*(.5-.22));print('eye KB',save(cv2.resize(ey[k:h-k,k:h-k],(1024,1024),interpolation=cv2.INTER_AREA),'eye',90)//1024);META['eyeCrop']=k/h
# ---- head geometry --------------------------------------------------------------------------------------------------------------
B=Bin();v,n,q,uv=g['s0_v'],g['s0_n'],g['s0_q'],g['s0_uv'];F=np.stack([q[:,[0,1,2]],q[:,[0,2,3]]],1).reshape(-1,3);fu=np.stack([uv[:,[0,1,2]],uv[:,[0,2,3]]],1).reshape(-1,3,2)
o=morton(v[F].mean(1));F,fu=F[o],fu[o]
def weld(F,*att):
    """split vertices where corner attributes differ"""
    k=np.concatenate([F.reshape(-1,1)]+[np.round(a.reshape(F.size,-1)*32768).astype(np.int64) for a in att],1);_,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);return F.ravel()[i],[a.reshape(F.size,-1)[i] for a in att],inv.reshape(-1,3)
src,(u,),T=weld(F,fu);o,T=order_tris(T,len(src));src,u=src[o],u[o];lo=float(v.min()-1e-4);hi=float(v.max()+1e-4);ex=np.concatenate([g[f'{s}_ext_v'] for s in ('left_eye','right_eye')]);d=cKDTree(ex).query(v[src])[0];wet=np.clip(1-(d-.0002)/.0009,0,1);wet*=(v[src][:,1]<.02)
META['skin']=dict(lo=lo,hi=hi);B.add('skin_p',q16(v[src],lo,hi),1);B.add('skin_n',octa(n[src]),1);B.add('skin_uv',q16(u,0,1),1);B.add('skin_wet',(wet*255).astype(np.uint8)[:,None],1);tri_index(B,'skin_i',T);print('skin',len(src),len(T))
E=np.load(f'{C}/bake_eye.npz');eR=64;META['eyes']=[]
for e,s in enumerate(('left_eye','right_eye')):
    v,n,F=g[f'{s}_ext_v'],g[f'{s}_ext_n'],g[f'{s}_ext_t'];F=F[(v[F][:,:,1].max(1)<.013)];o,F=order_tris(F,len(v));B.add(f'eye{e}_p',q16(v[o],lo,hi),1);B.add(f'eye{e}_n',octa(n[o]),1);tri_index(B,f'eye{e}_i',F);pu=g[s+'_c'];iv=g[s+'_int_v'];r=np.hypot(iv[:,0]-pu[0],iv[:,2]-pu[2]);fr=iv[:,1]<.006;rr=np.linspace(0,.0075,16);prof=[float(np.median(iv[fr&(np.abs(r-x)<.0006)][:,1])) for x in rr];META['eyes'].append(dict(c=pu.tolist(),iris=prof[:12]));print(s,'depth profile mm',np.round(np.array(prof)*1e3,2))
rs=lambda a:np.stack([cv2.resize(c,(eR,eR),interpolation=cv2.INTER_AREA) for c in np.moveaxis(a.reshape(96,96,-1).astype(np.float32),2,0)],2)
for j,s in enumerate(SET):
    m=max(float(E[f'{x}_S'][:,j].max()) for x in ('left_eye','right_eye'));META['setups'][s]['eyeMax']=m;ids=LID[s]
    for k,c in enumerate(COMBO):
        a=np.concatenate([enc(rs(E[f'{x}_S'][k,j]),m) for x in ('left_eye','right_eye')],1);y=np.zeros((eR,eR*2,6),np.float32)
        for e,x in enumerate(('left_eye','right_eye')): y[:,eR*e:eR*(e+1),:len(ids)]=rs(E[f'{x}_vis'][ids,k].T.reshape(-1,len(ids)));y[:,eR*e:eR*(e+1),5:]=rs(E[f'{x}_ao'][k][:,None])
        B.add(f'eyeS_{s}_{c}',a,1);B.add(f'eyeV_{s}_{c}',np.clip(y*255+.5,0,255).astype(np.uint8),1)
META['eyeRes']=eR;L=np.load(f'{C}/lut.npz');META['lut']=dict(n=int(L['lut'].shape[0]),lo=float(L['lo']),hi=float(L['hi']));B.add('lut',np.clip(L['lut'].reshape(-1,3)*65535+.5,0,65535).astype(np.uint16),1);B.save('head')
# ---- cloth ----------------------------------------------------------------------------------------------------------------------
names=sorted({k.split('|')[0] for k in cl.files})
if names:
    bc=np.load(f'{C}/bake_cloth.npz');vo=to=0;G={}
    # what can be seen at all, and which vertices are pressed against the next layer
    from embreex import rtcore_scene as rs;from embreex.mesh_construction import TriangleMesh
    Va=np.concatenate([cl[k+'|v'] for k in names]).astype(np.float32);Na=unit(np.concatenate([cl[k+'|n'] for k in names]));Fa=[];o_=0
    for k in names: Fa.append(cl[k+'|t']+o_);o_+=len(cl[k+'|v'])
    Fa=np.concatenate(Fa).astype(np.int32);nv=len(Va);sc_=rs.EmbreeScene();TriangleMesh(sc_,Va,Fa);sb=rs.EmbreeScene();TriangleMesh(sb,g['s1_v'].astype(np.float32),g['s1_t'].astype(np.int32));rg=np.random.default_rng(2);fn=unit(np.cross(Va[Fa[:,1]]-Va[Fa[:,0]],Va[Fa[:,2]]-Va[Fa[:,0]]));ce=Va[Fa].mean(1);see=np.zeros(len(Fa),bool);press=np.zeros(nv)
    for _ in range(64):
        i=np.where(~see)[0];d=unit(fn[i]+unit(rg.normal(size=(len(i),3)))*.98).astype(np.float32);o=(ce[i]+fn[i]*3e-4).astype(np.float32);see[i[(sc_.run(o,d,query='OCCLUDED')<0)&(sb.run(o,d,query='OCCLUDED')<0)]]=True
    for _ in range(32): d=unit(Na+unit(rg.normal(size=(nv,3)))*.98).astype(np.float32);r=sc_.run((Va+Na*4e-4).astype(np.float32),d,query='INTERSECT',output=1);press+=((r['primID']>=0)&(r['tfar']<.007))/32
    keep=see.copy()
    for _ in range(3): vv_=np.zeros(nv,bool);vv_[Fa[keep]]=True;keep=vv_[Fa].any(1)
    print('cloth triangles seen',see.sum(),'kept',keep.sum(),'pressed vertices',(press>.45).sum())
    for k in names:
        v,t=cl[k+'|v'],cl[k+'|t'];m=str(cl[k+'|m']).lower();kind='leather' if 'leather' in m and 'thread' not in m else 'thread' if 'thread' in m else 'white' if 'white' in m or 'ramie' in m or 'linen' in m else 'cap' if 'base' in m or 'cap' in m else 'green';col=dict(leather=(.09,.042,.024),white=(.74,.70,.62),green=(.050,.066,.048),cap=(.012,.010,.009))[kind] if kind!='thread' else ((.62,.57,.47) if 'white' in m else (.30,.21,.12) if 'leather' in m else (.040,.062,.044))
        kp=keep[to:to+len(t)] if k!='cap' else np.ones(len(t),bool);G.setdefault(kind,[]).append((v,cl[k+'|n'],t[kp],cl[k+'|uv'][kp],cl[k+'|uv2'][kp],np.arange(len(v))+vo,np.tile(np.float32(col),(len(v),1)),np.full(len(v),2. if 'band' in k else 1. if 'panel' in k else 0.)));vo+=len(v);to+=len(t)
    B=Bin();allv=np.concatenate([x[0] for y in G.values() for x in y]);lo=float(allv.min()-1e-4);hi=float(allv.max()+1e-4);META['cloth']=dict(lo=lo,hi=hi,parts=[]);DV=[];DN=[];DU=[];DW=[];DI=[];DC=[];DG=[];off=0;src_all=[]
    um=float(max(np.abs(x[3]).max() for y in G.values() for x in y))*1.001;um2=float(max(np.abs(x[4]).max() for y in G.values() for x in y))*1.001+1e-6;META['cloth'].update(uvMax=um,uv2Max=um2);ni=0
    for kind,parts in G.items():
        st=ni
        for v,n,t,u,u2,ids,col,flag in parts:
            if not len(t): continue
            o=morton(v[t].mean(1));t,u,u2=t[o],u[o],u2[o];s_,(a,b_),T=weld(t,u,u2);o,T=order_tris(T,len(s_));s_,a,b_=s_[o],a[o],b_[o];DV.append(v[s_]);DN.append(n[s_]);DU.append(a);DW.append(b_);DC.append(col[s_]);DG.append(flag[s_]);src_all.append(ids[s_]);DI.append(T+off);off+=len(s_);ni+=len(T)*3
        META['cloth']['parts'].append([kind,st,ni-st])
    cat=np.concatenate;src=cat(src_all);sg=lambda x,m:np.clip(np.round(x/m*32767),-32767,32767).astype(np.int16);B.add('p',q16(cat(DV),lo,hi),1);B.add('n',octa(cat(DN)),1);B.add('uv',sg(cat(DU),um),1);B.add('uv2',sg(cat(DW),um2),1);B.add('col',np.c_[enc(cat(DC),1.),(cat(DG)*100).astype(np.uint8)],1);tri_index(B,'i',cat(DI));S=bc['S'].astype(np.float32);CV_=bc['vis'].astype(np.float32);AO=bc['ao'].astype(np.float32)
    ed=np.concatenate([Fa[:,[0,1]],Fa[:,[1,2]],Fa[:,[2,0]]]);ed=np.concatenate([ed,ed[:,::-1]])
    for k in range(2):                                # vertices buried under the next layer take the light of their visible neighbours, otherwise edges get dark spikes
        good=(AO[k]>.03)&(press<.45);X=np.concatenate([np.moveaxis(S[k],0,1).reshape(nv,-1),CV_[:,k].T,AO[k][:,None]],1)
        for _ in range(8):
            m=good[ed[:,1]]&~good[ed[:,0]];c_=np.bincount(ed[m,0],minlength=nv);i_=np.where(c_>0)[0]
            if not len(i_): break
            for q_ in range(X.shape[1]): X[i_,q_]=np.bincount(ed[m,0],X[ed[m,1],q_],nv)[i_]/c_[i_]
            good[i_]=True
        S[k]=np.moveaxis(X[:,:9].reshape(nv,3,3),1,0);CV_[:,k]=X[:,9:-1].T;AO[k]=X[:,-1]
    for j,s in enumerate(SET):
        m=float(np.percentile(S[:,j],99.98))*1.05;META['setups'][s]['clothMax']=m
        for k,c in enumerate(('h','n')): B.add(f'S_{s}_{c}',enc(S[k,j][src],m),1);x=np.zeros((len(src),6),np.float32);x[:,:len(LID[s])]=CV_[LID[s],k][:,src].T;x[:,5]=AO[k][src];B.add(f'V_{s}_{c}',(np.clip(x,0,1)*15+.5).astype(np.uint8),1)
    print('cloth',len(src),'vertices',ni//3,'triangles');B.save('cloth')
# ---- strands ----------------------------------------------------------------------------------------------------------------------
S=np.load(f'{C}/strands.npz');BS=np.load(f'{C}/bake_strands.npz');allp=np.concatenate([S[k].reshape(-1,3) for k in S.files if k.endswith('_p')]);lo=allp.min(0)-1e-4;hi=allp.max(0)+1e-4;STEP=2e-5;META['strands']=dict(lo=lo.tolist(),step=STEP,total=int(S['total']),groups={})
def strands(B,name,P,R,rmax):
    n,K,_=P.shape;q=np.round((P-lo)/STEP).astype(np.int64)            # along the strand: value, first, then second differences
    d=q.copy();d[:,1:]=q[:,1:]-q[:,:-1];e=d.copy();e[:,2:]=d[:,2:]-d[:,1:-1];z=np.where(e<0,-2*e-1,2*e);assert z.max()<65536;B.add(name+'_p',z.astype(np.uint16).reshape(n,K*3));r=np.clip(np.round(R/rmax*255),1,255).astype(np.uint8);d=np.diff(r.astype(np.int16),axis=1,prepend=0).astype(np.uint8);B.add(name+'_r',d)
def visib(B,name,V,ids):
    x=(V[ids].astype(np.float32)/255*15+.5).astype(np.uint8);x=np.moveaxis(x,0,-1);n,K,L=x.shape
    if L%2: x=np.concatenate([x,np.zeros((n,K,1),np.uint8)],2)
    B.add(name,(x[...,0::2]|(x[...,1::2]<<4)).reshape(n,-1))
order=np.arange(len(S['bulk_p']));ph=min(A.phone,len(order))
def spatial(i): return i[morton(S['bulk_p'][i,0].astype(np.float64)+S['bulk_p'][i,8]*.3)]
CH=[('hair0',{'bulk':np.arange(0,ph),'fly':None,'face_lash':None,'face_brow':None,'face_stubble':None}),('hair1',{'bulk':np.arange(ph,len(order))}),('vellus',{'face_vellus':None})]
aoi=len(LI)
for f,gr in CH:
    B=Bin();Bv={s:Bin() for s in SET};META['strands']['groups'][f]=[]
    for k,i in gr.items():
        if k+'_p' not in S.files: continue
        P,R,V=S[k+'_p'],S[k+'_r'],BS[k]
        if i is not None: P,R,V=P[i],R[i],V[:,i]
        rmax=float(R.max());META['strands']['groups'][f].append(dict(name=k,n=len(P),K=P.shape[1],rmax=rmax));strands(B,k,P,R,rmax);visib(B,k+'_ao',V,[aoi])
        for s in SET: visib(Bv[s],k,V,LID[s])
    B.save(f)
    for s in SET: Bv[s].save(f'{f}_{s}')
# ---- cloth tiles ------------------------------------------------------------------------------------------------------------------
for nme,p in (('green',A.weave_green),('white',A.weave_white)):
    if p and os.path.exists(p): h=cv2.imread(p,-1).astype(np.float32);h/=65535. if h.max()>255 else 255.;h=cv2.resize(h,(1024,1024),interpolation=cv2.INTER_AREA);t=p.replace('_h.','_t.');tt=cv2.resize(cv2.imread(t,0),(1024,1024),interpolation=cv2.INTER_AREA) if os.path.exists(t) else np.full((1024,1024),128,np.uint8);print('weave',nme,save(np.concatenate([(h*255).astype(np.uint8),tt],1),f'weave_{nme}',78,'L')//1024,'KB')
# creases of worn cloth: two octaves of tileable ridged noise (about 32 cm per tile)
r=np.random.default_rng(4)
def pn(f,seed):
    r=np.random.default_rng(seed);a=r.normal(size=(f,f)).astype(np.float32);a=np.tile(a,(3,3));u=cv2.resize(a,(512*3,512*3),interpolation=cv2.INTER_CUBIC)[512:1024,512:1024];return u/u.std()
ridge=lambda x:np.clip(1-np.abs(x)*.75,0,1)**3
w1,w2=pn(5,3)*14,pn(5,8)*14;y,x=np.mgrid[0:512,0:512].astype(np.float32);wr=lambda q:cv2.remap(np.tile(q,(3,3)),x+512+w1,y+512+w2,cv2.INTER_LINEAR)
cr=np.clip(pn(3,6)*.35+.5,.12,1)*(ridge(wr(pn(6,1)+.4*pn(13,2)))+.35*ridge(wr(pn(17,4)+.4*pn(31,5))));cr=cv2.GaussianBlur(np.tile(cr,(3,3)),(0,0),1.6)[512:1024,512:1024];cr=(cr-cr.min())/np.ptp(cr);print('crease',save((cr*255).round().astype(np.uint8),'crease',88)//1024,'KB')
sz={f:os.path.getsize(f'{O}/{f}') for f in os.listdir(O)};core=['head.bin','cloth.bin','hair0.bin','hair0_studio.bin','albedo.webp','bump_x.webp','bump_y.webp','rough.webp','eye.webp','lm_studio_hc.webp','vis_studio_hc.webp','weave_green.webp','weave_white.webp','crease.webp'];c0=sum(sz.get(f,0) for f in core);META['first']=[c0,c0+sum(sz.get(f,0) for f in ('hair1.bin','hair1_studio.bin','vellus.bin','vellus_studio.bin','albedo_f.webp','bump_x_f.webp','bump_y_f.webp','rough_f.webp'))]
json.dump(META,open(f'{O}/meta.json','w'),separators=(',',':'));print('total MB',round(sum(sz.values())/1e6,2),'phone start MB',round(META['first'][0]/1e6,2),'desktop start MB',round(META['first'][1]/1e6,2));print({k:v//1024 for k,v in sorted(sz.items(),key=lambda x:-x[1])})
