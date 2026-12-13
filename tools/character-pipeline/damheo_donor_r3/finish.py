# Damheo donor R3 — step 3: material, hair/beard pieces, garment pass
import os, sys, math, bpy, bmesh, numpy as np, mathutils
SCR=os.environ.get('SCRATCH','/tmp/damheo-donor-r3')
bpy.ops.wm.open_mainfile(filepath=SCR+'/s1.blend')
d=bpy.data.objects['Head | donor']; me=d.data; arm=bpy.data.objects['damheo | Armature']
for l in list(me.uv_layers):
    if l.name!='AgedUV': me.uv_layers.remove(l)
me.uv_layers['AgedUV'].active=True; me.uv_layers['AgedUV'].active_render=True
def img(p,name,nc=False):
    from PIL import Image as _I
    _im=_I.open(p)
    if _im.mode!='RGBA':                       # opaque maps ship as JPEG, the strand maps (alpha) stay PNG
        p=p[:-4]+'.jpg'; _im.convert('RGB').save(p,quality=90,subsampling=0)
    im=bpy.data.images.load(p); im.name=name
    if nc: im.colorspace_settings.name='Non-Color'
    im.pack(); return im
m=bpy.data.materials.new('Damheo | aged head skin'); nt=m.node_tree; nt.nodes.clear()
out=nt.nodes.new('ShaderNodeOutputMaterial'); b=nt.nodes.new('ShaderNodeBsdfPrincipled')
td=nt.nodes.new('ShaderNodeTexImage'); td.image=img(SCR+'/aged_diffuse.png','Damheo aged skin | base colour')
tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=img(SCR+'/aged_normal.png','Damheo aged skin | normal',True)
tr=nt.nodes.new('ShaderNodeTexImage'); tr.image=img(SCR+'/aged_orm.png','Damheo aged skin | orm',True)
nm=nt.nodes.new('ShaderNodeNormalMap'); nm.uv_map='AgedUV'; sp=nt.nodes.new('ShaderNodeSeparateColor')
L=nt.links.new
L(td.outputs['Color'],b.inputs['Base Color']); L(tn.outputs['Color'],nm.inputs['Color']); L(nm.outputs['Normal'],b.inputs['Normal'])
L(tr.outputs['Color'],sp.inputs['Color']); L(sp.outputs['Green'],b.inputs['Roughness']); b.inputs['Metallic'].default_value=0.0
L(b.outputs['BSDF'],out.inputs['Surface'])
me.materials.clear(); me.materials.append(m)
hp=os.path.dirname(os.path.abspath(__file__))+'/hair.py'
if os.path.exists(hp) and os.environ.get('NOHAIR')!='1': exec(open(hp).read())
gp=os.path.dirname(os.path.abspath(__file__))+'/garment.py'      # robe front, collars, sleeves (rev 4)
if os.path.exists(gp) and os.environ.get('NOGARMENT')!='1': GARMENT_EXEC=True; exec(open(gp).read())
bpy.ops.wm.save_as_mainfile(filepath=SCR+'/s3.blend'); print('finished')
