"""Fit independently traced face contours using the Studio basis and local mesh handles."""

import argparse
from dataclasses import dataclass
import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree

from fit_face_v3 import axes, bind, project, silhouette


def ramp(x, low, high):
    t = np.clip((x - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def portrait_view(card, previous):
    # Reference pixels are read from the same square crop used by the renderer.
    rect = np.asarray(card["crop"]).reshape(2, 2)
    scale = 600 / max(rect[1] - rect[0])
    camera = previous["portraitCamera"]
    return dict(
        camera,
        scale=camera["scale"] * scale,
        center=(np.asarray(camera["center"]) - rect.mean(axis=0)) * scale + 300,
    )


def resample(line, count):
    points = np.asarray(line, dtype=float)
    length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))]
    if length[-1] == 0:
        raise ValueError("A traced curve needs nonzero length")
    at = np.linspace(0, length[-1], count)
    return np.column_stack([np.interp(at, length, column) for column in points.T])


def relaxed_bind(points, triangles, samples, camera):
    """Use the marked boundary itself, or the closest hit within two pixels."""
    found_ids, found_weights = [], []
    for pixel in samples:
        for dx, dy in ((0, 0), (0, 1), (0, -1), (1, 0), (-1, 0), (0, 2), (0, -2), (2, 0), (-2, 0)):
            try:
                ids, weights = bind(points, triangles, [pixel + (dx, dy)], camera)
                found_ids.append(ids[0])
                found_weights.append(weights[0])
                break
            except ValueError:
                continue
        else:
            raise ValueError(f"Surface annotation misses at {pixel.round(2).tolist()}")
    return np.array(found_ids), np.array(found_weights)


@dataclass
class Observation:
    name: str
    camera: dict
    indices: np.ndarray
    barycentric: np.ndarray
    target: np.ndarray
    weight: float
    handle_limit_mm: float = 4.0
    handle_radius_mm: float = 16.0

    def sample(self, values):
        return np.einsum("nk,...nkd->...nd", self.barycentric, values[..., self.indices, :])


def make_observations(points, triangles, traces, views):
    output = []
    for name, data in traces["curves"].items():
        view = views[data.get("view", "portrait")]
        count = data.get("samples", 16)
        model = resample(data["model"], count)
        target = resample(data["target"], count)
        ids, coeff = relaxed_bind(points, triangles, model, view)
        output.append(
            Observation(
                name,
                view,
                ids,
                coeff,
                target,
                data.get("weight", 1),
                data.get("limitMm", 4),
                data.get("radiusMm", 16),
            )
        )
    return output


def outlines(points, triangles, traces, views):
    output = []
    for name, data in traces.get("outlines", {}).items():
        view = views[data.get("view", "portrait")]
        pixels = np.array(data["target"])
        ids, coeff = silhouette(points, triangles, pixels, view, data.get("side", 1))
        output.append(
            Observation(
                name,
                view,
                ids,
                coeff,
                pixels,
                data["weight"],
                data.get("limitMm", 5),
                data.get("radiusMm", 26),
            )
        )
    return output


def graph(points, triangles):
    edges = np.unique(np.sort(triangles[:, (0, 1, 1, 2, 2, 0)].reshape(-1, 2), axis=1), axis=0)
    row, col = np.r_[edges[:, 0], edges[:, 1]], np.r_[edges[:, 1], edges[:, 0]]
    lengths = np.maximum(np.linalg.norm(points[row] - points[col], axis=1), 0.0002)
    adjacency = coo_matrix((lengths, (row, col)), shape=(len(points), len(points))).tocsr()
    average = adjacency.copy()
    average.data = 1 / average.data
    laplacian = diags(np.ones(len(points))) - diags(1 / np.maximum(average.sum(axis=1).A1, 1)) @ average
    return edges, adjacency, laplacian


def local_basis(points, adjacency, laplacian, observations, mask):
    """Compact geodesic handles, mirrored and smoothed on the existing mesh."""
    tree = cKDTree(points)
    handles = {}
    for obs in observations:
        centers = obs.sample(points)
        # Interior and ends of curves require independent control points.
        for i in np.linspace(1, len(centers) - 2, 4, dtype=int):
            x, y, z = centers[i]
            _, first = tree.query((abs(x), y, z))
            _, mirror = tree.query((-abs(x), y, z))
            if mask[first] > 0.07:
                handles.setdefault((first, mirror), (obs.name, obs.handle_limit_mm, obs.handle_radius_mm))
    if not handles:
        raise ValueError("No local handles intersect the editable face")
    pairs = np.array(list(handles))
    values = list(handles.values())
    distances = dijkstra(adjacency, directed=False, indices=pairs.ravel()).reshape(len(pairs), 2, -1)
    radius = np.array([r for _, _, r in values])[:, None, None] * 0.001
    s = np.maximum(0, 1 - distances / radius)
    support = s**4 * (1 + 4 * np.minimum(distances / radius, 1))
    for _ in range(2):
        for side in range(2):
            support[:, side] -= 0.25 * (laplacian @ support[:, side].T).T
    support *= mask[None, None, :]
    pos, neg = support[:, 0], support[:, 1]
    total = np.maximum(1, (pos + neg).sum(axis=0))
    fields = []
    names = []
    for i, (name, limit, _) in enumerate(values):
        for axis, label in enumerate("xyz"):
            field = np.zeros_like(points)
            # The weak one-portrait depth observation gets a smaller local range.
            scale = 0.78 if axis == 1 else 1
            field[:, axis] = ((pos - neg if axis == 0 else pos + neg)[i] / total) * (limit * 0.001 * scale)
            if np.linalg.norm(field) > 1e-7:
                fields.append(field)
                names.append(f"{name}:{pairs[i, 0]}:{pairs[i, 1]}:{label}")
    return np.array(fields), names


def contact_constraint(mesh, fields, clearance_mm=None):
    points, pivots = mesh["points"], mesh["pivots"]
    nearest = np.argmin(mesh["eye_distance"], axis=1)
    index = np.arange(len(points))
    distance = mesh["eye_distance"][index, nearest]
    front = points[:, 1] < pivots[nearest, 1] - 0.001
    group = (distance < 0.0029) & front
    normals = mesh["eye_normal"][index, nearest]
    # The normal restricts sclera clearance independently of tangent motion.
    # New heads can request a signed clearance band rather than copying the
    # original separation. Negative clearance is inside the globe.
    weight = 1 - ramp(distance[group], 0.0007, 0.0029)
    values = np.einsum("ki,nki->kn", normals[group], fields[:, group])
    offset = np.zeros(len(values))
    if clearance_mm is not None:
        minimum, maximum = np.asarray(clearance_mm) * 0.001
        if minimum > maximum:
            raise ValueError("Eye clearance must define an ordered band in millimetres")
        signed = mesh["eye_clearance"][index, nearest][group]
        offset = (signed - np.clip(signed, minimum, maximum)) * weight
    return values * weight[:, None], offset, group, normals


def lip_pairs(points, observations):
    upper = next((obs for obs in observations if obs.name == "lip_seam_upper"), None)
    lower = next((obs for obs in observations if obs.name == "lip_seam_lower"), None)
    if upper is None or lower is None:
        return None
    difference = upper.sample(points) - lower.sample(points)
    okay = np.linalg.norm(difference, axis=1) < 0.005
    # A single ray can land on the same lip twice. Those correspondences do
    # not constrain the opening or establish that the inside of the mouth is clear.
    distinct = (upper.indices != lower.indices).any(axis=1) | (
        np.abs(upper.barycentric - lower.barycentric).max(axis=1) > 0.005
    )
    return upper, lower, okay, distinct, difference


def summarize(observations, points):
    result = {}
    for obs in observations:
        diff = project(obs.sample(points), obs.camera) - obs.target
        result[obs.name] = {
            "rmsPx": float(np.sqrt(np.mean(np.sum(diff * diff, axis=1)))),
            "samples": len(diff),
        }
    return result


def observed_system(points, observations, fields):
    blocks, offsets = [], []
    for obs in observations:
        gain = obs.weight / np.sqrt(len(obs.target))
        change = obs.sample(fields) @ axes(*obs.camera["angles"])[:2].T * obs.camera["scale"]
        blocks.append(change.reshape(len(fields), -1).T * gain)
        offsets.append((project(obs.sample(points), obs.camera) - obs.target).ravel() * gain)
    return np.vstack(blocks), np.concatenate(offsets)


def subspace(jac, weights, names, offset=0):
    singular = np.linalg.svd(jac, compute_uv=False)
    threshold = singular[0] * 0.001
    hit = {name: float(x) for name, x in zip(names, weights[offset:]) if abs(x) >= 0.975}
    return {
        "rank": int(np.count_nonzero(singular > threshold)),
        "columns": len(names),
        "singularValues": singular.tolist(),
        "saturated": hit,
    }


def triangle_area_system(points, triangles, fields, weights, baseline_cross):
    # Keep the orientation of visible triangles as the local handles move the
    # small triangles near the mouth corners and lids. Linearize only the
    # endangered triangles around the latest solution.
    u = points[triangles[:, 1]] - points[triangles[:, 0]]
    v = points[triangles[:, 2]] - points[triangles[:, 0]]
    squared = np.sum(baseline_cross**2, axis=1)
    ratio = np.sum(np.cross(u, v) * baseline_cross, axis=1) / np.maximum(squared, 1e-18)
    selected = (squared > 1e-12) & (ratio < 0.43)
    a, b, c = triangles[selected].T
    derivative = np.cross(fields[:, b] - fields[:, a], v[selected])
    derivative += np.cross(u[selected], fields[:, c] - fields[:, a])
    rows = np.einsum("nte,te->tn", derivative, baseline_cross[selected]) / squared[selected, None]
    return rows * 5, (ratio[selected] - 0.73 - rows @ weights) * 5


def plane_priors(mesh, points, neutral, observations, laplacian, mask, settings):
    """Use archived head planes where the illustration leaves depth ambiguous."""
    if not settings:
        return []
    upper = next(o for o in observations if o.name == "upper_lip")
    lower = next(o for o in observations if o.name == "lower_lip")
    mouth = (upper.sample(points) + lower.sample(points)).mean(axis=0) * 0.5
    distance = mesh["eye_distance"].min(axis=1)
    _, forward, z = points.T
    above_mouth = ramp(z, mouth[2] + 0.012, mouth[2] + 0.026)
    under_eye = 1 - ramp(z, mesh["pivots"][:, 2].mean() - 0.009, mesh["pivots"][:, 2].mean())
    cheek = above_mouth * under_eye * ramp(distance, 0.003, 0.012) * ramp(-forward, 0.04, 0.09)
    # Fair the under-eye planes beyond the contact patch. Restrict diffusion to
    # the cheek instead of softening the lip, nose, and lid support loops.
    cheek *= ramp(np.abs(points[:, 0]), 0.020, 0.037)
    smooth = points.copy()
    for _ in range(5):
        smooth -= (laplacian @ smooth) * (cheek * mask)[:, None] * 0.35
    front = ramp(-forward, 0.072, 0.110)
    chin = (1 - ramp(z, mouth[2] - 0.032, mouth[2] - 0.017)) * front * mask
    chin *= ramp(z, mouth[2] - 0.059, mouth[2] - 0.041)
    row = ((cheek > 0.18) & (mask > 0.1)) | (chin > 0.15)
    weights = np.column_stack([cheek * 0.55 + chin, cheek, cheek * 0.55]) * settings["strength"]
    target = smooth - points
    target[:, 0] += chin * (neutral[:, 0] - smooth[:, 0])
    return [(row, weights, target)]


def fit(mesh, prior, traces, views):
    points, triangles = mesh["points"], mesh["triangles"]
    edges, adjacency, laplacian = graph(points, triangles)
    static = make_observations(points, triangles, traces, views)
    moving = outlines(points, triangles, traces, views)
    mask = (
        ramp(points[:, 2], traces["neckFloor"], traces["neckFloor"] + 0.042)
        * (1 - ramp(points[:, 2], traces["foreheadCeiling"] - 0.018, traces["foreheadCeiling"]))
        * (1 - ramp(points[:, 1], -0.054, -0.008))
    )
    caps = traces.get("morphCaps", {})
    # The archived Studio offsets are independent, linear positive/negative
    # shape changes in their original authoring vertex order.
    initial_b = (prior["morphs"][:, 1] - prior["morphs"][:, 0]) * 0.5
    b_names = [str(n) for n in prior["names"]]
    initial_b *= mask[None, :, None] * np.array([caps.get(n, 0.7) for n in b_names])[:, None, None]
    d_fields, d_names = local_basis(points, adjacency, laplacian, static + moving, mask)
    all_fields = np.concatenate([initial_b, d_fields])
    pairs = lip_pairs(points, static)
    planes = plane_priors(mesh, points, prior["points"], static, laplacian, mask, traces.get("planePrior"))
    old_cross = np.cross(
        points[triangles[:, 1]] - points[triangles[:, 0]], points[triangles[:, 2]] - points[triangles[:, 0]]
    )

    def stage(fields, start, reg):
        contact, eye_offset, eye_mask, normals = contact_constraint(
            mesh, fields, traces.get("eyeClearanceMm")
        )
        # 600px review is ~2.6px/mm. Contact is protected more strongly than
        # any individual traced pixel row.
        eye_gain = 2200 / np.sqrt(max(1, len(contact))) * 5.7
        rules = [contact * eye_gain]
        rule_offsets = [eye_offset * eye_gain]
        rim_jac = np.empty((0, len(fields)))
        rim_z = np.empty(0)
        if pairs is not None:
            upper, lower, valid, distinct, gap = pairs
            desired_gap = traces.get("lipGapMm")
            if desired_gap is not None:
                # The annotated upper/lower rim pair may describe a closed
                # seam or a deliberate narrow opening. Z is up in actor space.
                if desired_gap < 0:
                    raise ValueError("An authored lip gap cannot be negative")
                valid = distinct & (np.abs(gap[:, 0]) < 0.0035) & (np.linalg.norm(gap, axis=1) < 0.009)
            difference = upper.sample(fields)[:, valid] - lower.sample(fields)[:, valid]
            if desired_gap is None:
                rules.append(difference.reshape(len(fields), -1).T * 2000)
                rule_offsets.append(np.zeros(3 * int(valid.sum())))
            else:
                target = np.array((0, desired_gap * 0.001))
                current = gap[:, 1:].copy()
                current[:, 1] -= np.sin(np.linspace(0, np.pi, len(current))) * target[1]
                gain = 1100
                rules.append(difference[:, :, 1:].reshape(len(fields), -1).T * gain)
                rule_offsets.append(current[valid].ravel() * gain)
                rim_jac = difference[:, :, 2].T
                rim_z = gap[valid, 2]
        active = mask > 0.08
        # Penalize changes of mesh differential coordinates, not the head shape.
        gentle = np.stack([laplacian @ fields[:, :, axis].T for axis in range(3)], axis=1)
        rules.append(gentle[active].reshape(-1, len(fields)) * 190)
        edge = points[edges[:, 1]] - points[edges[:, 0]]
        unit = edge / np.maximum(np.linalg.norm(edge, axis=1)[:, None], 0.0001)
        strain = np.einsum("ed,ked->ek", unit, fields[:, edges[:, 1]] - fields[:, edges[:, 0]])
        rules.append(strain * 110)
        rules.append(np.diag(reg))
        rule_offsets.extend(np.zeros(len(rule)) for rule in rules[len(rule_offsets) :])
        constraint = np.vstack(rules)
        depth = traces.get("depthPrior", {})
        uncertainty = depth.get("curveWeights", {})
        relief = depth.get("lipReliefMm", 0) * 0.001
        depth_rows, depth_errors = [], []
        for obs in static:
            if obs.name in uncertainty:
                depth_prior = obs.sample(prior["points"])[:, 1]
                if "lip" in obs.name and relief:
                    # Widest at the philtrum and fading to zero at the corners.
                    t = np.linspace(0, np.pi, len(depth_prior))
                    depth_prior += np.sin(t) * relief
                weight = uncertainty[obs.name] * 2200 / np.sqrt(len(depth_prior))
                depth_rows.append(obs.sample(fields)[:, :, 1].T * weight)
                depth_errors.append((obs.sample(points)[:, 1] - depth_prior) * weight)
        for indices, weight, target in planes:
            gain = weight[indices] * 2200 / np.sqrt(indices.sum())
            depth_rows.append((fields[:, indices] * gain).reshape(len(fields), -1).T)
            depth_errors.append((-target[indices] * gain).ravel())
        weights = start
        for _ in range(5):
            current = points + np.einsum("k,knd->nd", weights, fields)
            refreshed = outlines(current, triangles, traces, views)
            jac, offset = observed_system(points, static + refreshed, fields)
            area_rows, area_error = triangle_area_system(current, triangles, fields, weights, old_cross)
            # Once selected, keep the area barrier for the remaining iterations.
            if len(area_rows):
                depth_rows.append(area_rows)
                depth_errors.append(area_error)
            design = np.vstack([jac, constraint, *depth_rows])
            initial = np.concatenate([offset, *rule_offsets, *depth_errors])

            def lip_clearance(x):
                return (rim_z + rim_jac @ x - 0.00004) * 28000

            def objective(x):
                return np.r_[design @ x + initial, np.minimum(lip_clearance(x), 0)]

            def gradient(x):
                return np.vstack([design, rim_jac * ((lip_clearance(x) < 0) * 28000)[:, None]])

            solve = least_squares(
                objective,
                weights,
                jac=gradient,
                bounds=(-1, 1),
                loss="soft_l1",
                f_scale=3.0,
                max_nfev=40,
                tr_solver="lsmr",
            )
            weights = solve.x
        if len(rim_z) and np.all(rim_z >= 0):
            # For a known clear neutral rim, cap the step if a contact row
            # still crosses after the soft robust loss.
            delta = rim_jac @ weights
            crossing = (rim_z + delta) < 0
            if crossing.any():
                weights *= float(np.min(rim_z[crossing] / -delta[crossing]) * 0.999)
        result = points + np.einsum("k,knd->nd", weights, fields)
        return result, weights, jac, eye_mask, normals

    b_result, b_values, b_jac, _, _ = stage(
        initial_b, np.zeros(len(initial_b)), np.full(len(initial_b), 0.65)
    )
    reg = np.r_[
        np.full(len(initial_b), 0.65), np.full(len(d_fields), traces.get("localRegularization", 0.72))
    ]
    result, weights, jac, eye_mask, normals = stage(all_fields, np.r_[b_values, np.zeros(len(d_fields))], reg)
    movement = result - points
    lengths = np.linalg.norm(np.diff(points[edges], axis=1)[:, 0], axis=1)
    new_lengths = np.linalg.norm(np.diff(result[edges], axis=1)[:, 0], axis=1)
    valid = lengths > 0.0012
    stretch = new_lengths[valid] / lengths[valid]
    new_cross = np.cross(
        result[triangles[:, 1]] - result[triangles[:, 0]], result[triangles[:, 2]] - result[triangles[:, 0]]
    )
    dot = np.sum(old_cross * new_cross, axis=1)
    area = np.linalg.norm(old_cross, axis=1)
    anatomy = {
        "maxDisplacementMm": float(np.linalg.norm(movement, axis=1).max() * 1000),
        "neckMaxDisplacementMm": float(
            np.linalg.norm(movement[points[:, 2] <= traces["neckFloor"]], axis=1).max() * 1000
        ),
        "contactVertices": int(eye_mask.sum()),
        "maxEyeNormalMm": float(np.abs(np.sum(movement[eye_mask] * normals[eye_mask], axis=1)).max() * 1000),
        "eyeTangentRmsMm": float(
            np.sqrt(np.mean(np.sum(np.cross(movement[eye_mask], normals[eye_mask]) ** 2, axis=1))) * 1000
        ),
        "edgeRatioP01P99": np.percentile(stretch, [1, 99]).tolist(),
        "reversedAreaTriangles": int(np.count_nonzero((dot < 0) & (area > 1e-6))),
    }
    if pairs is not None:
        upper, lower, _, distinct, before = pairs
        after = upper.sample(result) - lower.sample(result)
        anatomy["lipRimGapMm"] = {
            "pairs": int(distinct.sum()),
            "before": (before[distinct, 2] * 1000).tolist(),
            "after": (after[distinct, 2] * 1000).tolist(),
        }
    measurements = {
        "v2": summarize(static + outlines(prior["points"], triangles, traces, views), prior["points"]),
        "v3": summarize(static + moving, points),
        "morphOnly": summarize(static + outlines(b_result, triangles, traces, views), b_result),
        "geometry": summarize(static + outlines(result, triangles, traces, views), result),
    }
    return result, dict(
        measurements=measurements,
        anatomy=anatomy,
        morph=subspace(b_jac, b_values, b_names),
        augmented=subspace(jac, weights, b_names + d_names),
        morphValues=dict(zip(b_names, weights[: len(initial_b)].tolist())),
        localValues=dict(zip(d_names, weights[len(initial_b) :].tolist())),
        featureCurvesM={obs.name: obs.sample(result).tolist() for obs in static},
    )


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    for arg in ("mesh", "basis", "traces", "card", "v3-fit", "output", "metrics"):
        cli.add_argument("--" + arg, type=Path, required=True)
    args = cli.parse_args()
    load = lambda path: json.loads(path.read_text())
    traces = load(args.traces)
    old = load(args.v3_fit)
    views = {"portrait": portrait_view(load(args.card), old), **traces.get("views", {})}
    mesh = np.load(args.mesh, allow_pickle=False)
    points, metrics = fit(mesh, np.load(args.basis, allow_pickle=False), traces, views)
    np.savez_compressed(args.output, points=points, base=mesh["points"])
    args.metrics.write_text(json.dumps(metrics, indent=2) + "\n")


if __name__ == "__main__":
    main()
