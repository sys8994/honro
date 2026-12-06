"""Merge compatible body parts while leaving explicitly named equipment separate."""

from math import radians

import bmesh
import bpy


def reduce_fitted_face():
    face = next((obj for obj in bpy.context.scene.objects if obj.get('face_fit_skin')), None)
    if face is None:
        return
    protected = face.vertex_groups['Face Fit | feature loops'].index
    mesh = bmesh.new()
    mesh.from_mesh(face.data)
    deform = mesh.verts.layers.deform.active
    angle = radians(1.4)
    interior = [vertex for vertex in mesh.verts if not vertex.is_boundary
                and vertex[deform].get(protected, 0) < .06]
    eligible = set(interior)
    edges = [edge for edge in mesh.edges if edge.is_manifold and edge.calc_face_angle() < angle
             and all(vertex in eligible for vertex in edge.verts)]
    # Keep the curved skull and all visible facial loops at authored density.
    # Only remove redundant edges within locally planar unprotected patches.
    bmesh.ops.dissolve_limit(mesh, angle_limit=angle, verts=interior, edges=edges,
                             use_dissolve_boundaries=False, delimit={'NORMAL', 'MATERIAL'})
    mesh.to_mesh(face.data)
    mesh.free()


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
