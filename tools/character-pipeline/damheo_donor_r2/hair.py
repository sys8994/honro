# Damheo donor R2 — hair / beard geometry (exec'd by finish.py; d, me, arm, SCR, img available)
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
C=Vector((0,-0.012,1.592)); K=Vector((0,0.024,1.673)); A=(K-C).normalized()
e1=Vector((0,-1,0)); e1=(e1-A*e1.dot(A)).normalized(); e2=A.cross(e1)
def dirv(phi,th): return (A*math.cos(th)+(e1*math.cos(phi)+e2*math.sin(phi))*math.sin(th))
def skull(phi,th):
    h=bvh.ray_cast(C,dirv(phi,th))
    if h[0] is None: return None
    p=polys[h[2]]; w=np.array([1/(1e-6+(Vector(co[i])-h[0]).length) for i in p]); return h[0],h[1],float((sv[list(p)]*w).sum()/w.sum())
NA=144; TH=np.linspace(0.30,2.8,260)
HL_Y=[-0.200,-0.100,-0.085,-0.066,-0.052,-0.004,0.012,0.030,0.045,0.200]
HL_Z=[ 1.611, 1.611, 1.604, 1.578, 1.558, 1.577,1.532,1.508,1.497,1.497]
def zline(y_): return float(np.interp(y_,HL_Y,HL_Z))
thh=np.zeros(NA)
for a in range(NA):
    phi=2*math.pi*a/NA; last=0.3
    for th in TH:
        r=skull(phi,th)
        if r is None: break
        if r[0].z<zline(r[0].y): break
        last=th
    thh[a]=last
k=np.exp(-0.5*(np.arange(-6,7)/1.6)**2); k/=k.sum()
thh=np.convolve(np.concatenate([thh[-6:],thh,thh[:6]]),k,'valid')
phis=2*np.pi*np.arange(NA)/NA
pw=((phis+np.pi)%(2*np.pi))-np.pi
thh=thh-0.028*np.exp(-((np.abs(pw)-0.62)/0.22)**2)+0.012*np.exp(-(pw/0.16)**2)+0.006*np.sin(7*phis+1.3)*np.clip(np.cos(phis),0,1)
hl=[skull(p_,t_)[0] for p_,t_ in zip(phis,thh)]
print('hair: hairline front',[round(v,3) for v in hl[0]],'side',[round(v,3) for v in hl[NA//4]],'back',[round(v,3) for v in hl[NA//2]])
np.save(SCR+'/hairline.npy',np.array([h[:] for h in hl]))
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
M_hair=strand_material('hair strands',HAIR_PAL,3,nstr=96,nclump=8,cdepth=0.26)
M_beard=strand_material('beard strands',BEARD_PAL,5,nstr=88,nclump=8,cdepth=0.07,spread=0.28,cvar=0.035)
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
# ---------------- hair cap ----------------
mb=MB(); NT=34
ph_h=rng.uniform(0,6.28,6)
KB=K+A*0.027
def cap_point(phi,t,extra=0.0):
    ai=phi/(2*math.pi)*NA; i0=int(math.floor(ai))%NA; f_=ai-math.floor(ai); thm=thh[i0]*(1-f_)+thh[(i0+1)%NA]*f_
    th=max(0.02,t*thm); r=skull(phi,th); p,nrm=r[0],r[1]
    dv=dirv(phi,th); n_=(Vector(nrm)*0.5+dv*0.5).normalized()
    if n_.dot(dv)<0: n_=dv
    slen=(1-t)*thm*0.095
    fw_=max(0.0,math.cos(phi))**1.2; bw=max(0.0,-math.cos(phi))
    low=float(ss(1.57,1.52,p.z))
    T0=0.0135+0.0085*fw_+0.0035*bw-0.006*low
    cl_=1+0.20*math.sin(5*phi+ph_h[0]+2.2*t)+0.13*math.sin(9*phi+ph_h[1]-3.0*t)+0.08*math.sin(17*phi+ph_h[2]+5*t)+0.05*math.sin(31*phi+ph_h[3]+9*t)
    rise=float(ss(0.0,0.040,slen))**1.25
    T=(0.0006+T0*cl_*rise+extra*min(1.0,rise*3))*(1-0.40*float(ss(0.55,0.12,t)))
    q=p+n_*T
    w=float(ss(0.30,0.06,t))
    tgt=KB+(e1*math.cos(phi)+e2*math.sin(phi))*0.0165-A*0.002
    return q.lerp(tgt,w),slen
P=[];UV=[]
def hang(phi): c_=math.cos(phi); return 0.002+0.016*float(ss(0.35,-0.25,c_))+0.006*float(ss(-0.3,-0.9,c_))
for j in range(NT+4):
    row=[];ruv=[]
    for a in range(NA+1):
        phi=phis[a%NA]; thm=thh[a%NA]; H_=hang(phi)
        t=j/(NT-1) if j<NT else 1+((j-NT+1)/4)*H_/(thm*0.095)
        if j<NT: q,slen=cap_point(phi,t)
        else:
            q,_=cap_point(phi,1.0); e_=(j-NT+1)/4; slen=-e_*H_
            q=clear_of_head(q+Vector((0,0,-e_*H_))+Vector((q.x,q.y-C.y,0)).normalized()*(0.0015+0.002*e_),0.0028)
        vh=0.36+0.18*float(ss(0.6,0.0,math.cos(phi)))
        vv=vh+(0.97-vh)*float(ss(0.0,0.10,slen)) if slen>=0 else vh+(slen/H_)*(vh-0.05)
        row.append(q); ruv.append((a/NA*5.0+0.30*math.sin(phi)*(1-min(t,1.0)),vv))
    P.append(row);UV.append(ruv)
mb.grid(P,UV,0)
# overlay locks: broad swept strands lying over the cap (layered depth, irregular silhouette)
for kk in range(26):
    phi0=rng.uniform(0,6.28); sw=rng.uniform(-0.30,0.30); t0=rng.uniform(0.55,0.92); t1=rng.uniform(0.36,0.50)
    ex=rng.uniform(0.002,0.006); pts=[]
    for i_ in range(8):
        f_=i_/7; t=t0+(t1-t0)*f_
        q,_=cap_point((phi0+sw*f_+0.06*math.sin(6*f_+kk))%(2*math.pi),min(t,1.0),ex+0.002*math.sin(3.1*f_))
        if t>1.0: q=q+Vector((0,0,-(t-1.0)*0.25))
        pts.append(q)
    w0=rng.uniform(0.012,0.026)
    ribbon(mb,pts,w0*0.5,w0*0.5,0,rng.uniform(0,1),w0/0.012*0.085,0.0,1.0,n=18,curve=0.22,clear=0.0,wmid=w0,vtent=True)
# ---------------- top-knot bun + cord ----------------
BC=KB+A*0.031+Vector((0,0.008,0))
nb_a,nb_t=28,14; P=[];UV=[]
for j in range(nb_t):
    th=math.pi*(j/(nb_t-1)); row=[];ruv=[]
    for a in range(nb_a+1):
        phi=2*math.pi*a/nb_a
        lump=1+0.07*math.sin(3*phi+1.0+2*th)+0.05*math.sin(7*phi+th*3)
        rr=0.0390*lump; rz=0.0300*(1+0.06*math.sin(2*phi+0.5))
        q=BC+(e1*math.cos(phi)+e2*math.sin(phi))*(rr*math.sin(th))+A*(rz*math.cos(th))
        row.append(q); ruv.append((a/nb_a*2.0+0.45*j/(nb_t-1),0.62+0.30*(j/(nb_t-1))))
    P.append(row);UV.append(ruv)
mb.grid(P,UV,0)
for kk,(off,tilt) in enumerate(((0.0,0.10),(0.0050,-0.12))):
    P=[];UV=[]; nt_a,nt_b=28,7
    ax2=(A+e2*tilt).normalized(); f1=(e1-ax2*e1.dot(ax2)).normalized(); f2=ax2.cross(f1)
    for a in range(nt_a+1):
        phi=2*math.pi*a/nt_a; row=[];ruv=[]
        cen=KB+A*(0.0030+off)+(f1*math.cos(phi)+f2*math.sin(phi))*0.0235
        for b_ in range(nt_b+1):
            ps=2*math.pi*b_/nt_b
            row.append(cen+(f1*math.cos(phi)+f2*math.sin(phi))*(0.0030*math.cos(ps))+ax2*(0.0030*math.sin(ps))); ruv.append((0.5,0.5))
        P.append(row);UV.append(ruv)
    mb.grid(P,UV,1)
# loose ends out of the knot
for kk in range(0):
    phi=rng.uniform(1.6,4.7); rad=(e1*math.cos(phi)+e2*math.sin(phi)); tng=A.cross(rad)
    p0=BC+rad*0.030+A*0.006; ln=rng.uniform(0.030,0.050)
    p1=p0+(rad*0.6+tng*0.8).normalized()*ln*0.5-A*0.004; p2=p1+(rad*0.3+tng*0.6-A*0.8).normalized()*ln*0.5
    ribbon(mb,[p0,p1,p2],0.010,0.004,0,rng.uniform(0,1),0.10,0.70,0.06,n=8,clear=0.0)
# ---------------- loose locks ----------------
def lock(pts,w0,w1,u=None,du=None,v0=0.93,v1=0.10,side=1,wave=0.003,**kw):
    pts=[Vector((side*x_*0.95,y_,z_)) for x_,y_,z_ in pts]
    cl=catmull(pts,9); ph=rng.uniform(0,6.28); out=[]
    for i_,p in enumerate(cl):
        f_=i_/8; o=Vector((p.x,p.y-C.y,0)).normalized(); tg=(cl[min(i_+1,8)]-cl[max(i_-1,0)]).normalized(); sd=tg.cross(o)
        out.append(p+sd*(wave*f_*math.sin(5.5*f_+ph))+o*(wave*0.6*f_*math.sin(4.0*f_+ph*1.7)))
    du=du or (w0/0.012*0.085)
    ribbon(mb,out,w0,w1,0,rng.uniform(0,1) if u is None else u,du,v0,v1,curve=0.45,across=4,**kw)
for s_ in (1,-1):
    j=lambda a: a*(1+rng.uniform(-0.006,0.006))
    lock([(0.058,-0.066,1.600),(0.072,-0.071,1.572),(0.0765,-0.072,1.535),(0.073,-0.075,j(1.492))],0.018,0.003,side=s_,n=16,v0=0.80,v1=0.12)     # sideburn lock
    lock([(0.074,0.006,1.572),(0.084,0.014,1.535),(0.084,0.020,1.498),(0.078,0.020,j(1.468))],0.014,0.003,side=s_,n=14,v0=0.80,v1=0.10)       # behind the ear
# character's left (viewer-right in the portrait): long thin lock floating outside the cheek to chin level
lock([(0.050,-0.094,1.606),(0.070,-0.104,1.604),(0.088,-0.094,1.565),(0.094,-0.086,1.510),(0.090,-0.084,1.462)],0.012,0.002,side=1,n=20,clear=0.007,v0=0.75,v1=0.10,wave=0.004)
lock([(0.034,-0.112,1.611),(0.050,-0.122,1.606),(0.063,-0.110,1.578),(0.067,-0.104,1.550)],0.010,0.002,side=1,n=16,clear=0.006,v0=0.75,v1=0.10)
# character's right (viewer-left): temple strands in front of the ear
lock([(0.046,-0.098,1.608),(0.064,-0.104,1.602),(0.078,-0.092,1.572),(0.083,-0.084,1.540),(0.082,-0.082,1.512)],0.011,0.002,side=-1,n=18,clear=0.006,v0=0.75,v1=0.10)
hair=mb.build('Hair | swept top-knot and loose strands',[M_hair,M_cord])
# ---------------- beard ----------------
bb_=MB()
ych=lambda z_: front_y(0.0,z_)
print('hair: chin front y',[(z_,round(ych(z_),4)) for z_ in (1.50,1.49,1.48,1.47,1.46,1.45,1.44)])
# moustache: two drooping lobes
for s_ in (1,-1):
    for (path,w0,wm,w1,yo) in (
        (((-0.0010,1.5040),(0.012,1.5015),(0.023,1.4945),(0.0300,1.4840),(0.0325,1.4720),(0.0320,1.4640)),0.011,0.0115,0.004,0.0036),
        (((-0.0005,1.5000),(0.013,1.4980),(0.022,1.4925),(0.0280,1.4840),(0.0300,1.4750)),0.009,0.009,0.004,0.0042),
        (((0.0040,1.5075),(0.015,1.5050),(0.026,1.4985),(0.0335,1.4880),(0.0360,1.4760)),0.008,0.008,0.003,0.0028)):
        pts=[]
        for (x_,z_) in path:
            x_=x_*0.95; yy=front_y(s_*x_,z_); pts.append((s_*x_,yy-yo,z_))
        ribbon(bb_,pts,w0,w1,0,rng.uniform(0,1),0.20,0.95,0.14,n=14,curve=0.6,clear=0.0022,wmid=wm,out_bias=(0,-1.2,0),across=4)
# chin beard + long pointed goatee: lofted rings
rings=[(1.4790,0.0120,0.0055,0.0000),(1.4680,0.0235,0.0135,0.0035),(1.4540,0.0290,0.0220,0.0090),(1.4410,0.0270,0.0215,0.0110),
       (1.4290,0.0215,0.0170,0.0090),(1.4180,0.0150,0.0120,0.0060),(1.4090,0.0085,0.0070,0.0035),(1.4020,0.0025,0.0025,0.0010)]
y_ref=ych(1.460)
P=[];UV=[]; nr=20
for k_,(z_,a_,b_,back) in enumerate(rings):
    yf=ych(z_) if z_>1.458 else y_ref+ (1.458-z_)*0.10          # front of the chin; below the chin hang slightly back
    cy=yf+back+0.0005-0.0045+b_*0.0                              # ring centre a little behind the front surface
    row=[];ruv=[]
    for a in range(nr+1):
        ang=2*math.pi*a/nr
        wob=1+0.06*math.sin(3*ang+k_)+0.05*math.sin(5*ang+2*k_)
        row.append(Vector((0.95*a_*math.sin(ang)*wob,cy+b_*(1-math.cos(ang))*0.5*wob+ (-0.0045),z_)))
        ruv.append((a/nr*1.0,0.90-0.85*(k_/(len(rings)-1))**0.62))
    P.append(row);UV.append(ruv)
bb_.grid(P,UV,0)
# jaw beard: thin shell from the chin beard to the sideburn, frayed at both borders
AX=Vector((0,-0.030,0))
for s_ in (1,-1):
    P=[];UV=[]; na_=22; nk=7
    for ia in range(na_):
        f_=ia/(na_-1); al=math.radians(22+78*f_)           # 22 deg (beside chin) .. 100 deg (in front of ear)
        dx,dy=s_*math.sin(al),-math.cos(al)
        ztop=np.interp(f_,[0,0.25,0.6,1.0],[1.4900,1.4960,1.5200,1.5680]); zjaw=np.interp(f_,[0,0.3,0.7,1.0],[1.4400,1.4500,1.4760,1.5080])
        zbot=zjaw+0.001
        row=[];ruv=[]; lastp=None
        for kq in range(nk):
            g_=kq/(nk-1); z_=ztop+(zbot-ztop)*g_
            o_=Vector((AX.x+dx*0.3,AX.y+dy*0.3,z_)); h=bvh.ray_cast(o_,Vector((-dx,-dy,0)))
            if h[0] is not None and z_>zjaw-0.001 and (h[0]-o_).length<0.26:
                q=h[0]+Vector((dx,dy,0))*0.0028; lastp=q.copy()
            else:
                q=Vector((lastp.x,lastp.y,z_)) if lastp is not None else Vector((dx*0.07,AX.y+dy*0.07,z_))
            row.append(q); ruv.append((f_*2.2+0.3*s_,0.07+0.50*math.sin(math.pi*min(1.0,0.12+g_*0.80))))
        P.append(row);UV.append(ruv)
    bb_.grid(P,UV,0)
beard=bb_.build('Beard | moustache and pointed chin beard',[M_beard])
for o in (hair,beard):
    for x in bpy.context.view_layer.objects: x.select_set(False)
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
print('hair: tris',sum(len(p.vertices)-2 for o in (hair,beard) for p in o.data.polygons))
