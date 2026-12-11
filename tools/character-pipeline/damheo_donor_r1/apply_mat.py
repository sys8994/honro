import os as _os
SCR=_os.environ.get('SCRATCH','/tmp/damheo-donor'); DON=_os.environ.get('DONOR_DIR','/tmp/donor'); REPO=_os.environ.get('HONRO_REPO','.')
import bpy, sys
args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=args[0])
o=bpy.data.objects['Head | donor east asian']; me=o.data
for l in list(me.uv_layers):
    if l.name!='AgedUV': me.uv_layers.remove(l)
me.uv_layers['AgedUV'].active=True; me.uv_layers['AgedUV'].active_render=True
def img(p,name,nc=False):
    im=bpy.data.images.get(name)
    if im: bpy.data.images.remove(im)
    im=bpy.data.images.load(p); im.name=name
    if nc: im.colorspace_settings.name='Non-Color'
    im.pack(); return im
D=img(SCR+'/aged_diffuse.png','Damheo aged skin | base colour')
N=img(SCR+'/aged_normal.png','Damheo aged skin | normal',True)
R=img(SCR+'/aged_orm.png','Damheo aged skin | orm',True)
m=bpy.data.materials.new('Damheo | aged head skin'); 
nt=m.node_tree; nt.nodes.clear()
out=nt.nodes.new('ShaderNodeOutputMaterial'); b=nt.nodes.new('ShaderNodeBsdfPrincipled')
td=nt.nodes.new('ShaderNodeTexImage'); td.image=D
tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=N
tr=nt.nodes.new('ShaderNodeTexImage'); tr.image=R
nm=nt.nodes.new('ShaderNodeNormalMap'); nm.uv_map='AgedUV'
sp=nt.nodes.new('ShaderNodeSeparateColor')
L=nt.links.new
L(td.outputs['Color'],b.inputs['Base Color']); L(tn.outputs['Color'],nm.inputs['Color']); L(nm.outputs['Normal'],b.inputs['Normal'])
L(tr.outputs['Color'],sp.inputs['Color']); L(sp.outputs['Green'],b.inputs['Roughness'])
b.inputs['Metallic'].default_value=0.0
try:
    b.inputs['Subsurface Weight'].default_value=0.0
except Exception: pass
L(b.outputs['BSDF'],out.inputs['Surface'])
me.materials.clear(); me.materials.append(m)
bpy.ops.wm.save_as_mainfile(filepath=args[1])
