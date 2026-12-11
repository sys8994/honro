# step B: portrait-guided smooth shape edits on donor face (gaussian displacement fields, symmetric)
import os as _os
SCR=_os.environ.get('SCRATCH','/tmp/damheo-donor'); DON=_os.environ.get('DONOR_DIR','/tmp/donor'); REPO=_os.environ.get('HONRO_REPO','.')
import bpy, numpy as np, sys
args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=args[0])
o=bpy.data.objects['Head | donor east asian']; me=o.data
co=np.array([v.co[:] for v in me.vertices])
# (centre xyz [x is |x| for mirrored], radius, disp xyz[x mirrored outward+], mirrored)
E_=[
 # longer, leaner lower face: chin & jaw down
 ((0.000,-0.120,1.452),0.030,(0,0.000,-0.0045),False),
 ((0.030,-0.105,1.462),0.030,(0,0.000,-0.0030),True),
 # hollow cheeks below cheekbone
 ((0.050,-0.105,1.505),0.020,(-0.0045,0.0028,0),True),
 ((0.062,-0.080,1.570),0.014,(-0.0020,0.0005,0),True),
 # cheekbone a bit more defined
 ((0.058,-0.100,1.535),0.014,(0.0012,-0.0012,0.0005),True),
 # brow ridge forward, frown
 ((0.030,-0.130,1.569),0.016,(0,-0.0022,-0.0010),True),
 ((0.000,-0.132,1.567),0.012,(0,-0.0012,0),False),
 # deep-set eyes
 ((0.031,-0.122,1.553),0.011,(0,0.0014,0),True),
 # nose bridge up, tip slightly longer
 ((0.000,-0.140,1.540),0.010,(0,-0.0014,0),False),
 ((0.000,-0.148,1.515),0.010,(0,-0.0008,-0.0015),False),
 # jaw angle defined
 ((0.066,-0.060,1.478),0.020,(0.0015,0,-0.0020),True),
 # slight jowl sag near mouth corners
 ((0.034,-0.118,1.478),0.012,(0,0.0003,-0.0015),True),
 # thinner lips (flatten)
 ((0.000,-0.141,1.487),0.010,(0,0.0012,0),False),
]
disp=np.zeros_like(co)
for c,r,dv,mir in E_:
    c=np.array(c); dv=np.array(dv,float)
    for sgn in ((1,-1) if mir else (1,)):
        cc=c.copy(); cc[0]*=sgn; dd=dv.copy(); dd[0]*=sgn
        d2=((co-cc)**2).sum(1)
        wgt=np.exp(-d2/(2*r*r))
        disp+=wgt[:,None]*dd
# restrict to face front region (protect hair/ears/back)
front=np.clip((-co[:,1]-0.02)/0.04,0,1)
disp*=front[:,None]
co+=disp
for i,v in enumerate(me.vertices): v.co=co[i]
me.update()
for x in bpy.context.view_layer.objects: x.select_set(False)
bpy.context.view_layer.objects.active=o; o.select_set(True)
print('clear normals',bpy.ops.mesh.customdata_custom_splitnormals_clear(), o.data.has_custom_normals)
for pl in me.polygons: pl.use_smooth=True
for an in ('sharp_edge','sharp_face'):
    if an in me.attributes: print('remove',an); me.attributes.remove(me.attributes[an])
bpy.ops.wm.save_as_mainfile(filepath=args[1])
print('max disp mm',np.abs(disp).max()*1000)
