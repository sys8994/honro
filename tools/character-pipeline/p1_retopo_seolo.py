"""Build Seolo's lower-density pattern meshes around silhouette and bend stations."""

import argparse
from math import exp
from pathlib import Path
import sys

import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from p1_bake_seolo import CLOTH
from pattern_mesh import section_faces

# Representative inside/outside fold stations of the tailored panels.
# They carry hems, seams, the elbow return or the patella, not even tessellation.
STATIONS={
    'jacket':((0,1,2,3,4,5,6,7,8),(0,1,3,5,6,7,8),(0,1,3,5,7,8)),
    'outer sleeve':((0,1,2,4,5,6,7,8),(0,1,3,5,6,7,8),(0,2,4,6,7,8)),
    'linen sleeve':((0,1,2,3,4,5,6),(0,1,2,4,5,6),(0,2,3,5,6)),
    'trousers':((0,1,2,4,6,7,8,9,10),(0,1,3,5,7,8,10),(0,2,4,6,7,9,10)),
    'hem':((0,1,2,3,4,5,7),(0,1,3,5,7),(0,2,4,5,7)),
    'lapel':((0,1,2,3,4,5,6,7,8),(0,1,2,3,4,5,6,8),(0,1,3,4,5,6,8)),
}
PRESETS={12000:0,8000:1,6000:2}


def spaced(length,amount,closed):
    end=length if closed else length-1
    return [round(i*end/(amount if closed else amount-1)) for i in range(amount)]


def pattern_mesh(obj,columns,closed,rows,keep_columns,hard_rows=()):
    source=obj.data
    keep=spaced(columns,keep_columns,closed)
    triangles=section_faces(len(rows),len(keep),closed)
    indices=[row*columns+column for row in rows for column in keep]
    # Vertices at the silhouette, seam and articulated bend map one-to-one to
    # their fitted weights. New quad spans remove subdivision interior to them.
    points=[source.vertices[i].co.copy() for i in indices]
    group_names=[group.name for group in obj.vertex_groups]
    weights=[[(g.group,g.weight) for g in source.vertices[i].groups] for i in indices]
    colors={}
    paint=source.color_attributes.get('Color')
    if paint:
        for loop in source.loops:
            colors.setdefault(loop.vertex_index,paint.data[loop.index].color_srgb[:])
    uv=source.uv_layers.active
    uv_min=uv_max=None
    if uv:
        uv_min=tuple(min(loop.uv[i] for loop in uv.data) for i in (0,1))
        uv_max=tuple(max(loop.uv[i] for loop in uv.data) for i in (0,1))
    old_row_count=len(source.vertices)//columns-1
    new=bpy.data.meshes.new(obj.name+' | shaped topology')
    new.from_pydata(points,[],triangles)
    new.update()
    if obj.name.startswith('P1 | ') and bpy.data.objects.get(obj.name+' | guide'):
        new['guide_sampling']=indices
    for material in source.materials:
        new.materials.append(material)
    obj.data=new
    groups=[obj.vertex_groups.new(name=name) for name in group_names]
    for vertex,entries in enumerate(weights):
        for group,weight in entries:
            groups[group].add([vertex],weight,'REPLACE')
    attr=new.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER') if paint else None
    uv_out=new.uv_layers.new(name=uv.name) if uv else None
    npoly_columns=len(keep) if closed else len(keep)-1
    for poly in new.polygons:
        row,col=divmod(poly.index,npoly_columns)
        poly.use_smooth=row not in hard_rows
        for li in poly.loop_indices:
            i=new.loops[li].vertex_index
            if attr:
                attr.data[li].color_srgb=colors.get(indices[i],(1,1,1,1))
        if uv_out:
            x1,x2=keep[col],keep[(col+1)%len(keep)] if col+1<len(keep) else columns
            y1,y2=rows[row],rows[row+1]
            for li,(x,y) in zip(poly.loop_indices,((x1,y1),(x2,y1),(x2,y2),(x1,y2))):
                u=x/(columns if closed else columns-1)
                v=y/old_row_count
                uv_out.data[li].uv=(uv_min[0]+u*(uv_max[0]-uv_min[0]),uv_min[1]+v*(uv_max[1]-uv_min[1]))


def silk_type(name):
    if name.startswith('Q2 | Jacket '):return 'jacket'
    if 'over-sleeve' in name:return 'outer sleeve'
    if 'linen sleeve' in name:return 'linen sleeve'
    if 'Trousers' in name:return 'trousers'
    if name.endswith('crossed lapel'):return 'lapel'
    if name.split(' | ')[-1] in {'Linen underlap','Right wrap','Left wrap','Rear linen gore','Split back left','Split back right'}:return 'hem'
    return None


def reduce_detail(obj,ratio):
    bpy.context.view_layer.objects.active=obj
    reduce=obj.modifiers.new('Reduce local detail; retain bend weights','DECIMATE')
    reduce.ratio=ratio
    bpy.ops.object.modifier_move_to_index(modifier=reduce.name,index=0)
    bpy.ops.object.modifier_apply(modifier=reduce.name)


def rebuild(index):
    scene=bpy.context.scene
    count=0
    for obj in list(scene.objects):
        if obj.type!='MESH':
            continue
        name=obj.name
        if name in CLOTH:
            original,closed,_roughness=CLOTH[name]
            full=len(obj.data.vertices)//original
            family=silk_type(name)
            rows=STATIONS[family][index] if family else spaced(full,max(3,round(full*(.84,.74,.61)[index])),False)
            columns=max(5 if closed else 3,round(original*(.66,.53,.40)[index]))
            if family=='lapel':
                columns=(10,8,7)[index]
            if name=='Q2 | Quiver harness re-cut':
                rows=tuple(range(full))
                columns=5
                # Keep the strip above the new lapel and upper chest on both sides.
                for vertex in obj.data.vertices:
                    y,z=vertex.co.y,vertex.co.z
                    if abs(y)>.045:
                        vertex.co.y+=.014*(1 if y>0 else -1)*exp(-((z-1.295)/.200)**2)
            # A small flat return at the cuff articulates the overlap in profile.
            edges=(len(rows)-2,) if family=='outer sleeve' else ()
            pattern_mesh(obj,original,closed,rows,columns,edges)
        elif name=='Q2 | Shaped scalp and sideburns':
            pattern_mesh(obj,44,True,spaced(15,(11,9,9)[index],False),(25,19,19)[index])
        elif name.endswith(('L','R')) and name.startswith(('Q2 | Quiet eye','Q2 | Directional brow')):
            length=len(obj.data.vertices)//4
            pattern_mesh(obj,4,False,spaced(length,(8,6,5)[index],False),(3,3,2)[index])
        elif (guide:=bpy.data.objects.get(name+' | guide')) and guide.type=='CURVE':
            length=len(obj.data.vertices)//7
            clear_edge=any(part in name for part in ('Swoop dominant','Temple wisp','Gathered knot','Loose rear tuft'))
            sides=5 if index==0 or clear_edge else 4
            subsample=(.68,.53,.53 if clear_edge else .45)[index]
            pattern_mesh(obj,7,True,spaced(length,max(5,round(length*subsample)),False),sides)
        elif name=='Q2 | Formed face and neck':
            # Keep the fitted jaw and broad cheek plane; deep mouth and ear folds
            # should not take precedence over the eye bridge and visible profile.
            for v in obj.data.vertices:
                x,y,z=v.co
                broad=exp(-((abs(x)-.053)/.029)**2-((z-1.565)/.034)**2)
                v.co.y-=.003*broad
                jaw=exp(-((abs(x)-.039)/.026)**2-((z-1.51)/.029)**2)
                v.co.x+=.0035*jaw*(1 if x>0 else -1)
            reduce_detail(obj,(.375,.267,.227)[index])
        elif name in {'Hands','Forearm wraps','Boots','SeoloQuiver'}:
            reduce_detail(obj,(.57,.374,.253)[index])
        elif name=='SeoloBow' and index>0:
            reduce_detail(obj,(1,.92,.75)[index])
        # Prevent publishing unweighted patches when generating a new topology.
        if any(modifier.type=='ARMATURE' for modifier in obj.modifiers):
            if any(not vertex.groups for vertex in obj.data.vertices):
                raise ValueError(f'{name}: missing weights after retopology')
        obj.data.calc_loop_triangles()
        count+=len(obj.data.loop_triangles)
    print(f'Reshaped skinned character and equipment: {count:,} triangles',flush=True)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('input',type=Path)
    p.add_argument('output',type=Path)
    p.add_argument('--target',type=int,choices=tuple(PRESETS),required=True)
    p.add_argument('--relief-study',type=Path,help='Preserve the dense sculpt and 1K bake in the editable file')
    opts=p.parse_args(sys.argv[sys.argv.index('--')+1:])
    bpy.ops.wm.open_mainfile(filepath=str(opts.input.resolve()))
    rebuild(PRESETS[opts.target])
    if opts.relief_study:
        with bpy.data.libraries.load(str(opts.relief_study.resolve())) as (available,loaded):
            loaded.scenes=[name for name in available.scenes if name.startswith('P1 | Dense cut')]
            loaded.images=[name for name in available.images if name.startswith('Seolo cloth ')]
        for image in loaded.images:
            image.use_fake_user=True
    bpy.ops.wm.save_as_mainfile(filepath=str(opts.output.resolve()))


if __name__=='__main__':
    main()
