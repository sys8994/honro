"""Numerical face fitting. The optimizer operates on meshes and orthographic image annotations."""

import argparse
import gzip
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from scipy.optimize import least_squares

MPFB_SHA = "a40865ba247e1a1887df44c7f9f1dfa33c511275581997292d480a71d9144822"
# Each row names the native negative and positive target; paired left/right
# targets use one weight and retain their independently authored displacement.
MORPHS = (
    ("head/head-scale-horiz", "decr", "incr"),
    ("head/head-scale-vert", "decr", "incr"),
    ("head/head-scale-depth", "decr", "incr"),
    ("head/head-fat", "decr", "incr"),
    ("eyes/{side}-eye-trans", "in", "out"),
    ("eyes/{side}-eye-push1", "in", "out"),
    ("eyes/{side}-eye-scale", "decr", "incr"),
    ("eyes/{side}-eye-corner1", "down", "up"),
    ("eyes/{side}-eye-corner2", "down", "up"),
    ("eyes/{side}-eye-height1", "decr", "incr"),
    ("eyes/{side}-eye-height2", "decr", "incr"),
    ("eyes/{side}-eye-eyefold", "down", "up"),
    ("eyebrows/eyebrows-angle", "down", "up"),
    ("eyebrows/eyebrows-trans", "down", "up"),
    ("cheek/{side}-cheek-bones", "decr", "incr"),
    ("cheek/{side}-cheek-inner", "decr", "incr"),
    ("cheek/{side}-cheek-volume", "decr", "incr"),
    ("nose/nose-scale-depth", "decr", "incr"),
    ("nose/nose-scale-vert", "decr", "incr"),
    ("nose/nose-width1", "decr", "incr"),
    ("nose/nose-width2", "decr", "incr"),
    ("nose/nose-nostrils-width", "decr", "incr"),
    ("nose/nose-point", "down", "up"),
    ("mouth/mouth-trans", "backward", "forward"),
    ("mouth/mouth-scale-horiz", "decr", "incr"),
    ("mouth/mouth-angles", "down", "up"),
    ("mouth/mouth-philtrum-volume", "decr", "incr"),
    ("mouth/mouth-upperlip-volume", "decr", "incr"),
    ("mouth/mouth-lowerlip-volume", "decr", "incr"),
    ("chin/chin-width", "decr", "incr"),
    ("chin/chin-height", "decr", "incr"),
    ("chin/chin-prognathism", "decr", "incr"),
    ("chin/chin-jaw-drop", "decr", "incr"),
)


def mh_coordinates(values):
    """MakeHuman's decimetres and Y-up to Blender metres, Z-up, facing -Y."""
    return values[:, [0, 2, 1]] * (0.1, -0.1, 0.1)


def load_mpfb(path, macro_mix):
    with path.open("rb") as file:
        if hashlib.file_digest(file, "sha256").hexdigest() != MPFB_SHA:
            raise ValueError("Expected the pinned MPFB CC0 archive")
    with ZipFile(path) as source:
        prefix = next(
            n.removesuffix("3dobjs/base.obj") for n in source.namelist() if n.endswith("/3dobjs/base.obj")
        )
        vertices, faces, joints = [], [], {}
        group = None
        for line in source.read(prefix + "3dobjs/base.obj").decode().splitlines():
            if line.startswith("v "):
                vertices.append(tuple(map(float, line.split()[1:])))
            elif line.startswith("g "):
                group = line[2:]
            elif line.startswith("f ") and group in {"body", "joint-l-eye", "joint-r-eye"}:
                polygon = tuple(int(v.split("/")[0]) - 1 for v in line.split()[1:])
                if group == "body":
                    faces.append(polygon)
                else:
                    joints.setdefault(group, set()).update(polygon)
        vertices = mh_coordinates(np.array(vertices))

        def load_target(name):
            data = gzip.decompress(source.read(prefix + "targets/" + name + ".target.gz"))
            records = np.loadtxt(data.splitlines(), ndmin=2)
            delta = np.zeros_like(vertices)
            index = records[:, 0].astype(int)
            if (index < 0).any() or (index >= len(vertices)).any() or len(set(index)) != len(index):
                raise ValueError(f"Invalid MPFB vertex indices in {name}")
            delta[index] = mh_coordinates(records[:, 1:])
            return delta

        for key, weight in macro_mix.items():
            vertices += weight * load_target("macrodetails/" + key)
        names, pairs = [], []
        for base, low, high in MORPHS:
            names.append(base.replace("{side}-", ""))
            sides = ("l", "r") if "{side}" in base else ("",)
            pairs.append(
                [sum(load_target(f"{base.format(side=side)}-{end}") for side in sides) for end in (low, high)]
            )
    # Trim torso under the collar; keep OBJ vertex IDs as metadata and all
    # original face loops, including eyelids and the inside of the mouth.
    quads = np.array([poly for poly in faces if min(vertices[i, 2] for i in poly) > 0.484])
    if quads.ndim != 2 or quads.shape[1] != 4:
        raise ValueError("HM08 head extraction expected quadrilateral topology")
    ids = np.unique(quads)
    local_faces = np.searchsorted(ids, quads)
    # Disable displacement at the mesh boundary and scalp under preserved gear.
    seam = np.clip((vertices[ids, 2] - 0.515) / 0.095, 0, 1)
    seam = seam**2 * (3 - 2 * seam)
    delta = np.asarray(pairs)[:, :, ids] * seam[None, None, :, None]
    index_sets = [sorted(joints["joint-" + side + "-eye"]) for side in ("l", "r")]
    joint_centers = np.array([vertices[index].mean(axis=0) for index in index_sets])
    eye_delta = np.transpose(
        [np.asarray(pairs)[:, :, index].mean(axis=2) for index in index_sets], (1, 2, 0, 3)
    )
    return dict(
        points=vertices[ids],
        quads=local_faces,
        indices=ids,
        morphs=delta,
        names=np.array(names),
        eyes=joint_centers,
        eye_delta=eye_delta,
    )


def triangulate(faces):
    return np.concatenate([faces[:, [0, i, i + 1]] for i in range(1, faces.shape[1] - 1)])


def deform(base, basis, weights):
    return (
        base
        + np.einsum("k,kij->ij", np.maximum(-weights, 0), basis[:, 0])
        + np.einsum("k,kij->ij", np.maximum(weights, 0), basis[:, 1])
    )


def axes(yaw, pitch, roll):
    yaw, pitch, roll = np.radians([yaw, pitch, roll])
    right = np.array([np.cos(yaw), np.sin(yaw), 0])
    forward = np.array([np.sin(yaw) * np.cos(pitch), -np.cos(yaw) * np.cos(pitch), np.sin(pitch)])
    up = np.cross(forward, right)
    return np.array(
        [right * np.cos(roll) + up * np.sin(roll), right * np.sin(roll) - up * np.cos(roll), forward]
    )


def portrait_camera(card):
    r = card["registration"]
    crop = np.asarray(card["crop"]).reshape(2, 2)
    return dict(
        angles=[r["portraitYawDegrees"], r["pitchDegrees"], r["rollDegrees"]],
        focus=r["focusM"],
        scale=float(max(crop[1] - crop[0]) / r["spanM"]),
        center=crop.mean(axis=0).tolist(),
    )


def project(vertices, view):
    coords = (vertices - view["focus"]) @ axes(*view["angles"]).T
    return coords[:, :2] * view["scale"] + view["center"]


def bind(points, triangles, coords, view):
    """Return a hit triangle and barycentric weights from a marked base render."""
    transform = axes(*view["angles"])
    screen = project(points, view)[triangles]
    depth = (points @ transform[2])[triangles]
    u, v = screen[:, 1] - screen[:, 0], screen[:, 2] - screen[:, 0]
    cross = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]
    valid = abs(cross) > 1e-9
    denominator = np.where(valid, cross, 1)
    bindings = []
    for coord in coords:
        d = coord - screen[:, 0]
        b = (d[:, 0] * v[:, 1] - d[:, 1] * v[:, 0]) / denominator
        c = (u[:, 0] * d[:, 1] - u[:, 1] * d[:, 0]) / denominator
        weights = np.array([1 - b - c, b, c]).T
        hits = valid & (weights >= -1e-8).all(axis=1)
        if not hits.any():
            raise ValueError(f"Model annotation misses face surface at {list(coord)}")
        winner = np.argmax(np.where(hits, np.sum(weights * depth, axis=1), -np.inf))
        bindings.append((triangles[winner], weights[winner]))
    return np.asarray([row[0] for row in bindings]), np.asarray([row[1] for row in bindings])


def silhouette(points, triangles, samples, view, side):
    """Refresh horizontal intersections of projected silhouette arcs at fixed heights."""
    coords = project(points, view)
    corners = coords[triangles]
    vectors = corners[:, 1:] - corners[:, :1]
    front = vectors[:, 0, 0] * vectors[:, 1, 1] > vectors[:, 0, 1] * vectors[:, 1, 0]
    edges = np.sort(triangles[front][:, (0, 1, 1, 2, 2, 0)].reshape(-1, 2), axis=1)
    unique, counts = np.unique(edges, axis=0, return_counts=True)
    boundary = unique[counts == 1]
    start, end = coords[boundary].transpose(1, 0, 2)
    dy = end[:, 1] - start[:, 1]
    output = []
    for _, y in samples:
        t = (y - start[:, 1]) / np.where(abs(dy) > 1e-12, dy, np.inf)
        candidates = (t >= 0) & (t <= 1) & (abs(dy) > 1e-12)
        if not candidates.any():
            raise ValueError(f"No face silhouette at image row {y:.2f}")
        horizontal = start[:, 0] + t * (end[:, 0] - start[:, 0])
        j = np.argmax(np.where(candidates, side * horizontal, -np.inf))
        output.append(([boundary[j, 0], boundary[j, 1], boundary[j, 1]], [1 - t[j], t[j], 0]))
    return np.array([row[0] for row in output]), np.array([row[1] for row in output])


def solve(base, basis, views, caps, regularization, refresh=lambda _x: ()):
    """Fit fixed orthographic samples and update view-dependent silhouette assignments outside SciPy."""
    weights = np.zeros(len(basis))
    enabled = caps > 0

    def compiled(data):
        camera, ids, coefficients, target, confidence, face_size = data
        anchors = np.einsum("nji,nj->ni", base[ids], coefficients)
        directions = np.einsum("ksnji,nj->ksni", basis[:, :, ids], coefficients)
        initial = project(anchors, camera)
        delta = directions @ axes(*camera["angles"])[:2].T * camera["scale"]
        return initial - target, delta[enabled], np.asarray(confidence)[:, None] / face_size

    primary = [compiled(d) for d in views]
    for _ in range(3):
        data = primary + [compiled(d) for d in refresh(deform(base, basis, weights))]

        def residual(active):
            values = [
                (deform(before, delta, active) * confidence).ravel() for before, delta, confidence in data
            ]
            return np.concatenate([*values, np.sqrt(regularization) * active])

        def jacobian(active):
            rows = []
            for _, delta, confidence in data:
                slopes = np.where((active >= 0)[:, None, None], delta[:, 1], -delta[:, 0])
                rows.append((slopes * confidence).reshape(len(active), -1).T)
            return np.vstack([*rows, np.eye(len(active)) * np.sqrt(regularization)])

        answer = least_squares(
            residual,
            weights[enabled],
            jac=jacobian,
            bounds=(-caps[enabled], caps[enabled]),
            loss="soft_l1",
            f_scale=0.03,
            max_nfev=100,
        )
        weights[enabled] = answer.x
    return weights


def synthetic(asset):
    points, basis = asset["points"], asset["morphs"]
    generator = np.random.default_rng(59)
    support = np.linalg.norm(basis, axis=-1).max(axis=(0, 1))
    probable = np.flatnonzero((points[:, 2] > 0.60) & (points[:, 1] < -0.055) & (support > 0.001))
    samples = generator.choice(probable, 48, replace=False)
    ids = np.repeat(samples[:, None], 3, axis=1)
    coeff = np.tile([1, 0, 0], (len(ids), 1))
    weights = np.zeros(len(basis))
    chosen = generator.choice(len(basis), 12, replace=False)
    weights[chosen] = generator.uniform(-0.46, 0.46, len(chosen))
    target = deform(points, basis, weights)
    focus = [0, -0.10, 0.72]
    cameras = [dict(angles=[yaw, 0, 0], center=[200, 200], scale=1550, focus=focus) for yaw in (0, -90, -45)]
    observed = [
        (camera, ids, coeff, project(target[samples], camera), np.ones(len(samples)), 300)
        for camera in cameras[:2]
    ]
    solution = solve(points, basis, observed, np.full(len(basis), 0.85), 0.00001)
    fitted = deform(points, basis, solution)

    def rms(a):
        return float(np.sqrt(np.mean(np.sum(a * a, axis=-1))))

    metrics = {}
    for name, camera in zip(("front_px", "profile_px", "heldout_45_px"), cameras):
        expected = project(target[samples], camera)
        metrics[name] = [rms(project(mesh[samples], camera) - expected) for mesh in (points, fitted)]
    face = (points[:, 2] > 0.60) & (points[:, 1] < -0.045)
    metrics["face_vertex_mm"] = [1000 * rms(mesh[face] - target[face]) for mesh in (points, fitted)]
    if any(final > before * 0.55 for before, final in metrics.values()):
        raise ValueError(f"Synthetic recovery did not materially reduce errors: {metrics}")
    return dict(controls=len(basis), seeded=12, fit_points_per_view=len(samples), before_after=metrics)


def similarity_camera(points, pixels, angles):
    """Align one secondary image before solving, with a single scale and translation."""
    focus = points.mean(axis=0)
    flat = (points - focus) @ axes(*angles)[:2].T
    center = pixels.mean(axis=0)
    scale = np.sum(flat * (pixels - center)) / np.sum(flat * flat)
    if scale <= 0:
        raise ValueError("Secondary camera landmarks disagree with the declared view")
    return dict(focus=focus.tolist(), angles=angles, center=center.tolist(), scale=float(scale))


def align_portrait(camera, points, pixels, confidence):
    """Register a single view on stable anchors before its parameters are frozen."""

    def transform(parameters):
        return dict(
            camera,
            angles=(np.array(camera["angles"]) + parameters[:3] * (7, 6, 5)).tolist(),
            scale=float(camera["scale"] * (1 + 0.09 * parameters[3])),
            center=(np.array(camera["center"]) + parameters[4:] * 12).tolist(),
        )

    def residual(parameters):
        difference = (project(points, transform(parameters)) - pixels) * confidence[:, None]
        return np.concatenate((difference.ravel(), 3.3 * parameters))

    solve_pose = least_squares(residual, np.zeros(6), bounds=(-1, 1), loss="soft_l1", f_scale=5)
    return transform(solve_pose.x)


def character(asset, card, annotations, mode, curve_weight=0.65):
    base, basis = asset["points"], asset["morphs"]
    faces = asset["triangles"] if "triangles" in asset else triangulate(asset["quads"])
    observed = {
        entry["id"]: entry["point"] for entry in card["landmarks"] if entry["visibility"] == "visible"
    }
    observed.update(annotations.get("portraitSupplement", {}))
    marks = annotations["model"][mode]
    portrait = portrait_camera(card)
    model = dict(portrait, scale=600 / card["registration"]["spanM"], center=[300, 300])
    keys = list(marks)
    ids, coeff = bind(base, faces, np.asarray([marks[k] for k in keys]), model)
    attached = dict(zip(keys, zip(ids, coeff)))
    feature_size = annotations["portraitFacePixels"]

    def sample(names, targets, camera, strength, size):
        triangles, bary = zip(*(attached[key] for key in names))
        return (
            camera,
            np.asarray(triangles),
            np.asarray(bary),
            np.asarray(targets),
            np.full(len(names), strength),
            size,
        )

    def anchor_positions(names):
        return np.asarray([np.einsum("ni,n->i", base[attached[key][0]], attached[key][1]) for key in names])

    calibration = annotations.get("alignPortrait", {}).get(mode, {})
    if calibration:
        names = [key for key in calibration if key in attached]
        if len(names) < 6:
            raise ValueError("Portrait alignment needs six or more marked stable anchors")
        portrait = align_portrait(
            portrait,
            anchor_positions(names),
            np.asarray([observed[key] for key in names]),
            np.asarray([calibration[key] for key in names]),
        )
    confidence = np.array([annotations.get("portraitWeights", {}).get(key, 1) for key in keys])
    terms = {
        "portrait_landmarks": sample(keys, [observed[k] for k in keys], portrait, confidence, feature_size)
    }
    for name, sequence in annotations["curves"].items():
        valid = [key for key in sequence if key in attached]
        if len(valid) >= 3:
            weight = annotations.get("curveWeights", {}).get(name, curve_weight)
            terms[name] = sample(valid, [observed[k] for k in valid], portrait, np.sqrt(weight), feature_size)
    silhouettes = {}
    if annotations.get("portraitSilhouette"):
        contour = annotations["portraitSilhouette"]
        silhouettes["portrait_far_contour"] = (
            portrait,
            np.asarray(contour["points"]),
            contour["side"],
            contour["weight"] * np.sqrt(curve_weight),
            feature_size,
        )
    for view in annotations.get("secondary", []):
        keys = [key for key in view["anchors"] if key in attached]
        if len(keys) < 3:
            continue
        pixels = np.array([view["anchors"][key] for key in keys])
        anchors = anchor_positions(keys)
        camera = similarity_camera(anchors, pixels, view["angles"])
        terms[view["name"] + "_landmarks"] = sample(keys, pixels, camera, view["weight"], view["facePixels"])
        if view.get("silhouette"):
            silhouettes[view["name"] + "_contour"] = (
                camera,
                np.array(view["silhouette"]),
                view["side"],
                view["weight"] * np.sqrt(curve_weight),
                view["facePixels"],
            )

    def current_contours(points):
        result = {}
        for name, (camera, pixels, side, weight, size) in silhouettes.items():
            vertices, barycentric = silhouette(points, faces, pixels, camera, side)
            result[name] = (camera, vertices, barycentric, pixels, np.full(len(pixels), weight), size)
        return result

    bounds = annotations["bounds"][mode]
    caps = np.array([bounds.get(str(name), bounds["default"]) for name in asset["names"]])
    weights = solve(
        base,
        basis,
        terms.values(),
        caps,
        annotations["regularization"][mode],
        lambda points: current_contours(points).values(),
    )
    fitted = deform(base, basis, weights)

    def errors(points):
        report = {}
        for name, data in (terms | current_contours(points)).items():
            camera, id_array, bary, pixels, _, size = data
            anchors = np.einsum("nji,nj->ni", points[id_array], bary)
            mse = np.mean(np.sum((project(anchors, camera) - pixels) ** 2, axis=1))
            report[name] = dict(
                rmsPx=float(np.sqrt(mse)), normalized=float(np.sqrt(mse) / size), points=len(pixels)
            )
        return report

    metrics = dict(
        before=errors(base),
        after=errors(fitted),
        controls={str(name): float(value) for name, value in zip(asset["names"], weights)},
        maxVertexMm=float(np.max(np.linalg.norm(fitted - base, axis=-1)) * 1000),
        portraitCamera=portrait,
        secondaryCameras={name: data[0] for name, data in silhouettes.items()},
    )
    result = dict(points=fitted)
    if "eyes" in asset:
        result["eyes"] = deform(asset["eyes"], asset["eye_delta"], weights)
    return result, metrics


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--archive", type=Path)
    cli.add_argument("--synthetic", action="store_true")
    cli.add_argument("--prepare-native", type=Path, help="Write the native mesh and displacement arrays")
    cli.add_argument("--basis", type=Path)
    cli.add_argument("--reference", type=Path)
    cli.add_argument("--mode", choices=("hm08", "studio"), default="hm08")
    cli.add_argument("--output", type=Path)
    cli.add_argument("--metrics", type=Path)
    args = cli.parse_args()
    if args.synthetic or args.prepare_native:
        if not args.archive:
            cli.error("Supply the pinned --archive to use the HM08 assets")
        asset = load_mpfb(args.archive, {"asian-male-young": 0.82})
        if args.synthetic:
            print(json.dumps(synthetic(asset), indent=2))
        if args.prepare_native:
            np.savez_compressed(args.prepare_native, **asset)
    if args.reference:
        if not all((args.basis, args.output, args.metrics)):
            cli.error("A character solve requires --basis, --output and --metrics")
        reference = json.loads(args.reference.read_text())
        card = json.loads(args.reference.with_name("face-reference.v1.json").read_text())
        fitted, metrics = character(np.load(args.basis), card, reference, args.mode)
        np.savez_compressed(args.output, **fitted)
        args.metrics.write_text(json.dumps(metrics, indent=2) + "\n")
        print(json.dumps({key: metrics[key] for key in ("before", "after", "maxVertexMm")}, indent=2))


if __name__ == "__main__":
    main()
