"""Author hand skin and contact poses in the editable campaign scenes.

The copied hand surface and finger rest frames for Seolo come from the retained
MPFB skin in Damheo. Every action is sampled into its existing editable keys.
Weapon poses use the handle axis, finger hinges and a solved elbow, rather than
inheriting a bent wrist from retargeted world-space hand rotations.
"""

import argparse
from math import atan2, pi
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector


DIGITS = ('thumb', 'index', 'middle', 'ring', 'pinky')
FINGERS = DIGITS[1:]
CASTERS = ('damheo','sodan')


def joint(armature, name):
    return armature.pose.bones[name]


def at(armature, name):
    b = armature.pose.bones.get(name)
    if b:
        return b.matrix.translation.copy()
    return armature.matrix_world.inverted() @ bpy.data.objects[name].matrix_world.translation


def palm_frame(bones, side):
    def head(name):
        b = bones[f'{name}_{side}']
        return b.head_local

    wrist = head('hand')
    forward = (head('middle_01') - wrist).normalized()
    across = head('index_01') - head('pinky_01')
    across = (across - forward * across.dot(forward)).normalized()
    normal = forward.cross(across)
    # Both normals point into the palm when used to hinge the flexors.
    inside = normal if side == 'l' else -normal
    return forward, across, inside


def restore_seolo_skin(rig, donor_path):
    old = bpy.data.objects['Hands']
    material = old.data.materials[0]
    with bpy.data.libraries.load(str(donor_path)) as (src, dest):
        dest.objects = [name for name in src.objects if name.startswith(('damheo | Armature','Skin | original hands'))]
    donor, skin = sorted(dest.objects,key=lambda obj:obj.type)
    source = donor.data.bones
    place = {}
    for side in 'lr':
        source_wrist = source[f'hand_{side}'].matrix_local
        target_wrist = rig.data.bones[f'hand_{side}'].matrix_local
        # The historical cloth/body size is Seolo's own. Match the wrist
        # opening; preserve the anatomically sized palm and articulated digits.
        place[side] = target_wrist @ Matrix.Scale(.92,4) @ source_wrist.inverted()
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for side, xform in place.items():
        for digit in DIGITS:
            for i in (1,2,3):
                name = f'{digit}_{i:02d}_{side}'
                donor_bone = source[name]
                b = rig.data.edit_bones[name]
                b.use_connect = False
                b.matrix = (xform @ donor_bone.matrix_local).normalized()
                b.head = xform @ donor_bone.head_local
                b.tail = xform @ donor_bone.tail_local
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.context.collection.objects.link(skin)
    skin.parent = rig
    skin.matrix_parent_inverse = Matrix.Identity(4)
    skin.matrix_basis = Matrix.Identity(4)
    skin.data.materials.clear()
    skin.data.materials.append(material)
    for mod in skin.modifiers:
        if mod.type == 'ARMATURE':
            mod.object = rig
    groups = {g.index:g.name for g in skin.vertex_groups}
    for v in skin.data.vertices:
        # MPFB mesh islands don't share weights across the left/right wrist.
        side = max(v.groups,key=lambda g:g.weight)
        v.co = place[groups[side.group][-1]] @ v.co
    # Use Seolo's exposed skin palette, leaving the caster's shared material out.
    layer = skin.data.color_attributes['Color']
    from math import sin
    for loop in skin.data.loops:
        p = skin.data.vertices[loop.vertex_index].co
        shade = .98 + .035 * sin(51 * p.x + 23 * p.z)
        layer.data[loop.index].color_srgb = (.69*shade,.52*shade,.41*shade,1)
    bpy.data.objects.remove(old,do_unlink=True)
    skin.name = 'Hands'
    bpy.data.objects.remove(donor,do_unlink=True)
    # Keep the editable loops in the Blender file. Export reduces hand
    # topology to the same density used for the other campaign characters.
    skin['authored_hand_skin'] = True


def grasp_for(actor, rig, side, clip, phase):
    def ramp(start,end):
        p = min(1,max(0,(phase-start)/(end-start)))
        return p*p*(3-2*p)

    if actor == 'seolo':
        if side == 'l':
            center = at(rig,'SeoloBowGrip')
            axis = (at(rig,'SeoloBowUp')-center).normalized()
            return center, axis, 1., .018
        return None
    if actor == 'damheo':
        if side == 'l' and clip != 'Death':
            center = at(rig,'StaffGrip')
            return center, (center-at(rig,'StaffFoot')).normalized(), 1., .020
        if side == 'r' and clip in ('GourdDraw','GourdThrow'):
            p = phase*.24 if clip=='GourdDraw' else phase
            amount=ramp_hold(p,.02,.15)*(1-ramp_hold(p,.49,.57))
            gourd=joint(rig,'Gourd')
            if gourd.matrix.to_scale().length>.1 and amount>0:
                # The narrow neck below the mouth is what the hand holds.
                axis = gourd.matrix.to_3x3().col[2].normalized()
                return at(rig,'GourdMouth')-axis*.027,axis,amount,.018
        if side == 'r' and clip in ('PlantDraw','Plant'):
            totem=joint(rig,'Totem')
            if totem.matrix.to_scale().length>.1:
                return at(rig,'Totem'),totem.matrix.to_3x3().col[2].normalized(),1.,.014
    if actor == 'sodan' and side == 'l' and clip!='Death':
        center = at(rig,'BellGrip')
        return center, (center-at(rig,'BellLip')).normalized(), 1., .015
    if actor == 'hwigyeom':
        if side == 'l' and clip in ('Draw','WaveDraw','RushDraw','Recover','RecoverLeft','WaveRecover','RushRecover'):
            center = at(rig,'SheathHold')
            axis = joint(rig,'Sheath').matrix.to_3x3().col[1].normalized()
            weight = (ramp(.04,.28) * (1-ramp(.71,1))) if 'Draw' in clip else ramp(.38,.63) * (1-ramp(.88,1))
            return center, axis, weight, .023
        if side == 'r' and clip in ('Draw','WaveDraw','RushDraw','Recover','RecoverLeft','WaveRecover','RushRecover',
                                   'Slash','BackSlash','Spin','Guard','Wave','Rush','RushLand','Dive'):
            center = at(rig,'SwordGrip')
            axis = joint(rig,'Sword').matrix.to_3x3().col[1].normalized()
            weight = ramp(0,.23) if 'Draw' in clip else 1-ramp(.77,.97) if 'Recover' in clip else 1.
            return center,axis,weight,.018
    return None


def rotate(bone, rotation):
    mat = rotation.to_matrix().to_4x4()
    mat.translation = bone.matrix.translation
    bone.matrix = mat
    bpy.context.view_layer.update()


def arm_to(rig, side, target, hand_rotation, palm_forward, plane_weight=1):
    upper, lower, hand = [joint(rig,f'{name}_{side}') for name in ('upperarm','lowerarm','hand')]
    shoulder, elbow, wrist = [b.matrix.translation.copy() for b in (upper,lower,hand)]
    axis = (target-shoulder).normalized()
    a,b = (elbow-shoulder).length,(wrist-elbow).length
    distance = min(a+b-.0005,max(abs(a-b)+.0005,(target-shoulder).length))
    x = (a*a-b*b+distance*distance)/(2*distance)
    pole = elbow-shoulder
    pole = (pole-axis*pole.dot(axis)).normalized()
    # Choose the elbow circle branch closest to the palm's forward axis.
    # Blend from the original arm plane when both elbow choices are near
    # equivalent, so a straight arm does not flip during a key transition.
    height = max(0,a*a-x*x)**.5
    natural = axis*(distance-x)-pole*height
    deviation=natural.angle(palm_forward)
    preferred = -palm_forward + axis*palm_forward.dot(axis)
    if preferred.length > .12 and plane_weight:
        # The source elbow still influences the plane below sixty degrees.
        w = plane_weight*ramp_hold(deviation, .34, .98)*ramp_hold(preferred.length,.12,.55)
        pole = pole.lerp(preferred.normalized(),w).normalized()
    elbow_goal = shoulder+axis*x+pole*height
    rotate(upper,(elbow-shoulder).rotation_difference(elbow_goal-shoulder)@upper.matrix.to_quaternion())
    new_lower = hand.matrix.translation-lower.matrix.translation
    rotate(lower,new_lower.rotation_difference(shoulder+axis*distance-lower.matrix.translation)@lower.matrix.to_quaternion())
    rotate(hand,hand_rotation)


def hand_pose(rig, actor, side, clip, phase):
    hand = joint(rig,f'hand_{side}')
    lower = joint(rig,f'lowerarm_{side}')
    wrist = hand.matrix.translation.copy()
    original = hand.matrix.to_quaternion()
    f, across, inside = palm_frame(rig.data.bones,side)
    to_hand = rig.data.bones[hand.name].matrix_local.to_quaternion().inverted()
    f, across, inside = [to_hand @ v for v in (f,across,inside)]
    forearm = (wrist-lower.matrix.translation).normalized()
    tool = grasp_for(actor,rig,side,clip,phase)
    if tool:
        center, axis, grip, radius = tool
        if actor=='seolo' and side=='l' and clip not in ('Draw','Hold','Release','Cancel','Recover'):
            # The revised palm is broader than the old low-poly palm. Move
            # the attached carry outside the skirt/leg silhouette.
            clearance=(.140 if clip=='AirLoop' else .062 if clip in ('JumpStart','Fall','LandSoft','LandHard') else .036)
            late_air = .052*ramp_hold(phase,.61,.79)*(1-ramp_hold(phase,.90,1)) if clip in ('JumpStart','AirLoop') else 0
            center += Vector((clearance+late_air,0,.014+late_air*.70))
    else:
        grip = 0
    restored = original.copy()
    gait = clip in ('Idle','Start','Walk','Run','Turn','TurnLeft','TurnRight') or clip.startswith(('Stop','RunStop'))
    preserve_carry = gait and actor!='seolo'
    if preserve_carry:
        # The current gait bake owns the planted staff and the lower-body
        # joins. Sodan's loose sleeves require some extra room at the hand.
        if actor=='sodan':
            held=joint(rig,'Held')
            in_hand=hand.matrix.inverted()@held.matrix if side=='l' else None
            side_sign=1 if side=='l' else -1
            arm_to(rig,side,wrist+Vector((.088*side_sign,-.02,.02)),original,original@f,plane_weight=0)
            if in_hand is not None:
                held.matrix=hand.matrix@in_hand
                bpy.context.view_layer.update()
    elif actor == 'hwigyeom':
        sheathed = clip.endswith('Draw') and phase<=.78 or 'Recover' in clip and phase>=.27
        if sheathed:
            # Keep the shaft interpolation authored against the actual sheath.
            # The left forearm can meet the fixed support palm comfortably
            # without moving the blade; the extraction hand owns the blade.
            if side=='l':
                # Before the sheath is caught, lead the support forearm out
                # of the returning blade rather than lowering through it.
                release = (ramp_hold(phase,.25,.37)*(1-ramp_hold(phase,.45,.54))
                           if 'Recover' in clip else 0)
                support = wrist+Vector((.105,-.012,-.018))*release
                arm_to(rig,side,support,original,original@f,plane_weight=.3*grip)
        else:
            # Sword and palm are rigid in this phase. Swing both with the
            # forearm rather than forcing a 100° world-space wrist turn.
            correction = (original@f).rotation_difference(forearm)
            free_weight = (ramp_hold(phase,.78,.98) if clip.endswith('Draw') else
                1-ramp_hold(phase,.05,.27) if 'Recover' in clip else 1)
            restored = Quaternion().slerp(correction,free_weight*.78)@original
            rotate(hand,restored)
    elif grip > .001:
        # A cylinder can turn in the palm about its own axis. The fingers
        # close across it; roll comes from the forearm rather than a twist at
        # the wrist. Choose the same handed orientation as the reference.
        before = original @ across
        axis *= 1 if axis.dot(before)>=0 else -1
        shoulder = joint(rig,f'upperarm_{side}').matrix.translation
        palm_forward = center-shoulder
        along = palm_forward-axis*palm_forward.dot(axis)
        alignment = before.rotation_difference(axis) @ original
        a = alignment @ f
        roll = atan2(axis.dot(a.cross(along)),a.dot(along))
        orientation = Quaternion(axis,roll) @ alignment
        socket = {'seolo':'SeoloGripContact', 'hwigyeom':'SwordPalm' if side=='r' else 'SheathPalm'}.get(actor)
        center_offset = hand.matrix.inverted() @ at(rig,socket) if socket else (
            f * (.078 if actor=='damheo' else .068) + inside * radius)
        # Carry props follow a neutral hand in free air. A planted staff and
        # a sword entering its sheath retain their exact authored world pose.
        has_free_tool = actor=='sodan' or actor=='damheo' and clip not in (
            'Idle','Start','Walk','Stop','TurnLeft','TurnRight') and not clip.startswith('Stop')
        if has_free_tool:
            prop = 'Gourd' if side=='r' and clip.startswith('Gourd') else 'Totem' if side=='r' else 'Held'
            neutral = forearm.rotation_difference(original@f)
            swing = Quaternion().slerp(neutral,min(1,.38/max(neutral.angle,1e-7)))
            restored = swing @ neutral.inverted() @ original
            if actor=='sodan' and clip in ('RestEnter','RestIdle','RestExit','JumpStart','AirLoop','Fall','LandSoft','LandHard'):
                clearance=(.093 if clip in ('RestIdle','AirLoop') else .072)
                arm_to(rig,side,wrist+Vector((clearance,-.02,.045)),restored,restored@f,plane_weight=.2)
                wrist=hand.matrix.translation.copy()
            else:
                rotate(hand,restored)
            held=joint(rig,prop)
            rest_q=orientation.inverted()@held.matrix.to_quaternion()
            absolute=restored@rest_q
            # Solve from the real BellGrip or StaffGrip, not the prop origin.
            local = held.matrix.inverted()@center
            grip_world=wrist+restored@center_offset
            matrix=absolute.to_matrix().to_4x4()
            matrix.translation=grip_world-absolute@local
            held.matrix=matrix
            bpy.context.view_layer.update()
        else:
            # Relate the wrist frame to the geometric tool axis only as far
            # as elbow and forearm can support it.
            weight = grip*ramp_hold(along.length,.025,.20)
            restored = original.slerp(orientation,weight)
            target = wrist.lerp(center-restored@center_offset,grip)
            arm_to(rig,side,target,restored,restored@f)
    else:
        # Normalize the wrist for unsupported palms using its own anatomical
        # axes. Preserve the authored pointing direction through ordinary
        # extension, then resolve the excess arm/wrist swing at the forearm.
        initial = original@f
        swing = forearm.rotation_difference(initial)
        maximum = (32 if actor=='seolo' else 39)*pi/180
        amount = min(1,maximum/max(swing.angle,1e-7))
        restored = swing.slerp(Quaternion(),1-amount) @ initial.rotation_difference(forearm) @ original
        if actor in CASTERS and side=='r' and clip in ('RestEnter','RestIdle','RestExit'):
            seated= (ramp_hold(phase,.17,.69) if clip=='RestEnter'
                else 1-ramp_hold(phase,.15,.65) if clip=='RestExit' else 1)
            target = joint(rig,'calf_r').matrix.translation + Vector((-.025,.075,.154 if actor=='sodan' else .076))
            laid = Vector((0,-.96,-.28))
            q= (restored@f).rotation_difference(laid)@restored
            palm_normal=q@inside
            down=Vector((0,0,-1))
            aimed=down-laid*down.dot(laid)
            angle=atan2(laid.dot(palm_normal.cross(aimed)),palm_normal.dot(aimed))
            wrist_q=restored.slerp(Quaternion(laid,angle)@q,seated)
            # Begin the sitting reach outside the skirt, then put the palm
            # on the knee as the seat takes the weight.
            enter_clearance=Vector((-.098,-.023,.060)) if actor=='sodan' and clip=='RestEnter' else Vector()
            arm_to(rig,side,(wrist+enter_clearance).lerp(target,seated),wrist_q,wrist_q@f)
            restored=wrist_q
        elif actor in CASTERS and side=='r' and clip=='Talk':
            # Talk is the standing clip. Keep the source gesture above the
            # hip, unlike RestIdle whose hand needs to meet the knee.
            arm_to(rig,side,wrist+Vector((-.061,-.024,.028)),restored,restored@f,plane_weight=.3)
        elif side=='r' and (
                actor=='seolo' and (gait or clip in ('JumpStart','AirLoop','Fall','LandSoft','LandHard'))
                or actor=='sodan' and clip in ('JumpStart','AirLoop','Fall','LandSoft','LandHard')):
            if actor=='sodan':
                clearance={'JumpStart':.12,'AirLoop':.187,'LandSoft':.12,'LandHard':.14}.get(clip,.088)
                rise=.080 if clip in ('AirLoop','LandHard') else .048
            else:
                clearance={'JumpStart':.182,'AirLoop':.191,'LandSoft':.092,'LandHard':.065}.get(clip,.044)
                rise=.115 if clip in ('JumpStart','AirLoop') else .05 if clip=='LandSoft' else .03
            arm_to(rig,side,wrist+Vector((-clearance,-.034,rise)),restored,restored@f,plane_weight=.3)
        else:
            rotate(hand, restored)

    # Roll the forearm skin into the palm frame about its long axis. Preserve
    # elbow/wrist centres, and let the wrist carry only the flexion.
    lower_q = lower.matrix.to_quaternion()
    lower_rest = rig.data.bones[lower.name].matrix_local.to_quaternion().inverted()
    arm_axis = (hand.matrix.translation-lower.matrix.translation).normalized()
    fore_across = lower_q @ (lower_rest @ (rig.data.bones[hand.name].matrix_local.to_quaternion() @ across))
    hand_across = hand.matrix.to_quaternion() @ across
    a = (fore_across-arm_axis*fore_across.dot(arm_axis)).normalized()
    b = (hand_across-arm_axis*hand_across.dot(arm_axis)).normalized()
    roll = atan2(arm_axis.dot(a.cross(b)),a.dot(b))
    # The relatively small axial adjustment is spread through the forearm
    # weights, not across the metacarpal joint.
    if not preserve_carry and (actor!='hwigyeom' or not sheathed):
        rotate(lower,Quaternion(arm_axis,roll*.58)@lower_q)
        rotate(hand,restored)

    # Per-digit MCP/PIP/DIP poses. The interval between the knuckle and the
    # grip determines closure, so short ulnar digits don't fold like index.
    widths = {'index':(.46,.98,.38),'middle':(.57,1.10,.51),
              'ring':(.61,1.15,.62),'pinky':(.65,1.25,.75)}
    tight = 0
    if actor=='seolo' and side=='r':
        tight = (ramp_hold(phase,.55,.92) if clip=='Draw' else
                 1-ramp_hold(phase,.04,.24) if clip=='Release' else
                 1-ramp_hold(phase,.2,.6) if clip=='Cancel' else float(clip=='Hold'))
    for digit in DIGITS:
        closure = widths.get(digit,(.45,.49,.29))
        loose = (.14,.25,.16) if digit!='thumb' else (.14,.18,.06)
        for k,(close,open_) in enumerate(zip(closure,loose),1):
            name = f'{digit}_{k:02d}_{side}'
            bone = joint(rig,name)
            rest = rig.data.bones[name].matrix_local
            in_rest = rig.data.bones[hand.name].matrix_local.to_quaternion() @ inside
            phalanx = rest.to_3x3().col[1].normalized()
            hinge = phalanx.cross(in_rest)
            if hinge.length < .1:
                hinge = rest.to_3x3().col[0]
            if digit=='thumb' and k==1:
                # Opposition bases the thumb across the palm toward index,
                # separately from the flexion used at MCP and IP.
                opposition = rig.data.bones[f'index_01_{side}'].head_local-rest.translation
                hinge = phalanx.cross(opposition)
            strength = grip
            if tight:
                strength = tight*(1.0 if digit in ('index','middle') else .55)
            angle = open_+(close-open_)*strength
            if digit=='index' and k==2 and tight:
                angle = open_+(.83-open_)*tight
            if actor=='sodan' and side=='r' and clip in ('Curse','CurseDraw'):
                angle += (.19 if digit in ('thumb','index') else .08)*ramp_hold(phase,0,.35)*(1-ramp_hold(phase,.55,1))
            h_local = rest.to_quaternion().inverted() @ hinge.normalized()
            bone.rotation_mode = 'QUATERNION'
            bone.rotation_quaternion = Quaternion(h_local, angle)
            bone.location.zero()
    bpy.context.view_layer.update()


def ramp_hold(x,a,b):
    t = min(1,max(0,(x-a)/(b-a)))
    return t*t*(3-2*t)


def fit_sheath_hands(rig,clip,phase):
    if clip.endswith('Draw'):
        weight=ramp_hold(phase,.145,.40)*(1-ramp_hold(phase,.78,1))
    elif 'Recover' in clip:
        weight=ramp_hold(phase,.23,.48)*(1-ramp_hold(phase,.79,1))
    else:
        return
    if weight<=0:
        return
    # Use the existing blade/sheath path. Position the wrists from the
    # handle and put the hand's axes around it with the forearm's stable plane.
    gear={name:joint(rig,name).matrix.copy() for name in ('Sword','Sheath')}
    if clip.endswith('Draw') and phase<=.23:
        # This interval is owned by the actual scabbard stow pose, before
        # extraction. Preserve full raw and live stow alignment.
        gear['Sword']=joint(rig,'SwordStow').matrix.copy()
    palm_turn={name:joint(rig,name).matrix.to_quaternion() for name in ('SwordPalm','SheathPalm')}
    for side, name, marker in [('r','SwordGrip','SwordPalm'),('l','SheathHold','SheathPalm')]:
        tool=joint(rig,name)
        contact=tool.matrix.translation.copy()
        hand=joint(rig,f'hand_{side}')
        shoulder=at(rig,f'upperarm_{side}')
        forearm=joint(rig,f'lowerarm_{side}')
        original=hand.matrix.to_quaternion()
        f,across,inside=palm_frame(rig.data.bones,side)
        local=rig.data.bones[hand.name].matrix_local.to_quaternion().inverted()
        f=local@f
        across=local@across
        current_contact=at(rig,marker)
        position=hand.matrix.inverted()@current_contact
        axis=joint(rig,'Sword' if side=='r' else 'Sheath').matrix.to_3x3().col[1].normalized()
        grip_axis=rig.data.bones[marker].matrix_local.to_3x3().col[1]
        if grip_axis.dot(rig.data.bones[hand.name].matrix_local.to_quaternion()@across)<0:
            axis.negate()
        toward=contact-shoulder
        # Use a forward component near the singular 'blade along shoulder'
        # location to keep the forearm left/right branch continuous.
        toward += Vector((0,-.11,-.13 if side=='l' else -.035))
        along=toward-axis*toward.dot(axis)
        fit=(original@across).rotation_difference(axis)@original
        f_now=fit@f
        angle=atan2(axis.dot(f_now.cross(along)),f_now.dot(along))
        q=Quaternion(axis,angle)@fit
        q=original.slerp(q,weight)
        # Change the wrist around the existing contact, never blend the
        # desired wrist position a second time. The latter opens the grip.
        wanted=current_contact-q@position
        reach=(at(rig,f'lowerarm_{side}')-shoulder).length+(hand.matrix.translation-forearm.matrix.translation).length
        if (wanted-shoulder).length>reach-.001:
            low,high=0.,1.
            for _ in range(7):
                middle=(low+high)*.5
                test=original.slerp(q,middle)
                if (current_contact-test@position-shoulder).length>reach-.001:
                    high=middle
                else:
                    low=middle
            q=original.slerp(q,low)
            wanted=current_contact-q@position
        arm_to(rig,side,wanted,q,q@f,plane_weight=.3*weight)
    for name,matrix in gear.items():
        joint(rig,name).matrix=matrix
        bpy.context.view_layer.update()
    for marker,orientation in palm_turn.items():
        rotate(joint(rig,marker),orientation)


def frames_for(rig, track, action, actor):
    animation = rig.animation_data
    animation.action = action
    animation.use_nla = False
    start,end = map(round,action.frame_range)
    changed = [f'{part}_{side}' for side in 'lr' for part in ('upperarm','lowerarm','hand')]
    changed += [f'{digit}_{i:02d}_{side}' for side in 'lr' for digit in DIGITS for i in (1,2,3)]
    if actor=='seolo':
        # Keep the frame of Bow and Nock (including the string bend) and Arrow
        # in the original world pose when the palm drives a new elbow target.
        props = [name for name in ('Bow','Nock','Arrow') if name in rig.pose.bones]
    else:
        props = []
    if actor=='hwigyeom' and (track.endswith('Draw') or 'Recover' in track):
        changed += ['Sword','SwordPalm','SheathPalm']
    if actor in CASTERS:
        changed.append('Held')
    if actor=='damheo':
        changed += ['Gourd','Totem']
    snapshots=[]
    for frame in range(start,end+1):
        bpy.context.scene.frame_set(frame)
        snapshots.append((frame,[b.matrix_basis.copy() for b in rig.pose.bones]))
    rows={name:[] for name in changed+props}
    for frame, basis in snapshots:
        bpy.context.scene.frame_set(frame)
        for bone,matrix in zip(rig.pose.bones,basis):
            bone.matrix_basis = matrix
        bpy.context.view_layer.update()
        equipment = {name:joint(rig,name).matrix.copy() for name in props}
        phase = (frame-start)/(end-start)
        for side in 'lr':
            hand_pose(rig,actor,side,track,phase)
        if actor=='hwigyeom' and track in ('Draw','WaveDraw','RushDraw','Recover','RecoverLeft','WaveRecover','RushRecover'):
            fit_sheath_hands(rig,track,phase)
        for name,matrix in equipment.items():
            joint(rig,name).matrix=matrix
            bpy.context.view_layer.update()
        if actor=='seolo':
            bow=joint(rig,'Bow')
            transform=bow.matrix.copy()
            transform.translation += at(rig,'SeoloGripContact')-at(rig,'SeoloBowGrip')
            # The bowstring has its own Nock bone. Move the riser to the
            # real palm and keep the drawing end in its authored place.
            bow.matrix=transform
            bpy.context.view_layer.update()
            if 'Nock' in equipment:
                joint(rig,'Nock').matrix=equipment['Nock']
                bpy.context.view_layer.update()
        for name in rows:
            bone=joint(rig,name)
            rows[name].append((frame,bone.location.copy(),bone.rotation_quaternion.copy()))
    for name,values in rows.items():
        bone=joint(rig,name)
        for prop,column in [('location',1),('rotation_quaternion',2)]:
            path=bone.path_from_id(prop)
            for c in [c for c in action.fcurves if c.data_path==path]:
                action.fcurves.remove(c)
            previous=None
            for row in values:
                value=row[column]
                if previous is not None and column==2:
                    value.make_compatible(previous)
                previous=value
                setattr(bone,prop,value)
                bone.keyframe_insert(prop,frame=row[0],group=name)
            for c in [c for c in action.fcurves if c.data_path==path]:
                for key in c.keyframe_points:
                    key.interpolation='LINEAR'
    animation.action = None
    animation.use_nla = True


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('actor',choices=['seolo','hwigyeom','damheo','sodan'])
    p.add_argument('input',type=Path)
    p.add_argument('output',type=Path)
    p.add_argument('--donor',type=Path)
    args=p.parse_args(sys.argv[sys.argv.index('--')+1:])
    bpy.ops.wm.open_mainfile(filepath=str(args.input.resolve()))
    rig, = (o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    if args.actor=='seolo':
        if not args.donor:
            p.error('Seolo requires the retained Damheo skin donor.')
        restore_seolo_skin(rig,args.donor.resolve())
    for track in rig.animation_data.nla_tracks:
        frames_for(rig,track.name,track.strips[0].action,args.actor)
        print('Authored',track.name,flush=True)
    bpy.context.scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()), compress=True)


if __name__=='__main__':
    main()
