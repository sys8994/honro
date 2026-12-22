"""Skin colour map from the reference photographs, blended in UV space.
skintex.py fit.npz refined.npz out size view[:weight[:mirror]] ...   (views are keys of the fit)
1 posed refined mesh per photo; 2 photo aligned to it with a smooth RBF warp through the 663 landmarks; 3 projection with visibility weights;
4 broad light and shade removed in UV with a masked low-pass, chroma kept; 5 Laplacian blend, holes filled"""
import sys,os;sys.path[:0]=['/home/user/human/work/fit','/home/user/human/src','/home/user/human/work/gnm'];os.chdir('/home/user/human/work/fit')
import numpy as np,cv2,ov,images,raster as R,gnmlib as G,texproj as TP
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import distance_transform_edt as edt
M=ov.M;lin,srgb=TP.lin,TP.srgb;LI=M.lm_index[:663]
def posed(r,i,disp,v0,Q):
    vp=G.catmull_clark(ov.posed(r,i),Q)[0];us=np.unique(Q);P=v0[us];S=vp[us];hm=P[:,1]>.17;p0,s0=P[hm].mean(0),S[hm].mean(0);U,_,Vt=np.linalg.svd((P[hm]-p0).T@(S[hm]-s0));Rm=Vt.T@np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))])@U.T;return vp+disp@Rm.T
def smap(I,mx,my,bv=0.): return cv2.remap(I,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=bv)
def view(r,key,geo,up=2):
    disp,v0,q,F,Q=geo;i=list(r['keys']).index(key);H=1152*up;W=768*up;im=images.load(key);im=cv2.resize(im,(W,H),interpolation=cv2.INTER_CUBIC);f=float(r['focal'][i])*up;c=r['pp'][i]*up;vp=posed(r,i,disp,v0,Q);p=vp[:,:2]/vp[:,2:]*f+c
    zb=R.raster(p[F],vp[:,2][F],W,H)[1];tid=R.raster(p[F],vp[:,2][F],W,H)[0];n=R.normals(vp,F);fg=tid>=0;lm=r['lm'][i][:663]*up;h=float(np.ptp(lm[:,1]));pl=p[LI]
    fc=-(n[LI]*vp[LI]/np.linalg.norm(vp[LI],axis=1,keepdims=True)).sum(1);ok=np.where((fc>.42)&(np.linalg.norm(lm-pl,axis=1)<.022*h))[0];_,u=np.unique(np.round(pl[ok]/(h*.006)).astype(int),axis=0,return_index=True);ok=ok[u]
    x0,y0=pl[ok].min(0)-.35*h;x1,y1=pl[ok].max(0)+.35*h;edge=np.array([[a,b] for a in np.linspace(x0,x1,6) for b in np.linspace(y0,y1,8) if a in(x0,x1) or b in (y0,y1)]);src=np.concatenate([pl[ok],edge]);off=np.concatenate([lm[ok]-pl[ok],np.zeros((len(edge),2))]);rbf=RBFInterpolator(src/h,off,kernel='thin_plate_spline',smoothing=2e-4)
    gx,gy=np.meshgrid(np.linspace(0,W-1,W//24),np.linspace(0,H-1,H//24));w=rbf(np.stack([gx.ravel(),gy.ravel()],1)/h).reshape(*gx.shape,2);out=(gx<x0)|(gx>x1)|(gy<y0)|(gy>y1);w[out]=0;w=cv2.resize(w.astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC);yy,xx=np.mgrid[:H,:W].astype(np.float32);ima=cv2.remap(im,xx+w[...,0],yy+w[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    print(key,'h',round(h),'warp px mean',np.linalg.norm(w,axis=-1)[fg].mean().round(2),'max',np.linalg.norm(w,axis=-1)[fg].max().round(2));nm=R.interp(n,F,tid,R.raster(p[F],vp[:,2][F],W,H)[2]);sh=np.clip(nm@np.array([.3,-.5,-.8]),0,1)*230
    cv2.imwrite(f'al_{key}.jpg',np.hstack([cv2.resize(a,(W//2,H//2)) for a in (ima[...,::-1].astype(np.float32),(ima[...,::-1]*.5+sh[...,None]*.5).astype(np.float32))]))
    return dict(I=lin(ima.astype(np.float32)/255).astype(np.float32),vp=vp,n=n,f=f,c=c,zb=np.where(fg,zb,3).astype(np.float32),fg=fg,h=h)
def blur(x,s): 
    k=max(1,int(s/6));y=cv2.resize(x,None,fx=1/k,fy=1/k,interpolation=cv2.INTER_AREA);return cv2.resize(cv2.GaussianBlur(y,(0,0),s/k),(x.shape[1],x.shape[0]),interpolation=cv2.INTER_LINEAR)
def main():
    B='/home/user/human/';fitf,ref,out,S=sys.argv[1:5];S=int(S);out=B+out;r=dict(np.load(B+fitf,allow_pickle=True));d=np.load(B+ref);qi=M.faces_of('skin');Q=M.quads[qi];v0,q,uv=G.catmull_clark(M.verts(r['identity']),Q,M.quad_uvs[qi]);F=G.quads_to_tris(q);disp=d['v1']-d['v0']
    T=np.concatenate([uv[:,[0,1,2]],uv[:,[0,2,3]]]);Fq=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]);tid,_,bc=R.raster(T*np.array([S,-S])+np.array([0,S]),np.zeros((len(T),3)),S,S);mask=tid>=0
    # feature mask in UV: brows, eyes, lips, nostrils are kept out of the shading estimate
    V=M.verts(r['identity']);L68=M.landmarks68(V);nv=lambda P,rad:np.exp(-((np.linalg.norm(v0[:,None]-P[None],axis=-1).min(1)/rad)**4))
    seg=lambda a,m=6:np.concatenate([a[k]+(a[k+1]-a[k])*np.linspace(0,1,m)[:,None] for k in range(len(a)-1)])
    feat=np.maximum.reduce([nv(seg(L68[17:22])+[0,.0015,0],.0095),nv(seg(L68[22:27])+[0,.0015,0],.0095),nv(seg(L68[36:42]),.008),nv(seg(L68[42:48]),.008),nv(seg(L68[48:60]),.006),nv(L68[31:36],.005)]);fu=R.interp(np.repeat(feat[:,None],3,1),Fq,tid,bc)[...,0].astype(np.float32)
    cols=[];wts=[];mm=S/1536*2.6   # approx texels per mm in the face at 1536
    for a in sys.argv[5:]:
        b=a.split(':');key=b[0];wt=float(b[1]) if len(b)>1 else 1.;mir=len(b)>2;v=view(r,key,(disp,v0,q,F,Q));I=v['I'];h=v['h']
        pos=R.interp(v['vp'],Fq,tid,bc);nr=R.interp(v['n'],Fq,tid,bc);nr/=np.linalg.norm(nr,axis=-1,keepdims=True)+1e-9;pr=(pos[...,:2]/np.maximum(pos[...,2:],1e-3)*v['f']+v['c']).astype(np.float32);mx,my=pr[...,0]-.5,pr[...,1]-.5;dz=v['zb'];ed=(cv2.dilate(dz,np.ones((3,3)))-cv2.erode(dz,np.ones((3,3))))>.004;ds=smap(edt(~ed&v['fg']).astype(np.float32),mx,my);fc=-(nr*pos/np.linalg.norm(pos+1e-9,axis=-1,keepdims=True)).sum(-1)
        G_=srgb(np.clip(I,0,1)).astype(np.float32);Y=cv2.GaussianBlur(G_.max(-1),(0,0),h*.003);dark=(Y<.30).astype(np.uint8);el=lambda x:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(h*x)|1,)*2);big=cv2.dilate(cv2.morphologyEx(dark,cv2.MORPH_OPEN,el(.10)),el(.15))*cv2.dilate(dark,el(.02));gray=(cv2.GaussianBlur(G_[...,0]-G_[...,2],(0,0),3)<.07).astype(np.uint8);cl=cv2.dilate(cv2.morphologyEx(gray*(1-cv2.dilate(dark,el(.01))),cv2.MORPH_OPEN,el(.05)),el(.05));bad=cv2.GaussianBlur(np.maximum(big,cl).astype(np.float32),(0,0),h*.006);near=cv2.dilate(cv2.resize(cv2.morphologyEx(dark,cv2.MORPH_OPEN,el(.10)),None,fx=.25,fy=.25),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(h*.10)|1,)*2));near=cv2.resize(near,(dark.shape[1],dark.shape[0]));root=cv2.GaussianBlur((cv2.dilate((cv2.GaussianBlur(G_.max(-1),(0,0),1.5)<.60).astype(np.uint8),el(.022))*near).astype(np.float32),(0,0),h*.005)
        C=cv2.remap(I,mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(1e-3,2);w=np.clip((fc-.30)/.5,0,1)**2*(np.abs(smap(dz,mx,my,3.)-pos[...,2])<.003)*np.clip(ds/(h*.03),0,1)*np.clip(1-1.5*smap(bad,mx,my,1.),0,1)*mask*np.clip(1-1.5*smap(root,mx,my,1.)*(1-np.clip(fu*1.5,0,1)),0,1);w=w.astype(np.float32)
        # shading removal: masked low-pass of log luminance, strong; chroma low-pass, mild
        lg=np.log(C);Yl=lg@np.array([.3,.6,.1],np.float32);sg=9*mm;m=(w>.03)*(1-np.clip(fu*1.2,0,1));m=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.5*mm)*m
        med=np.median(Yl[m>.5]);e=np.clip(Yl-med,-.8,.5);lp=blur((e*m).astype(np.float32),sg)/(blur(m.astype(np.float32),sg)+2e-3);m2=m*np.exp(-np.clip(e-lp,0,None)/.10)*np.exp(-np.clip(lp-e,0,None)/.10);lp=blur((e*m2).astype(np.float32),sg*.6)/(blur(m2.astype(np.float32),sg*.6)+2e-3)
        A=lg-(lp*.92)[...,None]
        # leftover small highlights: pull positive luminance excess with low saturation down
        Ya=A@np.array([.3,.6,.1],np.float32);ex=np.clip(cv2.GaussianBlur((Ya-med)*(1-fu),(0,0),1.2*mm)-.03,0,None);A-=ex[...,None]*.85
        Y2=A@np.array([.3,.6,.1],np.float32);ch=A-Y2[...,None];cm=np.array([np.median(ch[...,k][m>.5]) for k in range(3)],np.float32);ch=ch-cm;wm=m*np.exp(-np.abs(ch).sum(-1)/.5);lpc=np.stack([blur((ch[...,k]*wm).astype(np.float32),4*mm)/(blur(wm.astype(np.float32),4*mm)+2e-3) for k in range(3)],-1);sp=blur(wm.astype(np.float32),4*mm)[...,None];A-=lpc*.72*np.clip(sp/.1,0,1)*(1-.85*np.clip(fu*1.2,0,1))[...,None]
        mc=np.array([np.median(A[...,k][m>.5]) for k in range(3)]);cols.append(A);wts.append(w*wt);print(' coverage',round(float((w>.05).sum()/mask.sum()),3),'median lin',np.exp(mc).round(3))
        if mir: cols.append(A[:,::-1]);wts.append(w[:,::-1]*wt*.25)
    ref_=cols[0];rw=wts[0].copy();x=[ref_]
    for i in range(1,len(cols)):   # smooth colour gain on the overlaps
        o=np.minimum(rw,wts[i])*(1-np.clip(fu,0,1)*.8);sg=12*mm;df=ref_-cols[i];b=blur(o,sg);g=np.stack([blur((df[...,c]*o).astype(np.float32),sg) for c in range(3)],-1)/(b[...,None]+1e-4);k=o>.05;mean=np.array([np.average(df[...,c][k],weights=o[k]) if k.sum()>500 else 0 for c in range(3)]);a=np.clip(b/.03,0,1)[...,None];cols[i]=cols[i]+np.clip(g*a+mean*(1-a),-.9,.9);t=wts[i]>rw;ref_=np.where(t[...,None],cols[i],ref_);rw=np.maximum(rw,wts[i])
    p,tot=TP.pyr_blend([np.exp(c) for c in cols],[w**2 for w in wts]);p=np.clip(p,0,2);np.savez_compressed(out+'_raw.npz',c=p.astype(np.float16),w=tot.astype(np.float16),feat=fu.astype(np.float16),mask=mask);x=TP.fillholes(p,np.clip(tot/.004,0,1).astype(np.float32));rim=lambda g:R.interp(np.repeat(G.catmull_clark(np.repeat(M.mask(g).astype(float)[:,None],3,1),Q)[0][:,:1],3,1),Fq,tid,bc)[...,0]
    for g,col,lo in (('eye_sockets',(.42,.20,.15),.02),('mouth_sock',(.22,.07,.06),.10)):
        a=cv2.GaussianBlur((rim(g)>lo).astype(np.float32),(0,0),.35*mm)[...,None];x=x*(1-a)+np.array(col,np.float32)*a
    cv2.imwrite(out+'.png',(np.clip(srgb(np.clip(x,0,1)),0,1)*255).astype(np.uint8)[...,::-1]);print('done')
if __name__=='__main__': main()
