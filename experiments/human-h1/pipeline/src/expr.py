"""Give the refined neutral head a calm, serious expression.  expr.py head.npz out.npz [lid_mm] [brow_mm]
Solves the smallest GNM expression that moves the lids and inner brows by the asked amounts and leaves the rest where it is."""
import sys;sys.path[:0]=['/home/user/human/src','/home/user/human/work/gnm'];import numpy as np,headio,gnmlib as G
M=headio.M;D=dict(np.load(sys.argv[1]));z=D['identity'];lid=float(sys.argv[3])/1000 if len(sys.argv)>3 else .0010;br=float(sys.argv[4])/1000 if len(sys.argv)>4 else .0008
V0=M.verts(z);n=383;B=np.load('/home/user/human/work/tex/ebasis.npy') if False else None
L=lambda v:M.landmarks68(v);L0=L(V0)
def basis():
    out=[]
    for i in range(n):
        if 200<=i<382 and i>=350: out.append(np.zeros_like(V0));continue
        e=np.zeros(n);e[i]=1.;out.append(M.verts(z,e)-V0)
    return np.stack(out)
B=basis();JL=np.stack([L(V0+b)-L0 for b in B]);k=M.lm_index[:663];JD=B[:,k]                        # gnm axes: x left, y up, z out
T=np.zeros((68,3));W=np.full(68,6.);W[:17]=2.
for i,s in ((37,1.),(38,1.),(43,1.),(44,1.)): T[i]=[0,-lid*s,0];W[i]=14.
for i in (40,41,46,47): T[i]=[0,lid*.18,0];W[i]=14.
for i,s in ((21,1.),(20,.75),(22,1.),(23,.75),(19,.35),(24,.35)): T[i]=[(-1 if i>21 else 1)*br*.35*s,-br*s,-br*.1*s];W[i]=9.
A=np.concatenate([(JL*W[None,:,None]).reshape(n,-1).T*1000,np.eye(n)*.9]);b=np.concatenate([(T*W[:,None]).ravel()*1000,np.zeros(n)]);e=np.linalg.lstsq(A,b,rcond=None)[0]
V1=M.verts(z,e);r=(L(V1)-L0)*1000;print('|e| rms',np.sqrt((e**2).mean()).round(3),'max',np.abs(e).max().round(2),'upper lid',r[[37,38,43,44],1].round(2),'lower',r[[40,41,46,47],1].round(2),'brow',r[[21,22],1].round(2),'mouth',np.abs(r[48:]).max().round(2))
qi=M.faces_of('skin');Q=M.quads[qi];d=G.catmull_clark(V1,Q)[0]-G.catmull_clark(V0,Q)[0];ax=lambda x:np.stack([x[:,0],-x[:,2],x[:,1]],1)
D['sv']=D['sv']+ax(d);dv=V1-V0;eye=M.mask('left_eye')|M.mask('right_eye');dv[eye]=0;D['v']=D['v']+ax(dv);D['lm68']=D['lm68']+ax(L(V1)-L0);D['expression']=e;np.savez(sys.argv[2],**D)
