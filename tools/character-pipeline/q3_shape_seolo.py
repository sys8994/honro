"""Rebuild Seolo's visible shape from the approved portrait and model sheet.

Run in Blender 4.3 using the P1 editable source. Pattern and portrait landmarks
are in metres on the existing bind space. Equipment and actions stay on that rig.
"""

import argparse
from math import cos, pi, sin, sqrt
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pattern_mesh import section_faces
from q2_shape_seolo import Tailor, blend, gaussian, head, mix, upper


def remove_active(names):
    for name in names:
        obj = bpy.context.scene.objects.get(name)
        if obj:
            bpy.data.objects.remove(obj, do_unlink=True)
        guide = bpy.data.objects.get(name + ' | guide')
        if guide:
            bpy.data.objects.remove(guide, do_unlink=True)


def fit_anatomical_head(tailor):
    # Use the CC0 full head from the hidden fitting scene, before P1's
    # cut, and refit the anatomical planes in their own topology.
    window = bpy.context.window
    runtime = window.scene
    window.scene = bpy.data.scenes['Q2 | Fitted MPFB anatomy']
    study = bpy.data.objects['MPFB | Seolo authoring body']
    evaluated = study.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = evaluated.to_mesh()
    top = max(v.co.z for v in mesh.vertices)
    scale = (1.720 - .018) / top
    points = [v.co.copy() for v in mesh.vertices]
    polygons = [tuple(p.vertices) for p in mesh.polygons]
    evaluated.to_mesh_clear()
    window.scene = runtime

    for p in points:
        p *= scale
        p.z += .018
        x,y,z = p
        head_weight = blend(z, 1.414, 1.480)
        upper_fit = .017 - .0138*(1-blend(z,1.496,1.562))
        p.z += upper_fit * head_weight * (1-blend(z, 1.487, 1.720))
        lower = gaussian(z, 1.493, .045)
        temple = gaussian(z, 1.609, .026)
        cheek = gaussian(z, 1.552, .026)*gaussian(abs(x),.050,.020)
        front = blend(-y,.031,.092)
        p.x *= 1 - .049*head_weight + .022*lower + .042*cheek
        p.y *= 1 - .145*head_weight + .016*front*temple
        p.y -= .006*cheek*front + .004*lower*gaussian(abs(x),.051,.020)*front
        p.y -= .0038*gaussian(z,1.589,.030)*gaussian(x,0,.015)*front
        p.y += .007*gaussian(z,1.532,.023)*front
        taper = 1-blend(z, 1.408, 1.475)
        p.y = mix(p.y, -.006, .73*taper)
        p.x *= 1 - .54*taper
        corner = gaussian(abs(x),.050,.017)*gaussian(y,-.053,.038)*gaussian(z,1.515,.022)
        p.z -= .004*corner
        p.y += .002*corner
        lid = blend(abs(p.x), .016,.026)*(1-blend(abs(p.x),.039,.052))
        lid *= blend(-p.y,.110,.119)*gaussian(p.z,1.616,.014)
        p.z += .44*lid*(p.z-1.616)
        bridge = gaussian(z,1.598,.036)*gaussian(x,0,.012)*front
        p.y -= .0047*bridge
        lip = gaussian(p.z,1.542,.009)*(1-blend(abs(p.x),.016,.027))*blend(-p.y,.095,.117)
        p.z = mix(p.z,1.542 + .53*(p.z-1.542),lip)

    islands = [f for f in polygons if all(points[i].z >= 1.343 and abs(points[i].x)<.110 for i in f)]
    ids = sorted({i for f in islands for i in f})
    bind = {i:n for n,i in enumerate(ids)}
    form = [points[i] for i in ids]
    polygons = [tuple(bind[i] for i in f) for f in islands]
    def weights(_i,p):
        turn = blend(p.z,1.467,1.525)
        neck = blend(p.z,1.374,1.463)
        return {'head':turn, 'neck_01':(1-turn)*neck, 'spine_03':(1-turn)*(1-neck)}
    def skin(_i,p):
        x,y,z=p
        cheek = gaussian(z,1.577,.025)*gaussian(abs(x),.049,.019)*blend(-y,.035,.105)
        brow = gaussian(z,1.620,.013)*gaussian(abs(x),.037,.043)*blend(-y,.045,.109)
        jaw = gaussian(z,1.510,.031)*gaussian(abs(x),.051,.024)
        neck = (1-blend(z,1.424,1.512))*blend(y,-.083,-.025)
        v = .057*cheek-.047*brow-.022*jaw-.075*neck
        return (.758+v, .603+.90*v, .484+.78*v)
    obj = tailor.part('Q3 | Refit anatomical head', form, polygons, weights, skin)
    obj['q3_region']='face'
    reduce = obj.modifiers.new('Keep principal portrait planes','DECIMATE')
    reduce.ratio = .171
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_move_up(modifier=reduce.name)
    bpy.ops.object.modifier_apply(modifier=reduce.name)
    reduced = obj.data
    bvh = BVHTree.FromPolygons([v.co for v in reduced.vertices], [f.vertices for f in reduced.polygons])
    for side in (1,-1):
        fit_eye(tailor, bvh, side)
    close_lips(tailor)
    return bvh


def close_lips(tailor):
    # A narrow attached surface closes the tiny corners exposed by reduction
    # of the source mouth interior. The darker edge is the resting lip seam.
    outline = [
        (-.021,1.5405,-.1177), (-.015,1.5417,-.1218), (-.008,1.5423,-.1244),
        (0,1.5419,-.1250), (.008,1.5423,-.1244), (.015,1.5417,-.1218), (.021,1.5405,-.1177),
    ]
    points = [(x, y + depth, z + height*blend(.024-abs(x),.001,.013))
              for x,z,y in outline for depth,height in ((.0016,-.0024),(0,0),(.0013,.0022))]
    paint = [(.666,.489,.389),(.448,.312,.253),(.650,.462,.367)]
    tailor.part('Q3 | Resting lip seam', points, [tuple(reversed(f)) for f in section_faces(7,3,False)],
                head, lambda i,_p: paint[i%3])


def fit_eye(tailor, surface, side):
    # The eyelid opening belongs to the anatomical head. Seat a small
    # enclosed globe behind that opening so the iris follows the convex
    # surface and the skin, rather than a card, defines its outline.
    columns = (-.998,-.85,-.67,-.44,-.30,-.14,0,.15,.30,.44,.67,.85,.998)
    points = []
    for u in columns:
        cross = sqrt(1-u*u)
        for i in range(11):
            alpha = -pi/2 + pi*i/10
            points.append((side*(.0314 + .0175*u),
                           -.1079 - .0190*cross*cos(alpha) + .008*u,
                           1.6158 + .0088*cross*sin(alpha) + .0026*u))
    faces = section_faces(len(columns),11,True)
    faces += [tuple(reversed(range(11))), tuple(range(len(points)-11,len(points)))]
    if side > 0:
        faces = [tuple(reversed(f)) for f in faces]

    def color(_i,p):
        x,y,z = p
        iris = sqrt(((side*x-.0300)/.0058)**2 + ((z-1.6161)/.0062)**2)
        ring = blend(iris, .31,.99)
        pupil = (.117,.093,.068)
        brown = (.368,.271,.183)
        sclera = (.666,.615,.503)
        base = tuple(mix(a,b,ring) for a,b in zip(pupil,brown))
        weight = blend(iris,.88,1.22)
        return tuple(mix(a,b,weight) for a,b in zip(base,sclera))

    eye = tailor.part(f'Q3 | Orbital globe with iris {side:+}', points, faces, head, color)
    eye.data.update()
    sample = min(eye.data.polygons, key=lambda poly: abs(poly.center.x-side*.0314)+abs(poly.center.z-1.616)+abs(poly.center.y+.127))
    if sample.normal.y > 0:
        for poly in eye.data.polygons:
            poly.flip()
    brow = []
    for x,z,w in (
        (.015,1.625,.0014), (.023,1.627,.0045), (.032,1.631,.0056),
        (.042,1.635,.0056), (.053,1.636,.0041), (.060,1.634,.0025), (.065,1.631,.0008),
    ):
        brow.extend(projected(surface,side*x,z+off*w,.0014) for off in (-.50,.50))
    faces = section_faces(7,2,False)
    if side > 0:
        faces = [tuple(reversed(f)) for f in faces]
    tailor.part(f'Q3 | Gathered brow {side:+}', brow, faces, head,
                lambda _i,_p: (.180,.135,.108))


def projected(surface, x, z, lift):
    hit, _, _, _ = surface.ray_cast(Vector((x, -.5, z)), Vector((0, 1, 0)), 1)
    if hit is None:
        raise ValueError(f'Missing face surface for mark at x={x:.4f}, z={z:.4f}')
    return (x, hit.y - lift, z)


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
        light = .039 * cos(5*path) * blend(p.z, 1.61, 1.695)
        return tuple(c + light for c in paint(i, p))
    center = Vector((0, -.021, 1.603))
    def crown(row, col):
        azimuth = 2*pi*col
        # Lower side at the origin of the sweep; a clear open temple by the ear.
        section = (1 + cos(azimuth))*.5
        boundary = mix(2.03, .97, section**1.43) + .110*sin(azimuth+.25)*section
        nape = gaussian(azimuth, 2.23, .36) - .71*gaussian(azimuth, 4.28, .32)
        boundary += .177*nape
        angle = mix(.025, boundary, row)
        ridge = .0057*cos(5*azimuth + 3.75*row) * blend(row, .13, .80)
        sweep = azimuth + .55*(1-row)**1.3
        direction = Vector((sin(angle)*sin(sweep), -sin(angle)*cos(sweep), cos(angle)))
        hit, _, _, distance = skin_surface.ray_cast(center, direction, .25)
        if hit is None:
            raise ValueError(f'Missing crown near {azimuth:.2f}, {angle:.2f}')
        volume = .005 + .012 * (1-blend(row, .22, .98))
        return center + direction*(distance + volume + ridge)
    cap = tailor.rings('Q3 | Directional crown', [i/8 for i in range(9)], 28, True, crown, head, cap_paint)
    cap['q3_region'] = 'hair'
    cap_surface = BVHTree.FromPolygons(
        [v.co for v in cap.data.vertices], [f.vertices for f in cap.data.polygons])

    knot_sections = [
        (.021, .009, 1.706, .021, .016),
        (.037,-.003, 1.724, .032, .023),
        (.055,-.014, 1.738, .037, .025),
        (.073,-.023, 1.738, .030, .019),
        (.085,-.030, 1.726, .016, .012),
    ]
    def knot_volume(row, t):
        y,x,z,w,h = row
        angle = 2*pi*t
        return (x+w*sin(angle), y, z+h*cos(angle))
    def knot_follow(_i,p):
        tail = .82*blend(p.y,.057,.107)
        return {'head':1-tail,'follow_hair':tail}
    volume = tailor.rings('Q3 | Integrated knotted mass', knot_sections, 10, True,
                          knot_volume, knot_follow, paint)
    if volume.data.polygons[0].normal.z < 0:
        for poly in volume.data.polygons:
            poly.flip()
    volume['q3_region']='hair'

    # Each strip has a broad curved outer plane and a shallow inner return.
    # Lock guides run backwards from the root toward the tapered tips.
    locks = [
        ('Swept fringe', [(.043,-.034,1.705), (.020,-.077,1.716), (-.025,-.113,1.703),
                         (-.054,-.129,1.680), (-.077,-.123,1.650), (-.084,-.103,1.623),
                         (-.073,-.090,1.594)], [.017,.023,.019,.015,.012,.007,0]),
        ('Fringe underfold', [(.037,-.068,1.708), (.005,-.106,1.697), (-.035,-.122,1.681),
                             (-.059,-.125,1.658), (-.066,-.116,1.633)], [.012,.014,.012,.009,0]),
        ('Long opposite lock', [(.040,-.039,1.708), (.061,-.077,1.690), (.075,-.095,1.656),
                                (.077,-.105,1.619), (.063,-.114,1.575)], [.013,.017,.014,.007,0]),
        ('Upper knot fold', [(-.005,.033,1.723), (-.022,.056,1.751), (-.035,.071,1.751),
                            (-.048,.094,1.738), (-.056,.101,1.715)], [.014,.023,.018,.012,0]),
        ('Low knot fold', [(-.003,.032,1.726), (-.012,.062,1.742), (-.024,.087,1.726),
                          (-.037,.104,1.701)], [.017,.021,.014,0]),
        ('Knot split tip', [(-.016,.046,1.750), (-.030,.070,1.753), (-.047,.087,1.735),
                           (-.061,.099,1.712)], [.013,.014,.009,0]),
    ]
    for name, spine, width in locks:
        points = []
        tied = 'knot' in name.lower()
        for i, (sample, radius) in enumerate(zip(spine, width)):
            p = Vector(sample)
            tangent = (Vector(spine[min(len(spine)-1, i+1)]) - Vector(spine[max(0, i-1)])).normalized()
            surface = (p - center).normalized()
            cross = tangent.cross(surface).normalized()
            rise = cross.cross(tangent).normalized()
            for across, depth in ((-.97, -.12), (-.64, .44), (0, .56), (.66, .31), (.98, -.12), (0, -.35)):
                v = p + cross * (across * max(radius, .00035)) + rise * (depth * max(radius, .00035))
                if not tied and i < 3:
                    ray = v - center
                    _, _, _, base = cap_surface.ray_cast(center, ray.normalized(), .25)
                    if base is not None:
                        hold = (1, .76, .36)[i]
                        seat = min(ray.length, base + (-.0025, .0015, .0040)[i])
                        v = center + ray.normalized()*mix(ray.length,seat,hold)
                points.append(v)
        polygons = [tuple(reversed(poly)) for poly in section_faces(len(spine), 6, True)]
        polygons += [tuple(range(6)), tuple(reversed(range(len(points)-6, len(points))))]
        def weight(_i, p):
            pull = .86 * blend(p.y, .062, .123) if name.startswith(('Upper knot', 'Low knot', 'Knot split')) else 0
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
        (.008,.029,1.461,.018), (.044,.025,1.463,.023), (.053,-.006,1.463,.032),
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
    insert = [(-.075,-.068,1.409), (0,-.060,1.375), (.075,-.068,1.409),
              (-.080,-.104,1.329), (0,-.099,1.325), (.080,-.104,1.329)]
    tailor.part('Q3 | Deep inner throat fold', insert,
                [(0,3,1),(1,3,4),(1,4,5),(1,5,2)], upper, dye((.228,.239,.205),.010))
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
                (-.679,.024,.027,-.047), (-.40,.046,.049,-.027), (.05,.070,.065,-.011),
                (.37,.079,.072,-.015), (.73,.087,.076,-.018), (.92,.086,.080,-.018),
                (.91,.080,.072,-.018)
            ]),
            ('Gathered inner cuff', (.636,.566,.462), [
                (.70,.069,.067,-.014), (.88,.078,.068,-.013), (1.06,.070,.064,-.009),
                (1.15,.060,.059,-.007), (1.25,.056,.055,-.004), (1.38,.047,.051,-.004), (1.405,.038,.044,-.004)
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
            tailor.rings(f'Q3 | {name} {side}', rows, 12, True, cut, weights, dye(color))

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
    if len(obj.data.vertices) != 285:
        raise ValueError('Expected the three P1 sash and charm islands')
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
    remove_active(['Q2 | Formed face and neck'] + [
        f'Q2 | {name} {side}' for name in ('Quiet eye line', 'Directional brow') for side in 'LR'
    ])
    hair(tailor, fit_anatomical_head(tailor))
    costume(tailor)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()))


if __name__ == '__main__':
    main()
