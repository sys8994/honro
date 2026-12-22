"""look render: bvenv/bin/python look.py head.npz hair.npz out views res spp [key=value]; view 'photo' is the calibrated photo34 camera"""
import sys,bpy,math,numpy as np;sys.path[:0]=['/home/user/human/src','/home/user/human/work/hairB'];sys.argv,A=sys.argv[:1],sys.argv[1:];import rig
from mathutils import Matrix
head,hair,out,vs,res,spp=A[:6];kw=dict(a.split('=') for a in A[6:]);res=int(res);rig.reset()
D=np.load(head);V=D['v'];sk=np.zeros(len(V),bool);sk[D['skin']]=1;F=D['tris'];F=F if kw.get('all') else F
me=bpy.data.meshes.new('h');me.from_pydata(V.tolist(),[],F.tolist());me.shade_smooth();o=bpy.data.objects.new('head',me);bpy.context.scene.collection.objects.link(o)
m=bpy.data.materials.new('s');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.50,.31,.215,1);b.inputs['Roughness'].default_value=.5;me.materials.append(m)
from hairmat import hairmat
def curves(name,P,R,mat):
    S,K,_=P.shape;c=bpy.data.hair_curves.new(name);c.add_curves([K]*S);c.position_data.foreach_set('vector',P.reshape(-1).astype(np.float32));a=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT');a.data.foreach_set('value',R.reshape(-1).astype(np.float32));c.materials.append(mat);o=bpy.data.objects.new(name,c);bpy.context.scene.collection.objects.link(o)
import os
sp_=hair[:-4]+'_scalp.npz'
if os.path.exists(sp_):   # darker scalp below the hair
    w=np.load(sp_)['scalp'];a=me.attributes.new('scalp','FLOAT','POINT');a.data.foreach_set('value',w);t=m.node_tree;at=t.nodes.new('ShaderNodeAttribute');at.attribute_name='scalp';mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA';t.links.new(at.outputs['Fac'],mx.inputs[0]);mx.inputs[6].default_value=(.50,.31,.215,1);mx.inputs[7].default_value=(.10,.075,.065,1);t.links.new(mx.outputs[2],b.inputs['Base Color'])
H=np.load(hair);hm=hairmat(**{k:float(kw[k]) for k in ('rough','radial','dark','coat','rnd','ior') if k in kw});only=kw.get('only','').split('|') if kw.get('only') else None
for k in H.files:
    if k.endswith('_p') and (not only or any(k.startswith(x) for x in only)): curves(k[:-2],H[k],H[k[:-2]+'_r'],hm)
if kw.get('cloth'):   # evaluated clothing triangles (cloth.npz) with flat colours
    Z=np.load(kw['cloth']);mc=bpy.data.meshes.new('c');mc.from_pydata(Z['v'].tolist(),[],Z['t'].tolist());mc.shade_smooth();oc=bpy.data.objects.new('cloth',mc);bpy.context.scene.collection.objects.link(oc)
    for n in Z['names']: mm=bpy.data.materials.new(str(n));mm.use_nodes=True;pb=mm.node_tree.nodes['Principled BSDF'];pb.inputs['Base Color'].default_value=(*((.55,.52,.46) if 'white' in str(n) else (.12,.06,.03) if 'strap' in str(n) else (.03,.06,.04)),1);pb.inputs['Roughness'].default_value=.8;mc.materials.append(mm)
    mc.polygons.foreach_set('material_index',Z['i'].astype(np.int32))
s=rig.engine(int(kw.get('w',res*.8)),res,int(spp));s.render.threads_mode='FIXED';s.render.threads=int(kw.get('threads',3));s.cycles_curves.shape='RIBBONS';rig.lights('studio')
if kw.get('light')=='soft':   # close to the light of photo34: large soft box above the camera, bright grey surroundings
    for o_ in [o_ for o_ in bpy.data.objects if o_.get('rig')]: bpy.data.objects.remove(o_)
    rig.world((.55,.56,.60),(.22,.22,.22),(.42,.42,.44),1.,(.36,.36,.37));rig.area('top',(-.35,-.95,1.35),1.1,26,(1,.98,.96));rig.area('fill',(1.4,-1.2,.3),1.2,6,(.95,.97,1))
if kw.get('bg'): 
    for n in bpy.context.scene.world.node_tree.nodes:
        if n.type=='BACKGROUND' and not n.inputs[0].is_linked: n.inputs[0].default_value=(*[float(kw['bg'])]*3,1)
s.view_settings.exposure=float(kw.get('exp',0))
for v in vs.split(','):
    if v=='photo':
        from lib import Photo;cam=rig.camera('front');R=Photo.Rm;M=Matrix([[*R[0]],[*(-R[1])],[*(-R[2])]]).transposed().to_4x4();M.translation=Photo.pos;cam.matrix_world=M;cam.data.sensor_fit='VERTICAL';cam.data.sensor_height=36;cam.data.lens=Photo.f/960*36
        if kw.get('crop'):
            x0,y0,x1,y1=[float(x) for x in kw['crop'].split(':')];z=960/(y1-y0);cam.data.lens*=z;s.render.resolution_x=int(res*(x1-x0)/(y1-y0));asp=(x1-x0)/(y1-y0);cam.data.shift_x=((x0+x1)/2-384)/960*z;cam.data.shift_y=-((y0+y1)/2-480)/960*z
    else: rig.camera(v,height=float(kw.get('height',.40)),center=tuple(float(x) for x in kw.get('center','0:.03:.0').split(':')))
    rig.shoot(f'{out}_{v.replace(":","_")}.jpg')
