"""Author the R3 editor candidates on the exact R2 user-baked sources."""

from math import atan2, pi, sin, cos, exp
from pathlib import Path
import argparse
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
from face_fit import draw_brows
from face_fit_v3_blender import mesh_points, poly_faces, surface
from face_fit_v4_blender import vertex_colors
from hce_r2_author import basis_parts, objects
from paint_face_v4 import write_colors
from q2_shape_seolo import Tailor, head
from retarget_seolo import ramp

ACTORS=('seolo','hwigyeom','damheo','sodan')


def stroke_ribbon(tailor, skin, name, side, stations, color, relief):
    vertices=[]
    for x,z,w in stations:
        for k in (-1,-.52,0,.52,1):
            start=Vector((side*x,-.285,z+w*k))
            at,n,_,_=skin.ray_cast(start,Vector((0,1,0)),.33)
            if at is None:
                raise ValueError(f'{name} misses {start}')
            vertices.append(at+n*(.0011+relief*(1-k*k)))
    faces=[]
    for row in range(len(stations)-1):
        for j in range(4):
            i=row*5+j
            face=(i,i+1,i+6,i+5)
            faces.append(face if side>0 else face[::-1])
    obj=tailor.part(name,vertices,faces,head,lambda i,_p:
                    tuple(c*(.89+.14*(1-abs(i%5-2)/2)) for c in color))
    # Projected ribbon normals must point toward the open face.
    if sum(p.normal.y for p in obj.data.polygons)>0:
        bm=bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
        bm.to_mesh(obj.data)
        bm.free()


def damheo(tailor, skin):
    xyz=mesh_points(skin)
    x,y,z=xyz.T
    x=np.abs(x)
    facing=np.clip((-y-.060)/.058,0,1)
    lip=np.exp(-(x/.027)**4-((z-1.493)/.0053)**2)
    under=np.exp(-((x-.032)/.027)**2-((z-1.539)/.0075)**2)
    # Restrained authored creases and skin tone replace the diffuse stains.
    brow=1.588+.004*np.cos(52*x)
    aging=(.48*np.exp(-((z-brow)/.00145)**2-(x/.040)**4) +
           .45*np.exp(-((z-1.532-.15*(x-.041))/.0015)**2-((x-.049)/.019)**4)+
           .47*np.exp(-((x-(.037+.31*(1.510-z)))/.0019)**2-((z-1.502)/.017)**2))
    paint=np.array((.701,.548,.452))-(facing[:,None]*(lip[:,None]*(.026,.081,.067)+
        under[:,None]*(.028,.034,.035)+aging[:,None]*(.054,.066,.056)))
    write_colors(skin,np.clip(paint,0,1))
    target=surface(xyz,poly_faces(skin))
    roots=(.493,.467,.432)
    draw_brows(tailor,target,lambda p:p,{
        'skin':(.701,.548,.452),'brow':(.493,.471,.442),
        'browLine':[(.014,1.567,.0037),(.024,1.572,.0043),(.036,1.573,.0041),
                    (.048,1.570,.0030),(.058,1.564,.0011)]})
    for obj in objects():
        if obj.name=='Groom | tapered chin beard':
            bpy.data.objects.remove(obj,do_unlink=True)
    for side in (-1,1):
        stroke_ribbon(tailor,target,f'Beard | moustache {side}',side,
            [(.003,1.506,.0012),(.010,1.507,.0033),(.019,1.5055,.0035),(.030,1.502,.0032),
             (.038,1.496,.0017),(.040,1.491,.00045)],roots,.0028)
        stroke_ribbon(tailor,target,f'Beard | sideburn {side}',side,
            [(.061,1.543,.0020),(.063,1.533,.0036),(.062,1.522,.0037),
             (.057,1.511,.0024),(.053,1.504,.00065)],(.527,.505,.469),.0017)
    # One continuous tapered goatee across the chin. Its root stays on the
    # mentolabial plane, separate from the lip and the two moustache ends.
    strokes=[(.000,1.476,.006),(.001,1.471,.012),(.001,1.464,.016),
             (0,1.453,.015),(0,1.442,.012),(.001,1.435,.007),(.001,1.429,.0018)]
    vertices=[]
    count=9
    for row,(center,z,width) in enumerate(strokes):
        for k in range(count):
            u=2*k/(count-1)-1
            x=center+u*width
            z_curve=z-.005*u*u*(1-ramp(row,1,4))
            at,normal,_,_=target.ray_cast(Vector((x,-.27,z_curve)),Vector((0,1,0)),.32)
            if at is None:
                at,normal,_,_=target.find_nearest(Vector((x,-.102,z_curve)))
            vertices.append(at+normal*(.0014+.0041*(1-u*u)*sin(pi*(row+1)/8)))
    faces=[(i,i+1,i+count+1,i+count) for i in range(len(vertices)-count) if i%count<count-1]
    def beard_color(i,_):
        edge=abs(2*(i%count)/(count-1)-1)
        root=1-ramp(i//count,0,4)
        tone=.084*cos(pi*.5*edge)-.077*root+.024*cos(i%count*2.4)
        return (.488+tone,.462+tone,.426+tone)

    obj=tailor.part('Beard | shaped chin beard',vertices,faces,head,beard_color)
    if sum(p.normal.y for p in obj.data.polygons)>0:
        bm=bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
        bm.to_mesh(obj.data)
        bm.free()


def sculpt_neutral(actor, skin):
    if actor=='hwigyeom':
        focus=1.711
        for vertex in skin.data.vertices:
            p=vertex.co
            x=abs(p.x); z=p.z
            root=exp(-(x/.015)**2-((z-focus)/.018)**2)*ramp(-p.y,.107,.138)
            p.y-=.0034*root
            p.z-=.0016*root
        skin.data.update()
        front=surface(mesh_points(skin),poly_faces(skin))
        for obj in objects():
            if not obj.name.startswith('Face Fit | eyebrow'):
                continue
            for vert in obj.data.vertices:
                q=vert.co
                medial=1-ramp(abs(q.x),.019,.038)
                q.x-=(1 if q.x>0 else -1)*.0018*medial
                q.z-=.0034*medial
                hit,n,_,_=front.ray_cast(Vector((q.x,-.28,q.z)),Vector((0,1,0)),.31)
                if hit is not None and hit.y<-.085:
                    vert.co=hit+n*.0016
            obj.data.update()
    if actor=='sodan':
        for vertex in skin.data.vertices:
            p=vertex.co
            x,y,z=p
            jaw=exp(-((abs(x)-.034)/.022)**2-((z-1.427)/.021)**2)*ramp(-y,.033,.098)
            under=exp(-(x/.041)**2-((z-1.399)/.024)**2)*ramp(-y,.027,.086)
            throat=exp(-((z-1.371)/.027)**2)*ramp(-y,.015,.064)
            p.x-=x*(.075*jaw+.065*throat)
            p.y+=.010*under+.006*throat
            p.z+=.0055*under-.002*jaw
        skin.data.update()


def neck_bridge(actor, skin):
    if actor not in ('damheo','sodan'):
        return
    # The caster graft has a genuine open neck ring. Extend the original
    # edge into the collar with three continuous rings and taper into the
    # upper torso weights. The lowest closure is inside the costume.
    bm=bmesh.new()
    bm.from_mesh(skin.data)
    skin_z=min(v.co.z for v in bm.verts)
    edges=[e for e in bm.edges if e.is_boundary and
           all(v.co.z<skin_z+.013 for v in e.verts)]
    if not edges:
        raise ValueError('Open lower neck loop was not found')
    adjacent={}
    for edge in edges:
        a,b=edge.verts
        adjacent.setdefault(a,[]).append(b)
        adjacent.setdefault(b,[]).append(a)
    assert all(len(n)==2 for n in adjacent.values()),actor
    start=min(adjacent,key=lambda v:v.index)
    ring=[start]; node=adjacent[start][0]
    while node is not start:
        ring.append(node)
        node=next(v for v in adjacent[node] if v is not ring[-2])
    assert len(ring)==len(adjacent)
    edge=next(e for e in ring[0].link_edges if ring[1] in e.verts)
    old_face=edge.link_faces[0]
    next_at=next(l for l in old_face.loops if l.vert==ring[0]).link_loop_next.vert
    if next_at==ring[1]:
        ring.reverse()
    group=bm.verts.layers.deform.verify()
    neck=skin.vertex_groups['neck_01'].index
    spine_index=skin.vertex_groups.get('spine_03')
    if spine_index is None:
        spine_index=skin.vertex_groups.new(name='spine_03')
    spine=spine_index.index
    color=bm.loops.layers.color.get(skin.data.color_attributes.active_color.name)
    colors=[next(iter(vert.link_loops))[color][:] for vert in ring] if color else []
    previous=ring
    for depth,width,blend in ((.022,.91,.26),(.050,1.00,.58),(.081,1.19,.94)):
        following=[]
        for v in ring:
            x,y,z=v.co
            rear=ramp(y,-.046,-.004)
            spread=depth*(.13+.77*rear)
            new=bm.verts.new((x*width,y+spread,z-depth))
            source=v[group]
            for idx in source.keys():
                new[group][idx]=source[idx]*(1-blend)
            new[group][neck]=new[group].get(neck,0)+blend*(1-blend)
            new[group][spine]=new[group].get(spine,0)+blend*blend
            following.append(new)
        for i in range(len(ring)):
            j=(i+1)%len(ring)
            face=bm.faces.new((previous[i],previous[j],following[j],following[i]))
            face.material_index=old_face.material_index
            face.smooth=True
            if color:
                for loop,c in zip(face.loops,(colors[i],colors[j],colors[j],colors[i])):
                    loop[color]=c
        previous=following
    closed=bm.faces.new(previous)
    closed.material_index=old_face.material_index
    if color:
        for loop,c in zip(closed.loops,colors):
            loop[color]=c
    bm.normal_update()
    bm.to_mesh(skin.data)
    bm.free()
    skin.data.update()
    print(f'{actor} continued {len(ring)} neck edges through .081 m of skinned surface',flush=True)


def grain_image():
    # U crosses the fibres and V follows their flow. Bend a few broad
    # ribbons, with darker valleys and finer interrupted highlights.
    size=512
    u,v=np.meshgrid(np.arange(size)/size,np.arange(size)/size)
    weave=u + .023*np.sin(2*pi*v) + .009*np.sin(4*pi*v + 2*pi*u)
    valleys=(.5+.5*np.cos(2*pi*(10*weave+.12*np.sin(2*pi*v))))**3.3
    ribbons=.5+.5*np.sin(2*pi*(5*weave+.05*np.sin(2*pi*v)))
    fibers=(.5+.5*np.cos(2*pi*(72*weave+.15*np.sin(4*pi*v))))**2
    grain=.69+.23*ribbons+.11*fibers-.31*valleys + .037*np.sin(2*pi*(31*weave+2*v))
    # Packed sRGB image. Keep the authored vertex colours as the palette.
    colors=np.repeat(np.clip(grain,.34,1.)[:,:,None],4,axis=2).astype(np.float32)
    colors[:,:,3]=1
    image=bpy.data.images.new('Honro R3 • directional hair',size,size,alpha=False)
    image.colorspace_settings.name='sRGB'
    image.pixels.foreach_set(colors.ravel())
    image.pack()
    return image


def section_uv(obj, cap):
    mesh=obj.data
    # Use the same layer name when the release exporter batches the body.
    name='UVMap'
    uv=mesh.uv_layers.get(name) or mesh.uv_layers.new(name=name)
    mesh.uv_layers.active=uv
    points=mesh_points(obj)
    extents=points.max(0)-points.min(0)
    center=points.mean(0)
    rows=len(points)
    if obj.name.startswith('Beard |'):
        columns=9 if 'chin beard' in obj.name else 5
        coords=[(.42*(i%columns)/(columns-1),(i//columns)/(rows//columns-1)) for i in range(rows)]
    elif cap and rows==480:
        columns=40
        coords=[((i%columns)/columns,(i//columns)/11) for i in range(rows)]
    elif rows==42:
        columns=6
        coords=[((i%columns)/columns,(i//columns)/6) for i in range(rows)]
    else:
        # Older tied hair keeps its own topology. The longest direction
        # sets the fibres; the transverse angle wraps around each bundle.
        axis=int(np.argmax(extents))
        a,b=[i for i in range(3) if i!=axis]
        coords=[((atan2(p[a]-center[a],p[b]-center[b])/(2*pi)+1)%1,
                 (p[axis]-points[:,axis].min())/max(.0001,extents[axis])) for p in points]
    for polygon in mesh.polygons:
        ids=list(polygon.loop_indices)
        values=[coords[mesh.loops[i].vertex_index] for i in ids]
        split=max(u for u,v in values)-min(u for u,v in values)>.65
        for i,(u,v) in zip(ids,values):
            uv.data[i].uv=(u+1 if split and u<.35 else u,v)


def hair_material(actor):
    image=grain_image()
    material=bpy.data.materials.new('HCE | Hair fibre')
    material.use_nodes=True
    nodes=material.node_tree.nodes
    wire=material.node_tree.links.new
    principled=nodes.get('Principled BSDF')
    principled.inputs['Roughness'].default_value=.67
    tex=nodes.new('ShaderNodeTexImage')
    tex.image=image
    tex.label='U across the fibres, V toward the tips'
    tex.interpolation='Linear'
    tex.location=(-540,160)
    vertex=nodes.new('ShaderNodeVertexColor')
    vertex.layer_name='Color'
    vertex.location=(-540,-20)
    tint=nodes.new('ShaderNodeMixRGB')
    tint.blend_type='MULTIPLY'
    tint.inputs[0].default_value=1
    tint.location=(-245,160)
    wire(tex.outputs['Color'],tint.inputs[1])
    wire(vertex.outputs['Color'],tint.inputs[2])
    wire(tint.outputs[0],principled.inputs['Base Color'])
    palettes={'seolo':(.252,.227,.204),'hwigyeom':(.228,.203,.175),
              'damheo':(.673,.648,.613),'sodan':(.258,.226,.213)}
    for obj in objects():
        if obj.type!='MESH':
            continue
        beard=obj.name.startswith('Beard |')
        name=obj.name.lower()
        hair=obj.name.startswith(('Groom |','Q3v2 |')) and not any(word in name for word in
             ('ribbon','beard','binding return','rear loose ends')) and any(word in name for word in
             ('scalp','sweep','lock','hair','temple','forehead','crown','knot'))
        if not (hair or beard) or obj.data.color_attributes.active_color is None:
            continue
        if hair:
            colors=vertex_colors(obj)
            light=(colors.mean(1)-colors.mean())*.37
            write_colors(obj,np.clip(np.array(palettes[actor])+light[:,None],0,1))
        section_uv(obj,'scalp' in name)
        obj.data.materials.clear()
        obj.data.materials.append(material)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('actor',choices=ACTORS)
    parser.add_argument('output',type=Path)
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    rig=next(o for o in objects() if o.type=='ARMATURE')
    skin,_=basis_parts()
    sculpt_neutral(args.actor,skin)
    if args.actor=='damheo':
        damheo(Tailor(rig,skin.data.materials[0]),skin)
    neck_bridge(args.actor,skin)
    hair_material(args.actor)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()),compress=True)


if __name__=='__main__':
    main()
