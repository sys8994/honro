"""Blender side of the export: exact view transform as a 3D table, subdivided skin and eyes, evaluated and decimated cloth.
/home/user/bvenv/bin/python export_blender.py --head head.npz --cloth cloth.blend|none --out cachedir [--cloth-scale 1.0]"""
import sys,os,argparse,bpy,numpy as np
A=argparse.ArgumentParser();A.add_argument('--head',required=True);A.add_argument('--cloth',default='none');A.add_argument('--out',required=True);A.add_argument('--cloth-scale',type=float,default=1.);A=A.parse_args();out=A.out;os.makedirs(out,exist_ok=True)
sys.path.insert(0,'/home/user/human/work/gnm');import gnmlib as G
from scipy.spatial import cKDTree
def empty(): bpy.ops.wm.read_factory_settings(use_empty=True)
# ---- AgX, medium high contrast: scene linear -> display code values, sampled on a log2 grid ------------------------------
N,LO,HI=48,-10.,5.                                   # stops around 1.0 ; index 0 is black
empty();sc=bpy.context.scene;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=0;sc.view_settings.gamma=1
ax=2.**(LO+(HI-LO)*np.arange(N)/(N-1));ax[0]=0.;b,g,r=np.meshgrid(ax,ax,ax,indexing='ij');px=np.stack([r,g,b,np.ones_like(r)],-1).reshape(N,N*N,4).astype(np.float32)
im=bpy.data.images.new('lut',N*N,N,float_buffer=True,alpha=False);im.colorspace_settings.name='Linear Rec.709';im.pixels.foreach_set(np.swapaxes(px.reshape(N,N,N,4),0,1).reshape(-1));im.update()   # rows = g, columns = b*N+r
s=sc.render.image_settings;s.file_format='PNG';s.color_mode='RGB';s.color_depth='16';s.compression=10;p=f'{out}/lut.png';im.save_render(p,scene=sc)
j=bpy.data.images.load(p);j.colorspace_settings.name='Non-Color';a=np.empty(N*N*N*4,np.float32);j.pixels.foreach_get(a);np.savez(f'{out}/lut.npz',lut=np.swapaxes(a.reshape(N,N,N,4),0,1)[...,:3],lo=LO,hi=HI);os.remove(p)
def evaluated(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();me.calc_loop_triangles();n=len(me.vertices);t=len(me.loop_triangles)
    V=np.empty(n*3,np.float32);me.vertices.foreach_get('co',V);M=np.array(o.matrix_world);V=V.reshape(-1,3)@M[:3,:3].T+M[:3,3];NN=np.empty(n*3,np.float32);me.vertices.foreach_get('normal',NN)
    T=np.empty(t*3,np.int32);me.loop_triangles.foreach_get('vertices',T);L=np.empty(t*3,np.int32);me.loop_triangles.foreach_get('loops',L);uv={}
    for l in me.uv_layers:
        u=np.empty(len(me.loops)*2,np.float32);l.data.foreach_get('uv',u);uv[l.name]=u.reshape(-1,2)[L].reshape(-1,3,2)
    e.to_mesh_clear();return V.astype(np.float32),NN.reshape(-1,3),T.reshape(-1,3),uv
def sub(V,Q,uv,lev,limit=False):
    empty();me=bpy.data.meshes.new('m');me.from_pydata(V.tolist(),[],Q.tolist());me.uv_layers.new(name='UVMap').data.foreach_set('uv',np.asarray(uv,np.float32).reshape(-1));me.shade_smooth();o=bpy.data.objects.new('m',me);bpy.context.scene.collection.objects.link(o)
    if lev: m=o.modifiers.new('s','SUBSURF');m.levels=lev;m.uv_smooth='PRESERVE_BOUNDARIES';m.use_limit_surface=limit
    return evaluated(o)
D=np.load(A.head);M=G.load();R={}
if 'sv' in D.files: sv,sq,suv=D['sv'],D['sq'],D['suv']
else:                                                 # head without the pre-subdivided skin: one level first
    f=M.faces_of('skin');q=M.quads[f];ids=np.unique(q);rm=np.full(M.n,-1);rm[ids]=np.arange(len(ids));empty();me=bpy.data.meshes.new('m');me.from_pydata(D['v'][ids].tolist(),[],rm[q].tolist());me.uv_layers.new(name='UVMap').data.foreach_set('uv',M.quad_uvs[f].astype(np.float32).reshape(-1));o=bpy.data.objects.new('m',me);bpy.context.scene.collection.objects.link(o);m=o.modifiers.new('s','SUBSURF');m.levels=1;m.uv_smooth='PRESERVE_BOUNDARIES'
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();sv=np.array([v.co[:] for v in e.vertices]);sq=np.array([p.vertices[:] for p in e.polygons]);suv=np.array([d.uv[:] for d in e.uv_layers[0].data]).reshape(-1,4,2)
us=np.unique(sq);rm=np.full(len(sv),-1);rm[us]=np.arange(len(us));sv=sv[us];sq=rm[sq]
V,NN,T,uv=sub(sv,sq,suv,1,True);n0=len(sv);print('skin',n0,len(V),'first vertices move by mm',1e3*np.abs(V[:n0]-sv).max(0))
R.update(s0_v=V[:n0],s0_n=NN[:n0],s0_q=sq.astype(np.int32),s0_uv=suv.astype(np.float32),s1_v=V,s1_n=NN,s1_t=T,s1_uv=uv['UVMap'])
for s in ('left_eye','right_eye'):
    pu=D['v'][M.mask(s,'eye_interiors','pupils')].mean(0);R[s+'_c']=pu;loc=D['v']-[pu[0],0,pu[2]];pl=np.stack([loc[:,0]/.034+.5,loc[:,2]/.034+.5],1)
    for g in ('eye_interiors','eye_exteriors'):
        q=M.quads[M.faces_of(s,g)];ids=np.unique(q);rm=np.full(M.n,-1);rm[ids]=np.arange(len(ids));V,NN,T,uv=sub(D['v'][ids],rm[q],pl[q],2);R.update({f'{s}_{g[4:7]}_v':V,f'{s}_{g[4:7]}_n':NN,f'{s}_{g[4:7]}_t':T})
        print(s,g,len(V),V.min(0).round(4),V.max(0).round(4))
np.savez(f'{out}/geom.npz',**R)
# ---- cloth: evaluated meshes, collapsed, normals taken from the dense surface --------------------------------------------
RATIO=dict(robe_panel=.17,white_panel=.10,white_band=.22,robe_band=.26,strap=.26,white_stitch=.45,robe_stitch=.45,strap_stitch=.45,cap=1.)
C={}
if A.cloth!='none':
    empty()
    with bpy.data.libraries.load(os.path.abspath(A.cloth)) as (a,b): b.objects=list(a.objects)
    obs=[o for o in b.objects if o]
    for o in obs: bpy.context.scene.collection.objects.link(o)
    for o in obs:
        if o.type!='MESH': print('skip',o.name,o.type);continue
        k=o.name.replace('cloth_','');V,NN,T,uv=evaluated(o);ratio=next((v for q,v in RATIO.items() if k.startswith(q)),min(1,25000/max(1,len(T))));ratio=min(1.,ratio*A.cloth_scale)
        me=o.data
        if o.modifiers or ratio<1:
            m=o.modifiers.new('dec','DECIMATE');m.ratio=ratio;m.use_collapse_triangulate=True
        v,n,t,u=evaluated(o)
        dd,ii=cKDTree(V).query(v,k=8);dt=np.einsum('nkc,nc->nk',NN[ii],n);j=np.where(dt>.3,dd,9.).argmin(1);n=NN[ii[np.arange(len(v)),j]]
        C[k+'|v']=v;C[k+'|n']=n;C[k+'|t']=t;ls=list(u);C[k+'|uv']=u['UVMap'] if 'UVMap' in u else (u[ls[0]] if ls else np.zeros((len(t),3,2),np.float32));C[k+'|uv2']=u['Seam'] if 'Seam' in u else C[k+'|uv']*0
        C[k+'|m']=np.array(o.data.materials[0].name if len(o.data.materials) and o.data.materials[0] else 'none');print(k,len(T),'->',len(t),str(C[k+'|m']))
np.savez(f'{out}/cloth.npz',**C)
