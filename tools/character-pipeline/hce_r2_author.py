"""Build the four HCE-only sources against the existing campaign rigs."""

import argparse
from math import cos, exp, pi, sin
from pathlib import Path
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from aesthetic_head import eye_points, seat_face_details, shape_head
from face_fit import draw_brows
from face_fit_v3_blender import mesh_points, poly_faces, surface
from face_fit_v4_blender import vertex_colors
from hce_bind import component_parts
from paint_face_v4 import write_colors
from pattern_mesh import section_faces
from q2_shape_seolo import Tailor, head
from retarget_hwigyeom import solve_arm
from retarget_seolo import Skeleton, motion_matrix, ramp

GROOM = {
    # At the forehead, temple and nape, the polar coordinates follow each
    # actor's real scalp. The comb sweeps from the off-centre crown part.
    'seolo': (1.00, 1.87, 2.08, .54, (.132, .120, .108)),
    'hwigyeom': (1.05, 1.77, 2.04, -.36, (.126, .112, .098)),
    'damheo': (.98, 1.82, 2.04, .31, (.200, .184, .165)),
    'sodan': (.98, 1.75, 2.22, -.53, (.146, .128, .123)),
}
CAP_NAMES = {'seolo': 'Q3v2 | Directed scalp planes', 'hwigyeom': 'Groom | fitted scalp',
             'damheo': 'Groom | fitted scalp', 'sodan': 'Groom | fitted scalp'}
LOCKS = {
    'seolo': [('Primary diagonal sweep', -.53, .54, .53, 1.30, .023),
              ('Mid-forehead return', -.16, .35, .46, 1.12, .011),
              ('Long far temple', .92, -.30, .51, 1.27, .014),
              ('Nape lock l', 2.86, .29, .69, 1.13, .012)],
    'hwigyeom': [('Forehead sweep', -.55, .47, .46, 1.10, .018),
                 ('Temple lock l', 1.03, -.23, .56, 1.16, .011),
                 ('Temple lock r', -1.07, .24, .56, 1.17, .011),
                 ('Nape lock', 2.78, .40, .61, 1.11, .014)],
    'damheo': [('Combed sweep l', .72, -.42, .49, 1.04, .019),
               ('Short temple lock', -1.05, .30, .61, 1.13, .012),
               ('Nape lock', 2.85, -.40, .63, 1.11, .013)],
    'sodan': [('Forward parted sweep', -1.03, .52, .43, 1.67, .015),
              ('Short side lock', 1.12, -.47, .49, 1.53, .013),
              ('Temple lock', -1.41, -.14, .77, 1.35, .008),
              ('Fine cheek sweep', .99, .20, .69, 1.54, .005),
              ('Folded nape lock', 2.79, .34, .61, 1.19, .016)],
}


def objects():
    return tuple(bpy.context.scene.objects)


def basis_parts():
    skin = next(o for o in objects() if o.type == 'MESH' and
                (o.name.startswith('Face Fit | Studio head') or
                 o.name.startswith('Skin |') and 'face and' in o.name))
    eyes = sorted((o for o in objects() if o.name.startswith('Face Fit | eye ')),
                  key=lambda o: mesh_points(o)[:, 0].mean())
    return skin, eyes


def sodan_face(tailor, skin, eyes):
    # The existing source is the fitted female-adult prior. Refit its full
    # head topology in place, keeping the joined neck and head weights.
    prior = Path(__file__).resolve().parents[2] / 'art/characters3d/aesthetic-priors/female-adult.blend'
    with bpy.data.libraries.load(str(prior)) as (source, dest):
        dest.objects = [n for n in source.objects if n.startswith('Beauty | neutral head')]
    female = dest.objects[0]
    if female.data.shape_keys.key_blocks.get('Aesthetic Prior') is None:
        raise RuntimeError('The approved female-adult source has no sculpt.')
    bpy.data.objects.remove(female, do_unlink=True)
    old = mesh_points(skin)
    faces = poly_faces(skin)
    centers, sizes = eye_points(eyes)
    shaped = shape_head(old, faces, centers, sizes, dict(
        malarWidth=-2.2, malarProjection=-1.1, cheekSupport=4.0, mouthSetback=5.6,
        upperLipSetback=1.5, mouthWidth=1.8, chinWidth=-1.6, chinProjection=-.8,
        chinLift=5.6, jawWidth=-6.4, noseWidth=-2.1, upperLidLift=1.85,
        lowerLidLift=-.58, outerLidTilt=.45))
    x, y, z = shaped.T
    front = np.clip((-y-.070)/.046, 0., 1.)
    # Round the cheek-to-jaw transition and leave room beneath the upper lid.
    x *= 1 - .082*front*np.exp(-((z-1.449)/.031)**2)
    jaw=front*np.exp(-((z-1.425)/.015)**2-(x/.048)**2)
    z += .0048*jaw
    y += .0021*jaw
    y += .0028*front*np.exp(-((abs(x)-.024)/.025)**2-((z-1.514)/.014)**2)
    y -= .0024*front*np.exp(-((abs(x)-.045)/.021)**2-((z-1.483)/.020)**2)
    for obj, eye, radius in zip(eyes, centers, sizes):
        # Change the globe and its near-surface eyelid together. The outer
        # cheek is blended out over the short orbital transition.
        initial = mesh_points(obj)
        scale = np.array((1.135, 1.0, 1.02))
        setback = np.array((0.,.00165,0.))
        delta = shaped-eye
        shell = np.linalg.norm(delta/radius, axis=1)
        w = np.clip((1.47-shell)/.40, 0., 1.)*np.clip((-delta[:, 1]+.003)/.012, 0., 1.)
        shaped += delta*(scale-1)*w[:, None]
        # The canthi move laterally with the real eyelid mesh. Keep the
        # inferior orbital skin in front of the resized globe.
        frontness=np.clip((-delta[:,1]-.002)/.004,0.,1.)
        lateral=np.clip((abs(delta[:,0])/radius[0]-.40)/.55,0.,1.)
        rim=frontness*np.clip((1.31-shell)/.26,0.,1.)
        shaped[:,0]+=np.sign(delta[:,0])*.0014*lateral*rim
        shaped[:,1]+=.00055*rim
        for vert, point in zip(obj.data.vertices, eye+setback+(initial-eye)*scale):
            vert.co = point
        shades = vertex_colors(obj)
        white = np.clip((shades.mean(1)-.37)/.23, 0., 1.)
        shades += white[:, None]*((.730,.690,.627)-shades)*.38
        write_colors(obj, shades)
        obj.data.update()
    for vert, point in zip(skin.data.vertices, shaped):
        vert.co = point
    skin.data.update()
    x, y, z = shaped.T
    front = np.clip((-y-.072)/.046, 0., 1.)
    lip = front*np.exp(-(x/.022)**4-((z-1.454)/.0038)**2)
    lid = front*np.exp(-((abs(x)-.029)/.017)**4-((z-1.516)/.0026)**2)
    cheek = front*np.exp(-((abs(x)-.049)/.025)**2-((z-1.476)/.022)**2)
    tones = np.array((.750,.594,.514)) - (lip[:,None]*(.080,.171,.137)
        + lid[:,None]*(.051,.060,.063)+cheek[:,None]*(0.,.022,.019))
    write_colors(skin, tones)
    for obj in objects():
        if obj.name.startswith('Face Fit | eyebrow'):
            bpy.data.objects.remove(obj, do_unlink=True)
    draw_brows(tailor, surface(shaped, faces), lambda p:p, {
        'skin':(.750,.594,.514), 'brow':(.275,.215,.188),
        'browLine':[(.011,1.530,.0027),(.020,1.533,.0034),(.031,1.534,.0033),
                    (.043,1.533,.0025),(.055,1.528,.0011)]})
    skin['hce_r2_face'] = 'female-adult / approved portrait and character sheet'


def sodan_skirt():
    for obj in objects():
        if obj.type != 'MESH' or not any(word in obj.name for word in ('ivory overlap','lavender underfold')):
            continue
        outer = 'ivory' in obj.name
        for vertex in obj.data.vertices:
            p = vertex.co
            # Seat both layers behind the red sash, then widen gradually
            # through the original upper and hip stations. Keep the opening.
            seam = ramp(p.z,.700,.856)
            radial = 1-seam*(.15 if outer else .020)
            p.x *= radial
            p.y = -.014+(p.y+.014)*radial
        obj.data.update()


def remove_old_groom(actor):
    joined = bpy.data.objects.get('Hwigyeom | hair and gat')
    if actor == 'hwigyeom' and joined:
        # Retain exactly the gat islands and use a distinct new hair object.
        parts = component_parts(joined, [v.co for v in joined.data.vertices])
        remove = set(parts.get(joined.name+' / hair', ()))
        if remove:
            bm = bmesh.new()
            bm.from_mesh(joined.data)
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index in remove], context='VERTS')
            bm.to_mesh(joined.data)
            bm.free()
    names = {CAP_NAMES[actor]}
    if actor == 'seolo':
        names.update('Q3v2 | '+n for n in ('Primary diagonal sweep','Mid-forehead return','Long far temple'))
    if actor == 'sodan':
        names.update(('Groom | forward parted sweep','Groom | short side lock'))
    for obj in objects():
        if obj.name in names or actor == 'hwigyeom' and obj.name.startswith('Face Fit | temple lock'):
            bpy.data.objects.remove(obj, do_unlink=True)


def hair(tailor, actor, skin, eyes):
    remove_old_groom(actor)
    target = surface(mesh_points(skin), poly_faces(skin))
    eye = eye_points(eyes)[0].mean(0)
    middle = Vector((0, (eye[1]+float(mesh_points(skin)[:,1].max()))*.49, eye[2]-.009))
    front, temple, nape, comb, ink = GROOM[actor]

    def scalp(t, phi, extra=0):
        toward_front = (.5+.5*cos(phi))**2.8
        rear = (.5-.5*cos(phi))**1.65
        limit = temple+(front-temple)*toward_front+(nape-temple)*rear
        limit += .063*sin(3*phi+.4)
        # Shape the temporal recess around the upper pinna.
        pinna = exp(-(cos(phi)/.255)**2)
        limit -= .235*pinna
        turn = phi+comb*(1-t)**1.65 if t<1 else phi
        theta = .019+(limit-.019)*t
        ray = Vector((sin(theta)*sin(turn),-sin(theta)*cos(turn),cos(theta)))
        at, _, _, length = target.ray_cast(middle, ray, .36)
        if at is None:
            raise RuntimeError(f'Unsupported {actor} scalp guide {t:.3f}/{phi:.3f}')
        inc = .005 + .009*sin(pi*min(t,1))**2
        inc += .0048*cos(5*phi+.8*sin(2*phi))*sin(pi*min(t,1))**2
        inc -= .0015*ramp(t,.84,1)
        inc += .0045*sin(phi+.5)*sin(pi*min(t,1))**2
        return middle+ray*(length+inc+extra)

    def grain(t, angle, ridge=0):
        gloss = .041*cos(5*angle+.65*sin(2*angle))+.020*sin(11*angle)+ridge
        gloss *= .62+.38*sin(pi*min(t,1))
        gloss += (.026+.012*cos(8*angle))*ramp(t,.79,.995)
        return tuple(v+gloss for v in ink)

    rows, sides = 12, 40
    coords = [(i/(rows-1), j*2*pi/sides) for i in range(rows) for j in range(sides)]
    cap = [list(scalp(t,p)) for t,p in coords]
    loops = [tuple(reversed(f)) for f in section_faces(rows,sides,True)]
    loops.append(tuple(range(sides)))
    tailor.part(CAP_NAMES[actor], cap, loops, head, lambda i,_: grain(*coords[i]))

    for name, a, drift, start, end, width in LOCKS[actor]:
        values = (0,.14,.30,.47,.64,.81,1)
        path = []
        for t in values:
            stage = start+(end-start)*t
            phi = a+drift*(1-t)**1.5
            if stage <= 1:
                at = scalp(stage,phi,-.002 if t==0 else .002)
            else:
                # Keep the fringe tip clear of the front of the actual head,
                # then bring it back toward the cheek as the bundle tapers.
                edge = scalp(1,phi,.005)
                tip_z = edge.z-(stage-1)*.210
                tip_x = edge.x*(1+.18*(stage-1))
                hit, _, _, _ = target.ray_cast(Vector((tip_x,-.31,tip_z)),Vector((0,1,0)),.49)
                if abs(phi)<1.9:
                    y = min(edge.y+.019*(stage-1),hit.y-.008 if hit else edge.y)
                else:
                    y = edge.y+.012*(stage-1)
                at = Vector((tip_x,y,tip_z))
            path.append(at)
        points = []
        for i,(t,at) in enumerate(zip(values,path)):
            direction = (path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
            radial = (at-middle).normalized()
            across = direction.cross(radial).normalized()
            outward = across.cross(direction).normalized()
            spread = width*(.53+.60*sin(pi*t)**.8)*(1-ramp(t,.52,1))+.0008
            thickness = .0078*(1-ramp(t,.48,1))+.0008
            for u,v in ((-1,-.05),(-.59,.58),(-.06,1),(.53,.70),(1,.05),(0,-.5)):
                points.append(at+across*spread*u+outward*thickness*v)
        faces = section_faces(len(values),6,True)
        faces.extend([tuple(reversed(range(6))),tuple(range(len(points)-6,len(points)))])
        prefix = 'Q3v2 | ' if actor == 'seolo' else 'Groom | '
        obj=tailor.part(prefix+name,points,faces,head,
                        lambda i,_:grain(values[i//6],a,(0.,.010,.030,.018,-.003,-.019)[i%6]))
        bm=bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(obj.data)
        bm.free()

    # Retain tied masses, wrap and moving ribbons. Comb only the tied hair,
    # using the existing vertex palette plus a flow in its cross section.
    for obj in objects():
        if obj.type != 'MESH' or not any(n in obj.name for n in ('Tied crown','close tied knot','low folded knot')):
            continue
        points = mesh_points(obj)
        colors = vertex_colors(obj)
        x,y,z = points.T
        combed = (.020*np.sin(142*x-44*z+39*y)+.012*np.cos(98*y+67*z))
        write_colors(obj,np.clip(colors+combed[:,None],0,1))
        for vertex in obj.data.vertices:
            p=vertex.co
            p.y += .003*cos(p.x*91+p.z*81)*ramp(p.z,min(z),max(z))
        obj.data.update()


def seolo_idle(rig):
    animation = rig.animation_data
    track = animation.nla_tracks.get('Idle')
    strip = track.strips[0]
    source = strip.action
    replacement = source.copy()
    replacement.name = 'Idle | HCE garment clearance'
    animation.use_nla = False
    animation.action = source
    lo, hi = (int(n) for n in source.frame_range)
    scene = bpy.context.scene
    scene.frame_set(lo)
    pose = {bone.name:(bone.matrix.copy(),bone.matrix_basis.copy()) for bone in rig.pose.bones}
    model = Skeleton(rig,pose,equipment=())
    names = ('upperarm_r','lowerarm_r','hand_r')
    result = {name:[] for name in names}
    for frame in range(lo,hi+1):
        scene.frame_set(frame)
        basis = {bone.name:bone.matrix_basis.copy() for bone in rig.pose.bones}
        world = model.worlds(basis)
        wrist = world['hand_r']
        point = wrist.translation+Vector((-.124,-.007,.004))
        pole = world['lowerarm_r'].translation-world['upperarm_r'].translation
        solve_arm(model,basis,'r',motion_matrix(wrist.to_quaternion(),point),pole)
        for name in names:
            q = basis[name].to_quaternion()
            if result[name]:
                q.make_compatible(result[name][-1])
            result[name].append(q)
    for name in names:
        path = rig.pose.bones[name].path_from_id('rotation_quaternion')
        for axis in range(4):
            fc = replacement.fcurves.find(path,index=axis)
            if fc is None:
                fc = replacement.fcurves.new(path,index=axis,action_group=name)
            fc.keyframe_points.clear()
            for frame,q in zip(range(lo,hi+1),result[name]):
                fc.keyframe_points.insert(frame,q[axis],options={'FAST'}).interpolation='LINEAR'
            fc.update()
    strip.action = replacement
    animation.action = replacement
    animation.use_nla = True
    scene.frame_set(lo)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('actor',choices=GROOM)
    parser.add_argument('output',type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    rig = next(o for o in objects() if o.type == 'ARMATURE')
    skin,eyes = basis_parts()
    tailor=Tailor(rig,skin.data.materials[0])
    if args.actor=='sodan':
        sodan_face(tailor,skin,eyes)
        sodan_skirt()
    hair(tailor,args.actor,skin,eyes)
    if args.actor=='seolo':
        seolo_idle(rig)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()),compress=True)


if __name__=='__main__':
    main()
