"""Assemble Seolo in Blender from the numeric sources (head npz, hair npz, face hair npz, textures) and render or save.
bvenv/bin/python seolo.py cfg.json   cfg: head,hair,face,tex:{albedo,rough,bump,eye},out,views,lights,res:[w,h],spp,save,height,center,nohair,clay"""
import sys,json,os,math,bpy,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import rig,gnmlib as G
from mathutils import Matrix
C=json.load(open(sys.argv[1]));
rig.reset();M=G.load();D=np.load(C['head']);V=D['v'];sc=bpy.context.scene
def link(o,col='Seolo'):
    c=bpy.data.collections.get(col)
    if not c: c=bpy.data.collections.new(col);sc.collection.children.link(c)
    c.objects.link(o);return o
def mesh(name,rows,mat,levels,uv=True,V=V,planar=None,render=None):
    q=M.quads[rows];ids=np.unique(q);rm=np.full(M.n,-1);rm[ids]=np.arange(len(ids));me=bpy.data.meshes.new(name);me.from_pydata(V[ids].tolist(),[],rm[q].tolist())
    if uv:
        l=me.uv_layers.new(name='UVMap');u=M.quad_uvs[rows].reshape(-1,2) if planar is None else planar[q].reshape(-1,2);l.data.foreach_set('uv',u.astype(np.float32).reshape(-1))
    me.shade_smooth();me.materials.append(mat);o=link(bpy.data.objects.new(name,me))
    if levels: m=o.modifiers.new('subdivision','SUBSURF');m.levels=1;m.render_levels=levels;m.uv_smooth='PRESERVE_BOUNDARIES'
    return o
class Mat:
    def __init__(s,name):
        s.m=bpy.data.materials.new(name);s.m.use_nodes=True;s.n=s.m.node_tree.nodes;s.l=s.m.node_tree.links;s.n.clear();s.out=s.n.new('ShaderNodeOutputMaterial')
    def add(s,t,**kw):
        n=s.n.new(t)
        for k,v in kw.items():
            if k.startswith('_'): setattr(n,k[1:],v)
            else:
                i=n.inputs[k.replace('__',' ')]
                if isinstance(v,bpy.types.NodeSocket): s.l.new(v,i)
                else: i.default_value=v
        return n
    def math(s,op,a,b=0.,c=0.):
        n=s.n.new('ShaderNodeMath');n.operation=op
        for i,x in enumerate((a,b,c)):
            if isinstance(x,bpy.types.NodeSocket): s.l.new(x,n.inputs[i])
            else: n.inputs[i].default_value=x
        return n.outputs[0]
    def img(s,p,cs='sRGB',uv=None):
        t=s.n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(p);t.image.colorspace_settings.name=cs;t.interpolation='Cubic'
        if uv: s.l.new(uv,t.inputs[0])
        return t
def skin():
    T=C.get('tex',{});s=Mat('SEOLO_skin');b=s.add('ShaderNodeBsdfPrincipled');b.subsurface_method='RANDOM_WALK_SKIN';b.distribution='MULTI_GGX'
    b.inputs['Subsurface Weight'].default_value=C.get('sss',1.);b.inputs['Subsurface Radius'].default_value=(1.,.32,.16);b.inputs['Subsurface Scale'].default_value=C.get('sssscale',.0030);b.inputs['Subsurface IOR'].default_value=1.4;b.inputs['Subsurface Anisotropy'].default_value=.8
    b.inputs['IOR'].default_value=1.42;b.inputs['Specular IOR Level'].default_value=.5
    if 'albedo' in T: s.l.new(s.img(T['albedo']).outputs[0],b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value=(.50,.30,.205,1)
    if 'rough' in T: s.l.new(s.img(T['rough'],'Non-Color').outputs[0],b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value=.46
    b.inputs['Coat Weight'].default_value=.07;b.inputs['Coat Roughness'].default_value=.28;b.inputs['Coat IOR'].default_value=1.4
    if 'bump' in T:
        bp=s.add('ShaderNodeBump',Height=s.img(T['bump'],'Non-Color').outputs[0]);bp.inputs['Strength'].default_value=1.;bp.inputs['Distance'].default_value=C.get('bumpmm',.6)/1000;s.l.new(bp.outputs[0],b.inputs['Normal'])
    s.l.new(b.outputs[0],s.out.inputs[0]);return s.m
def flat(name,col,rough=.5,sss=0.,**k):
    s=Mat(name);b=s.add('ShaderNodeBsdfPrincipled');b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough
    if sss: b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(1,.3,.2);b.inputs['Subsurface Scale'].default_value=.002
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    s.l.new(b.outputs[0],s.out.inputs[0]);return s.m
sk=skin()
if 'sv' in D.files:
    me=bpy.data.meshes.new('Seolo_skin');sv,sq=D['sv'],D['sq'];us=np.unique(sq);rm=np.full(len(sv),-1);rm[us]=np.arange(len(us));me.from_pydata(sv[us].tolist(),[],rm[sq].tolist());me.uv_layers.new(name='UVMap').data.foreach_set('uv',D['suv'].astype(np.float32).reshape(-1));me.shade_smooth();me.materials.append(sk);skin_o=link(bpy.data.objects.new('Seolo_skin',me));m=skin_o.modifiers.new('subdivision','SUBSURF');m.levels=0;m.render_levels=C.get('levels',2)-1;m.uv_smooth='PRESERVE_BOUNDARIES'
else: skin_o=mesh('Seolo_skin',M.faces_of('skin'),sk,C.get('levels',2))
# --- eyes: painted interior, thin refracting shell, tear line -------------------------------------------------
gz=C.get('gaze',(0,0));VE=V.copy()
for s in ('left_eye','right_eye'):
    k=M.mask(s);ex=V[M.mask(s,'eye_exteriors')];c=(ex.min(0)+ex.max(0))/2;a,e=math.radians(gz[0]),math.radians(gz[1]);R=np.array(Matrix.Rotation(a,3,'Z')@Matrix.Rotation(-e,3,'X'));VE[k]=(V[k]-c)@R.T+c
    pu=V[M.mask(s,'eye_interiors','pupils')].mean(0);loc=(V-np.array([pu[0],0,pu[2]]));pl=np.stack([loc[:,0]/.034+.5,loc[:,2]/.034+.5],1)
    # flat iris slightly dished; wider than the GNM ring (10.4 -> 11.5 mm)
    m=Mat('SEOLO_eye');b=m.add('ShaderNodeBsdfPrincipled');b.inputs['Roughness'].default_value=.45;b.inputs['Subsurface Weight'].default_value=.35;b.inputs['Subsurface Radius'].default_value=(1,.45,.3);b.inputs['Subsurface Scale'].default_value=.0012;b.inputs['Specular IOR Level'].default_value=.2
    m.l.new(m.img(C['tex']['eye']).outputs[0],b.inputs['Base Color']);m.l.new(b.outputs[0],m.out.inputs[0])
    mesh(f'Seolo_{s}',M.faces_of(s,'eye_interiors'),m.m,2,V=VE,planar=pl)
    m=Mat('SEOLO_cornea');fr=m.add('ShaderNodeFresnel',IOR=1.376);tr=m.add('ShaderNodeBsdfTransparent');rf=m.add('ShaderNodeBsdfRefraction',IOR=1.336,Roughness=0.);gl=m.add('ShaderNodeBsdfAnisotropic',Roughness=.025);lp=m.add('ShaderNodeLightPath')
    uvn=m.add('ShaderNodeUVMap');sep=m.add('ShaderNodeSeparateXYZ',Vector=uvn.outputs[0]);dx=m.math('SUBTRACT',sep.outputs[0],.5);dy=m.math('SUBTRACT',sep.outputs[1],.5);rr=m.math('MULTIPLY',m.math('SQRT',m.math('ADD',m.math('MULTIPLY',dx,dx),m.math('MULTIPLY',dy,dy))),34.)
    inside=m.add('ShaderNodeMapRange',Value=rr);inside.inputs[1].default_value=6.6;inside.inputs[2].default_value=5.6;inside.interpolation_type='SMOOTHSTEP'
    base=m.add('ShaderNodeMixShader');m.l.new(inside.outputs[0],base.inputs[0]);m.l.new(tr.outputs[0],base.inputs[1]);m.l.new(rf.outputs[0],base.inputs[2])
    nz=m.add('ShaderNodeTexNoise',Scale=420.);tc=m.add('ShaderNodeTexCoord');m.l.new(tc.outputs['Object'],nz.inputs['Vector']);bp=m.add('ShaderNodeBump',Height=nz.outputs[0]);bp.inputs['Distance'].default_value=.000003;bp.inputs['Strength'].default_value=.6;m.l.new(bp.outputs[0],gl.inputs['Normal'])
    a=m.add('ShaderNodeMixShader');m.l.new(fr.outputs[0],a.inputs[0]);m.l.new(base.outputs[0],a.inputs[1]);m.l.new(gl.outputs[0],a.inputs[2])
    f=m.add('ShaderNodeMixShader');m.l.new(m.math('MAXIMUM',lp.outputs['Is Shadow Ray'],lp.outputs['Is Diffuse Ray']),f.inputs[0]);m.l.new(a.outputs[0],f.inputs[1]);m.l.new(tr.outputs[0],f.inputs[2]);m.l.new(f.outputs[0],m.out.inputs[0])
    mesh(f'Seolo_{s}_cornea',M.faces_of(s,'eye_exteriors'),m.m,2,V=VE,planar=pl)
mesh('Seolo_teeth',np.concatenate([M.faces_of('upper_teeth_and_gums'),M.faces_of('lower_teeth_and_gums')]),flat('SEOLO_teeth',(.72,.62,.48),.25,.4),1);mesh('Seolo_tongue',M.faces_of('tongue'),flat('SEOLO_tongue',(.45,.13,.11),.35,.5),1)
if 'duct_v' in D.files:
    me=bpy.data.meshes.new('Seolo_ducts');me.from_pydata(D['duct_v'].tolist(),[],D['duct_q'].tolist());me.shade_smooth();me.materials.append(flat('SEOLO_duct',(.42,.13,.095),.16,.6));o=link(bpy.data.objects.new('Seolo_ducts',me));o.modifiers.new('subdivision','SUBSURF').render_levels=1
# --- strands ---------------------------------------------------------------------------------------------------
def hairmat(name,mel=.88,red=.28,rough=.30,radial=.42,rnd=.16,col=None):
    m=Mat(name);h=m.n.new('ShaderNodeBsdfHairPrincipled');h.model='CHIANG'
    if col: h.parametrization='COLOR';h.inputs['Color'].default_value=(*col,1)
    else: h.parametrization='MELANIN';h.inputs['Melanin'].default_value=mel;h.inputs['Melanin Redness'].default_value=red;h.inputs['Random Color'].default_value=rnd
    h.inputs['Roughness'].default_value=rough;h.inputs['Radial Roughness'].default_value=radial;h.inputs['Random Roughness'].default_value=.2
    i=m.n.new('ShaderNodeHairInfo');m.l.new(i.outputs['Random'],h.inputs['Random']);m.l.new(h.outputs[0],m.out.inputs[0]);return m.m
def curves(name,P,R,mat,col='Seolo_hair'):
    S,K,_=P.shape;c=bpy.data.hair_curves.new(name);c.add_curves([K]*S);c.position_data.foreach_set('vector',P.reshape(-1).astype(np.float32));a=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT');a.data.foreach_set('value',R.reshape(-1).astype(np.float32));c.materials.append(mat);return link(bpy.data.objects.new(name,c),col)
if not C.get('nohair'):
    H=np.load(C['hair']);import hairmat as HA;hm=HA.hairmat('SEOLO_hair',**C.get('hairmat',{}))
    for k in H.files:
        if k.endswith('_p'): curves('hair_'+k[:-2],H[k],H[k[:-2]+'_r'],hm)
if C.get('face'):
    H=np.load(C['face']);bm=HA.hairmat('SEOLO_brow',rough=.32,radial=.5,dark=.75) if not C.get('nohair') else hairmat('SEOLO_brow',.95,.15,.38,.5);lm=hairmat('SEOLO_lash',col=(.004,.0035,.0035),rough=.35,radial=.5);vm=hairmat('SEOLO_vellus',.12,.4,.4,.5)
    for k in H.files:
        if k.endswith('_p') and k[:-2] not in C.get('skip',[]): curves('face_'+k[:-2],H[k],H[k[:-2]+'_r'],vm if k.startswith('vellus') else lm if k.startswith('lash') else bm,'Seolo_facehair')
if C.get('cloth'):
    n=set(bpy.data.objects)
    with bpy.data.libraries.load(C['cloth']) as (a,b): b.objects=list(a.objects)
    for o in b.objects: link(o,'Seolo_cloth')
s=rig.engine(*C.get('res',[720,900]),C.get('spp',48),C.get('threads',0));sc.cycles_curves.shape='RIBBONS' if C.get('ribbon',1) else 'THICK'
if C.get('save'): rig.lights('studio');rig.camera('front');bpy.ops.wm.save_as_mainfile(filepath=C['save'],compress=True);bpy.ops.file.make_paths_relative();bpy.ops.wm.save_mainfile(compress=True)
for li in C.get('lights',['studio']):
    rig.lights(li);bpy.context.view_layer.material_override=None
    if li=='clay':
        rig.clay()
        for o in bpy.data.collections['Seolo_facehair'].objects if 'Seolo_facehair' in bpy.data.collections else []: o.hide_render=True
        for o in bpy.data.objects:
            if o.name.endswith('_cornea'): o.hide_render=True
    for v in C.get('views',['front']): rig.camera(v,C.get('height',.36),C.get('center',(0,.02,-.030)));rig.shoot(f"{C['out']}_{li}_{str(v).replace(':','_')}.jpg")

if C.get('spin'):   # turntable: n frames from the front, camera slightly above the eyes; frames already on disk are kept
    import re
    n=C['spin'];sc.render.use_persistent_data=True;rig.lights(C['lights'][0])
    piv=bpy.data.objects.new('turn',None);sc.collection.objects.link(piv)      # the head turns before a fixed camera and fixed lights
    for o in bpy.data.objects:
        if o.type=='LIGHT': o.parent=piv
    for i in range(*C.get('range',[0,n])):
        f=f"{C['out']}_{i:03d}.jpg"
        if not os.path.exists(f): piv.rotation_euler=(0,0,math.radians(360*i/n));rig.camera(f"{360*i/n:.3f}:{C.get('el',3)}",C.get('height',.42),C.get('center',(0,.035,-.03)));rig.shoot(f)
