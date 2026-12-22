"""Second drape of the 저고리: the settled cloth of jacket.py hangs softly but has no real folds, so Blender's cloth solver takes it over with the body
at rest, pushes the sleeves up a little and gathers the cloth at the knot of the 고름.
usage: python folds.py [start.npz [result.npz]]      default: WORK/sim_jacket.npz, replaced; the start is kept as sim_jacket_start.npz (6 to 7 minutes)"""
import os, shutil, struct, sys, tempfile, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from jacket import *
import bpy

GATHER, PUSH, MOVE, REST = .72, .006, 24, 36          # size of the gathered cloth at the knot, way of the sleeve ends (m), frames of the movement, frames to settle
CLOTH = dict(quality=5, mass=.40, tension_stiffness=30., compression_stiffness=15., shear_stiffness=8., bending_stiffness=9., bending_stiffness_max=20.,
             tension_damping=3., compression_damping=3., shear_damping=3., bending_damping=.3, air_damping=1., pin_stiffness=1.)
to_blender = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
to_gltf = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)


def follow(o, path, frames):
    """drive an object by a point cache file"""
    with open(path, 'wb') as fh:
        fh.write(struct.pack('<12siiffi', b'POINTCACHE2\0', 1, len(frames[0]), 1., 1., len(frames)))
        for q in frames: fh.write(np.asarray(q, '<f4').tobytes())
    m = o.modifiers.new('path', 'MESH_CACHE'); m.cache_format = 'PC2'; m.filepath = path; m.frame_start = 1; m.interpolation = 'LINEAR'


def simulate(X, T, rest, pin, pins, colliders, frames, hem, threads=3):
    """X start, rest: positions that give the lengths, pin: indices that follow pins(frame), colliders: [(vertices, triangles)]"""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.threads_mode = 'FIXED'; sc.render.threads = threads; sc.frame_start = 1; sc.frame_end = frames + 1; sc.render.fps = 30

    def add(name, v, t): m = bpy.data.meshes.new(name); m.from_pydata(v.tolist(), [], t.tolist()); m.update(); o = bpy.data.objects.new(name, m); sc.collection.objects.link(o); return o
    for i, (v, t) in enumerate(colliders):
        o = add(f'collider{i}', to_blender(v), t)
        o.modifiers.new('collision', 'COLLISION'); o.collision.thickness_outer = .002; o.collision.thickness_inner = .02; o.collision.cloth_friction = 1.5; o.collision.damping = .3
    c = add('cloth', to_blender(X), T); c.shape_key_add(name='Basis'); r = c.shape_key_add(name='rest'); r.data.foreach_set('co', to_blender(rest).ravel()); r.value = 0
    with tempfile.TemporaryDirectory() as td:
        x, path = to_blender(X).copy(), []
        for f in range(frames + 1): x[pin] = to_blender(pins(f)); path.append(x.copy())
        follow(c, td + '/cloth.pc2', path)
        g = c.vertex_groups.new(name='pin'); g.add([int(i) for i in pin], 1., 'REPLACE'); h = c.vertex_groups.new(name='hem'); [h.add([int(i)], float(a), 'REPLACE') for i, a in enumerate(hem) if a > .01]
        m = c.modifiers.new('cloth', 'CLOTH'); s = m.settings
        for k, v in CLOTH.items(): setattr(s, k, v)
        s.vertex_group_mass = 'pin'; s.vertex_group_bending = 'hem'; s.rest_shape_key = c.data.shape_keys.key_blocks['rest']
        k = m.collision_settings; k.collision_quality = 3; k.distance_min = .0035; k.use_self_collision = True; k.self_distance_min = .0035; k.self_friction = 2.; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames + 1
        t0 = time.time(); sc.frame_set(1); last = X
        for f in range(1, frames + 1):
            sc.frame_set(f + 1)
            if f % 10 == 0 or f == frames:
                e = c.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; o = np.zeros(len(X) * 3, np.float32); e.vertices.foreach_get('co', o); o = to_gltf(o.reshape(-1, 3).astype(float)); print('folds', f, f'{time.time() - t0:.0f}s', 'moved', (np.linalg.norm(o - last, axis=1).mean() * 1000).round(2), 'mm', flush=True); last = o
    return last


def shrink(p, rows, cols, k):
    """draw the open ends of a tube in, so that no cloth is caught on them"""
    c = np.array([0, 0, .03]); g = p.reshape(rows, cols, 3) - c; return (g * np.stack([k, np.ones(rows), k], 1)[:, None] + c).reshape(-1, 3)


def main(start=None, result=None):
    result = result or f'{WORK}/sim_jacket.npz'
    if start is None: start = f'{WORK}/sim_jacket_start.npz'; shutil.copyfile(f'{WORK}/sim_jacket.npz', start)
    d = dict(np.load(start, allow_pickle=True)); X, T, P, side, lab = (d[k] for k in ('v', 'f', 'P', 'side', 'lab'))
    rig = Rig(); v0, vt, g, B, w = prepared(); full = np.array([[f[0][0], f[i][0], f[i + 1][0]] for f in g['body'] for i in (1, 2)]); W = weights15(rig, w, len(v0))
    # colliders: the body, the skirt band with the strings, and the inner bodice
    b = raised_pose(v0, B, w, rig, 1.); t = full[(b[full][:, :, 1].max(1) > .80) & (b[full][:, :, 1].min(1) < 1.46)]; u = np.unique(t); m = np.full(len(v0), -1); m[u] = np.arange(len(u)); body = b[u], m[t]
    th, y = np.meshgrid(np.arange(72) * 2 * np.pi / 72, np.linspace(1.17, .96, 24)); x, z = support(y, th, .019 - .007 * smooth(y, 1.06, 1.12)); out = np.stack([np.sin(th), 0 * th, np.cos(th)], -1).reshape(-1, 3)
    band = np.stack([x, y, z], -1).reshape(-1, 3); bf = quads(grid_faces(24, 72, True)); bf = bf[:, ::-1] if (vertex_normals(band, bf) * out).sum() < 0 else bf; k = np.ones(24); k[:6] = 1 - .25 * (np.arange(6, 0, -1) / 6.) ** 1.5; band = shrink(band, 24, 72, k)
    inner, n = bodice(pose(v0, B, w, rig)[0], None, W, rig); nf = quads(grid_faces(34, 120, True)); nf = nf if (vertex_normals(inner, nf) * n).sum() > 0 else nf[:, ::-1]; k = np.ones(34); k[-9:] = 1 - .30 * (np.arange(1, 10) / 9.) ** 1.6; inner = shrink(inner, 34, 120, k)
    under = np.r_[band, inner], np.r_[bf, nf + len(band)]
    # what is held: neck line, gathered cloth at the knot, sleeve ends
    pin = {int(i): X[i] for i in np.nonzero(lab == 'n')[0]}; pin.update(neck_targets(P, side, lab)); r = np.linalg.norm(P - np.array(TIE), axis=1); at = (side > 0) & (r < .022); hub = X[at][r[at].argmin()]
    for i in np.nonzero(at)[0]: pin[int(i)] = hub + (X[i] - hub) * (GATHER if r[i] < .012 else GATHER + (1 - GATHER) * .45) + [0, 0, .003]
    M = rig.world(POSE)
    for i in np.nonzero(np.abs(P[:, 0]) > np.abs(P[:, 0]).max() - .028)[0]: s = 'L' if P[i, 0] > 0 else 'R'; e, h = (M[rig.idx[q + s]][:3, 3] for q in ('fore', 'hand')); pin[int(i)] = X[i] + (e - h) / np.linalg.norm(e - h) * PUSH
    i = np.array(sorted(pin)); goal = np.array([pin[j] for j in i]); p0 = X[i].copy(); hem = np.clip(1 - cKDTree(P[lab == 'h']).query(P)[0] / .022, 0, 1)
    v = simulate(X, T, np.stack([P[:, 0], P[:, 1], 0 * P[:, 0]], 1), i, lambda f: p0 + (goal - p0) * smooth(f, 0, MOVE), [body, under], MOVE + REST, hem)
    np.savez(result, **{**d, 'v': v})


if __name__ == '__main__': main(*sys.argv[1:3])
