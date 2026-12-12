"""Fit the two approved user heads and crossover garments in millimetres.
Input hashes pin the authoring topology and approved coefficients.
See WORLD_3D_PORTRAIT_COSTUME_20261213.ko.md for source paths.
"""

import numpy as np
from pathlib import Path
import struct, json, io, hashlib
from PIL import Image
import argparse


def sha(b):
    return hashlib.sha256(b).hexdigest()


def unit(v):
    return v / np.maximum(1e-11, np.linalg.norm(v, axis=-1, keepdims=True))


def bell(x, c, r):
    return np.exp(-(((x - c) / r) ** 2))


def sm(x, a, b):
    u = np.clip((x - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


class Asset:
    def __init__(self, path):
        data = Path(path).read_bytes()
        n = struct.unpack("<I", data[12:16])[0]
        self.d = json.loads(data[20 : n + 20])
        self.bin = bytearray(data[n + 28 :])
        self.m = self.d["meshes"]
        self.a = self.d["accessors"]

    def view(self, i):
        a = self.a[i]
        v = self.d["bufferViews"][a["bufferView"]]
        assert "extensions" not in v, v.keys()
        dt = np.dtype(
            {
                5120: "i1",
                5121: "u1",
                5122: "<i2",
                5123: "<u2",
                5125: "<u4",
                5126: "<f4",
            }[a["componentType"]]
        )
        c = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]
        return np.ndarray(
            (a["count"], c),
            dtype=dt,
            buffer=self.bin,
            offset=v.get("byteOffset", 0) + a.get("byteOffset", 0),
            strides=(v.get("byteStride", c * dt.itemsize), dt.itemsize),
        )

    def att(self, p, k="POSITION"):
        return self.view(p["attributes"][k])

    def idx(self, p):
        return self.view(p["indices"]).reshape(-1, 3)

    def bounds(self, p):
        a = self.a[p["attributes"]["POSITION"]]
        v = self.att(p)
        a.update(min=v.min(0).tolist(), max=v.max(0).tolist())

    def image(self, j):
        v = self.d["bufferViews"][self.d["images"][j]["bufferView"]]
        t = v.get("byteOffset", 0)
        return np.array(
            Image.open(io.BytesIO(self.bin[t : t + v["byteLength"]])).convert("RGB")
        )

    def save(self, path):
        self.bin += b"\0" * (-len(self.bin) % 4)
        self.d["buffers"][0]["byteLength"] = len(self.bin)
        s = json.dumps(
            self.d, separators=(",", ":"), ensure_ascii=False, allow_nan=False
        ).encode()
        s += b" " * (-len(s) % 4)
        Path(path).write_bytes(
            struct.pack(
                "<4sIII4s", b"glTF", 2, 28 + len(s) + len(self.bin), len(s), b"JSON"
            )
            + s
            + struct.pack("<I4s", len(self.bin), b"BIN\0")
            + self.bin
        )


S = 1157.043099
T = np.array([0.01684, 620.95686, 238.67818])


def raster(v, f, uv, shape):
    from scipy.ndimage import distance_transform_edt

    h, w = shape[:2]
    out = np.zeros((h, w, 3), np.float32)
    uv = uv * np.array([w, h]) - 0.5
    for a, b, c in f.astype(int):
        l, r, t = uv[[a, b, c]]
        x0, y0 = np.maximum(0, np.ceil(np.minimum(l, np.minimum(r, t)))).astype(int)
        x1, y1 = np.minimum(
            [w, h], np.floor(np.maximum(l, np.maximum(r, t))) + 1
        ).astype(int)
        if x0 >= x1 or y0 >= y1:
            continue
        (dx, dy), (ex, ey) = r - l, t - l
        det = dx * ey - dy * ex
        if abs(det) < 1e-6:
            continue
        y, x = np.ogrid[y0:y1, x0:x1]
        x = x - l[0]
        y = y - l[1]
        u = (x * ey - y * ex) / det
        w1 = (y * dx - x * dy) / det
        ok = (u >= -1e-6) & (w1 >= -1e-6) & (u + w1 <= 1.000001)
        out[y0:y1, x0:x1][ok] = (
            v[a] + u[ok, None] * (v[b] - v[a]) + w1[ok, None] * (v[c] - v[a])
        )
    distances, ix = distance_transform_edt(out[:, :, 1] == 0, return_indices=True)
    used = distances <= 4
    return used, out[ix[0][used], ix[1][used]]


def blend(old, new, t):
    return old + (new - old) * t[:, None]


def paint(a, s, xyz, used):
    # Sample the approved head in its own bind space, including the F03 preset.
    # The eye shape follows the existing canthi. Do not mirror the whole skin.
    im = a.image(1)
    p = im[used].astype(np.float32)
    x, y, z = xyz.T
    r = np.abs(x)
    face = sm(z, 34, 65) if s else sm(z, 87, 117)
    skin = face * sm(y, 1485 if s else 1349, 1517 if s else 1370)
    if s:
        # Sun-warmed, desaturated. Age comes from planes, not a full beard.
        p += skin[:, None] * [-11, -4, -2]
        p = blend(p, [179, 124, 98], 0.28 * skin * bell(r, 1, 14) * bell(y, 1576, 9))
        p = blend(p, [105, 81, 66], 0.24 * face * bell(r, 49, 13) * bell(y, 1557, 24))
        p = blend(p, [114, 70, 57], 0.20 * face * bell(r, 22, 27) * bell(y, 1543, 8))
        p = blend(
            p,
            [107, 88, 78],
            0.16 * sm(1543 - y, 0, 37) * sm(z, 12, 59) * sm(y, 1480, 1500),
        )
        # A long sloping healed cut on his right cheek.
        d = y - (1606 + 0.45 * (x + 24) + 0.44 * np.sin(x * 0.48))
        cut = sm(-x, 23, 33) * sm(x, -55, -48) * sm(z, 34, 58)
        p = blend(p, [127, 62, 46], 0.38 * cut * bell(d, 0, 1.26))
        p = blend(p, [108, 35, 26], 0.63 * cut * bell(d, 0, 0.6))
        p = blend(p, [250, 201, 166], 0.45 * cut * bell(d, -1.25, 0.46))
        for k in [-43, -36]:
            p = blend(
                p,
                [94, 45, 31],
                0.45 * cut * bell(x - k + 0.58 * d, 0, 0.51) * bell(d, 0, 2.4),
            )
        cx = 30.8
        ey = 1612.3
    else:
        # Neutralize the donor's flushed nose and strong cheek patches while
        # keeping the owner's lip, lower cheek, malar and forehead coordinates.
        p += skin[:, None] * [1, 2, -1]
        p = blend(p, [203, 164, 139], 0.59 * face * bell(r, 34, 15) * bell(y, 1417, 15))
        p = blend(p, [212, 173, 146], 0.55 * face * bell(r, 0, 15) * bell(y, 1411, 13))
        p = blend(p, [199, 151, 132], 0.26 * face * bell(r, 30, 17) * bell(y, 1429, 10))
        p = blend(p, [176, 117, 95], 0.36 * face * bell(r, 8, 4) * bell(y, 1404, 1.3))
        p = blend(p, [244, 205, 178], 0.54 * face * bell(x, -2, 2) * bell(y, 1412, 1.5))
        p = blend(
            p, [187, 129, 113], 0.22 * face * bell(r, 12, 4.2) * bell(y, 1428, 16)
        )
        cx = 30.5
        ey = 1445.4
    u = (r - cx) / (16.4 if s else 15.9)
    v = y - ey
    # Clean residual eyelid and eyebrow pigment, independently of eye aperture.
    erase = (
        sm(r, 7, 15)
        * sm(r, 54, 47)
        * sm(v, -14, -5)
        * sm(v, 32, 24)
        * sm(z, 42 if s else 87, 60 if s else 106)
    )
    tone = np.tile([219, 171, 144] if s else [211, 173, 147], (len(x), 1)).astype(
        np.float32
    )
    tone -= (bell(v, 4, 9) * bell(u, -0.35, 1.17))[:, None] * (
        [29, 32, 28] if s else [25, 32, 30]
    )
    p = blend(p, tone, 0.91 * erase)
    p = blend(
        p,
        [93, 53, 40] if s else [151, 101, 82],
        (0.29 if s else 0.16)
        * face
        * bell(v, -6 + 0.8 * u, 3.1)
        * bell(u, -0.02, 0.85),
    )
    p = blend(p, [247, 201, 163], 0.25 * face * bell(v, -5, 1.5) * bell(u, 0.08, 0.75))
    arc = np.maximum(0, 1 - u * u)
    mid = (2.3 if s else 2.05) * u
    hi = mid + (3.7 if s else 4.1) * arc**0.74 - 0.6 * u * arc
    lo = mid - (3.15 if s else 3.42) * arc**0.85
    cut = sm(np.abs(u), 1.06, 0.91) * face
    alpha = sm(v, lo - 0.5, lo + 0.55) * sm(v, hi + 0.45, hi - 0.56) * cut
    # Irises with a dark limbus, amber lower bounce, small asymmetric glints.
    dx = x - np.sign(x) * (29.0 if s else 29.8)
    rad = np.hypot(dx, v - (1.1 if s else 0.85))
    iris = np.tile([55, 38, 28] if s else [69, 44, 32], (len(x), 1)).astype(np.float32)
    iris += bell(v, -1.7, 1.75)[:, None] * [32, 23, 12]
    iris = blend(iris, [24, 18, 17], np.maximum(sm(rad, 4.05, 5.1), sm(rad, 2.9, 2.12)))
    iris = blend(iris, [232, 212, 190], bell(dx, -1.9, 0.89) * bell(v, 1.38, 0.78))
    scl = np.tile([197, 175, 157] if s else [206, 183, 162], (len(x), 1)) * (
        1 - 0.20 * u.clip(-1, 1)[:, None] ** 2
    )
    p = blend(p, blend(iris, scl, sm(rad, 4.8, 5.68)), alpha)
    p = blend(
        p,
        [48, 32, 23] if s else [77, 46, 34],
        (0.40 if s else 0.36) * cut * bell(v, hi + 3.1 * arc + 0.5, 0.87),
    )
    p = blend(p, [74, 43, 30], (0.475 if s else 0.255) * cut * bell(v, lo - 0.05, 0.7))
    p = blend(
        p,
        [33, 21, 17],
        0.92
        * face
        * bell(v, hi + 0.08, 1.02 if s else 0.96)
        * sm(u, -1.055, -0.87)
        * sm(u, 1.24, 0.97),
    )
    p = blend(
        p,
        [52, 33, 26],
        0.86 * face * bell(v, 2.52 * u, 0.8) * sm(u, 0.8, 0.99) * sm(u, 1.41, 1.1),
    )
    # Keep Seolo's focused brow and Sodan's soft, lighter taper distinct.
    t = (r - 9) / 46
    by = (
        10.9 + 7.9 * t - 3.9 * sm(t, 0.77, 1)
        if s
        else 12.6 + 5.4 * np.sin((t - 0.08) * 2.7) - 2.65 * sm(t, 0.64, 1)
    )
    thick = (3.36 if s else 1.72) * (1 - 0.42 * sm(t, 0.36, 1))
    b = (
        sm(t, -0.015, 0.115)
        * sm(t, 1.05, 0.825)
        * sm(z, 35 if s else 88, 62 if s else 113)
    )
    p = blend(p, [71, 44, 32], (0.54 if s else 0.37) * b * bell(v, by - 1, thick * 2))
    p = blend(
        p,
        [38, 24, 19] if s else [56, 39, 30],
        (0.98 if s else 0.82)
        * b
        * bell(v, by, thick)
        * (0.96 + 0.04 * np.sin(4 * r - 2 * v)),
    )
    if s:
        p = blend(
            p,
            [87, 52, 36],
            0.24 * face * bell(r, 5 + 0.21 * (v - 14), 1.42) * bell(v, 15, 7),
        )
        p = blend(
            p, [235, 185, 148], 0.26 * face * bell(x, -2.5, 3) * bell(y, 1587, 16)
        )
        lip = 1543.6 - 0.88 * bell(r, 0, 3) + 0.42 * bell(r, 6, 4) - 0.002 * r * r
        m = face * sm(r, 25, 18)
        p = blend(p, [162, 91, 73], 0.71 * m * bell(y, lip + 1.9, 3.1))
        p = blend(p, [208, 155, 128], 0.73 * m * bell(y, lip - 3, 3.2))
        p = blend(p, [81, 41, 32], 0.82 * m * bell(y, lip, 0.94))
    else:
        lip = 1384.3 - 0.51 * bell(r, 1, 3) + 0.8 * bell(r, 6, 3.4) - 0.001 * r * r
        m = face * sm(r, 21, 14)
        p = blend(p, [199, 145, 127], 0.47 * m * bell(y, lip - 3.4, 7))
        p = blend(p, [161, 92, 79], 0.72 * m * bell(y, lip + 1.9, 2.64))
        p = blend(p, [208, 139, 121], 0.68 * m * bell(y, lip - 2.7, 3.3))
        p = blend(p, [90, 45, 35], 0.76 * m * bell(y, lip, 0.95))
        p = blend(
            p, [253, 208, 187], 0.53 * m * bell(x, -3, 3) * bell(y, lip - 3.6, 0.75)
        )
    im[used] = np.clip(p, 0, 255)
    return im


def pack_image(a, img):
    # Repack only the image view, preserving all remaining buffer bytes.
    b = io.BytesIO()
    Image.fromarray(img).save(b, "PNG", compress_level=6)
    payload = b.getvalue()
    v = a.d["bufferViews"][a.d["images"][1]["bufferView"]]
    start = v.get("byteOffset", 0)
    stop = start + v["byteLength"]
    delta = len(payload) - v["byteLength"]
    pad = -delta % 4
    a.bin = a.bin[:start] + payload + b"\0" * pad + a.bin[stop:]
    v["byteLength"] = len(payload)
    for u in a.d["bufferViews"]:
        if u.get("byteOffset", 0) >= stop:
            u["byteOffset"] += delta + pad


def build(root, path):
    for who in ["seolo", "sodan"]:
        s = who == "seolo"
        original = root / (who + ".glb")
        assert sha(original.read_bytes()) == SOURCES[who]
        assert sha((root / "finish.glb").read_bytes()) == SOURCES["finish"]
        approved = Asset(original)
        a = approved if s else Asset(root / "finish.glb")
        p = approved.m[2 if s else 4]["primitives"][3 if s else 2]
        v = approved.att(p) * (S if s else 1000) + (T if s else 0)
        uv = approved.att(p, "TEXCOORD_0")
        used, xyz = raster(v, approved.idx(p), uv, a.image(1).shape)
        tex = paint(a, s, xyz, used)
        pack_image(a, tex)
        body(a, s)
        if not s:
            # Preserve exact zero coefficients without shipping a second motion set.
            # The viewer restores only position and normal on face and cap.
            m = a.m[4]["primitives"]
            a.bin += b"\0" * (-len(a.bin) % 4)
            offset = len(a.bin)
            for part in [m[2], m[4]]:
                for key in ["POSITION", "NORMAL"]:
                    a.bin += a.att(part, key).astype("<f4").tobytes()
            m[2].setdefault("extras", {})["sodanNeutralView"] = len(a.d["bufferViews"])
            a.d["bufferViews"].append(
                dict(buffer=0, byteOffset=offset, byteLength=len(a.bin) - offset)
            )
        a.save(path / ("seolo.glb" if s else "finish.glb"))


def surface_normal(v, f):
    i, j, k = v[f].transpose(1, 0, 2)
    cr = np.cross(j - i, k - i)
    n = np.zeros_like(v)
    for corner in f.T:
        np.add.at(n, corner, cr)
    return unit(n)


def warp(a, p, q):
    # Transport the authored normal through each local deformation rather than
    # replacing seam normals with independent flat-face estimates.
    old = a.att(p).astype(float)
    f = a.idx(p)
    n = a.att(p, "NORMAL")
    before = surface_normal(old, f)
    after = surface_normal(q, f)
    turn = np.cross(before, after)
    denom = (1 + np.sum(before * after, axis=1))[:, None]
    if np.min(denom) < 0.25:
        raise ValueError("Normal reversal")
    changed = np.linalg.norm(turn, axis=1) > 1.0e-7
    d = n.astype(float)
    d = unit(d + np.cross(turn, d) + np.cross(turn, np.cross(turn, d)) / denom)
    if n.dtype == np.int16:
        d = np.rint(d * 32767)
    n[changed] = d[changed]
    a.att(p)[:] = q
    a.bounds(p)


def detail_head(a, s):
    if s:
        m = a.m[2]["primitives"]
        p = m[1]
        v = a.att(p).astype(float) * S + T
        # Work on the twelve existing swept locks. Leave every nape endpoint intact.
        for k, (dx, dy, dz, bow) in enumerate(
            [
                (-4, -14, 5, -5),
                (4, -18, 7, -1),
                (-12, -15, -3, -3),
                (-5, -9, 3, 1),
                (3, -10, 5, 5),
                (-4, -15, 9, 3),
                (6, -7, -1, 5),
                (2, -8, 5, 2),
                (1, -20, 0, 3),
                (-1, -16, 1, 2),
                (3, -6, 0, -4),
                (0, -8, 1, 2),
            ]
        ):
            ids = slice(3841 + 242 * k, 3841 + 242 * (k + 1))
            q = v[ids]
            w = sm(q[:, 1], q[:, 1].max() - 8, q[:, 1].min())
            q += w[:, None] * [dx, dy, dz]
            q[:, 0] += bow * np.sin(np.pi * w)
            q[:, 0] += (3.4 if k % 2 else -2.6) * np.sin(np.pi * w * 1.3) * w
            q[:, 2] += np.sin(np.pi * w) * (0.6 if k in [2, 3] else 2.5)
            # Keep the fine tips darker than the light-catching ridge.
            a.att(p, "COLOR_0")[ids, :3] *= (1 + 1.25 * np.sin(w * 3.03))[:, None]
        warp(a, p, (v - T) / S)
        p = m[3]
        v = a.att(p).astype(float) * S + T
        x, y, z = v.copy().T
        # No pose or jaw-width change. Reduce the bulb of the nose and define
        # the turn at the medial brow without pushing the whole forehead forward.
        face = sm(z, 42, 72)
        v[:, 2] += face * (
            1.38 * bell(abs(x), 20, 19) * bell(y, 1626, 7)
            - 1.8 * bell(x, 0, 15) * bell(y, 1577, 11)
            + 0.9 * bell(x, 0, 18) * bell(y, 1515, 13)
        )
        v[:, 1] -= 0.68 * face * bell(abs(x), 14, 10) * bell(y, 1625, 9)
        warp(a, p, (v - T) / S)
        c = a.att(p, "COLOR_0")
        c[:, :3] *= 1 + (face * bell(y, 1613, 7) * bell(abs(x), 30, 15))[:, None] * [
            0.23,
            0.085,
            0.12,
        ]
        # Restore a warm transition at the earlobes rather than oversaturated red.
        c[:, :3] *= 1 + (sm(abs(x), 62, 73) * sm(-z, -10, 8))[:, None] * [
            -0.14,
            0.04,
            0.08,
        ]
    else:
        for j, offset in [
            (22, [7, -12, 6]),
            (23, [5, -17, 10]),
            (24, [2, -10, 12]),
            (25, [-9, -9, 12]),
            (26, [0, -9, 4]),
        ]:
            p = a.m[j]["primitives"][0]
            v = a.att(p).astype(float) * 1000
            x, y, z = v.copy().T
            t = sm(y, 1505, v[:, 1].min())
            v += t[:, None] * offset
            v[:, 0] -= (6 if j in [22, 24] else 4) * np.sin(np.pi * t)
            # A single asymmetric sweep past the brow and loose flyaways by the ear.
            if j == 26:
                sweep = bell(y, 1466, 31)
                v[:, 0] += sweep * 6
                v[:, 1] -= sweep * 7
                v[:, 2] += sweep * 6
            if j in [24, 25]:
                sweep = bell(y, 1441, 50)
                v[:, 0] -= sweep * (8 if j == 25 else 2)
                v[:, 2] += sweep * (18 if j == 25 else 8)
            warp(a, p, v / 1000)
        # Let the ribbon sit over the nape instead of pointing directly at it.
        for j in (0, 1):
            p = a.m[j]["primitives"][0]
            v = a.att(p).astype(float) * 1000
            t = sm(v[:, 1], 1405, 1310)
            v += t[:, None] * [(-1 if j == 0 else 1) * 12, -28, -10]
            warp(a, p, v / 1000)
        a.d["materials"][0]["pbrMetallicRoughness"]["baseColorFactor"] = [
            0.165,
            0.019,
            0.014,
            1,
        ]


def append(a, values, component, kind, index=False):
    raw = values.tobytes()
    a.bin += b"\0" * (-len(a.bin) % 4)
    v = dict(
        buffer=0,
        byteOffset=len(a.bin),
        byteLength=len(raw),
        target=34963 if index else 34962,
    )
    a.bin += raw
    acc = dict(
        bufferView=len(a.d["bufferViews"]),
        componentType=component,
        type=kind,
        count=len(values),
    )
    a.d["bufferViews"].append(v)
    a.a.append(acc)
    return len(a.a) - 1


def cloth(a, s):
    from scipy.interpolate import PchipInterpolator

    m = a.m[2 if s else 4]["primitives"]
    p = m[0]
    scale, off = (S, T) if s else (1000, np.zeros(3))
    c = a.att(p, "COLOR_0")
    cmax = 65535 if s else 1
    C = c[:, :3].astype(float) / cmax
    v = a.att(p).astype(float) * (S / 32767 if s else 1000) + off
    x, y, z = v.copy().T

    # Leave all joints, sleeves' attachment points and hand/prop regions intact.
    def tint(start, end, rgb, mult=1.0):
        C[start:end] *= np.array(rgb) * np.asarray(mult).reshape(-1, 1)

    if s:
        tint(979, 1159, [0.76, 0.89, 0.91])
        tint(1550, 1634, [0.75, 0.91, 0.90])
        tint(1718, 1802, [0.75, 0.91, 0.90])
        for lo in [1634, 1802]:
            tint(lo, lo + 84, [1.39, 1.50, 1.61])
            for row in range(1, 7):
                q = v[lo + row * 12 : lo + (row + 1) * 12]
                q[:] += (q - q.mean(0)) * [0, 0.12, 0.14, 0.09, 0.15, 0.065, 0.015][row]
        for lo in [1550, 1718]:
            for row in range(2, 7):
                q = v[lo + row * 12 : lo + (row + 1) * 12]
                q[:] += (q - q.mean(0)) * [0, 0, 0.05, 0.13, 0.24, 0.33, 0.32][row]
        for lo in [1886, 1935, 1984, 2033, 2082, 2131]:
            for k in range(7):
                i = lo + 7 * k
                tint(
                    i,
                    i + 7,
                    (
                        [0.77, 0.91, 0.93]
                        if lo not in [1886, 2033]
                        else [1.29, 1.43, 1.55]
                    ),
                    np.array([0.83, 1.11, 0.94, 0.81, 1.06, 1, 0.91]),
                )
        # Round off the undershirt folds independently of the outer sleeve.
        tint(1370, 1496, [1.21, 0.77, 0.78])
        # Seat the floating red sash root on the hips. Keep the animated tail
        # clear of the coat, blending out the correction well before its tip.
        tie = v[1466:1496]
        fall = sm(tie[:, 1], 900, 1150)
        tie[:, 2] -= fall * 48
        tie[:, 0] -= fall * 21
        # The underfold and leather ran straight through one another. Retire
        # only their isolated triangle islands, keeping the authored torso.
        drop = [(1159, 1306)]
        # The original neck is too far behind the neckline. Ease the lower throat
        # forwards, leaving its seam with the head and the nape undisturbed.
        n = m[2]
        q = a.att(n).astype(float) * S + T
        co = sm(q[:, 1], 1464, 1378) * sm(q[:, 2], 0, 33)
        q[:, 2] += co * 40
        q[:, 1] -= co * 42
        q[:, 0] *= 1 - 0.06 * co
        # Bring the sleeve roots beneath the shoulder and join them at the facing.
        for lo in [1550, 1718]:
            vs = v[lo : lo + 35]
            r = sm(abs(vs[:, 0]), 142, 66)
            vs[:, 1] -= r * 31
            vs[:, 0] *= 1 - 0.21 * r
        q[:, 0] *= 1 - 0.052 * bell(abs(q[:, 0]), 64, 19) * bell(q[:, 1], 1442, 23)
        warp(a, n, (q - T) / S)
    else:
        drop = [(1097, 1274), (6812, 6944)]
        n = m[1]
        q = a.att(n).astype(float) * 1000
        x1, y1, z1 = q.copy().T
        co = (
            sm(y1, 1335, 1270)
            * sm(z1, 26, 76)
            * sm(abs(x1), 97, 38)
            * sm(y1, 1170, 1250)
        )
        q[:, 1] -= co * 60
        q[:, 2] += co * 42
        warp(a, n, q / 1000)
        # Open the centre of the old standing collar. Retain its side and
        # shoulder weights. The new inner fabric follows this opening.
        j = np.arange(len(x))
        w = (j >= 201) & (j < 1097)
        v[:, 1] -= w * sm(y, 1218, 1296) * sm(z, 49, 82) * bell(x, 0, 39) * 44
        # Fold the old standing collar inside the new neckline on both sides.
        roll = w * sm(y, 1246, 1320) * sm(abs(x), 92, 50)
        v[:, 1] -= roll * 29
        v[:, 0] *= 1 - roll * 0.15
        v[:, 2] -= roll * sm(z, 18, 64) * 12
        tint(
            201,
            1097,
            [1.025, 1, 1.026],
            1 - 0.15 * bell(x[201:1097], -25, 36) * bell(y[201:1097], 1130, 140),
        )
        for lo in [1274, 2674]:
            tint(lo, lo + 196, [1.03, 1.01, 1.04])
            # Project offsets in the plane normal to the sleeve axis. The cuff
            # end folds back on itself in the index stream, so don't assume rings.
            # Keep the outer cuff round when the forearm folds back against the upper arm.
            weights = a.att(p, "WEIGHTS_0")
            weights[lo + 112 : lo + 196, :2] = [0.93, 0.07]
            side = 1 if lo == 1274 else -1
            for base, outerSleeve in [(lo, True), (lo + 196, False)]:
                q = v[base : base + 196]
                xx = q[:, 0].copy() * side
                h = q[:, 1].copy()
                t = (xx - 201) * 0.636 - (h - 1142) * 0.772
                r = (xx - 201) * 0.772 + (h - 1142) * 0.636
                if outerSleeve:
                    vol = sm(t, -57, 102) * 0.14
                else:
                    vol = -0.27 * sm(t, 249, 133)
                q[:, 0] += vol * r * 0.772 * side
                q[:, 1] += vol * r * 0.636
                q[:, 2] += vol * (q[:, 2] - 37)
                if not outerSleeve:
                    tint(
                        base,
                        base + 196,
                        [0.86, 0.78, 0.96],
                        1 + 0.42 * bell(t, 226, 14),
                    )
        for lo, end in [(4862, 5011), (5011, 5160), (5160, 5307), (5307, 5456)]:
            u = x[lo:end]
            w = sm(945 - y[lo:end], 0, 355)
            tint(
                lo,
                end,
                [0.81, 0.72, 0.90] if lo == 5011 else [1.045, 1.01, 1.06],
                1 + w * (0.105 * np.cos(u / 21) - 0.21 * bell(abs(u), 123, 16)),
            )
        tint(5906, 6482, [0.80, 0.72, 0.76])
        tint(6482, 6542, [0.83, 0.74, 0.76])
        tint(4073, 4712, [0.80, 0.75, 0.91])
    c[:, :3] = np.clip(C * cmax, 0, cmax)
    warp(a, p, np.rint((v - T) * 32767 / S) if s else v / 1000)
    if not s:
        # A shared folded hem closes the two layers at the elbow. Use the
        # same skin at the join, with the lining tapering into the wrist.
        joints = a.att(p, "JOINTS_0")
        for lo in [1274, 2674]:
            inside = lo + 196
            side = 1 if lo == 1274 else -1
            elbow = np.array([305 * side, 1066, 25])
            upper = np.array([0.677 * side, -0.736, 0])
            lower = np.array([0.519 * side, -0.572, 0.633])
            rim = v[lo + 112 : inside]
            rim[:] = elbow - 38 * upper + 0.86 * (rim - elbow)
            lip = v[lo + 168 : inside]
            dst = v[inside : inside + 112].reshape(4, 28, 3)
            dst[0] = lip
            dst[1] = elbow - 29 * upper + 0.58 * (lip - lip.mean(0))
            # Orient the last two sections to the bent forearm, using
            # the actual symmetric rim of the close-fitting undersleeve.
            glove = v[lo + 392 : lo + 476].reshape(3, 28, 3)
            spoke = glove[1] - glove[1].mean(0)
            dst[2] = elbow + 1.46 * spoke
            dst[3] = elbow + 69 * lower + 1.70 * spoke
            # The dark wrist wrap starts inside the opening. End the hidden
            # upper return before the tight elbow fold.
            glove[0] = elbow + 67 * lower + 0.66 * spoke
            glove[1] = elbow + 84 * lower + 0.83 * spoke
            joints[lo + 392 : lo + 420] = joints[lo + 420]
            weights[lo + 392 : lo + 420, :2] = [1, 0]
            a.att(p)[lo + 392 : lo + 448] = v[lo + 392 : lo + 448] / 1000
            for i, t in enumerate([0.07, 0.12, 0.50, 1.0]):
                u = slice(inside + i * 28, inside + (i + 1) * 28)
                joints[u] = joints[lo + 168]
                weights[u, :2] = [1 - t, t]
                if t == 1:
                    joints[u, 0] = 0
            C[inside : inside + 28, :3] = 0.74 * C[lo + 168 : inside, :3]
            c[inside : inside + 28, :3] = C[inside : inside + 28, :3]
            a.att(p)[lo + 112 : inside + 112] = v[lo + 112 : inside + 112] / 1000
            norms = surface_normal(v, a.idx(p))
            a.att(p, "NORMAL")[lo + 392 : lo + 476] = norms[lo + 392 : lo + 476]
            a.att(p, "NORMAL")[lo + 84 : inside + 112] = norms[lo + 84 : inside + 112]
        a.bounds(p)
    f = a.idx(p)
    discard = np.zeros(len(f), bool)
    for l, r in drop:
        contained = (f >= l) & (f < r)
        assert np.array_equal(contained.all(1), contained.any(1))
        discard |= contained.all(1)
    kept = f[~discard].reshape(-1)
    a.view(p["indices"])[: len(kept), 0] = kept
    a.a[p["indices"]]["count"] = len(kept)
    V = []
    F = []
    colors = []
    J = []
    W = []

    def strip(q, col, reverse=False, bind=None):
        nr, nc = q.shape[:2]
        u = np.arange(nr * nc).reshape(nr, nc)[:-1, :-1].reshape(-1, 1)
        f = (u + np.array([0, 1, nc, 1, nc + 1, nc])).reshape(-1, 3)
        F.append((f[:, ::-1] if reverse else f) + sum(map(len, V)))
        vs = q.reshape(-1, 3)
        V.append(vs)
        colors.append(np.broadcast_to(col, q.shape).reshape(-1, 3))
        y = vs[:, 1]
        j = np.zeros((len(y), 4), np.uint8)
        w = np.zeros_like(j, float)
        if bind is None:
            j[:] = [1, 3, 4, 43 if s else 47]
            heights = (
                [1135, 1204, 1310, 1380, 1466] if s else [955, 1080, 1170, 1255, 1335]
            )
            for i, k in enumerate([0, 1, 2, 2, 3]):
                w[:, k] += np.interp(y, heights, np.eye(5)[i])
            w[:, 3] *= 0.65
            w[:, 2] += 1 - w.sum(1)
        else:
            j[:, 0] = bind
            w[:, 0] = 1
        j[w == 0] = 0
        J.append(j)
        W.append(w)

    def smooth(nodes, num):
        return PchipInterpolator(np.arange(len(nodes)), np.array(nodes, float))(
            np.linspace(0, len(nodes) - 1, num)
        )

    ivory = np.array([0.695, 0.61, 0.483]) if s else np.array([0.72, 0.67, 0.59])
    outer = np.array([0.044, 0.061, 0.045]) if s else np.array([0.68, 0.615, 0.55])
    trim = np.array([0.212, 0.138, 0.221])
    # Both sides are continuous from the nape to the chest. The underlap
    # turns inside before reaching the belt. Each edge has its own facing.
    for side in [-1, 1]:
        if s:
            edge = [
                [0, 1470, -89],
                [47, 1466, -84],
                [66, 1462, -48],
                [58, 1454, 11],
                [48, 1430, 45],
                [27, 1393, 69],
                [4, 1358, 88],
                [-18, 1319, 99],
                [-42, 1275, 101],
                [-71, 1216, 99],
                [-101, 1165, 88],
                [-113, 1130, 77],
                [-116, 1108, 51],
            ]
            turn = [
                [0, 1411, -106],
                [56, 1410, -96],
                [91, 1422, -52],
                [97, 1407, 20],
                [88, 1380, 56],
                [72, 1348, 76],
                [54, 1316, 89],
                [33, 1277, 96],
                [10, 1237, 99],
                [-14, 1188, 98],
                [-36, 1144, 94],
                [-48, 1106, 94],
                [-54, 1099, 72],
            ]
        else:
            edge = [
                [0, 1342, -25],
                [34, 1336, -20],
                [50, 1328, 16],
                [49, 1313, 65],
                [39, 1287, 92],
                [24, 1258, 103],
                [5, 1228, 126],
                [-18, 1193, 139],
                [-38, 1156, 147],
                [-64, 1106, 134],
                [-88, 1045, 102],
                [-105, 987, 78],
                [-109, 946, 55],
                [-109, 931, 40],
            ]
            turn = [
                [0, 1288, -49],
                [44, 1283, -38],
                [80, 1286, -5],
                [91, 1277, 47],
                [91, 1252, 79],
                [82, 1226, 98],
                [67, 1191, 129],
                [50, 1150, 140],
                [28, 1110, 147],
                [3, 1061, 131],
                [-22, 1010, 116],
                [-39, 969, 104],
                [-43, 949, 98],
                [-42, 925, 80],
            ]
        if side < 0:
            edge = edge[:9]
            turn = turn[:9]
            for u in [edge, turn]:
                for i, k in [(6, 3), (7, 8), (8, 30)]:
                    u[i][2] -= k
            turn[6][2] += 5
            turn[7][2] += 10
        L = smooth(edge, len(edge) * 4 - 3)
        R = smooth(turn, len(L))
        L[:, 0] *= side
        R[:, 0] *= side
        n = unit(np.cross(R - L, np.gradient((R + L) / 2, axis=0))) * (-side)
        if s:
            palette = [
                ivory * 0.60,
                ivory,
                ivory * 0.91,
                ivory * 0.63,
                outer * 0.55,
                outer * 1.17,
                outer,
                outer * 0.55,
                outer * 0.43,
            ]
            fractions = [0, 0.04, 0.33, 0.35, 0.36, 0.4, 0.85, 0.96, 1]
        else:
            palette = [
                trim * 0.7,
                trim,
                trim * 0.89,
                ivory * 0.60,
                ivory,
                ivory * 0.97,
                ivory * 0.88,
                trim * 1.13,
                trim,
                trim * 0.71,
                ivory * 0.91,
            ]
            fractions = [
                0,
                0.035,
                0.115,
                0.132,
                0.16,
                0.27,
                0.62,
                0.635,
                0.89,
                0.935,
                1,
            ]
        t = np.array(fractions)[None, :, None]
        q = L[:, None, :] * (1 - t) + R[:, None, :] * t
        height = (
            [-4, 1, 2, 1, 2, 5, 3, 1, -9] if s else [-3, 1, 1, 0, 2, 4, 3, 3, 2, 1, -8]
        )
        q += n[:, None, :] * np.array(height)[None, :, None]
        # Turn the outside edge down into the original fabric. Keep the rear
        # seam flush and the lapel edge narrow, also in profile.
        tuck = sm(np.arange(len(q)), 17, 10)[:, None]
        q[:, -1, 1:2] -= tuck * (19 if s else 23)
        q[:, -1, 2:3] -= (1 - tuck) * 17
        q[:, 0:2, 2] += (
            sm(np.arange(len(q)), 6, 13)[:, None]
            * sm(np.arange(len(q)), 21, 16)[:, None]
            * (3 if s else 4.8)
        )
        # Return the outermost fold underneath the lining rather than showing a
        # hollow shell through the V from the opposite three-quarter view.
        if not s:
            q[:, :3, 0] += (
                side
                * np.array([1.0, 1.0, 0.65])[None, :]
                * bell(np.arange(len(q)), 14, 5)[:, None]
            )
            q[:, 0, 0] -= side * 0.5
            q[:, 0:3, 2] += (
                np.array([3, 3, 1])[None, :] * bell(np.arange(len(q)), 15, 6)[:, None]
            )
            q[0:9, -2, 1] -= 6
            # Turn the purple edging underneath near the back.
            q[:, 0, 1] -= bell(np.arange(len(q)), 13, 4) * 3
            # Allow the upper fold to pass over the bodice in the forward lean.
            if side > 0:
                q[:, :, 2] += 8 * bell(q[:, :, 1], 1095, 64)
        # Physical narrow return face for the inside of the neckline.
        back = q[:, 0].copy()
        back[:, 0] *= 1 - 0.29 * tuck[:, 0]
        back[:, 2] += 5 - 17 * sm(back[:, 2], -28, 45)
        back[:, 1] -= tuck[:, 0] * 7
        if not s:
            back = q[:, 0].copy()
            back[:, 0] *= 1 - 0.098 * sm(np.arange(len(q)), 16, 10)
            back[:, 1] -= 4
            back[:, 2] -= sm(np.arange(len(q)), 7, 12) * 11
        # Join both sides at the back with the exact same section.
        q[0, :, 0] = 0
        back[0, 0] = 0
        q = np.concatenate([back[:, None], q], axis=1)
        strip(q, np.array([palette[0] * 0.91] + palette), side > 0)
    if s:
        strap = [
            [87, 1116, -97],
            [47, 1201, -120],
            [-45, 1315, -124],
            [-88, 1384, -98],
            [-94, 1418, -69],
            [-100, 1430, -29],
            [-104, 1439, 14],
            [-104, 1429, 47],
            [-99, 1398, 74],
            [-79, 1356, 96],
            [-33, 1295, 115],
            [15, 1240, 119],
            [66, 1181, 111],
            [109, 1124, 75],
            [129, 1090, 45],
        ]
        l = smooth(strap, 80)
        tangent = unit(np.gradient(l, axis=0))
        d = unit(np.cross(tangent, np.tile([1, 0, 0], (len(l), 1))))
        across = unit(np.cross(d, tangent))
        w = np.array([-15, -14, -11, 0, 11, 14, 15])
        q = l[:, None, :] + across[:, None, :] * w[None, :, None]
        design = q.copy()
        # Project the leather onto the actual sleeve, chest and lapel shell.
        # Use the same support bones near the shoulder, not a head attachment.
        from scipy.ndimage import gaussian_filter1d

        surface = f[
            (
                ((f[:, 0] >= 979) & (f[:, 0] < 1159))
                | ((f[:, 0] >= 1718) & (f[:, 0] < 1802))
            )
        ]
        A, B, C = np.concatenate([v[surface], np.vstack(V)[np.vstack(F)]]).transpose(
            1, 0, 2
        )
        norm = np.cross(B - A, C - A)
        for k, ring in enumerate(q):
            eye = np.array([ring[3, 0] * 0.97, min(1335, ring[3, 1]), -7.0])
            ray = unit(ring - eye)
            hit = ((A - eye) * norm).sum(1)[None, :] / (ray @ norm.T + 1e-11)
            points = eye + hit[:, :, None] * ray[:, None, :]
            ok = hit > 0
            for left, right in [(A, B), (B, C), (C, A)]:
                ok &= (np.cross(right - left, points - left) * norm).sum(2) >= -1e-5
            dist = np.max(np.where(ok, hit, 0), axis=1)
            contact = eye + (dist[:, None] + 5) * ray
            valid = (dist > 1) & (np.linalg.norm(contact - ring, axis=1) < 45)
            q[k, valid] = contact[valid]
            # Ease over the folds on the upper chest and roll onto the sleeve.
            mix = sm(k, 19, 31) * sm(k, 65, 55)
            q[k] = q[k] * (1 - mix) + mix * design[k]
        q = gaussian_filter1d(q, 1.25, axis=0, mode="nearest")
        t = np.arange(len(q))
        min_z = design[:, :, 2] - 3
        q[:, :, 2] += (
            np.maximum(0, min_z - q[:, :, 2])
            * sm(t, 41, 53)[:, None]
            * sm(t, 77, 64)[:, None]
        )
        q[:, :, 1] -= bell(t, 33, 5)[:, None] * 9
        q[:, :, 2] -= bell(t, 64, 7)[:, None] * 5
        q += d[:, None, :] * np.array([-5, 0, 1, 1.8, 1, 0, -5])[None, :, None]
        # Place the keeper on this fitted strip, with identical skin falloff.
        clasp = q[
            np.argmin(np.linalg.norm(q[:, 3] - [-34, 1296, 110], axis=1)), 3
        ].copy()

        leather = np.array([0.094, 0.043, 0.025])
        strip(
            q,
            leather * np.array([0.55, 0.72, 1.24, 1, 0.90, 0.67, 0.56])[None, :, None],
            True,
        )
        # The crown of the shoulder travels with the clavicle in the draw pose.
        mix = (sm(t, 20, 33) * sm(t, 56, 43) * 0.46).repeat(7)
        J[-1][:, 3] = int(a.att(p, "JOINTS_0")[1718, 1])
        J[-1][:, 2] = 4
        W[-1][:, 2] += W[-1][:, 3] - mix
        W[-1][:, 3] = mix
        J[-1][W[-1] == 0] = 0
        # Tie the rolled waist cord to the end of the existing loose fabric.
        theta = np.linspace(0, 2 * np.pi, 21)[None, :]
        u = np.linspace(-1, 1, 7)[:, None]
        bow = 1 - 0.68 * u * u
        q = np.stack(
            [
                83 + 27 * np.sin(theta) * bow,
                1116 + 23 * u + 5 * bow * np.sin(theta),
                76 + 20 * bow * np.cos(theta),
            ],
            axis=-1,
        )
        strip(
            q,
            np.array([0.134, 0.023, 0.015]) * (0.85 + 0.24 * np.cos(7 * u)[:, :, None]),
            False,
            1,
        )
        # A small rounded brass keeper, turned with the strap at the chest.
        theta = np.linspace(0, 2 * np.pi, 33)
        U = np.sign(np.cos(theta)) * abs(np.cos(theta)) ** 0.45
        H = np.sign(np.sin(theta)) * abs(np.sin(theta)) ** 0.45
        w = np.array([15, 15, 17, 21, 22, 22])[None, :]
        q = np.stack(
            [
                -0.73 * U[:, None] * w + 0.68 * H[:, None] * w - 34,
                -0.68 * U[:, None] * w - 0.73 * H[:, None] * w + 1296,
                np.broadcast_to([111, 120, 123, 122, 119, 110], (33, 6)),
            ],
            axis=-1,
        )
        q += clasp - [-34, 1296, 116]
        strip(
            q,
            np.array([0.258, 0.145, 0.063])
            * np.array([0.52, 0.72, 1.35, 1, 0.82, 0.54])[None, :, None],
        )
    else:
        # A broad, layered waist sash, with a warm metal clasp and side knot.
        t = np.linspace(0, 2 * np.pi, 65)[:, None]
        u = np.array([0, 0.04, 0.1, 0.48, 0.53, 0.92, 0.98, 1])[None, :]
        rad = np.array([-0.9, 1, 3, 3, 1, 3, 1, -1])[None, :]
        q = np.stack(
            [
                (125 + rad) * np.sin(t),
                902 + u * 60 + 5 * np.sin(t + 0.9) + 4 * np.sin(2 * t) * u,
                (109 + rad) * np.cos(t) + 14,
            ],
            axis=-1,
        )
        strip(
            q,
            np.array([0.190, 0.020, 0.015])
            * np.array([0.42, 0.8, 1.16, 0.85, 0.66, 1.13, 0.8, 0.55])[None, :, None],
            False,
            1,
        )
        a1 = np.linspace(-0.405, -0.205, 6)[:, None]
        v1 = np.array([903, 905, 910, 951, 954, 956])[None, :]
        rr = np.array([0, 4, 6, 6, 4, 0])[None, :]
        q = np.stack(
            [
                (131 + rr) * np.sin(a1),
                v1 + np.sin(a1) * 4,
                (115 + rr) * np.cos(a1) + 14,
            ],
            axis=-1,
        )
        strip(
            q,
            np.array([0.36, 0.182, 0.047])
            * np.array([0.6, 0.92, 1.19, 1.07, 0.87, 0.51])[None, :, None],
            False,
            1,
        )
    vs = np.vstack(V)
    fs = np.vstack(F)
    attrs = dict(
        POSITION=append(a, ((vs - off) / scale).astype("<f4"), 5126, "VEC3"),
        NORMAL=append(a, surface_normal(vs, fs).astype("<f4"), 5126, "VEC3"),
        COLOR_0=append(a, np.vstack(colors).astype("<f4"), 5126, "VEC3"),
        JOINTS_0=append(a, np.vstack(J), 5121, "VEC4"),
        WEIGHTS_0=append(a, np.vstack(W).astype("<f4"), 5126, "VEC4"),
    )
    new = dict(
        attributes=attrs,
        indices=append(a, fs.astype("<u2").ravel(), 5123, "SCALAR", True),
        material=p["material"],
        extras={"name": "crossover coat and ties"},
    )
    a.bounds(new)
    if s:
        m[5] = new
    else:
        m.append(new)


def body(a, s):
    detail_head(a, s)
    cloth(a, s)


SOURCES = {
    "seolo": "e5446616db13e5bffc4cf3aa1602fce38983ded255b1e3af077f3c0bcbd40222",
    "sodan": "872b77a84231ed8a7b4443a7f287db928f20d22274b28c13881a129d8b92e59e",
    "finish": "cd3fce986779e5cb7636e1dd09412522d73f64f0ed7d54b4b4896b3429d6dfcc",
}
if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("inputs", type=Path)
    ap.add_argument("out", type=Path)
    args = ap.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    build(args.inputs, args.out)
