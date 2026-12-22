"""parts.npz -> cloth.blend (objects + packed procedural/baked materials).  bvenv/bin/python blend.py parts.npz cloth.blend"""
import bpy,bmesh,sys,numpy as np,os
D=np.load(sys.argv[1]);HERE=os.path.dirname(os.path.abspath(__file__));bpy.ops.wm.read_factory_settings(use_empty=True);ZC=-.43
class M:
    def __init__(s,name):
        s.m=bpy.data.materials.new(name);s.m.use_nodes=True;s.n=s.m.node_tree.nodes;s.l=s.m.node_tree.links;s.p=s.n['Principled BSDF'];s.out=s.n['Material Output']
    def add(s,t,_set={},**kw):
        n=s.n.new(t)
        for k,v in _set.items(): setattr(n,k,v)
        for k,v in kw.items(): s.put(n.inputs[k.replace('_',' ')],v)
        return n
    def put(s,i,v):
        if isinstance(v,bpy.types.NodeSocket): s.l.new(v,i)
        elif isinstance(v,tuple) and len(v)==3 and i.type=='RGBA': i.default_value=(*v,1)
        else: i.default_value=v
    def math(s,op,a,b=0.,c=0.,clamp=False):
        n=s.n.new('ShaderNodeMath');n.operation=op;n.use_clamp=clamp
        for i,x in enumerate((a,b,c)): s.put(n.inputs[i],x)
        return n.outputs[0]
    def uv(s,name='UVMap'): return s.add('ShaderNodeUVMap',dict(uv_map=name)).outputs[0]
    def noise(s,vec,scale,detail=3.,rough=.5,stretch=None,dist=0.):
        if stretch: vec=s.add('ShaderNodeMapping',Vector=vec,Scale=stretch).outputs[0]
        return s.add('ShaderNodeTexNoise',Vector=vec,Scale=scale,Detail=detail,Roughness=rough,Distortion=dist).outputs[0]
    def rng(s,x,a,b,c,d,smooth=True):
        n=s.add('ShaderNodeMapRange',dict(interpolation_type='SMOOTHSTEP' if smooth else 'LINEAR'));
        for i,q in enumerate((x,a,b,c,d)): s.put(n.inputs[i],q)
        return n.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        n=s.add('ShaderNodeMix',dict(data_type='RGBA',blend_type=mode));s.put(n.inputs[0],f);s.put(n.inputs[6],a);s.put(n.inputs[7],b);return n.outputs[2]
    def img(s,f,vec,interp='Linear'):
        t=s.add('ShaderNodeTexImage',dict(interpolation=interp),Vector=vec);im=bpy.data.images.load(f,check_existing=True);im.colorspace_settings.name='Non-Color';t.image=im
        if not im.packed_file: im.pack()
        return t.outputs[0]
    def bump(s,h,dist,strength=1.,normal=None):
        n=s.add('ShaderNodeBump',Height=h,Distance=dist,Strength=strength)
        if normal is not None: s.l.new(normal,n.inputs['Normal'])
        return n.outputs[0]
def fabric(name,tex,col,tile,rough,sheen,shcol,bump,var,translucent=0.,crease=.0009,rot=0.,gapdark=.45,seams=(),hs=(1.05,.985,.90),fade=None):
    s=M(name);uv=s.uv();d=s.uv('Seam');mp=s.add('ShaderNodeMapping',Vector=uv);mp.inputs['Scale'].default_value=(1/tile,1/tile,1);mp.inputs['Rotation'].default_value=(0,0,rot)
    wob=s.noise(uv,38.,2.);wv=s.add('ShaderNodeVectorMath',dict(operation='SCALE'),Vector=s.add('ShaderNodeVectorMath',dict(operation='SUBTRACT')).outputs[0]);    # yarns drift a little
    nn=s.add('ShaderNodeTexNoise',Vector=uv,Scale=30.,Detail=1.);sb=s.add('ShaderNodeVectorMath',dict(operation='SUBTRACT'));s.l.new(nn.outputs[1],sb.inputs[0]);sb.inputs[1].default_value=(.5,.5,.5);sc=s.add('ShaderNodeVectorMath',dict(operation='SCALE'));s.l.new(sb.outputs[0],sc.inputs[0]);sc.inputs['Scale'].default_value=.045;ad=s.add('ShaderNodeVectorMath',dict(operation='ADD'));s.l.new(mp.outputs[0],ad.inputs[0]);s.l.new(sc.outputs[0],ad.inputs[1]);vec=ad.outputs[0]
    h=s.img(f'{HERE}/tex/{tex}_h.png',vec);t=s.img(f'{HERE}/tex/{tex}_t.png',vec)
    big=s.noise(uv,9.,4.,.55);mid=s.noise(uv,42.,4.,.6);warp=s.noise(uv,1.,2.5,.6,(760.,22.,1.));weft=s.noise(uv,1.,2.5,.6,(26.,760.,1.))
    k=s.math('MULTIPLY',s.rng(t,.05,.75,1-gapdark,1+gapdark*.55,False),s.math('MULTIPLY',s.rng(big,.25,.75,1-var,1+var),s.math('MULTIPLY',s.rng(mid,.25,.75,1-var*.6,1+var*.6),s.math('MULTIPLY',s.rng(warp,.2,.8,1-var*.38,1+var*.38),s.rng(weft,.2,.8,1-var*.38,1+var*.38)))))
    sp=s.add('ShaderNodeSeparateXYZ',Vector=d);
    c=s.add('ShaderNodeVectorMath',dict(operation='SCALE'));c.inputs[0].default_value=col;s.l.new(k,c.inputs['Scale']);hue=s.mix(s.rng(s.noise(uv,17.,3.),.35,.7,0.,1.),c.outputs[0],hs,'MULTIPLY')
    if fade:                                      # worn fold edge of the collar band: (band width, reach, factor rgb)
        w_,rc,fc=fade;hue=s.mix(s.math('MULTIPLY',s.rng(sp.outputs[0],w_-rc,w_-.0004,0.,1.),s.rng(s.noise(uv,55.,4.,.65),.36,.62,.15,1.)),hue,fc,'MULTIPLY')
    s.put(s.p.inputs['Base Color'],hue);s.put(s.p.inputs['Roughness'],s.rng(big,.3,.7,rough-.05,rough+.05));s.p.inputs['Specular IOR Level'].default_value=.22;s.p.inputs['Sheen Weight'].default_value=sheen;s.p.inputs['Sheen Roughness'].default_value=.38;s.p.inputs['Sheen Tint'].default_value=(*shcol,1)
    # creases of worn cloth: ridged noise, two scales; then the weave itself
    r1=s.math('ABSOLUTE',s.math('SUBTRACT',s.noise(uv,11.,2.5,.45,None,.6),.5));r2=s.math('ABSOLUTE',s.math('SUBTRACT',s.noise(uv,31.,2.,.5,None,.9),.5));cr=s.math('MULTIPLY',s.rng(s.noise(uv,7.,2.),.48,.68,.12,1.),s.math('ADD',s.math('POWER',s.math('SUBTRACT',1.,s.math('MULTIPLY',r1,2.)),4.),s.math('MULTIPLY',s.math('POWER',s.math('SUBTRACT',1.,s.math('MULTIPLY',r2,2.)),4.),.35)))
    gr=None;su=s.add('ShaderNodeSeparateXYZ',Vector=uv);
    for x0,back in seams:                         # flat felled construction seams: groove, two soft ridges, puckers
        dx=s.math('SUBTRACT',s.math('ABSOLUTE',su.outputs[0]),x0);ad_=s.math('ABSOLUTE',dx);g1_=s.math('MULTIPLY',s.rng(ad_,0.,.0012,1.,0.),-1.);rd=s.math('MULTIPLY',s.rng(s.math('ABSOLUTE',s.math('SUBTRACT',ad_,.0035)),0.,.0035,1.,0.),.55)
        pk=s.math('MULTIPLY',s.math('SUBTRACT',s.noise(uv,1.,2.,.5,(18.,170.,1.)),.5),s.rng(ad_,.0,.013,2.6,0.));q=s.math('ADD',g1_,s.math('ADD',rd,pk))
        if back: q=s.math('MULTIPLY',q,s.rng(su.outputs[1],-.03,-.05,0.,1.))
        gr=q if gr is None else s.math('ADD',gr,q)
    b=s.bump(cr,crease,1.)
    if gr is not None: b=s.bump(gr,.0009,1.,b)
    b=s.bump(s.noise(uv,90.,3.,.55),crease*.35,1.,b);b=s.bump(h,bump,1.,b);s.l.new(b,s.p.inputs['Normal'])
    if translucent:
        tr=s.add('ShaderNodeBsdfTranslucent');s.l.new(hue,tr.inputs[0]);mx=s.add('ShaderNodeMixShader');mx.inputs[0].default_value=translucent;s.l.new(s.p.outputs[0],mx.inputs[1]);s.l.new(tr.outputs[0],mx.inputs[2]);s.l.new(mx.outputs[0],s.out.inputs[0])
    return s.m
def thread(name,col,rough=.7):
    s=M(name);uv=s.uv();w=s.add('ShaderNodeTexWave',dict(bands_direction='DIAGONAL'),Vector=uv,Scale=1.2);s.p.inputs['Base Color'].default_value=(*col,1);s.p.inputs['Roughness'].default_value=rough;s.p.inputs['Sheen Weight'].default_value=.3;s.p.inputs['Specular IOR Level'].default_value=.3;s.l.new(s.bump(w.outputs[1],.0001),s.p.inputs['Normal']);return s.m
def leather():
    s=M('SEOLO_leather');uv=s.uv();sp=s.add('ShaderNodeSeparateXYZ',Vector=uv);u,v=sp.outputs[0],sp.outputs[1];sd=s.add('ShaderNodeSeparateXYZ',Vector=s.uv('Seam'));edge=sd.outputs[0]                 # 1 at the edges
    big=s.noise(uv,26.,5.,.6);fine=s.noise(uv,260.,4.,.6);vo=s.add('ShaderNodeTexVoronoi',dict(feature='DISTANCE_TO_EDGE'),Vector=uv,Scale=900.);vo2=s.add('ShaderNodeTexVoronoi',dict(feature='DISTANCE_TO_EDGE'),Vector=uv,Scale=430.)
    grain=s.math('ADD',s.math('MULTIPLY',s.rng(vo.outputs[0],0.,.22,0.,1.),.5),s.math('MULTIPLY',s.rng(vo2.outputs[0],0.,.18,0.,1.),.5))
    crk=s.noise(uv,1.,4.,.6,(300.,45.,1.),.5);ck=s.math('POWER',s.math('SUBTRACT',1.,s.math('ABSOLUTE',s.math('MULTIPLY',s.math('SUBTRACT',crk,.5),2.))),14.)       # flex creases across the strap
    scr=s.noise(uv,1.,3.,.6,(40.,900.,1.),.4);sc=s.rng(scr,.66,.74,0.,1.)
    wear=s.math('ADD',s.math('MULTIPLY',edge,s.rng(big,.35,.65,.25,1.)),s.math('MULTIPLY',s.rng(big,.55,.75,0.,1.),.30),clamp=True)
    base=s.mix(s.rng(big,.3,.7,0.,1.),(.050,.0215,.0115),(.108,.048,.026));base=s.mix(wear,base,(.215,.112,.064));base=s.mix(s.math('MULTIPLY',ck,.28),base,(.022,.010,.006));base=s.mix(s.math('MULTIPLY',sc,.35),base,(.24,.14,.085));base=s.mix(s.math('MULTIPLY',s.math('SUBTRACT',1.,grain),.35),base,(.030,.013,.008))
    s.put(s.p.inputs['Base Color'],base);s.put(s.p.inputs['Roughness'],s.math('ADD',s.rng(big,.3,.7,.42,.60),s.math('ADD',s.math('MULTIPLY',wear,.12),s.math('MULTIPLY',s.math('SUBTRACT',fine,.5),.25))));s.p.inputs['Specular IOR Level'].default_value=.45;s.p.inputs['Coat Weight'].default_value=.08;s.p.inputs['Coat Roughness'].default_value=.35
    b=s.bump(big,.0010);b=s.bump(ck,-.00022,1.,b);b=s.bump(grain,.00011,.8,b);b=s.bump(fine,.00012,.7,b);s.l.new(b,s.p.inputs['Normal']);return s.m
def plain(name,col,rough):
    s=M(name);s.p.inputs['Base Color'].default_value=(*col,1);s.p.inputs['Roughness'].default_value=rough;s.p.inputs['Specular IOR Level'].default_value=.2;tc=s.add('ShaderNodeTexCoord');s.l.new(s.bump(s.noise(tc.outputs['Object'],60.,5.),.001),s.p.inputs['Normal']);return s.m
MAT=dict(green=lambda:fabric('SEOLO_robe_green','green',(.052,.063,.045),.0768,.84,.28,(.74,.76,.70),.00020,.08,0.,.0013,gapdark=.36,seams=((0.,True),(.295,False))),green_band=lambda:fabric('SEOLO_robe_green_band','green',(.052,.063,.045),.0768,.84,.28,(.74,.76,.70),.00020,.08,0.,.0013,gapdark=.36,fade=(.045,.0045,(1.65,1.60,1.55))),white=lambda:fabric('SEOLO_ramie_white','white',(.74,.70,.62),.0728,.80,.12,(1,.97,.92),.00016,.045,.14,.0005,gapdark=.22,hs=(1.015,.997,.965),fade=(.060,.016,(.93,.885,.80))),
  thread_white=lambda:thread('SEOLO_thread_white',(.62,.57,.47)),thread_green=lambda:thread('SEOLO_thread_green',(.040,.062,.044)),thread_leather=lambda:thread('SEOLO_thread_leather',(.30,.21,.12),.6),leather=leather,cap=lambda:plain('SEOLO_bust_base',(.012,.010,.009),.8))
C={}
for name in sorted({k.split('|')[0] for k in D.files}):
    g=lambda k:D[f'{name}|{k}'];V,Q,T=g('v'),g('q'),g('t');mat,th,sub=g('i');th=float(th);sub=int(sub)
    me=bpy.data.meshes.new('cloth_'+name);me.from_pydata(V.tolist(),[],Q.tolist()+T.tolist());C.setdefault(mat,None) or C.__setitem__(mat,MAT[mat]());me.materials.append(C[mat]);li=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',li)
    for ln,k in (('UVMap','uv'),('Seam','uv2')):
        l=me.uv_layers.new(name=ln);u=g(k);u=u if len(u)==len(li) else u[li];l.data.foreach_set('uv',u.astype(np.float32).ravel())
    me.uv_layers.active_index=0;o=bpy.data.objects.new('cloth_'+name,me);bpy.context.scene.collection.objects.link(o)
    if sub: m=o.modifiers.new('sub','SUBSURF');m.levels=m.render_levels=sub;m.uv_smooth='PRESERVE_BOUNDARIES';m.boundary_smooth='PRESERVE_CORNERS' 
    if (sub or th or name.startswith(('robe','white','strap'))) and name!='white_inner':
        dg=bpy.context.evaluated_depsgraph_get();me2=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=me2;bm=bmesh.new();bm.from_mesh(me2)
        if name!='cap':
            r=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,ZC),plane_no=(0,0,1),clear_inner=True,dist=1e-6)
            if not th:                                  # closed bodies get a flat cut face
                eb=[e for e in bm.edges if e.is_boundary and all(abs(v.co.z-ZC)<1e-5 for v in e.verts)]
                if eb: bmesh.ops.holes_fill(bm,edges=eb,sides=0)
        bm.to_mesh(me2);bm.free();me2.name='cloth_'+name
        if th:
            m=o.modifiers.new('thickness','SOLIDIFY');m.thickness=th;m.offset=0;m.use_rim=True;m.use_even_offset=False
            dg=bpy.context.evaluated_depsgraph_get();me3=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=me3;me3.name='cloth_'+name
    if name=='white_inner':                        # clean straight top edge, hidden behind the skin mesh
        bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,-.237),plane_no=(0,0,1),clear_outer=True);bm.to_mesh(o.data);bm.free()
    o.data.shade_smooth();print(name,len(o.data.vertices),len(o.data.polygons))
def fuzz(name,src,n,length,rad,col,seed):
    """loose surface fibres: only visible as a soft edge on silhouettes and folds"""
    r=np.random.default_rng(seed);P=[];Nn=[]
    for o in src:
        me=bpy.data.objects[o].data;me.calc_loop_triangles();m=len(me.loop_triangles);T=np.empty(m*3,int);me.loop_triangles.foreach_get('vertices',T);T=T.reshape(-1,3);V=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',V);V=V.reshape(-1,3);nn=np.empty(len(me.vertices)*3);me.vertices.foreach_get('normal',nn);nn=nn.reshape(-1,3);P.append(V[T]);Nn.append(nn[T])
    P=np.concatenate(P);Nn=np.concatenate(Nn);a=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)*(P[:,:,2].mean(1)>ZC+.004);k=r.choice(len(P),n,p=a/a.sum());b=r.dirichlet((1,1,1),n);x=np.einsum('nk,nkc->nc',b,P[k]);nn=np.einsum('nk,nkc->nc',b,Nn[k]);nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
    t=np.cross(nn,r.normal(size=(n,3)));t/=np.linalg.norm(t,axis=1,keepdims=True);L=length*r.gamma(4.,.25,n);s=np.linspace(0,1,5);li=r.uniform(.15,1.,n);cu=r.uniform(-.8,.8,n);B=np.cross(nn,t)
    C=x[:,None]+L[:,None,None]*(s[None,:,None]*(nn*li[:,None]+t*(1-.6*li)[:,None])[:,None]+(s**2)[None,:,None]*(B*cu[:,None]-nn*(.45*li)[:,None])[:,None]);c=bpy.data.hair_curves.new(name);c.add_curves([5]*n);c.position_data.foreach_set('vector',C.reshape(-1).astype(np.float32));at=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT');at.data.foreach_set('value',np.tile(np.array([1,1,.9,.7,.4])*rad,n).astype(np.float32))
    m=M('SEOLO_lint_'+name.split('_')[-1]);m.p.inputs['Base Color'].default_value=(*col,1);m.p.inputs['Roughness'].default_value=.6;m.p.inputs['Specular IOR Level'].default_value=.3;c.materials.append(m.m);o=bpy.data.objects.new(name,c);bpy.context.scene.collection.objects.link(o)
fuzz('cloth_lint_green',['cloth_robe_panel','cloth_robe_band'],60000,.0011,.0000085,(.10,.125,.095),1);fuzz('cloth_lint_white',['cloth_white_band'],14000,.0009,.000007,(.80,.77,.70),2)
for m in list(bpy.data.meshes):
    if not m.users: bpy.data.meshes.remove(m)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(sys.argv[2]),compress=True)
