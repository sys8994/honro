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
    # The character profile calls for a restrained, weathered face around 40.
    # Suppress residual donor eyebrow paint before reshaping the brow itself.
    erase = (
        sm(y, 0.178, 0.203)
        * sm(y, 0.325, 0.286)
        * sm(a, 0.052, 0.108)
        * sm(a, 0.39, 0.33)
        * face
    )
    base_tone = np.stack([180 + 12 * a, 124 + 12 * a, 94 + 8 * a], 1)
    skin = mix(skin, base_tone, erase * 0.89)
    u = (a - 0.212) / 0.103
    corner = sm(abs(u), 1.19, 0.77) * face
    high = 0.166 - 0.021 * u * u + 0.009 * u
    low = 0.127 + 0.018 * u * u + 0.009 * u
    ap = (
        sm(y, low - 0.003, low + 0.005)
        * sm(y, high + 0.004, high - 0.004)
        * sm(abs(u), 1.03, 0.79)
        * face
    )
    # Warm, shaded sclera and a partial iris behind the upper lid.
    white = 148 + 38 * bell(y, 0.14, 0.019)
    scl = np.stack([white + 12, white, white - 10], 1)
    r = np.hypot(a - 0.210, y - 0.151)
    iris = np.stack(
        [
            26 + 28 * bell(r, 0.024, 0.009),
            20 + 17 * bell(r, 0.024, 0.008),
            18 + 9 * bell(r, 0.024, 0.008),
        ],
        1,
    )
    iris += (
        164 * bell(x - np.sign(x) * 0.210, -0.009, 0.0048) * bell(y, 0.157, 0.0046)
    )[:, None]
    skin = mix(skin, mix(iris, scl, sm(r, 0.027, 0.033)), ap)
    skin = mix(skin, [39, 25, 23], 0.95 * bell(y, high, 0.007) * corner)
    skin = mix(skin, [84, 52, 43], 0.51 * bell(y, low - 0.002, 0.004) * corner)
    skin = mix(skin, [80, 47, 40], 0.45 * bell(y, high + 0.017, 0.005) * corner)
    # Long straight lower edge. Let the tail thin into the temple.
    line = 0.215 + 0.166 * (a - 0.098) - 0.18 * np.maximum(0, a - 0.319)
    bw = (0.020 - 0.005 * sm(a, 0.17, 0.315)) * sm(a, 0.401, 0.317)
    grain = 0.0008 * np.sin(a * 457 - y * 226) + 0.0006 * np.sin(429 * y - 917 * a)
    brow = (
        sm(abs(y - line + grain), bw + 0.007, bw - 0.008)
        * sm(a, 0.077, 0.108)
        * sm(a, 0.405, 0.35)
        * sm(z, 0.25, 0.42)
    )
    skin = mix(skin, [35, 27, 25], brow * 0.965)
    # Tension between brows and a shallow orbital trough. Avoid a permanent
    # vertical crease in the entire forehead or lines painted across the eyes.
    glabella = bell(a, 0.051 + 0.185 * (y - 0.212), 0.007) * bell(y, 0.241, 0.038)
    hollow = bell(y, 0.090 + 0.030 * u * u + 0.004 * u, 0.016) * bell(u, 0.13, 0.81)
    crease = bell(y, 0.089 + 0.029 * u * u + 0.004 * u, 0.0045) * bell(u, 0.16, 0.76)
    outer = bell(y, 0.123 - 0.35 * (a - 0.306), 0.004) * bell(a, 0.333, 0.031)
    fold = bell(a, 0.136 - 0.45 * (y + 0.152) - 0.46 * (y + 0.152) ** 2, 0.007) * bell(
        y, -0.222, 0.077
    )
    skin = mix(
        skin,
        [89, 54, 42],
        face
        * (
            glabella * 0.29
            + hollow * 0.155
            + crease * 0.24
            + outer * 0.32
            + fold * 0.215
        ),
    )
    # Desaturate the nose and lips slightly. Spatial mottling is continuous
    # across the original UV islands and stays quiet at gameplay distance.
    warm = bell(a, 0, 0.12) * bell(y, -0.082, 0.14)
    skin[:, 0] -= face * (warm * 8 + 3)
    skin[:, 1] += face * warm * 4
    mottle = 0.9 * np.sin(89 * x + 50 * y) * np.sin(105 * y + 23 * z) + 1.5 * np.sin(
        453 * x + 83 * z
    ) * np.cos(364 * y + 64 * x)
    skin += ((mottle * 1.55 - 2.0) * face * sm(y, -0.54, -0.4))[:, None]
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
# Keep the quantized body and equipment streams. Refit only the jacket,
# pendant and garment colours below before inserting new surface panels.
def separate():
    assert len(P) == 9225 and len(F) == 14076
    removed = [6, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30, 33, 34, 36, 37]
    keep = ~np.isin(labels, removed)
    assert np.all(keep[F] == keep[F[:, 0], None])
    jade = labels[keep] == 31
    stone = P[keep][jade] * 1000
    stone[:, 0] = 51 + (stone[:, 0] - 26) * 0.75
    stone[:, 2] += -13 + (790 - stone[:, 1]) * 0.53
    stone_j, stone_w = pendant_weights(stone)
    for key, i in a.items():
        old = g.raw(i)[keep].copy()
        if key == "POSITION":
            # Taper the raised corners of the existing outer lapel toward
            # the opening rather than chopping off the new inner fold.
            xx, yy, zz = P[keep].T
            q = (labels[keep] == 11) & (yy > 1.48) & (abs(xx) < 0.102)
            yy2 = yy[q] - 0.030 * sm(yy[q], 1.484, 1.54) * sm(zz[q], -0.036, 0.046)
            old[q, 1] = np.rint((yy2 - T[1]) * 32767 / S)
            # Set the existing jacket neckline below the turned collar.
            q = (labels[keep] == 11) & (yy > 1.482) & (abs(xx) < 0.12)
            tuck = (
                sm(yy[q], 1.482, 1.526)
                * sm(abs(xx[q]), 0.12, 0.085)
                * sm(zz[q], 0.044, 0.008)
            )
            old[q, 1] -= np.rint(19 * tuck * 32.767 / S).astype(old.dtype)
            old[q, 2] += np.rint(
                11 * tuck * sm(-zz[q], 0.01, 0.05) * 32.767 / S
            ).astype(old.dtype)
            old[jade] = np.rint((stone * 0.001 - T) * 32767 / S)
        if key == "JOINTS_0":
            old[jade] = stone_j
        if key == "WEIGHTS_0":
            quant = np.rint(stone_w * 255).astype(int)
            quant[:, 0] += 255 - quant.sum(1)
            old[jade] = quant
        if key == "COLOR_0":
            old = robe_tones(old, P[keep], labels[keep])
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
    # Build the brim as a single fine black sheet. Solid parts (including
    # rolled edge) share a second material, so alpha cannot wash out the cord.
    gat()


def cord_grid(path, radius, steps=8):
    # Parallel transport through the U turn, with no discontinuity at its base.
    tangent = unit(np.gradient(path, axis=0))
    side = [unit(np.cross(tangent[0], [0, 0, 1.0]))]
    for t in tangent[1:]:
        side.append(unit(side[-1] - np.dot(t, side[-1]) * t))
    side = np.array(side)
    normal = np.cross(tangent, side)
    phi = (np.arange(steps + 1) * 2 * np.pi / steps)[None, :, None]
    R = np.broadcast_to(radius, (len(path),))[:, None, None]
    return path[:, None, :] + R * (
        side[:, None, :] * np.cos(phi) + normal[:, None, :] * np.sin(phi)
    )


def gat():
    from scipy.interpolate import CubicSpline

    chunks = []
    tris = []
    colors = []

    def add(G, col):
        tris.append(grid(*G.shape[:2]) + sum(map(len, chunks)))
        chunks.append(G.reshape(-1, 3))
        colors.append(np.broadcast_to(col, G.shape).reshape(-1, 3))

    def turn(profile, n=48):
        r, y = np.array(profile, float).T
        t = np.arange(n + 1)[None, :] * 2 * np.pi / n
        x = r[:, None] * np.sin(t)
        z = r[:, None] * np.cos(t)
        # A shallow pitch following the band and the line of the brows.
        return np.stack([x, y[:, None] - 0.049 * z, 26 + z], 2)

    black = np.array([0.006, 0.0064, 0.0082])
    satin = np.array([0.012, 0.0125, 0.0155])
    # Upward taper and very small radius on the crown lip.
    add(
        turn(
            [
                (90, 1759),
                (90, 1761),
                (86, 1765),
                (69, 1900),
                (68.8, 1902),
                (67, 1903.3),
                (0.05, 1903.3),
            ]
        ),
        black,
    )
    add(
        turn([(88, 1757), (92, 1758), (92, 1760), (90, 1770), (89, 1771), (84, 1771)]),
        satin,
    )
    # A narrow bead around the open outer edge.
    add(
        turn(
            [
                (249.2, 1730),
                (250, 1729.75),
                (250.6, 1730.3),
                (250, 1731.1),
                (249.2, 1730.85),
            ],
            80,
        ),
        black * 0.7,
    )

    # The lower loop is continuous. The beads and cord use the same weight
    # function through the neck. Anchor the lower arc to the moving chest.
    half = np.array(
        [
            [80, 1755, 55],
            [84, 1708, 61],
            [84, 1645, 67],
            [79, 1588, 79],
            [72, 1530, 97],
            [65, 1478, 116],
            [57, 1425, 143],
            [47, 1374, 166],
            [32, 1338, 180],
            [17, 1318, 187],
            [0, 1312, 188],
        ],
        float,
    )
    path = np.vstack([half, half[-2::-1] * [-1, 1, 1]])
    arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    centre = CubicSpline(arc, path, axis=0)
    add(cord_grid(centre(np.linspace(0, arc[-1], 73)), 1.39, 6), black * 0.74)
    for j, R in [(4, 5.9), (5, 4.25), (6, 3.25), (0, 4.3)]:
        for r in [arc[j], arc[-1] - arc[j]]:
            ang = np.linspace(-1.51, 1.51, 7)
            delta = R * 1.12 * np.sin(ang)
            add(cord_grid(centre(r + delta), R * np.cos(ang), 8), satin)
    v = np.vstack(chunks)
    tri = np.vstack(tris)
    jw = weights(v)
    mat = material("Gat · black silk and knots")
    d["materials"][mat]["pbrMetallicRoughness"]["roughnessFactor"] = 0.71
    part("gat", v, tri, mat, rgb=np.vstack(colors), jw=jw)
    sheet = turn(
        [
            (250, 1730.4),
            (235, 1734.1),
            (199, 1742.8),
            (159, 1751.5),
            (119, 1757),
            (93, 1759),
            (88, 1759),
        ],
        80,
    )
    mi = material("Gat · translucent brim", alpha=True)
    m = d["materials"][mi]
    m["doubleSided"] = True
    m["pbrMetallicRoughness"].update(
        baseColorFactor=[0.0025, 0.0027, 0.0034, 0.76], roughnessFactor=0.96
    )
    part("brim", sheet.reshape(-1, 3), grid(*sheet.shape[:2]), mi)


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
    Y += eyes * (-38 * (y - 0.151) + 16 * (a - 0.215))
    Y += brows * (8 * (a - 0.22) - 0.55)
    inner = bell(a, 0.094, 0.06) * bell(y, 0.225, 0.06) * fac
    Y -= 0.83 * inner
    X -= np.sign(x) * 0.72 * inner
    Y += lip * (-34 * (y + 0.276) - 8 * sm(a, 0.025, 0.203))
    Z = (
        24
        + 159 * z
        + 2.8 * nose
        + 5.6 * bell(x, 0, 0.076) * bell(y, 0.035, 0.178) * fac
        - 4.2 * lip
    )
    Z += 0.95 * inner + 1.3 * brows - 1.8 * eyes + 4.3 * jaw * bell(x, 0, 0.21)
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


def torso_weights(V):
    y = V[:, 1]
    spine = sm(y, 1080, 1370)
    hip = sm(y, 1150, 932)
    return np.tile([4, 3, 1, 0], (len(y), 1)), np.stack(
        [spine, 1 - hip - spine, hip, 0 * y], 1
    )


def robe_tones(colors, points, regions):
    # Keep the contours of the working outfit. Give the folds a restrained
    # ink-blue shadow, warmer inner layer, oxblood sash and darker leather.
    x, y, z = points.T
    colors = colors.astype(float)
    for keys, shade in [
        ([3, 38, 11, 25, 4], [0.023, 0.031, 0.049]),
        ([5], [0.108, 0.086, 0.078]),
        ([2, 46, 35], [0.047, 0.047, 0.058]),
        ([15], [0.055, 0.018, 0.014]),
        ([14, 16], [0.174, 0.031, 0.025]),
        ([12, 43], [0.021, 0.018, 0.018]),
        ([10, 32], [0.028, 0.024, 0.032]),
    ]:
        mask = np.isin(regions, keys)
        val = (
            0.9
            + 0.08 * np.cos(x * 36 + z * 18)
            + 0.085 * np.sin(x * 43 + y * 8 - z * 24)
        )
        if 11 in keys:
            val *= 1 - 0.23 * bell(y, 1.036, 0.052) - 0.15 * bell(y, 0.926, 0.10)
            val += 0.13 * sm(y, 1.345, 1.48)
        if 15 in keys:
            val += 0.27 * bell(y, 0.996, 0.011)
        colors[mask] = np.array(shade) * 255 * val[mask, None]
    # Blend the transition from the cuff into the hand across split UVs.
    # Abrupt black/skin triangles looked like gaps in a flexed wrist.
    glove = np.isin(regions, [0, 49])
    t = sm((np.abs(x) - 0.48) * 0.19 + z - 0.21 * (y - 1.04), 0.215, 0.263)
    colors[glove] = (
        mix(np.array([0.044, 0.03, 0.028]), np.array([0.425, 0.228, 0.143]), t[glove])
        * 255
    )
    return np.uint8(np.clip(np.rint(colors), 0, 255))


def pendant_weights(v):
    # Fit the suspended jade to the left front pleat through seated and
    # airborne poses. The eye and both thread ends share the same blend.
    k = np.array([700, 756, 790, 810, 880, 920, 970])
    left = np.interp(v[:, 1], k, [0.7, 0.64, 0.56, 0.49, 0.18, 0.08, 0])
    right = np.interp(v[:, 1], k, [0.2, 0.16, 0.13, 0.11, 0.04, 0.02, 0])
    return np.tile([1, 52, 56, 0], (len(v), 1)), np.stack(
        [1 - left - right, left, right, np.zeros(len(v))], 1
    )


def collar():
    # Construct the ivory return and both lapels along the same continuous
    # path, from the nape into a crossover. The outer fold hides their ends.
    from scipy.interpolate import PchipInterpolator

    V = []
    Fout = []
    C0 = []
    J0 = []
    W0 = []

    def panel(G, rgb, reverse=False, bind=torso_weights):
        v = G.reshape(-1, 3)
        Fout.append(grid(*G.shape[:2], reverse) + sum(map(len, V)))
        V.append(v)
        C0.append(np.broadcast_to(rgb, G.shape).reshape(-1, 3))
        j, w = bind(v)
        J0.append(j)
        W0.append(w)

    def curve(nodes, n):
        return PchipInterpolator(np.linspace(0, 1, len(nodes)), nodes)(
            np.linspace(0, 1, n)
        )

    # +X is the outer, left-over-right wrap. The two half-collars meet
    # behind the neck. Only the outside fold continues down to the belt.
    for side in [-1, 1]:
        a = np.array(
            [
                [0, 1564, -62],
                [41, 1562, -47],
                [57, 1557, 0],
                [54, 1534, 46],
                [39, 1507, 76],
                [9, 1462, 99],
                [-23, 1419, 127],
                [-45, 1380, 139],
            ],
            float,
        )
        b = np.array(
            [
                [0, 1533, -76],
                [55, 1532, -58],
                [83, 1525, 4],
                [78, 1500, 51],
                [65, 1470, 81],
                [40, 1433, 109],
                [10, 1390, 137],
                [-12, 1355, 143],
            ],
            float,
        )
        a[:, 0] *= side
        b[:, 0] *= side
        # Set the underlap back from the visible diagonal instead of
        # letting its terminal edge cut through the front.
        if side < 0:
            a[-2:, 2] -= [4, 17]
            b[-3:, 2] += [5, 2, -8]
        else:
            a[-3:, 2] += [5, 5, -6]
            b[-3:, 2] += [4, 4, -6]
        cols = 36
        top = curve(a, cols)
        base = curve(b, cols)

        def textile(top, base, palette, offset):
            t = np.array([-0.015, 0, 0.07, 0.32, 0.86, 0.98, 1])[:, None, None]
            pos = top[None] + (base - top)[None] * t
            normal = (
                unit(np.cross(np.gradient(pos, axis=1), np.gradient(pos, axis=0)))
                * side
            )
            if normal[1, -2, 2] < 0:
                normal *= -1
            # Join the normal direction at centre back, without a centre seam.
            normal[:, :, 0] *= sm(np.arange(pos.shape[1]), 0, 3)[None, :]
            normal = unit(normal)
            pos += np.array(offset)[:, None, None] * normal
            panel(pos, np.array(palette)[:, None, :], side < 0)

        ivory = np.array([0.73, 0.61, 0.468])
        textile(
            top,
            base,
            np.array([0.51, 1.02, 1, 0.92, 0.73, 0.55, 0.35])[:, None] * ivory,
            [-4, 0, 1, 0.85, 0, -0.4, -3],
        )
        inner = np.array(
            [
                [0, 1549, -80],
                [48, 1546, -71],
                [82, 1538, -12],
                [74, 1519, 56],
                [59, 1486, 82],
                [38, 1440, 111],
                [15, 1398, 135],
                [-10, 1356, 145],
                [-32, 1313, 148],
                [-54, 1265, 143],
                [-79, 1208, 135],
                [-111, 1150, 111],
            ],
            float,
        )
        outer = np.array(
            [
                [0, 1499, -98],
                [68, 1497, -100],
                [113, 1499, -54],
                [110, 1470, 54],
                [107, 1436, 90],
                [94, 1392, 122],
                [73, 1355, 139],
                [55, 1316, 148],
                [34, 1274, 144],
                [10, 1226, 137],
                [-17, 1174, 134],
                [-47, 1118, 140],
            ],
            float,
        )
        if side == 1:
            inner = np.vstack(
                [
                    inner[:10],
                    [-75, 1210, 145],
                    [-99, 1150, 135],
                    [-121, 1080, 122],
                    [-142, 1000, 119],
                    [-144, 974, 96],
                ]
            )
            outer = np.vstack(
                [
                    outer[:10],
                    [-14, 1174, 137],
                    [-41, 1119, 143],
                    [-65, 1060, 148],
                    [-88, 992, 143],
                    [-89, 971, 130],
                ]
            )
            inner[4:10, 2] += [7, 10, 10, 10, 10, 5]
            outer[4:10, 2] += [3, 6, 7, 8, 7, 5]
        else:
            inner[4:9, 2] += [3, 7, 11, 8, 4]
            inner[-3:, 2] -= [18, 29, 33]
            outer[-5:, 2] -= [6, 14, 18, 22, 24]
        inner[:, 0] *= side
        outer[:, 0] *= side
        slate = (
            np.array([0.038, 0.044, 0.058])
            if side < 0
            else np.array([0.048, 0.049, 0.059])
        )
        contrast = np.array([0.015, 0.017, 0.024])
        textile(
            curve(inner, 55),
            curve(outer, 55),
            [
                contrast,
                slate * 1.35,
                slate * 1.03,
                slate * 0.88,
                slate * 0.72,
                contrast,
                contrast,
            ],
            [-5, 0, 1.3, 1, 0.5, 0, -7],
        )

    # Seat the baldric over the robe and return it across the back. The
    # buckle centre is taken from the retained metal primitive in the body.
    nodes = [
        [144, 982, -67],
        [125, 1050, -86],
        [79, 1150, -113],
        [23, 1250, -127],
        [-47, 1360, -121],
        [-109, 1430, -106],
        [-142, 1475, -62],
        [-151, 1504, -16],
        [-146, 1486, 38],
        [-135, 1458, 83],
        [-114, 1405, 116],
        [-86, 1363, 147],
        [-56, 1316, 163],
        [-25, 1265, 159],
        [13, 1202, 149],
        [54, 1140, 151],
        [98, 1076, 141],
        [135, 1024, 134],
        [140, 977, 106],
    ]
    path = curve(nodes, 94)
    # Sweep across the shoulder and taper the turned leather edges.
    tangent = unit(np.gradient(path, axis=0))
    axis = unit([1.0, 0, 0] - tangent * tangent[:, :1])
    t = np.array([-1, -0.91, -0.81, 0, 0.81, 0.91, 1])
    G = path[:, None] + axis[:, None] * t[None, :, None] * 24
    # Fit the strap by intersecting a ray from the centre of the chest
    # through the actual triangle shell. A preset offset would leave gaps
    # on the sloped shoulder and cut through the back.
    from scipy.ndimage import gaussian_filter1d

    q = F[labels[F[:, 0]] == 11]
    A, B, C = (P[q] * 1000).transpose(1, 0, 2)
    normal = np.cross(B - A, C - A)
    for i in range(58):
        eye = np.array([0, min(path[i, 1], 1360), 0.0])
        direction = unit(G[i] - eye)
        dist = ((A - eye) * normal).sum(1)[None, :] / (direction @ normal.T + 1.0e-10)
        hit = eye + direction[:, None] * dist[:, :, None]
        inside = dist > 0
        for a, b in [(A, B), (B, C), (C, A)]:
            inside &= (np.cross(b - a, hit - a) * normal).sum(2) >= -1.0e-6
        nearest = np.max(np.where(inside, dist, 0.0), axis=1)
        # Integrate front overlap near the brass buckle.
        fit = sm(i, 0, 5) * sm(i, 56, 42) * (nearest > 0)
        G[i] = mix(G[i], eye + direction * (nearest + 6.0)[:, None], fit)
    G = gaussian_filter1d(G, 0.86, axis=0, mode="nearest")
    # Turn the leather at both sides rather than leaving a razor edge.
    G += (
        unit(np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1)))
        * np.array([-4.4, -0.5, 0.6, 1.3, 0.6, -0.5, -4.4])[None, :, None]
    )
    G[:, :, 2] += 4 * bell(np.arange(len(path)), 62, 6)[:, None]
    leather = np.array([0.071, 0.036, 0.025])
    panel(
        G,
        leather * np.array([0.44, 0.87, 1.32, 1.02, 1.22, 0.79, 0.36])[None, :, None],
        True,
    )

    # The jade token used to float below the waist with no suspension.
    # Keep its original green stone. Bridge its top edge to the red belt.
    for s in [-1, 1]:
        v = curve(
            [
                [53 + 9 * s, 976, 150],
                [53 + 8 * s, 938, 159],
                [52 + 6 * s, 879, 152],
                [51 + 3 * s, 826, 177],
                [51 + 7 * s, 780, 211],
            ],
            16,
        )
        panel(cord_grid(v, 2.9, 6), [0.141, 0.029, 0.017], False, pendant_weights)
    v = curve([[51, 802, 197], [51, 794, 203], [51, 786, 208]], 5)
    panel(
        cord_grid(v, np.array([5, 7, 8, 7, 6])),
        [0.24, 0.132, 0.055],
        False,
        pendant_weights,
    )
    part(
        "robe",
        np.vstack(V),
        np.vstack(Fout),
        material("Collar · silk and leather"),
        rgb=np.vstack(C0),
        jw=(np.vstack(J0), np.vstack(W0)),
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
    # Fine tapered highlights following the main comb direction.
    fibre = (
        2 * np.pi * u0
        + 0.016 * np.sin(6 * v0 + 13 * u0)
        + 0.006 * np.sin(11 * v0 - 37 * u0)
    )
    tint += 4 * np.sin(193 * fibre) * (0.5 + 0.5 * np.sin(3 * v0 + 31 * u0))
    tint += 17 * sm(np.sin(41 * fibre), 0.965, 1) * sm(np.cos(9 * fibre + v0 * 7), 0, 1)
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
                    [36, 1746, 71],
                    [51, 1725, 95],
                    [67, 1700, 94],
                    [74, 1673, 81],
                    [77, 1646 if sign > 0 else 1639, 66],
                ]
            ),
            1.16,
            0.77,
            "front",
        )
        lock(
            side(
                [
                    [63, 1661, -16],
                    [66, 1632, -39],
                    [53, 1610, -55],
                    [43, 1592, -57],
                    [37, 1584, -61],
                ]
            ),
            1.76,
            1.1,
            "nape",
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
