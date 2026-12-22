"""ICT vertices (npz 'verts', ICT vertex order, metres, Y up) -> Blender file in the common convention.
/home/user/bvenv/bin/python build.py in.npz H02 : writes H02.blend, H02.glb and H02_verts.npz (rig space, ICT vertex order)"""
import sys,bpy,numpy as np,os
sys.path[:0]=['/home/user/human/work/ict','/home/user/human/src'];import ictlib as I,rig
W='/home/user/human/work/ict/';src,name=sys.argv[1:3];rig.reset();m=I.load();v=np.load(src)['verts'];sc=bpy.context.scene
def pupil(s):
    a,b=I.IRIS[s];q=v[a:b];c=(q.min(0)+q.max(0))/2;k=(np.hypot(q[:,0]-c[0],q[:,1]-c[1])<.0016)&(q[:,2]>c[2]+.006);return np.r_[c[:2],q[k,2].max()]
pL,pR=pupil('L'),pupil('R');o=(pL+pR)/2;print('pupils mm',(pL*1000).round(2),(pR*1000).round(2),'distance',round((pL-pR)[0]*1000,2));rg=lambda a:np.stack([a[:,0]-o[0],-(a[:,2]-o[2]),a[:,1]-o[1]],1);V=rg(v)
np.savez(W+name+'_verts.npz',verts=V,origin=o,faces=m.F)
col=bpy.data.collections.new(name);sc.collection.children.link(col)
class Mat:
    def __init__(s,n):
        s.m=bpy.data.materials.new(n);s.m.use_nodes=True;s.n=s.m.node_tree.nodes;s.l=s.m.node_tree.links;s.n.clear();s.out=s.n.new('ShaderNodeOutputMaterial')
    def add(s,t,**kw):
        n=s.n.new(t)
        for k,x in kw.items():
            i=n.inputs[k.replace('__',' ')]
            if isinstance(x,bpy.types.NodeSocket): s.l.new(x,i)
            else: i.default_value=x
        return n
    def math(s,op,a,b=0.):
        n=s.n.new('ShaderNodeMath');n.operation=op
        for i,x in enumerate((a,b)):
            if isinstance(x,bpy.types.NodeSocket): s.l.new(x,n.inputs[i])
            else: n.inputs[i].default_value=x
        return n.outputs[0]
def flat(n,c,rough,sss=0.,scale=.003,radius=(1.,.32,.16),coat=0.):
    s=Mat(n);b=s.add('ShaderNodeBsdfPrincipled');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough;b.inputs['IOR'].default_value=1.42
    if sss: b.subsurface_method='RANDOM_WALK_SKIN';b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=radius;b.inputs['Subsurface Scale'].default_value=scale;b.inputs['Subsurface IOR'].default_value=1.4;b.inputs['Subsurface Anisotropy'].default_value=.8
    if coat: b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.28;b.inputs['Coat IOR'].default_value=1.4
    s.l.new(b.outputs[0],s.out.inputs[0]);return s.m
def mesh(n,rows,mat,lev=0,hide=False,planar=None):
    F=m.F[rows];T=m.T[rows];ids=np.unique(F[F>=0]);rm=np.full(m.n,-1);rm[ids]=np.arange(len(ids));me=bpy.data.meshes.new(n);me.from_pydata(V[ids].tolist(),[],[[int(rm[i]) for i in f if i>=0] for f in F])
    uv=np.concatenate([m.vt[t[t>=0]] for t in T]) if planar is None else np.concatenate([planar[f[f>=0]] for f in F]);me.uv_layers.new(name='UVMap').data.foreach_set('uv',uv.astype(np.float32).ravel());me.shade_smooth();me.materials.append(mat);ob=bpy.data.objects.new(n,me);col.objects.link(ob);ob.hide_render=hide;ob.hide_viewport=hide
    if lev: d=ob.modifiers.new('subdivision','SUBSURF');d.levels=1;d.render_levels=lev;d.uv_smooth='PRESERVE_BOUNDARIES'
    return ob
P=lambda *n:np.where(I.part_faces(m.F,*n))[0]
skin=flat('H02_skin',(.50,.30,.205),.46,1.,coat=.12);obs=[mesh('H02_skin',P('face','head','mouth','sockL','sockR'),skin,2)]
eyetex='/home/user/human/work/tex/eye.png'
for s in 'LR':
    pu=rg((pL if s=='L' else pR)[None])[0];pl=np.stack([(V[:,0]-pu[0])/.034+.5,(V[:,2]-pu[2])/.034+.5],1);k=P('eye'+s);iris=k[m.F[k,0]>=I.IRIS[s][0]];shell=k[m.F[k,0]<I.IRIS[s][0]]
    e=Mat('H02_eye');b=e.add('ShaderNodeBsdfPrincipled');b.inputs['Roughness'].default_value=.45;b.inputs['Subsurface Weight'].default_value=.35;b.inputs['Subsurface Radius'].default_value=(1,.45,.3);b.inputs['Subsurface Scale'].default_value=.0012;b.inputs['Specular IOR Level'].default_value=.2
    t=e.n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(eyetex,check_existing=True);t.interpolation='Cubic';e.l.new(t.outputs[0],b.inputs['Base Color']);e.l.new(b.outputs[0],e.out.inputs[0]);obs.append(mesh('H02_eye_'+s,iris,e.m,1,planar=pl))
    c=Mat('H02_cornea');fr=c.add('ShaderNodeFresnel',IOR=1.376);tr=c.add('ShaderNodeBsdfTransparent');gl=c.add('ShaderNodeBsdfAnisotropic',Roughness=.03);lp=c.add('ShaderNodeLightPath');a=c.add('ShaderNodeMixShader');c.l.new(fr.outputs[0],a.inputs[0]);c.l.new(tr.outputs[0],a.inputs[1]);c.l.new(gl.outputs[0],a.inputs[2])
    f=c.add('ShaderNodeMixShader');c.l.new(c.math('MAXIMUM',lp.outputs['Is Shadow Ray'],lp.outputs['Is Diffuse Ray']),f.inputs[0]);c.l.new(a.outputs[0],f.inputs[1]);c.l.new(tr.outputs[0],f.inputs[2]);c.l.new(f.outputs[0],c.out.inputs[0]);mesh('H02_cornea_'+s,shell,c.m,1,planar=pl)
obs.append(mesh('H02_teeth',P('teeth'),flat('H02_teeth',(.72,.62,.48),.25,.4,.002),1));obs.append(mesh('H02_gums_tongue',P('gums'),flat('H02_gums',(.45,.13,.11),.35,.5,.002),1))
h=flat('H02_helper',(.1,.08,.07),.5)
for n in('lac','blend','occ','lash'):
    for s in 'LR': mesh(f'H02_helper_{n}_{s}',P(n+s),h,0,hide=True)
# evaluated (subdivided) copy for the numpy previews
vs=[];fs=[];k0=0
for ob in obs[:3]:
    for d in ob.modifiers: d.levels=2
    bpy.context.view_layer.update();me=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();me.calc_loop_triangles();q=np.zeros(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',q);t=np.zeros(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('vertices',t);vs.append(q.reshape(-1,3));fs.append(t.reshape(-1,3)+k0);k0+=len(vs[-1])
    for d in ob.modifiers: d.levels=1
np.savez(W+name+'_sub.npz',V=np.concatenate(vs),F=np.concatenate(fs))
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=W+name+'.blend',compress=True)
bpy.ops.object.select_all(action='DESELECT')
for ob in obs: ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=W+name+'.glb',use_selection=True,export_apply=False,export_yup=True);print({ob.name:len(ob.data.vertices) for ob in obs});print('bbox m',V[:14062].min(0).round(4),V[:14062].max(0).round(4))
