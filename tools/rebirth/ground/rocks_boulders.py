"""boulder_v1..v7 and slab_v1..v3: python rocks_boulders.py <set> [atlas size]   -> tmp/<set>_done.blend"""
from stonepaint import *
import shapes
# damp side (degrees), moss amount, lichen, rust warmth, tone; index = variant
B = [dict(side=60, moss=.44, lichen=.45, warm=.5), dict(side=200, moss=-.35, lichen=.9, warm=.7, tone=(122, 118, 110)), dict(side=120, moss=.62, lichen=.35, warm=.4, tone=(112, 108, 101)), dict(side=20, moss=.36, lichen=.55, warm=.8, tone=(121, 114, 104)),
     dict(side=300, moss=.50, lichen=.5, warm=.5), dict(side=250, moss=-.30, lichen=1., warm=.4, tone=(116, 114, 108)), dict(side=150, moss=.78, lichen=.25, warm=.5, tone=(108, 104, 97))]
S = [dict(side=70, moss=.24, lichen=.5, warm=.5, tone=(124, 119, 111)), dict(side=230, moss=.36, lichen=.4, warm=.6, tone=(126, 120, 110)), dict(side=330, moss=.16, lichen=.7, warm=.5, tone=(119, 115, 107))]
SETS = dict(boulders_a=(['b0', 'b1', 'b2', 'b3'], 'RB_rock_boulder'), boulders_b=(['b4', 'b5', 'b6'], 'RB_rock_boulder_b'), slabs=(['s0', 's1', 's2'], 'RB_rock_slab'))


def make(code):
    i = int(code[1])
    if code[0] == 'b':
        g, f = shapes.boulder(i); o = dict(B[i], disp_seed=30 + i, slit=(2, .06)); st = Stone(f'boulder_v{i + 1}', g, f, **o); st.relief([('rock_face_04', 30 + i, 1.15, .034 if i != 6 else .022), ('rock_boulder_dry', 31, 1., .010)])
    else:
        g, f, dip = shapes.slab(i); d = tuple(dip); ax = [((0, 1, 0), d), ((1, 0, 0), d), ((1, 0, 0), (0, 1, 0))]; st = Stone(f'slab_v{i + 1}', g, f, rock='schist', slit=(2.6, .045), axes=ax, disp_seed=40 + i, **S[i]); st.dip = dip.astype(np.float32); st.bed = lambda P: P @ st.dip; st.relief([('dark_rock', 40 + i, .52, .015), ('rock_boulder_dry', 41, 1., .005)])
    st.moss(st.o['moss'], st.o['side'], 70 + i + (20 if code[0] == 's' else 0), thick=1.5); st.f = np.maximum(st.f, np.where(st.g.Z > .09, shapes.dome(st.g, .073), -9)); return st.finish()


def build(name, size=2048):
    codes, mat = SETS[name]; rb.reset(); t = time.time(); S_, O = [], []
    for c in codes: st = make(c); o = lod0(st, 3920); charts(o, 13); V = arr(o)[0]; print(st.key, len(o.data.polygons), shapes.report(V, surface_nets(st.g, st.f)[0]), '%.0f s' % (time.time() - t), flush=True); S_.append(st); O.append(o)
    ready, dens = far_shells(S_, O, [(2, 260, .035, 2, .32, 8), (3, 78, .09, 4, .18, 5)]); layout(O, size, dens); density_check(O, size); files = bake(S_, O, size, name, 512); m = material(mat, files); out = []
    for st, o in zip(S_[:len(codes)], O): out += lod_chain(st, o, [900, 260, 78], m, ready)
    bpy.data.libraries.write(f'{TMP}/{name}_done.blend', set(out)); rb.export_glb(f'{TMP}/{name}.glb', out, quality=88); print('done %.0f s' % (time.time() - t)); return out


if __name__ == '__main__': build(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 2048)
