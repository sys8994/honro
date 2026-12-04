"""Rebuild Seolo's visible shape from the approved portrait and model sheet.

Run in Blender 4.3 using the P1 editable source. Pattern and portrait landmarks
are in metres on the existing bind space. Equipment and actions stay on that rig.
"""

import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from q2_shape_seolo import Tailor, blend, gaussian, head, mix, upper


# Lowest visible chin at 1.490 and scalp crown at 1.720. The anterior points
# run from the sagittal plane to the temple, measured per horizontal section.
FACE_X = (0, .12, .25, .40, .55, .72, .86, .96, 1)
FACE = [
    # z, x half span, side y, occiput y, front y sampled at FACE_X
    (1.344, .081, -.005, .030, (-.076, -.075, -.073, -.069, -.062, -.046, -.024, -.011)),
    (1.397, .054, -.010, .029, (-.060, -.060, -.059, -.056, -.051, -.041, -.027, -.016)),
    (1.439, .043, -.012, .027, (-.058, -.058, -.056, -.054, -.048, -.039, -.028, -.019)),
    (1.476, .037, -.014, .029, (-.052, -.053, -.053, -.052, -.048, -.038, -.025, -.017)),
    (1.490, .043, -.016, .031, (-.096, -.097, -.095, -.089, -.077, -.056, -.037, -.024)),
    (1.507, .057, -.013, .034, (-.109, -.109, -.107, -.102, -.093, -.077, -.057, -.033)),
    (1.522, .064, -.012, .036, (-.106, -.106, -.105, -.103, -.096, -.076, -.056, -.033)),
    (1.532, .067, -.012, .042, (-.111, -.110, -.108, -.104, -.094, -.082, -.056, -.027)),
    (1.541, .070, -.011, .044, (-.111, -.110, -.109, -.104, -.096, -.083, -.057, -.027)),
    (1.549, .071, -.011, .049, (-.111, -.112, -.109, -.103, -.097, -.085, -.060, -.029)),
    (1.557, .073, -.010, .054, (-.124, -.121, -.110, -.102, -.097, -.088, -.063, -.032)),
    (1.564, .074, -.010, .056, (-.132, -.126, -.112, -.100, -.096, -.092, -.068, -.037)),
    (1.575, .076, -.010, .061, (-.127, -.121, -.103, -.099, -.100, -.096, -.074, -.040)),
    (1.588, .077, -.010, .065, (-.118, -.111, -.100, -.096, -.101, -.099, -.078, -.040)),
    (1.599, .076, -.010, .068, (-.111, -.108, -.101, -.099, -.098, -.095, -.071, -.038)),
    (1.608, .074, -.010, .070, (-.111, -.108, -.099, -.096, -.096, -.092, -.069, -.035)),
    (1.618, .074, -.011, .072, (-.111, -.111, -.107, -.106, -.105, -.100, -.075, -.038)),
    (1.633, .075, -.012, .072, (-.113, -.113, -.111, -.110, -.108, -.101, -.078, -.040)),
    (1.651, .075, -.012, .066, (-.108, -.108, -.106, -.104, -.102, -.095, -.071, -.037)),
    (1.669, .071, -.015, .058, (-.100, -.100, -.098, -.097, -.094, -.085, -.065, -.039)),
    (1.688, .059, -.019, .043, (-.087, -.087, -.086, -.084, -.080, -.071, -.057, -.036)),
    (1.707, .042, -.025, .019, (-.068, -.068, -.067, -.065, -.062, -.055, -.045, -.032)),
    (1.720, .009, -.030, -.021, (-.039, -.039, -.039, -.038, -.037, -.036, -.034, -.031)),
]


def remove_active(names):
    for name in names:
        obj = bpy.context.scene.objects.get(name)
        if obj:
            bpy.data.objects.remove(obj, do_unlink=True)
        guide = bpy.data.objects.get(name + ' | guide')
        if guide:
            bpy.data.objects.remove(guide, do_unlink=True)


def connect(rows, columns, closed=True):
    return [
        (row * columns + col, row * columns + (col + 1) % columns,
         (row + 1) * columns + (col + 1) % columns, (row + 1) * columns + col)
        for row in range(rows - 1) for col in range(columns if closed else columns - 1)
    ]


def face(tailor):
    remove_active(['Q2 | Formed face and neck'] + [
        f'Q2 | {name} {side}' for name in ('Quiet eye line', 'Directional brow') for side in 'LR'
    ])
    points = []
    for z, width, side_y, back_y, front_y in FACE:
        front = [(-width * f, y, z) for f, y in reversed(list(zip(FACE_X[1:], (*front_y, side_y)[1:])))]
        front += [(width * f, y, z) for f, y in zip(FACE_X, (*front_y, side_y))]
        rear = [(width * cos(i * pi / 10), side_y + (back_y - side_y) * sin(i * pi / 10), z)
                for i in range(1, 10)]
        # The cheek/masseter plane descends behind the corner of the mouth.
        # Stagger the sections here so the jaw is an angled surface in profile.
        points.extend((x, y, z + .014*gaussian(z, 1.504, .031)*blend(abs(x), .023, .056)
                       + .009*gaussian(z, 1.580, .029)*blend(abs(x), .039, .071))
                      for x, y, z in front + rear)
    cols = 2 * len(FACE_X) - 1 + 9
    faces = connect(len(FACE), cols)
    faces.append(tuple(range(len(points) - cols, len(points))))
    faces.append(tuple(reversed(range(cols))))

    def weight(_index, p):
        crown = blend(p.z, 1.463, 1.506)
        neck = blend(p.z, 1.37, 1.452)
        return {'spine_03': (1 - crown) * (1 - neck), 'neck_01': (1 - crown) * neck, 'head': crown}

    def skin(_index, p):
        x, y, z = p
        front = blend(-y, .034, .099)
        jaw = gaussian(z, 1.501, .018) * blend(abs(x), .028, .065)
        cheek = gaussian(z, 1.569, .012) * gaussian(abs(x), .051, .020)
        eye = gaussian(z, 1.608, .010) * gaussian(abs(x), .039, .021)
        neck = (1.0 - blend(z, 1.44, 1.514)) * (.53 + .47 * blend(y, -.057, -.02))
        v = front * (.061 * cheek - .077 * eye - .076 * jaw) - .055 * neck
        temple = gaussian(z, 1.620, .045) * blend(abs(x), .050, .077)
        return (.759 + v - .027*temple, .603 + .86*v - .023*temple,
                .485 + .70*v - .012*temple)

    mesh = tailor.part('Q3 | Cut cheek, jaw and brow', points, faces, weight, skin)
    mesh['q3_region'] = 'face'
    bvh = BVHTree.FromPolygons(points, faces)
    for sign in (1, -1):
        ear(tailor, sign)
        eyes(tailor, bvh, sign)
    mouth(tailor, bvh)
    return bvh


def ear(tailor, side):
    # The helix caps an exposed ear on the open side of the swept fringe.
    points = [(side * x, y + .005, z - .002) for x, y, z in [
        (.071, -.016, 1.593), (.078, -.019, 1.606), (.082, -.004, 1.612),
        (.084, .014, 1.602), (.082, .015, 1.584), (.079, .007, 1.566),
        (.071, -.005, 1.566), (.078, -.006, 1.591), (.068, .011, 1.592),
    ]]
    faces = [(i,(i + 1) % 7,7) for i in range(7)] + [(i,8,(i + 1) % 7) for i in range(7)]
    if side < 0:
        faces = [tuple(reversed(f)) for f in faces]
    tailor.part(f'Q3 | Ear {side:+}', points, faces, head,
                lambda i, _p: (.608,.432,.341) if i == 7 else (.72,.545,.438))


def projected(surface, x, z, lift):
    hit, _, _, _ = surface.ray_cast(Vector((x, -.5, z)), Vector((0, 1, 0)), 1)
    if hit is None:
        raise ValueError(f'Missing face surface for mark at x={x:.4f}, z={z:.4f}')
    return (x, hit.y - lift, z)


def eyes(tailor, surface, side):
    xs = (.014, .022, .030, .039, .047, .054, .062)
    lower = (1.604, 1.602, 1.602, 1.603, 1.605, 1.608, 1.610)
    upper_edge = (1.604, 1.610, 1.614, 1.615, 1.615, 1.613, 1.610)
    color = (
        (.325,.229,.168), (.67,.604,.489), (.329,.263,.203), (.096,.078,.063),
        (.208,.171,.129), (.56,.491,.390), (.325,.229,.168),
    )
    points = []
    for column, (x, bottom, top) in enumerate(zip(xs, lower, upper_edge)):
        if column in (0, len(xs) - 1):
            bottom -= .00015
            top += .00015
        points.extend(projected(surface, side*x, z, .0017) for z in (bottom, (bottom + top)/2, top))
    polygons = connect(len(xs), 3, False)
    if side > 0:
        polygons = [tuple(reversed(p)) for p in polygons]
    tailor.part(f'Q3 | Open eye {side:+}', points, polygons, head, lambda i, _p: color[i // 3])
    for label, outline, tint, rise, spacing in [
        ('Upper lid', upper_edge, (.23, .141, .102), .0026, 0),
        ('Brow', (1.619, 1.621, 1.625, 1.628, 1.630, 1.630, 1.626),
         (.201, .144, .111), .0058, .0035),
    ]:
        points = []
        for i, (x, z) in enumerate(zip(xs, outline)):
            limit = .26 + .74 * sin(pi * i / (len(xs) - 1)) ** .55
            x = side * (x + spacing*i/(len(xs) - 1))
            points.extend(projected(surface, x, z + height*rise*limit, .0025)
                          for height in ((.04, 1) if label == 'Upper lid' else (-.50, .50)))
        polygons = connect(len(xs), 2, False)
        if side > 0:
            polygons = [tuple(reversed(p)) for p in polygons]
        tailor.part(f'Q3 | {label} {side:+}', points, polygons, head, lambda _i, _p: tint)


def mouth(tailor, surface):
    points = []
    for x, z, edge in [
        (-.023, 1.5324, .0006), (-.015, 1.5335, .0011), (-.007, 1.5351, .0019),
        (0, 1.5340, .002), (.007, 1.5351, .0019), (.015, 1.5335, .0011), (.023, 1.5324, .0006)
    ]:
        points.extend(projected(surface, x, zz, .0019) for zz in (z - .0047, z - edge, z, z + edge))
    def lip(i, _p):
        return [(.663,.470,.381), (.583,.390,.319), (.351,.234,.181), (.610,.430,.354)][i % 4]
    faces = [tuple(reversed(p)) for p in connect(7, 4, False)]
    tailor.part('Q3 | Closed mouth planes', points, faces, head, lip)


def hair(tailor, skin_surface):
    remove_active(['Q2 | '+n for n in ('Shaped scalp and sideburns', 'Nape left', 'Nape right')] + [
        'P1 | '+n for n in ('Swoop dominant', 'Lead lock', 'Opposite temple', 'Temple wisp',
                           'Forehead rim', 'Gathered knot', 'Fold over tie', 'Knot lower curl', 'Loose rear tuft')
    ])
    def paint(i, p):
        highlight = .019 * (.5 + .5 * sin(i * .74 + 32*p.z)) + .038*blend(p.z, 1.62, 1.74)
        return (.117 + highlight, .109 + highlight, .098 + highlight)

    def cap_paint(i, p):
        row, col = divmod(i, 28)
        path = 2*pi*col/28 + .47*row
        light = .028 * cos(5*path) * blend(p.z, 1.62, 1.70)
        return tuple(c + light for c in paint(i, p))
    center = Vector((0, -.021, 1.603))
    def crown(row, col):
        azimuth = 2*pi*col
        # Lower side at the origin of the sweep; a clear open temple by the ear.
        section = (1 + cos(azimuth))*.5
        boundary = mix(2.03, 1.02, section**1.43) + .134*sin(azimuth+.25)*section
        angle = mix(.025, boundary, row)
        ridge = .0045*cos(5*azimuth + 3.75*row) * blend(row, .17, .76)
        direction = Vector((sin(angle)*sin(azimuth), -sin(angle)*cos(azimuth), cos(angle)))
        hit, _, _, distance = skin_surface.ray_cast(center, direction, .25)
        if hit is None:
            raise ValueError(f'Missing crown near {azimuth:.2f}, {angle:.2f}')
        volume = .005 + .012 * (1-blend(row, .22, .98))
        return center + direction*(distance + volume + ridge)
    cap = tailor.rings('Q3 | Directional crown', [i/8 for i in range(9)], 28, True, crown, head, cap_paint)
    cap['q3_region'] = 'hair'

    # Each strip has a broad curved outer plane and a shallow inner return.
    # Lock guides run backwards from the root toward the tapered tips.
    locks = [
        ('Swept fringe', [(.039,-.048,1.705), (.020,-.083,1.708), (-.024,-.107,1.690),
                         (-.050,-.118,1.666), (-.071,-.110,1.629), (-.074,-.096,1.595)], [.017,.024,.021,.014,.010,0]),
        ('Fringe underfold', [(.037,-.077,1.705), (.007,-.102,1.692), (-.026,-.115,1.667),
                             (-.043,-.115,1.640), (-.050,-.111,1.613)], [.010,.014,.014,.007,0]),
        ('Long opposite lock', [(.035,-.063,1.706), (.059,-.089,1.686), (.068,-.103,1.654),
                                (.066,-.110,1.610), (.053,-.115,1.580)], [.010,.015,.013,.008,0]),
        ('Open temple kick', [(-.046,-.046,1.693), (-.065,-.074,1.673), (-.079,-.077,1.642),
                              (-.080,-.080,1.612)], [.018,.021,.010,0]),
        ('Nape blade L', [(.055,.008,1.679), (.068,.042,1.645), (.056,.062,1.606),
                          (.040,.071,1.578)], [.014,.017,.010,0]),
        ('Nape blade R', [(-.054,.017,1.672), (-.067,.043,1.641), (-.058,.062,1.607),
                          (-.066,.055,1.586)], [.014,.016,.009,0]),
        ('Gathered tie', [(.000,.016,1.706), (-.005,.032,1.726), (-.012,.049,1.749), (-.017,.066,1.759),
                          (-.024,.091,1.740)], [.023,.037,.039,.031,.015]),
        ('Upper knot fold', [(-.007,.040,1.740), (-.021,.062,1.772), (-.034,.083,1.764),
                            (-.046,.098,1.747), (-.058,.106,1.728)], [.014,.024,.019,.012,0]),
        ('Low knot fold', [(-.003,.040,1.739), (-.014,.076,1.750), (-.022,.101,1.728),
                          (-.031,.110,1.712)], [.018,.023,.018,0]),
        ('Knot split tip', [(-.018,.062,1.746), (-.042,.087,1.755), (-.059,.114,1.734),
                           (-.071,.123,1.721)], [.013,.014,.009,0]),
    ]
    for name, spine, width in locks:
        points = []
        for i, (sample, radius) in enumerate(zip(spine, width)):
            p = Vector(sample)
            tangent = (Vector(spine[min(len(spine)-1, i+1)]) - Vector(spine[max(0, i-1)])).normalized()
            surface = (p - center).normalized()
            cross = tangent.cross(surface).normalized()
            rise = cross.cross(tangent).normalized()
            for across, depth in ((-.97, -.12), (-.64, .44), (0, .56), (.66, .31), (.98, -.12), (0, -.35)):
                points.append(p + cross * (across * max(radius, .00035)) + rise * (depth * max(radius, .00035)))
        polygons = [tuple(reversed(poly)) for poly in connect(len(spine), 6)]
        polygons += [tuple(range(6)), tuple(reversed(range(len(points)-6, len(points))))]
        def weight(_i, p):
            pull = .86 * blend(p.y, .062, .123) if name.startswith(('Upper knot', 'Low knot', 'Knot split', 'Gathered')) else 0
            return {'head': 1 - pull, 'follow_hair': pull}
        lock = tailor.part('Q3 | ' + name, points, polygons, weight, paint)
        lock['q3_region'] = 'hair'


def dye(base, grain=.028):
    def color(i, p):
        drift = sin(p.x * 23 + 12*p.z + 5*p.y) * grain
        return tuple(c + drift for c in base)
    return color


def costume(tailor):
    remove_active(['Q2 | '+name for name in (
        'Jacket back', 'Jacket left overlap', 'Jacket right underlap',
        'Compression of waist sash', 'Russet binding', 'Upper sash return', 'Quiver harness re-cut',
        'Cut over-sleeve l', 'Cut over-sleeve r', 'Gathered linen sleeve l',
        'Gathered linen sleeve r', 'Left wrap', 'Right wrap', 'Linen underlap',
        'Rear linen gore', 'Split back left', 'Split back right'
    )] + ['P1 | '+name for name in ('inner return', 'crossed lapel', 'Recessed neckline lining',
                                     'Hanging sash fold')])
    coat(tailor)
    sleeves(tailor)
    drape(tailor)
    waist(tailor)
    charm()


def coat(tailor):
    olive = (.273,.284,.246)
    levels = [
        # Front height, shoulder/back height, half-width, half-depth, center y.
        (1.012,1.012,.133,.098,.008), (1.069,1.069,.136,.103,.009),
        (1.136,1.139,.148,.117,.010), (1.214,1.214,.161,.127,.014),
        (1.278,1.291,.177,.129,.012), (1.327,1.376,.174,.115,.011),
        (1.340,1.398,.126,.095,.006), (1.353,1.434,.085,.079,-.002),
        (1.362,1.454,.057,.058,-.009),
    ]
    def shape(row, u):
        front_z, side_z, width, depth, center = row
        a = u*2*pi
        side = (1-cos(a))*.5
        broad = .90 + .10 * abs(sin(a))
        drag = .004 * sin(5*a + front_z*11)*blend(side_z, 1.059, 1.29)
        return (width*sin(a), center - (depth*broad + drag)*cos(a),
                mix(front_z, side_z, side**.57))
    shell = tailor.rings('Q3 | Joined shoulder and wrap shell', levels, 20, True, shape, upper, dye(olive))

    shell_surface = BVHTree.FromPolygons(
        [v.co for v in shell.data.vertices], [f.vertices for f in shell.data.polygons])

    # The neckline is faced by two continuous strips. Bending the shoulder
    # shares the coat's skin field, so neither side opens a skin triangle.
    collar = [
        # x, y, z, width. The cross-over runs from neck to opposite hip.
        (.008,.047,1.473,.022), (.044,.031,1.475,.028), (.056,-.004,1.466,.036),
        (.055,-.043,1.448,.042), (.038,-.079,1.406,.045), (.008,-.105,1.351,.046),
        (-.023,-.116,1.298,.045), (-.052,-.119,1.228,.041), (-.077,-.110,1.151,.038),
        (-.105,-.100,1.073,.028),
    ]
    for sign, name in ((1, 'Ivory overlap from neck to waist'), (-1, 'Ivory underlap')):
        cut = collar if sign > 0 else collar[:7]
        anchors = [Vector((sign*x, y + (.003 if sign < 0 else -.004), z)) for x,y,z,_w in cut]
        rows = []
        for i, (anchor, (_, _, _, width)) in enumerate(zip(anchors, cut)):
            tangent = (anchors[min(len(anchors)-1, i+1)] - anchors[max(0, i-1)]).normalized()
            depth = anchor.y - .013 if anchor.y >= -.043 else min(-.102, anchor.y-.039)
            exterior = Vector((sign*.056, depth, max(0, anchor.z-1.32)*.52)).normalized()
            outward = exterior.cross(tangent).normalized()
            if outward.x * sign < 0:
                outward.negate()
            rows.append((anchor, outward, exterior, width * (.79 if sign < 0 else 1)))
        def facing(row, t):
            p, outward, normal, width = row
            point = p + outward * (t*width) + normal * (.006 * sin(pi*t) + .003)
            if point.y < -.043:
                hit, _, _, _ = shell_surface.ray_cast(
                    Vector((point.x, -.4, point.z)), Vector((0, 1, 0)), 1)
                if hit is not None:
                    allowance = .007 if sign > 0 else .004
                    point.y = min(point.y, hit.y - allowance - .004*sin(pi*t))
            return point
        def colors(i, p):
            return dye((.680,.612,.504) if sign > 0 else (.583,.527,.440), .022)(i,p)
        facing_mesh = tailor.rings('Q3 | '+name, rows, 5, False, facing, upper, colors)
        if facing_mesh.data.polygons[12].normal.y > 0:
            for poly in facing_mesh.data.polygons:
                poly.flip()
    harness(tailor, shell_surface)
    shell['cut'] = 'Closed back and side shoulder; variable-height neckline; faced front overlap'


def harness(tailor, shell_surface):
    # Sheet orientation governs the attachment. The chest strap rises to
    # Seolo's right, where the existing quiver hangs, and returns behind him.
    route = [
        (.107,-.045,1.058), (.068,-.089,1.134), (.024,-.128,1.213),
        (-.023,-.134,1.280), (-.064,-.117,1.342), (-.105,-.076,1.380),
        (-.130,-.034,1.409), (-.135,.004,1.422), (-.134,.038,1.422),
        (-.128,.071,1.386), (-.105,.099,1.332), (-.060,.118,1.242),
        (.008,.122,1.143), (.066,.096,1.062),
    ]
    anchors = list(map(Vector, route))
    rows = []
    for i, point in enumerate(anchors):
        tangent = (anchors[min(i+1, len(anchors)-1)] - anchors[max(i-1, 0)]).normalized()
        exterior = Vector((.10 * (1 if point.x > 0 else -1), point.y * 4,
                           .63 * blend(point.z, 1.365, 1.419))).normalized()
        cross = tangent.cross(exterior).normalized()
        rows.append((point, cross, exterior))
    def points(row, u):
        point, cross, normal = row
        p = point + cross * (.032*(u-.5)) + normal * .003 * sin(pi*u)
        if abs(point.y) > .04 and point.z < 1.39:
            sign = 1 if point.y > 0 else -1
            hit, _, _, _ = shell_surface.ray_cast(
                Vector((p.x, sign*.4, p.z)), Vector((0, -sign, 0)), 1)
            if hit is not None:
                widen = .020 if p.y < 0 and 1.16 < p.z < 1.33 else .007
                p.y = hit.y + sign*(widen + .003*sin(pi*u))
        return p
    tailor.rings('Q3 | Fitted quiver cross-strap', rows, 4, False, points, upper,
                 dye((.302,.216,.157), .017))


def sleeves(tailor):
    for side, sign in (('l',1), ('r',-1)):
        shoulder, elbow, wrist = (tailor.joint(name+'_'+side) for name in ('upperarm','lowerarm','hand'))
        for name, color, rows in (
            ('Shoulder slope and over-sleeve', (.272,.284,.242), [
                (-.52,.031,.036,-.018), (-.26,.054,.054,-.016), (.05,.070,.065,-.011),
                (.37,.079,.072,-.015), (.73,.087,.076,-.018), (.92,.086,.080,-.018),
                (.91,.080,.072,-.018)
            ]),
            ('Gathered inner cuff', (.636,.566,.462), [
                (.70,.069,.067,-.014), (.88,.078,.068,-.013), (1.06,.070,.064,-.009),
                (1.15,.060,.059,-.007), (1.25,.056,.055,-.004), (1.38,.045,.048,-.004)
            ]),
        ):
            def cut(row, u):
                t, a, b, drop = row
                center = shoulder.lerp(elbow, t) if t <= 1 else elbow.lerp(wrist, t-1)
                chord = (elbow-shoulder).lerp(wrist-elbow, .63*blend(t, .8, 1.28)).normalized()
                forward = chord.cross(Vector((0,0,sign))).normalized()
                side_axis = chord.cross(forward)
                angle = u*2*pi
                fold = 1 + .10*cos(3*angle + t*1.42) + .038*sin(4*angle+1.1)
                fold += .095 * cos(2*angle+.61) * gaussian(t, 1.10, .17)
                offset = forward*(a*cos(angle)*fold) + side_axis*(b*sin(angle)*fold)
                z_fold = .014 * max(0, -offset.z / b) * blend(t, .13, .95)
                return center + offset + Vector((0, 0, drop - z_fold))
            def weights(i, p):
                t = rows[i // 12][0]
                amount = blend(t, .76, 1.26)
                fixed = .45*(1-blend(t, -.49, .13))
                return {'clavicle_'+side: fixed, 'upperarm_'+side: (1-fixed)*(1-amount),
                        'lowerarm_'+side: (1-fixed)*amount}
            part = tailor.rings(f'Q3 | {name} {side}', rows, 12, True, cut, weights, dye(color))
            if sign < 0:
                for poly in part.data.polygons:
                    poly.flip()

        # Keep existing articulated trousers and boots. The trouser hangs with
        # more ease above the knee and then meets the bound boot abruptly.
        hip = tailor.joint('thigh_'+side)
        knee = tailor.joint('calf_'+side)
        trousers = bpy.data.objects['Q2 | Trousers with gathered knee '+side]
        for vertex in trousers.data.vertices:
            p = vertex.co
            bell = gaussian(p.z, .551, .115)
            p.x += (p.x-knee.x)*(.17*bell)
            p.y += (p.y-knee.y)*(.12*bell)
            # Tailor a closer seat and upper leg so it stays inside the wrap
            # in the bent archery stance. Leave patella and calf ease intact.
            high = blend(p.z, .674, .876)
            center = knee.lerp(hip, blend(p.z, .53, .94))
            p.x = mix(p.x, center.x, .39*high)
            p.y = mix(p.y, center.y, .32*high)


def drape(tailor):
    # The front and back are cut as separate hanging panels. Directional
    # seams and unequal hems remain visible in the wide stance and stride.
    cuts = [
        ('Offset ivory inner front', -.56,.42,.470,.551,.004,(.616,.544,.434)),
        ('Near outer spread', .28,1.51,.549,.492,.021,(.250,.274,.231)),
        ('Long opposite wrap', -1.51,-.14,.437,.609,.022,(.230,.251,.217)),
        ('Rear ivory return', 2.06,3.23,.510,.463,.001,(.552,.492,.402)),
        ('Outer rear overlap', 1.49,2.52,.515,.635,.015,(.242,.263,.217)),
        ('Long rear fold', -3.23,-1.49,.555,.458,.017,(.208,.225,.191)),
    ]
    for name, low, high, start_hem, end_hem, allowance, color in cuts:
        def panel(t, u):
            a = mix(low, high, u) + .13*t*t*(1 if low > 0 else -1)
            flare = t**.85
            crease = .014 * sin(2*pi*u) * flare + .005*cos(pi*3*u)*flare
            width = mix(.128,.283,flare) + allowance + crease + .012*gaussian(t, .39, .20)
            upper_thigh_clearance = .031 * gaussian(t, .48, .27)
            depth = mix(.096,.190,flare) + allowance + crease + upper_thigh_clearance
            y = .007 - depth*cos(a) - .011*t*t
            return width*sin(a), y, mix(1.047, mix(start_hem,end_hem,u) - .014*sin(pi*u),t)
        def weights(_i,p):
            t = .96*blend(1.047-p.z, .032, .306)
            bias = .031 if low > 0 else -.031
            toward_left = blend(p.x + bias, -.062, .062)
            follow = .41 * blend(1.047-p.z, .15, .50)
            return {'pelvis': 1-t, 'thigh_l': t*toward_left*(1-follow),
                    'thigh_r': t*(1-toward_left)*(1-follow),
                    'follow_hem_l': t*toward_left*follow, 'follow_hem_r': t*(1-toward_left)*follow}
        tailor.rings('Q3 | '+name, [1,.84,.62,.43,.24,.11,0], 7, False, panel, weights, dye(color))


def waist(tailor):
    for name, tint, rows in (
        ('Compressing cloth girdle', (.184,.136,.107),
         [(1.019,.142,.113),(1.041,.143,.116),(1.078,.142,.112),(1.098,.140,.111)]),
        ('Lower wine binding', (.332,.173,.131),
         [(1.031,.146,.115),(1.044,.148,.118),(1.054,.147,.117)]),
        ('Upper wine binding', (.283,.145,.123),
         [(1.064,.145,.113),(1.078,.146,.116),(1.086,.145,.114)]),
    ):
        def ring(row, u):
            z,w,d = row
            return w*sin(2*pi*u), .007-d*cos(2*pi*u), z + .008*sin(2*pi*u-.42)
        tailor.rings('Q3 | '+name, rows, 16, True, ring, upper, dye(tint,.018))
    ribbon = [(.103,-.109,1.059,.038), (.124,-.138,1.007,.038), (.131,-.179,.940,.035),
              (.148,-.191,.872,.032), (.161,-.188,.799,.029), (.174,-.178,.750,.022)]
    def cloth(row, u):
        x,y,z,w = row
        return x + (u-.5)*w, y - .008*sin(pi*u), z + .017*u
    def weights(_i, p):
        follow = .86*(1-blend(p.z,.743,1.051))
        return {'pelvis':1-follow, 'follow_tie':follow}
    tailor.rings('Q3 | Long sash tail', list(reversed(ribbon)), 5, False, cloth, weights, dye((.363,.177,.131)))


def charm():
    obj = bpy.data.objects['Sash ties and charm']
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    mesh.verts.ensure_lookup_table()
    # The two old ribbon islands are superseded by the deforming sash tail.
    # Keep the individually modelled waist charm and its original rig weights.
    bmesh.ops.delete(mesh, geom=list(mesh.verts)[:190], context='VERTS')
    mesh.to_mesh(obj.data)
    mesh.free()
    for vertex in obj.data.vertices:
        vertex.co.x += .141
        vertex.co.y -= .031
    obj.data.update()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    if args.input.resolve() == args.output.resolve():
        parser.error('Use a separate output blend')
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    scene = bpy.context.scene
    rig = next(obj for obj in scene.objects if obj.type == 'ARMATURE')
    tailor = Tailor(rig, bpy.data.materials['Party • cloth, skin and wood'])
    hair(tailor, face(tailor))
    costume(tailor)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()))


if __name__ == '__main__':
    main()
