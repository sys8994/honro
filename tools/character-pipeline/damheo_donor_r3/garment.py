# Damheo garment pass (rev 4): the robe front is rebuilt after the approved portrait and character sheet.
#   - light inner robe front panel from the belt to the neck
#   - crossed Y collar of the inner robe hugging the neck (wearer's left over right)
#   - dark outer coat collar/lapel bands from behind the neck down both front edges
# Built in rest pose; skin weights are taken from the torso shell so the pieces follow it.
# exec'd by finish.py (bpy open on the working file) or run standalone:  python3 -I garment.py -- in.blend out.blend
import bpy, bmesh, math, sys, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
_standalone = '--' in sys.argv and __name__ == '__main__' and sys.argv[sys.argv.index('--')+1:][0].endswith('.blend') and 'GARMENT_EXEC' not in globals()
if _standalone:
    _a = sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.open_mainfile(filepath=_a[0])
arm = bpy.data.objects['damheo | Armature']; _pp = arm.data.pose_position
arm.data.pose_position = 'REST'; bpy.context.view_layer.update()
SH = bpy.data.objects['Robe | woven waist and shoulders']; HD = bpy.data.objects['Head | donor']
MAT = bpy.data.materials['Damheo | cloth, skin and wood']
for _n in ('Robe | crossed collar', 'Robe | underlap', 'Robe | inner chest beneath the wrap'):
    _o = bpy.data.objects.get(_n)
    if _o: bpy.data.objects.remove(_o, do_unlink=True)

C_PANEL = (0.36, 0.315, 0.245); C_BAND = (0.46, 0.405, 0.32); C_LAPEL = (0.032, 0.030, 0.028)
W_IN = 0.032           # inner collar band width
W_LAP = 0.046          # outer coat lapel width
CAP_R = 0.040          # shoulder ball radius kept inside the sleeve
def _srgb(c): return 12.92*c if c <= 0.0031308 else 1.055*c**(1/2.4)-0.055
def lap_x(z): return 0.060 + 0.004*min(1.0, max(0.0, (1.39-z)/0.43))      # inner edge of the lapel on the front
def zv(x):             # neckline of the inner robe seen from the front (V point at the centre)
    ax = abs(x); return 1.345 + 1.52*ax if ax <= 0.048 else 1.418 + 0.4*(ax-0.048)

# ---- 1. make the neck opening of the torso shell symmetric (the old wrap left the wearer's right side lower)
me = SH.data; MW = SH.matrix_world; MWi = MW.inverted()
bm = bmesh.new(); bm.from_mesh(me)
rim = [v for v in bm.verts if any(len(e.link_faces) == 1 for e in v.link_edges) and (MW@v.co).z > 1.2]
def th_of(p): return math.degrees(math.atan2(p.x, -p.y))
L = sorted([(th_of(MW@v.co), (MW@v.co).copy()) for v in rim if (MW@v.co).x >= -1e-6], key=lambda t: t[0])
def rim_at(th):        # left-side rim position at angle th (0 front .. 180 back)
    th = min(max(th, L[0][0]), L[-1][0])
    for (a, pa), (b, pb) in zip(L, L[1:]):
        if a <= th <= b:
            f = (th-a)/(b-a) if b > a else 0; return pa.lerp(pb, f)
    return L[-1][1].copy()
for v in rim:
    p = MW@v.co; t = th_of(p)
    if -100 < t < -45:
        q = rim_at(-t); v.co = MWi@Vector((-q.x, q.y, q.z))
def sst(t): t = min(1.0, max(0.0, t)); return t*t*(3-2*t)
bvM = BVHTree.FromBMesh(bm); nsym = 0
for v in bm.verts:           # the surface below that part of the rim follows the wearer's left side as well
    p = MW@v.co
    if -0.13 < p.x < -0.03 and p.z > 1.32 and p.y < 0.02:
        q = Vector((-p.x, p.y, p.z)); loc, n, _, dist = bvM.find_nearest(MWi@q); loc = MW@loc
        if loc.x > 0.01 and dist < 0.03 and (q-loc).dot(n) < 0:
            w = sst((p.z-1.32)/0.04)*sst((-p.x-0.03)/0.02)*sst((0.13+p.x)/0.02)*sst((0.02-p.y)/0.02)
            v.co = MWi@p.lerp(Vector((-loc.x, loc.y, loc.z)), w); nsym += 1
bm.to_mesh(me); bm.free(); me.update(); print('garment: right neck side verts symmetrised', nsym)

def rim_s(th):         # the same, radius smoothed (the coat collar must not copy every bump of the old rim)
    P = [rim_at(min(180.0, max(0.0, th+d))) for d in (-24, -12, 0, 12, 24)]
    r = sum(math.hypot(p.x, p.y) for p in P)/5; q = rim_at(th); k = r/max(1e-6, math.hypot(q.x, q.y))
    return Vector((q.x*k, q.y*k, q.z)) if th >= 60 else q
dg = bpy.context.evaluated_depsgraph_get()
bvS = BVHTree.FromObject(SH, dg); bvH = BVHTree.FromObject(HD, dg)
def front(bv, x, z):
    h = bv.ray_cast(Vector((x, -1.0, z)), Vector((0, 1, 0)))
    return h[0].y if h[0] is not None and h[0].y < 0.0 else None

# ---- 2. front surface F(x,z) of the inner robe: on the shell below the chest, on the skin at the neckline, smooth in between
xs = np.linspace(-0.108, 0.108, 73); zs = np.linspace(0.90, 1.44, 181)
V = np.zeros((len(zs), len(xs))); D = np.zeros(V.shape, bool)
YS = np.full(V.shape, np.nan)
for j, z in enumerate(zs):
    off = 0.0025 + 0.0025*min(1.0, max(0.0, (z-0.97)/0.05))
    for i, x in enumerate(xs):
        ys = front(bvS, x, z); yh = front(bvH, x, z)
        if ys is not None: YS[j, i] = ys
        if ys is not None and (z <= 1.24 or abs(x) >= 0.068): V[j, i] = ys-off; D[j, i] = True
        elif yh is not None and zv(x)-0.006 <= z <= 1.432: V[j, i] = yh-0.007; D[j, i] = True
free = ~D; V[free] = -0.07
for _ in range(6000):
    P = np.pad(V, 1, mode='edge'); A = 0.25*(P[:-2, 1:-1]+P[2:, 1:-1]+P[1:-1, :-2]+P[1:-1, 2:])
    V[free] = A[free]
for j, z in enumerate(zs):      # near the neck the front is made symmetric (the old wrap had the right side further forward)
    f = min(1.0, max(0.0, (z-1.30)/0.03))
    if f > 0: V[j] = V[j]*(1-f)+np.maximum(V[j], V[j, ::-1])*f
def Fq(x, z):
    fx = (min(max(x, xs[0]), xs[-1])-xs[0])/(xs[1]-xs[0]); fz = (min(max(z, zs[0]), zs[-1])-zs[0])/(zs[1]-zs[0])
    i = min(int(fx), len(xs)-2); j = min(int(fz), len(zs)-2); a = fx-i; b = fz-j
    return (V[j, i]*(1-a)+V[j, i+1]*a)*(1-b)+(V[j+1, i]*(1-a)+V[j+1, i+1]*a)*b

# shell faces that would show through the new front are pushed just behind it
bm = bmesh.new(); bm.from_mesh(me); npush = 0
for v in bm.verts:
    p = MW@v.co
    if p.y < 0 and abs(p.x) < 0.10 and 0.90 < p.z < 1.44:
        lim = Fq(p.x, p.z)+0.003
        if p.y < lim: p.y = lim; v.co = MWi@p; npush += 1
bm.to_mesh(me); bm.free(); me.update()

# ---- helpers: weights from the shell, object creation, ribbons
kd = KDTree(len(me.vertices));
for v in me.vertices: kd.insert(MW@v.co, v.index)
kd.balance(); SG = {g.index: g.name for g in SH.vertex_groups}
kdh = KDTree(len(HD.data.vertices))
for v in HD.data.vertices: kdh.insert(HD.matrix_world@v.co, v.index)
kdh.balance(); HG = {g.index: g.name for g in HD.vertex_groups}
def wts(p, neck=0.0):
    w = {}
    near = kd.find_n(p, 3); tot = sum(1.0/(d+1e-4) for _, _, d in near)
    for _, idx, d in near:
        for g in me.vertices[idx].groups: w[SG[g.group]] = w.get(SG[g.group], 0)+(1-neck)*g.weight/(d+1e-4)/tot
    if neck > 0:
        _, idx, _ = kdh.find(p)
        for g in HD.data.vertices[idx].groups: w[HG[g.group]] = w.get(HG[g.group], 0)+neck*g.weight
    s = sum(w.values()) or 1.0; return {k: v/s for k, v in w.items() if v/s > 0.01}
def mk(name, verts, faces, col, thick, outward, neckf=None):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in verts], [], faces); m.update()
    n0 = sum((p.normal for p in m.polygons), Vector()); c0 = sum((Vector(v) for v in verts), Vector())/len(verts)
    flip = sum(1 if p.normal.dot(outward(p.center)) < 0 else -1 for p in m.polygons) > 0
    if flip: m.flip_normals()
    for p in m.polygons: p.use_smooth = True
    ca = m.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
    for d in ca.data: d.color = (col[0], col[1], col[2], 1.0)
    m.materials.append(MAT)
    o = bpy.data.objects.new(name, m); SH.users_collection[0].objects.link(o); o.parent = arm
    groups = {}
    for i, v in enumerate(verts):
        for k, wv in wts(Vector(v), neckf(Vector(v)) if neckf else 0.0).items():
            g = groups.get(k) or groups.setdefault(k, o.vertex_groups.new(name=k)); g.add([i], wv, 'REPLACE')
    md = o.modifiers.new('Armature', 'ARMATURE'); md.object = arm
    so = o.modifiers.new('Solidify', 'SOLIDIFY'); so.thickness = thick; so.offset = -1.0
    return o
def cr(P, n):          # Catmull-Rom through points P, n steps per span
    P = [Vector(p) for p in P]; Q = [P[0]]+P+[P[-1]]; out = []
    for k in range(1, len(Q)-2):
        p0, p1, p2, p3 = Q[k-1], Q[k], Q[k+1], Q[k+2]
        for s in range(n):
            t = s/n; out.append(0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t))
    out.append(P[-1]); return out
def ribbon(rails, n):  # rails: list of K rails (each a list of station points) -> verts, quads
    R = [cr(r, n) for r in rails]; K = len(R); S = len(R[0]); verts = [R[k][s] for s in range(S) for k in range(K)]
    faces = [(s*K+k, s*K+k+1, (s+1)*K+k+1, (s+1)*K+k) for s in range(S-1) for k in range(K-1)]
    return verts, faces
def rad(th): a = math.radians(th); return Vector((math.sin(a), -math.cos(a), 0.0))
AX = Vector((0.0, 0.003, 0.0))
def neck_r(th, z):     # neck radius about the vertical axis AX at angle th
    d = rad(th); h = bvH.ray_cast(AX+Vector((0, 0, z))+d*0.3, -d)
    return 0.3-h[3] if h[0] is not None else 0.058
def onF(x, z, clear): return Vector((x, Fq(x, z)-clear, z))
def ptop(x):           # top edge of the front panel: under the collar bands, and lower where the coat collar covers it
    f = min(1.0, max(0.0, (abs(x)-0.055)/0.015)); return min(zv(x)+0.010, 1.428)*(1-f)+1.360*f

# ---- 3. inner robe front panel
NX, NZ = 17, 33; Z0 = 0.925; pv = []; pf = []
for i in range(NX):
    x = -0.082+0.164*i/(NX-1); zt = ptop(x)
    for j in range(NZ):
        t = j/(NZ-1); z = Z0+(zt-Z0)*(t**0.9); pv.append(Vector((x, Fq(x, z), z)))
for i in range(NX-1):
    for j in range(NZ-1): pf.append((i*NZ+j, (i+1)*NZ+j, (i+1)*NZ+j+1, i*NZ+j+1))
mk('Robe | inner robe front', pv, pf, C_PANEL, 0.0022, lambda c: Vector((0, -1, 0)))

# ---- 4. inner collar bands (ring round the neck, then the diagonal on the chest)
def collar(side, clear, chest):   # side +1 wearer's left (top band), -1 wearer's right (under band)
    rn, rm, ro = [], [], []
    for th, zt in ((180, 1.447), (150, 1.446), (120, 1.444), (95, 1.441), (72, 1.436)):
        d = rad(th*side) if th < 180 else rad(180); r = neck_r(th*side, zt)+0.004
        rb = max(neck_r(th*side, zt-0.030), r-0.004)+0.011
        q_ = rim_s(th); rb = min(rb, math.hypot(q_.x, q_.y-AX.y)-0.0065)
        top = AX+d*r+Vector((0, 0, zt)); bot = AX+d*rb+Vector((0, 0, zt-0.030 if th > 72 else zt-0.026))
        rn.append(top); ro.append(bot); rm.append((top+bot)/2+d*0.001)
    for (x, z) in chest:
        ox, oz = x+side*0.0267, z-0.0176
        cl = clear if abs(x) < 0.04 else max(0.0028, clear-(abs(x)-0.04)*0.25)      # dives under the lapel at its end
        rn.append(onF(x, z, cl)); ro.append(onF(ox, oz, cl)); rm.append(onF((x+ox)/2, (z+oz)/2, cl+0.0008))
    return [rn, rm, ro]
def line(x): return 1.345+1.52*x
top = collar(+1, 0.0062, [(0.048, line(0.048)), (0.024, line(0.024)), (0.0, 1.345), (-0.030, line(-0.030)), (-0.060, line(-0.060)), (-0.078, line(-0.078))])
und = collar(-1, 0.0032, [(-0.048, line(0.048)), (-0.024, line(0.024))])
und[0].append(onF(0.007, 1.3344, 0.0032)); und[2].append(onF(-0.012, 1.3046, 0.0032)); und[1].append(onF(-0.0025, 1.3195, 0.004))
nf = lambda p: 0.5*min(1.0, max(0.0, (p.z-1.405)/0.04))
outw = lambda c: Vector((c.x, c.y-0.003, 0)).normalized() if c.z > 1.40 and c.y > -0.03 else Vector((0, -1, 0))
for nm, rails in (("Robe | inner collar under band", und), ("Robe | inner collar top band", top)):
    v, f = ribbon(rails, 4); mk(nm, v, f, C_BAND, 0.0030, outw, nf)

# ---- 5. outer coat collar and lapels
bvP = BVHTree.FromPolygons([tuple(v) for v in pv], pf)
dg = bpy.context.evaluated_depsgraph_get(); bvS = BVHTree.FromObject(SH, dg)
def cover(x, z, c_panel, c_shell):   # front surface of panel/shell seen from the front, with clearance
    ys = front(bvS, x, z); yp = Fq(x, z) if abs(x) <= 0.082 and z <= ptop(x) else None
    c = []
    if ys is not None: c.append(ys-c_shell)
    if yp is not None: c.append(yp-c_panel)
    return Vector((x, min(c) if c else Fq(x, z)-c_panel, z))
def walk(p0, dirv, dists, clear):    # points on the shell at surface distances from p0 along dirv
    out = []; p = p0.copy(); done = 0.0
    for dd in dists:
        steps = max(1, int((dd-done)/0.004)); st = (dd-done)/steps
        for _ in range(steps):
            loc, nrm, _, _ = bvS.find_nearest(p)
            t = dirv-nrm*dirv.dot(nrm); t.normalize(); loc2, n2, _, _ = bvS.find_nearest(loc+t*st+nrm*0.002); p = loc2
        done = dd; loc, nrm, _, _ = bvS.find_nearest(p)
        o_ = (loc-Vector((0, 0.0, loc.z))); o_.z = 0
        if nrm.dot(o_.normalized()+Vector((0, 0, 0.6))) < 0: nrm = -nrm
        out.append(loc+nrm*clear)
    return out
def lapel(side):
    K = 4; rails = [[] for _ in range(K)]; dists = [W_LAP*k/(K-1) for k in range(1, K)]
    side_, side = side, 1          # built on the wearer's left and mirrored: the old wrap left the right shoulder surface lower
    for th in (180, 160, 140, 120, 100, 80, 64):
        q = rim_s(th); q = Vector((q.x*side, q.y, q.z)); d = rad(th*side) if th < 180 else rad(180)
        dirv = (d*0.6-Vector((0, 0, 0.8))) if th >= 90 else (Vector((side, 0, 0))*0.8-Vector((0, 0, 0.6)))
        inner = q+Vector((0, 0, 0.006))-d*0.004
        pts = walk(q+d*0.003-Vector((0, 0, 0.004)), dirv.normalized(), dists, 0.0045 if th >= 90 else 0.0085)
        rails[0].append(inner)
        for k in range(1, K): rails[k].append(pts[k-1])
    nr = 7
    for _ in range(2):   # even out the back of the collar: keep the larger of the raw and the averaged radius
        for k in range(1, K):
            R_ = [math.hypot(p.x, p.y) for p in rails[k][:nr]]; Z_ = [p.z for p in rails[k][:nr]]
            for i in range(nr-2):
                j = i-1 if i > 0 else 1
                ra = max(R_[i], (R_[j]+2*R_[i]+R_[i+1])/4); za = (Z_[j]+2*Z_[i]+Z_[i+1])/4
                p = rails[k][i]; f = ra/max(1e-6, R_[i]); rails[k][i] = Vector((p.x*f, p.y*f, za))
    z = 1.405; rails[0].append(cover(side*lap_x(z), z, 0.0115, 0.0115))
    for k in range(1, K): rails[k].append(cover(side*(lap_x(z)+W_LAP*k/(K-1)), z, 0.0115, 0.0115 if k < 2 else 0.006))
    R = [cr(r, 3) for r in rails]
    for z in [1.385-0.0265*i for i in range(18)]:      # the front runs straight down: sampled densely so it stays on the cloth
        w = lap_x(z); tap = min(1.0, max(0.0, (z-0.95)/0.07)); cp = 0.004+0.0065*tap; cs = 0.002+0.003*tap
        hi = min(1.0, max(0.0, (z-1.33)/0.05))            # near the neck it rides over the inner collar band
        for k in range(K):
            x_ = w+W_LAP*k/(K-1); c2 = cs+(0.0065 if k < 2 else 0.001)*hi; p = cover(side_*x_, z, cp+0.001*hi, c2)
            if z > 1.30: p.y = min(p.y, cover(-side_*x_, z, cp+0.001*hi, c2).y)
            R[k].append(Vector((x_, p.y, p.z)))
    if side_ < 0: R = [[Vector((-p.x, p.y, p.z)) for p in r] for r in R]
    S = len(R[0]); verts = [R[k][s_] for s_ in range(S) for k in range(K)]
    faces = [(s_*K+k, s_*K+k+1, (s_+1)*K+k+1, (s_+1)*K+k) for s_ in range(S-1) for k in range(K-1)]
    return verts, faces
outl = lambda c: (Vector((c.x, c.y, 0)).normalized()*0.5+Vector((0, 0, 0.8))) if c.z > 1.40 and c.y > -0.035 else Vector((0, -1, 0))
for side, nm in ((1, 'l'), (-1, 'r')):
    v, f = lapel(side); mk('Robe | outer coat lapel '+nm, v, f, C_LAPEL, 0.0040, outl)

# ---- 6. sleeves: the bishop puff (wide elbow, narrow cuff) becomes a wide hanging sleeve; a light wide inner sleeve shows at the cuff
SV = [1, 1, 1, 1, 1, 1, 0.97, 0.94, 0.91, 0.88, 0.86, 0.88, 0.95, 1.03, 1.12, 1.22, 1.40, 1.58]
SHZ = [1, 1.15, 1.30, 1.30, 1.28, 1.24, 1.20, 1.16, 1.12, 1.08, 1.04, 1.04, 1.06, 1.08, 1.10, 1.12, 1.14, 1.16]   # front-to-back; the root is wider than the shoulder ball
def rings(o, bone):
    b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table()
    bnd = [v for v in b.verts if any(len(e.link_faces) == 1 for e in v.link_edges)]
    S_ = Vector(arm.data.bones[bone].head_local); v0 = min(bnd, key=lambda v: (o.matrix_world@v.co-S_).length)
    ring = [v0]; seen = {v0}
    while True:
        nx = [e.other_vert(ring[-1]) for e in ring[-1].link_edges if len(e.link_faces) == 1 and e.other_vert(ring[-1]) not in seen]
        if not nx: break
        ring.append(nx[0]); seen.add(nx[0])
    R = [ring]
    while True:
        nxt = []
        for v in R[-1]:
            c = [e.other_vert(v) for e in v.link_edges if e.other_vert(v) not in seen]
            if len(c) != 1: nxt = None; break
            nxt.append(c[0])
        if not nxt: break
        seen.update(nxt); R.append(nxt)
    return b, R
for sd in ('l', 'r'):
    o = bpy.data.objects['Robe | draped sleeve '+sd]; b, R = rings(o, 'upperarm_'+sd); M = o.matrix_world; Mi = M.inverted()
    C = [sum((M@v.co for v in r), Vector())/len(r) for r in R]; newpos = []
    for k, r in enumerate(R):
        a = (C[min(k+1, len(R)-1)]-C[max(k-1, 0)]).normalized(); u = Vector((0, 0, 1)); u = (u-a*u.dot(a)).normalized(); h = a.cross(u)
        dd = [M@v.co-C[k] for v in r]; um = max(d.dot(u) for d in dd)
        fa = 1.0 if k < len(R)-3 else (0.5, 0.2, 0.0)[k-(len(R)-3)]       # the cuff ends in one flat opening, no pointed tab
        row = [C[k]+u*(um+SV[k]*(d.dot(u)-um))+h*(SHZ[k]*d.dot(h))+a*(fa*d.dot(a)) for d in dd]; newpos.append(row)
        for v, p in zip(r, row): v.co = Mi@p
    b.to_mesh(o.data); o.data.update()
    # light wide inner sleeve = the cuff ring of the reshaped sleeve, slightly smaller, running 5 cm further toward the hand
    a = (C[-1]-C[-3]).normalized(); iv = []; nf_ = len(R[0]); ck = sum(newpos[-1], Vector())/nf_
    EXT = ((-0.030, 0.90), (0.0, 0.925), (0.025, 0.935), (0.050, 0.945))
    for off_, sc_ in EXT:
        for p in newpos[-1]: iv.append(ck+(p-ck)*sc_+a*off_)
    nr_ = len(EXT); ifc = [(i*nf_+j, i*nf_+(j+1) % nf_, (i+1)*nf_+(j+1) % nf_, (i+1)*nf_+j) for i in range(nr_-1) for j in range(nf_)]
    cen = sum(iv, Vector())/len(iv)
    io = mk('Robe | wide inner sleeve '+sd, iv, ifc, C_PANEL, 0.0022, lambda c: (c-(cen+a*(c-cen).dot(a))).normalized())
    for g in list(io.vertex_groups): io.vertex_groups.remove(g)
    g = io.vertex_groups.new(name='lowerarm_'+sd); g.add(list(range(len(iv))), 1.0, 'REPLACE')
    b.free()
# shoulder: the box-shaped cap of the shell is pulled inside the sleeve so the shoulder runs into the sleeve without a shelf
bm = bmesh.new(); bm.from_mesh(me); ncap = 0
for v in bm.verts:
    p = MW@v.co; sx = 1 if p.x > 0 else -1; J = Vector((sx*0.177, -0.003, 1.320)); d = p-J
    if abs(p.x) > 0.15 and p.z > 1.24 and d.length > CAP_R:
        w = min(1.0, max(0.0, (abs(p.x)-0.15)/0.04)); w = w*w*(3-2*w)
        v.co = MWi@(p.lerp(J+d.normalized()*CAP_R, w)); ncap += 1
bm.to_mesh(me); bm.free(); me.update()

# ---- 7. below the belt the inner robe shows between the coat fronts: the centre strip of the front skirt panel turns light
XS = lap_x(0.93); nskirt = 0
for pn in ('Robe | panel 3', 'Robe | panel 1'):      # panel 3 is the front coat panel, panel 1 the layer seen in its slit and at the hem
    P3 = bpy.data.objects[pn]; b = bmesh.new(); b.from_mesh(P3.data); M3 = P3.matrix_world
    for sx in (1, -1):
        bmesh.ops.bisect_plane(b, geom=b.verts[:]+b.edges[:]+b.faces[:], plane_co=M3.inverted()@Vector((sx*XS, 0, 0)), plane_no=M3.inverted().to_3x3()@Vector((1, 0, 0)), dist=1e-5)
    cl = b.loops.layers.color.get('Color') or b.loops.layers.float_color.get('Color')
    for f in b.faces:
        c = M3@f.calc_center_median()
        if abs(c.x) < XS and c.y < 0.0:
            nskirt += 1
            for l in f.loops: l[cl] = (_srgb(C_PANEL[0]), _srgb(C_PANEL[1]), _srgb(C_PANEL[2]), 1.0)     # bmesh byte colours are sRGB-encoded
    b.to_mesh(P3.data); b.free(); P3.data.update()
print('garment: skirt faces recoloured', nskirt)

arm.data.pose_position = _pp; bpy.context.view_layer.update()
print('garment: cap verts', ncap)
print('garment: shell verts pushed', npush)
if _standalone: bpy.ops.wm.save_as_mainfile(filepath=_a[1])
