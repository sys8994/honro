"""outcrop_v1..v5: python rocks_outcrops.py <set> [atlas size]   -> tmp/<set>_done.blend"""
from stonepaint import *
import bedrock, shapes
O_ = [dict(side=40, moss=.44, lichen=.8, warm=.5, tone=(127, 122, 114)), dict(side=160, moss=.38, lichen=1., warm=.7), dict(side=250, moss=.50, lichen=.6, warm=.6, tone=(127, 122, 115)), dict(side=330, moss=.40, lichen=.7, warm=.4, tone=(121, 119, 114)), dict(side=90, moss=.55, lichen=.8, warm=.8, tone=(115, 108, 98))]
SETS = dict(outcrops_a=([0, 2, 3], 'RB_rock_outcrop'), outcrops_b=([1, 4], 'RB_rock_outcrop_b')); TRI = [7800, 8600, 6400, 6800, 8800]


def make(i):
    g, f, n = bedrock.outcrop(i, .0275); f = bedrock.close_gaps(f, g.h, .075) if i == 1 else bedrock.heal(g, f, .11, .8, 71, .42) if i == 4 else f; bed = direction(bedrock.OUT[i]['dip'][0], 90 - bedrock.OUT[i]['dip'][1]); st = Stone(f'outcrop_v{i + 1}', g, f, disp_seed=50 + i, box=.10, coarse=3, slit=(3.2, .08), **O_[i])
    st.relief([('rock_face_04', 50 + i, 1.7, .075), ('rock_boulder_dry', 51, 1.3, .022)], fade=(-.5, -.3)); d = g.plane(bed, 0) + g.noise(.7, 90 + i, .02); lam = g.noise(.30, 95 + i); st.f += np.float32(.0065) * np.sin(d * 2 * np.pi / .145 + lam * 4 + 2.6 * np.sin(d * 2 * np.pi / .47)) * smooth(g.noise(.8, 96 + i), .0, .6)     # weathered lamination
    st.f = bedrock.tidy(g, st.f); fs = bedrock.ledge_soil(g, st.f, i * 7 + 3); st.moss(st.o['moss'], st.o['side'], 110 + i, thick=1.7, t=.0); rock = st.f; st.f = smin(rock, fs, .03); st.soil = np.clip((rock - fs) / .03, -1, 1).astype(np.float32); return st.finish()


def build(name, size=2048):
    codes, mat = SETS[name]; rb.reset(); t = time.time(); S_, O = [], []
    for c in codes:
        st = make(c); o = lod0(st, TRI[c], floor=-.80); charts(o, 26); V = arr(o)[0]; print(st.key, len(o.data.polygons), V.min(0).round(2), V.max(0).round(2), '%.0f s' % (time.time() - t), flush=True); S_.append(st); O.append(o)
    ready, dens = far_shells(S_, O, [(2, 500, .10, 2, .36, 12), (3, 118, .28, 5, .22, 6)]); layout(O, size, dens); density_check(O, size); files = bake(S_, O, size, name, 512); m = material(mat, files); out = []
    for st, o in zip(S_[:len(codes)], O): out += lod_chain(st, o, [2000, 500, 118], m, ready)
    bpy.data.libraries.write(f'{TMP}/{name}_done.blend', set(out)); rb.export_glb(f'{TMP}/{name}.glb', out, quality=88); print('done %.0f s' % (time.time() - t)); return out


if __name__ == '__main__': build(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 2048)
