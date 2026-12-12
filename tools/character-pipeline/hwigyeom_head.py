"""Build Hwigyeom's neutral donor head in the game's quantized bind space.
Inputs: decode-hwigyeom output and the unmodified CC0 Mint GLB. All sculpt
functions below use mm, except for the explicitly labelled donor coordinates.
"""

import hashlib, sys, io
import cv2 as cv
import scipy.sparse as sp
from PIL import Image
from pathlib import Path
import struct, json
import numpy as np
from seolo_anatomy_glb import GLB

base, source, output = map(Path, sys.argv[1:])
assert (
    hashlib.sha256(source.read_bytes()).hexdigest()
    == "99eaebe9f5c562ec2be0c8a818e8b482b5410fad5338778e50bceab5caf6268b"
)
g = GLB(base)
d = g.g
p = g.prim(0, 0)
a = p["attributes"]
P, N, C, J, W = [
    g.read(a[k]) for k in ["POSITION", "NORMAL", "COLOR_0", "JOINTS_0", "WEIGHTS_0"]
]
F = g.read(p["indices"]).astype(int).reshape(-1, 3)
S = 0.9823505282402039
T = np.array([0.0354788, 0.98444368, -0.10734767])
P = P * S + T
_, I = np.unique(P, axis=0, return_inverse=True)
G = sp.coo_matrix(
    (np.ones(len(F.ravel())), (I[F.ravel()], I[F[:, [1, 2, 0]].ravel()])),
    shape=(I.max() + 1,) * 2,
)
labels = sp.csgraph.connected_components(G, directed=False)[1][I]
b = GLB(source)
v = b.read(0)
uv = b.read(2)
f = b.read(3).astype(int).reshape(-1, 3)


def texture(i):
    t = b.g["bufferViews"][b.g["images"][i]["bufferView"]]
    return np.asarray(
        Image.open(io.BytesIO(b.b[t["byteOffset"] : t["byteOffset"] + t["byteLength"]]))
    )


def raster(xy, tri, data, h, w):
    # Efficient per triangle barycentric, sample texel centers
    out = np.zeros((h, w, data.shape[1]), np.float32)
    ids = np.zeros((h, w), np.int32)
    a = xy[tri]
    lo = np.maximum(0, np.ceil(a.min(1)).astype(int))
    hi = np.minimum([w - 1, h - 1], np.floor(a.max(1)).astype(int))
    for i, ((x, y), (u, t)) in enumerate(zip(lo, hi)):
        if x > u or y > t:
            continue
        (x0, y0), (x1, y1), (x2, y2) = a[i]
        x1 -= x0
        x2 -= x0
        y1 -= y0
        y2 -= y0
        det = x1 * y2 - x2 * y1
        if abs(det) < 1e-8:
            continue
        X = np.arange(x, u + 1) - x0
        Y = np.arange(y, t + 1)[:, None] - y0
        m = (X * y2 - Y * x2) / det
        l = (x1 * Y - X * y1) / det
        yy, xx = np.where((m >= -1e-6) & (l >= -1e-6) & (m + l <= 1.000001))
        if not len(xx):
            continue
        P, Q, R = data[tri[i]]
        values = P + (Q - P) * m[yy, xx, None] + (R - P) * l[yy, xx, None]
        out[y + yy, x + xx] = values
        ids[y + yy, x + xx] = i + 1
    return out, ids


def sm(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bell(x, c, r):
    return np.exp(-(((x - c) / r) ** 2))


def mix(a, b, w):
    return a + (b - a) * w[..., None]


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-10)


def normals(V, F):
    _, k = np.unique(V, axis=0, return_inverse=True)
    N = np.zeros_like(V)
    A, B, C = V[F].transpose(1, 0, 2)
    cr = np.cross(B - A, C - A)
    for idx in F.T:
        np.add.at(N, k[idx], cr)
    return unit(N[k])


def encode(im, fmt="JPEG"):
    out = io.BytesIO()
    Image.fromarray(np.uint8(np.clip(im, 0, 255))).save(
        out, fmt, quality=94, subsampling=0
    )
    return out.getvalue()


# UV-space cleanup. Work on the physical surface to cross Mint's many seams.
def paint():
    tex = texture(0)
    h, w = tex.shape[:2]
    pts, ids = raster(uv * [w, h] - 0.5, f, v, h, w)
    used = ids > 0
    x, y, z = pts[used].T
    a = abs(x)
    skin = tex[used].astype(np.float32)
    face = sm(z, 0.26, 0.50)
    hair = np.maximum(sm(y, 0.31, 0.44), sm(0.37 - z, 0.0, 0.18) * sm(y, 0.04, 0.24))
    hair = np.maximum(
        hair, sm(0.38 - z, 0, 0.16) * sm(0.49 - a, 0, 0.055) * sm(y, -0.47, -0.15)
    )
    hair = np.maximum(hair, sm(-z, 0.18, 0.29))
    # Recover painted sideburns while retaining ear, lid, nostril and lip shadows.
    hair = np.maximum(
        hair, sm(a, 0.355, 0.42) * sm(z, 0.08, 0.21) * sm(y, -0.16, -0.05)
    )
    hair = np.maximum(
        hair,
        sm(0.49 - a, 0, 0.02)
        * sm(y, -0.32, -0.15)
        * sm(0.40 - z, 0.03, 0.16)
        * sm(122 - skin[:, 0], 0, 50),
    )
    hair = np.maximum(hair, sm(-y, 0.43, 0.535) * sm(0.54 - z, 0, 0.13))
    hair = np.maximum(
        hair, sm(a, 0.335, 0.395) * sm(z, -0.01, 0.073) * sm(y, -0.083, 0.003)
    )
    hair = np.maximum(hair, sm(y, 0.256, 0.346) * sm(0.65 - z, 0, 0.138))
    hair = np.maximum(hair, sm(y, 0.292, 0.347))
    hair = np.maximum(hair, sm(y, 0.245, 0.32) * sm(a, 0.25, 0.36))
    hair = np.maximum(hair, sm(-z, 0.095, 0.157) * sm(y, -0.22, -0.06))
    hair = np.maximum(hair, sm(y, 0.29, 0.34) * sm(135 - skin[:, 0], 0, 40))
    skin = mix(skin, [208, 151, 119], hair)
    skin = mix(skin, [211, 155, 121], 0.16 * (1 - face))
    skin *= np.array([0.96, 0.963, 0.94], np.float32)
    # More level lip, muted rose, darker lash line and single coordinated gaze.
    lip = bell(a, 0, 0.19) * bell(y, -0.28, 0.064) * face
    skin = mix(skin, skin[:, [0, 1, 1]] * [0.91, 1.1, 0.93], lip)
    skin *= 1 - (0.11 * bell(a, 0.21, 0.15) * bell(y, 0.17, 0.077) * face)[:, None]
    # Both iris centres have a common neutral eye line. Blend within the aperture.
    u = (a - 0.212) / 0.09
    high = 0.171 - 0.032 * u * u + 0.011 * u
    low = 0.125 + 0.017 * u * u + 0.011 * u
    ap = (
        sm(y, low - 0.004, low + 0.009)
        * sm(y, high + 0.003, high - 0.004)
        * sm(abs(u), 1, 0.65)
        * face
    )
    white = 170 + 32 * bell(y, 0.14, 0.02)
    scl = np.stack([white + 10, white, white - 9], 1)
    r = np.hypot(a - 0.211, y - 0.151)
    iris = np.stack(
        [
            30 + 27 * bell(r, 0.023, 0.008),
            23 + 16 * bell(r, 0.023, 0.008),
            20 + 9 * bell(r, 0.023, 0.008),
        ],
        1,
    )
    iris += (
        136 * bell(x - np.sign(x) * 0.211, -0.009, 0.0048) * bell(y, 0.16, 0.0045)
    )[:, None]
    skin = mix(skin, mix(iris, scl, sm(r, 0.028, 0.034)), ap)
    skin = mix(
        skin, [49, 31, 25], 0.72 * bell(y, high, 0.005) * sm(abs(u), 1.15, 0.66) * face
    )
    # Straight lower brow edge and tapered outer third. The donor's original arch
    # stays in the low-contrast transition at the root.
    line = 0.23 + 0.162 * (a - 0.11) - 0.38 * np.maximum(0, a - 0.298)
    bw = (0.020 + 0.002 * bell(a, 0.135, 0.05)) * sm(a, 0.38, 0.267)
    brow = (
        sm(abs(y - line), bw + 0.011, bw - 0.007)
        * sm(a, 0.084, 0.13)
        * sm(a, 0.375, 0.29)
        * face
    )
    skin = mix(skin, [37, 30, 27], brow * 0.84)
    # Thin diagonal healed cheek mark on his left, as on the turn sheet.
    scar = (
        bell(y, 0.020 - 1.17 * (x - 0.305), 0.007) * bell(x, 0.305, 0.034)
        + 0.56 * bell(y, 0.018 + 0.98 * (x - 0.305), 0.005) * bell(x, 0.305, 0.027)
    ) * face
    skin = mix(skin, [96, 48, 38], scar * 0.50)
    out = np.zeros_like(tex)
    out[used] = np.clip(skin, 0, 255)
    # Dilate from nearest painted texel, including internal chart borders.
    _, index = cv.distanceTransformWithLabels(
        (~used).astype("uint8"), cv.DIST_L2, 5, labelType=cv.DIST_LABEL_PIXEL
    )
    out = out[used][index - 1]
    return encode(out)


# glTF payload writer. No armature, inverse bind or animation retarget.
d.update(images=[], textures=[])


def view(raw):
    g.b.extend(b"\0" * (-len(g.b) % 4))
    d["bufferViews"].append(dict(buffer=0, byteOffset=len(g.b), byteLength=len(raw)))
    g.b.extend(raw)
    return len(d["bufferViews"]) - 1


def attr(data, code=5126, bounds=False):
    val = np.asarray(data, dtype={5123: "<u2", 5126: "<f4", 5121: "u1"}[code])
    assert np.all(np.isfinite(val))
    r = dict(
        bufferView=view(val.tobytes()),
        componentType=code,
        count=len(val),
        type="SCALAR" if val.ndim == 1 else "VEC" + str(val.shape[1]),
    )
    if bounds:
        r.update(min=val.min(0).tolist(), max=val.max(0).tolist())
    d["accessors"].append(r)
    return len(d["accessors"]) - 1


def material(name, data=None, alpha=False):
    pbr = dict(roughnessFactor=0.83, metallicFactor=0)
    if data:
        d["images"].append(
            dict(
                bufferView=view(data),
                mimeType="image/png" if data.startswith(b"\x89") else "image/jpeg",
            )
        )
        d["textures"].append(dict(source=len(d["images"]) - 1))
        pbr.update(baseColorTexture={"index": len(d["textures"]) - 1})
    d["materials"].append(
        dict(
            name=name,
            doubleSided=not alpha,
            pbrMetallicRoughness=pbr,
            alphaMode="BLEND" if alpha else "OPAQUE",
        )
    )
    return len(d["materials"]) - 1


def weights(V):
    x, y, z = V.T
    h = sm(y + np.clip((z - 55) * 0.57, 0, 45), 1546, 1605)
    neck = sm(y, 1458, 1544)
    return np.tile([51, 50, 4, 0], (len(V), 1)), np.stack(
        [h, (1 - h) * neck, (1 - h) * (1 - neck), 0 * y], 1
    )


def part(kind, V, F, material, N=None, UV=None, rgb=None, jw=None, **extras):
    assert len(V) < 65535 and F.min() >= 0 and F.max() < len(V)
    if N is None:
        N = normals(V, F)
    J, W = weights(V) if jw is None else jw
    assert (
        np.min(np.linalg.norm(N, axis=1)) > 0.985 and np.max(abs(W.sum(1) - 1)) < 0.0001
    ), kind
    attrs = dict(
        POSITION=attr((V * 0.001 - T) / S, bounds=True),
        NORMAL=attr(N),
        JOINTS_0=attr(np.where(W.astype(np.float32) == 0, 0, J), 5121),
        WEIGHTS_0=attr(W),
    )
    if UV is not None:
        attrs["TEXCOORD_0"] = attr(UV)
    if rgb is not None:
        attrs["COLOR_0"] = attr(rgb)
    d["meshes"][0]["primitives"].append(
        dict(
            attributes=attrs,
            indices=attr(F.ravel(), 5123),
            material=material,
            extras=dict(hwigyeom=kind, **extras),
        )
    )
    print(kind, len(V), len(F))


# A single joined primitive contained the head, gat, eyes, cords and the body.
# Preserve all other connected components and their actual quantized attributes.
def separate():
    assert len(P) == 9225 and len(F) == 14076
    removed = [6, 21, 22, 23, 24, 26, 27, 28, 29, 30, 33, 34, 36, 37]
    keep = ~np.isin(labels, removed)
    assert np.all(keep[F] == keep[F[:, 0], None])
    for key, i in a.items():
        old = g.raw(i)[keep].copy()
        if key == "POSITION":
            # Lower the old isolated peaked bib inside the new crossover. No other
            # garment, body or equipment positions change.
            q = (labels[keep] == 19) & (P[keep, 1] > 1.448)
            old[q, 1] = np.rint(
                ((1.448 + (P[keep][q, 1] - 1.448) * 0.20) - T[1]) * 32767 / S
            )
            # Taper the raised corners of the existing outer lapel toward
            # the opening rather than chopping off the new inner fold.
            xx, yy, zz = P[keep].T
            q = (labels[keep] == 11) & (yy > 1.48) & (abs(xx) < 0.102)
            yy2 = yy[q] - 0.030 * sm(yy[q], 1.484, 1.54) * sm(zz[q], -0.036, 0.046)
            old[q, 1] = np.rint((yy2 - T[1]) * 32767 / S)
        padded = np.zeros((len(old), (-old.strides[0]) % 4), np.uint8)
        buf = np.hstack([old.view(np.uint8), padded])
        rec = d["accessors"][i]
        rec.update(bufferView=view(buf.tobytes()), byteOffset=0, count=len(old))
        d["bufferViews"][-1]["byteStride"] = buf.shape[1]
        if "min" in rec:
            rec.update(min=old.min(0).tolist(), max=old.max(0).tolist())
    faces = (keep.cumsum() - 1)[F[keep[F[:, 0]]]]
    d["accessors"][p["indices"]].update(
        bufferView=view(faces.astype("<u2").tobytes()), count=faces.size
    )
    d["meshes"][0]["name"] = "Hwigyeom"
    # Retain the gat and its cords, bring the brim down over the headband.
    mask = np.isin(labels, [6, 21, 22, 36])
    v = P[mask] * 1000
    v[:, 0] *= 0.942
    v[:, 2] = 31 + (v[:, 2] - 31) * 0.937
    hat = np.isin(labels[mask], [6, 22])
    v[hat, 1] -= 22 + 0.048 * (v[hat, 2] - 31)
    v[~hat, 1] -= sm(v[~hat, 1], 1500, 1772) * 25
    col = C[mask] * [0.75, 0.85, 1.02]
    # Keep the cord roots with the hat and pin their ends to the lapel.
    u = (~hat) & (v[:, 1] < 1500)
    v[u, 1] -= 58
    v[u, 2] -= 24
    v[(~hat) & (v[:, 1] > 1500) & (v[:, 1] < 1550), 1] -= 35
    v[(~hat) & (v[:, 1] > 1700), 1] += 15
    v[~hat, 0] *= 0.937
    elbow = (~hat) & (v[:, 1] > 1460) & (v[:, 1] < 1500)
    v[elbow, 0] *= 0.838
    v[elbow, 2] -= 20
    v[(~hat) & (v[:, 1] > 1600) & (v[:, 1] < 1700), 2] -= 33
    chains = weights(v)
    ft = (mask.cumsum() - 1)[F[mask[F[:, 0]]]]
    part(
        "gat",
        v,
        ft,
        material("Gat"),
        N=np.where(np.isin(labels[mask], [21, 36])[:, None], normals(v, ft), N[mask]),
        rgb=col,
        jw=chains,
    )


def sculpt(x, y, z):
    # Donor coordinates. The gaze centre is 0.151 and the lip seam -0.277.
    a = np.abs(x)
    fac = sm(z, 0.235, 0.51)
    eyes = bell(a, 0.211, 0.126) * bell(y, 0.151, 0.069) * fac
    brows = bell(a, 0.214, 0.166) * bell(y, 0.246, 0.062) * fac
    lip = bell(x, 0, 0.228) * bell(y, -0.273, 0.096) * fac
    jaw = bell(y, -0.39, 0.158) * sm(z, -0.14, 0.34)
    nose = bell(x, 0, 0.15) * bell(y, -0.092, 0.128) * fac
    X = 151 * x + np.sign(x) * (
        4.3 * jaw * sm(a, 0.11, 0.33)
        + 1.35 * bell(a, 0.37, 0.12) * bell(y, 0.014, 0.12) * fac
    )
    X += eyes * 13 * (x - np.sign(x) * 0.211) - nose * 14 * x
    Y = 1662 + 155 * y - 6.3 * bell(y, -0.52, 0.127) * sm(z, 0.12, 0.50)
    Y += eyes * (-33 * (y - 0.151) + 21 * (a - 0.215))
    Y += brows * (14 * (a - 0.22) - 0.65)
    Y += lip * (-34 * (y + 0.276) - 8 * sm(a, 0.025, 0.203))
    Z = (
        24
        + 159 * z
        + 2.8 * nose
        + 5.6 * bell(x, 0, 0.076) * bell(y, 0.035, 0.178) * fac
        - 4.2 * lip
    )
    Z += 1.7 * brows - 1.8 * eyes + 4.3 * jaw * bell(x, 0, 0.21)
    # Shorten the donor's quiff, restore an unadorned cranium and relax the
    # posterior skull independently of the face. Preserve both ears.
    V = np.stack([X, Y, Z], 1)
    ctr = np.array([0, 1692, 21])
    u = V - ctr
    R = np.linalg.norm(u / [75, 107, 98], axis=1)
    sw = np.maximum(
        sm(y, 0.304, 0.62),
        sm(-z, 0.20, 0.48) * sm(y, -0.52, -0.14) * sm(0.52 - a, 0, 0.07),
    )
    sw = np.maximum(sw, sm(a, 0.36, 0.50) * sm(y, 0.18, 0.35) * sm(z, -0.19, 0.10))
    V = mix(V, ctr + u / np.maximum(R, 0.35)[:, None], sw)
    return V


def head():
    # Weld for adjacency and smoothing, retain the original chart seams for UV.
    faces = f[v[f][:, :, 1].min(1) > -0.58]
    idx, tri = np.unique(faces, return_inverse=True)
    tri = tri.reshape(-1, 3)
    xyz, lut, inv = np.unique(v[idx], axis=0, return_index=True, return_inverse=True)
    pos = sculpt(*xyz.T)
    x, y, z = xyz.T
    ed = inv[tri[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)]
    _, i, c = np.unique(np.sort(ed, 1), axis=0, return_index=True, return_counts=True)
    boundary = ed[i[c == 1]]
    A = sp.csr_matrix((np.ones(len(ed)), ed.T), shape=(len(pos), len(pos)))
    avg = sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A
    relax = np.maximum(
        sm(y, 0.31, 0.50),
        sm(0.49 - abs(x), 0, 0.08) * sm(0.36 - z, 0, 0.25) * sm(y, -0.54, -0.25),
    )
    temple = sm(abs(x), 0.33, 0.40) * sm(y, -0.13, 0.02) * sm(z, 0.06, 0.17)
    relax = np.maximum(relax, np.maximum(temple, sm(y, 0.26, 0.347)))
    # Remove the quiff's residual ridge by fitting a smooth radial envelope to
    # the relaxed skull. The ears, eye sockets and face are outside the fit.
    from scipy.spatial import cKDTree

    scalp = np.maximum(
        sm(y, 0.255, 0.38),
        sm(abs(x), 0.32, 0.40) * sm(y, 0.04, 0.26) * sm(z, 0.04, 0.18),
    )
    centre = np.array([0, 1680, 18])
    D = pos - centre
    R = np.linalg.norm(D, axis=1)
    ids = np.where(scalp > 0)[0]
    dist, nn = cKDTree(pos).query(pos[ids], k=120)
    w = np.exp(-((dist / 18) ** 2))
    radius = (R[nn] * w).sum(1) / w.sum(1)
    pos[ids] = mix(pos[ids], centre + unit(D[ids]) * radius[:, None], scalp[ids])
    for _ in range(32):
        pos = mix(pos, avg @ pos, relax * 0.56)
    # Set the crown volume after relaxation to avoid pinching the skull apex.
    axis = pos - centre
    rad = np.linalg.norm(axis / [75, 116, 101], axis=1)
    pos = mix(
        pos, centre + axis / np.maximum(0.3, rad)[:, None], sm(pos[:, 1], 1697, 1743)
    )
    # Smooth temporal and parietal profile without flattening the brow or ear.
    flank = (
        sm(abs(pos[:, 0]), 44, 66)
        * sm(pos[:, 1], 1688, 1712)
        * sm(pos[:, 1], 1780, 1745)
    )
    arc = pos - [0, 1686, 19]
    raised = np.maximum(0, (pos[:, 1] - 1686) / 112)
    width = 77.5 * np.maximum(0.01, 1 - raised**2.34) ** 0.46
    radial = np.hypot(arc[:, 0], arc[:, 2] * 0.758)
    pos[:, 0] += np.sign(pos[:, 0]) * (width - radial) * flank * 0.89
    # Fit the lowest contour to the neck insertion and run a continuous skin
    # strip down to a wider trapezius flare inside the existing crossed collar.
    theta = np.arctan2(pos[:, 0], pos[:, 2] - 14)
    bottom = sm(-y, 0.37, 0.54) * sm(0.52 - z, 0, 0.185)
    pos = mix(
        pos,
        np.stack([53 * np.sin(theta), 1662 + 155 * y, 11 + 60 * np.cos(theta)], 1),
        bottom,
    )
    link = dict(boundary)
    k = boundary[0, 0]
    loop = [k]
    while link[loop[-1]] != k:
        loop.append(link[loop[-1]])
    assert len(loop) == len(boundary)
    angle = np.unwrap(theta[loop])
    u = np.arange(len(angle)) / len(angle)
    target = 2 * np.pi * u * np.sign(angle[-1] - angle[0])
    target += np.mean(angle - target)
    # Equalize the boundary step without folding neighbouring skin.
    for _ in range(3):
        pos[loop] = 0.5 * pos[loop] + 0.25 * (
            np.roll(pos[loop], 1, 0) + np.roll(pos[loop], -1, 0)
        )
    edge = sm(-y, 0.31, 0.47) * sm(0.62 - z, 0, 0.17)
    for _ in range(9):
        nxt = mix(pos, avg @ pos, 0.57 * edge)
        nxt[loop] = pos[loop]
        pos = nxt
    angle = np.unwrap(np.arctan2(pos[loop, 0], pos[loop, 2] - 11))
    verts = pos[inv]
    coords = uv[idx]
    row = lut[loop]
    # constant colour at a restored skin texel; duplicate the rim for the new UVs
    neutral = uv[np.argmin(np.linalg.norm(v - [0, -0.45, -0.435], axis=1))]
    rim = verts[row]
    for j, (yy, rx, rz, cz) in enumerate(
        [
            (0, 0, 0, 0),
            (1567, 53, 60, 10),
            (1556, 53, 60, 8),
            (1542, 55, 62, 6),
            (1524, 60, 65, 4),
            (1508, 68, 67, 1),
            (1490, 79, 72, -1),
            (1465, 87, 76, -1),
            (1436, 89, 79, 0),
            (1405, 90, 82, 0),
        ]
    ):
        t = angle + (target - angle) * sm(np.float64(j), 0, 6)
        ring = (
            np.stack([rx * np.sin(t), np.full_like(t, yy), cz + rz * np.cos(t)], 1)
            if j
            else rim
        )
        nxt = len(verts) + np.arange(len(row))
        if j:
            l, r = row, np.roll(row, -1)
            a0, a1 = nxt, np.roll(nxt, -1)
            tri = np.vstack([tri, np.stack([r, l, a0], 1), np.stack([r, a0, a1], 1)])
        row = nxt
        coords = np.vstack([coords, np.tile(neutral, (len(row), 1))])
        verts = np.vstack([verts, ring])
    # Relax across the welded UV rim as a single manifold.
    unique, rev = np.unique(verts, axis=0, return_inverse=True)
    e = rev[tri[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)]
    mat = sp.csr_matrix((np.ones(len(e)), e.T), shape=(len(unique),) * 2)
    mat = sp.diags(1 / np.asarray(mat.sum(1)).ravel()) @ mat
    factor = bell(unique[:, 1], 1574, 15) * sm(99 - unique[:, 2], 0, 20)
    for _ in range(6):
        unique = mix(unique, mat @ unique, 0.43 * factor)
    verts = unique[rev]
    norm = normals(verts, tri)
    part("face", verts, tri, material("Hwigyeom skin", paint()), N=norm, UV=coords)
    return verts, tri, norm


def save():
    for prim in d["meshes"][0]["primitives"]:
        for index in prim["attributes"].values():
            d["bufferViews"][d["accessors"][index]["bufferView"]]["target"] = 34962
        d["bufferViews"][d["accessors"][prim["indices"]]["bufferView"]][
            "target"
        ] = 34963
    # Repack referenced streams only. Old disconnected hair/eyes must not ship.
    refs = sorted(
        {a["bufferView"] for a in d["accessors"]}
        | {i["bufferView"] for i in d["images"]}
    )
    data = bytearray()
    for k in refs:
        r = d["bufferViews"][k]
        start = r.get("byteOffset", 0)
        r["byteOffset"] = len(data)
        data += g.b[start : start + r["byteLength"]]
        data += b"\0" * (-len(data) % 4)
    d["bufferViews"] = [d["bufferViews"][i] for i in refs]
    for r in d["accessors"] + d["images"]:
        r["bufferView"] = refs.index(r["bufferView"])
    d["buffers"][0]["byteLength"] = len(data)
    doc = json.dumps(
        d, ensure_ascii=False, separators=(",", ":"), allow_nan=False
    ).encode()
    doc += b" " * (-len(doc) % 4)
    output.write_bytes(
        struct.pack(
            "<4sIII4s", b"glTF", 2, 28 + len(doc) + len(data), len(doc), b"JSON"
        )
        + doc
        + struct.pack("<I4s", len(data), b"BIN\0")
        + data
    )
    print(hashlib.sha256(output.read_bytes()).hexdigest())


def beard(V, F, N):
    # Surface-following undergrowth and trimmed moustache on a single transparent
    # layer. The beard UV chart follows the ascending jaw, not a flat frontal decal.
    x, y, z = V.T
    dist = sm(108 - z, 0, 65)
    # Unfold the mandibular angle into its own arc coordinate, so the
    # darker chin and lighter jaw taper along the ramus instead of down the neck.
    turn = sm(104 - z, 0, 26)
    arc = abs(x) * (1 - turn) + (45 + (86 - z) * 0.39) * turn
    h = y - (1593 + (86 - z) * 0.41 - (1587 + 0.0079 * arc**2)) * turn
    uv = np.stack([0.5 + np.sign(x) * arc / 160, (h - 1545) / 116], 1)
    q = (z > 30) & (y < 1652) & (y > 1550) & (abs(x) < 73)
    ids, tri = np.unique(F[q[F].any(1)], return_inverse=True)
    tri = tri.reshape(-1, 3)
    # Longitudinal hairs at the tip transition to a thin jaw shadow at each side.
    Y, X = np.mgrid[0:768, 0:1024]
    X = (X + 0.5) * 160 / 1024 - 80
    Y = 1545 + (Y + 0.5) * 116 / 768
    a = abs(X)
    rng = np.random.default_rng(288)
    noise = cv.GaussianBlur(rng.normal(size=a.shape), (3, 15), 0.61, sigmaY=3.4)
    edge = noise * 3 + np.sin(a * 4 + Y * 0.18) * 0.52
    jaw = 1586 + 0.0079 * a * a - 4.5 * bell(a, 24, 17) + 5 * bell(a, 0, 9)
    beard = sm(Y + edge, jaw + 4, jaw - 4) * sm(Y, 1561, 1577) * sm(a, 68, 54)
    beard *= 0.88 + 0.11 * bell(a, 0, 18)
    patch = (
        sm(Y + edge * 0.58, 1611, 1608)
        * sm(Y + edge, 1601 + a * 0.4, 1606 + a * 0.35)
        * sm(a, 10, 2)
    )
    line = 1630.6 - 0.0115 * a * a
    tash = (
        sm(abs(Y - line + edge * 0.4), 5.1, 0.8)
        * sm(a, 32, 22)
        * (0.54 + 0.46 * sm(a, 0, 5))
    )
    coverage = np.maximum.reduce([beard, patch * 0.9, tash * 0.88])
    alpha = 255 * np.clip(coverage * (1 + 0.59 * noise), 0, 1)
    light = 31 + 16 * noise + 4 * np.sin(X * 2 + Y * 0.5)
    image = encode(np.stack([light + 4, light, light - 1, alpha], 2), "PNG")
    # The UV projection must not duplicate the beard on the neck.
    weight = sm(z, 34, 50) * sm(y, 1571, 1579)
    weight *= np.maximum(
        sm(z, 72, 96),
        sm(abs(x), 26, 48) * sm(y, 1579 + (84 - z) * 0.46, 1585 + (84 - z) * 0.46),
    )
    weight *= sm(y, 1650, 1642)
    color = np.ones((len(V), 4))
    color[:, 3] = weight
    off = (
        0.07
        + 3.1 * bell(x, 0, 22) * bell(y, 1578, 14) * sm(z, 84, 114)
        + 0.24 * bell(y, 1629, 3)
    )
    mi = material("Beard", image, True)
    d["materials"][mi]["pbrMetallicRoughness"]["baseColorFactor"] = [1, 1, 1, 0.90]
    part(
        "beard",
        (V + N * off[:, None])[ids],
        tri,
        mi,
        N=N[ids],
        UV=uv[ids],
        rgb=color[ids],
        jw=tuple(r[ids] for r in weights(V)),
    )


def grid(r, c, reverse=False):
    a = np.arange(r * c).reshape(r, c)[:-1, :-1].ravel()
    t = np.vstack(
        [np.stack([a, a + 1, a + c], 1), np.stack([a + 1, a + 1 + c, a + c], 1)]
    )
    return t[:, ::-1] if reverse else t


def collar():
    # Two continuous ivory returns, closed at the back and tucked under the
    # existing front lapels. Vertical heights follow the opening of the robe.
    from scipy.interpolate import PchipInterpolator

    for side in [-1, 1]:
        t = np.linspace(0, 1, 25)
        top = np.array(
            [
                [0, 1564, -61],
                [41, 1561, -48],
                [62, 1557, 1],
                [58, 1537, 44],
                [40, 1512, 72],
                [6, 1474, 92],
                [-22, 1445, 106],
            ],
            float,
        )
        low = np.array(
            [
                [0, 1516, -74],
                [51, 1510, -55],
                [79, 1502, 7],
                [76, 1482, 51],
                [61, 1462, 78],
                [30, 1435, 103],
                [5, 1419, 111],
            ],
            float,
        )
        top[:, 0] *= side
        low[:, 0] *= side

        def sample(curve):
            return PchipInterpolator(np.linspace(0, 1, len(curve)), curve)(t)

        flat = sample(top)
        base = sample(low)
        s = np.array([-0.03, 0, 0.08, 0.86, 1])[:, None, None]
        vv = flat[None] + s * (base - flat)[None]
        normal = unit(np.cross(np.gradient(vv, axis=1), np.gradient(vv, axis=0))) * side
        if normal[1, -2, 2] < 0:
            normal *= -1
        vv += np.array([-6, 0, 1.6, 0.8, 0])[:, None, None] * normal
        if side == -1:
            vv[:, :, 2] += 4 * sm(t, 0.63, 0.94)
        tri = grid(len(s), len(t), side == -1)
        rgb = np.broadcast_to(
            np.array(
                [
                    [0.22, 0.172, 0.115],
                    [0.66, 0.54, 0.4],
                    [0.57, 0.47, 0.36],
                    [0.434, 0.348, 0.24],
                    [0.32, 0.255, 0.18],
                ]
            )[:, None, :],
            vv.shape,
        )
        v = vv.reshape(-1, 3)
        part(
            "lining" + str(side),
            v,
            tri,
            material("Collar"),
            N=normal.reshape(-1, 3),
            rgb=rgb.reshape(-1, 3),
        )


def groom(V):
    from scipy.interpolate import (
        LinearNDInterpolator,
        NearestNDInterpolator,
        CubicSpline,
    )
    from scipy.ndimage import gaussian_filter

    x, y, z = V.T
    # Polar scalp map. Omit the protruding helix and cheek when fitting the cap.
    A = np.arctan2(x, z - 18)
    q = (y > 1560) & ~((abs(x) > 68) & (y < 1703) & (z < 47) & (z > -13))
    coords = np.stack([A[q], y[q]], 1)
    rho = np.hypot(x, z - 18)[q]
    coords = np.vstack([coords, coords + [np.pi * 2, 0], coords - [np.pi * 2, 0]])
    rho = np.tile(rho, 3)
    coords[:, 0] *= 80
    yy, aa = np.mgrid[1560:1801:2, -np.pi : np.pi : 257j]
    rr = LinearNDInterpolator(coords, rho)(aa * 80, yy)
    missing = np.isnan(rr)
    rr[missing] = NearestNDInterpolator(coords, rho)(aa[missing] * 80, yy[missing])
    rr = gaussian_filter(rr, (1.6, 3), mode=("nearest", "wrap"))

    def radius(t, h):
        from scipy.ndimage import map_coordinates

        return map_coordinates(
            rr,
            np.broadcast_arrays((h - 1560) / 2, (t / np.pi + 1) * 128),
            order=1,
            mode="nearest",
        )

    def place(t, h, r):
        return np.stack([np.sin(t) * r, h, 18 + np.cos(t) * r], -1)

    def patch(name, G, mat, tex=None, **kw):
        r, c, _ = G.shape
        tri = grid(r, c)
        verts = G.reshape(-1, 3)
        # +angle x +height is outward.
        norm = normals(verts, tri).reshape(r, c, 3)
        norm[:, 0] = norm[:, -1] = unit(norm[:, 0] + norm[:, -1])
        part(
            name,
            verts,
            tri,
            mat,
            N=norm.reshape(-1, 3),
            UV=tex.reshape(-1, 2) if tex is not None else None,
            **kw
        )

    # Temple band rests above the outer end of each eyebrow.
    t = np.linspace(-np.pi, np.pi, 101)[None, :]
    levels = np.array([0, 0.6, 1.6, 4, 9, 16, 23, 28, 29, 30])[:, None]
    h = 1714 + levels + 2 * np.cos(t * 2) - 3 * np.sin(t)
    r = radius(t, h) + np.array([1, 3, 4, 4.2, 4.4, 4.3, 4, 3.8, 3, 1])[:, None]
    mi = material("Wrap")
    d["materials"][mi]["pbrMetallicRoughness"]["baseColorFactor"] = [
        0.022,
        0.018,
        0.017,
        1,
    ]
    patch("wrap", place(t, h, r), mi)
    # Hair grain converges towards the low tie. Its sweep is independent of
    # how many vertices are used for the silhouette.
    v0, u0 = np.mgrid[0:512, 0:1024]
    u0 = u0 / 1024
    v0 = v0 / 512
    rng = np.random.default_rng(89)
    tint = (
        34
        + 6 * np.sin(u0 * 2 * np.pi * 11)
        + 3 * np.sin(u0 * 2 * np.pi * 27 + np.sin(v0 * 6))
    )
    tint += gaussian_filter(rng.normal(size=u0.shape), (18, 0.62), mode="wrap") * 70
    tint += 3 * np.cos(u0 * 2 * np.pi * 134 + v0 * 3)
    img = encode(np.stack([tint + 2, tint, tint + 1], 2))
    mat = material("Groom", img)
    t = np.linspace(-np.pi, np.pi, 145)[None, :]
    a = abs(t)
    s = np.linspace(0, 1, 30)[:, None]
    line = np.interp(
        a * 180 / np.pi,
        [0, 24, 40, 55, 64, 71, 80, 91, 100, 112, 125, 139, 152, 167, 180],
        [
            1724,
            1724,
            1718,
            1698,
            1677,
            1667,
            1694,
            1701,
            1695,
            1669,
            1642,
            1622,
            1611,
            1604,
            1601,
        ],
    )
    line += (np.sin(17 * t + 1.2) * 2 + np.cos(23 * t) * 1.2 + np.sin(41 * t) * 1.4) * (
        0.22 + 0.78 * sm(a, 1.88, 2.43)
    )
    line -= 3 * bell(a, 1.62, 0.29)
    h = line + (1796 - line) * s
    relief = 1.1 * np.sin(t * 12 + 0.032 * (h - 1720)) + 1.3 * np.cos(
        t * 17 + 0.03 * (h - 1720)
    )
    bulk = sm(a, 0.79, 1.38) * sm(1775 - h, 0, 49)
    r = (
        radius(t, h)
        + (3 + bulk * (7 + relief)) * sm(s, -0.025, 0.18)
        - 1.45 * (1 - sm(s, 0, 0.06))
    )
    r += sm(h, 1765, 1796) * 3
    h += sm(h, 1760, 1796) * 6
    r[-1] = 0.06
    r -= 2 * sm(1 - a, 0, 0.40) * sm(1756 - h, 0, 19)
    r += 5 * sm(1.25 - a, 0, 0.50) * sm(h, 1731, 1743) * sm(1790 - h, 0, 23)
    # Anchor the short, wavy tips where they meet the upper ear.
    r -= 2.2 * sm(1.75 - a, 0, 0.35) * sm(a, 0.76, 1.28) * sm(1730 - h, 0, 30)
    r += 3.5 * sm(h, 1760, 1785) * sm(1799 - h, 0, 10)
    r[-1] = 0.04
    tex = np.stack(
        [
            np.broadcast_to(t, h.shape) / np.pi
            + 0.05 * np.sin(s * 3 + t * 3)
            + 0.16 * s * np.sin(t),
            np.broadcast_to(s, h.shape),
        ],
        2,
    )
    nape = sm(a, 1.91, 2.65) * sm(h, 1667, 1611)
    morph = []
    for delta in [-10, 10]:
        dy = delta * nape
        dr = (radius(t, h + dy) - radius(t, h)) * sm(h, 1664, 1622)
        morph.append(place(t, h + dy, r + dr) - place(t, h, r))
    rows = np.where(nape.ravel() > 0.001)[0]
    offsets = np.stack(morph, axis=2).reshape(-1, 6)[rows]
    patch(
        "hair",
        place(t, h, r),
        mat,
        tex,
        nape=np.column_stack([rows, np.rint(offsets * 100)]).astype(int).tolist(),
    )
    # Gathered low bun, slightly flattened against the occiput.
    U, L = np.meshgrid(np.linspace(-np.pi, np.pi, 57), np.linspace(-1.551, 1.551, 22))
    rad = np.cos(L) * (1 + 0.046 * np.sin(9 * U + L * 2))
    bun = np.stack(
        [
            35 * rad * np.sin(U) - 3,
            1636 + 31 * np.sin(L),
            -83 + 32 * rad * np.cos(U) + 5 * np.sin(L),
        ],
        2,
    )
    patch("bun", bun, mat, np.stack([U / (2 * np.pi) + 0.06 * L, L / np.pi + 0.5], 2))
    # Tapered, swept forelocks. The two sides deliberately differ.
    bundles = []
    uvs = []
    tris = []
    ranges = []

    def lock(path, width, thick, kind):
        ts = np.linspace(0, 1, 16)
        curve = CubicSpline(np.linspace(0, 1, len(path)), path)
        centre = curve(ts)
        D = unit(curve(ts, 1))
        ref = unit((centre - [0, 1675, 18]) * [1, 0.18, 1])
        E = unit(np.cross(D, ref))
        B = unit(np.cross(E, D))
        phi = np.linspace(0, 2 * np.pi, 9)[None, :]
        size = (0.04 + 0.96 * (1 - ts**1.5) ** 0.9) * (0.69 + 0.31 * sm(ts, 0, 0.32))
        points = centre[:, None, :] + size[:, None, None] * (
            E[:, None, :] * np.cos(phi)[:, :, None] * width
            + B[:, None, :] * np.sin(phi)[:, :, None] * thick
        )
        count = sum(map(len, bundles))
        n = 16 * 9
        ranges.append([kind, count, n])
        tris.append(grid(16, 9, True) + count)
        bundles.append(points.reshape(-1, 3))
        uvs.append(
            np.stack(
                np.broadcast_arrays(phi * 0.015 + count * 0.001, ts[:, None]), 2
            ).reshape(-1, 2)
        )

    for sign in [-1, 1]:

        def side(p):
            return np.array(p) * [sign, 1, 1]

        lock(
            side(
                [
                    [42, 1751, 65],
                    [62, 1722, 86],
                    [72, 1698, 73],
                    [72, 1668, 59],
                    [71, 1648, 48],
                ]
            ),
            8,
            4,
            "side",
        )
        lock(
            side(
                [
                    [58, 1729, 61],
                    [72, 1706, 58],
                    [74, 1685, 53],
                    [73, 1660, 48],
                    [69, 1643, 42],
                ]
            ),
            5,
            3,
            "side",
        )
        lock(
            side(
                [
                    [15, 1755, 80],
                    [40, 1733, 108],
                    [56, 1709, 99],
                    [65, 1684, 84],
                    [68, 1658 if sign < 0 else 1670, 69],
                ]
            ),
            5,
            2.4,
            "front",
        )
        lock(
            side(
                [
                    [28, 1752, 77],
                    [45, 1732, 98],
                    [59, 1706, 99],
                    [69, 1684, 96],
                    [74, 1652, 83],
                ]
            ),
            2.1,
            1.5,
            "front",
        )
        lock(
            side(
                [
                    [66, 1708, 0],
                    [71, 1678, -19],
                    [63, 1646, -35],
                    [42, 1626, -54],
                    [13, 1632, -81],
                ]
            ),
            9,
            5,
            "back",
        )
        lock(
            side(
                [
                    [55, 1656, -29],
                    [52, 1633, -40],
                    [40, 1612, -43],
                    [33, 1601, -42],
                    [26, 1591, -41],
                ]
            ),
            4,
            2.1,
            "nape",
        )
        lock(
            side([[45, 1645, -38], [38, 1619, -48], [28, 1603, -50], [18, 1592, -49]]),
            3.8,
            1.9,
            "nape",
        )
    lock(
        [
            [-4, 1758, 96],
            [-27, 1733, 118],
            [-44, 1710, 118],
            [-56, 1683, 109],
            [-64, 1657, 96],
        ],
        2.2,
        1.1,
        "front",
    )
    lock(
        [
            [-36, 1748, 78],
            [-59, 1721, 91],
            [-75, 1693, 80],
            [-79, 1658, 70],
            [-74, 1626, 69],
        ],
        1.65,
        1.2,
        "front",
    )
    part(
        "locks",
        np.vstack(bundles),
        np.vstack(tris),
        mat,
        UV=np.vstack(uvs),
        ranges=ranges,
    )


separate()
headV, headF, headN = head()
groom(headV)
beard(headV, headF, headN)
collar()
save()
