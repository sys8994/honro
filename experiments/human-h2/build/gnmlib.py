"""gnmlib - small numpy-only wrapper round GNM Head v4.0 (google/GNM, Apache-2.0).

Runs in any python with numpy (gv venv, tv venv, Blender's bpy venv). It does not
import the google package; tests/check_against_official.py proves it matches it.

  import sys; sys.path.insert(0, '/home/user/human/work/gnm')
  import gnmlib as G
  m  = G.load()                                  # G.load('body') for the full body preview
  v  = m.verts(identity=idc)                     # (17821,3) metres, +Y up, +Z out of the face,
                                                 # +X = the character's LEFT
  v  = m.verts(identity=idc, expression=ex, rotations=rot, translation=t)
  q  = m.quads; f = m.tris; uv = m.quad_uvs_udim # per-corner uv (Q,4,2)
  m.mask('skin'), m.mask('left_eye','eye_exteriors')   # vertex groups (AND)
  m.landmarks68(v), m.landmarks729(v), m.lm_index
  m.mirror(v), m.symmetrize(v, amount=1.0)
  m.sample_identity('male','asian', seed=3, sigma=1.0)
  m.project_identity(target_v, mask, lam=..)     # least squares coefficients for a sculpted head
  m.export_obj('a.obj', v, parts=('skin','left_eye',...), subdiv=0)

COEFFICIENT LAYOUT
  identity  (253): [0:170] head (skin), [170:173] eyeball, [173:253] teeth.
  expression(383): [0:100] left eye region, [100:200] right eye region, [200:350] lower face,
                   [350:382] tongue, [382] iris (pupil dilation).   (names in m.expression_names)
  rotations (4,3): axis-angle, joints neck, head, left_eye, right_eye.
  Coefficients are in standard deviations of the scan population (|c| <= 3 plausible).
"""
import json
import os

import numpy as np

ROOT = '/home/user/human/dl/gnm/cache'
SRC = '/home/user/human/src/GNM/gnm/shape/data'
_FILES = {'head': f'{ROOT}/v4_0/gnm_head.npz', 'body': f'{ROOT}/v4_0/gnm_body.npz'}
_LM729 = f'{ROOT}/prediction/v4_0/landmarks/head/edge_xxs/metadata.json'

COMPONENTS = ('skin', 'left_eye', 'right_eye', 'upper_teeth_and_gums',
              'lower_teeth_and_gums', 'tongue')
ID_HEAD, ID_EYE, ID_TEETH = slice(0, 170), slice(170, 173), slice(173, 253)
EX_LEFT, EX_RIGHT, EX_LOWER, EX_TONGUE, EX_IRIS = (
    slice(0, 100), slice(100, 200), slice(200, 350), slice(350, 382), slice(382, 383))
GENDER = {'female': 0, 'male': 1}
ETHNICITY = {'middle_eastern': 0, 'asian': 1, 'white': 2, 'black': 3}


def rodrigues(r):
    r = np.asarray(r, np.float64)
    th = np.linalg.norm(r)
    if th < 1e-12:
        return np.eye(3)
    k = r / th
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(th) * K + (1 - np.cos(th)) * K @ K


class GNM:
    def __init__(self, path):
        d = np.load(path, allow_pickle=False)
        self.path = path
        self.template = d['template_vertex_positions'].astype(np.float64)
        self.joints0 = d['template_joint_positions'].astype(np.float64)
        self.Bid = d['vertex_identity_basis']            # (I,V,3)
        self.Bjoint = d['joint_identity_basis']
        self.Bex = d['expression_basis']                 # (E,V,3)
        self.weights = d['skinning_weights']             # (J,V)
        self.parents = d['joint_parent_indices']
        self.joint_names = [str(s) for s in d['joint_names']]
        self.identity_names = [str(s) for s in d['identity_names']]
        self.expression_names = [str(s) for s in d['expression_names']]
        self.quads = d['quads'].astype(np.int64)
        self.quad_uvs = d['quad_uvs'].astype(np.float64)
        self.tris = d['triangles'].astype(np.int64)
        self.tri_uvs = d['triangle_uvs'].astype(np.float64)
        self.group_names = [str(s) for s in d['vertex_group_names']]
        self.groups = dict(zip(self.group_names, d['vertex_groups']))
        self.mirror_indices = d['mirror_indices'].astype(np.int64)
        self.posecorr = d['pose_correctives_regressor'] if 'pose_correctives_regressor' in d.files else None
        self.n = len(self.template)
        self._lm729 = None

    # ---- shape ---------------------------------------------------------
    def verts(self, identity=None, expression=None, rotations=None, translation=None,
              pose_correctives=True, return_joints=False):
        v = self.template.copy()
        J = self.joints0.copy()
        if identity is not None:
            c = np.asarray(identity, np.float64)
            v += np.tensordot(c, self.Bid[:len(c)], 1)
            J += np.tensordot(c, self.Bjoint[:len(c)], 1)
        if expression is not None:
            c = np.asarray(expression, np.float64)
            v += np.tensordot(c, self.Bex[:len(c)], 1)
        if rotations is not None:
            R = np.stack([rodrigues(r) for r in np.asarray(rotations)])
            if pose_correctives and self.posecorr is not None:
                v += ((R - np.eye(3)).reshape(-1) @ self.posecorr).reshape(-1, 3)
            Rw, tw = [None] * len(J), [None] * len(J)
            for j, p in enumerate(self.parents):
                if j == 0 or p < 0:
                    Rw[j], tw[j] = R[j], J[j]
                else:
                    Rw[j] = Rw[p] @ R[j]
                    tw[j] = Rw[p] @ (J[j] - J[p]) + tw[p]
            Rw, tw = np.stack(Rw), np.stack(tw)
            off = tw - np.einsum('jab,jb->ja', Rw, J)
            VR = np.einsum('jv,jab->vab', self.weights, Rw)
            v = np.einsum('vab,vb->va', VR, v) + self.weights.T @ off
            J = tw
        if translation is not None:
            v = v + np.asarray(translation, np.float64)
            J = J + np.asarray(translation, np.float64)
        return (v, J) if return_joints else v

    # ---- topology ------------------------------------------------------
    def mask(self, *names):
        m = np.ones(self.n, bool)
        for n in names:
            m &= (self.groups[n[1:]] <= .5) if n.startswith('~') else (self.groups[n] > .5)
        return m

    def faces_of(self, *names, quads=True):
        """Row indices of quads (or tris) whose corners all lie in the AND of the groups."""
        F = self.quads if quads else self.tris
        return np.where(self.mask(*names)[F].all(1))[0]

    @property
    def quad_uvs_udim(self):
        """Per-corner uv with every region in its own tile: skin u0..1, L eye interior 1..2,
        L eye exterior (cornea) 2..3, R interior 3..4, R exterior 4..5, teeth 5..6, tongue 6..7."""
        uv = self.quad_uvs.copy()
        tiles = [('skin',), ('left_eye', 'eye_interiors'), ('left_eye', 'eye_exteriors'),
                 ('right_eye', 'eye_interiors'), ('right_eye', 'eye_exteriors')]
        for i, g in enumerate(tiles):
            uv[self.faces_of(*g), :, 0] += i
        for g, i in (('upper_teeth_and_gums', 5), ('lower_teeth_and_gums', 5), ('tongue', 6)):
            uv[self.faces_of(g), :, 0] += i
        return uv

    def mirror(self, v):
        """Mirrored head: mirror(v)[i] = flipX(v[mirror_indices[i]])."""
        return v[self.mirror_indices] * np.array([-1., 1, 1])

    def symmetrize(self, v, amount=1.0):
        return v * (1 - amount / 2) + self.mirror(v) * (amount / 2)

    # ---- landmarks -----------------------------------------------------
    def landmarks68(self, v):
        d = np.loadtxt(f'{SRC}/landmarks/head_sparse_68.txt')
        return (v[d[:, ::2].astype(int)] * d[:, 1::2, None]).sum(1)

    @property
    def lm_index(self):
        """(729,) vertex ids of the dense GLR landmarks (663 face, then 66 tongue)."""
        if self._lm729 is None:
            self._lm729 = _find_lm_indices(json.load(open(_LM729)))
        return self._lm729

    def landmarks729(self, v):
        return v[self.lm_index]

    # ---- identity space ------------------------------------------------
    def sample_identity(self, gender='male', ethnicity='asian', seed=0, sigma=1.0, z=None):
        """CVAE semantic sampler (bundled with the repo). gender/ethnicity: a name, or a dict of
        blend weights such as {'male':.8,'female':.2}. sigma scales the 64-d latent (0 = the
        class average)."""
        d = np.load(f'{SRC}/semantic_sampler/identity_decoder_model.npz', allow_pickle=False)
        L = int(d['latent_dim'])
        if z is None:
            z = np.random.default_rng(seed).normal(size=L) * sigma
        c = np.zeros(6)
        for table, val, off in ((GENDER, gender, 0), (ETHNICITY, ethnicity, 2)):
            val = {val: 1.0} if isinstance(val, str) else val
            s = sum(val.values())
            for k, w in val.items():
                c[off + table[k]] = w / s
        x = np.concatenate([z, c])
        for i, a in enumerate(d['activations']):
            a = a.decode() if isinstance(a, bytes) else str(a)
            x = x @ d[f'kernel_{i}'].astype(np.float64) + d[f'bias_{i}']
            if a == 'relu':
                x = np.maximum(x, 0)
        return x

    def project_identity(self, target, mask=None, lam=1e-3, weights=None, base=None):
        """Ridge least squares: identity coefficients whose head best matches target (V,3) on mask.
        lam is in metres^2 per coefficient^2 times the number of vertices used."""
        mask = np.ones(self.n, bool) if mask is None else mask
        base = self.template if base is None else base
        A = self.Bid[:, mask].reshape(len(self.Bid), -1).astype(np.float64)
        b = (target - base)[mask].reshape(-1)
        if weights is not None:
            w = np.repeat(np.sqrt(weights[mask]), 3)
            A, b = A * w, b * w
        n = mask.sum()
        return np.linalg.solve(A @ A.T + lam * lam * n * np.eye(len(A)), A @ b)

    # ---- export --------------------------------------------------------
    def export_obj(self, path, v, parts=COMPONENTS, eye_split=True):
        """Quad OBJ, one object + material per part, UDIM uvs. With eye_split the cornea shell is
        separated from the eyeball interior (names <side>_cornea / <side>)."""
        uvq = self.quad_uvs_udim
        with open(path, 'w') as f:
            f.write('# GNM Head v4.0 (google/GNM, Apache-2.0)\n')
            vo = to = 1
            for part in parts:
                sets = [(part, self.faces_of(part))]
                if eye_split and part in ('left_eye', 'right_eye'):
                    sets = [(part, self.faces_of(part, 'eye_interiors')),
                            (part + '_cornea', self.faces_of(part, 'eye_exteriors'))]
                for name, rows in sets:
                    q = self.quads[rows]
                    ids = np.unique(q)
                    remap = np.full(self.n, -1)
                    remap[ids] = np.arange(len(ids))
                    uv, inv = np.unique(uvq[rows].reshape(-1, 2).round(6), axis=0, return_inverse=True)
                    inv = inv.reshape(-1, 4)
                    f.write(f'o {name}\nusemtl {name}\n')
                    f.writelines('v %.7f %.7f %.7f\n' % tuple(p) for p in v[ids])
                    f.writelines('vt %.6f %.6f\n' % tuple(p) for p in uv)
                    for a, b in zip(remap[q] + vo, inv + to):
                        f.write('f ' + ' '.join(f'{i}/{j}' for i, j in zip(a, b)) + '\n')
                    vo += len(ids)
                    to += len(uv)
        return path


def _find_lm_indices(o):
    """The landmark metadata json holds the 729 vertex ids somewhere in nested dicts."""
    if isinstance(o, dict):
        for x in o.values():
            r = _find_lm_indices(x)
            if r is not None:
                return r
    elif isinstance(o, list):
        if len(o) == 729 and all(isinstance(x, int) for x in o):
            return np.array(o)
        for x in o:
            if isinstance(x, (dict, list)):
                r = _find_lm_indices(x)
                if r is not None:
                    return r
    return None


def load(variant='head'):
    return GNM(_FILES[variant] if variant in _FILES else variant)


def vertex_normals(v, tris):
    fn = np.cross(v[tris[:, 1]] - v[tris[:, 0]], v[tris[:, 2]] - v[tris[:, 0]])
    n = np.zeros_like(v)
    for k in range(3):
        np.add.at(n, tris[:, k], fn)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-20)


def catmull_clark(v, quads, uvs=None, levels=1):
    """Catmull-Clark subdivision of an all-quad mesh. uvs are per-corner (Q,4,2), bilinear.
    Boundary edges use the crease rule. Returns v, quads, uvs."""
    import scipy.sparse as sp
    for _ in range(levels):
        n, q = len(v), len(quads)
        e = np.stack([quads, np.roll(quads, -1, 1)], -1).reshape(-1, 2)   # edge k = corner k -> k+1
        es = np.sort(e, 1)
        u, inv, cnt = np.unique(es, axis=0, return_inverse=True, return_counts=True)
        inv = inv.reshape(-1)
        ne = len(u)
        fp = v[quads].mean(1)
        fidx = np.repeat(np.arange(q), 4)
        mid = v[u].mean(1)
        fsum = np.zeros((ne, 3)); np.add.at(fsum, inv, fp[fidx])
        bnd = cnt == 1
        ep = np.where(bnd[:, None], mid, (v[u].sum(1) + fsum) / 4)
        # vertex points
        val = np.bincount(u.reshape(-1), minlength=n).astype(float)
        F = np.zeros((n, 3)); np.add.at(F, quads.reshape(-1), fp[fidx])
        nf = np.bincount(quads.reshape(-1), minlength=n)
        R = np.zeros((n, 3)); np.add.at(R, u.reshape(-1), np.repeat(mid, 2, 0))
        vl = np.maximum(val, 1)[:, None]
        vp = (F / np.maximum(nf, 1)[:, None] + 2 * R / vl + (vl - 3) * v) / vl
        ub = u[bnd]
        isb = np.zeros(n, bool); isb[ub.reshape(-1)] = True
        B = np.zeros((n, 3)); np.add.at(B, ub.reshape(-1), np.repeat(v[ub].mean(1), 2, 0))
        nb = np.bincount(ub.reshape(-1), minlength=n)
        vp[isb] = v[isb] / 2 + B[isb] / nb[isb][:, None] / 2
        eid = inv.reshape(q, 4) + n
        fid = np.arange(q) + n + ne
        nq = np.stack([np.stack([quads[:, k], eid[:, k], fid, eid[:, (k - 1) % 4]], 1)
                       for k in range(4)], 1).reshape(-1, 4)
        if uvs is not None:
            c = uvs.mean(1)
            nx = (uvs + np.roll(uvs, -1, 1)) / 2
            uvs = np.stack([np.stack([uvs[:, k], nx[:, k], c, nx[:, (k - 1) % 4]], 1)
                            for k in range(4)], 1).reshape(-1, 4, 2)
        v, quads = np.concatenate([vp, ep, fp]), nq
    return v, quads, uvs


def quads_to_tris(q):
    return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])


# ---- head -> GNM Body (shoulders) --------------------------------------------
def load_body_light(path=_FILES['body'], out='/home/user/human/work/gnm/body_light.npz'):
    """Template-only copy of the body model (no 300 MB bases): template, quads, uvs, groups, map."""
    if not os.path.exists(out):
        d = np.load(path, allow_pickle=False)
        np.savez_compressed(out, template=d['template_vertex_positions'], quads=d['quads'],
                            quad_uvs=d['quad_uvs'], groups=d['vertex_groups'] > .5,
                            group_names=d['vertex_group_names'],
                            head_to_body=np.load('/home/user/human/work/gnm/head_to_body.npy'))
    return dict(np.load(out, allow_pickle=False))


def head_on_body(m, v, body=None, y0=.085, y1=.165):
    """Put a neutral GNM head (v from m.verts(identity)) on the GNM Body template. The two models
    share the head topology exactly (head_to_body map; identical face template), so the identity
    offsets are added 1:1 above y1 (head-model metres, chin is ~.19) and fade out by y0 on the
    trapezius. Returns (body vertices, body dict); quads = body['quads']."""
    body = body or load_body_light()
    M, bt = body['head_to_body'], body['template'].astype(np.float64)
    f = m.mask('hockey_mask')
    t = (bt[M[f]] - m.template[f]).mean(0)       # rotation is identity
    w = np.clip((m.template[:, 1] - y0) / (y1 - y0), 0, 1)
    w = (w * w * (3 - 2 * w))[:, None]
    out = bt.copy()
    out[M] += w * (v - m.template)
    return out, body


def export_quads_obj(path, v, quads, uvs=None, name='mesh'):
    ids = np.unique(quads); r = np.full(len(v), -1); r[ids] = np.arange(len(ids)); q = r[quads] + 1
    with open(path, 'w') as f:
        f.write(f'# GNM v4.0 (google/GNM, Apache-2.0)\no {name}\n')
        f.writelines('v %.7f %.7f %.7f\n' % tuple(p) for p in v[ids])
        if uvs is None:
            f.writelines('f %d %d %d %d\n' % tuple(a) for a in q)
        else:
            uv, inv = np.unique(uvs.reshape(-1, 2).round(6), axis=0, return_inverse=True); inv = inv.reshape(-1, 4) + 1
            f.writelines('vt %.6f %.6f\n' % tuple(p) for p in uv)
            f.writelines('f ' + ' '.join(f'{i}/{j}' for i, j in zip(a, b)) + '\n' for a, b in zip(q, inv))
    return path
