"""HONRO Seolo R4 -> R5: bilateral eye feature alignment, serious lips, new fringe groom.
Actual GLB edit, not image generation. Uses the fixed 640px R4 orthographic review
(front +Z, center Y=1.63, span .40m); preserves rig, clips, neck and body.
"""
import argparse, hashlib, json, struct, io
from pathlib import Path
import numpy as np
from scipy.interpolate import RBFInterpolator, CubicSpline
from scipy.ndimage import distance_transform_edt, gaussian_filter1d, map_coordinates
from scipy.spatial.transform import Rotation
from PIL import Image

def sha(b):return hashlib.sha256(b).hexdigest()
def norm(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def smooth(t):t=np.clip(t,0,1);return t*t*(3-2*t)
def gauss(x,s):return np.exp(-(x/s)**2)
def matrices(g):
    parents={c:i for i,n in enumerate(g['nodes']) for c in n.get('children',[])};cache={}
    def rec(i):
        if i in cache:return cache[i]
        n=g['nodes'][i];m=np.eye(4)
        if 'matrix' in n:m=np.array(n['matrix']).reshape(4,4).T
        else:m[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0])
        cache[i]=rec(parents[i])@m if i in parents else m;return cache[i]
    return [rec(i) for i in range(len(g['nodes']))]
S=1600.; CY=1.63; CENTER=320.
def project(P):return np.c_[P[:,0]*S+CENTER,(CY-P[:,1])*S+CENTER]
def unproject(Q,z):return np.c_[(Q[:,0]-CENTER)/S,CY-(Q[:,1]-CENTER)/S,z]
# Explicit measured feature points in the R4 front view. Targets use a common
# aperture and level iris centres, not a mirror of the entire face.
EYES=[
    {'side':'image-left','src':[[246,346],[259,343],[272,341],[284,346],[293,354],[284,353],[272,354],[259,352],[273,347]],
     'dst':[[242,345],[255,340],[271,339],[285,342],[296,351],[285,353],[271,354],[255,352],[272,347]],'center':[271,348]},
    {'side':'image-right','src':[[398,346],[386,342],[368,340],[355,344],[345,352],[355,352],[368,352],[386,350],[368,346]],
     'dst':[[398,345],[385,340],[369,339],[355,342],[344,351],[355,353],[369,354],[385,352],[368,347]],'center':[369,348]}]
# R4 lip commissures are brought down modestly; flatten cupid bow and compress
# lip volume, without dragging cheeks or chin into another angry expression.
MOUTH_SRC=[[284,453],[294,449],[307,447],[320,450],[333,447],[347,449],[357,453], [294,458],[307,464],[320,465],[333,464],[347,458],[320,454]]
MOUTH_DST=[[284,456],[294,451],[307,449],[320,451],[333,449],[347,451],[357,456], [294,457],[307,461],[320,462],[333,461],[347,457],[320,454]]
# XY guides in the actual R4 front projection. Width is half-width in pixels.
# Grouped flowing locks, with staggered tip lengths and an open eye region.
GUIDES=[
 ('L01',[(348,182),(318,187),(282,206),(254,236),(232,267),(223,295)],12.5,4.1),
 ('L02',[(359,190),(338,200),(306,223),(278,246),(255,277),(234,318)],11.7,3.9),
 ('L03',[(365,198),(344,214),(319,236),(291,259),(266,289),(247,320)],10.2,3.5),
 ('L04',[(357,205),(343,224),(322,250),(304,270),(282,288),(270,313)],8.6,3.0),
 ('L05',[(344,178),(311,185),(278,203),(248,227),(227,263),(216,313)],9.0,2.3),
 ('L06',[(326,181),(287,190),(249,211),(223,240),(212,282),(214,350)],7.4,2.2),
 ('L07',[(295,194),(265,209),(236,237),(219,274),(221,312),(227,362)],6.3,1.8),
 ('L08',[(350,213),(333,239),(314,262),(302,283),(295,299),(293,315)],5.3,1.9),
 ('L09',[(331,214),(309,237),(284,262),(263,285),(252,307),(247,333)],4.8,1.9),
 ('L10',[(278,217),(247,247),(230,277),(229,306),(237,342)],3.5,1.3),
 ('L11',[(360,214),(350,236),(341,259),(329,282),(324,303)],3.5,1.5),
 ('L12',[(350,206),(331,239),(311,264),(301,290),(304,309)],1.8,.8),
 ('R01',[(369,187),(390,198),(408,222),(423,251),(431,278),(429,311)],12.0,3.6),
 ('R02',[(370,202),(385,221),(397,246),(406,273),(416,303),(420,342)],9.7,3.4),
 ('R03',[(373,219),(382,240),(389,265),(397,288),(404,310),(408,328)],7.4,2.7),
 ('R04',[(379,187),(404,207),(424,235),(436,269),(438,312),(432,355)],6.5,2.1),
 ('R05',[(397,205),(421,233),(433,270),(431,309),(424,348),(421,381)],5.0,1.7),
 ('R06',[(371,233),(378,255),(384,277),(392,297),(393,312)],4.1,1.7),
 ('R07',[(383,210),(397,246),(412,281),(416,316),(413,352)],2.4,.95),
 ('R08',[(371,200),(366,232),(369,256),(378,285),(381,306)],1.7,.7),
 ('Lwisp',[(266,247),(245,279),(239,311),(243,345),(254,368)],1.35,.6),
 ('Rwisp',[(420,266),(431,300),(430,332),(424,366),(428,388)],1.3,.6),
]

def local_warp(Q,src,dst,center,rx,ry):
    src=np.asarray(src,float);dst=np.asarray(dst,float);c=np.array(center,float)
    th=np.arange(16)*2*np.pi/16;anchors=c+np.c_[rx*np.cos(th),ry*np.sin(th)]
    rb=RBFInterpolator(np.r_[src,anchors],np.r_[dst-src,np.zeros_like(anchors)],kernel='thin_plate_spline',smoothing=.12)
    r=np.sqrt(((Q-c)/[rx,ry])**2 @ np.ones(2));ids=np.where(r<1)[0];D=np.zeros_like(Q);D[ids]=rb(Q[ids])*(1-smooth((r[ids]-.78)/.22))[:,None];return D

def front_depth(P,F,depth):
    Q=project(P)
    for f in F:
        a,b,c=Q[f];lo=np.maximum(np.floor(np.min([a,b,c],0)).astype(int),0);hi=np.minimum(np.ceil(np.max([a,b,c],0)).astype(int),639)
        if np.any(hi<lo):continue
        d=b-a;e=c-a;det=d[0]*e[1]-d[1]*e[0]
        if abs(det)<1e-8:continue
        y,x=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1];px=x+.5-a[0];py=y+.5-a[1];v=(px*e[1]-py*e[0])/det;w=(d[0]*py-d[1]*px)/det;u=1-v-w;ok=(u>=-1e-6)&(v>=-1e-6)&(w>=-1e-6);z=u*P[f[0],2]+v*P[f[1],2]+w*P[f[2],2];arr=depth[lo[1]:hi[1]+1,lo[0]:hi[0]+1];np.maximum(arr,np.where(ok,z,-np.inf),out=arr)

def run(srcpath,partpath,output):
    src=Path(srcpath).read_bytes();assert sha(src)=='70d133de9081d3ccf9917cbeb725da9e60a219a8740ec80b71e0691e87c1e9ea','unexpected R4 input';jlen=struct.unpack_from('<I',src,12)[0];g=json.loads(src[20:20+jlen]);buf=bytearray(src[28+jlen:]);old=bytes(buf);allowed=[]
    def raw(i):
        a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];return np.ndarray((a['count'],c),dt,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize))
    def read(i):
        v=raw(i).copy();return np.maximum(v.astype(float)/np.iinfo(v.dtype).max,-1.) if g['accessors'][i].get('normalized') else v.astype(float)
    def write(i,values,ids=None,bounds=False):
        a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];r=raw(i);v2=np.rint(np.clip(values,-1,1)*np.iinfo(r.dtype).max).astype(r.dtype) if a.get('normalized') else values.astype(r.dtype)
        if ids is None:ids=np.arange(len(r))
        r[ids]=v2[ids];allowed.append((v.get('byteOffset',0),v['byteLength']))
        if bounds:a['min']=r.min(0).tolist();a['max']=r.max(0).tolist()
    def texture(i):
        v=g['bufferViews'][g['images'][i]['bufferView']];return np.array(Image.open(io.BytesIO(bytes(buf[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]))).convert('RGB'))/255.
    def append_access(a,typ,comp,target=None,bounds=False):
        a=np.ascontiguousarray(a);offset=(len(buf)+3)&~3;buf.extend(b'\0'*(offset-len(buf)));buf.extend(a.tobytes());v={'buffer':0,'byteOffset':offset,'byteLength':a.nbytes};
        if target:v['target']=target
        g['bufferViews'].append(v);ac={'bufferView':len(g['bufferViews'])-1,'componentType':comp,'count':len(a),'type':typ};
        if bounds:ac.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        g['accessors'].append(ac);return len(g['accessors'])-1
    M=matrices(g);skin=g['skins'][0];ib=read(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);T=M[skin['joints'][0]]@ib[0];A=T[:3,:3];Ai=np.linalg.inv(A);tr=T[:3,3]
    prims=g['meshes'][2]['primitives'];face=prims[3];at=face['attributes'];P=read(at['POSITION'])@A.T+tr;P0=P.copy();N0=norm(read(at['NORMAL'])@Ai);C0=read(at['COLOR_0']);UV=read(at['TEXCOORD_0']);F=raw(face['indices']).reshape(-1,3).copy().astype(int);Q=project(P);x,y=Q.T;z=P[:,2]
    D=np.zeros_like(Q)
    for e in EYES:D+=local_warp(Q,e['src'],e['dst'],e['center'],41,28)
    D+=local_warp(Q,MOUTH_SRC,MOUTH_DST,[320,454],50,30)
    gate=smooth((z-.018)/.036);gate*=smooth((P[:,1]-1.49)/.035)
    P[:,0]+=D[:,0]/S*gate;P[:,1]-=D[:,1]/S*gate
    # Small local depth correction of lip projection, not the jaw or cheek.
    P[:,2]-=.00075*gauss(x-320,28)*gauss(y-453,12)*gate
    # Bilateral eye socket depth: sample the right eye's actual surface, align the
    # left eye locally, retaining the face's natural asymmetry everywhere else.
    dp=np.full((640,640),-np.inf);front_depth(P,F,dp);val=np.isfinite(dp);near=distance_transform_edt(~val,return_distances=False,return_indices=True);dp=dp[tuple(near)];dp=gaussian_filter1d(gaussian_filter1d(dp,.7,axis=0),.7,axis=1)
    proj=project(P);mx=640-proj[:,0];my=proj[:,1];depth_ref=map_coordinates(dp,[np.clip(my,0,639),np.clip(mx,0,639)],order=1,mode='nearest');depth_weight=(1-smooth((np.sqrt(((proj[:,0]-271)/35)**2+((proj[:,1]-348)/23)**2)-.57)/.43))*gate
    P[:,2]+=np.clip(depth_ref-P[:,2],-.0025,.0025)*depth_weight*.83
    _,weld=np.unique(np.round(P0,6),axis=0,return_inverse=True)
    def area_norm(V):
        f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);s=np.zeros((weld.max()+1,3));
        for k in range(3):np.add.at(s,weld[F[:,k]],f)
        return norm(s[weld]),f
    n0,f0=area_norm(P0);n1,f1=area_norm(P);N=norm(N0+n1-n0)
    moved=np.linalg.norm(P-P0,axis=1)>1e-8;nc=np.linalg.norm(N-N0,axis=1)>1e-7
    ar0=np.linalg.norm(f0,axis=1);ar1=np.linalg.norm(f1,axis=1);af=np.any(moved[F],axis=1)&(ar0>1e-10);dot=(f0[af]*f1[af]).sum(1);assert not np.any(dot<0),('face reversals',int((dot<0).sum()))
    # De-emphasise pink lipstick-like shading without darkening the skin broadly.
    tex=texture(g['textures'][g['materials'][face['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']);h,w=tex.shape[:2];rgb=tex[np.clip((UV[:,1]*(h-1)).astype(int),0,h-1),np.clip((UV[:,0]*(w-1)).astype(int),0,w-1)];red=smooth((rgb[:,0]-rgb[:,1]-.045)/.22);lip=gauss(x-320,34)*gauss(y-454,12)*red*gate;C=C0.copy();C[:,0]*=1-.10*lip;C[:,1]*=1+.025*lip;C[:,2]*=1+.025*lip;C=np.clip(C,0,1);cc=np.max(abs(C-C0),1)>1e-7
    write(at['POSITION'],(P-tr)@Ai.T,np.flatnonzero(moved),True);write(at['NORMAL'],norm(N@A),np.flatnonzero(nc));write(at['COLOR_0'],C,np.flatnonzero(cc))
    # The existing coarse hair consists of separate owned triangles. Retain scalp,
    # topknot and nape; replace 34/35/37 only, without touching garments.
    hp=prims[1];ha=hp['attributes'];H=read(ha['POSITION'])@A.T+tr;HF=raw(hp['indices']).reshape(-1,3).copy().astype(int);owners=np.fromfile(partpath,dtype='u1')[7414:8211];assert len(owners)==len(H)==797;assert np.all(owners[HF]==owners[HF][:,:1]);keep=~np.isin(owners[HF[:,0]],[34,35,37]);retained=HF[keep]
    # Depth field from actual retained scalp and deformed donor, no painted geometry.
    depth=np.full((640,640),-np.inf);front_depth(P,F,depth);front_depth(H,retained,depth);valid=np.isfinite(depth);nearest=distance_transform_edt(~valid,return_distances=False,return_indices=True);depth=depth[tuple(nearest)]
    def sample(Q):return map_coordinates(depth,[np.clip(Q[:,1],0,639),np.clip(Q[:,0],0,639)],order=1,mode='nearest')
    allp=[];alln=[];allc=[];allu=[];allf=[];rng=np.random.default_rng(5512);nseg=10
    for k,(name,guide,width,thick) in enumerate(GUIDES):
        controls=np.asarray(guide,float);t=np.linspace(0,1,28);ts=np.r_[0,np.cumsum(np.linalg.norm(np.diff(controls,axis=0),axis=1))];ts/=ts[-1];q=CubicSpline(ts,controls,axis=0,bc_type='natural')(t);q=np.clip(q,0,639)
        base=sample(q);base=gaussian_filter1d(base,1.1,mode='nearest')
        # Raised center and shallow curved tip; at root sunk into scalp so no floating cap.
        rise=(.0026+.00048*(k%4))*smooth(t/.16);rise-=.0018*(1-smooth(t/.11));rise+=.0009*np.sin(np.pi*t)+.0014*smooth((t-.7)/.3)
        center=unproject(q,base+rise)
        tangent=norm(np.gradient(center,axis=0));d2=norm(np.gradient(q,axis=0));perp=np.c_[-d2[:,1],d2[:,0]]
        # Align ribbon cross-section to local head curvature instead of flat frontal strips.
        slope=np.clip((sample(q+perp*3)-sample(q-perp*3))/6*S,-1.0,1.0);side=norm(np.c_[perp[:,0],-perp[:,1],slope]);side=norm(side-(side*tangent).sum(1)[:,None]*tangent);dep=norm(np.cross(tangent,side));fl=dep[:,2]<0;dep[fl]*=-1
        # Broad at body, root narrows, tip tapers down to a closed fine point.
        envelope=(.43+.57*smooth(t/.22))*np.maximum((1-np.clip((t-.42)/.58,0,1))**.66,.018)
        wi=width/S*envelope;he=thick/S*np.maximum(envelope,.025)
        theta=np.arange(nseg)*2*np.pi/nseg;co=np.cos(theta);si=np.sin(theta)
        rings=center[:,None,:]+wi[:,None,None]*co[None,:,None]*side[:,None,:]+he[:,None,None]*si[None,:,None]*dep[:,None,:]
        # Lift complete cross-sections, not individual vertices: no folded or
        # flattened rings at the underlying scalp, and root stays embedded.
        flat=rings.reshape(-1,3);under=sample(project(flat)).reshape(len(t),nseg)
        clear=(.0006+.0012*smooth((t-.62)/.38))*smooth(t/.18)
        required=np.maximum(under+clear[:,None]-rings[:,:,2],0)
        # Only require clearance on the exposed half of the lock. A buried root
        # and occasional scalp-facing overlap are intentional for hair.
        need=required[:,si>=-.05].max(axis=1)*smooth(t/.18)
        need=np.minimum(need,.009)
        lift=gaussian_filter1d(need,1.45,mode='nearest')*smooth(t/.12)
        rings[:,:,2]+=lift[:,None];center[:,2]+=lift
        tangent=norm(np.gradient(center,axis=0))
        normals=norm(co[None,:,None]*side[:,None,:]/wi[:,None,None]+si[None,:,None]*dep[:,None,:]/he[:,None,None])
        pp=rings.reshape(-1,3);nn=norm(normals.reshape(-1,3));uu=np.tile((np.arange(nseg)/nseg*.6+.13*(k%3))%1,(len(t),1));vv=np.repeat(t[:,None],nseg,1);uv=np.stack([uu,vv],-1).reshape(-1,2)
        # Subtle dark warm variation, not bright black plastic highlights.
        tone=1+rng.uniform(-.12,.12);col=np.broadcast_to(np.array([.053,.046,.039])*tone,(len(pp),3)).copy();col*=np.repeat((.92+.08*np.sin(np.pi*t)),nseg)[:,None]
        ff=[]
        for i in range(len(t)-1):
            for j in range(nseg):
                a=i*nseg+j;b=i*nseg+(j+1)%nseg;c=b+nseg;d=a+nseg;ff.extend([[a,b,d],[b,c,d]])
        # Caps, using ring centers; outward normal sign established below.
        pp=np.r_[pp,center[[0,-1]]];nn=np.r_[nn,-tangent[0:1],tangent[-1:]];uv=np.r_[uv,[[.5,0],[.5,1]]];col=np.r_[col,col[[0,-1]]];start=len(pp)-2;end=len(pp)-1
        for j in range(nseg):ff.extend([[start,(j+1)%nseg,j],[end,(len(t)-1)*nseg+j,(len(t)-1)*nseg+(j+1)%nseg]])
        ff=np.array(ff,int);fn=np.cross(pp[ff[:,1]]-pp[ff[:,0]],pp[ff[:,2]]-pp[ff[:,0]]);flip=np.sum(fn*nn[ff].mean(1),1)<0;ff[flip]=ff[flip][:,[0,2,1]]
        off=sum(len(p) for p in allp);allp.append(pp);alln.append(nn);allc.append(col);allu.append(uv);allf.append(ff+off)
    hairP=np.concatenate(allp);hairN=np.concatenate(alln);hairC=np.concatenate(allc);hairUV=np.concatenate(allu);hairF=np.concatenate(allf);assert np.all(np.isfinite(hairP));assert np.all(np.linalg.norm(np.cross(hairP[hairF[:,1]]-hairP[hairF[:,0]],hairP[hairF[:,2]]-hairP[hairF[:,0]]),axis=1)>1e-12)
    # All new fringe follows existing head joint. No changes to skeleton or motion.
    js=np.zeros((len(hairP),4),'u1');js[:,0]=44;ws=np.zeros((len(hairP),4),'<f4');ws[:,0]=1
    # Existing arrays are unmodified outside the face attributes. Append new indices/geometry.
    check=bytearray(buf[:len(old)])
    for off,length in allowed:check[off:off+length]=old[off:off+length]
    assert bytes(check)==old
    # Release any buffer views before resizing.
    hp['indices']=append_access(retained.reshape(-1).astype('<u4'),'SCALAR',5125,34963)
    # Keep same hair fibre material and direction UV, but separate primitive for reproducible groom.
    attr={'POSITION':append_access(((hairP-tr)@Ai.T).astype('<f4'),'VEC3',5126,34962,True),'NORMAL':append_access(norm(hairN@A).astype('<f4'),'VEC3',5126,34962),'COLOR_0':append_access(hairC.astype('<f4'),'VEC3',5126,34962),'TEXCOORD_0':append_access(hairUV.astype('<f4'),'VEC2',5126,34962),'JOINTS_0':append_access(js,'VEC4',5121,34962),'WEIGHTS_0':append_access(ws,'VEC4',5126,34962)}
    prims.append({'attributes':attr,'indices':append_access(hairF.reshape(-1).astype('<u4'),'SCALAR',5125,34963),'material':hp['material'],'mode':4,'extras':{'name':'R5 directed tapered fringe'}})
    g['asset']['extras']['honroReview']='Seolo donor R5 — bilateral eyes, serious lips, rebuilt fringe, review only';g['materials'][face['material']]['name']='Seolo donor skin | review R5';g['buffers'][0]['byteLength']=len(buf);j=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*((-len(j))%4);buf+=b'\0'*((-len(buf))%4);blob=struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(buf),len(j),0x4e4f534a)+j+struct.pack('<II',len(buf),0x004e4942)+buf;Path(output).write_bytes(blob)
    result={'reviewOnly':True,'sourceSHA256':sha(src),'sha256':sha(blob),'bytes':len(blob),'eyeLandmarks':EYES,'mouthSource':MOUTH_SRC,'mouthTarget':MOUTH_DST,'facePositionsChanged':int(moved.sum()),'faceNormalsChanged':int(nc.sum()),'faceColorsChanged':int(cc.sum()),'maxFaceDisplacementMm':float(np.linalg.norm(P-P0,axis=1).max()*1000),'faceNormalReversals':int((dot<0).sum()),'minFaceAreaRatio':float((ar1[af]/ar0[af]).min()),'neckBoundaryMaxMm':float(np.linalg.norm((P-P0)[P0[:,1]<1.478],axis=1).max()*1000),'removedFringeTriangles':int((~keep).sum()),'newFringeLocks':len(GUIDES),'newFringeVertices':len(hairP),'newFringeTriangles':len(hairF),'oldHairRetainedTriangles':len(retained),'protectedOriginalBinaryIdentical':True,'animations':len(g['animations']),'joints':len(skin['joints'])}
    Path(output).with_suffix('.json').write_text(json.dumps(result,indent=2));print(json.dumps({k:v for k,v in result.items() if k not in ('eyeLandmarks','mouthSource','mouthTarget')},indent=2))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('parts');p.add_argument('output');a=p.parse_args();run(a.source,a.parts,a.output)
