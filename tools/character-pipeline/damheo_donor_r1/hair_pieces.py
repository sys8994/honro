# top-knot (상투) with cord band, and a hanging goatee tuft; vertex-colour material shared with the body
import os as _os
SCR=_os.environ.get('SCRATCH','/tmp/damheo-donor'); DON=_os.environ.get('DONOR_DIR','/tmp/donor'); REPO=_os.environ.get('HONRO_REPO','.')
import bpy, bmesh, math, sys, numpy as np, mathutils
args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=args[0])
arm=bpy.data.objects['damheo | Armature']; body_mat=bpy.data.materials['Damheo | cloth, skin and wood']
rng=np.random.default_rng(3)
def finish(name,bm,colfn):
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth=True
    ca=me.color_attributes.new('Color','BYTE_COLOR','CORNER')
    for l in me.loops:
        v=me.vertices[l.vertex_index]; ca.data[l.index].color=(*colfn(v.co),1.0)
    me.materials.append(body_mat)
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    o.parent=arm; g=o.vertex_groups.new(name='head'); g.add(list(range(len(me.vertices))),1.0,'REPLACE')
    m=o.modifiers.new('Armature','ARMATURE'); m.object=arm
    return o
def lin(c): return tuple((x/12.92 if x<=0.04045 else ((x+0.055)/1.055)**2.4) for x in c)
# --- top-knot: twisted bun
K=mathutils.Vector((0.0,0.010,1.664))
bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=36,v_segments=18,radius=0.0235)
for v in bm.verts:
    p=v.co; a=math.atan2(p.y,p.x); h=p.z/0.0235
    tw=1.0+0.07*math.sin(a*5+h*6)            # twisted coil ridges
    p.x*=tw*0.95; p.y*=tw*1.05; p.z*=0.92
    p.rotate(mathutils.Euler((math.radians(-18),0,0)))
    v.co=p+K
def knotcol(co):
    q=co-K; a=math.atan2(q.y,q.x); h=q.z/0.0235
    s=0.5+0.5*math.sin(a*5+h*6); s2=0.5+0.5*math.sin(a*31+h*9)
    g=0.30+0.10*s+0.05*s2
    return lin((g*0.97,g*0.96,g*0.95))
finish('Hair | top-knot bun',bm,knotcol)
# cord band around the base of the bun
bm=bmesh.new()
R0=0.0185; r0=0.0030; seg=40; sides=8
verts=[]
for i in range(seg):
    a=2*math.pi*i/seg; ring=[]
    for j in range(sides):
        b=2*math.pi*j/sides
        p=mathutils.Vector(((R0+r0*math.cos(b))*math.cos(a),(R0+r0*math.cos(b))*math.sin(a)*1.08,r0*math.sin(b)))
        p.rotate(mathutils.Euler((math.radians(-18),0,0)))
        ring.append(bm.verts.new(p+K+mathutils.Vector((0,0.003,-0.0115))))
    verts.append(ring)
for i in range(seg):
    for j in range(sides):
        bm.faces.new((verts[i][j],verts[(i+1)%seg][j],verts[(i+1)%seg][(j+1)%sides],verts[i][(j+1)%sides]))
finish('Hair | top-knot cord',bm,lambda co: lin((0.36,0.25,0.15)))
# --- hanging goatee tuft (tapered, slightly forward-curved)
bm=bmesh.new()
rows=12; cols=24
grid=[]
for i in range(rows):
    t=i/(rows-1)
    z=1.457-0.030*t
    yb=-0.1175+0.004*t-0.006*t*t
    w=0.0150*(1-t)**0.7+0.0035
    th=0.0070*(1-t)**0.8+0.0018
    row=[]
    for j in range(cols):
        a=2*math.pi*j/cols
        row.append(bm.verts.new((w*math.cos(a),yb+th*math.sin(a),z)))
    grid.append(row)
for i in range(rows-1):
    for j in range(cols):
        bm.faces.new((grid[i][j],grid[i][(j+1)%cols],grid[i+1][(j+1)%cols],grid[i+1][j]))
tip=bm.verts.new((0,-0.1205,1.4255))
for j in range(cols): bm.faces.new((grid[-1][j],grid[-1][(j+1)%cols],tip))
bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
def goatcol(co):
    s=0.5+0.5*math.sin(co.x*900+co.z*120)
    s3=0.5+0.5*math.sin(math.atan2(co.y+0.117,co.x)*11)
    g=0.27+0.07*s+0.07*s3
    return lin((g,g*0.99,g*0.97))
finish('Beard | goatee tuft',bm,goatcol)
bpy.ops.wm.save_as_mainfile(filepath=args[1])
print('ok')
