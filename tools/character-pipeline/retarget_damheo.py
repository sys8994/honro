"""Finish Damheo's recovered robe rig and bake grounded CC0/body and prop motions."""

import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from mathutils.kdtree import KDTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from beauty_graft import cut, seat_scalp
from face_fit_v3_blender import mesh_points, poly_faces, surface
from face_fit_v4_blender import vertex_colors
from q2_shape_seolo import Tailor, head
from retarget_hwigyeom import retarget, solve_arm
from retarget_seolo import (
    UAL1_MAP, UAL2_MAP, Skeleton, air_clips, bake_action, blended_pose,
    gait, motion_matrix, ramp, source_adapter, start_clip, stop_clip, turn_clip,
)
from rig_sampling import set_frame

Z = Vector((0, 0, 1))
X = Vector((1, 0, 0))
IDENTITY = Matrix.Identity(4)
STAFF_FOOT = Vector((-.024, .034, -.9354))
PROP_BONES = {
    'StaffGrip': ('Held', (0, 0, 0)),
    'StaffFoot': ('Held', STAFF_FOOT),
    'StaffFork': ('Held', (.096, .003, .490)),
    'PalmCast': ('hand_r', (-.488, -.245, 1.004)),
    'Gourd': ('Root', (-.147, -.132, .896)),
    'GourdMouth': ('Gourd', (-.147, -.132, .902)),
    'Totem': ('hand_r', (-.501, -.248, .997)),
    'TotemRelease': ('Totem', (-.501, -.248, .997)),
}


def paint_material(name='Damheo | cloth, skin and wood'):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    shader = nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = .86
    colors = nodes.new('ShaderNodeVertexColor')
    colors.layer_name = 'Color'
    mat.node_tree.links.new(colors.outputs['Color'], shader.inputs['Base Color'])
    return mat


def color_piece(obj, mat):
    choices = [tuple(slot.diffuse_color[:3]) for slot in obj.data.materials]
    palette = {
        'shell': (.235, .229, .218), 'side': (.295, .282, .255),
        'inner': (.61, .564, .493), 'lower': (.228, .216, .194),
        'belt': (.325, .229, .151), 'shoe': (.205, .181, .151),
        'hair': (.285, .278, .266), 'grey': (.41, .404, .386),
        'skin': (.64, .462, .349), 'wood': (.38, .262, .165),
    }
    for i, slot in enumerate(obj.data.materials):
        key = slot.name.split(' | ')[-1]
        choices[i] = palette.get(key, choices[i])
        if obj.name == 'Robe | underlap':
            choices[i] = palette['shell']
        if obj.name.startswith('Robe | under sleeve'):
            choices[i] = (.67, .617, .538)
        if obj.name == 'Robe | panel 1':
            choices[i] = (.46,.426,.366)
    layer = obj.data.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
    for poly in obj.data.polygons:
        for i in poly.loop_indices:
            position = obj.data.vertices[obj.data.loops[i].vertex_index].co
            tone = .99 + .055 * sin(35 * position.x + 16 * position.z)
            layer.data[i].color_srgb = (*[max(0, min(c * tone, 1)) for c in choices[poly.material_index]], 1)
    obj.data.materials.clear()
    obj.data.materials.append(mat)


def edit_face(prior, rig, mat):
    """Fit the mature donor at eye level and graft it to the skinned original neck."""
    old = bpy.data.objects['Skin | face throat hands']
    cap = bpy.data.objects['Groom | fitted scalp']
    points = mesh_points(old)
    old_faces = poly_faces(old)
    old_surface = surface(points, old_faces)
    scalp = surface(mesh_points(cap), poly_faces(cap))
    with bpy.data.libraries.load(str(prior)) as (source, dest):
        dest.objects = [name for name in source.objects if
                        name.startswith(('Beauty | neutral head', 'Face Fit | eye ', 'Face Fit | eyebrow'))]
    donor = next(o for o in dest.objects if o.name.startswith('Beauty'))
    prior_key = donor.data.shape_keys.key_blocks['Aesthetic Prior']
    center = np.array((0, -.105, 1.610))
    pivot = np.array((0, -.103, 1.553))
    scale = np.array((.925, .84, 1.045))

    def fit(coordinates):
        return (coordinates - center) * scale + pivot

    facial = fit(np.array([v.co for v in prior_key.data]))
    facial = seat_scalp(facial, pivot, old_surface, scalp)
    # Keep the donor neck continuous into the collar. The old visible skin
    # islands below the cut are the hands and reuse their original weights.
    keep, faces = cut(facial, poly_faces(donor), 1.396, True)
    hands, hand_faces = cut(points, old_faces, 1.20, False)
    mesh = surface(keep, faces)
    lookup = KDTree(len(points))
    for i, p in enumerate(points):
        lookup.insert(p, i)
    lookup.balance()

    def hand_weights(_i, p):
        groups = old.data.vertices[lookup.find(p)[1]].groups
        return {old.vertex_groups[g.group].name: g.weight for g in groups}

    def head_weights(_i, p):
        weight = ramp(p.z, 1.407, 1.483)
        return {'neck_01': 1-weight, 'head': weight}

    local_paint = np.array((.679, .525, .418))

    def stroke(x, z, rows, feather):
        # Paint facial hair on the skin surface in the common frontal frame.
        alpha = 0
        for (x0,z0,w0),(x1,z1,w1) in zip(rows,rows[1:]):
            dx,dz = x1-x0,z1-z0
            t = max(0,min(1,((x-x0)*dx+(z-z0)*dz)/(dx*dx+dz*dz)))
            distance = ((x-x0-dx*t)**2+(z-z0-dz*t)**2)**.5
            width = w0+(w1-w0)*t
            alpha = max(alpha, 1-ramp(distance,width*.75,width+feather))
        return alpha

    def skin(_i, p):
        x,y,z = abs(p.x),p.y,p.z
        facing = ramp(-y, .065, .114)
        crease = np.exp(-((x-.034)/.026)**2-((z-1.542)/.012)**2)
        lip = np.exp(-(x/.029)**2-((z-1.493)/.007)**2)
        color = local_paint-facing*(crease*np.array((.051,.057,.055))+lip*np.array((.014,.050,.046)))
        brow=stroke(x,z,[(.014,1.568,.002),(.024,1.574,.004),(.039,1.574,.004),
                         (.052,1.570,.003),(.060,1.563,.001)],.0014)
        mustache=stroke(x,z,[(.007,1.511,.003),(.016,1.507,.005),(.029,1.502,.005),
                             (.041,1.488,.001)],.0015)
        side=stroke(x,z,[(.060,1.526,.001),(.057,1.501,.004),(.051,1.482,.004),
                         (.037,1.468,.004),(.022,1.457,.004)],.0018)
        forehead = np.exp(-((z-1.595-.003*cos(x*59))/.0018)**2-(x/.043)**2)
        color -= facing*forehead*np.array((.023,.026,.026))
        shadow = min(1, facing*brow*.93 + facing*mustache + side*ramp(-y,.010,.075))
        silver = .395 + .037*sin(277*x+165*z)
        return color*(1-shadow)+np.array((silver,silver-.030,silver-.060))*shadow

    tailor = Tailor(rig, mat)
    fitted = tailor.part('Skin | mature face and continuous neck', keep, faces, head_weights, skin)
    fitted['aesthetic_prior'] = 'male-mature'
    tailor.part('Skin | original hands', hands, hand_faces, hand_weights, lambda _i,_p: local_paint)
    for obj in dest.objects:
        if obj.name.startswith('Face Fit | eye '):
            rgb = vertex_colors(obj)
            tailor.part(obj.name + ' | mature', fit(mesh_points(obj)), poly_faces(obj), head,
                        lambda i, _p: rgb[i])
        bpy.data.objects.remove(obj, do_unlink=True)
    for obj in tuple(bpy.context.scene.objects):
        if obj == old or obj.name.startswith(('Eye fill', 'Groom | mustache', 'Groom | short chin')):
            bpy.data.objects.remove(obj, do_unlink=True)

    def ribbon(name, rows, shades, flair=0):
        # Small sculpted locks give the beard volume from oblique camera angles.
        vertices = []
        for x, z, half in rows:
            for j in range(5):
                t = (j - 2) * .5
                xx = x + half * t
                hit, _, _, _ = mesh.ray_cast(Vector((xx, -.26, z)), Vector((0, 1, 0)), .28)
                front = hit.y if hit is not None else -.105
                offset = .0008 + (1 - t*t) * flair
                vertices.append((xx, front - offset, z))
        faces = [(i*5+j, i*5+j+1, (i+1)*5+j+1, (i+1)*5+j)
                 for i in range(len(rows)-1) for j in range(4)]
        tailor.part(name, vertices, faces, head, lambda i, _p: shades[(i % 5) // 2])

    ribbon('Groom | tapered chin beard', [
        (0,1.479,.012),(0,1.470,.019),(.002,1.457,.017),
        (.003,1.446,.010),(.004,1.437,.005),(.005,1.429,.001),
    ], ((.39,.36,.32), (.53,.49,.448), (.42,.39,.35)), .006)


def original_pose(rig, action, phase):
    rig.animation_data.action = bpy.data.actions[action]
    lo, hi = rig.animation_data.action.frame_range
    set_frame(lo + phase * (hi - lo))
    return {b.name: (b.matrix.copy(), b.matrix_basis.copy()) for b in rig.pose.bones}


def add_props(rig, mat):
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    bones = rig.data.edit_bones
    for name, (parent, position) in PROP_BONES.items():
        bone = bones.new(name)
        bone.parent = bones[parent]
        bone.head = position
        bone.tail = Vector(position) + Z * .035
    bpy.ops.object.mode_set(mode='OBJECT')
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH' and obj.name.startswith('Gourd |'):
            for group in tuple(obj.vertex_groups):
                obj.vertex_groups.remove(group)
            group = obj.vertex_groups.new(name='Gourd')
            group.add(list(range(len(obj.data.vertices))), 1, 'REPLACE')
            for vertex in obj.data.vertices:
                vertex.co.x *= -1
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.mode_set(mode='EDIT')
            bpy.ops.mesh.select_all(action='SELECT')
            bpy.ops.mesh.flip_normals()
            bpy.ops.object.mode_set(mode='OBJECT')
    base = Vector(PROP_BONES['Totem'][1])
    points, faces = [], []
    rings = [(-.177,.001),(-.15,.013),(.035,.013),(.053,.008)]
    for z,radius in rings:
        points.extend(base+Vector((radius*cos(i*pi/3),radius*sin(i*pi/3),z)) for i in range(6))
    for row in range(len(rings)-1):
        for i in range(6):
            j=(i+1)%6
            faces.append((row*6+i,row*6+j,(row+1)*6+j,(row+1)*6+i))
    faces.append(tuple(reversed(range(6))))
    faces.append(tuple(range(18,24)))
    points.extend(base+Vector(delta) for delta in [(-.009,-.014,-.035),(.011,-.014,-.039),
                                                   (.011,-.014,.035),(-.008,-.014,.039)])
    faces.append(tuple(range(24,28)))
    Tailor(rig,mat).part('Totem | narrow wood and paper',points,faces,lambda _i,_p:{'Totem':1},
                         lambda i,_p:(.66,.571,.386) if i>=24 else (.44,.280,.154))


def curl_fingers(model, pose, side, amount=1):
    for digit in ('index','middle','ring','pinky'):
        for number, bend in [(1,.82),(2,1.04),(3,.75)]:
            name = f'{digit}_{number:02}_{side}'
            p = pose[name]
            # Rotate toward the palm in each local rest axis.
            distal = model.rest[name].to_quaternion().inverted() @ Vector((0,0,-1))
            axis = Vector((0,1,0)).cross(distal).normalized()
            pose[name] = motion_matrix(p.to_quaternion() @ Quaternion(axis,bend*amount),p.translation)


def author(model, old, ual, second):
    neutral = ual.sample('Idle_Loop', 0)
    neutral2 = second.sample('A_TPose', 0)
    rest = model.rest['Held'].to_quaternion()
    wrist_basis = model.idle_world['hand_l'].to_quaternion()
    grip_offset = Vector((.002, -.037, -.023))
    gourd_stow = model.rest['Gourd'].copy()
    hand_to_gourd = Vector((0, -.041, -.025))
    limb_width = {'l':(.105,-.10,0,-.05),'r':(-.14,.12,0,.02)}
    totem_scale = Matrix.Diagonal((.001,.001,.001,1))

    def staff(pose, target, angle=0, tilt=0):
        q = Quaternion((0, 1, 0), tilt) @ Quaternion(X, angle)
        # The authored target is the wood's actual lower contact, not the wrist.
        center = Vector(target) - q @ STAFF_FOOT
        orientation = Quaternion(X, angle*.70) @ Quaternion((0, 1, 0), tilt) @ wrist_basis
        solve_arm(model, pose, 'l', motion_matrix(orientation, center - grip_offset))
        # Keep the wood in the palm even when the elbow's reach is clamped.
        world_wrist = model.worlds(pose)['hand_l'].translation
        model.world_put(pose, 'Held', motion_matrix(q @ rest, world_wrist + grip_offset))
        curl_fingers(model,pose,'l',.83)
        return pose

    def carry(pose, p=0, amount=0, airborne=False):
        step = (p + .07) % 1
        contact = 1 - ramp(step, .51, .64)
        swing = sin(pi * (step-.57)/.43)**2 if step > .57 else 0
        lead = .22 - step*.45 if step < .58 else -.04 + ramp(step, .58, 1)*.26
        tip = ( .291 + .025*amount, -.060 + lead*amount,
                .007 + amount*.17*swing + (.30 if airborne else 0))
        return staff(pose, tip, -.035 - amount*(.05 + .13*(1-contact)), -.019)

    def state(pose, gourd=None, totem=False, thrown=False):
        carried = model.worlds(pose)['pelvis'] @ model.rest['pelvis'].inverted() @ gourd_stow
        model.world_put(pose, 'Gourd', gourd if gourd is not None else carried)
        if thrown:
            pose['Gourd'] @= totem_scale
        pose['Totem'] = IDENTITY.copy() if totem else totem_scale.copy()
        return pose

    def source_pose(adapter, clip, phase, strength=.75, lift=0, feet='source'):
        reference = neutral if adapter is ual else neutral2
        return retarget(model, adapter, adapter.sample(clip, phase), reference, strength, lift, feet)

    def spell(family, p):
        if family == 'throw':
            weight = ramp(p, 0, .12) * (1-ramp(p, .64, 1))
            pose = source_pose(second, 'OverhandThrow', .07+.80*p, .49*weight, -.016*weight, limb_width)
            wrist_rows = ((0,(-.286,-.097,.891)),(.11,(-.17,-.147,.89)),(.29,(-.33,.06,1.42)),
                          (.49,(-.27,-.52,1.32)),(.67,(-.29,-.48,1.00)),(1,(-.26,-.06,.90)))
        elif family == 'plant':
            weight = ramp(p, 0, .22) * (1-ramp(p, .62, 1))
            pose = retarget(model,second,second.sample('Farm_PlantSeed',.13+.69*p),neutral2,
                            .43*weight,-.42*weight,
                            {'l':(.135,-.19,0,0),'r':(-.13,.12,0,0)},tilt=.63*weight)
            wrist_rows = ((0,(-.27,-.07,.89)),(.29,(-.30,-.32,.73)),
                          (.54,(-.29,-.48,.21)),(.73,(-.30,-.35,.55)),(1,(-.27,-.07,.89)))
        else:
            wave = family == 'wave'
            weight = ramp(p,0,.19)*(1-ramp(p,.56,1))
            pose = source_pose(ual,'Spell_Simple_Shoot',p,.81*weight,-(.065 if wave else .024)*weight,
                               limb_width if wave else 'stance')
            wrist_rows = ((0,(-.29,-.08,.89)),(.26,(-.36,-.11,1.29 if wave else 1.04)),
                          (.53,(-.43 if wave else -.25,-.55 if wave else -.39,1.23 if wave else 1.12)),
                          (.67,(-.32,-.47,1.16)),(1,(-.29,-.08,.89)))
        pose = blended_pose(model.idle, pose, ramp(p,0,.13)*(1-ramp(p,.83,1)))
        for (lo,a), (hi,b) in zip(wrist_rows, wrist_rows[1:]):
            if p <= hi:
                wrist = Vector(a).lerp(Vector(b), ramp(p,lo,hi))
                break
        arm = model.worlds(pose)['hand_r']
        orientation = Quaternion(X, (.95 if family=='plant' else -.60) * weight) @ arm.to_quaternion()
        solve_arm(model, pose, 'r', motion_matrix(orientation, arm.translation.lerp(wrist, weight*.96)))
        lean = (.075 if family == 'plant' else -.05) * weight
        staff(pose, (.305 + (.038*weight if family=='plant' else 0), -.102, .006), lean, -.023)
        prop = None
        if family == 'plant' and .12 <= p <= .55:
            curl_fingers(model,pose,'r',.66)
        if family == 'throw':
            joints = model.worlds(pose)
            pelvis = joints['pelvis'] @ model.rest['pelvis'].inverted() @ gourd_stow
            hand = joints['hand_r']
            held = motion_matrix(hand.to_quaternion() @ model.rest['hand_r'].to_quaternion().inverted()
                                 @ gourd_stow.to_quaternion(), hand.translation + hand_to_gourd)
            pull = ramp(p,.02,.15) * (1-ramp(p,.49,.57))
            prop = motion_matrix(pelvis.to_quaternion().slerp(held.to_quaternion(),pull),
                                 pelvis.translation.lerp(held.translation,pull))
            if .10 <= p <= .49:
                curl_fingers(model,pose,'r',.74)
        visible_totem = family=='plant' and .12<=p<=.58
        pose = state(pose, prop, visible_totem, family=='throw' and .525<p<.96)
        if visible_totem:
            wrist = model.worlds(pose)['hand_r'].translation
            model.world_put(pose,'Totem',motion_matrix(model.rest['Totem'].to_quaternion(),
                                                        wrist+Vector((-.004,-.035,-.025))))
        return pose

    def collapse(p):
        original = old['Death'][round(p*33)].copy()
        if p < .47:
            return state(original)
        final = old['Death'][-1].copy()
        joints = model.worlds(final)
        pelvis = joints['pelvis']
        axis = Vector((.80,-.60,0))
        tilt = Quaternion(axis, .25)
        pelvis.translation.z = .19
        model.world_put(final, 'pelvis', motion_matrix(tilt @ pelvis.to_quaternion(),pelvis.translation))
        forward = Vector((.58,.81,0))
        sideways = Vector((.81,-.58,0))
        feet = []
        for sign,side in [(1,'l'),(-1,'r')]:
            foot = model.worlds(final)['foot_'+side]
            ankle = pelvis.translation + forward*(.71+.035*sign) + sideways*(.072*sign)
            orientation = foot.to_quaternion()
            ankle.z = max(.092,-model.sole_height(side,Vector((ankle.x,ankle.y,0)),orientation)+.027)
            knee = pelvis.translation+forward*.40+sideways*(.075*sign)
            knee.z = .22
            feet.append((side,ankle,orientation,knee,None))
        model.finish(final,feet)
        right = model.worlds(final)['hand_r']
        left = model.worlds(final)['hand_l']
        solve_arm(model, final, 'r', motion_matrix(right.to_quaternion(), Vector((-.48,-.08,.10))))
        solve_arm(model, final, 'l', motion_matrix(left.to_quaternion(), Vector((-.14,-.60,.10))))
        dropped = motion_matrix(Quaternion(X, pi/2) @ rest,Vector((.03,-.46,.054)))
        model.world_put(final,'Held',dropped)
        return state(blended_pose(original, final, ramp(p,.47,.95)))

    walk, stride = gait(model, ual, 'Walk_Formal_Loop', neutral)
    start, _ = start_clip(model, walk)
    finish = lambda fn, phase, amount=0, airborne=False: state(carry(fn(phase), phase, amount, airborne))
    clips = {
        'Idle': (lambda p: finish(lambda t: old['Idle'][round(t*48)].copy(), p),48),
        'Walk': (lambda p: finish(walk,p,1),32),
        'Start': (lambda p: state(carry(start(p),p*.125,ramp(p,0,1))),8),
        'TurnLeft': (lambda p: finish(turn_clip(model,1)[0],p),12),
        'TurnRight': (lambda p: finish(turn_clip(model,-1)[0],p),12),
        'Cast': (lambda p: spell('palm',p),24),
        'WaveCast': (lambda p: spell('wave',p),28),
        'GourdThrow': (lambda p: spell('throw',p),29),
        'Plant': (lambda p: spell('plant',p),31),
        'Draw': (lambda p: spell('palm', .29*p),10),
        'WaveDraw': (lambda p: spell('wave', .32*p),11),
        'GourdDraw': (lambda p: spell('throw', .24*p),12),
        'PlantDraw': (lambda p: spell('plant', .29*p),12),
        'Cancel': (lambda p: spell('palm', .29*(1-p)),12),
        'Recover': (lambda p: spell('palm', .78+.22*p),10),
        'Hurt': (lambda p: finish(lambda t: old['Hurt'][round(t*11)].copy(),p),11),
        'Stagger': (lambda p: finish(lambda t: source_pose(second,'Hit_Knockback',t,.48,-.045,'landing'),p),15),
        'Brace': (lambda p: finish(lambda t: source_pose(second,'Slide_Start',.16+.46*t,.52,-.095),p),12),
        'Death': (collapse,33),
        'RestEnter': (lambda p: finish(lambda t: source_pose(ual,'Sitting_Enter',t,.66,-.22*t),p),24),
        'RestIdle': (lambda p: finish(lambda t: source_pose(ual,'Sitting_Idle_Loop',t,.66,-.22),p),48),
        'RestExit': (lambda p: finish(lambda t: source_pose(ual,'Sitting_Exit',t,.66,-.22*(1-t)),p),24),
        'Talk': (lambda p: finish(lambda t: source_pose(ual,'Idle_Talking_Loop',t,.60),p),48),
    }
    for name,(fn,frames) in air_clips(model,ual,neutral).items():
        airborne = name in ('JumpStart','AirLoop','Fall')
        clips[name] = (lambda p,fn=fn,airborne=airborne: finish(fn,p,airborne=airborne),frames)
    for index in range(12):
        step = round(index*32/12)/32
        stop,_ = stop_clip(model,walk,step)
        clips[f'Stop{index:02}'] = (lambda p,fn=stop,step=step: state(carry(fn(p),step,1-ramp(p,0,1))),9)
    clips['Stop'] = clips['Stop00']
    for name, (sample, frames) in clips.items():
        print('Baking', name, flush=True)
        bake_action(model, name, sample, frames, scale_bones=(), animated_scale_bones=('Gourd','Totem'))
    return clips, stride


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('input','prior','ual1','ual2','output'):
        parser.add_argument('--'+name, type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    rig = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
    bpy.context.scene.render.fps = 24
    rig.animation_data.use_nla = False
    old = {}
    for name, frames in [('Idle',48),('Hurt',11),('Death',33)]:
        old[name] = [{k: matrices[1] for k, matrices in original_pose(rig,name,i/frames).items()}
                     for i in range(frames+1)]
    rig.animation_data.action = None
    mat = paint_material()
    for obj in tuple(bpy.context.scene.objects):
        if obj.type == 'MESH':
            color_piece(obj,mat)
        if obj.type in ('LIGHT','CAMERA'):
            bpy.data.objects.remove(obj,do_unlink=True)
    edit_face(args.prior.resolve(),rig,mat)
    add_props(rig,mat)
    idle = original_pose(rig,'Idle',0)
    for name in ('Idle','Hurt','Death'):
        for pose in old[name]:
            for joint in PROP_BONES:
                pose[joint] = IDENTITY.copy()
    rig.animation_data_clear()
    rig.animation_data_create()
    for action in tuple(bpy.data.actions):
        bpy.data.actions.remove(action)
    for bone in rig.pose.bones:
        bone.matrix_basis = idle[bone.name][1]
    bpy.context.view_layer.update()
    model = Skeleton(rig,idle,equipment=())
    ual,objects,actions = source_adapter(args.ual1,UAL1_MAP)
    second,moreobjects,moreactions = source_adapter(args.ual2,UAL2_MAP)
    clips,stride = author(model,old,ual,second)
    for obj in objects | moreobjects:
        bpy.data.objects.remove(obj,do_unlink=True)
    for action in tuple(bpy.data.actions):
        if action.name not in clips:
            bpy.data.actions.remove(action)
    print(f'Damheo authored walk stride: {stride:.5f} m')
    rig.animation_data.action = bpy.data.actions['Idle']
    rig.animation_data.use_nla = False
    bpy.context.scene.frame_set(0)
    bpy.context.preferences.filepaths.save_version = 0
    args.output.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()),compress=True)


if __name__ == '__main__':
    main()
