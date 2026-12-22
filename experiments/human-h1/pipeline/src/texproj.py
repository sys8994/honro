"""Project calibrated photographs of the head into the GNM UV layout.
texproj.py cfg.json : {head, size, out, views:[{img, az, el, height, center, w, h, weight, warp?}]}
Weights: facing ratio, distance to silhouette/depth edges, per-view weight; colours matched view to view on overlaps; Laplacian blend."""
import sys,json,numpy as np,cv2;sys.path[:0]=['/home/user/human/src','/home/user/human/work/gnm'];import raster as R,gnmlib as G
from scipy.ndimage import distance_transform_edt as edt
def uvmap(head,S,levels=1):
    M=G.load();V=np.load(head)['v'];qi=M.faces_of('skin');v,q,uv=G.catmull_clark(V,M.quads[qi],M.quad_uvs[qi],levels=levels);F=G.quads_to_tris(q);n=R.normals(v,F)
    T=np.concatenate([uv[:,[0,1,2]],uv[:,[0,2,3]]]);Fq=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]);px=T*np.array([S,-S])+np.array([0,S]);tid,_,bc=R.raster(px,np.zeros((len(px),3)),S,S)
    return dict(v=v,F=F,n=n,tid=tid,pos=R.interp(v,Fq,tid,bc).astype(np.float32),nrm=R.interp(n,Fq,tid,bc).astype(np.float32),mask=tid>=0)
def pyr_blend(ims,ws,lv=6):
    ws=np.stack(ws);tot=ws.sum(0);ws=ws/np.maximum(tot,1e-6);out=None
    for im,w in zip(ims,ws):
        g=im.astype(np.float32);gw=w.astype(np.float32);acc=[]
        for l in range(lv): d=cv2.pyrDown(g);up=cv2.pyrUp(d,dstsize=(g.shape[1],g.shape[0]));acc.append((g-up)*gw[...,None]);g=d;gw=cv2.pyrDown(gw)
        acc.append(g*gw[...,None]);out=[a.copy() for a in acc] if out is None else [o+a for o,a in zip(out,acc)]
        W=[w.astype(np.float32)] if out is None else None
    r=out[-1]
    for l in range(lv-1,-1,-1): r=cv2.pyrUp(r,dstsize=(out[l].shape[1],out[l].shape[0]))+out[l]
    return r,tot
def fillholes(im,ok,lv=9):
    """push-pull"""
    g=[(im*ok[...,None]).astype(np.float32)];w=[ok.astype(np.float32)]
    for _ in range(lv): g.append(cv2.pyrDown(g[-1]));w.append(cv2.pyrDown(w[-1]))
    r=g[-1]/np.maximum(w[-1],1e-4)[...,None]
    for l in range(lv-1,-1,-1): u=cv2.pyrUp(r,dstsize=(g[l].shape[1],g[l].shape[0]));a=np.clip(w[l],0,1)[...,None];r=g[l]/np.maximum(w[l],1e-4)[...,None]*a+u*(1-a)
    return r
lin=lambda s:np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4);srgb=lambda l:np.where(l<=.0031308,l*12.92,1.055*np.maximum(l,0)**(1/2.4)-.055)
def main(C):
    S=C['size'];U=uvmap(C['head'],S);cols=[];wts=[]
    for v in C['views']:
        im=lin(cv2.imread(v['img'])[...,::-1].astype(np.float32)/255);h,w=im.shape[:2];cam=R.Cam(v['az'],v['el'],v['height'],v['center'],W=w,H=h)
        if v.get('warp'): z=np.load(v['warp']);im=cv2.remap(im.astype(np.float32),z['mx'],z['my'],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        tid,zb,_=cam.raster(U['v'],U['F']);p,z=cam.project(U['pos'].reshape(-1,3).astype(np.float64));p=p.reshape(S,S,2).astype(np.float32);z=z.reshape(S,S)
        fg=tid>=0;d=np.where(fg,zb,3).astype(np.float32);ed=(cv2.dilate(d,np.ones((3,3)))-cv2.erode(d,np.ones((3,3))))>.004;dist=edt(~ed&fg).astype(np.float32)
        mx,my=p[...,0]-.5,p[...,1]-.5;zs=cv2.remap(d,mx,my,cv2.INTER_LINEAR,borderValue=3.);ds=cv2.remap(dist,mx,my,cv2.INTER_LINEAR,borderValue=0.)
        vd=cam.pos-U['pos'];vd/=np.linalg.norm(vd,axis=-1,keepdims=True);c=(vd*U['nrm']).sum(-1);a=np.clip((c-.22)/.55,0,1)**2*(np.abs(zs-z)<.0025)*np.clip(ds/(w*.012),0,1)*U['mask']
        if v.get('mask'): a=a*cv2.remap(cv2.imread(v['mask'],0).astype(np.float32)/255,mx,my,cv2.INTER_LINEAR,borderValue=0.)
        cols.append(cv2.remap(im.astype(np.float32),mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE));wts.append((a*v.get('weight',1.)).astype(np.float32));print(v['img'],'cover',round(float((a>.05).sum()/U['mask'].sum()),3))
    # match later views to the first on their overlap (log gain per channel, low order)
    ref=np.log(np.clip(cols[0],1e-3,1));rw=wts[0].copy()
    for i in range(1,len(cols)):
        o=np.minimum(rw,wts[i]);k=o>.08
        if k.sum()>2000:
            g=[np.average((ref-np.log(np.clip(cols[i],1e-3,1)))[k][:,c],weights=o[k]) for c in range(3)];cols[i]=cols[i]*np.exp(g);print('gain',i,np.round(np.exp(g),3))
        w=wts[i];m=w>rw;ref[m]=np.log(np.clip(cols[i],1e-3,1))[m];rw=np.maximum(rw,w)
    W=[w**2 for w in wts];r,tot=pyr_blend(cols,W);ok=(tot>.002);r=fillholes(np.clip(r,0,1),ok);np.savez_compressed(C['out']+'_cov.npz',tot=tot.astype(np.float16));cv2.imwrite(C['out']+'.png',(np.clip(srgb(np.clip(r,0,1)),0,1)*65535).astype(np.uint16)[...,::-1])
if __name__=='__main__': main(json.load(open(sys.argv[1])))
