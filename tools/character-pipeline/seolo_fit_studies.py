"""Reproduce the archived P0 Studio alternative or pinned panel experiment."""

import argparse
from math import exp
from pathlib import Path
import sys

import bpy


def studio(source,output):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    names=['GEO-body_male_realistic','GEO-body_male_realistic.eye.L','GEO-body_male_realistic.eye.R']
    with bpy.data.libraries.load(str(source),link=False) as (available,received):
        if not all(name in available.objects for name in names):
            raise ValueError('Expected Blender Studio v1.4.1 Realistic Male and both eyes')
        received.objects=names
    parts=[]
    for obj in received.objects:
        bpy.context.collection.objects.link(obj)
        bpy.context.view_layer.update()
        for mod in obj.modifiers:
            if mod.type=='MULTIRES': mod.levels=0
        ev=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh=bpy.data.meshes.new_from_object(ev)
        mesh.transform(ev.matrix_world)
        part=bpy.data.objects.new('Studio | '+obj.name,mesh)
        parts.append(part)
        bpy.context.collection.objects.link(part)
        bpy.data.objects.remove(obj,do_unlink=True)
    body=parts[0]
    p=[v.co for v in body.data.vertices]
    bounds=[(min(x[i] for x in p),max(x[i] for x in p)) for i in range(3)]
    sx=(bounds[0][0]+bounds[0][1])/2
    yfoot=sum(v.y for v in p if v.z<bounds[2][0]+.02)/len([v for v in p if v.z<bounds[2][0]+.02])
    sz=bounds[2][0]
    k=(1.72-.018)/(bounds[2][1]-sz)
    for part in parts:
        part.data.materials.clear()
        base=part.shape_key_add(name='Studio base · normalized')
        shape=part.shape_key_add(name='Seolo · chest taper and brow to jaw')
        for v,b,d in zip(part.data.vertices,base.data,shape.data):
            b.co.x=(v.co.x-sx)*k; b.co.y=(v.co.y-yfoot)*k+.008; b.co.z=(v.co.z-sz)*k+.018
            x,y,z=b.co
            core=exp(-((z-1.17)/.24)**2)*exp(-(x/.185)**6)
            jaw=exp(-((z-1.506)/.045)**2)
            brow=exp(-((z-1.635)/.035)**2)
            frontal=1/(1+exp((y+.035)/.019))
            d.co=(x*(1-.095*core+.062*jaw),y*(1-.115*core)-.009*brow*frontal+.005*jaw*frontal,z)
        shape.value=1
        for face in part.data.polygons: face.use_smooth=True
    print('Studio normalized from',bounds,'vertices',len(body.data.vertices))
    bpy.ops.wm.save_as_mainfile(filepath=str(output))


def pinned_drape(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    s=bpy.context.scene
    cloth=bpy.data.objects['Q2 | Left wrap']
    mesh=cloth.data
    pin=cloth.vertex_groups.new(name='Sash pinned for drape')
    pin.add([v.index for v in mesh.vertices if v.co.z>1.006],1,'REPLACE')
    for m in list(cloth.modifiers):cloth.modifiers.remove(m)
    cloth.parent=None
    sim=cloth.modifiers.new('Pinned cloth test','CLOTH')
    sim.settings.vertex_group_mass=pin.name
    sim.settings.quality=6
    sim.settings.tension_stiffness=24
    sim.settings.compression_stiffness=20
    sim.settings.bending_stiffness=.35
    s.frame_set(1)
    p1=[v.co.copy() for v in mesh.vertices]
    for f in range(2,31):
        s.frame_set(f)
        e=cloth.evaluated_get(bpy.context.evaluated_depsgraph_get());_=e.data.vertices[0].co.x
    p2=[v.co.copy() for v in e.data.vertices]
    hem=[i for i,v in enumerate(p1) if v.z<.57]
    print('Drape 30 frames, hem lateral width flat vs simulated',*(round(max(p[i].x for i in hem)-min(p[i].x for i in hem),4) for p in (p1,p2)))
    print('Drape hem y clearance flat vs simulated',*(round(min(p[i].y for i in hem),4) for p in (p1,p2)))
    print('Drape mean displacement',sum((p2[i]-p1[i]).length for i in hem)/len(hem))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    subcommands=parser.add_subparsers(dest='mode',required=True)
    studio_parser=subcommands.add_parser('studio')
    studio_parser.add_argument('bundle',type=Path)
    studio_parser.add_argument('output',type=Path)
    drape_parser=subcommands.add_parser('drape')
    drape_parser.add_argument('cut',type=Path)
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    if args.mode=='studio':
        studio(args.bundle.resolve(),args.output.resolve())
    else:
        pinned_drape(args.cut.resolve())


if __name__=='__main__':
    main()
