"""Fit the new HM08 skin and Seolo's cut panels to the campaign skeleton.

Run with Blender 4.3, passing the R1 edit file, the MPFB fitting file, and the
output blend after --. All pattern coordinates and weights are in metres.
"""
import argparse
from math import cos, exp, pi, sin, sqrt
import sys
from pathlib import Path

import bpy
from mathutils import Quaternion, Vector
from mathutils.bvhtree import BVHTree


def blend(value, a, b):
    t = max(0, min(1, (value - a) / (b - a)))
    return t*t*(3-2*t)


def mix(a, b, t):
    return a*(1-t)+b*t


def gaussian(x, center, width):
    return exp(-((x-center)/width)**2)


def section_faces(rows, cols, closed):
    return [(r*cols+c,r*cols+(c+1)%cols,(r+1)*cols+(c+1)%cols,(r+1)*cols+c)
            for r in range(rows-1) for c in range(cols if closed else cols-1)]


class Tailor:
    def __init__(self, rig, material):
        self.rig, self.material = rig, material
        collection=bpy.data.collections.new('Seolo | Hair guide curves')
        self.curves=collection
        bpy.context.scene.collection.children.link(collection)
        collection.hide_render=True

    def part(self, name, points, faces, weights, paint):
        data=bpy.data.meshes.new(name)
        data.from_pydata(points,[],faces)
        data.update()
        obj=bpy.data.objects.new(name,data)
        bpy.context.scene.collection.objects.link(obj)
        data.materials.append(self.material)
        color=data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
        colors=[paint(i,Vector(p)) for i,p in enumerate(points)]
        for poly in data.polygons:
            poly.use_smooth=True
            for li in poly.loop_indices:
                color.data[li].color_srgb=(*colors[data.loops[li].vertex_index],1)
        groups={}
        for i,p in enumerate(points):
            for bone,value in weights(i,Vector(p)).items():
                if value<=.0001:
                    continue
                if bone not in groups:
                    groups[bone]=obj.vertex_groups.new(name=bone)
                groups[bone].add([i],value,'REPLACE')
        obj.parent=self.rig
        deform=obj.modifiers.new('56-bone campaign rig','ARMATURE')
        deform.object=self.rig
        return obj

    def joint(self,name):
        return self.rig.data.bones[name].head_local.copy()

    def rings(self,name,rows,count,closed,coordinates,weights,paint):
        points=[coordinates(row,col/(count if closed else count-1))
                for row in rows for col in range(count)]
        return self.part(name,points,section_faces(len(rows),count,closed),weights,paint)

    def strand(self,name,points,width,height,paint):
        guide=bpy.data.curves.new(name,'CURVE')
        guide.dimensions='3D'
        spline=guide.splines.new('BEZIER')
        spline.bezier_points.add(len(points)-1)
        for j,(p,position) in enumerate(zip(spline.bezier_points,points)):
            p.co=position
            p.handle_left_type=p.handle_right_type='AUTO'
            p.radius=width[j]
            p.tilt=.34*sin(j*.67)
        obj=bpy.data.objects.new(name+' | guide',guide)
        self.curves.objects.link(obj)
        obj.hide_set(True)
        bpy.context.view_layer.update()
        rings=[]
        for i,(a,b) in enumerate(zip(spline.bezier_points,spline.bezier_points[1:])):
            for k in range(5):
                t=k/5
                q=1-t
                p=q**3*a.co+3*q*q*t*a.handle_right+3*q*t*t*b.handle_left+t**3*b.co
                v=(3*q*q*(a.handle_right-a.co)+6*q*t*(b.handle_left-a.handle_right)+3*t*t*(b.co-b.handle_left)).normalized()
                normal=Vector((0,-.84,.54))
                transverse=v.cross(normal).normalized()
                if transverse.length<.01:
                    transverse=v.cross(Vector((1,0,0))).normalized()
                transverse.rotate(Quaternion(v,mix(a.tilt,b.tilt,t)))
                normal=transverse.cross(v).normalized()
                rings.append((p,transverse,normal,mix(width[i],width[i+1],t),mix(height[i],height[i+1],t)))
        _,transverse,normal,_,_=rings[-1]
        rings.append((spline.bezier_points[-1].co,transverse,normal,.0005,.0004))
        def at(row,f):
            p,u,v,rx,ry=row
            return p+u*(cos(2*pi*f)*rx)+v*(sin(2*pi*f)*ry)
        return self.rings(name,rings,7,True,at,head,paint)


def head(_i,_p):
    return {'head':1}


def upper(_i,p):
    if p.z<1.17:
        t=blend(p.z,1.015,1.18)
        return {'pelvis':1-t,'spine_02':t}
    t=blend(p.z,1.17,1.34)
    n=blend(p.z,1.383,1.49)*.70
    return {'spine_02':(1-t)*(1-n),'spine_03':t*(1-n),'neck_01':n}


def face_weight(i,p):
    if p.z<1.453:
        return upper(i,p)
    t=blend(p.z,1.444,1.535)
    return {'neck_01':1-t,'head':t}


def field(base,dark,light):
    def paint(i,p):
        v=.52+.3*sin(63*p.x+9*p.z)*cos(12*p.y)+.08*sin(i*.88)
        return tuple(max(0,min(1,c+(v-.52)*(light if v>.52 else dark))) for c in base)
    return paint


OLIVE=(.224,.249,.195)
LINEN=(.64,.563,.459)
HAIR=(.123,.109,.088)
PANTS=(.226,.204,.186)


def fit_skin(path,tailor):
    with bpy.data.libraries.load(str(path),link=False) as (original,loaded):
        loaded.objects=[name for name in original.objects if name.startswith('MPFB |')]
    body=next(x for x in loaded.objects if x.type=='MESH')
    fit_rig=next(x for x in loaded.objects if x.type=='ARMATURE')
    for obj in loaded.objects:
        bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.update()
    isolated=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    copied=bpy.data.meshes.new_from_object(isolated)
    all_points=[v.co.copy() for v in copied.vertices]
    maxz=max(p.z for p in all_points)
    scale=(1.72-.018)/maxz
    fitting=[]
    for p in all_points:
        x,y,z=tuple(p*scale)
        z+=.018
        # A small wider mandibular angle, with a broad masseter transition.
        jaw=gaussian(z,1.511,.031)*gaussian(abs(x),.053,.034)
        brow=gaussian(z,1.620,.022)*gaussian(abs(x),.034,.042)
        nose=gaussian(z,1.578,.038)*gaussian(x,0,.014)
        forward=1/(1+exp((y+.068)/.018))
        lining=1-blend(z,1.395,1.462)
        fitting.append(Vector((x*(1+.053*jaw-.30*lining),y*(1-.34*lining)-.006*brow*forward-.005*nose*forward,
                               z+.012*gaussian(z,1.389,.055))))
    def exposed(p):
        return p.z>1.290 and abs(p.x)<.162
    use=[tuple(f.vertices) for f in copied.polygons if all(exposed(fitting[j]) for j in f.vertices)]
    idx=sorted(set(j for f in use for j in f))
    compact={v:k for k,v in enumerate(idx)}
    points=[fitting[j] for j in idx]
    faces=[tuple(compact[j] for j in f) for f in use]
    skin=(.72,.567,.451)
    def face_paint(_i,p):
        jaw=gaussian(p.z,1.51,.026)*gaussian(abs(p.x),.055,.04)
        brow=gaussian(p.z,1.602,.015)*gaussian(abs(p.x),.032,.036)
        lips=gaussian(p.z,1.542,.005)*gaussian(p.x,0,.028)*blend(-p.y,.069,.09)
        return skin[0]-.055*jaw-.06*brow+.008*lips,skin[1]-.051*jaw-.06*brow-.09*lips,skin[2]-.043*jaw-.04*brow-.06*lips
    skin_mesh=tailor.part('Q2 | Formed face and neck',points,faces,face_weight,face_paint)
    reduce=skin_mesh.modifiers.new('Trim redundant face triangles','DECIMATE')
    reduce.ratio=.55
    bpy.context.view_layer.objects.active=skin_mesh
    bpy.ops.object.modifier_move_up(modifier=reduce.name)
    bpy.ops.object.modifier_apply(modifier=reduce.name)

    # Keep the full fresh, morphed authoring anatomy available in its own
    # scene. The dressed export uses the exposed face and neck subset.
    study=bpy.data.scenes.new('Q2 | Fitted MPFB anatomy')
    for obj in (body,fit_rig):
        study.collection.objects.link(obj)
        bpy.context.scene.collection.objects.unlink(obj)
    study['Fitting']='Original fitted mesh and readable MPFB shape keys'
    bvh=BVHTree.FromPolygons(points,faces)
    return bvh


def robe(tailor):
    # Ring sections, from sash to neck. x and y are the width/depth of
    # the cut garment. The facing follows the front edges independently.
    levels=[(1.007,.146,.114,.002),(1.053,.153,.117,.004),
            (1.124,.158,.129,.007),(1.198,.172,.139,.008),
            (1.267,.191,.141,.011),(1.332,.203,.134,.014),
            (1.376,.188,.112,.014),(1.412,.128,.086,.01),(1.465,.068,.063,.004)]
    def point(row,theta,allowance=0):
        z,w,d,y=row
        fold=(.005*sin(6*theta+12*z)+.003*sin(11*theta-7*z))*blend(z,1.045,1.24)
        return ((w+fold+allowance)*sin(theta),y-(d+fold+allowance)*cos(theta),z)
    tailor.rings('Q2 | Jacket back',levels,24,False,
                  lambda r,t:point(r,mix(1.53,4.753,t)),upper,field(OLIVE,.13,.14))
    def undercollar(r,t):
        u=2*t-1
        z=mix(1.257,1.400+.064*abs(u),r)
        width=mix(.114,.079,r)
        front=mix(.132,.091,r)-.024*abs(u)**1.5
        return u*width,-front,z
    tailor.rings('Q2 | Folded inner collar',[i/10 for i in range(11)],20,False,
                 undercollar,upper,field((.604,.531,.433),.15,.15))
    for sign,label in ((1,'left overlap'),(-1,'right underlap')):
        def start(z):
            return sign*(.97*blend(z,1.265,1.465)-(.52 if sign>0 else .30)*(1-blend(z,1.165,1.36)))
        def direction(t):
            return t if sign>0 else 1-t
        tailor.rings('Q2 | Jacket '+label,levels,20,False,
                     lambda r,t:point(r,mix(start(r[0]),sign*1.59,direction(t)),(.012 if sign>0 else .004)),
                     upper,field(OLIVE if sign>0 else (.194,.218,.167),.12,.14))
        tailor.rings('Q2 | Linen facing '+label,levels if sign>0 else levels[4:],5,False,
                     lambda r,t:point(r,start(r[0])+sign*direction(t)*(.19+.24*blend(r[0],1.27,1.45)),.016 if sign>0 else .009),
                     upper,field(LINEN,.17,.16))

    strap=[(1.016,-.117),(1.065,-.083),(1.137,-.037),(1.212,.016),(1.299,.079),(1.361,.129),
           (1.395,.142),(1.42,.119),(1.401,.125),(1.358,.114),(1.293,.089),(1.23,.075),
           (1.158,.046),(1.08,.014),(1.026,-.007)]
    def harness(row,t):
        i,z,x=row
        v=mix(-.017,.017,t)
        for base,cap in zip(levels,levels[1:]):
            if z<=cap[0]: break
        a=blend(z,base[0],cap[0]);w=mix(base[1],cap[1],a);d=mix(base[2],cap[2],a);y=mix(base[3],cap[3],a)
        section=sqrt(max(.09,1-((x+v)/w)**2))
        angle=mix(-pi/2,pi/2,blend(i,6,9));r=cos(angle)
        radial=sin(angle)
        return x+v,y+radial*(d*section+.025),z+.013*r
    tailor.rings('Q2 | Quiver harness re-cut',[(i,*row) for i,row in enumerate(strap)],7,False,
                 harness,upper,field((.255,.176,.125),.15,.14))
    sash=[(1.015,.151,.122), (1.027,.169,.13), (1.046,.174,.134),
          (1.069,.163,.125),(1.088,.155,.124)]
    tailor.rings('Q2 | Compression of waist sash',sash,34,True,
                 lambda r,t:(r[1]*sin(t*2*pi),.004-r[2]*cos(t*2*pi),r[0]+.008*sin(t*2*pi+.7)),
                 upper,field((.193,.128,.099),.13,.13))
    rind=[(1.034,.175,.136),(1.049,.176,.137),(1.06,.17,.132)]
    tailor.rings('Q2 | Russet binding',rind,34,True,
                 lambda r,t:(r[1]*sin(t*2*pi),.004-r[2]*cos(t*2*pi),r[0]-.013*sin(t*2*pi-.5)),
                 upper,field((.32,.139,.097),.13,.18))
    binding=[(1.057,.173,.133),(1.070,.170,.130),(1.077,.165,.128)]
    tailor.rings('Q2 | Upper sash return',binding,34,True,
                 lambda r,t:(r[1]*sin(t*2*pi),.004-r[2]*cos(t*2*pi),r[0]+.010*sin(t*2*pi+.4)),
                 upper,field((.278,.105,.072),.13,.13))


def limbs(tailor):
    for s,sign in [('l',1),('r',-1)]:
        shoulder,elbow,wrist=(tailor.joint(n+'_'+s) for n in ('upperarm','lowerarm','hand'))
        def arm_coords(r,f):
            t,rx,ry,c=r
            ray=(elbow-shoulder if t<.91 else (elbow-shoulder).lerp(wrist-elbow,.43))
            anchor=shoulder.lerp(elbow,t)
            if t>1:
                anchor=elbow.lerp(wrist,t-1)
            axis=ray.normalized()
            fore=axis.cross(Vector((0,0,sign))).normalized()
            side=axis.cross(fore)
            angle=2*pi*f
            fold=1+c*(.65*cos(3*angle+.41*t)+.36*sin(5*angle-5*t))
            p=anchor+fore*(rx*cos(angle)*fold)+side*(ry*sin(angle)*fold)
            p.z-=.013*sin(pi*min(max(t,0),1))
            return p
        def skin(i,_p):
            t=0 if i<0 else rows[i//20][0]
            joint=blend(t,.78,1.23)
            attach=.34*(1-blend(t,-.28,.19))
            return {'clavicle_'+s:attach,'upperarm_'+s:(1-attach)*(1-joint),'lowerarm_'+s:(1-attach)*joint}
        rows=[(-.51,.004,.006,0),(-.34,.052,.059,.02),(-.16,.069,.074,.04),(.04,.077,.083,.07),(.43,.083,.088,.09),
              (.70,.090,.098,.12),(.88,.105,.109,.15),(.94,.103,.103,.12),(.90,.093,.090,.09)]
        tailor.rings('Q2 | Cut over-sleeve '+s,rows,20,True,arm_coords,skin,field(OLIVE,.18,.16))
        rows=[(.64,.069,.067,.01),(.8,.074,.069,.12),(1.02,.080,.074,.13),(1.11,.073,.069,.15),
              (1.21,.057,.057,.14),(1.28,.047,.051,.14),(1.31,.045,.046,.05)]
        tailor.rings('Q2 | Gathered linen sleeve '+s,rows,20,True,arm_coords,skin,field(LINEN,.26,.18))

        hip,knee,ankle=(tailor.joint(n+'_'+s) for n in ('thigh','calf','foot'))
        rows=[(-.04,.111,.109,.03),(.04,.116,.108,.08),(.18,.111,.106,.11),(.36,.107,.100,.13),
              (.52,.110,.092,.14),(.68,.102,.086,.16),(.84,.089,.075,.15),
              (1.00,.089,.081,.14),(1.16,.075,.072,.17),(1.29,.060,.067,.12),(1.41,.062,.069,.10)]
        def trouser(r,h):
            t,rx,ry,ripple=r
            p=hip.lerp(knee,t) if t<=1 else knee.lerp(ankle,t-1)
            q=2*pi*h
            wave=1+ripple*(.75*sin(q*3+t*6)+.27*sin(q*6-t*11))
            return p+Vector((sin(q)*rx*wave,-cos(q)*ry*wave,0))
        def leg_skin(i,_p):
            t=rows[i//22][0]
            calf=blend(t,.63,1.23)
            waist=.45*(1-blend(t,-.04,.25))
            return {'pelvis':waist,'thigh_'+s:(1-waist)*(1-calf),'calf_'+s:calf}
        tailor.rings('Q2 | Trousers with gathered knee '+s,rows,22,True,trouser,leg_skin,field(PANTS,.21,.18))


def panels(tailor):
    # Centre-front linen faces the underlap, with its own shorter side and
    # longer rear folds. The left and right coat pieces can be moved apart.
    patterns=[
        ('Linen underlap',-.58,.37,.433,.530,LINEN,.001),
        ('Left wrap',.21,1.52,.587,.471,OLIVE,.018),
        ('Right wrap',-1.50,-.30,.515,.657,(.19,.218,.170),.017),
        ('Rear linen gore',2.85,3.52,.448,.458,(.44,.387,.321),.004),
        ('Split back left',1.43,2.96,.565,.447,(.20,.219,.166),.012),
        ('Split back right',-2.96,-1.48,.495,.581,(.23,.244,.181),.009)]
    for name,lo,hi,hem_a,hem_b,base,margin in patterns:
        def cut(t,u):
            theta=mix(lo,hi,u)+sin(pi*t)*sin(pi*u)*.065
            ripple=(.012*sin(5*pi*u+.9*t)+.006*sin(9*pi*u-1.7*t))*blend(t,.04,.6)
            z=mix(1.041,mix(hem_a,hem_b,u)-.016*sin(pi*u),t)
            flare=1-(1-t)**2.1
            x=(mix(.145,.265,flare)+margin+ripple)*sin(theta)
            y=.009-(mix(.116,.205,flare)+margin+ripple)*cos(theta)-.018*t*t
            return (x,y,z)
        def weights(_i,p):
            t=.93*blend(1.045-p.z,.019,.325)
            left=blend(p.x,-.054,.054)
            return {'pelvis':1-t,'thigh_l':t*left,'thigh_r':t*(1-left)}
        # Topology runs from the hem to the waist so the outside faces out.
        tailor.rings('Q2 | '+name,[i/7 for i in range(7,-1,-1)],18,False,cut,weights,field(base,.19,.16))


def grooming(tailor,bvh):
    def surface(x,z):
        hit,_,_,_=bvh.ray_cast(Vector((x,-.43,z)),Vector((0,1,0)),.7)
        return hit.y if hit is not None else -.096
    for sign,label in ((1,'L'),(-1,'R')):
        def lid(t,f):
            x=sign*mix(.020,.052,t)
            z=1.6065+.003*sin(pi*t)+.004*t+(f-.5)*(.002+.006*sin(pi*t))
            y=surface(x,1.6055+.005*t)-.0009
            return x,y,z
        tailor.rings('Q2 | Quiet eye line '+label,[i/13 for i in range(14)],4,False,
                     lid,head,lambda i,p:(.17,.127,.10) if i%4>0 else (.30,.22,.164))
        def brow(t,f):
            x=sign*mix(.016,.060,t)
            z=1.624+(.006*sin(pi*t))+.003*t-(f-.45)*(.006*sin(pi*t)**.6+.0008)
            return x,surface(x,z)-.0014,z
        tailor.rings('Q2 | Directional brow '+label,[i/11 for i in range(12)],4,False,
                     brow,head,field((.245,.18,.128),.1,.11))
    def hair_color(i,p):
        v=.027*sin((i%7)*pi/3)**2+.018*sin(p.y*48+p.z*21)
        return tuple(c+v for c in HAIR)
    center=Vector((0,-.020,1.617))
    def cap(r,t):
        phi=2*pi*t
        front=(1+cos(phi))*.5
        boundary=mix(1.98,1.06,front**1.9)+.10*sin(phi+.35)*front
        a=mix(.035,boundary,r)
        direction=Vector((sin(a)*sin(phi),-sin(a)*cos(phi),cos(a))).normalized()
        hit,_,_,d=bvh.ray_cast(center,direction,.28)
        if hit is None:
            d=.092
        inset=.0035+.010*blend(1-r,0,.50)+.003*sin(6*phi+4*r)
        return center+direction*(d+inset)
    tailor.rings('Q2 | Shaped scalp and sideburns',[i/14 for i in range(15)],44,True,cap,head,hair_color)
    # Leave curved guide splines in the authoring file for adjustable taper.
    locks=[
      ('Swoop dominant',[(.050,-.067,1.717),(.018,-.103,1.720),(-.028,-.121,1.679),(-.060,-.121,1.630),(-.065,-.111,1.591)],[.020,.027,.021,.012,0]),
      ('Lead lock',[(.041,-.085,1.728),(.008,-.127,1.703),(-.020,-.136,1.669),(-.040,-.132,1.626)],[.014,.018,.010,0]),
      ('Opposite temple',[(.043,-.078,1.710),(.069,-.089,1.690),(.082,-.094,1.641),(.073,-.112,1.592)],[.013,.018,.011,0]),
      ('Nape left',[(-.057,.010,1.681),(-.077,.033,1.636),(-.058,.050,1.575),(-.057,.072,1.551)],[.019,.023,.009,0]),
      ('Nape right',[(.061,.010,1.667),(.073,.045,1.631),(.062,.064,1.588),(.038,.075,1.557)],[.018,.019,.010,0]),
      ('Gathered knot',[(.004,.031,1.714),(.011,.080,1.748),(-.008,.099,1.761),(-.018,.118,1.743),(-.016,.129,1.701)],[.025,.035,.035,.025,0]),
      ('Fold over tie',[(.018,.051,1.723),(.005,.094,1.759),(-.028,.105,1.748),(-.037,.124,1.711)],[.013,.023,.021,0]),
      ('Knot lower curl',[(-.013,.058,1.716),(-.027,.105,1.744),(-.013,.117,1.719),(.010,.126,1.682)],[.014,.023,.016,0])]
    for name,points,width in locks:
        tailor.strand('Q2 | '+name,points,width,[w*.54 for w in width],hair_color)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ('base','mpfb','output'):
        parser.add_argument(name,type=Path)
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    if args.base.resolve()==args.output.resolve():
        parser.error('Use a separate output blend.')
    bpy.ops.wm.open_mainfile(filepath=str(args.base.resolve()))
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    material=bpy.data.objects['Jacket'].data.materials[0]
    tailor=Tailor(rig,material)
    bvh=fit_skin(args.mpfb.resolve(),tailor)
    for name in ('Face and throat','Eyes','Left brow','Right brow','Crown and nape','Asymmetric forelock',
                 'Hair tie and knot','Swept topknot','Jacket','Jacket cuff facings','Inner neckline',
                 'Crossed lapel facing','Waist sash','Linen sleeves','Underskirt','Left robe panel',
                 'Right robe panel','Back robe panel','Trousers','Quiver harness'):
        bpy.data.objects.remove(bpy.data.objects[name],do_unlink=True)
    bpy.context.scene['Source fitted skin']='Blender 4.3.2 | MPFB 2.0.18 | fresh HM08'
    robe(tailor)
    limbs(tailor)
    panels(tailor)
    grooming(tailor,bvh)
    bpy.ops.wm.save_as_mainfile(filepath=str(args.output.resolve()))


if __name__=='__main__':
    main()
