# Damheo donor R3 — step 1: import CC0 "European Man Head", align to rig, neck, weights, shape, UV
import os, sys, math, bpy, bmesh, numpy as np, mathutils
SCR=os.environ.get('SCRATCH','/tmp/damheo-donor-r3'); REPO=os.environ.get('HONRO_REPO',os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'))); DON=os.environ.get('DONOR_DIR',REPO+'/art/characters3d/damheo')
SRC=REPO+'/art/characters3d/hce-r3/damheo.blend'
S=0.162; EYE_D=np.array([-0.0037,-0.431,0.2003]); EYE_R=np.array([0.0,float(os.environ.get('EYE_Y','-0.097')),1.553])
T=EYE_R-S*EYE_D
def ss(a,b,t):
    t=min(1.0,max(0.0,(t-a)/(b-a))); return t*t*(3-2*t)
bpy.ops.wm.open_mainfile(filepath=SRC)
arm=bpy.data.objects['damheo | Armature']
bpy.ops.import_scene.gltf(filepath=DON+'/european-man-head.glb')
d=[o for o in bpy.context.selected_objects if o.type=='MESH'][0]
d.name='Head | donor'; me=d.data; me.name='Head | donor'
for im in bpy.data.images:
    if im.name in('diffuse','normal','orm'):
        im.filepath_raw=f'{SCR}/tex_{im.name}.png'; im.file_format='PNG'; im.save()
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
for i,v in enumerate(me.vertices): v.co=co[i]
print('max shape disp mm',np.abs(disp).max()*1000)
# ---- front hairline reshape: the donor's side-parted quiff becomes a symmetric swept-back volume with a straight hairline
# cylindrical coordinates about a vertical axis through the skull (theta 0 = front); covers the front and both sides
exec(open(os.path.dirname(os.path.abspath(__file__))+'/hairline.py').read())
from mathutils.bvhtree import BVHTree as _BVH
_bv=_BVH.FromPolygons([mathutils.Vector(c) for c in co],[tuple(p.vertices) for p in me.polygons])
_AX=np.array([0.0,-0.020])
def _hits(th,z_):
    # radii of the surfaces met along one horizontal ray from outside: [outer, (lip underside, skin beneath)...]
    dx,dy=math.sin(th),-math.cos(th); o=mathutils.Vector((_AX[0]+dx*0.3,_AX[1]+dy*0.3,z_)); d_=mathutils.Vector((-dx,-dy,0)); res=[]; t0=0.0
    for _k in range(7):
        h=_bv.ray_cast(o+d_*t0,d_)
        if h[0] is None: break
        t=t0+h[3]
        if 0.3-t<0.02 or (res and res[0]-(0.3-t)>0.05): break
        res.append(0.3-t); t0=t+0.0002
    return res
def _Rin(th,z_):
    r=_hits(th,z_); return np.nan if not r else (r[-1] if len(r)>=3 else r[0])
_pc={}
def _prof(th):
    # one meridian: this side's own skin up to its hairline crease, continued with the shape of the barer side, then a smooth extrapolation
    k=round(th/0.006)
    if k in _pc: return _pc[k]
    zs=np.arange(1.574,1.6421,0.0015); hh=[_hits(k*0.006,z_) for z_ in zs]; ro=np.array([np.nan if not h_ else (h_[-1] if len(h_)>=3 else h_[0]) for h_ in hh])
    rmn=np.fmin(ro,np.array([_Rin(-k*0.006,z_) for z_ in zs])); zc=None
    for j in range(4,len(zs)):
        if np.isnan(rmn[j]) or np.isnan(rmn[j-1]) or np.isnan(rmn[j-3]): continue
        if rmn[j]-(rmn[j-1]+(rmn[j-1]-rmn[j-3])/0.003*0.0015)>0.0022: zc=j-1; break
    zlim=int(np.searchsorted(zs,float(zline(abs(math.sin(k*0.006))*0.09))+0.006)); zc=zlim if zc is None else min(zc,zlim)
    zc=max(4,min(zc,len(zs)-1)); j0=max(0,zc-6)
    sl=min(0.05,max(-0.40,(rmn[zc]-rmn[j0])/(zs[zc]-zs[j0]))) if not (np.isnan(rmn[zc]) or np.isnan(rmn[j0])) else -0.2
    jo=0
    for j in range(zc+1):
        if not np.isnan(ro[j]) and (len(hh[j])>=3 or (not np.isnan(rmn[j]) and abs(ro[j]-rmn[j])<0.0012)): jo=j      # own skin: under the old lip, or agreeing with the barer side
        elif j>2: break
    _pc[k]=(zs,ro,rmn,zc,jo,sl); return _pc[k]
def _F(th,z_):
    zs,ro,rmn,zc,jo,sl=_prof(th)
    if np.isnan(ro[jo]) or np.isnan(rmn[zc]): return np.nan
    if z_<=zs[jo]: return float(np.interp(z_,zs,ro))
    if z_<=zs[zc]: return float(ro[jo]+np.interp(z_,zs,rmn)-rmn[jo])
    return float(ro[jo]+rmn[zc]-rmn[jo]+sl*(z_-zs[zc])-4.0*(z_-zs[zc])**2)
_rr=np.hypot(co[:,0]-_AX[0],co[:,1]-_AX[1]); _th=np.arctan2(co[:,0]-_AX[0],-(co[:,1]-_AX[1]))
_W=_ss(math.radians(115),math.radians(85),np.abs(_th))*_ss(1.580,1.590,co[:,2])*_ss(1.664,1.648,co[:,2]); _idx=np.where(_W>0.001)[0]
_moved=0; _st=np.zeros(len(co),int); _co0=co.copy()
for i in _idx:
    th,z_,r_=float(_th[i]),float(co[i,2]),float(_rr[i])
    hs=_hits(th,z_); hm=_hits(-th,z_)
    if not hs or r_<hs[0]-0.050: continue                                     # nothing there, or far inside
    r0=hs[0]; rm=hm[0] if hm else r0
    if len(hs)>=3 and r_<=hs[-1]+0.0008: continue                             # real skin lying under the old fringe: stays
    ax_=abs(co[i,0]); dz=z_-float(zline(ax_))+0.05*float(_ss(math.radians(42),math.radians(62),abs(th))); f_=_F(th,z_)   # no hairline lip on the sides
    hidden=r_<r0-0.0008
    if np.isnan(f_): f_=min(r0,rm)
    if dz<0 and not hidden and abs(r0-f_)<0.0012: continue                    # real forehead / temple skin stays as it is
    b_=float(_ss(0.006,0.026,dz))
    rt=(1-b_)*(f_+0.0075*float(_ss(0.0,0.010,dz)))+b_*0.5*(r0+rm)
    rn=r_+(rt-(0.0010 if hidden else 0.0)-r_)*_W[i]
    co[i,0]=_AX[0]+(co[i,0]-_AX[0])*rn/r_; co[i,1]=_AX[1]+(co[i,1]-_AX[1])*rn/r_; _moved+=1; _st[i]=2 if hidden else 1
print('hairline verts moved',_moved)
for i,v in enumerate(me.vertices): v.co=co[i]
# everything that lay over real skin (the old overhanging lip and its underside) is removed, and the slit that leaves
# between the skin's upper edge and the reshaped fringe is closed with new faces: one clean surface, no hidden layers
_del=[]
for p in me.polygons:
    vs=list(p.vertices)
    if max(_W[v] for v in vs)<0.02: continue
    cen=_co0[vs].mean(0); r_=math.hypot(cen[0]-_AX[0],cen[1]-_AX[1]); hs=_hits(math.atan2(cen[0]-_AX[0],-(cen[1]-_AX[1])),float(cen[2]))
    if len(hs)>=3 and r_>hs[-1]+0.0006: _del.append(p.index)
_bm=bmesh.new(); _bm.from_mesh(me); _bm.faces.ensure_lookup_table(); _bm.verts.ensure_lookup_table()
_old=set(_bm.faces)
bmesh.ops.delete(_bm,geom=[_bm.faces[i] for i in _del],context='FACES')
_old=set(f for f in _bm.faces)
_be=[e for e in _bm.edges if e.is_boundary and all(v.co.z>1.572 for v in e.verts)]
_ret=bmesh.ops.holes_fill(_bm,edges=_be,sides=0); _newf=list(_ret['faces'])
_tr=bmesh.ops.triangulate(_bm,faces=_newf); _newf=list(_tr['faces']); _ns=set(_newf)
_uv=_bm.loops.layers.uv.active
for f in _newf:
    f.smooth=True
    for l in f.loops:
        src=next((l2 for l2 in l.vert.link_loops if l2.face not in _ns),None)
        if src is not None: l[_uv].uv=src[_uv].uv
def _fill_uv(newf):
    ns=set(newf)
    for f in newf:
        f.smooth=True
        for l in f.loops:
            src=next((l2 for l2 in l.vert.link_loops if l2.face not in ns),None)
            if src is not None: l[_uv].uv=src[_uv].uv
# zip what is left of the slit, fill again, then relax the skin band under the hairline so no ledge remains
_bvs=list(set(v for e in _bm.edges if e.is_boundary for v in e.verts if v.co.z>1.572))
bmesh.ops.remove_doubles(_bm,verts=_bvs,dist=0.0035)
_be2=[e for e in _bm.edges if e.is_boundary and all(v.co.z>1.572 for v in e.verts)]
if _be2:
    _r2=bmesh.ops.holes_fill(_bm,edges=_be2,sides=0); _t2=bmesh.ops.triangulate(_bm,faces=list(_r2['faces'])); _fill_uv(list(_t2['faces']))
_left=[e for e in _bm.edges if e.is_boundary and all(v.co.z>1.572 for v in e.verts)]
bmesh.ops.recalc_face_normals(_bm,faces=_bm.faces[:])
_rv=[]
for v in _bm.verts:
    if not (1.584<v.co.z<1.625) or v.co.y>-0.02: continue
    th_=math.atan2(v.co.x-_AX[0],-(v.co.y-_AX[1])); dz_=v.co.z-float(zline(abs(v.co.x)))+0.05*float(_ss(math.radians(42),math.radians(62),abs(th_)))
    w_=float(_ss(0.0045,0.0005,dz_))*float(_ss(1.584,1.590,v.co.z))
    if w_>0.01: _rv.append((v,w_))
for _it in range(90):
    nr_={}
    for v,w_ in _rv:
        nb=[e.other_vert(v) for e in v.link_edges]
        if not nb: continue
        ra=sum(math.hypot(n.co.x-_AX[0],n.co.y-_AX[1]) for n in nb)/len(nb); r_=math.hypot(v.co.x-_AX[0],v.co.y-_AX[1]); nr_[v]=(r_,r_+(ra-r_)*0.5*w_)
    for v,(r_,rn_) in nr_.items():
        v.co.x=_AX[0]+(v.co.x-_AX[0])*rn_/r_; v.co.y=_AX[1]+(v.co.y-_AX[1])*rn_/r_
_fl=0
for f in _bm.faces:
    c_=f.calc_center_median()
    if c_.z<1.578 or c_.z>1.66 or c_.y>-0.02: continue
    f.normal_update(); rd=mathutils.Vector((c_.x-_AX[0],c_.y-_AX[1],0.0)).normalized()
    if f.normal.dot(rd)<-0.05: f.normal_flip(); _fl+=1
print('hairline faces turned outward',_fl)
print('hairline boundary edges',len(_be),'new faces',len(_newf),'after zip',len(_be2),'left open',len(_left),'relaxed verts',len(_rv))
_bm.to_mesh(me); _bm.free(); me.update()
co=np.array([v.co[:] for v in me.vertices]); print('hairline underside faces removed',len(_del),'verts now',len(co))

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
