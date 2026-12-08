"""Build the pinned FACE-LITE fields from the shipping source and V2 Studio topology."""

import argparse
import hashlib
import json
from pathlib import Path
from math import cos, sin
import sys

import bpy
from mathutils import Vector
from mathutils.geometry import barycentric_transform
from mathutils.kdtree import KDTree
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from face_fit import SEOLO, blend, gaussian, mapping
from face_fit_v3_blender import STUDIO_CONTROLS, mesh_points, poly_faces, surface
from face_fit_v4_blender import actor_parts

# V2 authored face height is 1.720 m. Restore the Studio-space station datum
# from its 1.291 m neck cutoff. It places the localized V3 fields on the V2 head.
STUDIO_CROWN = 1.638
UNIT = 0.000008

# Factors retain the V3 fields and give explicit, conservative travel at the
# current V3/Aesthetic Prior eyes and neck. Positive UI values follow the labels.
CONTROLS = (
    ("forehead", "이마 돌출", "head", 4, 1),
    ("malarWidth", "광대 폭", "cheek", 6, .68),
    ("malarDepth", "광대 돌출", "cheek", 7, .78),
    ("malarHeight", "광대 높이", "cheek", 5, .56),
    ("lowerCheek", "볼살", "cheek", 6, .67),
    ("jawWidth", "아래턱 폭", "jaw", 8, .92),
    ("jawAngle", "턱각 너비", "jaw", 7, .85),
    ("chinHeight", "턱끝 길이", "jaw", 8, -.72),
    ("chinDepth", "턱끝 돌출", "jaw", 7, .78),
    ("eyeSpacing", "눈 사이 간격", "eye", 2.5, 1),
    ("outerLid", "눈꼬리 높이", "eye", 3, -.63),
    ("upperLid", "윗눈꺼풀 높이", "eye", 3, -.50),
    ("lowerLid", "아랫눈꺼풀 높이", "eye", 2.5, -.50),
    ("noseWidth", "콧방울 폭", "nose", 2, .95),
    ("noseBridge", "콧대 돌출", "nose", 3.8, 1),
    ("noseTipDepth", "코끝 돌출", "nose", 6, -.75),
    ("mouthWidth", "입 너비", "mouth", 4.5, .90),
    ("mouthDepth", "입 돌출", "mouth", 8, -.73),
    ("mouthHeight", "입 높이", "mouth", 4.5, .75),
    ("lipRoll", "아랫입술 돌출", "mouth", 2.5, .83),
)


def file_hash(path):
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def studio_coordinates(neutral):
    fitted = mapping(SEOLO, STUDIO_CROWN)
    raw = []
    for point in neutral:
        target = Vector(point)
        guess = Vector((target.x / SEOLO["width"], (target.y - SEOLO["forward"]) / SEOLO["depth"],
                        (target.z - SEOLO["crown"]) / SEOLO["height"] + STUDIO_CROWN))
        for _ in range(42):
            error = target - fitted(guess)
            if error.length < 0.0000004:
                break
            guess += error * .63
        if (target - fitted(guess)).length > .000002:
            raise ValueError("The V2 Studio coordinate reconstruction failed.")
        raw.append(guess)
    return raw


def attached_parts(scene, skin, eyes):
    return [skin, *eyes, *sorted((obj for obj in scene.objects if obj.type == "MESH" and obj.name.startswith((
        "Face Fit | eyebrow ", "Face Fit | healed cheek scar", "Face Fit | temple hairline ",
        "Q3v2 | Directed scalp", "Q3v2 | Primary diagonal", "Q3v2 | Mid-forehead", "Q3v2 | Long far temple",
    ))), key=lambda obj: obj.name)]


def written_fields(skin, parts, neutral):
    points = mesh_points(skin)
    eyes = [mesh_points(obj) for obj in parts[1:3]]
    centers = np.array([(globe.max(0) + globe.min(0)) / 2 for globe in eyes])
    eye_index = np.argmin(np.linalg.norm(points[:, None] - centers, axis=2), axis=1)
    local_eye = points - centers[eye_index]
    radii = np.linalg.norm(local_eye, axis=1)

    skin.data.calc_loop_triangles()
    triangles = [tuple(t.vertices) for t in skin.data.loop_triangles]
    edge = np.array([tuple(e.vertices) for e in skin.data.edges])
    ends = edge.ravel()
    towards = edge[:, ::-1].ravel()
    degree = np.maximum(1, np.bincount(ends, minlength=len(points)))
    skin_tree = surface(points, triangles)
    attachments = {}
    for part in parts[3:]:
        bindings = []
        for point in mesh_points(part):
            hit, _, triangle, distance = skin_tree.find_nearest(Vector(point))
            tri = triangles[triangle]
            width = .015 if part.name.startswith("Q3v2") else .020
            weight = 1 - blend(distance, width * .45, width)
            bindings.append((hit, tri, weight))
        attachments[part.name] = bindings

    raw = studio_coordinates(neutral)
    base = np.asarray([tuple(mapping(SEOLO, STUDIO_CROWN)(p)) for p in raw])
    for name, label, group, scale, factor in CONTROLS:
        counts = []
        observed = []
        chunks = []
        for sign in (-1, 1):
            delta = np.zeros_like(points)
            if name in STUDIO_CONTROLS:
                amount = STUDIO_CONTROLS[name] * factor * sign
                if name == "upperLid" and sign == 1:
                    # Shorten the lift at the already tightly folded upper rim.
                    amount *= .60
                project = mapping(SEOLO, STUDIO_CROWN, {name: amount})
                delta = np.asarray([tuple(project(p)) for p in raw]) - base
            for i, (x, y, z) in enumerate(points):
                if name == "forehead":
                    delta[i, 1] = -sign * scale * .001 * gaussian(x, 0, .040) * gaussian(z, 1.647, .023) * blend(-y, .031, .104)
                if name == "noseBridge":
                    delta[i, 1] = -sign * scale * .001 * gaussian(x, 0, .011) * gaussian(z, 1.598, .013) * blend(-y, .101, .127)
                if name == "eyeSpacing":
                    center = min(centers, key=lambda c: abs(c[0] - x))
                    distance = np.linalg.norm(points[i] - center)
                    delta[i, 0] = np.sign(x) * sign * scale * .001 * (1 - blend(distance, .015, .036)) * blend(abs(x), .004, .015)

            if name != "eyeSpacing":
                # Smooth the short fields along the existing surface edges
                # before seating the lids, as in the V4 local-field workflow.
                for _ in range(3 if group == "eye" else 1):
                    average = np.column_stack([
                        np.bincount(ends, weights=delta[towards, axis], minlength=len(points)) / degree
                        for axis in range(3)
                    ])
                    delta = .55 * delta + .45 * average
                for i, radius in enumerate(radii):
                    if group != "eye":
                        # Use one smooth orbital mask across both sides of each
                        # eyelid fold so adjoining loops cannot pull apart.
                        delta[i] *= blend(radius, .014, .031)
                    else:
                        # Follow an arc around the eye, preserving its signed
                        # separation from the lid where the two surfaces meet.
                        z_shift = delta[i, 2]
                        angle = -z_shift / .013
                        _, y, z = local_eye[i]
                        arc = np.array((0, y * (cos(angle) - 1) - z * sin(angle),
                                        y * sin(angle) + z * (cos(angle) - 1)))
                        near = 1 - blend(radius, .017, .032)
                        delta[i] = (1 - near) * delta[i] + near * arc

            delta *= np.array([blend(z, 1.455, 1.490) for z in points[:, 2]])[:, None]
            all_parts = [delta]
            for eye, center in zip(parts[1:3], centers):
                shift = (np.sign(center[0]) * sign * scale * .001, 0, 0) if name == "eyeSpacing" else (0, 0, 0)
                all_parts.append(np.tile(shift, (len(eye.data.vertices), 1)))
            for part in parts[3:]:
                values = np.zeros((len(part.data.vertices), 3))
                for i, (hit, tri, weight) in enumerate(attachments[part.name]):
                    if not weight:
                        continue
                    before = [Vector(points[t]) for t in tri]
                    after = [Vector(points[t] + delta[t]) for t in tri]
                    values[i] = (barycentric_transform(hit, *before, *after) - hit) * weight
                all_parts.append(values)
            encoded = np.rint(np.concatenate(all_parts) / UNIT).astype(np.int16)
            ids = np.flatnonzero(np.any(encoded, axis=1))
            rows = np.column_stack((ids, encoded[ids])).astype("<i2")
            chunks.append(rows.tobytes())
            counts.append(len(ids))
            observed.append(round(float(np.linalg.norm(encoded, axis=1).max() * UNIT * 1000), 2))
        yield dict(id=name, label=label, group=group, counts=counts, peak=observed, variationScale=.75 if group == "eye" else 1), chunks


def runtime_mapping(scene, parts, bind_points):
    # The quantization grid is ~35 µm. Match by bind coordinate within its
    # half-diagonal, including unrelated parts so we never grab their vertices.
    objects = parts + [obj for obj in scene.objects if obj.type == "MESH" and obj not in parts]
    tree = KDTree(sum(len(obj.data.vertices) for obj in objects))
    sources = []
    for obj in objects:
        for vertex in obj.data.vertices:
            tree.insert(obj.matrix_world @ vertex.co, len(sources))
            sources.append(obj)
    tree.balance()
    limit = sum(len(obj.data.vertices) for obj in parts)
    seen = set()
    mappings = np.full(len(bind_points), -1, dtype="<i2")
    max_error = 0.0
    for i, point in enumerate(bind_points):
        hits = tree.find_range(Vector(point), .000033)
        if not any(index < limit for _, index, _ in hits):
            continue
        _, index, distance = min(hits, key=lambda hit: hit[2])
        if index >= limit or any(sources[j] != sources[index] for _, j, _ in hits):
            raise ValueError(f"Ambiguous body vertex {i}: {[(sources[j].name, j, d) for _, j, d in hits]}")
        mappings[i] = index
        seen.add(index)
        max_error = max(max_error, distance)
    offset = 0
    for obj in parts:
        count = len(obj.data.vertices)
        if sum(i in seen for i in range(offset, offset + count)) < count * (.80 if obj == parts[0] else .98):
            raise ValueError(f"Too few uniquely matched GLB vertices on {obj.name}")
        offset += count
    print(f"Bind mapped {len(seen)}/{limit} source points to {np.count_nonzero(mappings >= 0)} GLB vertices, max {max_error * 1000:.4f} mm")
    return mappings


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path)
    parser.add_argument("--v2", required=True, type=Path)
    parser.add_argument("--face-only", action="store_true", help="Use the skin primitive after textured hair is split")
    parser.add_argument("--bind", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    bpy.ops.wm.open_mainfile(filepath=str(args.v2.resolve()))
    _, neutral, _ = actor_parts()
    neutral, neutral_faces = mesh_points(neutral), poly_faces(neutral)
    bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
    scene, skin, eyes = actor_parts()
    if neutral_faces != poly_faces(skin):
        raise ValueError("The source skin does not preserve the V2 polygon order.")
    parts = attached_parts(scene, skin, eyes)
    if args.face_only:
        parts = [obj for obj in parts if not obj.name.startswith("Q3v2 | ")]
    if np.max(np.linalg.norm(mesh_points(skin) - neutral, axis=1)) > .025 or any(
        abs(obj.matrix_world[i][j] - (1 if i == j else 0)) > 1e-6 for obj in parts for i in range(4) for j in range(4)
    ):
        raise ValueError("V2 correspondence or editable source transform drifted.")
    bind = json.loads(args.bind.read_text())
    mappings = runtime_mapping(scene, parts, bind.pop("points"))
    blocks = [mappings.tobytes()]
    controls = []
    for control, data in written_fields(skin, parts, neutral):
        controls.append(control)
        blocks.extend(data)
    metadata = dict(characterId="seolo", **bind, sourceHash=file_hash(args.source), unit=UNIT,
                    vertexCount=len(mappings), parts=[dict(name=obj.name, count=len(obj.data.vertices)) for obj in parts],
                    controls=controls)
    binary = b"".join(blocks)
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "seolo-basis.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n")
    (args.output / "seolo-basis.bin").write_bytes(binary)
    print(f"Basis: {len(binary):,} bytes")
    for control in controls:
        print(control["id"], control["peak"])


if __name__ == "__main__":
    main()
