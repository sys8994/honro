# Damheo donor R2 — step 1: import CC0 "Middle Aged Man Head", align to rig, neck, weights, shape, UV
import os, sys, math, bpy, bmesh, numpy as np, mathutils
SCR=os.environ.get('SCRATCH','/tmp/work/v2'); DON=os.environ.get('DONOR_DIR','/tmp/donors/middle-aged-man-head'); REPO=os.environ.get('HONRO_REPO','/home/user/honro')
SRC=REPO+'/art/characters3d/hce-r3/damheo.blend'
S=0.158; EYE_D=np.array([0.003,-0.519,0.197]); EYE_R=np.array([0.0,-0.121,1.553])
T=EYE_R-S*EYE_D
def ss(a,b,t):
    t=min(1.0,max(0.0,(t-a)/(b-a))); return t*t*(3-2*t)
bpy.ops.wm.open_mainfile(filepath=SRC)
arm=bpy.data.objects['damheo | Armature']
bpy.ops.import_scene.gltf(filepath=DON+'/middle-aged-man-head.glb')
d=[o for o in bpy.context.selected_objects if o.type=='MESH'][0]
d.name='Head | donor'; me=d.data; me.name='Head | donor'
for im in bpy.data.images:
    if im.name in('diffuse','normal','orm'):
        im.filepath_raw=f'{DON}/tex_{im.name}.png'; im.file_format='PNG'; im.save()
img=bpy.data.images['diffuse']; W,H=img.size; px=np.array(img.pixels[:]).reshape(H,W,4)
uvl=me.uv_layers.active.data
vc=np.zeros((len(me.vertices),3)); cnt=np.zeros(len(me.vertices))
for l in me.loops:
    u,v=uvl[l.index].uv; vc[l.vertex_index]+=px[min(H-1,int(v*H)),min(W-1,int(u*W)),:3]; cnt[l.vertex_index]+=1
vc/=np.maximum(cnt,1)[:,None]
lum=vc.mean(1); sat=vc.max(1)-vc.min(1)
dco=np.array([v.co[:] for v in me.vertices])
white=(lum>0.78)&(sat<0.10)&(dco[:,2]<-0.42)
# also anything below the lowest skin
white|=dco[:,2]<-0.90
for v in me.vertices: v.co=v.co*S+mathutils.Vector(T)
d.matrix_world=mathutils.Matrix.Identity(4)
bm=bmesh.new(); bm.from_mesh(me)
wl=bm.verts.layers.int.new('white'); ext=bm.verts.layers.float.new('ext')
for v in bm.verts: v[wl]=int(white[v.index])
bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v[wl]],context='VERTS')
# keep largest island
bm.verts.ensure_lookup_table(); seen=set(); best=[]
for v in bm.verts:
    if v in seen: continue
    st=[v]; comp=[]; seen.add(v)
    while st:
        a=st.pop(); comp.append(a)
        for e in a.link_edges:
            b=e.other_vert(a)
            if b not in seen: seen.add(b); st.append(b)
    if len(comp)>len(best): best=comp
keep=set(best); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in keep],context='VERTS')
# trim dangling boundary tris repeatedly, then smooth the boundary loop
for it in range(3):
    bad=[v for v in bm.verts if v.is_boundary and len(v.link_faces)<=1]
    if not bad: break
    bmesh.ops.delete(bm,geom=bad,context='VERTS')
def boundary_loops():
    bnd=[e for e in bm.edges if e.is_boundary]; used=set(); loops=[]
    for e in bnd:
        if e in used: continue
        loop=[e.verts[0]]; used.add(e); cur=e.verts[1]
        while cur!=loop[0]:
            loop.append(cur)
            nx=[x for x in cur.link_edges if x.is_boundary and x not in used]
            if not nx: break
            used.add(nx[0]); cur=nx[0].other_vert(cur)
        loops.append(loop)
    return sorted(loops,key=len,reverse=True)
loops=boundary_loops(); print('boundary loops',[len(l) for l in loops][:6])
# fill small holes
for lp in loops[1:]:
    try: bmesh.ops.contextual_create(bm,geom=[e for e in bm.edges if e.is_boundary and e.verts[0] in lp and e.verts[1] in lp])
    except Exception as ex: print('fill fail',ex)
ring=loops[0]
for it in range(12):
    P=[v.co.copy() for v in ring]; n=len(ring)
    for i,v in enumerate(ring): v.co=P[i]*0.5+(P[i-1]+P[(i+1)%n])*0.25
c=sum((v.co for v in ring),mathutils.Vector())/len(ring)
zs=[v.co.z for v in ring]; print('ring z',min(zs),max(zs),'centre',c)
for v in ring: v[ext]=0.5
# extrude rings: (blend-to-flat z, radial scale x, y)
zmin=min(zs)
levels=[(zmin-0.012,1.02,1.02),(1.372,1.10,1.06),(1.342,1.28,1.14),(1.305,1.55,1.22)]
edges=[e for e in bm.edges if e.is_boundary and e.verts[0] in ring and e.verts[1] in ring]
base={}
prev=ring
for k,(z,sx,sy) in enumerate(levels):
    ret=bmesh.ops.extrude_edge_only(bm,edges=edges)
    nv=[g for g in ret['geom'] if isinstance(g,bmesh.types.BMVert)]
    edges=[g for g in ret['geom'] if isinstance(g,bmesh.types.BMEdge)]
    for v in nv:
        # find source ring vertex (connected via the new side edge)
        src=[e.other_vert(v) for e in v.link_edges if e.other_vert(v) not in nv][0]
        b=base.get(src,src.co.copy()) if k else src.co.copy()
        base[v]=b
        v.co.x=c.x+(b.x-c.x)*sx; v.co.y=c.y+(b.y-c.y)*sy; v.co.z=z if k else min(b.z-0.004,z+ (b.z-zmin)*0.35)
        v[ext]=1.0
bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
for f in bm.faces: f.smooth=True
bm.to_mesh(me); bm.free(); me.update()
for an in ('sharp_edge','sharp_face'):
    if an in me.attributes: me.attributes.remove(me.attributes[an])
for x in bpy.context.view_layer.objects: x.select_set(False)
bpy.context.view_layer.objects.active=d; d.select_set(True)
bpy.ops.mesh.customdata_custom_splitnormals_clear()
# ---- shape edits (portrait-guided), gaussian fields; x mirrored
co=np.array([v.co[:] for v in me.vertices])
EDITS=eval(open(os.path.dirname(os.path.abspath(__file__))+'/shape_edits.txt').read()) if os.path.exists(os.path.dirname(os.path.abspath(__file__))+'/shape_edits.txt') else []
disp=np.zeros_like(co)
def front_y(x_,z_):
    m=(np.abs(co[:,0]-x_)<0.006)&(np.abs(co[:,2]-z_)<0.006)
    return co[m,1].min() if m.any() else -0.1
for cen,r,dv,mir in EDITS:
    cen=list(cen)
    if cen[1] is None: cen[1]=front_y(cen[0],cen[2])
    for sg in ((1,-1) if mir else (1,)):
        cc=np.array(cen,float); cc[0]*=sg; dd=np.array(dv,float); dd[0]*=sg
        disp+=np.exp(-((co-cc)**2).sum(1)/(2*r*r))[:,None]*dd
co+=disp
co[:,0]*=1-0.05*np.clip((co[:,2]-1.43)/0.04,0,1)      # leaner head overall
for i,v in enumerate(me.vertices): v.co=co[i]
print('max shape disp mm',np.abs(disp).max()*1000)
# keep the neck inside the robe collar (collar inner radius ~70 mm at z 1.40, wider below)
rr=np.hypot(co[:,0],co[:,1]); rmax=np.interp(co[:,2],[1.300,1.340,1.400,1.440,1.470],[0.074,0.068,0.063,0.062,0.200])
r0=rmax*0.86; rs=np.where(rr>r0,r0+(rmax-r0)*np.tanh((rr-r0)/(rmax-r0)),rr)     # soft knee instead of a hard clamp (no shelf)
k=np.where(co[:,2]<1.47,rs/np.maximum(rr,1e-6),1.0)
print('collar clamp verts',int((k<1).sum()))
co[:,0]*=k; co[:,1]*=k
for i,v in enumerate(me.vertices): v.co=co[i]
# ---- weights
d.parent=arm
G={n:d.vertex_groups.new(name=n) for n in ('head','neck_01','spine_03')}
for v in me.vertices:
    z=v.co.z; y=v.co.y
    thr=1.452+0.30*(y+0.03)
    wh=ss(thr-0.022,thr+0.028,z); wsp=1-ss(1.355,1.415,z); wn=max(0.0,1-wh-wsp); t=wh+wsp+wn
    for n,w_ in (('head',wh),('neck_01',wn),('spine_03',wsp)):
        if w_/t>1e-4: G[n].add([v.index],w_/t,'REPLACE')
am=d.modifiers.new('Armature','ARMATURE'); am.object=arm
# ---- remove old head parts
old=bpy.data.objects['Skin | mature face and continuous neck']
for o in [o for o in bpy.data.objects if o.type=='MESH' and (o.name.startswith(('Beard','Groom','Face Fit')) or o is old)]:
    bpy.data.objects.remove(o)
# ---- new UV
old_uv=me.uv_layers.active.name
new=me.uv_layers.new(name='AgedUV'); me.uv_layers.active=new
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.009, area_weight=0.0, scale_to_bounds=True)
bpy.ops.object.mode_set(mode='OBJECT')
me=d.data; new=me.uv_layers['AgedUV']; me.calc_loop_triangles()
n=len(me.loop_triangles); tv=np.zeros((n,3),int); tl=np.zeros((n,3),int)
for i,t in enumerate(me.loop_triangles): tv[i]=t.vertices[:]; tl[i]=t.loops[:]
co=np.array([v.co[:] for v in me.vertices]); nr=np.array([v.normal[:] for v in me.vertices])
uo=np.array([x.uv[:] for x in me.uv_layers[old_uv].data]); un=np.array([x.uv[:] for x in new.data])
ex=np.array([x.value for x in me.attributes['ext'].data])
np.savez(SCR+'/tri.npz',co=co,nr=nr,tri_v=tv,tri_l=tl,uo=uo,un=un,ext=ex)
bpy.ops.wm.save_as_mainfile(filepath=SCR+'/s1.blend'); print('tris',n,'verts',len(co))
