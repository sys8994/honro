"""Measure the live fitted anatomy, deform rig and cut patterns in bind space."""

import argparse
import json
from pathlib import Path
import sys

import bpy


def horizontal_section(points,edges,height,half_width):
    hits=[]
    for i,j in edges:
        a,b=points[i],points[j]
        if (a.z<height)==(b.z<height):
            continue
        point=a.lerp(b,(height-a.z)/(b.z-a.z))
        if abs(point.x)<=half_width:
            hits.append(point)
    if not hits:
        raise ValueError(f'No section at {height:.3f} metres')
    def span(axis):
        return round(max(p[axis] for p in hits)-min(p[axis] for p in hits),5)
    return {'widthM':span(0),'depthM':span(1),'edgeSamples':len(hits)}


def coords(objects):
    points=[]
    edges=[]
    for obj in objects:
        first=len(points)
        points.extend(obj.matrix_world@v.co for v in obj.data.vertices)
        edges.extend((first+i,first+j) for i,j in (e.vertices for e in obj.data.edges))
    return points,edges


def spans(rig,factor=1):
    def across(path):
        return round((rig.data.bones[path+'_l'].head_local-rig.data.bones[path+'_r'].head_local).length*factor,5)
    def length(*paths):
        return round(sum(rig.data.bones[p].length for p in paths)*factor,5)
    return {'shouldersM':across('upperarm'),'hipsM':across('thigh'),
            'armChainM':length('upperarm_l','lowerarm_l'),'legChainM':length('thigh_l','calf_l')}


def measure():
    main=bpy.context.scene
    fit=bpy.data.scenes['Q2 | Fitted MPFB anatomy']
    bpy.context.window.scene=fit
    mesh=next(o for o in fit.objects if o.type=='MESH').evaluated_get(bpy.context.evaluated_depsgraph_get())
    fit_objects=[mesh]
    points,edges=coords(fit_objects)
    factor=(1.72-.018)/max(p.z for p in points)
    mpfb_sections={str(h):horizontal_section([p*factor for p in points],edges,h-.018,w)
                   for h,w in ((1.21,.17),(1.03,.16),(.94,.20))}
    fit_rig=next(o for o in fit.objects if o.type=='ARMATURE')
    bpy.context.window.scene=main
    jacket=[o for o in main.objects if o.type=='MESH' and o.name.startswith('Q2 | Jacket ')]
    points,edges=coords(jacket)
    outer={str(h):horizontal_section(points,edges,h,.25) for h in (1.21,1.047)}
    face=bpy.data.objects['Q2 | Formed face and neck']
    points,_=coords([face])
    chin=min(p.z for p in points if abs(p.x)<.014 and p.y<-.086 and p.z>1.465)
    crown=max(p.z for p in points)
    rig=next(o for o in main.objects if o.type=='ARMATURE')
    return {'fittedMPFB':{'sections':mpfb_sections,'joints':spans(fit_rig,factor)},
            'campaign':{'joints':spans(rig),'outerJacket':outer,'faceCrownM':round(crown,5),
                        'chinM':round(chin,5),'visibleHeadUnits':round(crown/(crown-chin),3)}}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('blend',type=Path)
    opts=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    bpy.ops.wm.open_mainfile(filepath=str(opts.blend.resolve()))
    print(json.dumps(measure(),indent=2))


if __name__=='__main__':
    main()
