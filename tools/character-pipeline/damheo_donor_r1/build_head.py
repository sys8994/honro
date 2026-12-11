# Damheo donor head graft, step A geometry
import os as _os
SCR=_os.environ.get('SCRATCH','/tmp/damheo-donor'); DON=_os.environ.get('DONOR_DIR','/tmp/donor'); REPO=_os.environ.get('HONRO_REPO','.')
import bpy, bmesh, numpy as np, mathutils, sys, math
from mathutils.bvhtree import BVHTree
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
OUT=args[0] if args else SCR+'/damheo_A.blend'
SRC=REPO+'/art/characters3d/hce-r3/damheo.blend'
DONOR=DON+'/east-asian-man-head.glb'
bpy.ops.wm.open_mainfile(filepath=SRC)
arm=bpy.data.objects['damheo | Armature']
old=bpy.data.objects['Skin | mature face and continuous neck']
bpy.ops.import_scene.gltf(filepath=DONOR)
d=[o for o in bpy.context.selected_objects if o.type=='MESH'][0]
d.name='Head | donor east asian'; d.data.name='Head | donor east asian'
S=0.158; T=mathutils.Vector((0,-0.121,1.553))-S*mathutils.Vector((0.001,-0.5135,0.175))
me=d.data
for v in me.vertices: v.co=v.co*S+T
d.matrix_world=mathutils.Matrix.Identity(4)
# sample donor texture colour per vertex
img=bpy.data.images['diffuse']; W,H=img.size; px=np.array(img.pixels[:]).reshape(H,W,4)
uvl=me.uv_layers.active.data
vcol=np.zeros((len(me.vertices),3)); cnt=np.zeros(len(me.vertices))
for l in me.loops:
    u,vv=uvl[l.index].uv; vcol[l.vertex_index]+=px[min(H-1,int(vv*H)),min(W-1,int(u*W)),:3]; cnt[l.vertex_index]+=1
vcol/=np.maximum(cnt,1)[:,None]
lum=vcol.mean(1)
bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6); bm.verts.ensure_lookup_table()
# 1. delete shirt/neck below cut
ZCUT=1.452
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<ZCUT],context='VERTS')
# remove tiny disconnected islands
bm.verts.ensure_lookup_table()
# 2. extrude boundary down
bnd=[e for e in bm.edges if e.is_boundary]
loops=[]; seen=set()
for e in bnd:
    if e in seen: continue
    # walk
    loop=[e]; seen.add(e); cur=e.verts[1]; start=e.verts[0]
    while cur!=start:
        nxt=[x for x in cur.link_edges if x.is_boundary and x not in seen]
        if not nxt: break
        seen.add(nxt[0]); loop.append(nxt[0]); cur=nxt[0].other_vert(cur)
    loops.append(loop)
loops.sort(key=len,reverse=True)
print('boundary loops',[len(l) for l in loops])
ring_edges=loops[0]
rv=set(v for e in ring_edges for v in e.verts)
for v in rv: v.co.z=ZCUT
# relax the row just above the ring so the flattened boundary does not crease
for v in rv:
    for e in v.link_edges:
        o_=e.other_vert(v)
        if o_ not in rv and o_.co.z<ZCUT+0.006: o_.co.z=max(o_.co.z,ZCUT+0.002)
c=sum((v.co for e in ring_edges for v in e.verts),mathutils.Vector())/(2*len(ring_edges))
print('neck ring centre',c)
geom=ring_edges
rings=[(1.425,1.00,1.00),(1.395,1.04,1.02),(1.365,1.14,1.05),(1.335,1.32,1.10),(1.305,1.55,1.16)]
prev_edges=ring_edges
uv_layer=bm.loops.layers.uv.active
for z,sx,sy in rings:
    ret=bmesh.ops.extrude_edge_only(bm,edges=prev_edges)
    nv=[g for g in ret['geom'] if isinstance(g,bmesh.types.BMVert)]
    for v in nv:
        v.co.x=c.x+(v.co.x-c.x)*sx/ (sx_prev if False else 1)
    prev_edges=[g for g in ret['geom'] if isinstance(g,bmesh.types.BMEdge) and all(len(x.link_faces)==1 for x in [g]) ]
    # set positions relative to original ring
    for v in nv:
        v.co.z=z
    prev_nv=nv
    globals().setdefault('_rings',[]).append((nv,sx,sy))
# radial scale relative to ring centre using the ring's own xy (cumulative scaling handled by ratio)
last=(1.0,1.0)
for nv,sx,sy in _rings:
    for v in nv:
        v.co.x=c.x+(v.co.x-c.x)*sx/last[0]; v.co.y=c.y+(v.co.y-c.y)*sy/last[1]
    last=(sx,sy)
nb=len(bm.verts); bmesh.ops.remove_doubles(bm,verts=[v for v in bm.verts if v.co.z<ZCUT+0.001],dist=1e-5); print('neck merge',nb-len(bm.verts))
bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
for f in bm.faces: f.smooth=True
# regularise neck: low-order Fourier radius profile of the cut ring
ring=[v for v in bm.verts if abs(v.co.z-ZCUT)<1e-6]
th=np.array([math.atan2(v.co.y-c.y,v.co.x-c.x) for v in ring]); rr=np.array([math.hypot(v.co.x-c.x,v.co.y-c.y) for v in ring])
K=4
A=np.stack([np.ones_like(th)]+[f(k*th) for k in range(1,K+1) for f in (np.cos,np.sin)],1)
coef,*_=np.linalg.lstsq(A,rr,rcond=None)
def rfun(t):
    a=[1.0]+[f(k*t) for k in range(1,K+1) for f in (math.cos,math.sin)]
    return float(np.dot(coef,a))
scales={ZCUT:(1.0,1.0)}
for z_,sx_,sy_ in rings: scales[z_]=(sx_,sy_)
for v in bm.verts:
    if v.co.z<=ZCUT+1e-6:
        zk=min(scales,key=lambda q:abs(q-v.co.z)); sx_,sy_=scales[zk]
        t=math.atan2(v.co.y-c.y,v.co.x-c.x); r=rfun(t)
        nx=c.x+r*math.cos(t)*sx_; ny=c.y+r*math.sin(t)*sy_
        bl=0.75 if abs(v.co.z-ZCUT)<1e-6 else 1.0
        v.co.x=v.co.x*(1-bl)+nx*bl; v.co.y=v.co.y*(1-bl)+ny*bl
bm.to_mesh(me); bm.free()
# skin UV for new faces: find a neck-skin texel; the extrusion copies UVs of the ring already (good continuity)
me.update()
# 3. hair conform toward old skull
deps=bpy.context.evaluated_depsgraph_get()
ob=old.evaluated_get(deps) if False else old
obm=bmesh.new(); obm.from_mesh(old.data); obm.transform(old.matrix_world)
bvh=BVHTree.FromBMesh(obm)
vcol2=np.zeros((len(me.vertices),3)); cnt=np.zeros(len(me.vertices))
uvl=me.uv_layers.active.data
for l in me.loops:
    u,vv=uvl[l.index].uv; vcol2[l.vertex_index]+=px[min(H-1,int(vv*H)),min(W-1,int(u*W)),:3]; cnt[l.vertex_index]+=1
vcol2/=np.maximum(cnt,1)[:,None]; lum2=vcol2.mean(1)
co=np.array([v.co[:] for v in me.vertices])
face_zone=(abs(co[:,0])<0.045)&(co[:,2]<1.585)&(co[:,1]<-0.06)
hair=(lum2<0.25)&~face_zone&(co[:,2]>1.50)
Cc=np.array([0.0,-0.0335,1.575]); q=co-Cc
phi=np.degrees(np.arctan2(np.abs(q[:,0]),-q[:,1])); elev=np.degrees(np.arctan2(q[:,2],np.hypot(q[:,0],q[:,1])))
hl=np.interp(phi,[0,20,35,50,62,72,85,100,120,150,180],[30,29.5,26,12,-5,-6,-8,-14,-38,-50,-56])-4
ear=(np.abs(co[:,0])>0.060)&((((co[:,1]+0.008)/0.030)**2+((co[:,2]-1.533)/0.040)**2)<1.0)
cran=(elev>hl)&~ear&(co[:,2]>1.46)
hair=hair|cran
w=hair.astype(float)
# smooth weights over adjacency
adj=[[] for _ in me.vertices]
for e in me.edges: a,b=e.vertices; adj[a].append(b); adj[b].append(a)
for it in range(6):
    w=np.array([ (w[i]+sum(w[j] for j in adj[i]))/(1+len(adj[i])) if adj[i] else w[i] for i in range(len(w))])
np.save(SCR+'/hairw.npy',w)
moved=0
C=mathutils.Vector((0.0,-0.0335,1.575)); AX=(0.074,0.0885,0.085)
def skull_target(p):
    q=p-C
    if q.z<0: q=mathutils.Vector((q.x,q.y,0.0)); base=mathutils.Vector((C.x,C.y,p.z))
    else: base=C
    n=q.length
    if n<1e-6: return p
    dv=q/n
    t=1.0/math.sqrt((dv.x/AX[0])**2+(dv.y/AX[1])**2+(dv.z/AX[2])**2)
    hz=math.hypot(dv.x,dv.y)+1e-9; cph=max(0.0,-dv.y/hz)   # 1 = straight front
    el=math.degrees(math.atan2(dv.z,hz))
    t*=1.0+0.075*cph**2*max(0.0,min(1.0,(42-el)/20))      # flatter, fuller forehead
    return base+dv*(t+0.004)
for i,v in enumerate(me.vertices):
    if w[i]<0.02: continue
    tgt=skull_target(v.co.copy())
    v.co=v.co.lerp(tgt,min(1.0,w[i]*1.15)); moved+=1
# laplacian smooth in hair zone
co=np.array([v.co[:] for v in me.vertices])
for it in range(4):
    nco=co.copy()
    for i in range(len(co)):
        if w[i]>0.05 and adj[i]:
            nco[i]=co[i]*(1-0.5*w[i])+0.5*w[i]*co[adj[i]].mean(0)
    co=nco
fz=((np.abs(co[:,0])<0.07)&(co[:,1]<-0.05)&(co[:,2]>1.578)&(co[:,2]<1.65)).astype(float)
for it in range(8):
    nco=co.copy()
    for i in np.nonzero(fz)[0]:
        if adj[i]: nco[i]=co[i]*0.5+0.5*co[adj[i]].mean(0)
    co=nco
for i,v in enumerate(me.vertices): v.co=co[i]
print('hair moved',moved)
# forehead: collapse fringe double layers onto one smooth surface
for i,v in enumerate(me.vertices):
    p=v.co
    if abs(p.x)<0.075 and p.y<-0.035 and p.z>1.575:
        wf=min(1.0,(p.z-1.575)/0.015)*min(1.0,(0.075-abs(p.x))/0.012)
        v.co=p.lerp(skull_target(p.copy()),wf)
co=np.array([v.co[:] for v in me.vertices])
fz=((np.abs(co[:,0])<0.08)&(co[:,1]<-0.03)&(co[:,2]>1.565)&(co[:,2]<1.66))|((np.abs(co[:,0])>0.055)&(co[:,1]<-0.02)&(co[:,1]>-0.10)&(co[:,2]>1.525)&(co[:,2]<1.63))
for it in range(14):
    nco=co.copy()
    for i in np.nonzero(fz)[0]:
        if adj[i]: nco[i]=co[i]*0.5+0.5*co[adj[i]].mean(0)
    co=nco
for i,v in enumerate(me.vertices): v.co=co[i]
# 4. weights via data transfer from old skin
bpy.context.view_layer.objects.active=d
d.parent=arm
def _ss(a,b,t):
    t=min(1.0,max(0.0,(t-a)/(b-a))); return t*t*(3-2*t)
for g in old.vertex_groups: d.vertex_groups.new(name=g.name)
mod=d.modifiers.new('dt','DATA_TRANSFER'); mod.object=old; mod.use_vert_data=True; mod.data_types_verts={'VGROUP_WEIGHTS'}
mod.vert_mapping='POLYINTERP_NEAREST'; mod.layers_vgroup_select_src='ALL'; mod.layers_vgroup_select_dst='NAME'
bpy.ops.object.select_all(action='DESELECT'); d.select_set(True); bpy.context.view_layer.objects.active=d
bpy.ops.object.modifier_apply(modifier='dt')
G={g.name:g for g in d.vertex_groups}
for v in me.vertices:
    zz=v.co.z
    cur={g.group:g.weight for g in v.groups}
    tw={n:cur.get(G[n].index,0.0) for n in G}
    ws=1-_ss(1.36,1.42,zz); wh=_ss(1.43,1.47,zz); wn=max(0.0,1-ws-wh)
    pw={'spine_03':ws,'head':wh,'neck_01':wn}
    bl=1.0-_ss(1.445,1.475,zz)   # procedural for neck extension, transferred above
    if v.co.y>-0.02: bl=1.0-_ss(1.47,1.52,zz)
    fw={n:tw.get(n,0)*(1-bl)+pw.get(n,0)*bl for n in G}
    t=sum(fw.values()) or 1
    for n,w_ in fw.items():
        if w_/t>1e-4: G[n].add([v.index],w_/t,'REPLACE')
        else: G[n].remove([v.index])
am=d.modifiers.new('Armature','ARMATURE'); am.object=arm
# 5. remove old head parts
kill=[o for o in bpy.data.objects if o.type=='MESH' and (o.name.startswith('Beard') or o.name.startswith('Groom') or o.name.startswith('Face Fit') or o is old)]
for o in kill: bpy.data.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print('saved',OUT)
