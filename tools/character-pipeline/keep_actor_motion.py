"""Attach the shipped animations verbatim to a new packed skin for the same rig."""

import argparse
from copy import deepcopy
from pathlib import Path

from append_seolo_recovery import load_glb, write_glb

REST_DEFAULTS = {"translation": [0.0, 0.0, 0.0], "rotation": [0.0, 0.0, 0.0, 1.0], "scale": [1.0, 1.0, 1.0]}
MESHOPT = "EXT_meshopt_compression"


def attach(baseline, replacement, output):
    old, old_blob = load_glb(baseline)
    new, new_blob = load_glb(replacement)
    if new.get("animations") or len(old["skins"]) != 1 or len(new["skins"]) != 1:
        raise ValueError("Expected one skin on both files and a geometry-only replacement")
    old_nodes = old["nodes"]
    new_nodes = new["nodes"]
    by_name = {node["name"]: i for i, node in enumerate(new_nodes)}
    old_joints = [old_nodes[i]["name"] for i in old["skins"][0]["joints"]]
    new_joints = [new_nodes[i]["name"] for i in new["skins"][0]["joints"]]
    if old_joints != new_joints:
        raise ValueError("Joint order or names changed in the replacement")
    for old_node in old_nodes:
        if "mesh" in old_node:
            continue  # Separate equipment may have its own quantization transform.
        node = new_nodes[by_name[old_node["name"]]]
        before = {old_nodes[i]["name"] for i in old_node.get("children", ())}
        after = {new_nodes[i]["name"] for i in node.get("children", ())}
        if before != after or "matrix" in old_node or "matrix" in node:
            raise ValueError(f"Actor hierarchy/encoding changed at {old_node['name']}")
        for key, identity in REST_DEFAULTS.items():
            a, b = old_node.get(key, identity), node.get(key, identity)
            # Blender's arrow empties carry tiny affine offsets introduced by
            # export. Snap these to their shipped values along with the rig.
            limit = 0.0003 if key == "translation" else 0.00002
            if max(abs(x - y) for x, y in zip(a, b)) > limit:
                raise ValueError(f"Rig rest transform changed at {old_node['name']}: {key}, {a} vs {b}")
            if key in old_node:
                node[key] = old_node[key]
            else:
                node.pop(key, None)

    binary = bytearray(new_blob)
    accessors = {}
    views = {}
    fallback = new["buffers"][1]["byteLength"]

    def append_bytes(spec):
        if spec["buffer"] != 0:
            raise ValueError("Expected the resident data in buffer 0")
        start = spec.get("byteOffset", 0)
        binary.extend(b"\0" * (-len(binary) % 4))
        spec["byteOffset"] = len(binary)
        binary.extend(old_blob[start : start + spec["byteLength"]])

    def copy_accessor(index):
        nonlocal fallback
        if index in accessors:
            return accessors[index]
        accessor = deepcopy(old["accessors"][index])
        if "sparse" in accessor:
            raise ValueError("Sparse accessor storage is not used for these actor tracks")
        source = accessor["bufferView"]
        if source not in views:
            view = deepcopy(old["bufferViews"][source])
            compressed = view.get("extensions", {}).get(MESHOPT)
            if compressed:
                if view["buffer"] != 1:
                    raise ValueError("Expected one virtual Meshopt fallback buffer")
                fallback += -fallback % 4
                view["byteOffset"] = fallback
                fallback += view["byteLength"]
                append_bytes(compressed)
            else:
                append_bytes(view)
            views[source] = len(new["bufferViews"])
            new["bufferViews"].append(view)
        accessor["bufferView"] = views[source]
        accessors[index] = len(new["accessors"])
        new["accessors"].append(accessor)
        return accessors[index]

    new["animations"] = deepcopy(old["animations"])
    for clip in new["animations"]:
        for channel in clip["channels"]:
            target = channel["target"]
            target["node"] = by_name[old_nodes[target["node"]]["name"]]
        for sampler in clip["samplers"]:
            for key in ("input", "output"):
                sampler[key] = copy_accessor(sampler[key])
    new["buffers"][0]["byteLength"] = len(binary)
    new["buffers"][1]["byteLength"] = fallback
    write_glb(output, new, binary)
    print(
        f"{output}: {len(new['animations'])} preserved animations, {len(old_joints)} joints, {output.stat().st_size:,} bytes"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("baseline", "replacement", "output"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    attach(args.baseline, args.replacement, args.output)
