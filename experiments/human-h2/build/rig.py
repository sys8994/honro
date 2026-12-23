"""Common camera and light rig for every candidate head.
Convention: metres, Z up, face toward -Y, midpoint between the pupils at the origin.
bvenv/bin/python rig.py file.blend|glb outprefix view[,view] light[,light] [key=value...]
views: front q45 q45r side sider back up down or az:el ; lights: studio clay tavern forest
"""
import bpy,sys,math,os
from mathutils import Vector
VIEWS={'front':(0,0),'q45':(45,0),'q45r':(-45,0),'side':(90,0),'sider':(-90,0),'back':(180,0),'up':(20,-28),'down':(20,30),'q30':(30,4),'art':(-38,5)}
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def load(path):
    if path.endswith('.blend'):
        with bpy.data.libraries.load(path) as (a,b): b.objects=[n for n in a.objects]
        obs=[o for o in b.objects if o]
        for o in obs: bpy.context.scene.collection.objects.link(o)
    else:
        n=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=path);obs=[o for o in bpy.data.objects if o not in n]
    return obs
def engine(w=900,h=1125,spp=96,threads=0,scale=1.0):
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.02
    c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=8;c.transparent_max_bounces=32;c.caustics_reflective=False;c.caustics_refractive=False;c.sample_clamp_indirect=3
    s.render.resolution_x=int(w*scale);s.render.resolution_y=int(h*scale);s.render.resolution_percentage=100
    s.render.use_persistent_data=True;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=94
    if threads: s.render.threads_mode='FIXED';s.render.threads=threads
    return s
def area(name,loc,size,power,color,target=(0,0,-.02),sy=None):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=color;d.size=size
    if sy: d.shape='RECTANGLE';d.size_y=sy
    o=bpy.data.objects.new(name,d);o.location=loc;o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    bpy.context.scene.collection.objects.link(o);o['rig']=1;o.visible_camera=False;return o
def point(name,loc,r,power,color):
    d=bpy.data.lights.new(name,'POINT');d.energy=power;d.color=color;d.shadow_soft_size=r
    o=bpy.data.objects.new(name,d);o.location=loc;bpy.context.scene.collection.objects.link(o);o['rig']=1;o.visible_camera=False;return o
def world(top,bottom,horizon,strength,bg):
    w=bpy.data.worlds.new('rig');bpy.context.scene.world=w;w.use_nodes=True;n=w.node_tree.nodes;l=w.node_tree.links;n.clear()
    out=n.new('ShaderNodeOutputWorld');mix=n.new('ShaderNodeMixShader');lp=n.new('ShaderNodeLightPath');a=n.new('ShaderNodeBackground');b=n.new('ShaderNodeBackground')
    tc=n.new('ShaderNodeTexCoord');sep=n.new('ShaderNodeSeparateXYZ');mr=n.new('ShaderNodeMapRange');ramp=n.new('ShaderNodeValToRGB')
    l.new(tc.outputs['Generated'],sep.inputs[0]);l.new(sep.outputs['Z'],mr.inputs[0]);mr.inputs[1].default_value=-1;l.new(mr.outputs[0],ramp.inputs[0])
    e=ramp.color_ramp.elements;e[0].color=(*bottom,1);e[1].color=(*top,1);m=ramp.color_ramp.elements.new(.52);m.color=(*horizon,1)
    l.new(ramp.outputs[0],a.inputs[0]);a.inputs[1].default_value=strength;b.inputs[0].default_value=(*bg,1)
    l.new(lp.outputs['Is Camera Ray'],mix.inputs[0]);l.new(a.outputs[0],mix.inputs[1]);l.new(b.outputs[0],mix.inputs[2]);l.new(mix.outputs[0],out.inputs[0])
def lights(kind):
    for o in [o for o in bpy.data.objects if o.get('rig')]: bpy.data.objects.remove(o)
    s=bpy.context.scene;s.view_settings.exposure=0
    if kind in('studio','clay'):
        world((.35,.36,.38),(.16,.155,.15),(.30,.30,.31),.75,(.115,.115,.12) if kind=='studio' else (.20,.20,.205))
        area('key',(-.95,-1.35,.75),.75,19,(1,.965,.92));area('fill',(1.5,-1.1,.05),1.3,5.5,(.90,.95,1));area('rim',(.75,1.15,.75),.5,17,(.93,.96,1));area('rim2',(-1.1,.9,.45),.45,8,(1,.95,.9))
    elif kind=='tavern': # hearth below left, paper lantern above right, blue dusk behind
        world((.03,.045,.09),(.035,.018,.010),(.07,.06,.085),.9,(.016,.013,.014))
        point('hearth',(-.62,-.95,-.42),.17,17,(1,.40,.12));point('hearth2',(-.45,-1.05,-.25),.25,6,(1,.47,.17));point('lantern',(.85,-.35,.62),.11,7.5,(1,.60,.28));area('dusk',(.5,1.4,.6),1.1,6.5,(.40,.55,1));area('wall',(1.6,-1.0,-.1),1.4,2.6,(1,.55,.28))
        s.view_settings.exposure=.25
    elif kind=='forest': # cool open shade, soft sky from above, low amber left behind the trees
        world((.42,.55,.74),(.035,.050,.038),(.20,.26,.30),.62,(.030,.040,.045))
        area('sky',(-.35,-.75,1.7),1.6,13,(.72,.85,1));area('glade',(1.35,-.55,.25),.9,5,(.62,.80,.86));area('gold',(-1.05,1.05,.35),.35,13,(1,.66,.36))
        s.view_settings.exposure=.2
def camera(view,height=.36,center=(0,.02,-.030),lens=85):
    az,el=VIEWS[view] if view in VIEWS else tuple(float(x) for x in view.split(':'))
    s=bpy.context.scene;cam=bpy.data.objects.get('rigcam')
    if not cam:
        cam=bpy.data.objects.new('rigcam',bpy.data.cameras.new('rigcam'));s.collection.objects.link(cam);s.camera=cam
    cam.data.lens=lens;cam.data.sensor_fit='VERTICAL';cam.data.sensor_height=36;cam.data.clip_start=.01
    if view in('side','sider') and height>.3: center=(center[0],center[1]+.035,center[2])   # keep the back of the head in frame
    d=height*lens/36;a,e=math.radians(az),math.radians(el);c=Vector(center)
    v=Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)));cam.location=c+v*d;cam.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
    return cam
def clay():
    m=bpy.data.materials.get('CLAY')
    if not m:
        m=bpy.data.materials.new('CLAY');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.36,.345,.33,1);b.inputs['Roughness'].default_value=.58;b.inputs['Specular IOR Level'].default_value=.35
    bpy.context.view_layer.material_override=m
def shoot(out):
    s=bpy.context.scene;os.makedirs(os.path.dirname(os.path.abspath(out)),exist_ok=True);s.render.filepath=out;bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    f,out,vs,ls=sys.argv[1:5];kw=dict(a.split('=') for a in sys.argv[5:])
    reset();obs=load(f);s=engine(int(kw.get('w',900)),int(kw.get('h',1125)),int(kw.get('spp',96)),int(kw.get('threads',0)))
    for o in obs:
        if any(h and h in o.name.lower() for h in kw.get('hide','').split('|')): o.hide_render=True
    for li in ls.split(','):
        lights(li);bpy.context.view_layer.material_override=None
        if li=='clay': clay()
        for v in vs.split(','):
            camera(v,float(kw.get('height',.36)),lens=float(kw.get('lens',85)));shoot(f'{out}_{li}_{v.replace(":","_")}.jpg')
