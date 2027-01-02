"""Diffuse contact shading in the bind pose, weighted by triangle area.
An open hemisphere estimate with short falloff radii: shadow within a braid,
fold, sleeve or strap. We avoid baking dynamic bow/arm contacts into the dye."""
from geo import *
from scipy.spatial import cKDTree
def tint_components():
    banks=[];slots=[]
    for (name,m),group in parts.items():
        if m in ('paint','eyes','metal') or name in ('Lash','Oral'): continue
        for item in group:
            v,f,c,w,_,_=item
            a=w[0]
            if not isinstance(a,str):a=max(a,key=a.get)
            if a.startswith(('Bow','String','Arrow','Silk')):continue
            if m in ('hair','tresses'):k='hair'
            elif a.endswith(('R','L')) and any(t in a for t in ['Arm','Sleeve','Wrist','Elbow','Index','Thumb','Middle','Ring','Little']):k=a[-1]
            else:k='main'
            banks.append((k,v,f,c,m))
    for key in ('main','L','R','hair'):
        entries=[t[1:] for t in banks if t[0]==key]
        if not entries:continue
        pts=[];nr=[];tri=[];last=0
        for v,f,c,m in entries:
            pts.append(v)
            tri.append(f+last);last+=len(v)
        v=np.concatenate(pts);f=np.concatenate(tri)
        a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]]
        mid=(a+b+c)/3;ns=np.cross(b-a,c-a);ar=np.linalg.norm(ns,axis=1)
        tre=cKDTree(mid)
        vn=np.zeros_like(v)
        for i in range(3):np.add.at(vn,f[:,i],ns)
        ns/=np.maximum(1e-14,ar[:,None]); vn/=np.maximum(1e-14,np.linalg.norm(vn,axis=1)[:,None])
        rad=.018 if key=='hair' else .044
        res=[]
        for i in range(0,len(v),2200):
            p=v[i:i+2200]
            # form factors between vertices and adjacent faces
            dist,ix=tre.query(p,64,workers=2)
            u=(mid[ix]-p[:,None,:])/np.maximum(1e-5,dist[:,:,None])
            a=np.einsum('ij,ikj->ik',vn[i:i+2200],u)
            b=np.einsum('ikj,ikj->ik',ns[ix],u)
            w=np.clip((a-.055)*1.12,0,1)*(.36+.64*np.abs(b))
            amount=np.sum(w*np.clip(1-dist/rad,0,1)*ar[ix]/(ar[ix]+6.283*dist**2+2e-7),axis=1)
            res.extend(1-np.clip(amount,0,.83)*(.46 if key=='hair' else .399))
        res=np.array(res)
        # Avoid isolated dark texels on tiny seams
        for j in range(2):
            sums=np.zeros_like(res);num=np.zeros_like(res)
            for i in range(3):
                np.add.at(sums,f[:,i],res[f[:,(i+1)%3]])
                np.add.at(num,f[:,i],1)
            res=.52*res+.48*(sums+res)/(num+1)
        off=0
        for v,f,c,m in entries:
            c[:]=c*res[off:off+len(v),None]
            off+=len(v)
