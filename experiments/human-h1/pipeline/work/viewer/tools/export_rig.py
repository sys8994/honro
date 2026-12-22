"""Read the light setups of src/rig.py out of Blender so that baking and viewer always use the same numbers, and calibrate their units with tiny Cycles renders.
/home/user/bvenv/bin/python export_rig.py outdir [test]"""
import sys,os,json,math;sys.path.insert(0,'/home/user/human/src');import bpy,rig,numpy as np
out=sys.argv[1];R={}
for k in ('studio','clay','tavern','forest'):
    rig.reset();rig.lights(k);bpy.context.view_layer.update();n=bpy.context.scene.world.node_tree.nodes;ra=[x for x in n if x.type=='VALTORGB'][0].color_ramp;bg=[x for x in n if x.type=='BACKGROUND']
    L=[]
    for o in bpy.data.objects:
        if o.type!='LIGHT': continue
        d=o.data;m=np.array(o.matrix_world);L.append(dict(name=o.name,type=d.type,p=m[:3,3].tolist(),x=m[:3,0].tolist(),y=m[:3,1].tolist(),n=(-m[:3,2]).tolist(),size=[d.size,d.size_y if d.shape=='RECTANGLE' else d.size] if d.type=='AREA' else [d.shadow_soft_size]*2,power=d.energy,color=list(d.color)))
    R[k]=dict(exposure=bpy.context.scene.view_settings.exposure,ramp=[[e.position,list(e.color)[:3]] for e in ra.elements],strength=bg[0].inputs[1].default_value,bg=list(bg[1].inputs[0].default_value)[:3],lights=L)
json.dump(R,open(f'{out}/rig.json','w'),indent=1);print({k:[l['name'] for l in v['lights']] for k,v in R.items()})
if len(sys.argv)>2:
    # white diffuse square seen from above under a known light: pixel = E/pi
    for ty in ('AREA','POINT'):
        rig.reset();s=rig.engine(8,8,64,1);s.cycles.use_denoising=False;bpy.ops.mesh.primitive_plane_add(size=.02);m=bpy.data.materials.new('d');m.use_nodes=True;b=m.node_tree.nodes;b.clear();df=b.new('ShaderNodeBsdfDiffuse');df.inputs[0].default_value=(1,1,1,1);o=b.new('ShaderNodeOutputMaterial');m.node_tree.links.new(df.outputs[0],o.inputs[0]);bpy.context.object.data.materials.append(m)
        w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[1].default_value=0
        if ty=='AREA': rig.area('a',(0,0,1),.1,10,(1,1,1),target=(0,0,0))
        else: rig.point('p',(0,0,1),.05,10,(1,1,1))
        c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);co.location=(0,0,.5);c.type='ORTHO';c.ortho_scale=.01;bpy.context.scene.collection.objects.link(co);s.camera=co;s.render.image_settings.file_format='OPEN_EXR';p=f'{out}/t.exr';s.render.filepath=p;bpy.ops.render.render(write_still=True);im=bpy.data.images.load(p);a=np.array(im.pixels[:]);print(ty,'pixel for 10 W at 1 m',a.reshape(-1,4).mean(0));os.remove(p)
