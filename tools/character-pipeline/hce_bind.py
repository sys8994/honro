"""Bind shipping vertex coordinates to the named parts of the hero source."""

import argparse
import hashlib
import json
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.kdtree import KDTree
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from export_caster import optimize
from skinned_export import reduce_fitted_face


def parts_for(actor):
    return sorted((obj for obj in bpy.context.scene.objects
                   if obj.type == "MESH" and len(obj.data.vertices) and
                   (obj.vertex_groups or actor == "seolo" and obj.name == "SeoloBow")),
                  key=lambda obj: obj.name)


def optimize_parts(actor, parts):
    if actor in ("seolo", "hwigyeom"):
        reduce_fitted_face()
    if actor == "seolo":
        hands = next(obj for obj in parts if obj.get('authored_hand_skin'))
        bpy.context.view_layer.objects.active = hands
        modifier = hands.modifiers.new('Hand surface export budget', 'DECIMATE')
        modifier.ratio = .38
        modifier.use_collapse_triangulate = True
        bpy.ops.object.modifier_move_up(modifier=modifier.name)
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    elif actor == "hwigyeom":
        body = next(obj for obj in parts if obj.name.startswith("Hwigyeom | fitted 07 body"))
        if not body.get("face_fit_keep_existing_detail"):
            bpy.context.view_layer.objects.active = body
            modifier = body.modifiers.new("Export topology budget", "DECIMATE")
            modifier.ratio = .62
            modifier.use_collapse_triangulate = True
            bpy.ops.object.modifier_move_up(modifier=modifier.name)
            bpy.ops.object.modifier_apply(modifier=modifier.name)
    else:
        for obj in parts:
            optimize(obj)


def positions(obj):
    # The bow is rigid and its GLB mesh starts in Bow rest space. Blender's
    # object matrix at the saved pose shows it held away from this rest space.
    matrix = None if obj.name == "SeoloBow" else obj.matrix_world
    shape = obj.data.shape_keys
    mix = obj.shape_key_add(name="HCE evaluated", from_mix=True) if shape else None
    values = [matrix @ vertex.co if matrix else vertex.co.copy() for vertex in
              (mix.data if mix else obj.data.vertices)]
    if mix:
        obj.shape_key_remove(mix)
    return values


def component_parts(obj, coordinates):
    """Split the two already-joined Hwigyeom source objects by actual islands."""
    prefix = obj.name
    if prefix not in ("Hwigyeom | hair and gat", "Hwigyeom | fitted 07 body and layered clothes"):
        return {prefix: list(range(len(coordinates)))}
    neighbors = [set() for _ in coordinates]
    for edge in obj.data.edges:
        a, b = edge.vertices
        neighbors[a].add(b)
        neighbors[b].add(a)
    remaining = set(range(len(neighbors)))
    parts = {}
    while remaining:
        todo = [min(remaining)]
        remaining.remove(todo[0])
        island = []
        while todo:
            i = todo.pop()
            island.append(i)
            adjacent = neighbors[i] & remaining
            remaining.difference_update(adjacent)
            todo.extend(adjacent)
        coords = [coordinates[i] for i in island]
        x = max(abs(p.x) for p in coords)
        low, high = min(p.z for p in coords), max(p.z for p in coords)
        if prefix.endswith("hair and gat"):
            section = "gat" if x > .2 else "hat rim" if x > .092 else "hair"
        elif x > .55:
            section = "hands"
        elif high < .19:
            section = "boots"
        elif x > .25 and low > 1:
            section = "sleeve"
        elif high < 1.05 and max(p.y for p in coords) > -.12 and low > .92:
            section = "belt"
        elif high < 1.05 and low < .13:
            section = "trousers"
        elif high < 1.05 and max(p.y for p in coords) < -.12:
            section = "belt tie"
        elif high < 1.05:
            section = "coat panel"
        elif x < .21:
            section = "collar"
        else:
            section = "jacket"
        parts.setdefault(prefix + " / " + section, []).extend(island)
    return parts


def named_points(objects):
    regions = {}
    for obj in objects:
        points = positions(obj)
        for part, ids in component_parts(obj, points).items():
            regions[part] = (obj, ids, points)
    return regions


def connect(args):
    data = json.loads(args.bind.read_text())
    actor = data["characterId"]
    parts = parts_for(actor)
    original = named_points(parts)
    profile = []
    for name, (_, ids, points) in original.items():
        coords = [points[i] for i in ids]
        profile.append(dict(name=name, min=[min(v[d] for v in coords) for d in range(3)],
                            max=[max(v[d] for v in coords) for d in range(3)]))
    optimize_parts(actor, parts)
    reduced = named_points(parts)
    if reduced.keys() != original.keys():
        raise ValueError(f"Optimization changed the part atlas: {reduced.keys() ^ original.keys()}")
    names = list(original)
    optimized = [[reduced[name][2][i] for i in reduced[name][1]] for name in names]
    data["parts"] = profile
    data["sourceHash"] = hashlib.sha256(Path(bpy.data.filepath).read_bytes()).hexdigest()
    indexed = {}
    all_counts = np.zeros(len(names), np.int32)
    for mesh in data["meshes"]:
        indices = list(range(len(names)))
        if actor == "seolo":
            equipment = {"Sash ties and charm", "SeoloBow", "SeoloBowString", "SeoloArrow", "SeoloQuiver"}
            name = mesh["name"].replace("_", " ")
            indices = [i for i, part in enumerate(names)
                       if (part not in equipment if "skinned body" in name else
                           part == name or name.startswith(part + " ") and part in equipment)]
        if not indices:
            raise ValueError(f"No source part for {mesh['name']}")
        index = KDTree(sum(len(optimized[i]) for i in indices))
        owners = []
        for i in indices:
            for vertex in optimized[i]:
                index.insert(vertex, len(owners))
                owners.append(i)
        index.balance()
        mapped, errors, alternatives = [], [], {}
        for k, point in enumerate(mesh.pop("points")):
            target = Vector(point)
            _, idx, error = index.find(target)
            owner = owners[idx]
            close = {owners[j] for _, j, _ in index.find_range(target, min(.0002, error + .000065))}
            if len(close) > 1:
                alternatives[k] = close
            mapped.append(owner)
            errors.append(error)
        # Use the adjacent shipping triangles to resolve tight overlap at
        # hems and sockets. Geometric ties at genuine seams retain the
        # nearest source vertex from the published optimization sequence.
        neighbors = {i: [] for i in alternatives}
        triangles = mesh.pop("triangles")
        for j in range(0, len(triangles), 3):
            tri = triangles[j:j + 3]
            for vertex in tri:
                if vertex in neighbors:
                    neighbors[vertex].extend(i for i in tri if i != vertex and i not in alternatives)
        for vertex, choices in alternatives.items():
            votes = [mapped[i] for i in neighbors[vertex] if mapped[i] in choices]
            if votes:
                mapped[vertex] = max(sorted(choices), key=lambda i: (votes.count(i), i == mapped[vertex]))
        for i in mapped:
            all_counts[i] += 1
        if max(errors) > .0002:
            raise ValueError(f"Unmatched shipping vertex in {mesh['name']}: {max(errors)*1000:.3f} mm")
        mesh["offset"] = sum(len(values) for values in indexed.values())
        indexed[mesh["offset"]] = bytes(mapped)
        print(mesh["name"], mesh["primitive"], len(mapped),
              "within 0.2mm", sum(d < .0002 for d in errors),
              "seams", len(alternatives), "p99/mm", np.quantile(errors, .99)*1000,
              "max/mm", max(errors)*1000, flush=True)
    print("Unmapped source parts:", [names[i] for i, n in enumerate(all_counts) if not n], flush=True)
    data["vertexCounts"] = all_counts.tolist()
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / f"{actor}-parts.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
    (args.output / f"{actor}-parts.bin").write_bytes(b"".join(indexed.values()))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bind", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    connect(parser.parse_args(sys.argv[sys.argv.index("--") + 1:]))


if __name__ == "__main__":
    main()
