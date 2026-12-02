"""Bake the existing HONRO ART-Q2 pine canopy and a broadleaf crown into a 24 m forest tile."""
import argparse
import io
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter


TOPVIEW = Path(__file__).resolve().parents[1]
PINE = TOPVIEW / 'assets/world3d/props/pine-canopy-q2.glb'
FOREST = TOPVIEW / 'assets/world3d/forest'
SIZE = 512
METERS = 24
SEED = 72166


def pine_crown(path):
    raw = path.read_bytes()
    json_size = struct.unpack_from('<I', raw, 12)[0]
    gltf = json.loads(raw[20:20 + json_size])
    data = memoryview(raw)[28 + json_size:]

    def view(index):
        spec = gltf['bufferViews'][index]
        offset = spec.get('byteOffset', 0)
        return data[offset:offset + spec['byteLength']]

    def attribute(index, components):
        accessor = gltf['accessors'][index]
        assert accessor['componentType'] == 5126
        return np.frombuffer(view(accessor['bufferView']), '<f4',
                             count=accessor['count'] * components,
                             offset=accessor.get('byteOffset', 0)).reshape(-1, components)

    assert gltf['nodes'] == [{'name': 'pine_needle_cohorts', 'mesh': 0}]
    primitive, = gltf['meshes'][0]['primitives']
    assert 'indices' not in primitive
    positions = attribute(primitive['attributes']['POSITION'], 3)
    uv = attribute(primitive['attributes']['TEXCOORD_0'], 2)
    material = gltf['materials'][primitive['material']]
    texture = material['pbrMetallicRoughness']['baseColorTexture']['index']
    image = gltf['images'][gltf['textures'][texture]['source']]
    leaves = np.array(Image.open(io.BytesIO(view(image['bufferView']))).convert('RGBA')) / 255.
    cutoff = material['alphaCutoff']

    size = 136
    footprint = positions[:, [0, 2]]
    middle = (footprint.min(axis=0) + footprint.max(axis=0)) / 2
    spacing = (size - 8) / np.ptp(footprint, axis=0).max()
    screen = (footprint - middle) * spacing + (size - 1) / 2
    heights = (positions[:, 1] - positions[:, 1].min()) / np.ptp(positions[:, 1])
    stamp = np.zeros((size, size, 3), np.float32)
    for index in range(0, len(screen), 3):
        triangle = screen[index:index + 3]
        a, b, c = triangle
        v, w = b - a, c - a
        det = v[0] * w[1] - v[1] * w[0]
        if abs(det) < 1e-6:
            continue
        left, top = np.floor(triangle.min(axis=0)).astype(int)
        right, bottom = np.ceil(triangle.max(axis=0)).astype(int)
        y, x = np.mgrid[top:bottom + 1, left:right + 1]
        xb, yb = x - a[0], y - a[1]
        t = (xb * w[1] - yb * w[0]) / det
        s = (v[0] * yb - v[1] * xb) / det
        barycentric = np.stack((1 - t - s, t, s), axis=-1)
        material_uv = barycentric @ uv[index:index + 3]
        ty, tx = leaves.shape[:2]
        texel = leaves[np.clip(np.rint(material_uv[..., 1] * (ty - 1)).astype(int), 0, ty - 1),
                       np.clip(np.rint(material_uv[..., 0] * (tx - 1)).astype(int), 0, tx - 1)]
        elevation = .18 + .81 * (barycentric @ heights[index:index + 3])
        target = stamp[top:bottom + 1, left:right + 1]
        visible = np.all(barycentric >= 0, axis=-1) & (texel[..., 3] >= cutoff) & (elevation > target[..., 0])
        pigment = texel[..., :3] @ [.2126, .7152, .0722]
        target[visible] = np.stack((elevation, pigment, np.ones_like(pigment)), axis=-1)[visible]
    return stamp


def broadleaf_crown():
    yy, xx = np.mgrid[-1:1:136j, -1:1:136j]
    relief = np.zeros_like(xx)
    for x, y, a, b, peak in [(-.35, -.13, .49, .48, .80), (.24, -.31, .46, .44, .88),
                              (.38, .23, .44, .49, .73), (-.21, .36, .53, .44, .82),
                              (-.07, -.04, .49, .57, 1.0), (.04, -.57, .30, .30, .67)]:
        slope = 1 - ((xx - x) / a)**2 - ((yy - y) / b)**2
        relief = np.maximum(relief, np.sqrt(np.maximum(0, slope)) * peak)
    pigment = .43 + relief * .11
    return np.stack((relief, pigment, (relief > 0).astype(float)), axis=-1)


def blur_wrap(image, radius):
    pad = int(np.ceil(radius * 4))
    padded = np.pad(np.rint(image * 255).astype(np.uint8), pad, mode='wrap')
    blurred = np.asarray(Image.fromarray(padded).filter(ImageFilter.GaussianBlur(radius)))
    return blurred[pad:-pad, pad:-pad] / 255.


def bake(path, out):
    rng = np.random.default_rng(SEED)
    stamps = [Image.fromarray(np.rint(np.clip(stamp, 0, 1) * 255).astype(np.uint8))
              for stamp in (pine_crown(path), broadleaf_crown())]
    height = np.zeros((SIZE, SIZE), np.float32)
    pigment = np.full_like(height, .53)
    cover = np.zeros_like(height)
    centers = []
    clearings = [(np.array([.15, .68]), .14), (np.array([.74, .26]), .105)]
    for _ in range(560):
        if len(centers) == 86:
            break
        center = rng.random(2)
        if any(np.linalg.norm((center - gap + .5) % 1. - .5) < radius for gap, radius in clearings):
            continue
        if any(np.linalg.norm((center - other + .5) % 1. - .5) < .052 for other in centers):
            continue
        centers.append(center)
        kind = int(rng.random() < .30)
        angle = rng.uniform(0, 360)
        width = round(rng.uniform(2.7, 4.9) * SIZE / METERS)
        length = round(width * rng.uniform(.76, 1.13))
        crown = stamps[kind].resize((width, length), Image.Resampling.BICUBIC)
        crown = np.asarray(crown.rotate(angle, expand=True, resample=Image.Resampling.BICUBIC)) / 255.
        y, x = crown.shape[:2]
        ix = (np.arange(x) + int(center[0] * SIZE) - x // 2) % SIZE
        iy = (np.arange(y) + int(center[1] * SIZE) - y // 2) % SIZE
        area = np.ix_(iy, ix)
        elevation, color, alpha = crown.transpose((2, 0, 1))
        top = (.13 + elevation * rng.uniform(.50, .86)) * alpha
        visible = top > height[area]
        height[area] = np.where(visible, top, height[area])
        shade = np.clip(.41 + color * .48 + rng.uniform(-.07, .06), .36, .77)
        pigment[area] = np.where(visible, shade, pigment[area])
        cover[area] = np.maximum(cover[area], alpha)

    # Smoothed height captures crown orientation. The AO is from nearby crown
    # occupancy/height only and carries no sun angle or daylight color.
    crown_height = blur_wrap(height, 2.9)
    surround = blur_wrap(cover, 7.8)
    enclosing = np.maximum(0, blur_wrap(height, 8.2) - crown_height)
    ao = np.clip(.88 + crown_height * .21 - surround * .12 - enclosing * 1.95, .35, 1)
    dx = (np.roll(crown_height, 1, 1) - np.roll(crown_height, -1, 1)) * 4.2
    dz = (np.roll(crown_height, 1, 0) - np.roll(crown_height, -1, 0)) * 4.2
    inv = 1 / np.sqrt(1 + dx * dx + dz * dz)
    base = np.stack((pigment, pigment * 1.02, pigment * .96, cover), axis=-1)
    fields = np.stack((.5 + dx * inv * .5, .5 + dz * inv * .5, ao), axis=-1)
    out.mkdir(parents=True, exist_ok=True)
    for name, channels in [('canopy-albedo', base), ('canopy-normal-ao', fields)]:
        image = Image.fromarray(np.rint(np.clip(channels, 0, 1) * 255).astype(np.uint8))
        options = {'quality': 84, 'alpha_quality': 100} if name == 'canopy-albedo' else {'lossless': True}
        image.save(out / (name + '.webp'), method=6, exact=True, **options)
    print(f'{len(centers)} crowns, {SIZE}², {cover.mean():.1%} coverage, seed {SEED}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pine', type=Path, default=PINE)
    parser.add_argument('--out', type=Path, default=FOREST)
    args = parser.parse_args()
    bake(args.pine, args.out)
