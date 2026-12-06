"""Editable Hwigyeom sword, scabbard and source-matched costume additions."""

import math

import bmesh
import bpy
from mathutils import Matrix, Vector

from retarget_seolo import motion_matrix

CLOTH = (0.045, 0.043, 0.045, 1)
LEATHER = (0.048, 0.024, 0.018, 1)
WOOD = (0.025, 0.017, 0.014, 1)
BRASS = (0.24, 0.155, 0.078, 1)
STEEL = (0.21, 0.24, 0.264, 1)
EDGE = (0.49, 0.53, 0.55, 1)
BLADE_HEEL = .087
BLADE_TIP = .805


def frame(position, direction, edge):
    y = Vector(direction).normalized()
    x = Vector(edge) - y * Vector(edge).dot(y)
    x.normalize()
    return motion_matrix(Matrix((x, y, x.cross(y))).transposed().to_quaternion(), Vector(position))


STOW = frame((.226, -.08, 1.06), (.49, .77, -.37), (0, 0, 1))
DRAW_SHEATH = frame((.29, -.29, 1.02), (.98, .16, -.09), (0, 0, 1))
SHEATH_HOLD = Matrix.Translation((-.052, .237, .022))


def prepare_body(body):
    """Remove the baked prop and recover the colored cloth topology."""
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bone_weights = bm.verts.layers.deform.active
    held = body.vertex_groups['Held'].index
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v[bone_weights].get(held, 0) > .99],
                     context='VERTS')
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.00002)
    pending = set(bm.verts)
    while pending:
        stack = [pending.pop()]
        component = []
        while stack:
            vertex = stack.pop()
            component.append(vertex)
            for link in vertex.link_edges:
                other = link.other_vert(vertex)
                if other in pending:
                    pending.remove(other)
                    stack.append(other)
        xlo, xhi = min(v.co.x for v in component), max(v.co.x for v in component)
        yhi = max(v.co.y for v in component)
        zlo, zhi = min(v.co.z for v in component), max(v.co.z for v in component)
        # The original closed scabbard is the small rigid pelvis component.
        if len(component) < 60 and xlo > .16 and yhi > .35:
            bmesh.ops.delete(bm, geom=component, context='VERTS')
        elif zlo > 1.73 and xhi-xlo > .55:
            for vertex in component:
                # A lifted front brim leaves the eyes visible in dialogue.
                vertex.co.z += max(0, -.02-vertex.co.y) * .12
        elif .36 < zlo < .55 and .94 < zhi < 1.03 and len(component) > 80:
            # Lengthen the reconstructed split panels at different rates
            # while retaining a clean boot and the original inner layers.
            for vertex in component:
                x, y, z = vertex.co
                fall = max(0, (.93-z)/.56)
                fold = 1 + .23*math.sin(24*x+13*y)
                vertex.co.z -= (.095 if y > .02 else .083)*fall*fold
                vertex.co.x *= 1 + .17*fall
                vertex.co.y += .028*fall if y > 0 else -.019*fall
        elif 1.10 < zlo < 1.16 and 1.47 < zhi < 1.52 and len(component) > 100:
            sign = 1 if (xlo+xhi) > 0 else -1
            for vertex in component:
                taper = max(0, 1-abs(vertex.co.z-1.26)/.16)
                vertex.co.x += sign*.027*taper
                vertex.co.y *= 1+.20*taper
    for face in bm.faces:
        colors = bm.loops.layers.color.values()
        point = face.calc_center_median()
        if .965 < point.z < 1.11 and abs(point.x) > .46 and point.y > -.27:
            # Dark wrist wraps end before the fingers and follow existing skin.
            for loop in face.loops:
                for color in colors:
                    loop[color] = CLOTH
        elif .34 < point.z < .90:
            for loop in face.loops:
                for color in colors:
                    value = loop[color]
                    if value[0] > .28 and value[1] > .23 and value[0] > value[2] * 1.13:
                        loop[color] = (value[0] * .67, value[1] * .69, value[2] * .78, 1)
    bm.to_mesh(body.data)
    bm.free()
    body.name = 'Hwigyeom | fitted 07 body and layered clothes'


def add_bones(rig, grip, support_grip):
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    bones = rig.data.edit_bones
    bones.remove(bones['Held'])
    for name, parent, matrix, span, deform in [
        ('Sword', 'hand_r', STOW, .16, True),
        ('Sheath', 'pelvis', STOW, .17, True),
        ('SwordGrip', 'Sword', Matrix.Translation((0, 0, 0)), .027, False),
        ('SwordTip', 'Sword', Matrix.Translation((.042, BLADE_TIP, 0)), .027, False),
        ('SwordEdge', 'Sword', Matrix.Translation((.035, .54, 0)), .027, False),
        ('SwordHeel', 'Sword', Matrix.Translation((.021, BLADE_HEEL, 0)), .027, False),
        ('SheathMouth', 'Sheath', Matrix.Translation((0, BLADE_HEEL, 0)), .027, False),
        ('SwordStow', 'Sheath', Matrix.Identity(4), .027, False),
        ('SwordPalm', 'hand_r', grip, .027, False),
        ('SheathPalm', 'hand_l', support_grip, .027, False),
        ('SheathHold', 'Sheath', SHEATH_HOLD, .027, False),
    ]:
        bone = bones.new(name)
        owner = bones[parent]
        bone.head = (0, 0, 0)
        bone.tail = (0, span, 0)
        bone.parent = owner
        bone.use_deform = deform
        bone.matrix = matrix if deform else owner.matrix @ matrix
    bpy.ops.object.mode_set(mode='OBJECT')


class Surface:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.appearances = []

    def face(self, indices, color, material=0):
        self.faces.append(indices)
        self.appearances.append((color, material))

    def rings(self, rows, appearances, caps=True):
        size = len(rows[0])
        start = len(self.vertices)
        self.vertices.extend(v for row in rows for v in row)
        for i, (color, material) in enumerate(appearances):
            for side in range(size):
                a = start + i * size + side
                b = start + i * size + (side + 1) % size
                self.face((a, b, b + size, a + size), color, material)
        if caps:
            self.face(tuple(start + i for i in reversed(range(size))), *appearances[0])
            self.face(tuple(start + (len(rows) - 1) * size + i for i in range(size)), *appearances[-1])

    def finish(self, name, rig, bone, materials, transform):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([transform @ Vector(v) for v in self.vertices], [], self.faces)
        mesh.update()
        color = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
        for material in materials:
            mesh.materials.append(material)
        for polygon, (rgba, material) in zip(mesh.polygons, self.appearances):
            polygon.material_index = material
            for loop in polygon.loop_indices:
                color.data[loop].color = rgba
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent = rig
        modifier = obj.modifiers.new('Hwigyeom deform', 'ARMATURE')
        modifier.object = rig
        obj.vertex_groups.new(name=bone).add(list(range(len(mesh.vertices))), 1, 'REPLACE')
        return obj


def octagon(y, wide, thick, center=0):
    return [(center + wide * math.cos(t * math.pi / 4), y, thick * math.sin(t * math.pi / 4))
            for t in range(8)]


def weapon_meshes(rig, materials):
    sword = Surface()
    stock = [(-.107, .014, .013), (-.102, .020, .015), (-.083, .018, .014)]
    stock.extend((-.078 + i * .0145, .017 if i % 2 else .0155, .013) for i in range(11))
    stock.extend([(.073, .038, .031), (.083, .039, .031), (.087, .027, .016)])
    accents = [(BRASS, 1)] * 2 + [(LEATHER if i % 2 else WOOD, 0) for i in range(11)]
    accents += [(BRASS, 1)] * (len(stock) - len(accents) - 1)
    sword.rings([octagon(*r) for r in stock], accents)

    # A single edge and thicker spine are explicit mesh sections. X is the
    # edge side and the mild curvature begins in the last third.
    blade = [(.087, 0, .021, .018, .005), (.27, .001, .022, .019, .005),
             (.51, .009, .023, .018, .0045), (.675, .023, .021, .015, .004),
             (.758, .034, .014, .010, .003), (.805, .042, .001, .001, .0007)]
    blade_rows = []
    for y, curve, edge, spine, stock_thickness in blade:
        blade_rows.append([(curve - spine, y, -stock_thickness * .7),
                           (curve + edge * .46, y, -stock_thickness),
                           (curve + edge, y, 0),
                           (curve + edge * .46, y, stock_thickness),
                           (curve - spine, y, stock_thickness * .7)])
    offset = len(sword.faces)
    sword.rings(blade_rows, [(STEEL, 1)] * (len(blade) - 1))
    for section in range(len(blade) - 1):
        for edge_face in (1, 2):
            sword.appearances[offset + section * 5 + edge_face] = (EDGE, 1)
    sword.finish('Hwigyeom | hwando, grip and guard', rig, 'Sword', materials, STOW)

    sheath = Surface()
    shell = [(.086, .043, .015, .008), (.111, .043, .016, .008), (.139, .039, .014, .006),
             (.569, .029, .014, .012), (.608, .029, .014, .016),
             (.757, .025, .013, .030), (.791, .025, .013, .037), (.827, .021, .011, .043)]
    cavity = [(.819, .015, .007, .043), (.60, .025, .009, .015),
              (.28, .031, .010, .005), (.086, .038, .010, .009)]
    rows = shell + cavity + [shell[0]]
    casing = [(BRASS, 1), (WOOD, 0), (WOOD, 0), (BRASS, 1), (WOOD, 0),
              (BRASS, 1), (WOOD, 0), (WOOD, 0), (WOOD, 0), (WOOD, 0),
              (WOOD, 0), (BRASS, 1)]
    sheath.rings([octagon(*r) for r in rows], casing, caps=False)
    sheath.finish('Hwigyeom | fitted scabbard and open mouth', rig, 'Sheath', materials, STOW)


def costume_details(rig, materials):
    for side, sign in [('l', 1), ('r', -1)]:
        boot = Surface()
        for i in range(3):
            runs = []
            for v in (0, .013, .022):
                row = []
                for k in range(10):
                    a = 2 * math.pi * k / 10
                    row.append((sign * (.198 + (.065 - i * .001) * math.cos(a)),
                                -.013 + .061 * math.sin(a),
                                .093 + i * .026 + v + .012 * math.sin(a)))
                runs.append(row)
            boot.rings(runs, [(LEATHER, 0), (CLOTH, 0)], caps=False)
        boot.finish('Hwigyeom | ankle wraps ' + side, rig, 'foot_' + side, materials, Matrix.Identity(4))
        lower = rig.data.bones['lowerarm_' + side]
        hand = rig.data.bones['hand_' + side]
        segment = hand.head_local - lower.head_local
        axis = frame(lower.head_local, segment, (0, -1, 0))
        brace = Surface()
        rows = [(a*segment.length, wide, thick) for a,wide,thick in [
            (.44,.051,.055),(.48,.055,.057),(.55,.052,.055),(.60,.050,.052),
            (.72,.047,.049),(.77,.047,.047),(.90,.044,.044),(.95,.044,.044)]]
        brace.rings([octagon(*r) for r in rows],
                    [(LEATHER,0),(CLOTH,0),(WOOD,0),(CLOTH,0),(LEATHER,0),(CLOTH,0),(LEATHER,0)])
        brace.finish('Hwigyeom | leather wrist guard ' + side, rig, 'lowerarm_' + side, materials, axis)

    ties = Surface()
    for side in (-1, 1):
        path = [(side * .103, -.080, 1.772), (side * .101, -.141, 1.657),
                (side * .086, -.154, 1.516), (side * .051, -.128, 1.487)]
        rings = [[(x + .004 * math.cos(a * math.pi / 3), y + .004 * math.sin(a * math.pi / 3), z)
                  for a in range(6)] for x, y, z in path]
        ties.rings(rings, [(WOOD, 0)] * 3)
    ties.finish('Hwigyeom | black hat cords', rig, 'head', materials, Matrix.Identity(4))

    buckle = Surface()
    center = Vector((-.056, -.174, 1.316))
    along = Vector((.67, 0, -.742))
    across = Vector((.742, 0, .67))
    for a, b, shift, swap in [(-.023,.023,-.020,False),(-.023,.023,.020,False),
                               (-.018,.018,-.021,True),(-.018,.018,.021,True)]:
        axis, normal = (across,along) if swap else (along,across)
        sections = [[tuple(center+axis*x+normal*(shift+y)+Vector((0,z,0)))
                     for y,z in [(-.004,.004),(.004,.004),(.004,-.004),(-.004,-.004)]]
                    for x in (a,b)]
        buckle.rings(sections,[(BRASS,1)])
    buckle.finish('Hwigyeom | bronze strap buckle',rig,'spine_03',materials,Matrix.Identity(4))

    charm = Surface()
    outer = [(-.018,.79),(.019,.787),(.032,.751),(.014,.708),(-.016,.72),(-.029,.757)]
    sections = [[(x+.026,y,z) for x,z in outer] for y in (-.158,-.170)]
    charm.rings(sections,[((.17,.23,.199,1),0)])
    charm.finish('Hwigyeom | jade waist ornament',rig,'pelvis',materials,Matrix.Identity(4))
