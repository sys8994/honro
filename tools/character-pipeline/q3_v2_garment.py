"""Fit Seolo's Q3 garment against the fixed front and rear concept views.

Apply a named pattern to the active R20 or R20-derived scene. Leave the
armature, actions, sockets, hands and footwear in their existing state.
"""

import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from q2_shape_seolo import Tailor, blend, gaussian, mix
from q3_shape_seolo import dye, remove_active


PANELS = (
    'Offset ivory inner front', 'Near outer spread', 'Long opposite wrap',
    'Rear ivory return', 'Outer rear overlap', 'Long rear fold',
)

SHELL = (
    'Joined shoulder and wrap shell', 'Ivory overlap from neck to waist',
    'Ivory underlap', 'Fitted quiver cross-strap', 'Deep inner throat fold',
)

BANDS = ('Compressing cloth girdle', 'Lower wine binding', 'Upper wine binding')


def piece(name):
    return bpy.context.scene.objects['Q3 | ' + name]


def waist_lift(depth):
    return mix(.039, .077, blend(-depth, -.105, .105))


def raise_waist():
    for name in SHELL:
        mesh = piece(name).data
        for vertex in mesh.vertices:
            point = vertex.co
            point.z += waist_lift(point.y) * (1 - blend(point.z, 1.07, 1.34))
        mesh.update()

    for name in BANDS:
        mesh = piece(name).data
        for vertex in mesh.vertices:
            point = vertex.co
            point.z += waist_lift(point.y) + .38 * (point.z - 1.062)
            point.x *= .982
        mesh.update()

    tail = piece('Long sash tail').data
    for vertex in tail.vertices:
        point = vertex.co
        point.z += .086 * blend(point.z, .76, 1.06)
        point.x += .012 * (1 - blend(point.z, .80, 1.03))
    tail.update()

    # The charm contact is rig-owned. Raise its painted suspension cord
    # without changing the wooden tag, the charm socket, or its skin weights.
    charm = bpy.context.scene.objects['Sash ties and charm'].data
    for vertex in charm.vertices:
        point = vertex.co
        point.z += .060 * blend(point.z, .966, 1.051)
    charm.update()


def sleeve_fit(tailor):
    for side, sign in (('l', 1), ('r', -1)):
        shoulder = tailor.joint('upperarm_' + side)
        elbow = tailor.joint('lowerarm_' + side)
        wrist = tailor.joint('hand_' + side)
        for name in ('Shoulder slope and over-sleeve', 'Gathered inner cuff'):
            mesh = piece(name + ' ' + side).data
            outer = name.startswith('Shoulder')
            rows = (-.679, -.40, .05, .37, .73, .92, .91) if outer else (
                .70, .88, 1.06, 1.15, 1.25, 1.38, 1.405)
            for vertex in mesh.vertices:
                point = vertex.co
                t = rows[vertex.index // 12]
                center = shoulder.lerp(elbow, t) if t <= 1 else elbow.lerp(wrist, t - 1)
                exposed = blend(t, -.15, .58)
                point.y = mix(point.y, center.y, (.10 if outer else .14) * exposed)
                point.x -= .016 * sign * exposed * blend(sign * (point.x - center.x), -.010, .050)
                if outer:
                    outside = blend(sign * (point.x - center.x), -.036, .050)
                    point.z += .032 * exposed * outside
            mesh.update()


def trousers_fit(tailor, cut):
    for side in ('l', 'r'):
        knee = tailor.joint('calf_' + side)
        hip = tailor.joint('thigh_' + side)
        obj = bpy.context.scene.objects['Q2 | Trousers with gathered knee ' + side]
        for vertex in obj.data.vertices:
            point = vertex.co
            center = knee.lerp(hip, blend(point.z, .53, .94))
            ease = gaussian(point.z, .505, .106) * blend(point.z, .31, .41)
            dx = point.x - center.x
            dy = point.y - center.y
            point.x += dx * (.24 if cut else .19) * ease
            point.y += dy * (.05 if cut else .09) * ease
            if cut:
                # Press a single low knee break into each outer trouser
                # leg, while leaving the tucked-in final ring in place.
                facing = blend(abs(dx), .036, .081)
                point.z -= .021 * ease * facing
        obj.data.update()


def panel_fit():
    for name in PANELS:
        mesh = piece(name).data
        for vertex in mesh.vertices:
            point = vertex.co
            u = vertex.index % 7 / 6
            hang = 1 - blend(point.z, .49, 1.047)
            point.z += waist_lift(point.y) * (1 - hang)
            if name == 'Rear ivory return':
                point.x -= hang * (.014 + .060 * u)
            if name == 'Offset ivory inner front':
                point.x -= .035 * hang
                point.y += .026 * hang
                point.z += .036 * hang * (1 - u)
            if name == 'Near outer spread':
                point.x -= .026 * hang * (1 - u)
                point.z -= .060 * hang * (1 - u)
            if name == 'Long opposite wrap':
                point.z += .050 * hang
            if name == 'Long rear fold':
                point.z += .041 * hang * (1 - u)
        mesh.update()


def sleeves_recut(tailor):
    remove_active([f'Q3 | {name} {side}' for side in 'lr' for name in
                   ('Shoulder slope and over-sleeve', 'Gathered inner cuff')])
    for side, sign in (('l', 1), ('r', -1)):
        shoulder, elbow, wrist = (
            tailor.joint(bone + '_' + side) for bone in ('upperarm', 'lowerarm', 'hand'))
        patterns = (
            ('Shoulder slope and over-sleeve', (.266, .278, .237), (
                (-.679,.024,.027,-.047), (-.40,.046,.049,-.027), (.05,.071,.071,-.006),
                (.34,.076,.072,-.006), (.67,.077,.069,-.013), (.90,.083,.073,-.014),
                (.904,.078,.066,-.015))),
            ('Gathered inner cuff', (.631, .564, .472), (
                (.74,.061,.052,-.012), (.89,.061,.055,-.011), (1.04,.066,.058,-.006),
                (1.15,.063,.053,-.004), (1.25,.051,.047,-.004), (1.35,.048,.045,-.004),
                (1.405,.037,.042,-.004))),
        )
        for name, color, rows in patterns:
            outer = name.startswith('Shoulder')

            def cut(row, u):
                t, a, b, drop = row
                center = shoulder.lerp(elbow, t) if t <= 1 else elbow.lerp(wrist, t - 1)
                chord = (elbow - shoulder).lerp(wrist - elbow, .63 * blend(t, .8, 1.28)).normalized()
                forward = chord.cross(Vector((0, 0, sign))).normalized()
                transverse = chord.cross(forward)
                angle = u * 2 * pi
                if outer:
                    # Three broad cut planes and a single biased edge.
                    spread = blend(t, -.23, .72)
                    fold = 1 + spread * (.105 * cos(3 * angle - .46) + .033 * cos(2 * angle + .6))
                    offset = forward * (a * cos(angle) * fold) + transverse * (b * sin(angle) * fold)
                    lip = .015 * blend(t, .36, .90) * sin(angle + .8)
                    crown = .017 * gaussian(t, .13, .31) * blend(offset.z, .010, .065)
                    return center + offset + chord * lip + Vector((0, 0, drop + crown))
                fold = 1 + .12 * cos(4 * angle - t * 2.7) * gaussian(t, 1.09, .26)
                offset = forward * (a * cos(angle) * fold) + transverse * (b * sin(angle) * fold)
                return center + offset + Vector((0, 0, drop))

            def weights(i, _point):
                t = rows[i // 12][0]
                lower = blend(t, .76, 1.26)
                fixed = .45 * (1 - blend(t, -.49, .13))
                return {'clavicle_' + side: fixed, 'upperarm_' + side: (1 - fixed) * (1 - lower),
                        'lowerarm_' + side: (1 - fixed) * lower}

            tailor.rings(f'Q3 | {name} {side}', rows, 12, True, cut, weights, dye(color, .019))


def panels_recut(tailor):
    remove_active(['Q3 | ' + name for name in PANELS])
    # Each cut has separate waist and expanded hem angles, with hem
    # intersections entered in meridional order around the garment.
    cuts = (
        (PANELS[0], (-.38,.21), (-.62,.14), (.461,.492,.506), .005, (.624,.557,.464)),
        (PANELS[1], (.09,1.37), (-.04,1.63), (.499,.539,.472), .019, (.249,.279,.235)),
        (PANELS[2], (-1.52,-.22), (-1.74,-.42), (.416,.534,.579), .018, (.227,.252,.218)),
        (PANELS[3], (2.96,3.42), (3.01,3.76), (.467,.451,.450), .003, (.552,.496,.414)),
        (PANELS[4], (1.38,2.98), (1.54,3.04), (.455,.474,.515), .014, (.253,.263,.215)),
        (PANELS[5], (-3.14,-1.46), (-2.92,-1.68), (.568,.564,.537), .022, (.216,.234,.196)),
    )

    for name, waist, hem, heights, allowance, color in cuts:
        def cut(t, u):
            start = mix(*waist, u)
            end = mix(*hem, u)
            angle = mix(start, end, t)
            edge = mix(heights[0], heights[1], 2 * u) if u < .5 else mix(heights[1], heights[2], 2 * u - 1)
            # A narrow fold break ends before the lower edge. Thigh ease
            # stays in the mid-span, where the lifted knee approaches cloth.
            crease = .008 * (1 - abs(2 * u - 1)) * sin(pi * t)
            clearance = .033 * gaussian(abs(angle), 1.43, .40) * gaussian(t, .47, .26)
            width = mix(.128, .276, t**.82) + allowance + crease + clearance
            depth = mix(.097, .192, t**.82) + allowance + crease + .047 * gaussian(t, .50, .25)
            depth *= 1 - .03 * cos(2 * angle) * t
            y = .007 - depth * cos(angle) - .007 * t*t
            waist_z = 1.047 + waist_lift(y)
            front = 1 - blend(abs(angle), .67, 1.19)
            skew = -.048 * front * blend(t, .09, .60)
            return width * sin(angle) + skew, y, mix(waist_z, edge, t)

        def weights(_i, point):
            height_below_sash = 1.047 + waist_lift(point.y) - point.z
            limb = .96 * blend(height_below_sash, .032, .306)
            follow = .41 * blend(height_below_sash, .15, .50)
            left = blend(point.x + (.031 if waist[0] > 0 else -.031), -.062, .062)
            return {'pelvis': 1 - limb, 'thigh_l': limb * left * (1 - follow),
                    'thigh_r': limb * (1 - left) * (1 - follow),
                    'follow_hem_l': limb * left * follow, 'follow_hem_r': limb * (1 - left) * follow}

        tailor.rings('Q3 | ' + name, (1, .82, .62, .42, .22, .08, 0),
                     7, False, cut, weights, dye(color, .018))


def apply_garment(hypothesis):
    if hypothesis not in ('fit', 'recut'):
        raise ValueError(f'Unknown garment hypothesis {hypothesis!r}')
    scene = bpy.context.scene
    rig = next(obj for obj in scene.objects if obj.type == 'ARMATURE')
    tailor = Tailor(rig, bpy.data.materials['Party • cloth, skin and wood'])
    raise_waist()
    trousers_fit(tailor, hypothesis == 'recut')
    if hypothesis == 'fit':
        sleeve_fit(tailor)
        panel_fit()
    else:
        sleeves_recut(tailor)
        panels_recut(tailor)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--hypothesis', choices=('fit', 'recut'), required=True)
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    if args.input.resolve() == args.output.resolve():
        parser.error('Use a separate output blend')
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    apply_garment(args.hypothesis)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()))


if __name__ == '__main__':
    main()
