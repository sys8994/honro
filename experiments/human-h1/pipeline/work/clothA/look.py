"""bvenv python look.py head.npz cloth.blend out views res spp [height] [cz] [light] : head mesh + clothing with the common rig"""
import sys,bpy,numpy as np;sys.path.insert(0,'/home/user/human/src');import rig
head,cl,out,vs,res,spp=sys.argv[1:7];kw=dict(a.split('=') for a in sys.argv[7:]);rig.reset()
D=np.load(head);me=bpy.data.meshes.new('h');me.from_pydata(D['v'].tolist(),[],D['tris'].tolist());me.shade_smooth();o=bpy.data.objects.new('head',me);bpy.context.scene.collection.objects.link(o);m=o.modifiers.new('s','SUBSURF');m.render_levels=1
m=bpy.data.materials.new('s');m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(.46,.275,.19,1);p.inputs['Roughness'].default_value=.48;me.materials.append(m)
rig.load(cl);s=rig.engine(int(int(res)*float(kw.get('asp',.8))),int(res),int(spp),3)
for li in kw.get('light','studio').split(','):
    rig.lights(li);bpy.context.view_layer.material_override=None
    if li=='clay': rig.clay()
    for v in vs.split(','): rig.camera(v,height=float(kw.get('height',.5)),center=(float(kw.get('cx',0)),float(kw.get('cy',.03)),float(kw.get('cz',-.08))),lens=float(kw.get('lens',85)));rig.shoot(f'{out}_{li}_{v.replace(":","_")}.jpg')
