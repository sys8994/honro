"""Read named Blender source regions and apply HCE's evaluated edits."""

import json
from pathlib import Path
import sys

import bpy
from mathutils import Quaternion, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hce_bind import named_points, parts_for
from export_caster import HCE_REFERENCE


def read_source(actor, out):
    source = named_points(parts_for(actor))
    data = []
    for name, (obj, ids, points) in source.items():
        mesh = obj.data
        layer = mesh.color_attributes.active_color
        colors = [[0, 0, 0, 0] for _ in points]
        if layer:
            for loop in mesh.loops:
                index = loop.vertex_index
                color = layer.data[loop.index if layer.domain == "CORNER" else index].color
                for axis in range(3):
                    colors[index][axis] += color[axis]
                colors[index][3] += 1
        rows = []
        for i in ids:
            c = colors[i]
            rgb = [channel / c[3] for channel in c[:3]] if c[3] else [1, 1, 1]
            weights = [(obj.vertex_groups[g.group].name, g.weight) for g in mesh.vertices[i].groups if g.weight > 0]
            rows.append([i, list(points[i]), rgb, weights])
        data.append(dict(name=name, object=obj.name, rows=rows))
    out.write_text(json.dumps(data, separators=(",", ":")))


def apply_source(edited, output):
    changes = json.loads(edited.read_text())
    scene = bpy.context.scene
    rig = next(o for o in scene.objects if o.type == "ARMATURE")
    for name, update in changes["objects"].items():
        obj = scene.objects[name]
        matrix = obj.matrix_world.to_3x3().inverted()
        if name == "SeoloBow":
            matrix.identity()
        mesh = obj.data
        keys = mesh.shape_keys.key_blocks if mesh.shape_keys else []
        color = mesh.color_attributes.active_color
        color_deltas = {}
        caster = changes["actor"] in ("damheo", "sodan")
        field = mesh.attributes.get(HCE_REFERENCE) if caster else None
        for index, delta, rgb in update["vertices"]:
            change = matrix @ Vector(delta)
            if change.length_squared:
                if caster and field is None:
                    field = mesh.attributes.new(HCE_REFERENCE, "FLOAT_VECTOR", "POINT")
                    for vertex, entry in zip(mesh.vertices, field.data):
                        entry.vector = vertex.co
                mesh.vertices[index].co += change
                for key in keys:
                    key.data[index].co += change
            if any(rgb):
                color_deltas[index] = rgb
        if color and color_deltas:
            for item in mesh.loops if color.domain == "CORNER" else mesh.vertices:
                v = item.vertex_index if color.domain == "CORNER" else item.index
                delta = color_deltas.get(v)
                if delta is not None:
                    entry = color.data[item.index]
                    value = list(entry.color)
                    for axis in range(3):
                        value[axis] = max(0, min(1, value[axis] + delta[axis]))
                    entry.color = value
        if update["hide"]:
            obj.hide_render = True
            obj.hide_set(True)
        mesh.update()
    if changes["bones"]:
        empties = {}
        for name, delta in changes["bones"].items():
            obj = scene.objects.get(name)
            if obj and obj.type == "EMPTY":
                # Only the portion additional to the parent bone follows
                # the editable marker, whose local basis is at the saved pose.
                parent = Vector(changes["bones"].get(obj.parent_bone, (0, 0, 0)))
                remaining = Vector(delta) - parent
                if obj.parent_type == "BONE" and obj.parent == rig:
                    local = rig.data.bones[obj.parent_bone].matrix_local.to_3x3()
                    frame = rig.matrix_world.to_3x3() @ local @ obj.matrix_parent_inverse.to_3x3()
                    empties[obj] = frame.inverted() @ remaining
        bpy.context.view_layer.objects.active = rig
        bpy.ops.object.mode_set(mode="EDIT")
        inverse = rig.matrix_world.to_3x3().inverted()
        moves = [(bone, inverse @ Vector(changes["bones"].get(bone.name, (0, 0, 0))),
                  bone.head.copy(), bone.tail.copy()) for bone in rig.data.edit_bones]
        for bone, value, _, _ in moves:
            parent = bone.parent
            if parent and bone.use_connect and (
                value - inverse @ Vector(changes["bones"].get(parent.name, (0, 0, 0)))
            ).length_squared > 1e-12:
                bone.use_connect = False
        for bone, value, start, end in moves:
            bone.head, bone.tail = start + value, end + value
        bpy.ops.object.mode_set(mode="OBJECT")
        for obj, delta in empties.items():
            obj.location += delta
    animate_contacts(scene, rig, changes["contacts"])
    bpy.ops.wm.save_as_mainfile(filepath=str(output.resolve()), compress=True)


def animate_contacts(scene, rig, contacts):
    if not contacts:
        return
    fps = scene.render.fps / scene.render.fps_base
    for track in rig.animation_data.nla_tracks:
        if track.name not in contacts:
            continue
        sample = contacts[track.name]
        if len(track.strips) != 1:
            raise ValueError(f"Expected one NLA strip for {track.name}")
        strip = track.strips[0]
        original = strip.action
        action = original.copy()
        action.name = original.name + " | HCE contacts"
        strip.action = action
        frames = [strip.action_frame_start + t * fps / strip.scale for t in sample["times"]]
        def replace_keys(path, size, name, values):
            for axis in range(size):
                fcurve = action.fcurves.find(path, index=axis)
                if fcurve is None:
                    fcurve = action.fcurves.new(path, index=axis, action_group=name)
                else:
                    fcurve.keyframe_points.clear()
                for frame, value in zip(frames, values):
                    key = fcurve.keyframe_points.insert(frame, value[axis], options={"FAST"})
                    key.interpolation = "LINEAR"
                fcurve.update()

        for name, shifts in sample["edits"].items():
            if name not in rig.pose.bones:
                continue
            path = rig.pose.bones[name].path_from_id("location")
            reference = [original.fcurves.find(path, index=axis) for axis in range(3)]
            values = [[(ref.evaluate(frame) if ref else 0) + shift[axis]
                       for axis, ref in enumerate(reference)] for frame, shift in zip(frames, shifts)]
            replace_keys(path, 3, name, values)
        for name, turns in sample["turns"].items():
            bone = rig.pose.bones[name]
            if bone.rotation_mode != "QUATERNION":
                raise ValueError(f"Expected quaternion animation for {track.name}:{name}")
            path = bone.path_from_id("rotation_quaternion")
            reference = [original.fcurves.find(path, index=axis) for axis in range(4)]
            values = []
            for i, frame in enumerate(frames):
                base = Quaternion(tuple(ref.evaluate(frame) if ref else float(axis == 0)
                                        for axis, ref in enumerate(reference))).normalized()
                x, y, z, w = turns[4*i:4*i+4]
                value = (base @ Quaternion((w,x,y,z))).normalized()
                if values:
                    value.make_compatible(values[-1])
                values.append(value)
            replace_keys(path, 4, name, values)


if __name__ == "__main__":
    op, first, second = sys.argv[sys.argv.index("--")+1:]
    if op == "read":
        read_source(first, Path(second))
    else:
        apply_source(Path(first), Path(second))
