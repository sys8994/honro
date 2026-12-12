# Damheo donor R3 — top-knot, loose strands, moustache and chin beard (exec'd by finish.py; d, me, arm, SCR, img available)
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
exec(open(os.path.dirname(hp)+'/hairtex.py').read())
rng=np.random.default_rng(11)
print('hair: head matrix identity',d.matrix_world==mathutils.Matrix.Identity(4))
co=np.array([v.co[:] for v in me.vertices]); polys=[tuple(p.vertices) for p in me.polygons]
bvh=BVHTree.FromPolygons([Vector(c) for c in co],polys)
# per-vertex scalp value from the painted mask (AgedUV)
mk=np.asarray(Image.open(SCR+'/scalp_mask.png').convert('L'),np.float32)[::-1]/255.0; R_=mk.shape[0]
uvl=me.uv_layers['AgedUV'].data; sv=np.zeros(len(co)); sn=np.zeros(len(co))
for l in me.loops:
    uv=uvl[l.index].uv; sv[l.vertex_index]+=mk[min(R_-1,int(uv.y*R_)),min(R_-1,int(uv.x*R_))]; sn[l.vertex_index]+=1
sv/=np.maximum(sn,1)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def front_y(x_,z_):
    h=bvh.ray_cast(Vector((x_,-0.4,z_)),Vector((0,1,0))); return h[0].y if h[0] else None
C=Vector((0,-0.012,1.592)); A=Vector((0,0.25,1.0)).normalized()
e1=Vector((0,-1,0)); e1=(e1-A*e1.dot(A)).normalized(); e2=A.cross(e1)
def dirv(phi,th): return (A*math.cos(th)+(e1*math.cos(phi)+e2*math.sin(phi))*math.sin(th))
def skull(phi,th):
    h=bvh.ray_cast(C,dirv(phi,th)); return (h[0],h[1]) if h[0] is not None else None
K=skull(0.0,0.0)[0]; print('hair: knot seat',[round(v,3) for v in K])
# ---------------- materials ----------------
def strand_material(name,pal,seed,W=512,H=1024,nstr=72,nclump=8,cdepth=0.34,spread=0.45,cvar=0.055):
    rgba,nrm=strand_tex(W,H,seed,pal,nstr,nclump,cdepth=cdepth,spread=spread,cvar=cvar)
    Image.fromarray((rgba*255+0.5).astype(np.uint8),'RGBA').save(SCR+'/%s_rgba.png'%name)
    Image.fromarray((nrm*255+0.5).astype(np.uint8),'RGB').save(SCR+'/%s_n.png'%name)
    m=bpy.data.materials.new('Damheo | '+name); nt=m.node_tree; nt.nodes.clear()
    out=nt.nodes.new('ShaderNodeOutputMaterial'); b=nt.nodes.new('ShaderNodeBsdfPrincipled')
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=img(SCR+'/%s_rgba.png'%name,'Damheo '+name+' | base colour')
    tn_=nt.nodes.new('ShaderNodeTexImage'); tn_.image=img(SCR+'/%s_n.png'%name,'Damheo '+name+' | normal',True)
    nm_=nt.nodes.new('ShaderNodeNormalMap'); nm_.inputs['Strength'].default_value=0.35
    rd=nt.nodes.new('ShaderNodeMath'); rd.operation='ROUND'
    L=nt.links.new
    L(t.outputs['Color'],b.inputs['Base Color']); L(t.outputs['Alpha'],rd.inputs[0]); L(rd.outputs[0],b.inputs['Alpha'])
    L(tn_.outputs['Color'],nm_.inputs['Color']); L(nm_.outputs['Normal'],b.inputs['Normal'])
    b.inputs['Roughness'].default_value=0.62; b.inputs['Metallic'].default_value=0.0
    L(b.outputs['BSDF'],out.inputs['Surface']); m.use_backface_culling=False
    try: m.blend_method='CLIP'; m.alpha_threshold=0.5
    except Exception: pass
    return m
M_hair=strand_material('hair strands',HAIR_PAL,3,nstr=96,nclump=8,cdepth=0.16,spread=0.35,cvar=0.04)
M_beard=strand_material('beard strands',BEARD_PAL,5,nstr=88,nclump=8,cdepth=0.12,spread=0.45,cvar=0.035)
M_cord=bpy.data.materials.new('Damheo | top-knot cord'); bb=M_cord.node_tree.nodes.get('Principled BSDF') if M_cord.node_tree else None
if bb is None:
    M_cord.use_nodes=True; bb=M_cord.node_tree.nodes.get('Principled BSDF')
bb.inputs['Base Color'].default_value=(0.165,0.10,0.062,1); bb.inputs['Roughness'].default_value=0.8
# ---------------- mesh builder ----------------
class MB:
    def __init__(s): s.v=[]; s.f=[]; s.uv=[]; s.mat=[]
    def grid(s,P,UV,mat,closed=False):
        # P[i][j] rows i, cols j ; UV same shape
        n=len(P); m=len(P[0]); base=len(s.v)
        for i in range(n):
            for j in range(m): s.v.append(tuple(P[i][j]))
        for i in range(n-1):
            for j in range(m-1):
                a=base+i*m+j; q=(a,a+1,a+m+1,a+m); s.f.append(q); s.uv.append([UV[i][j],UV[i][j+1],UV[i+1][j+1],UV[i+1][j]]); s.mat.append(mat)
    def build(s,name,mats):
        me_=bpy.data.meshes.new(name); me_.from_pydata(s.v,[],s.f); me_.update()
        for m in mats: me_.materials.append(m)
        ul=me_.uv_layers.new(name='UVMap'); k=0
        for pi,p in enumerate(me_.polygons):
            p.material_index=s.mat[pi]; p.use_smooth=True
            for li,l in enumerate(p.loop_indices): ul.data[l].uv=s.uv[pi][li]
        o=bpy.data.objects.new(name,me_); d.users_collection[0].objects.link(o)
        vg=o.vertex_groups.new(name='head'); vg.add(list(range(len(s.v))),1.0,'REPLACE')
        o.parent=arm; md=o.modifiers.new('Armature','ARMATURE'); md.object=arm
        return o
def clear_of_head(p,clear):
    loc,nrm,idx,dist=bvh.find_nearest(p)
    if loc is None: return p
    inside=(p-loc).dot(nrm)<0
    if inside or dist<clear: return loc+nrm*clear
    return p
def catmull(pts,n):
    P=[Vector(p) for p in pts]; P=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; out=[]
    segs=len(P)-3
    for k in range(n):
        t=k/(n-1)*segs; i=min(int(t),segs-1); f=t-i; p0,p1,p2,p3=P[i:i+4]
        out.append(0.5*((2*p1)+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f**3))
    return out
def ribbon(mb,pts,w0,w1,mat,u0,du,v0,v1,n=14,curve=0.35,clear=0.0035,across=3,wmid=None,out_bias=None,vtent=False):
    cl=catmull(pts,n); cl=[clear_of_head(p,clear) if k>0 else p for k,p in enumerate(cl)]
    P=[];UV=[]
    for k,p in enumerate(cl):
        t=k/(n-1); tg=(cl[min(k+1,n-1)]-cl[max(k-1,0)]).normalized()
        o=Vector((p.x,p.y-C.y,0.0)); o=o.normalized() if o.length>1e-5 else Vector((0,-1,0))
        if out_bias is not None: o=(o+Vector(out_bias)).normalized()
        sd=tg.cross(o); sd=sd.normalized() if sd.length>1e-5 else Vector((1,0,0)); o2=sd.cross(tg).normalized()
        w=(w0+(w1-w0)*t) if wmid is None else (w0+(wmid-w0)*t*2 if t<0.5 else wmid+(w1-wmid)*(t-0.5)*2)
        row=[];ruv=[]
        for a in range(across):
            s_=a/(across-1)*2-1
            row.append(p+sd*(s_*w*0.5)+o2*(curve*w*0.5*(1-s_*s_)))
            ruv.append((u0+du*(a/(across-1)),(0.10+0.80*math.sin(math.pi*t)**0.7) if vtent else v0+(v1-v0)*t))
        P.append(row);UV.append(ruv)
    mb.grid(P,UV,mat)
# ---------------- top-knot: gathered base + bun + cord (the rest of the hair is painted on the head) ----------------
mb=MB(); KB=K+A*0.020
TB=0.50; NA=48; rows=9; P=[];UV=[]
for j in range(rows):
    f_=j/(rows-1); row=[];ruv=[]
    for a in range(NA+1):
        phi=2*math.pi*a/NA; rad=(e1*math.cos(phi)+e2*math.sin(phi))
        p0,n0=skull(phi,TB*(1-0.55*f_)); base=p0+n0.normalized()*(0.0010*f_-0.0010)     # starts flush with the head, hugs it, then lifts
        top=KB+rad*0.0160
        q=base.lerp(top,float(ss(0.25,1.0,f_))**1.3)
        row.append(q); ruv.append((a/NA*3.0,0.58+0.36*f_))
    P.append(row);UV.append(ruv)
mb.grid(P,UV,0)
BC=KB+A*0.027+Vector((0,0.006,0))
nb_a,nb_t=28,14; P=[];UV=[]
for j in range(nb_t):
    th=math.pi*(j/(nb_t-1)); row=[];ruv=[]
    for a in range(nb_a+1):
        phi=2*math.pi*a/nb_a
        lump=1+0.06*math.sin(3*phi+1.0+2*th)+0.04*math.sin(7*phi+th*3)
        rr=0.0335*lump; rz=0.0265*(1+0.05*math.sin(2*phi+0.5))
        q=BC+(e1*math.cos(phi)+e2*math.sin(phi))*(rr*math.sin(th))+A*(rz*math.cos(th))
        row.append(q); ruv.append((a/nb_a*2.0+0.45*j/(nb_t-1),0.62+0.30*(j/(nb_t-1))))
    P.append(row);UV.append(ruv)
mb.grid(P,UV,0)
for kk,(off,tilt) in enumerate(((0.0,0.10),(0.0048,-0.12))):
    P=[];UV=[]; nt_a,nt_b=28,7
    ax2=(A+e2*tilt).normalized(); f1=(e1-ax2*e1.dot(ax2)).normalized(); f2=ax2.cross(f1)
    for a in range(nt_a+1):
        phi=2*math.pi*a/nt_a; row=[];ruv=[]
        cen=KB+A*(0.0020+off)+(f1*math.cos(phi)+f2*math.sin(phi))*0.0190
        for b_ in range(nt_b+1):
            ps=2*math.pi*b_/nt_b
            row.append(cen+(f1*math.cos(phi)+f2*math.sin(phi))*(0.0028*math.cos(ps))+ax2*(0.0028*math.sin(ps))); ruv.append((0.5,0.5))
        P.append(row);UV.append(ruv)
    mb.grid(P,UV,1)
# ---------------- a few loose strands (portrait: temples and one long wisp) ----------------
def lock(pts,w0,w1,v0=0.80,v1=0.10,side=1,wave=0.0025,**kw):
    pts=[Vector((side*x_,y_,z_)) for x_,y_,z_ in pts]
    cl=catmull(pts,9); ph=rng.uniform(0,6.28); out=[]
    for i_,p in enumerate(cl):
        f_=i_/8; o=Vector((p.x,p.y-C.y,0)).normalized(); tg=(cl[min(i_+1,8)]-cl[max(i_-1,0)]).normalized(); sd=tg.cross(o)
        out.append(p+sd*(wave*f_*math.sin(5.0*f_+ph))+o*(wave*0.6*f_*math.sin(4.0*f_+ph*1.7)))
    ribbon(mb,out,w0,w1,0,rng.uniform(0,1),w0/0.012*0.085,v0,v1,curve=0.45,across=4,**kw)
def root(x_,y_,z_,sink=0.003):
    loc,nrm,_,_=bvh.find_nearest(Vector((x_,y_,z_))); p=loc-nrm*sink; return (p.x,p.y,p.z)
def root_in_hair(x_,y_,z_,sink=0.004):
    # walk up/back until the nearest head vertex is painted hair, so the strand never starts on bare skin
    for k_ in range(10):
        q=Vector((x_,y_+0.0015*k_,z_+0.003*k_)); loc,nrm,_,_=bvh.find_nearest(q)
        j=int(np.argmin(((co-np.array(loc))**2).sum(1)))
        if sv[j]>0.85: break
    p=loc-nrm*sink; print('hair: strand root',[round(v,4) for v in p],'steps',k_); return (p.x,p.y,p.z)
def surf(x_,y_,z_,lift):
    loc,nrm,_,_=bvh.find_nearest(Vector((x_,y_,z_))); p=loc+nrm*lift; return (p.x,p.y,p.z)
# loose strands as solid tapered locks (root sunk in the painted hair, bowing off the face, pointed tip)
def spike(pts,w0,u0,thick=0.42,n=16,seg=6,bias=(0,-0.8,0)):
    cl=catmull([Vector(p) for p in pts],n); P=[];UV=[]
    for k,p in enumerate(cl):
        t=k/(n-1); tg=(cl[min(k+1,n-1)]-cl[max(k-1,0)]).normalized()
        o=Vector((p.x,p.y-C.y,0.0)).normalized(); o=(o+Vector(bias)).normalized()
        sd=tg.cross(o).normalized(); o2=sd.cross(tg).normalized()
        w=max(0.0005,w0*(0.55+0.45*min(1.0,t/0.18))*(1-t)**0.75)
        row=[];ruv=[]
        for a_ in range(seg+1):
            an=2*math.pi*a_/seg
            row.append(p+sd*(0.5*w*math.cos(an))+o2*(0.5*w*thick*math.sin(an)))
            ruv.append((u0+0.16*a_/seg,0.95-0.30*t))
        P.append(row);UV.append(ruv)
    mb.grid(P,UV,0)
for sd_,zend,w_,u_ in ((1,1.497,0.0095,0.12),(-1,1.512,0.0085,0.55)):
    spike([root_in_hair(sd_*0.060,-0.070,1.600),surf(sd_*0.067,-0.079,1.578,0.005),surf(sd_*0.072,-0.081,1.552,0.009),
           surf(sd_*0.071,-0.083,(1.552+zend)/2,0.010),surf(sd_*0.065,-0.086,zend,0.007)],w_,u_)
# one thinner strand from the front hairline falling past the outer brow (character's left)
spike([root_in_hair(0.046,-0.090,1.607),surf(0.054,-0.094,1.590,0.004),surf(0.060,-0.093,1.570,0.006),surf(0.062,-0.091,1.550,0.007),surf(0.060,-0.092,1.533,0.006)],0.0055,0.33,n=14)
hair=mb.build('Hair | top-knot and loose strands',[M_hair,M_cord])
# ---------------- beard: moustache + chin beard only (no jaw-line beard) ----------------
bb_=MB()
ych=lambda z_: front_y(0.0,z_)
for s_ in (1,-1):
    for (path,w0,wm,w1,yo) in (
        (((-0.0050,1.4998),(0.0050,1.4998),(0.0130,1.4976),(0.0205,1.4936),(0.0265,1.4880),(0.0295,1.4812),(0.0298,1.4765)),0.0086,0.0068,0.0018,0.0026),
        (((-0.0050,1.4962),(0.0050,1.4962),(0.0125,1.4942),(0.0198,1.4905),(0.0255,1.4852),(0.0278,1.4802)),0.0064,0.0050,0.0016,0.0032),
        (((-0.0040,1.5026),(0.0045,1.5026),(0.0130,1.5008),(0.0220,1.4970),(0.0283,1.4910),(0.0305,1.4855)),0.0044,0.0040,0.0014,0.0020)):
        pts=[]
        for (x_,z_) in path:
            yy=front_y(s_*x_,z_); pts.append((s_*x_,yy-yo,z_))
        ribbon(bb_,pts,w0,w1,0,rng.uniform(0,1),0.18,0.95,0.30,n=14,curve=0.40,clear=0.0016,wmid=wm,out_bias=(0,-1.2,0),across=4)
rings=[(1.4775,0.0085,0.0040,0.0000),(1.4690,0.0170,0.0085,0.0030),(1.4580,0.0225,0.0150,0.0070),(1.4460,0.0220,0.0175,0.0095),
       (1.4350,0.0180,0.0145,0.0080),(1.4250,0.0125,0.0105,0.0055),(1.4165,0.0065,0.0060,0.0030),(1.4110,0.0015,0.0015,0.0008)]
y_ref=ych(1.456)
P=[];UV=[]; nr=20
rings=[((z_ if z_>1.458 else 1.458-(1.458-z_)*0.80),a_*0.94,b_*0.90,back) for (z_,a_,b_,back) in rings]
for k_,(z_,a_,b_,back) in enumerate(rings):
    yf=ych(z_) if z_>1.454 else y_ref+(1.454-z_)*0.12
    cy=yf+back-0.0040
    row=[];ruv=[]
    for a in range(nr+1):
        ang=2*math.pi*a/nr
        wob=1+0.05*math.sin(3*ang+k_)+0.04*math.sin(5*ang+2*k_)
        row.append(Vector((a_*math.sin(ang)*wob,cy+b_*(1-math.cos(ang))*0.5*wob-0.0040,z_)))
        ruv.append((a/nr*0.8,0.92-0.78*(k_/(len(rings)-1))**0.8))
    P.append(row);UV.append(ruv)
bb_.grid(P,UV,0)
beard=bb_.build('Beard | moustache and pointed chin beard',[M_beard])
for o in (hair,beard):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
print('hair: tris',sum(len(p.vertices)-2 for o in (hair,beard) for p in o.data.polygons))
