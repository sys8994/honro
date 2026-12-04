"""Merge compatible body parts while leaving explicitly named equipment separate."""

import bpy

def batch_skinned_meshes(excluded, name):
    body = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH'
            and obj.name not in excluded and any(mod.type == 'ARMATURE' for mod in obj.modifiers)]
    if len(body) < 2:
        return
    rigs = {mod.object for obj in body for mod in obj.modifiers if mod.type == 'ARMATURE'}
    if len(rigs) != 1:
        raise ValueError('Body pieces must use the same deformation rig.')
    bpy.ops.object.select_all(action='DESELECT')
    for part in body:
        part.select_set(True)
        bpy.context.view_layer.objects.active = part
        if part.data.shape_keys:
            bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
    bpy.ops.object.join()
    bpy.context.object.name = name
