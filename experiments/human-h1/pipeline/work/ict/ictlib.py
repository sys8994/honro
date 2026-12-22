"""USC ICT-FaceKit Light loader (MIT, commit da5f95a). OBJ order is kept: vertex and face ids are those of the README."""
import numpy as np,json,os
R='/home/user/human/src/ICT-FaceKit/FaceXModel/';C='/home/user/human/work/ict/ict.npz'
PARTS=dict(face=(0,9409),head=(9409,11248),mouth=(11248,13294),sockL=(13294,13678),sockR=(13678,14062),gums=(14062,17039),teeth=(17039,21451),eyeL=(21451,23021),eyeR=(23021,24591),lacL=(24591,24795),lacR=(24795,24999),blendL=(24999,25023),blendR=(25023,25047),occL=(25047,25199),occR=(25199,25351),lashL=(25351,26035),lashR=(26035,26719))
IRIS=dict(L=(22221,23021),R=(23791,24591))
def objv(p):
    return np.array([l.split()[1:4] for l in open(p) if l.startswith('v ')],dtype=np.float32)
def build():
    v0=objv(R+'generic_neutral_mesh.obj');cfg=json.load(open(R+'vertex_indices.json'))
    idn=np.stack([objv(R+f'identity{i:03d}.obj')-v0 for i in range(100)]);ex=np.stack([objv(R+n+'.obj')-v0 for n in cfg['expressions']])
    vt=np.array([l.split()[1:3] for l in open(R+'generic_neutral_mesh.obj') if l.startswith('vt ')],dtype=np.float32);F=[];T=[];M=[];m=-1;names=[]
    for l in open(R+'generic_neutral_mesh.obj'):
        if l.startswith('usemtl'): names.append(l.split()[1]);m+=1
        elif l.startswith('f '):
            a=[x.split('/') for x in l.split()[1:]];f=[int(x[0])-1 for x in a];t=[int(x[1])-1 for x in a]
            if len(f)==3: f.append(-1);t.append(-1)
            assert len(f)==4;F.append(f);T.append(t);M.append(m)
    np.savez(C,v0=v0,idn=idn,ex=ex,exn=np.array(cfg['expressions']),F=np.array(F),T=np.array(T),M=np.array(M),mat=np.array(names),vt=vt,lm68=np.array(cfg['idx_to_landmark_verts']),fitv=np.array(cfg['idx_to_fitting_verts']),rigid=np.array(cfg['idx_to_rigid_verts']))
class ICT: pass
def load():
    if not os.path.exists(C): build()
    d=np.load(C);m=ICT()
    for k in d.files: setattr(m,k,d[k])
    m.v0=m.v0.astype(float);m.n=len(m.v0);m.exn=list(m.exn);return m
def tris(F):
    q=F[F[:,3]>=0];t=F[F[:,3]<0];return np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]],t[:,:3]])
def part_faces(F,*names):
    ok=np.zeros(len(F),bool)
    for n in names:
        a,b=PARTS[n];ok|=(F[:,0]>=a)&(F[:,0]<b)
    return ok
def mirror(m):
    """vertex -> its mirror partner inside the mirrored part (parts touch each other, so the search never leaves the part)"""
    from scipy.spatial import cKDTree
    mi=np.zeros(m.n,int);mx=0
    pp=dict(PARTS)
    for s in 'LR': a,b=pp.pop('eye'+s);pp['scl'+s]=(a,IRIS[s][0]);pp['iri'+s]=IRIS[s]
    for k,(a,b) in pp.items():
        k2=k[:-1]+{'L':'R','R':'L'}[k[-1]] if k[-1] in 'LR' else k;c,d=pp[k2];D,i=cKDTree(m.v0[c:d]).query(m.v0[a:b]*[-1,1,1]);mi[a:b]=c+i;mx=max(mx,D.max())
    bad=mi[mi]!=np.arange(m.n);return mi,mx,bad
