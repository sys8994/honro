"""Fit iris and eyebrow placement and paint constrained lip/beard regions on the existing skin."""

import argparse
import json
from pathlib import Path

import numpy as np


def blend_color(colors, tone, opacity):
    return colors * (1 - opacity[:, None]) + np.asarray(tone) * opacity[:, None]


def signed_polygon(points, polygon):
    """Positive distance inside the independently traced image region."""
    polygon = np.asarray(polygon, dtype=float)
    distances = np.full(len(points), np.inf)
    inside = np.zeros(len(points), bool)
    for a, b in zip(polygon, np.roll(polygon, -1, axis=0)):
        vector = b - a
        t = np.clip(((points - a) @ vector) / max(1e-12, vector @ vector), 0, 1)
        distances = np.minimum(distances, np.linalg.norm(points - a - t[:, None] * vector, axis=1))
        y = points[:, 1]
        crosses = (a[1] > y) != (b[1] > y)
        x = a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1] if b[1] != a[1] else 1)
        inside ^= crosses & (points[:, 0] < x)
    return distances * np.where(inside, 1, -1)


def curve_y(curve, horizontal):
    indices = np.argsort(curve[:, 0])
    return np.interp(horizontal, curve[indices, 0], curve[indices, 1])


def iris_fit(mesh, declared, traces, model_curves, camera, actor):
    from scipy.optimize import least_squares
    from scipy.spatial.transform import Rotation
    from fit_face_v4 import project, ramp

    eye, centers = mesh["eyes"], mesh["pivots"]
    radii = (eye.max(axis=1) - eye.min(axis=1)) * 0.5
    normalized = (eye - centers[:, None, :]) / radii[:, None, :]
    original_poles = normalized[:, 0]
    original_poles = original_poles / np.linalg.norm(original_poles, axis=1)[:, None]
    desired, radius_targets, apertures, exposure_targets = [], [], [], []
    ring = np.linspace(0, np.pi * 2, 32, endpoint=False)
    border = np.column_stack([np.cos(ring), np.sin(ring)])
    disk = (np.sqrt((np.arange(5) + 0.5) / 5)[:, None, None] * border).reshape(-1, 2)

    def exposure(pixels, upper, lower):
        x, y = pixels.T
        lower_y, upper_y = curve_y(lower, x), curve_y(upper, x)
        return np.mean(ramp(y - upper_y, -0.4, 1.3) * ramp(lower_y - y, -0.4, 1.3))

    for prefix, observed in zip(("near", "far"), declared):
        reference_top = np.array(traces["curves"][prefix + "_upper"]["target"])
        reference_bottom = np.array(traces["curves"][prefix + "_lower"]["target"])
        shape_top = model_curves[prefix + "_upper"]
        shape_bottom = model_curves[prefix + "_lower"]
        ref_left, right = reference_top[:, 0].min(), reference_top[:, 0].max()
        width = right - ref_left
        start, end = shape_top[:, 0].min(), shape_top[:, 0].max()
        span = end - start
        x, y = observed["center"]
        x_model = start + (end - start) * np.clip((x - ref_left) / width, 0.21, 0.79)
        top, bottom = curve_y(reference_top, x), curve_y(reference_bottom, x)
        t = np.clip((y - top) / max(1, bottom - top), 0.20, 0.88)
        a, b = curve_y(shape_top, x_model), curve_y(shape_bottom, x_model)
        desired.append((x_model, a + t * (b - a)))
        radius_targets.append(observed["radiusPx"] * span / width)
        apertures.append((shape_top, shape_bottom))
        iris_disk = disk * observed["radiusPx"] + observed["center"]
        exposure_targets.append(exposure(iris_disk, reference_top, reference_bottom))
    desired = np.array(desired)
    scale = camera["scale"] * 0.5 * (radii[:, 0] + radii[:, 2])
    initial_radii = np.arcsin(np.clip(np.array(radius_targets) / scale, 0.27, 0.53))
    u = np.cross(original_poles, [0, 0, 1])
    u /= np.linalg.norm(u, axis=1)[:, None]
    v = np.cross(original_poles, u)

    def rotated(params, points):
        rotation = Rotation.from_rotvec([params[0], 0, params[1]])
        return rotation.apply(points.reshape(-1, 3)).reshape(points.shape)

    def forward(params):
        return project(centers + rotated(params, original_poles) * radii, camera)

    def projected_iris(params, samples):
        r = np.sin(params[2:])[:, None, None] * samples[None, :, :]
        xyz = (
            np.sqrt(1 - np.sum(r**2, axis=-1, keepdims=True)) * original_poles[:, None, :]
            + r[:, :, :1] * u[:, None, :]
            + r[:, :, 1:] * v[:, None, :]
        )
        world = centers[:, None, :] + rotated(params, xyz) * radii[:, None, :]
        return project(world.reshape(-1, 3), camera).reshape(2, len(samples), 2)

    def observed_regions(params):
        coverage = [exposure(p, *lid) for p, lid in zip(projected_iris(params, disk), apertures)]
        # Equal-area radius of the projected rim, compared in the same view.
        rim = projected_iris(params, border)
        edges = np.roll(rim, -1, axis=1)
        area = 0.5 * np.abs(np.sum(rim[:, :, 0] * edges[:, :, 1] - rim[:, :, 1] * edges[:, :, 0], axis=1))
        return np.sqrt(area / np.pi), np.array(coverage)

    def residual(params):
        # The illustrated gaze is a weak single-view observation. Use one
        # binocular rotation and keep a readable neutral gaze from the front.
        projected_radius, coverage = observed_regions(params)
        return np.r_[
            (forward(params) - desired).ravel() / 6,
            params[:2] * 4.0,
            (projected_radius - radius_targets) / 4,
            (coverage - exposure_targets) * 1.8,
        ]

    neutral = np.array([0, 0, np.arcsin(0.406), np.arcsin(0.406)])
    gaze = least_squares(
        residual,
        np.r_[0, 0, initial_radii],
        bounds=([-0.095, -0.19, 0.245, 0.245], [0.095, 0.19, 0.58, 0.58]),
        loss="soft_l1",
    )
    pupil = np.array((0.065, 0.050, 0.042))
    iris = np.array((0.248, 0.166, 0.119) if actor == "seolo" else (0.196, 0.133, 0.099))
    sclera = np.array((0.657, 0.613, 0.551) if actor == "seolo" else (0.634, 0.591, 0.531))
    globes = centers[:, None, :] + rotated(gaze.x, normalized) * radii[:, None, :]
    palettes = []
    for i in range(2):
        direction = normalized[i] / np.linalg.norm(normalized[i], axis=1)[:, None]
        pole = direction[0]
        angle = np.arccos(np.clip(direction @ pole, -1, 1))
        radius_angle = gaze.x[2 + i]
        color = np.tile(sclera, (len(angle), 1))
        shade = 0.064 * ramp(normalized[i, :, 2], 0.00, 0.86) + 0.013 * ramp(
            np.abs(normalized[i, :, 0]), 0.55, 0.96
        )
        color -= shade[:, None]
        limbal = 1 - ramp(angle, radius_angle - 0.026, radius_angle + 0.048)
        redness = iris[None, :] * (0.84 + 0.16 * ramp(angle, 0.18, 0.33))[:, None]
        color = blend_color(color, redness, limbal)
        color = blend_color(
            color,
            iris * 0.57,
            (1 - ramp(angle, radius_angle - 0.018, radius_angle + 0.038))
            * ramp(angle, radius_angle - 0.076, radius_angle - 0.020),
        )
        color = blend_color(color, pupil, 1 - ramp(angle, 0.139, 0.191))
        highlight = ramp(normalized[i, :, 2], 0.10, 0.23) * (1 - ramp(normalized[i, :, 2], 0.24, 0.35))
        highlight *= (1 - ramp(np.abs(normalized[i, :, 0] + 0.065), 0.02, 0.14)) * limbal
        color = blend_color(color, (0.56, 0.49, 0.41), 0.30 * highlight)
        palettes.append(np.clip(color, 0, 1))
    radius_before, exposure_before = observed_regions(neutral)
    radius_after, exposure_after = observed_regions(gaze.x)
    metrics = dict(
        targetPx=desired.tolist(),
        beforePx=forward([0, 0]).tolist(),
        afterPx=forward(gaze.x).tolist(),
        centerRmsBefore=float(np.sqrt(np.mean(np.sum((forward([0, 0]) - desired) ** 2, axis=-1)))),
        centerRmsAfter=float(np.sqrt(np.mean(np.sum((forward(gaze.x) - desired) ** 2, axis=-1)))),
        approximateOldRadiusPx=radius_before.tolist(),
        targetRadiusPx=radius_targets,
        fittedRadiusPx=radius_after.tolist(),
        exposureBefore=exposure_before.tolist(),
        exposureTarget=exposure_targets,
        exposureAfter=exposure_after.tolist(),
        irisAnglesRad=gaze.x[2:].tolist(),
        rotationDeg=np.degrees(gaze.x[:2]).tolist(),
    )
    return globes, np.array(palettes), metrics


def skin_fit(actor, mesh, points, traces, old_curves, fitted_curves, upper_lip, camera):
    from fit_face_v4 import project, ramp

    colors = mesh["skin_colors"].copy()
    # Remove the existing beard paint before fitting coverage from the approved
    # jaw and mustache masks. The underlying vertex palette is the V2 donor's.
    if actor == "hwigyeom":
        colors = mesh["bare_colors"].copy()
    y = points[:, 1]
    z = points[:, 2]
    forward = ramp(-y, 0.062, 0.114)
    pixels = project(points, camera)
    x2, y2 = pixels.T
    face = ramp(z, traces["neckFloor"] + 0.026, traces["neckFloor"] + 0.094)
    old_envelope = np.r_[old_curves["upper_lip"], old_curves["lower_lip"][::-1]]
    residual = ramp(signed_polygon(pixels, old_envelope), -15, 1) * forward
    bare = (0.736, 0.585, 0.495) if actor == "seolo" else (0.708, 0.536, 0.424)
    colors = blend_color(colors, bare, 0.69 * residual * face)
    for name, tone, opacity in (
        ("upper_lip", (0.560, 0.381, 0.315), 0.37 if actor == "seolo" else 0.19),
        ("lower_lip", (0.603, 0.428, 0.354), 0.45 if actor == "seolo" else 0.28),
    ):
        upper = fitted_curves[name]
        seam = fitted_curves["lip_seam_upper" if name == "upper_lip" else "lip_seam_lower"]
        coverage = ramp(signed_polygon(pixels, np.r_[upper, seam[::-1]]), -4.4, 1.5) * forward
        colors = blend_color(colors, tone, opacity * coverage * face)
    # Relieve the uniformly dark lower orbit. Preserve a slim dark upper rim
    # along the fitted anatomy instead of painting a broad under-eye line.
    for key in ("near", "far"):
        lower = fitted_curves[key + "_lower"]
        top = fitted_curves[key + "_upper"]
        w = lower[:, 0].max() - lower[:, 0].min()
        edge = curve_y(lower, x2)
        xgate = ramp(x2, lower[:, 0].min() - 8, lower[:, 0].min() + 10) * (
            1 - ramp(x2, lower[:, 0].max() - 10, lower[:, 0].max() + 8)
        )
        band = ramp(y2 - edge, 1, 8) * (1 - ramp(y2 - edge, 0.20 * w, 0.44 * w))
        colors = blend_color(
            colors, (bare[0] * 0.997, bare[1] * 0.98, bare[2] * 0.97), 0.35 * band * xgate * forward
        )
        rim = (1 - ramp(np.abs(y2 - curve_y(top, x2)), 1.4, 5.2)) * xgate * forward
        colors = blend_color(colors, (0.325, 0.221, 0.165), 0.22 * rim)
    metadata = {}
    if actor == "hwigyeom":
        mirror = points.copy()
        mirror[:, 0] = -np.abs(mirror[:, 0])
        near = project(mirror, camera)
        jaw, soul, mustache = (traces["appearance"]["beard"][n] for n in ("jaw", "soul", "mustache"))
        jaw_mask = ramp(signed_polygon(near, jaw), -6, 6) * ramp(-y, 0.025, 0.079)
        jaw_mask *= ramp(z, traces["neckFloor"] + 0.030, traces["neckFloor"] + 0.050)
        moustache_mask = ramp(signed_polygon(pixels, mustache), -3.5, 4.5) * forward
        lip_order = np.argsort(upper_lip[:, 0])
        # The mouth contour in the local head frame keeps the painted tips
        # above the lips even on the far side, where the projection is foreshortened.
        lip_z = np.interp(points[:, 0], upper_lip[lip_order, 0], upper_lip[lip_order, 2])
        lip_half_width = np.max(np.abs(upper_lip[:, 0]))
        moustache_mask *= ramp(z - lip_z, 0.0005, 0.0038)
        moustache_mask *= 1 - ramp(np.abs(points[:, 0]), lip_half_width, lip_half_width + 0.007)
        soul_mask = ramp(signed_polygon(pixels, soul), -3, 4) * forward
        texture = 0.96 + 0.045 * np.sin(z * 1010 + points[:, 0] * 455 + y * 390)
        jaw_opacity = (0.46 + 0.29 * ramp(-y, 0.064, 0.135)) * jaw_mask * texture
        colors = blend_color(colors, (0.192, 0.141, 0.111), jaw_opacity)
        colors = blend_color(colors, (0.246, 0.176, 0.133), 0.58 * moustache_mask * texture)
        colors = blend_color(colors, (0.241, 0.174, 0.134), 0.48 * soul_mask)
        metadata.update(
            jawTracePoints=len(jaw),
            mustacheTracePoints=len(mustache),
            soulTracePoints=len(soul),
            coloredJawSamples=int(np.count_nonzero(jaw_opacity > 0.1)),
            mustacheSamples=int(np.count_nonzero(moustache_mask > 0.1)),
        )
    return np.clip(colors, 0, 1), metadata


def write_colors(obj, colors):
    layer = obj.data.color_attributes.active_color.data
    for loop in obj.data.loops:
        layer[loop.index].color_srgb = (*colors[loop.vertex_index], 1)


def apply_appearance(scene, skin, eyes, payload):
    from mathutils import Vector
    from face_fit_v3_blender import mesh_points, poly_faces, surface

    def hit_on_ray(tree, point, direction, distance):
        at, normal, _, _ = tree.ray_cast(Vector(point), Vector(direction), distance)
        return at, normal

    write_colors(skin, payload["colors"])
    for obj, new, center, palette in zip(eyes, payload["eyes"], payload["pivots"], payload["eye_colors"]):
        old = surface(mesh_points(obj), poly_faces(obj))
        for v, target in zip(obj.data.vertices, new):
            direction = Vector(target - center).normalized()
            contact, _ = hit_on_ray(old, center, direction, 0.03)
            if contact is None:
                raise ValueError("Reoriented iris must stay on the V3 globe")
            v.co = contact
        write_colors(obj, palette)
        obj.data.update()
    target = surface(mesh_points(skin), poly_faces(skin))
    camera = payload["camera"]
    focus = payload["focus"]
    center = payload["center"]
    scale = float(payload["scale"])
    for j, sign in enumerate((-1, 1)):
        brow = scene.objects[f"Face Fit | eyebrow {sign}"]
        old = mesh_points(brow)
        current = (old - focus) @ camera[:2].T * scale + center
        upper, lower = payload[f"brow_{j}"]
        if current[0, 0] > current[-1, 0]:
            upper, lower = upper[::-1], lower[::-1]
        if len(old) != len(upper) * 4:
            raise ValueError("V4 eyebrow observations do not match the authored ribbons")
        rows = np.array([0, 0.25, 0.68, 1])
        template = (
            lower[:, None, :] * (1 - rows[None, :, None]) + upper[:, None, :] * rows[None, :, None]
        ).reshape(-1, 2)
        warp = float(payload[f"brow_weight_{j}"]) * 0.32
        colors = []
        for k, (vertex, pixel, p) in enumerate(zip(brow.data.vertices, template, old)):
            desired = (warp * pixel + (1 - warp) * current[k] - center) / scale
            shot = focus + desired @ camera[:2] + camera[2] * 0.48
            at, normal = hit_on_ray(target, shot, -camera[2], 0.62)
            if at is not None and (at - Vector(p)).length < 0.011:
                # Leave clearance for the chord between adjacent ribbon
                # controls on the convex brow, including the lateral tip.
                vertex.co = at + normal * 0.00145
            row = k % 4
            shade = (0.299, 0.224, 0.172) if row in (0, 3) else (0.186, 0.132, 0.101)
            colors.append(shade)
        write_colors(brow, np.array(colors))
        brow.data.update()


def main():
    from fit_face_v4 import axes, make_observations, portrait_view, project, resample

    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--actor", choices=("seolo", "hwigyeom"), required=True)
    for name in ("mesh", "fit", "traces", "card", "v3-fit", "output", "report"):
        cli.add_argument("--" + name, type=Path, required=True)
    args = cli.parse_args()
    load = lambda p: json.loads(p.read_text())
    card, traces, prior = load(args.card), load(args.traces), load(args.v3_fit)
    camera = portrait_view(card, prior)
    mesh = np.load(args.mesh, allow_pickle=False)
    fit = np.load(args.fit, allow_pickle=False)
    obs = make_observations(
        mesh["points"], mesh["triangles"], traces, {"portrait": camera, **traces.get("views", {})}
    )
    old = {o.name: project(o.sample(mesh["points"]), o.camera) for o in obs}
    model = {o.name: project(o.sample(fit["points"]), o.camera) for o in obs}
    globes, palettes, iris = iris_fit(mesh, traces["appearance"]["iris"], traces, model, camera, args.actor)
    upper_lip = next(o for o in obs if o.name == "upper_lip").sample(fit["points"])
    colors, beard = skin_fit(args.actor, mesh, fit["points"], traces, old, model, upper_lip, camera)
    data = dict(
        colors=colors,
        eyes=globes,
        pivots=mesh["pivots"],
        eye_colors=palettes,
        camera=axes(*camera["angles"]),
        focus=camera["focus"],
        center=camera["center"],
        scale=camera["scale"],
    )
    for j, brow in enumerate(traces["appearance"]["brows"]):
        data[f"brow_{j}"] = [resample(brow[k], 13) for k in ("upper", "lower")]
        data[f"brow_weight_{j}"] = brow["weight"]
    np.savez_compressed(args.output, **data)
    args.report.write_text(
        json.dumps(
            dict(
                iris=iris,
                beard=beard,
                browTraceSamples=[
                    sum(len(b[k]) for k in ("upper", "lower")) for b in traces["appearance"]["brows"]
                ],
            ),
            indent=2,
        )
        + "\n"
    )


if __name__ == "__main__":
    main()
