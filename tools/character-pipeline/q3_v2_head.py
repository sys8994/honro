"""Fit visible Seolo head masses on the existing Q3 rig from the frozen portrait."""

import argparse
from math import cos, pi, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pattern_mesh import section_faces
from q2_shape_seolo import Tailor, blend, gaussian, head, mix


def face_planes(relief):
    """Retarget large facial planes and follow the existing orbital/lip meshes."""
    for obj in bpy.context.scene.objects:
        if obj.type != 'MESH':
            continue
        if not (obj.get('q3_region') == 'face' or obj.name.startswith(
                ('Q3 | Resting lip', 'Q3 | Orbital', 'Q3 | Gathered brow'))):
            continue
        for vertex in obj.data.vertices:
            p = vertex.co
            x, y, z = p
            front = blend(-y, .050, .114)
            jaw = gaussian(z, 1.514, .065)
            corner = gaussian(abs(x), .051, .021) * gaussian(z, 1.529, .034)
            # Preserve a waist beneath the cheek plane while blunting the
            # frontal muzzle and keeping a genuinely broad mandibular angle.
            p.y += relief*front*jaw*(1-.57*corner)
            p.x *= 1 + .077*corner - .042*gaussian(z,1.594,.032)*front
            p.z -= .0032*corner*blend(y, -.115, -.050)
            # Set the head into the neck at the shoulders, without moving the
            # head socket, eyes or the jaw-to-crown height constraint.
            throat = gaussian(z,1.460,.037)*(1-blend(z,1.461,1.501))
            p.y += .0055*throat
            p.x *= 1+.048*throat
            if obj.name.startswith('Q3 | Gathered brow'):
                p.z -= .0018*gaussian(abs(x),.030,.026)
            if obj.name.startswith('Q3 | Orbital'):
                # Keep the pupils in the globes and the globes under the rims.
                p.z = mix(p.z,1.6165,.073)
        obj.data.update()


def settle_features():
    """Seat brows at the new forehead and align both eyes to one calm gaze."""
    face = bpy.data.objects['Q3 | Refit anatomical head']
    surface = BVHTree.FromPolygons([v.co for v in face.data.vertices],
                                   [p.vertices for p in face.data.polygons])
    for obj in bpy.context.scene.objects:
        if obj.type != 'MESH':
            continue
        if obj.name.startswith('Q3 | Gathered brow'):
            for v in obj.data.vertices:
                p = v.co
                hit,_,_,_ = surface.ray_cast(Vector((p.x,-.45,p.z)),Vector((0,1,0)),.6)
                if hit is not None:
                    p.y = hit.y - .00125
        elif obj.name.startswith('Q3 | Orbital'):
            side = -1 if obj.name.endswith('-1') else 1
            for v in obj.data.vertices:
                v.co.y += .0011
            attr = obj.data.color_attributes['Color']
            for loop in obj.data.loops:
                x,_,z = obj.data.vertices[loop.vertex_index].co
                iris = (((side*x-.030-.0016*side)/.0059)**2 + ((z-1.6161)/.0061)**2)**.5
                ring = blend(iris,.32,.96)
                tint = tuple(mix(a,b,ring) for a,b in zip((.107,.081,.062),(.354,.240,.164)))
                sclera = (.602,.556,.471)
                attr.data[loop.index].color_srgb = (*[mix(a,b,blend(iris,.87,1.20))
                                                    for a,b in zip(tint,sclera)],1)
        obj.data.update()


def refine_native_lids():
    """Reshape and paint the lid folds in the existing anatomical surface."""
    face = bpy.data.objects['Q3 | Refit anatomical head']
    for vert in face.data.vertices:
        p = vert.co
        x, y, z = p
        along = blend(abs(x), .018, .025)*(1-blend(abs(x), .039, .050))
        front = blend(-y,.093,.121)
        upper = gaussian(z,1.620,.0064)
        lower = gaussian(z,1.6115,.006)
        p.z -= .00115*upper*along*front
        p.z += .00045*lower*along*front
        p.y -= (.00085*upper + .00045*lower)*along*front
        p.y += .0012 * gaussian(z,1.543,.015)*gaussian(x,0,.022)*front

    attr = face.data.color_attributes['Color']
    for loop in face.data.loops:
        x,y,z = face.data.vertices[loop.vertex_index].co
        axis = abs(x)
        lid = gaussian(axis,.034,.016)*gaussian(z,1.620,.0028)*blend(-y,.095,.123)
        lip_corner = gaussian(axis,.020,.007)*gaussian(z,1.542,.004)*blend(-y,.099,.117)
        r,g,b,a = attr.data[loop.index].color_srgb
        tint = .051*lid + .018*lip_corner
        attr.data[loop.index].color_srgb = (r-tint,g-.86*tint,b-.77*tint,a)
    face.data.update()

    lips = bpy.data.objects['Q3 | Resting lip seam']
    for v in lips.data.vertices:
        p = v.co
        p.z = 1.542 + .69*(p.z-1.542)
        p.y += .0008
    attr = lips.data.color_attributes['Color']
    for loop in lips.data.loops:
        r,g,b,a = attr.data[loop.index].color_srgb
        attr.data[loop.index].color_srgb = (r*.95,g*.96,b*.95,a)
    lips.data.update()


def shift_existing(knot):
    """Local-warp hypothesis. All topology and skin influences stay put."""
    for obj in bpy.context.scene.objects:
        if obj.type != 'MESH' or obj.get('q3_region') != 'hair':
            continue
        tie = 'knot' in obj.name.lower()
        for vertex in obj.data.vertices:
            p = vertex.co
            x, y, z = p
            if tie:
                gather = blend(z,1.710,1.753)*blend(y,.021,.066)
                p.x += knot*gather
                p.y -= .77*knot*gather
                p.z += .83*knot*gather
            else:
                bowl = gaussian(z,1.685,.069)*blend(-y,.027,.094)
                p.x += .007*bowl
                p.z += .007*bowl
                if 'Swept fringe' in obj.name:
                    tip = 1-blend(z,1.589,1.661)
                    p.z -= .022*tip
                    p.y += .008*tip
        obj.data.update()


def recut_hair(tailor, knot):
    """Independent sweep and tied-mass construction, fitted to the posed scalp."""
    reference = bpy.data.objects['Q3 | Refit anatomical head']
    skin = BVHTree.FromPolygons([v.co for v in reference.data.vertices],
                                 [p.vertices for p in reference.data.polygons])
    for obj in list(bpy.context.scene.objects):
        if obj.type == 'MESH' and obj.get('q3_region') == 'hair':
            bpy.data.objects.remove(obj, do_unlink=True)
    centre = Vector((0, -.022, 1.607))

    def colour(i, p):
        # Low contrast directional planes rendered as a single dark mass.
        drift = .021*blend(p.z,1.62,1.76)+.012*cos(p.y*54+p.x*25)
        return (.120+drift,.112+drift,.101+drift)

    def scalp(t, u):
        phi = 2*pi*u
        front = (1+cos(phi))*.5
        limit = mix(2.14,.954,front**1.25)
        limit += .20*gaussian(phi, 2.36, .42)+.12*gaussian(phi,4.15,.38)+.092*sin(2*phi+.4)*front
        sweep = phi + .78*(1-t)**1.18
        theta = mix(.018,limit,t)
        ray = Vector((sin(theta)*sin(sweep),-sin(theta)*cos(sweep),cos(theta)))
        hit, _, _, distance = skin.ray_cast(centre,ray,.27)
        if hit is None:
            raise ValueError(f'Unsupported scalp ray {t:.2f}, {u:.2f}')
        shape = .0055 + .012*gaussian(theta,.66,.57)
        shape += .005*cos(4*phi+4.3*t)*gaussian(t,.56,.36)
        point = centre + ray*(distance+shape)
        point.x += .005*front*gaussian(t,.65,.30)
        return point

    cap = tailor.rings('Q3v2 | Directed scalp planes', [i/8 for i in range(9)], 28, True, scalp, head, colour)
    cap['q3_region'] = 'hair'
    cap_surface = BVHTree.FromPolygons([v.co for v in cap.data.vertices],
                                        [p.vertices for p in cap.data.polygons])

    def strip(label, spine, widths, rises, follow=False):
        guides = list(map(Vector, spine))
        points = []
        for i,(p,w,d) in enumerate(zip(guides,widths,rises)):
            tangent = (guides[min(i+1,len(spine)-1)]-guides[max(0,i-1)]).normalized()
            radial = (p-centre).normalized()
            along = tangent.cross(radial).normalized()
            normal = along.cross(tangent).normalized()
            for a,h in ((-1,-.08),(-.55,.52),(.05,.79),(.63,.43),(1,-.08),(0,-.40)):
                q = p + along*(w*a) + normal*(d*h)
                if i <= 1 and not follow:
                    ray = q-centre
                    _,_,_,surface = cap_surface.ray_cast(centre,ray.normalized(),.25)
                    if surface is not None:
                        q = centre+ray.normalized()*min(ray.length,surface+(-.0015,.004)[i])
                points.append(q)
        faces = [tuple(reversed(f)) for f in section_faces(len(guides),6,True)]
        faces += [tuple(range(6)),tuple(reversed(range(len(points)-6,len(points))))]
        def weight(_i,p):
            lag = .78*blend(p.y,.032,.104) if follow else 0
            return {'head':1-lag,'follow_hair':lag}
        obj = tailor.part('Q3v2 | '+label,points,faces,weight,colour)
        obj['q3_region'] = 'hair'

    strip('Primary diagonal sweep', [
        (.046,-.043,1.718),(.020,-.083,1.725),(-.025,-.122,1.704),
        (-.056,-.134,1.676),(-.079,-.122,1.640),(-.086,-.100,1.604),
        (-.081,-.087,1.573),(-.074,-.077,1.552)],
        [.016,.023,.023,.018,.012,.008,.004,.0004],
        [.012,.015,.014,.011,.009,.006,.004,.0004])
    strip('Mid-forehead return', [
        (.041,-.070,1.708),(.023,-.097,1.705),(-.006,-.122,1.682),
        (-.014,-.127,1.654),(-.024,-.121,1.637)],
        [.009,.010,.009,.005,.0004],[.006,.008,.007,.004,.0004])
    strip('Long far temple', [
        (.040,-.037,1.708),(.066,-.068,1.695),(.081,-.094,1.670),
        (.075,-.116,1.630),(.067,-.117,1.593)],
        [.013,.017,.014,.008,.0004],[.010,.011,.010,.007,.0004])


    # Section centres run up and forwards into the crown, then back again.
    # The returned tips are drawn from the same tied mass with feathered lag.
    offset = knot - .034
    stations = [
        (.015,.032,1.701,.026,.023), (.015,.031,1.729,.031,.023),
        (.020,.024,1.747,.034,.024), (.023,.019,1.761,.031,.022),
        (.017,.017,1.770,.022,.016), (.009,.022,1.777,.004,.005),
    ]
    def pack(row,t):
        x,y,z,w,h=row
        angle=t*2*pi
        top=blend(z,1.706,1.766)
        return (x+sin(angle)*w+offset*top, y-h*cos(angle)-.62*offset*top,
                z+.20*h*cos(angle)+.25*offset*top)
    def knot_weight(_i,p):
        lag=.55*blend(p.y,.036,.081)*blend(p.z,1.723,1.755)
        return {'head':1-lag,'follow_hair':lag}
    vertices = [pack(row,i/12) for row in stations for i in range(12)]
    faces = section_faces(len(stations),12,True)
    faces.append(tuple(range(len(vertices)-12,len(vertices))))
    knot_mesh = tailor.part('Q3v2 | Tied crown sections',vertices,faces,knot_weight,colour)
    knot_mesh['q3_region']='hair'
    strip('Binding return', [
        (.015,.021,1.752),(.007,.027,1.764),(-.001,.034,1.763),
        (-.011,.040,1.752),(-.022,.049,1.732)],
        [.014,.020,.018,.009,.0004],[.008,.013,.011,.007,.0004],True)
    strip('Rear loose ends', [
        (.012,.024,1.746),(-.004,.032,1.746),(-.015,.040,1.733),
        (-.023,.047,1.712)],
        [.011,.015,.011,.0004],[.006,.010,.007,.0004],True)


def apply_head(candidate, knot=.034, relief=.012):
    face_planes(relief)
    settle_features()
    refine_native_lids()
    if candidate == 'warp':
        shift_existing(knot)
    else:
        scene = bpy.context.scene
        rig = next(obj for obj in scene.objects if obj.type == 'ARMATURE')
        tailor = Tailor(rig,bpy.data.materials['Party • cloth, skin and wood'])
        recut_hair(tailor, knot)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--candidate',choices=('warp','recut'),default='recut')
    parser.add_argument('--knot',type=float,default=.034,help='Lateral tie sweep in metres')
    parser.add_argument('--relief',type=float,default=.012,help='Anterior lower-face retreat in metres')
    parser.add_argument('--garment',choices=('fit','recut'),help='Apply the separately reviewed garment pattern')
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    if args.source.resolve() == args.output.resolve():
        parser.error('Use a separate output blend')
    bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
    apply_head(args.candidate,args.knot,args.relief)
    if args.garment:
        from q3_v2_garment import apply_garment
        apply_garment(args.garment)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()))


if __name__ == '__main__':
    main()
