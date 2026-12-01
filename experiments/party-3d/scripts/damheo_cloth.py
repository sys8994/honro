"""Retint only Damheo's cloth in a copy of the approved Blender source."""
from pathlib import Path
import sys

import bpy


def linear(channel):
    value = channel / 255
    return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4


palette = {
    'shell': (112, 109, 102),
    'inner': (131, 128, 117),
    'side': (97, 96, 90),
    'lower': (80, 79, 76),
}
for part, rgb in palette.items():
    material = bpy.data.materials['damheo | ' + part]
    value = (*map(linear, rgb), 1)
    material.diffuse_color = value
    for node in material.node_tree.nodes:
        if node.type == 'BSDF_PRINCIPLED':
            node.inputs['Base Color'].default_value = value

output = Path(sys.argv[sys.argv.index('--') + 1])
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(output.resolve()), compress=True)
