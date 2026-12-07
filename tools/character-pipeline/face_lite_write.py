"""Apply the validated FACE-LITE source deltas and save an independent Blender file."""

import json
from pathlib import Path
import sys

import bpy
import numpy as np

deltas_path, output_path = (Path(arg) for arg in sys.argv[sys.argv.index("--") + 1:])
data = json.loads(deltas_path.read_text())
offset = 0
for part in data["parts"]:
    obj = bpy.context.scene.objects[part["name"]]
    size = part["count"] * 3
    if len(obj.data.vertices) * 3 != size or obj.data.shape_keys:
        raise ValueError(f"Unexpected source topology on {obj.name}")
    delta = np.asarray(data["deltas"][offset:offset + size], dtype=np.float64)
    offset += size
    if not np.any(delta):
        continue
    points = np.empty(size, dtype=np.float32)
    obj.data.vertices.foreach_get("co", points)
    obj.data.vertices.foreach_set("co", (points + delta).astype(np.float32))
    obj.data.update()
if offset != len(data["deltas"]):
    raise ValueError("Source delta count mismatch")
bpy.ops.wm.save_as_mainfile(filepath=str(output_path.resolve()), compress=True)
