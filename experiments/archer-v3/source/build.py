"""Run python build.py to compile the authoring layers into one portable glTF 2.0 skin."""
from geo import *
import sys,json,struct,importlib
from pathlib import Path
def make_normals(v,f):
    a,b,c=f.T
    nn=np.cross(v[b]-v[a],v[c]-v[a])
    n=np.zeros_like(v)
    for ar in (a,b,c):
        for j in range(3):n[:,j]+=np.bincount(ar,weights=nn[:,j],minlength=len(n))
    x=np.linalg.norm(n,axis=1)
    n[x<1.e-16]=(0,1,0)
    n/=np.linalg.norm(n,axis=1)[:,None]
    return n
data=bytearray()
g={'asset':{'version':'2.0','generator':'Ash / archer workshop'},'scenes':[{'nodes':[]}],'scene':0,'nodes':[],'skins':[],'meshes':[],'bufferViews':[],'accessors':[],'materials':[]}
def block(buf):
    data.extend(b'\0'*(-len(data)%4))
    k=len(g['bufferViews']);g['bufferViews'].append(dict(buffer=0,byteLength=len(buf),byteOffset=len(data)))
    data.extend(buf)
    return k
def put(a,typ=5126,mm=False):
    a=np.asarray(a,dtype={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[typ])
    d=dict(bufferView=block(a.tobytes()),componentType=typ,count=len(a),type={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}[a.shape[1] if len(a.shape)>1 else 1])
    if mm:d.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    if typ==5121:d.update(normalized=True)
    g['accessors'].append(d)
    return len(g['accessors'])-1
def delta_accessor(values,mm=False):
    # Store only non-zero displacement vectors where this saves space.
    # Indices and values use independent 4-byte aligned buffer views.
    a=np.asarray(values,dtype='<f4')
    ids=np.flatnonzero(np.any(a!=0,axis=1))
    if not len(ids) or len(a)>65535 or len(ids)*14+256>=a.nbytes:
        return put(a,mm=mm)
    sparse=dict(count=len(ids),
        indices=dict(bufferView=block(ids.astype('<u2').tobytes()),componentType=5123),
        values=dict(bufferView=block(a[ids].tobytes())))
    d=dict(componentType=5126,count=len(a),type='VEC3',sparse=sparse)
    if mm:d.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    g['accessors'].append(d)
    return len(g['accessors'])-1
def export(out):
    names=list(joints)
    idx={k:i for i,k in enumerate(names)}
    bind=[];nodes=g['nodes'];roots=g['scenes'][0]['nodes']
    for k,(p,t) in joints.items():
        tr=t-joints[p][1] if p else t
        nodes.append(dict(name=k,translation=tr.tolist()))
        it=np.eye(4);it[3,:3]=-t;bind.append(it.flatten())
    for k,(p,t) in joints.items():
        if p:nodes[idx[p]].setdefault('children',[]).append(idx[k])
        else:roots.append(idx[k])
    g['skins'].append(dict(joints=list(range(len(names))),inverseBindMatrices=put(bind)))
    mats={};tn=0
    for (track,m),a in parts.items():
        if m not in mats:
            mats[m]=len(mats)
            pbr=dict(metallicFactor={'metal':.51}.get(m,0),roughnessFactor={'metal':.38,'skin':.81,'hair':.63,'eyes':.61,'leather':.72}.get(m,.89))
            attrs={}
            if m in ('paint','tresses'):
                ix=len(g.setdefault('images',[]))
                src='portrait-atlas.png' if m=='paint' else 'fibre.png'
                g['images'].append(dict(bufferView=block(Path(src).read_bytes()),mimeType='image/png'))
                g.setdefault('textures',[]).append(dict(source=ix))
                pbr.update(baseColorTexture={'index':ix},roughnessFactor=.97)
                if m=='paint':
                    pbr.update(baseColorFactor=[.78,.78,.78,1])
                    attrs=dict(emissiveTexture={'index':ix},emissiveFactor=[.245,.245,.245])
            g['materials'].append(dict(name=m,pbrMetallicRoughness=pbr,doubleSided=True,**attrs))
        v=np.concatenate([x[0] for x in a]); layers=sorted(set(h for x in a for h in x[5]))
        co=np.clip(np.concatenate([x[2] for x in a])/255.,0,1)
        co=np.where(co<=.04045,co/12.92,((co+.055)/1.055)**2.4)
        f=[];off=0; jw=[];ww=[]
        for pos,tri,col,w,uv,mo in a:
            f.append(tri+off);off+=len(pos)
            for q in w:
                if isinstance(q,str):q={q:1}
                items=sorted([(idx[k],u) for k,u in q.items() if u>0],key=lambda p:-p[1])[:4]
                assert items,(m,q)
                j,u=zip(*(items+[(0,0)]*(4-len(items))))
                jw.append(j);ww.append(u)
        ww=np.asarray(ww);ww=ww/ww.sum(axis=1)[:,None]
        f=np.concatenate(f);tn+=len(f)
        normals=make_normals(v,f)
        att=dict(POSITION=put(v,mm=True),NORMAL=put(normals),COLOR_0=put(co),JOINTS_0=put(jw,5123),WEIGHTS_0=put(ww))
        if a[0][4] is not None:att['TEXCOORD_0']=put(np.concatenate([x[4] for x in a]))
        prim=dict(attributes=att,indices=put(f.flatten(),5123 if len(v)<65536 else 5125),material=mats[m])
        obj=dict(name=track,primitives=[prim])
        if layers:
            obj.update(extras=dict(targetNames=layers),weights=[0]*len(layers))
            prim['targets']=[]
            for h in layers:
                d=np.concatenate([np.array(x[5].get(h,np.zeros_like(x[0]))) for x in a])
                prim['targets'].append(dict(POSITION=delta_accessor(d,mm=True),NORMAL=delta_accessor(make_normals(v+d,f)-normals)))
        for index in list(att.values())+[q for delta in prim.get('targets',[]) for q in delta.values()]:
            if 'bufferView' in g['accessors'][index]:
                g['bufferViews'][g['accessors'][index]['bufferView']]['target']=34962
        g['bufferViews'][g['accessors'][prim['indices']]['bufferView']]['target']=34963
        roots.append(len(nodes));nodes.append(dict(name='Part_'+track,mesh=len(g['meshes']),skin=0))
        g['meshes'].append(obj)
        print(track,'verts',len(v),'tris',len(f),'keys',len(layers))
    print('Total',tn,'triangles,',len(names),'joints')
    data.extend(b'\0'*(-len(data)%4))
    g['buffers']=[dict(byteLength=len(data))]
    manifest=json.dumps(g,separators=(',',':'),allow_nan=False).encode()
    manifest+=b' '*(-len(manifest)%4)
    raw=struct.pack('<4sIIII',b'glTF',2,28+len(data)+len(manifest),len(manifest),0x4e4f534a)+manifest+struct.pack('<I4s',len(data),b'BIN\0')+data
    Path(out).write_bytes(raw)
if __name__=='__main__':
    layers=sys.argv[1:] or ['costume','gear','head']
    for layer in layers:importlib.import_module(layer)
    from contact import tint_components
    tint_components()
    export(layers[0]+'.glb' if len(layers)==1 else 'Archer.glb')
