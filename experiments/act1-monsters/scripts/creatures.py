"""Author and export Yeonmok creatures from anatomical sections and keyed rigs.

Run in Blender. The .blend retains the skin, bones and named Actions.
Blender -Y is forward. Coordinates are meters and the origin is the ground anchor.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
TAU = math.tau
DPI = 40
ACTIONS = {'Idle': 39, 'Walk': 25, 'Prepare': 19, 'Attack': 12, 'Recover': 18, 'Hurt': 15, 'Death': 29}


def shade(value):
    value = value / 255
    return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4


def tone(hex_color):
    return tuple(shade(int(hex_color[n:n + 2], 16)) for n in (0, 2, 4))


def mix(first, second, amount):
    return tuple(a + (b - a) * amount for a, b in zip(first, second))


def clamp(x, lo=0, hi=1):
    return max(lo, min(x, hi))


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


class Skin:
    def __init__(self):
        self.vertices, self.faces, self.colors, self.weights = [], [], [], []
        self.facets = set()
        self.emission = None

    def point(self, coord, color, bones):
        p = len(self.vertices)
        self.vertices.append(tuple(coord))
        self.colors.append(color)
        self.weights.append(bones if isinstance(bones, dict) else {bones: 1})
        return p

    def loft(self, rows, sides=12, *, flat=False, profile=None):
        """Sweep section widths through jaw, rib cage or taper, using the local centerline."""
        rings = []
        for i, (center, wide, deep, bones, colors) in enumerate(rows):
            before = Vector(rows[max(i - 1, 0)][0])
            after = Vector(rows[min(i + 1, len(rows) - 1)][0])
            along = (after - before).normalized()
            axis = Vector((1, 0, 0) if abs(along.x) < .8 else (0, 1, 0))
            u = (axis - along * axis.dot(along)).normalized()
            v = along.cross(u).normalized()
            ring = []
            for j in range(sides):
                a = TAU * j / sides
                p = Vector(center) + u * wide * math.cos(a) + v * deep * math.sin(a)
                if profile is not None:
                    p=profile(p,i)
                color = colors(p, j) if callable(colors) else colors
                ring.append(self.point(p, color, bones))
            rings.append(ring)
        first_face=len(self.faces)
        self.faces.append(tuple(reversed(rings[0])))
        for first, second in zip(rings, rings[1:]):
            for j in range(sides):
                k = (j + 1) % sides
                self.faces.append((first[j], first[k], second[k], second[j]))
        self.faces.append(tuple(rings[-1]))
        if flat:
            self.facets.update(range(first_face,len(self.faces)))

    def tube(self, nodes, wide, deep, bones, color, sides=8):
        self.loft(list(zip(nodes, wide, deep, bones, (color,) * len(nodes))), sides)

    def feather(self, quill, tip, breadth, bone, color, thickness=.014):
        start, end = Vector(quill), Vector(tip)
        sideline = (end - start).cross(Vector((0, 0, 1))).normalized()
        offsets = [(0, 0), (.22, -.48), (.68, -.35), (1, 0), (.76, .42), (.27, .43)]
        edge = [self.point(start.lerp(end, t) + sideline * breadth * side, color, bone) for t, side in offsets]
        ridge = self.point(start.lerp(end, .43) + Vector((0, 0, thickness)), mix(color, tone('66666a'), .21), bone)
        lower = self.point(start.lerp(end, .43) - Vector((0, 0, thickness * .4)), color, bone)
        for i, a in enumerate(edge):
            b = edge[(i + 1) % len(edge)]
            self.faces.extend(((a, b, ridge), (b, a, lower)))

    def bind(self, name, rig):
        data = bpy.data.meshes.new(name)
        data.from_pydata(self.vertices, [], self.faces)
        data.update()
        obj = bpy.data.objects.new(name, data)
        bpy.context.collection.objects.link(obj)
        obj.parent = rig
        modifier = obj.modifiers.new('Anatomical skin', 'ARMATURE')
        modifier.object = rig
        groups = {b.name: obj.vertex_groups.new(name=b.name) for b in rig.data.bones}
        for i, weights in enumerate(self.weights):
            for b, amount in weights.items():
                groups[b].add([i], amount, 'REPLACE')
        attr = data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        for i, rgb in enumerate(self.colors):
            attr.data[i].color = (*rgb, 1)
        material = bpy.data.materials.new('Matte pigment')
        material.use_nodes = True
        shader = material.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value = .86
        color = material.node_tree.nodes.new('ShaderNodeVertexColor')
        color.layer_name = attr.name
        material.node_tree.links.new(color.outputs['Color'], shader.inputs['Base Color'])
        obj.data.materials.append(material)
        if self.emission:
            emission_faces,pigment,intensity=self.emission
            lamp=material.copy()
            lamp.name='Lamp paper'
            paper=lamp.node_tree.nodes.get('Principled BSDF')
            paper.inputs['Emission Color'].default_value=(*pigment,1)
            paper.inputs['Emission Strength'].default_value=intensity
            obj.data.materials.append(lamp)
            for i in emission_faces:
                data.polygons[i].material_index=1
        for polygon in data.polygons:
            polygon.use_smooth = polygon.index not in self.facets
        return obj


def skeleton(name, specs):
    data = bpy.data.armatures.new(name + ' skeleton')
    rig = bpy.data.objects.new(name + ' rig', data)
    bpy.context.collection.objects.link(rig)
    rig.show_in_front = True
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for bone, head, tail, parent in specs:
        b = data.edit_bones.new(bone)
        b.head, b.tail = head, tail
        if parent:
            b.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    for b in rig.pose.bones:
        b.rotation_mode = 'QUATERNION'
    return rig


class Pose:
    def __init__(self, rig):
        self.rig = rig
        self.world = {}

    def target(self, name, transform):
        p = self.rig.pose.bones[name]
        rest = p.bone
        parent = p.parent
        if parent:
            p.matrix_basis = rest.convert_local_to_pose(transform, rest.matrix_local, parent_matrix=self.world[parent.name],
                                                       parent_matrix_local=parent.bone.matrix_local, invert=True)
        else:
            p.matrix_basis = rest.convert_local_to_pose(transform, rest.matrix_local, invert=True)
        self.world[name] = transform

    def segment(self, name, head, tail):
        rest = self.rig.data.bones[name]
        q = (rest.tail_local - rest.head_local).rotation_difference(Vector(tail) - Vector(head))
        self.target(name, Matrix.Translation(head) @ q.to_matrix().to_4x4() @ Matrix.Translation(-rest.head_local) @ rest.matrix_local)

    def inherit(self, name, rotation=None):
        rest = self.rig.data.bones[name]
        parent = rest.parent
        base = self.world[parent.name] @ parent.matrix_local.inverted() @ rest.matrix_local if parent else rest.matrix_local.copy()
        self.target(name, base @ rotation.to_4x4() if rotation else base)


def joint(a, c, l1, l2, knee, *, splay=0):
    a, c = Vector(a), Vector(c)
    u = (c - a).normalized()
    distance = clamp((c - a).length, abs(l1 - l2) + .002, l1 + l2 - .002)
    along = (l1 * l1 - l2 * l2 + distance * distance) / (2 * distance)
    bend = max(0, l1 * l1 - along * along) ** .5
    v = Vector((splay, knee, 0))
    v = (v - u * u.dot(v)).normalized()
    return a + u * along + v * bend, a + u * distance


def action_curve(kind, t):
    # Carry the warning into the strike and let Recover unload the same
    # pose. A second preparation at the end of Attack reads as a double hit.
    if kind=='Attack':
        return 1-smooth(t/.52), smooth(t/.61)*(1-.32*smooth((t-.61)/.39)), 0
    if kind=='Recover':
        return 0, .68*(1-smooth(t/.84)), 0
    return (smooth(t) if kind=='Prepare' else 0), 0, math.sin(math.pi*t)**2


def quadruped_pose(legs,step,body_height,surge,*,contact=(0,0),charge=0,lunge=False):
    stag=body_height>1
    boar=not (stag or lunge)
    def animate(p, kind, t):
        prep, hit, flinch = action_curve(kind,t)
        walk = kind=='Walk'
        fallen = smooth((t-.08)/.81) if kind=='Death' else 0
        buckle = smooth(t/.44)*(1-smooth((t-.44)/.38)) if kind=='Death' else 0
        recoil=flinch if kind=='Hurt' else 0
        dx=.18*fallen*body_height+.017*walk*math.sin(TAU*t)
        dy=-surge*hit+.068*prep+.035*recoil
        # Leave reach for the outside foot. Compress at knees before rolling.
        dz=-(.036 if boar else .105)*prep-.029*hit-(.047 if boar else .097)*recoil
        dz+=(.009 if boar else .015)*math.sin(t*2*TAU) if walk else .008*math.sin(t*TAU)
        dz-=(.056 if stag else .038 if lunge else .031)+(.145*buckle+.44*fallen)*body_height
        striking=lunge and kind in ('Attack','Recover')
        if striking:
            coil=.36*prep
            dx+=.029*hit
            dy+=.072*coil
            dz-=.094*coil+.025*hit
        tilt=Matrix.Rotation(1.17*fallen,4,'Y')@Matrix.Rotation(charge*hit,4,'X')
        transform=Matrix.Translation((dx,dy,dz)) @ Matrix.Translation((0,0,.53*body_height)) @ tilt @ Matrix.Translation((0,0,-.53*body_height))
        p.target('core',transform @ p.rig.data.bones['core'].matrix_local)
        head=p.rig.data.bones['head']
        pitch=(.125 if boar else .59 if stag else .37)*prep
        pitch+=(.66 if stag else -.056 if boar else -.146)*hit+(.073 if boar else .21)*recoil
        pitch+=.044*walk*math.sin(TAU*t*2-.6)+.19*buckle
        neck=Matrix.Translation(head.head_local) @ Matrix.Rotation(pitch,4,'X') @ Matrix.Translation(-head.head_local)
        p.target('head',transform @ neck @ head.matrix_local)
        # The local hinge opens ventrally. A negative rotation pushed
        # the lower mandible up through the snout on all three rigs.
        gape=.40 if lunge else .10 if stag else .165
        p.inherit('jaw',Matrix.Rotation(gape*hit+.063*recoil,3,'X'))
        for key,(a,b,c,toe,knee,(upper,lower,paw)) in legs.items():
            fore=key.startswith('front')
            phase=(t+(.5 if key in {'frontR','rearL'} else 0)+(0 if fore else (.16 if boar else .08)))%1
            stance=.62
            if phase<stance:
                stride=step*(phase/stance-.5);rise=0
            else:
                u=(phase-stance)/(1-stance)
                stride=step*(.5-smooth(u));rise=.115*body_height*math.sin(math.pi*u)**1.35
            extension=stride if walk else (-.16 if fore else .054)*hit
            lift=rise if walk else .061*hit if fore and key=='frontR' else 0
            spread=0
            if striking and key=='frontL':
                plant=hit
                extension=-.238*plant
                lift=.060*math.sin(math.pi*plant)
                spread=.047*plant
            elif striking and key=='frontR':
                reach=hit
                extension=-.455*reach
                lift=.148*reach
                spread=-.103*reach
            point=Vector(c)+Vector((spread,extension,lift-contact[0 if fore else 1]))
            toe=Vector(toe)
            aid=transform@Vector(a)
            if fallen:
                point=point.lerp(transform @ Vector(c),fallen)
                point.z=max(.055,point.z)
                point.x+=fallen*(.08 if key.endswith('L') else -.16)
            bend,end=joint(aid,point,(Vector(b)-Vector(a)).length,(Vector(c)-Vector(b)).length,knee,splay=spread*5)
            p.segment(upper,aid,bend)
            p.segment(lower,bend,end)
            p.segment(paw,end,end+toe-Vector(c))
        p.inherit('tail0',Matrix.Rotation(.16*math.sin(t*TAU)+.3*recoil,3,'X'))
        p.inherit('tail1',Matrix.Rotation(.18*math.sin(t*TAU-.75),3,'X'))
    return animate


def hound():
    mesh = Skin()
    hide, haunch, ivory = map(tone, ('8d7b64', '514338', 'e4d7b9'))
    muzzle, black = map(tone, ('c3b29a','3a2d24'))
    bones = [('core',(0,.25,.69),(0,-.49,.78),None),('head',(0,-.51,.8),(0,-1.07,.72),'core'),
             ('jaw',(0,-.805,.725),(0,-1.151,.694),'head'),
             ('tail0',(0,.62,.72),(0,.94,.68),'core'),('tail1',(0,.94,.68),(0,1.22,.93),'tail0')]
    def dorsal(p, facet):
        ridge=clamp((p.z-.76)*5.8)*clamp(1-abs(p.x)*4.2)
        grain=(.5+.5*math.sin(p.y*32+p.z*13+facet*.71))*.19
        contrast=clamp((p.z-.60)*1.9)
        return mix(mix(haunch,hide,clamp(contrast+grain)),ivory,smooth(ridge)*.88)
    mesh.loft([((0,.62,.68),.076,.084,'core',haunch),((0,.47,.724),.150,.134,'core',dorsal),
        ((0,.20,.752),.091,.097,'core',dorsal),((0,.04,.701),.133,.143,'core',dorsal),
        ((0,-.23,.639),.170,.197,'core',dorsal),((0,-.44,.706),.146,.181,'core',dorsal),
        ((0,-.605,.710),.096,.119,{'head':.58,'core':.42},dorsal),
        ((0,-.750,.747),.120,.125,'head',ivory),((0,-.864,.728),.104,.089,'head',ivory),
        ((0,-.991,.688),.069,.055,'head',muzzle),((0,-1.163,.655),.047,.036,'head',muzzle),
        ((0,-1.267,.644),.031,.024,'head',black)],16)
    mesh.tube([(0,-.784,.697),(0,-.931,.639),(0,-1.081,.608),(0,-1.226,.613)],
              [.083,.063,.046,.025],[.043,.025,.021,.015],['jaw']*4,mix(muzzle,haunch,.22))
    legs = {}
    for side, x in [('L',1),('R',-1)]:
        mesh.tube([(x*.064,-.754,.796),(x*.089,-.73,.879),(x*.11,-.692,.974),(x*.147,-.643,1.034)],
                  [.066,.058,.038,.003],[.045,.036,.021,.006],['head']*4,haunch)
        mesh.tube([(x*.085,-.872,.789),(x*.096,-.824,.796),(x*.096,-.793,.801)],
                  [.011,.021,.008],[.009,.022,.011],['head']*3,black,6)
        for i in range(4):
            y=-.354+.117*i
            mesh.tube([(x*.046,y,.927),(x*(.141-.011*i),y-.039,.81),(x*(.148-.008*i),y-.064,.694)],
                      [.016,.023,.007],[.013,.019,.006],['core']*3,mix(hide,ivory,.75-i*.062),7)
        for kind, hip, knee, ankle, toe, direction, width in [
            ('front',(x*.129,-.418,.76),(x*.147,-.321,.382),(x*.155,-.493,.072),(x*.156,-.56,.04),1,.076),
            ('rear',(x*.129,.446,.68),(x*.168,.128,.401),(x*.166,.462,.066),(x*.167,.398,.036),-1,.109),
        ]:
            upper, lower, paw = (kind + side + suffix for suffix in ('0','1','paw'))
            bones.extend([(upper,hip,knee,'core'),(lower,knee,ankle,upper),(paw,ankle,toe,lower)])
            legs[kind+side]=(hip,knee,ankle,toe,direction,(upper,lower,paw))
            a,b,c=map(Vector,(hip,knee,ankle))
            mesh.loft([(a,width,width,'core',haunch),(a.lerp(b,.21),width*.98,width,upper,hide),
                (a.lerp(b,.63),width*.57,width*.64,upper,hide),(b,.047,.042,{upper:.51,lower:.49},haunch),
                (b.lerp(c,.51),.028,.037,lower,hide),(c,.023,.03,{lower:.7,paw:.3},haunch)],12)
            mesh.tube([c,Vector(toe)+Vector((0,.009,0)),Vector(toe)+Vector((0,-.039,-.004))],
                      [.034,.044,.032],[.023,.025,.012],[paw]*3,haunch,10)
    mesh.tube([(0,.59,.725),(0,.801,.663),(0,.947,.686),(0,1.123,.784),(0,1.258,.991)],
              [.053,.04,.025,.017,.005],[.048,.035,.023,.016,.005],
              ['core','tail0',{'tail0':.55,'tail1':.45},'tail1','tail1'],haunch)
    for i,(y,z) in enumerate([(y,.85+.11*math.exp(-((y+.36)/.42)**2)) for y in (-.59,-.47,-.34,-.22,-.10,.02,.14,.25,.36,.46)]):
        width=.064 if i<6 else .045
        mesh.tube([(0,y+.06,z-.145),(0,y+.036,z),(0,y-.01,z+.016),(0,y-.04,z-.023)],
                  [width*.6,width,width*.7,.012],[.02,.025,.022,.01],['core']*4,mix(hide,ivory,.68+.040*(i%4)),7)

    animate=quadruped_pose(legs,.508,1,.232,contact=(.0165,.013),charge=.177,lunge=True)
    return mesh,bones,animate


def flight_pose(bat):
    def animate(p,kind,t):
        prep,hit,f=action_curve(kind,t)
        amplitude=(.38 if bat else .21) if kind=='Idle' else (.55 if bat else .78) if kind=='Walk' else .38
        flapping=math.sin(TAU*t*((3 if bat else 2) if kind=='Walk' else (2 if bat else 1)))
        # HPX holds this clip at .27 in free fall. One wing misses the
        # stroke before contact. Only the grounded part closes both wings.
        dead=kind=='Death'
        loss=smooth(t/.27) if dead else 0
        drop=smooth((t-.27)/.59) if dead else 0
        limp=loss-drop
        flinch=f if kind=='Hurt' else 0
        tremor=(1-drop)*(.024*math.sin(t*TAU-1)+.04*prep-.08*hit+.036*flinch)
        root=Matrix.Translation((.055*drop,-.126*hit,tremor-.24*drop))
        pitch=(.19*prep+.27*hit if bat else .31*prep+.64*hit)+.14*flinch
        pitch+=.38*limp+(.255 if bat else .12)*drop
        roll=.52*limp+(.82 if bat else 1.42)*drop
        root@=Matrix.Translation((0,0,.39)) @ Matrix.Rotation(pitch,4,'X') @ Matrix.Rotation(roll,4,'Y') @ Matrix.Translation((0,0,-.39))
        p.target('core',root @ p.rig.data.bones['core'].matrix_local)
        for name in ('head','tail'):
            b=p.rig.data.bones[name]
            turn=(.22*hit-.14*prep) if name=='head' else (.08*flapping+.25*prep)
            turn+=.27*loss if name=='head' else -.13*loss
            anchor=Matrix.Translation(b.head_local)
            p.target(name,root @ anchor @ Matrix.Rotation(turn,4,'X') @ anchor.inverted() @ b.matrix_local)
        for s,name in [(1,'L'),(-1,'R')]:
            shoulder=p.rig.data.bones['wing'+name]
            elbow=p.rig.data.bones['tip'+name]
            anchor=Matrix.Translation(shoulder.head_local)
            ax=s*((flapping*amplitude-.30)*(1-drop)-.42*drop)
            fold=s*(.36*prep-.16*hit+.36*drop+(.79 if kind=='Idle' and not bat else 0))
            if bat:
                # Held and gliding poses use a bank and a fore-aft stagger so the wing
                # membranes do not project over one another at a side-on play angle.
                glide=(1-drop)*(.29 if kind=='Idle' else .18)
                bank=glide*(1+.24*math.cos(TAU*t))
                ax=s*((flapping*amplitude-.06-.22*hit)*(1-drop)-.42*drop)+bank
                fold=s*(.13*prep-.34*hit+.36*drop)+glide
            if dead:
                ax=ax*(1-loss)+limp*(.35*s-.39)+drop*(-.88 if s>0 else -.12)
                fold=fold*(1-loss)+s*(.28*limp+(1.20 if bat else .69)*drop)
            wing=root @ anchor @ Matrix.Rotation(ax,4,'Y') @ Matrix.Rotation(fold,4,'Z') @ anchor.inverted()
            p.target(shoulder.name,wing @ shoulder.matrix_local)
            anchor=Matrix.Translation(elbow.head_local)
            p.target(elbow.name,wing @ anchor @ Matrix.Rotation(s*(.24*flapping+.15*hit)*(1-loss)-.09*drop,4,'Y') @ anchor.inverted() @ elbow.matrix_local)
            p.inherit('leg'+name,Matrix.Rotation(.34+.18*prep+.41*hit-(.4 if bat else -.18)*drop,3,'X'))
            p.inherit('talon'+name,Matrix.Rotation(.61*loss,3,'X'))
    return animate


def crow():
    mesh = Skin()
    coal, blue, back, bill, leg = map(tone,('40434b','646875','929098','938570','89765f'))
    bones=[('core',(0,.18,.36),(0,-.24,.465),None),('head',(0,-.245,.47),(0,-.47,.51),'core'),
           ('tail',(0,.26,.36),(0,.66,.30),'core')]
    plumage=lambda p,j:mix(blue,back,smooth((p.z-.35)/.26)*.78)
    mesh.loft([((0,.32,.35),.05,.065,'core',coal),((0,.18,.397),.128,.123,'core',plumage),
        ((0,-.025,.418),.154,.164,'core',plumage),((0,-.154,.468),.114,.148,'core',plumage),
        ((0,-.246,.558),.087,.107,{'core':.4,'head':.6},blue),((0,-.35,.585),.095,.097,'head',blue),
        ((0,-.437,.562),.066,.053,'head',coal)],16)
    mesh.tube([(0,-.406,.566),(0,-.505,.561),(0,-.588,.539),(0,-.638,.488)],
              [.057,.043,.025,.004],[.055,.039,.026,.006],['head']*4,bill,12)
    for i in range(7):
        x=(i-3)*.015
        mesh.feather((x*.6,.23,.369),(x*2.40,.677-(abs(i-3)*.015),.316),.063,'tail',coal if i%2 else blue)
    for s,name in [(1,'L'),(-1,'R')]:
        upper,outer,shin,foot='wing'+name,'tip'+name,'leg'+name,'talon'+name
        shoulder=(s*.105,-.126,.449);elbow=(s*.302,-.020,.455);wrist=(s*.48,.13,.433)
        bones.extend([(upper,shoulder,elbow,'core'),(outer,elbow,wrist,upper),
                      (shin,(s*.068,.043,.32),(s*.08,.115,.168),'core'),
                      (foot,(s*.08,.115,.168),(s*.09,.021,.112),shin)])
        mesh.tube([shoulder,(s*.219,-.119,.449),elbow,(s*.445,.083,.446),wrist],
                  [.103,.111,.109,.085,.047],[.047,.041,.034,.025,.014],
                  [upper,upper,{upper:.5,outer:.5},outer,outer],blue,12)
        for i in range(7):
            u=i/6; x=.30+.17*u
            mesh.feather((s*x,.024+.076*u,.454-.01*u),
                         (s*(.418+.288*u),.403-.087*u,.362+.045*u),.095,outer,mix(blue,back,.67 if i%2 else .30))
        for i in range(5):
            u=i/4;x=.12+.20*u
            mesh.feather((s*x,-.14+.152*u,.466),(s*(x+.098),.297+.078*u,.386),.093,upper,
                         mix(blue,back,.45+(i%2)*.25))
        mesh.tube([(s*.068,.043,.32),(s*.082,.080,.221),(s*.08,.115,.168),(s*.092,.062,.143)],
                  [.022,.018,.012,.012],[.022,.015,.013,.011],[shin,shin,{shin:.5,foot:.5},foot],leg)
        for toe in [-1,0,1]:
            mesh.tube([(s*.084,.077,.145),(s*.084+toe*.03,.012,.151),
                       (s*.084+toe*.05,-.012,.126)],[.01,.008,.004],[.009,.007,.003],[foot]*3,leg,6)
        mesh.tube([(s*.075,-.409,.597),(s*.086,-.394,.607),(s*.085,-.379,.608)],
                  [.011,.012,.006],[.013,.012,.008],['head']*3,tone('14181a'),7)

        # Split the neck ruff from the shoulder mass.
        for j in range(3):
            mesh.feather((s*.052,-.298,.556-j*.016),(s*(.144-.013*j),-.181,.45-j*.062),
                         .033,'head',coal if j%2 else blue,.008)
    animate=flight_pose(False)
    return mesh,bones,animate


def tusked_or_antlered(stag):
    skin=Skin()
    tawny, dark, white=map(tone,('a49883','65594d','e0d5b7') if stag else ('8c7760','483b33','e6d0ad'))
    def pelt(p,facet):
        large=clamp(.55+math.sin(p.y*8+p.z*11+facet*.38)*.14-(p.z-.63)*.18)
        return mix(dark,tawny,clamp(large+.27*smooth((p.z-(.66 if stag else .48))/.36)))
    if stag:
        neck=(0,-.31,1.03);head=(0,-.73,1.34);nose=(0,-.94,1.255)
        core=[((0,.52,.98),.075,.104),((0,.43,.955),.145,.168),((0,.23,.96),.125,.145),
              ((0,.02,.94),.15,.19),((0,-.245,.965),.177,.23),((0,-.37,1.045),.121,.196)]
        skull=[((0,-.419,1.09),.093,.16),((0,-.52,1.225),.081,.119),
               ((0,-.69,1.322),.113,.112),((0,-.79,1.292),.084,.093),((0,-.94,1.255),.044,.044)]
        tail=[(0,.48,1.045),(0,.6,1.012),(0,.67,.94)]
    else:
        neck=(0,-.355,.55);head=(0,-.661,.46);nose=(0,-.963,.34)
        core=[((0,.573,.469),.066,.092),((0,.400,.463),.183,.214),((0,.196,.470),.212,.225),
              ((0,-.073,.515),.254,.284),((0,-.269,.543),.283,.318),((0,-.423,.543),.216,.257),
              ((0,-.490,.513),.161,.215)]
        skull=[((0,-.537,.538),.166,.183),((0,-.629,.491),.182,.171),((0,-.738,.432),.172,.137),
               ((0,-.839,.381),.123,.095),((0,-.935,.346),.093,.065),((0,-1.006,.335),.082,.044)]
        tail=[(0,.47,.619),(0,.61,.685),(.045,.66,.755),(.067,.61,.783),(.039,.567,.746)]
    bones=[('core',(0,.19,core[1][0][2]),neck,None),('head',neck,head,'core'),
           ('jaw',head,nose,'head'),('tail0',tail[0],tail[1],'core'),('tail1',tail[1],tail[-1],'tail0')]
    rows=[(p,a,b,'core',pelt) for p,a,b in core]+[(p,a,b,{'core':.45,'head':.55} if i==0 else 'head',
                     mix(tawny,white,.47 if stag else .10) if i>=2 else pelt) for i,(p,a,b) in enumerate(skull)]
    def forehead(p,index):
        section=index-len(core)
        if 0<=section<3:
            center,width,depth=skull[section]
            # A wide nasal bridge runs into the cheek plane and tapers toward the disk.
            offset=abs(p.x)/width
            top=center[2]+depth*(.83-.27*max(0,offset-.48))
            p.z=min(p.z,top)
            if p.z<center[2]:
                cheek=smooth((center[2]-p.z)/depth)
                p.x*=1+.21*cheek
                p.y-=.023*cheek
        return p
    skin.loft(rows,16,profile=None if stag else forehead)
    skin.tube([head,Vector(nose)+Vector((0,.09,-.034)),Vector(nose)+Vector((0,0,-.045))],
              [.074,.066,.031],[.066,.039,.018],['jaw']*3,tawny)
    if not stag:
        skin.tube([(0,-.965,.345),(0,-1.036,.337)], [.089,.080],[.057,.046],['head']*2,tone('584036'),12)
    skin.tube(tail, [(.045 if stag else .04)*(1-i/len(tail)) for i in range(len(tail))],
              [.027*(1-i/len(tail)) for i in range(len(tail))],['tail0']+['tail1']*(len(tail)-1),white if stag else dark)
    legs={}
    for side,s in [('L',1),('R',-1)]:
        # Cold sockets sit beside the muzzle, under the antler/tusk plane.
        eye=Vector((s*.101,-.699,1.357) if stag else (s*.127,-.685,.511))
        skin.tube([eye,eye+Vector((s*(.013 if stag else .035),-.023,.003)),eye+Vector((0,-.044,-.001))],
                  [.005,.015,.004],[.004,.012,.005],['head']*3,tone('e6dcb9'),6)
        if stag:
            body=[('front',(s*.135,-.28,1.05),(s*.15,-.22,.53),(s*.149,-.354,.085),(s*.15,-.414,.031),1,.075),
                  ('rear',(s*.127,.36,1.00),(s*.137,.11,.52),(s*.139,.374,.081),(s*.145,.32,.035),-1,.091)]
            skin.tube([(s*.076,-.68,1.38),(s*.18,-.59,1.45),(s*.218,-.578,1.51)],
                      [.043,.04,.003],[.026,.018,.004],['head']*3,dark)
            # Brow tines sweep away from the eyes; each fork is its own strongly tapered tine.
            sweep=[(s*.058,-.67,1.382),(s*.12,-.622,1.54),(s*.25,-.529,1.68),(s*.33,-.439,1.86)]
            skin.tube(sweep,[.040,.034,.023,.005],[.035,.035,.022,.005],['head']*4,white)
            for root,mid,tip in [(sweep[1],(s*.13,-.74,1.65),(s*.13,-.81,1.72)),
                                 (sweep[2],(s*.32,-.58,1.751),(s*.377,-.63,1.84)),
                                 (sweep[2],(s*.35,-.468,1.775),(s*.468,-.422,1.81))]:
                skin.tube([root,mid,tip],[.023,.016,.003],[.022,.015,.003],['head']*3,white,7)
        else:
            body=[('front',(s*.190,-.301,.578),(s*.199,-.219,.293),(s*.188,-.359,.066),(s*.196,-.433,.023),1,.109),
                  ('rear',(s*.151,.374,.470),(s*.174,.172,.268),(s*.165,.343,.067),(s*.176,.294,.022),-1,.102)]
            skin.tube([(s*.106,-.602,.576),(s*.157,-.575,.704),(s*.160,-.509,.772)],
                      [.069,.043,.005],[.040,.025,.005],['head']*3,dark)
            skin.tube([(s*.114,-.771,.324),(s*.172,-.870,.280),(s*.226,-.945,.320),
                       (s*.241,-.959,.412),(s*.215,-.917,.518)],
                      [.047,.048,.041,.024,.004],[.037,.042,.032,.023,.004],['jaw']*5,white,11)
            skin.tube([(s*.117,-.735,.516),(s*.156,-.697,.52),(s*.135,-.656,.536)],
                      [.010,.021,.006],[.009,.014,.006],['head']*3,dark,7)
        for name,a,b,c,e,knee,width in body:
            upper,lower,paw=(name+side+piece for piece in ('0','1','paw'))
            legs[name+side]=(a,b,c,e,knee,(upper,lower,paw))
            bones.extend([(upper,a,b,'core'),(lower,b,c,upper),(paw,c,e,lower)])
            u,v,w=map(Vector,(a,b,c))
            skin.loft([(u,width,width,'core',pelt),(u.lerp(v,.36),width*.79,width*.86,upper,tawny),
                       (v,width*.50,width*.55,{upper:.5,lower:.5},dark),
                       (v.lerp(w,.56),width*.28,width*.32,lower,tawny),(w,.028,.031,{lower:.52,paw:.48},dark)],10)
            skin.tube([w,Vector(e),Vector(e)+Vector((0,-.022,0))],[.039,.047,.038],[.031,.027,.013],[paw]*3,dark)
    if not stag:
        bristle=tone('a4886a')
        for side in (-1,0,1):
            for i in range(11):
                y=-.580+.080*i
                mass=math.exp(-((y+.276)/.326)**2)
                z=.684+.168*mass-abs(side)*.094
                x=side*(.059+.117*mass)
                tip=(x*1.15+.023*math.sin(i*2),y+.132,z+.092+.053*mass)
                shade=mix(dark,bristle,.35+.22*(i%3)/2)
                skin.loft([((x*.79,y-.061,z-.164),.044,.032,'core',dark),((x,y-.013,z-.019),.054,.026,'core',shade),
                           ((x*1.10,y+.067,z+.067),.044,.018,'core',shade),(tip,.006,.004,'core',bristle)],7)
    if stag:
        return skin,bones,quadruped_pose(legs,.60,1.47,.13,contact=(.009,.012))
    return skin,bones,quadruped_pose(legs,.49,.76,.23,contact=(-.002,-.0015),charge=.12)


def bat():
    skin=Skin()
    fur, head, wing, seam=map(tone,('3a312f','654f47','856b68','a18176'))
    bones=[('core',(0,.098,.297),(0,-.163,.412),None),('head',(0,-.151,.404),(0,-.32,.463),'core'),
           ('tail',(0,.139,.282),(0,.37,.242),'core')]
    skin.loft([((0,.18,.292),.052,.045,'core',fur),((0,.095,.315),.091,.084,'core',fur),
               ((0,-.062,.36),.092,.116,'core',head),((0,-.15,.417),.078,.083,{'core':.42,'head':.58},head),
               ((0,-.232,.452),.086,.067,'head',head),((0,-.309,.444),.068,.051,'head',fur),
               ((0,-.373,.427),.041,.033,'head',head)],14)
    for s,n in [(1,'L'),(-1,'R')]:
        stem,hand='wing'+n,'tip'+n
        shin,foot='leg'+n,'talon'+n
        upper=(s*.073,-.066,.404);elbow=(s*.288,-.173,.422);wrist=(s*.494,-.206,.445)
        bones.extend([(stem,upper,elbow,'core'),(hand,elbow,wrist,stem),
                      (shin,(s*.069,.10,.274),(s*.095,.18,.214),'core'),
                      (foot,(s*.095,.18,.214),(s*.113,.225,.19),shin)])
        skin.tube([upper,(s*.17,-.097,.409),elbow,wrist],[.043,.035,.027,.014],
                  [.041,.029,.017,.01],[stem,stem,{stem:.5,hand:.5},hand],fur)
        skin.tube([(s*.058,-.236,.493),(s*.121,-.193,.583),(s*.143,-.15,.647)],
                  [.065,.044,.006],[.029,.021,.006],['head']*3,head)
        skin.tube([(s*.052,.092,.298),(s*.092,.161,.244),(s*.104,.201,.196),(s*.115,.243,.171)],
                  [.029,.023,.015,.008],[.026,.02,.013,.007],['core',shin,foot,foot],fur)
        outline=[wrist,(s*.713,-.128,.432),(s*.847,.066,.405),(s*.731,-.016,.397),(s*.659,.310,.324),
                 (s*.548,.115,.345),(s*.447,.395,.290),(s*.329,.193,.320),(s*.226,.329,.28),
                 (s*.131,.265,.284),(s*.074,.156,.281),upper]
        skin.tube([(s*.052,-.257,.476),(s*.072,-.272,.482),(s*.053,-.30,.468)],
                  [.005,.013,.004],[.005,.011,.004],['head']*3,tone('deb284'),6)
        edge=[]
        for i,edge_point in enumerate(outline):
            influence=hand if i<6 else {'core':.32,stem:.68} if i>=9 else {stem:.55,hand:.45}
            edge.append(skin.point(edge_point,mix(wing,seam,.15 if i%2==0 else .28),influence))
        center=skin.point((s*.386,.057,.374),wing,{stem:.50,hand:.50})
        for i,a in enumerate(edge):
            b=edge[(i+1)%len(edge)]
            skin.faces.append((a,b,center) if s==1 else (b,a,center))
        for target in (outline[2],outline[4],outline[6],outline[8]):
            end=Vector(target)
            skin.tube([wrist, Vector(wrist).lerp(end,.39)+Vector((0,.035,.003)),end],
                      [.016,.013,.002],[.011,.01,.002],[hand,hand,hand],seam,7)
    return skin,bones,flight_pose(True)


def humanoid(kind, summon=None):
    skin=Skin()
    robes={
        'possessed':('66574c','a39783','bca188','3e2e25',.93,.21,.12),
        'mourner':('6e5840','c8b18a','b4a28d','3e362a',.95,.31,.16),
        'medium':('3e3532','e0d2b1','bcb096','433d39',.89,.25,.17),
        'ghost':('929387','d8d1bf','d1c9b8','48433f',.97,.26,.16),
        'shade':('8d8268','b7aa8d','39352e','52493e',.94,.20,.15),
        'woodcutter':('746a57','bfb299','a8836c','4d4034',.93,.22,.055),
        'village_woman':('484955','c1ad91','b3977c','372c26',.93,.24,.025),
        'village_healer':('5a4738','8c7459','ad886d','40332a',.93,.24,.033),
        'baeksan':('49372b','d5baa0','b17c5d','342920',.93,.24,.025),
        'yeonsil':('514239','ccbaa2','b88871','2e2523',.93,.24,.025),
    }
    base,bright,flesh,hair,h,hem,drop=robes[kind]
    base,bright,flesh,hair=map(tone,(base,bright,flesh,hair))
    civilian=kind in {'village_woman','village_healer','yeonsil'}
    ragged=kind in {'possessed','medium','mourner','ghost'}
    floating=kind in {'ghost','shade'}
    pelvis=(0,.052,.79)
    shoulder=(0,-.063,1.33)
    cranium=(0,-.108,1.49)
    bones=[('core',pelvis,shoulder,None),('head',(0,-.07,1.36),cranium,'core'),
           ('hem',(0,.046,.88),(0,.04,.28),'core')]
    spine='core'
    rib_pivot=Vector((0,.028,1.015))
    if kind=='possessed':
        spine='ribs'
        bones[1]=('head',(0,-.07,1.36),cranium,spine)
        bones.insert(1,(spine,rib_pivot,shoulder,'core'))
    chest=lambda p,j:mix(base,bright,clamp(.29+.16*math.sin(p.y*30+p.z*20+j*.43)-p.y*.47))
    if civilian:
        chest=lambda p,j:mix(base,bright,.71+.14*smooth((p.z-1.05)/.25))
    if kind=='baeksan':
        chest=lambda p,j:mix(base,bright,.18+.24*smooth((p.z-1.06)/.22))
    if kind=='medium':
        # The ivory mantle breaks at the waist. The head and hands sit forward of it.
        chest=lambda p,j:mix(base,bright,.54+.38*smooth((p.z-1.10)/.20))
    body=[((0,.035,.70),.145,.094,'hem',base),((0,.046,.84),.161,.111,'core',chest),
          ((0,.021,.98),.115,.083,'core',chest),((0,-.003,1.133),.157,.116,'core',chest),
          ((0,-.061,1.241),.183,.105,'core',chest),((0,-.075,1.315),.124,.074,'core',bright),
          ((0,-.091,1.375),.073,.063,{'head':.52,'core':.48},base)]
    if kind=='possessed':
        body[2:]=[((-.019,.013,.979),.118,.084,{'core':.65,spine:.35},chest),
                  ((-.017,-.027,1.126),.151,.130,{spine:.87,'core':.13},chest),
                  ((.007,-.075,1.225),.193,.126,spine,chest),((.013,-.09,1.309),.113,.085,spine,chest),
                  ((.02,-.105,1.363),.070,.068,{'head':.52,spine:.48},base)]
    if kind=='baeksan':
        for i in (3,4,5):
            position,rx,ry,bone,color=body[i]
            body[i]=(position,rx*1.17,ry*1.09,bone,color)
    skin.loft(body,14)
    if kind in {'baeksan','yeonsil'}:
        skin.loft([((0,-.086,1.322),.066,.056,'core',chest),
                   ((0,-.105,1.376),.047,.045,{'head':.46,'core':.54},flesh),
                   ((0,-.124,1.42),.043,.043,'head',flesh)],12)
    skin.tube([(0,-.129,1.393),(0,-.138,1.445),(0,-.135,1.514),
               (0,-.114,1.575),(0,-.092,1.616)],[.039,.066,.076,.066,.037],
              [.039,.058,.064,.055,.033],['head']*5,flesh,14)
    if kind=='possessed':
        skin.loft([((.012,-.045,1.281),.075,.069,spine,base),
                   ((.008,-.088,1.344),.060,.059,{spine:.65,'head':.35},mix(base,flesh,.65)),
                   ((.003,-.119,1.402),.051,.052,{spine:.25,'head':.75},mix(base,flesh,.79)),
                   ((0,-.131,1.432),.048,.043,'head',flesh)],11)
    if kind not in {'shade','mourner'}:
        skin.tube([(0,-.196,1.466),(0,-.221,1.495),(0,-.202,1.528)],
                  [.014,.017,.011],[.013,.015,.01],['head']*3,flesh,8)
        for s in (-1,1):
            skin.tube([(s*.027,-.192,1.515),(s*.045,-.191,1.517),(s*.056,-.180,1.513)],
                      [.008,.006,.004],[.007,.007,.003],['head']*3,hair,6)
    skirt_count=9 if kind=='possessed' else 12
    for i in range(skirt_count):
        a=(i+.05*math.sin(i*4))*TAU/skirt_count
        b=a+TAU/skirt_count*(.81 if kind=='possessed' else .96 if ragged else 1.025)
        segments=[]
        end=(.13 if floating else .56 if kind=='baeksan' else .36 if kind=='possessed' else .34)+drop*(.5+.5*math.sin(i*2.77))
        knee_edge=.61
        if kind=='possessed':
            end+=(.11 if math.sin((a+b)*.5)<0 else -.027)+.072*math.cos(i*1.15)
            if i in (0,1):
                knee_edge=.742
                end=.653-.035*i
        for j,(z,rx,ry) in enumerate([(1.014,.116,.088),(.82,.171,.13),(knee_edge,.187,.145),
                                      ((knee_edge+end)*.5,.197,.155),(end,.183+(i%3)*.019,.144)]):
            bone='core' if j<2 else {'core':.32,'hem':.68} if j==2 else 'hem'
            angle=(a,(a+b)*.5,b)
            row=[]
            for k,rad in enumerate(angle):
                fold=1.07 if k==1 else .94
                zz=z+(0 if j<3 else (.04 if k==1 else -.017*k)*math.sin(i*1.74))
                value=.22+(i%4)*.10+(k==1)*.18-(j==4)*.11
                if kind=='possessed' and j>=3:
                    zz+=.071*math.sin(i*1.75+k*1.56)
                    fold*=1+.14*math.cos(i*1.3+k)
                color=mix(base,bright,clamp(value*.24 if kind=='medium' or civilian else value))
                row.append(skin.point((math.cos(rad)*rx*fold,.026+math.sin(rad)*ry*fold,zz),color,bone))
            segments.append(row)
        for row,nxt in zip(segments,segments[1:]):
            for a,b,c,d in ((row[0],nxt[0],nxt[1],row[1]),(row[1],nxt[1],nxt[2],row[2])):
                skin.faces.append((a,b,c,d))
    if kind=='mourner':
        # Cloth hood with a pointed front and an opening below the brim.
        linen,shadow=map(tone,('d7cab1','4d3e32'))
        hoops=[[(0,.055,1.49),(-.109,.034,1.405),(-.177,.008,1.24),(0,.029,1.20),(.184,.009,1.26),(.115,.014,1.43)],
               [(-.013,-.066,1.67),(-.134,-.087,1.483),(-.164,-.072,1.28),(.006,-.032,1.21),(.164,-.084,1.33),(.12,-.074,1.50)],
               [(-.013,-.21,1.725),(-.106,-.205,1.543),(-.148,-.169,1.36),(.017,-.095,1.215),(.142,-.193,1.41),(.111,-.219,1.555)],
               [(-.013,-.183,1.648),(-.101,-.173,1.53),(-.118,-.161,1.395),(.018,-.102,1.266),(.121,-.162,1.423),(.105,-.188,1.542)]]
        rings=[]
        for i,hoop in enumerate(hoops):
            rings.append([skin.point(v,mix(linen,shadow,.16 if j in (0,1,5) else .39) if i<3 else shadow,
                                     'head' if j in (0,1,5) else {'head':.45,'core':.55}) for j,v in enumerate(hoop)])
        for first,last in zip(rings,rings[1:]):
            for j in range(6):
                k=(j+1)%6
                skin.faces.append((first[j],first[k],last[k],last[j]))
        skin.faces.append(tuple(reversed(rings[0])))
        prop_loft(skin,[(.037,.015,1.568),(.096,.171,1.513),(.127,.283,1.39),(.083,.38,1.348)],
                  [(.049,.013),(.052,.019),(.036,.017),(.012,.007)],'head',linen,8)
    elif kind=='shade':
        # Leave an opening directed toward the downcast face instead of closing a helmet.
        rows=[]
        for dz,rx,ry,y,to in [(1.218,.174,.142,-.027,.84),(1.351,.123,.104,-.064,.69),
                              (1.477,.107,.107,-.089,.72),(1.592,.084,.086,-.098,.95),(1.662,.03,.031,-.091,.98)]:
            key='head' if dz>1.35 else {'head':.42,'core':.58}
            rows.append([skin.point((math.cos(r)*rx,y+math.sin(r)*ry,dz),mix(base,bright,.40+(.18 if j%2 else 0)),key)
                         for j in range(15) for r in [(-math.pi*.14)+(TAU*to)*j/14]])
        for first,second in zip(rows,rows[1:]):
            for j in range(14):
                quad=(first[j],first[j+1],second[j+1],second[j])
                skin.faces.append(quad)
        skin.faces.append(tuple(rows[-1]))
    else:
        skin.tube([(0,-.066,1.514),(0,-.096,1.593),(.014,-.073,1.641),(.032,-.004,1.628)],
                  [.082,.079,.037,.011],[.064,.047,.032,.018],['head']*4,hair,13)
        skin.tube([(.02,-.032 if floating else -.001,1.585 if floating else 1.576),(.037,.063,1.572),(.018,.091,1.547)],
                  [.056,.048,.019],[.042,.038,.022],['head']*3,bright if kind=='medium' else hair,10)
        if civilian:
            skin.tube([(.035,.035,1.593),(.039,.095,1.555),(.011,.132,1.496)],
                      [.041,.034,.016],[.032,.031,.017],['head']*3,hair,10)
        if kind=='medium':
            for i,s in enumerate((1,-1,1)):
                skin.tube([(s*.056,-.048,1.593-i*.043),(s*(.120+i*.04),.12+i*.044,1.50-i*.12),
                           (s*(.173+i*.03),.29+i*.059,1.44-i*.115)],
                          [.041,.034,.006],[.022,.026,.006],['head','head','core'],bright,7)
            for s in (-1,1):
                skin.loft([((s*.120,-.035,1.287),.073,.072,'core',bright),
                           ((s*.216,-.039,1.134),.084,.055,'core',bright),
                           ((s*.237,-.025,.955),.063,.039,'core',bright),
                           ((s*.218,.028,.77+(.07 if s>0 else 0)),.012,.014,'hem',bright)],10)
    if kind=='yeonsil':
        collar=tone('6e5648')
        skin.loft([((-.091,-.114,1.304),.028,.013,'core',collar),
                   ((-.037,-.142,1.222),.028,.013,'core',collar),
                   ((.052,-.132,1.129),.025,.011,'core',collar)],8)
        skin.tube([(.045,-.135,1.15),(.049,-.139,1.045),(.076,-.133,.936)],
                  [.025,.021,.013],[.012,.012,.008],['core']*3,collar,8)
    if kind=='baeksan':
        band=tone('876e51')
        band_path=[(.083*math.cos(a),-.107+.069*math.sin(a),1.548+.015*math.sin(a))
                   for i in range(17) for a in [i*TAU/16]]
        skin.tube(band_path,[.012]*17,[.012]*17,['head']*17,band,8)
        skin.tube([(0,.004,1.611),(0,.032,1.646),(.011,.045,1.667)],
                  [.041,.032,.014],[.038,.027,.013],['head']*3,hair,10)
    if kind=='ghost':
        for s in [-1,1]:
            skin.loft([((s*.06,-.089,1.596),.037,.039,'head',hair),
                      ((s*.077,-.13,1.48),.042,.046,'head',hair),
                      ((s*.106,-.089,1.329),.045,.046,{'core':.48,'head':.52},hair),
                      ((s*.13,-.059,1.105+(.07 if s<0 else 0)),.031,.023,'core',hair),
                      ((s*.159,.016,.99+(.10 if s<0 else 0)),.006,.008,'core',hair)],10)
    if kind=='possessed':
        skin.loft([((.021,-.028,1.572),.078,.061,'head',hair),((.030,-.017,1.625),.061,.053,'head',hair),
                   ((.022,.011,1.673),.041,.034,'head',hair),((.019,.024,1.702),.014,.016,'head',hair)],11)
        tabard=mix(base,bright,.63)
        torn=mix(base,bright,.45)
        for s in (1,-1):
            skin.loft([((s*.104,-.137,1.292),.045,.017,spine,tabard),
                       ((s*.073,-.146,1.163),.041,.019,spine,tabard),
                       ((-s*.061,-.122,1.008),.031,.010,{spine:.55,'core':.45},tabard)],8)
        # Short collar pieces bridge the coat into three overlapping diagonal cuts.
        for shoulder,corner,kink,w in [((-.061,.045,1.334),(-.113,.122,1.220),(-.161,.096,1.027),.090),
                                       ((.065,.039,1.308),(.135,.099,1.207),(.169,.129,1.093),.077)]:
            skin.loft([(shoulder,w*.54,.027,spine,tabard),(corner,w,.030,spine,torn),
                       (kink,.015,.012,{spine:.72,'core':.28},base)],9)
        cloth_bend={'core':.46,'hem':.54}
        for start,mid,cut,tip,w in [((-.095,.076,1.26),(-.166,.149,.973),(-.194,.159,.778),(-.205,.185,.731),.089),
                                     ((.020,.103,1.184),(-.053,.151,.923),(-.120,.216,.644),(-.183,.236,.548),.107),
                                     ((.117,.082,1.210),(.145,.172,.948),(.198,.209,.731),(.154,.239,.631),.088)]:
            skin.loft([(start,w*.58,.028,spine,tabard),
                       (mid,w,.034,{spine:.58,'core':.42},torn),
                       (cut,w*.67,.023,cloth_bend,mix(base,bright,.52)),
                       (tip,.014,.009,'hem',base)],9)
    if kind=='shade':
        for i in range(5):
            z=.78+i*.033
            rope=[(.163*math.cos(n*TAU/16),.03+(.12-i*.005)*math.sin(n*TAU/16),z+.012*math.sin(n*TAU/16))
                  for n in range(18)]
            skin.tube(rope,[.015]*18,[.015]*18,['core']*18,tone('9c8762'),6)
        for sign in [-1,1]:
            skin.tube([(sign*.067,-.09,.875),(sign*.091,-.113,.703),(sign*.103,-.12,.57)],
                      [.019,.015,.007],[.016,.013,.008],['core','hem','hem'],tone('a38e65'),7)
    if kind=='woodcutter':
        # The witness's low brim and tied firewood preserve the authored silhouette.
        straw,bark,cut,cord=map(tone,('aa9065','5a4937','a78962','877650'))
        skin.loft([((0,-.155,1.545),.139,.135,'head',straw),
                   ((0,-.138,1.572),.131,.131,'head',straw),
                   ((0,-.100,1.642),.084,.076,'head',straw),
                   ((0,-.090,1.673),.020,.025,'head',straw)],14)
        for row in range(5):
            for depth in range(2):
                z=1.005+row*.103+depth*.022
                y=.158+depth*.108+(row%2)*.014
                left=-.244+.028*math.sin(row*1.7+depth)
                right=.228+.031*math.cos(row*1.9-depth)
                skin.loft([((left,y,z),.047,.048,'core',cut),
                           ((left+.021,y,z+.006),.052,.046,'core',bark),
                           ((right-.024,y+.016,z+.027),.045,.049,'core',bark),
                           ((right,y+.018,z+.028),.046,.043,'core',cut)],7)
        for sign in (-1,1):
            x=sign*.131
            binding=[(x,.12,.99),(x,.261,.93),(x,.347,1.015),(x,.343,1.359),
                     (x,.275,1.47),(x,.091,1.435),(x,.12,.99)]
            skin.tube(binding,[.013]*7,[.012]*7,['core']*7,cord,6)
            skin.tube([(x,-.055,1.31),(x*1.1,-.12,1.246),(x*.91,-.128,1.096),
                       (x*.95,-.01,1.016),(x,.136,.975)],
                      [.020]*5,[.017]*5,['core']*5,cord,6)

    legs={}
    for side,s in [('L',1),('R',-1)]:
        elbow=(s*(.277 if kind=='ghost' else .226),-.028 if kind=='ghost' else .005,1.013)
        wrist=(s*(.327 if kind=='ghost' else .242),-.14 if kind=='ghost' else -.092,.784)
        root=(s*.133,-.052,1.245)
        if kind=='possessed':
            elbow=(s*.221,-.031 if s>0 else .022,1.006 if s>0 else 1.031)
            wrist=(s*.243,-.153 if s>0 else -.061,.786 if s>0 else .760)
            root=(s*.140,-.063,1.229 if s>0 else 1.247)
        arm,fore,hand='arm'+side,'fore'+side,'hand'+side
        bones += [(arm,root,elbow,spine),(fore,elbow,wrist,arm),(hand,wrist,(s*.235,-.138,.703),fore)]
        if kind!='shade' or summon=='warden':
            a,b,c=map(Vector,(root,elbow,wrist))
            sleeve=.072 if kind=='yeonsil' else .092 if kind=='ghost' else .052 if kind=='possessed' else .067 if kind=='baeksan' else .062
            sleeve_cloth=bright if kind in {'baeksan','yeonsil'} else chest
            seam=c if kind!='possessed' else b.lerp(c,.41 if s>0 else .28)
            skin.loft([(a,sleeve,.064,spine,bright),(a.lerp(b,.47),sleeve,.063,arm,sleeve_cloth),
                       (b,sleeve*.85,.052,{arm:.55,fore:.45},sleeve_cloth if sleeve_cloth is bright else base),
                       (b.lerp(seam,.72) if kind=='possessed' else b.lerp(c,.65),sleeve*.68,.043,fore,sleeve_cloth),
                       (seam,sleeve*(.94 if kind=='ghost' else .58),.053,fore,bright)],11)
            if kind=='possessed':
                skin.loft([(seam,.033,.032,fore,mix(base,flesh,.81)),
                           (seam.lerp(c,.47),.035,.029,fore,flesh),(c,.028,.024,fore,flesh)],10)
            skin.tube([c,(c.x,-.153,.747),(c.x*.97,-.177,.704)],[.027,.035,.018],[.027,.022,.012],[hand]*3,flesh)
        if kind=='mourner':
            # Broad overlapping shingle-like straw panels follow the shoulder and fan toward the back.
            straw=tone('a38a60')
            for i in range(10):
                a=-.75+i*.242
                reach=.34+.04*math.sin(i*1.71)
                p=(s*.16*math.cos(a),.088*math.sin(a),1.275+.071*math.sin(i*.4))
                q=(s*.28*math.cos(a*.88),.035+.138*math.sin(a),1.103-.066*math.sin(i*.82))
                v=(s*reach*math.cos(a*.81),.104+.209*math.sin(a),.69+.17*math.sin(i*1.86))
                skin.loft([(p,.040,.043,'core',mix(straw,bright,.64)),
                           (q,.069,.036,{'core':.75,arm:.25},mix(straw,bright,.36+(i%3)*.12)),
                           (Vector(q).lerp(Vector(v),.73),.031+.016*(i%4),.025,{'core':.65,arm:.35},mix(straw,base,.22+(i%3)*.17)),
                           (v,.008,.006,{'core':.57,arm:.43},base)],8)
        a=(s*.071,.044,.82);b=(s*.076,-.027,.451);c=(s*.079,.034,.089)
        d=(s*.08,-.081,.038);upper,lower,foot='thigh'+side,'shin'+side,'boot'+side
        if floating:
            continue
        legs[side]=(a,b,c,d,upper,lower,foot)
        bones += [(upper,a,b,'core'),(lower,b,c,upper),(foot,c,d,lower)]
        if not floating:
            skin.tube([a,(s*.074,.014,.66),b,(s*.078,.007,.269),c],
                      [.076,.07,.047,.040,.033],[.072,.068,.044,.039,.032],
                      ['core',upper,{upper:.48,lower:.52},lower,foot],base,11)
            skin.tube([c,(s*.080,-.031,.049),d],[.045,.045,.039],[.037,.032,.022],[foot]*3,
                      flesh if kind=='possessed' else tone('8c735a') if kind=='mourner' else hair,10)
    if kind=='mourner':
        skin.tube([(.22,-.077,.73),(.269,-.199,.801),(.33,-.333,.916),(.398,-.49,1.036)],
                  [.036,.036,.029,.019],[.035,.033,.027,.017],['handL']*4,tone('907557'),9)

    def animate(p,action,t):
        prep,attack,react=action_curve(action,t)
        if kind=='possessed' and action=='Attack':
            prep=1-smooth(t/.29)
        elif kind=='possessed' and action=='Recover':
            prep=.15*math.sin(math.pi*t)
        moving=action=='Walk'
        dead=smooth(t) if action=='Death' else 0
        hurt=react if action=='Hurt' else 0
        bob=(math.sin(t*TAU*2)*.024 if moving else math.sin(t*TAU)*.008)+(math.sin(t*TAU)*.035 if floating else 0)
        pivot=Vector((0,0,.7))
        root=Matrix.Translation((-.18*dead,-.104*attack+.041*prep,bob-.47*dead+.077*attack+.09*hurt))
        lean={'possessed':.06,'medium':.42,'mourner':.18,'woodcutter':.44 if moving else .57}.get(kind,.06)
        if kind=='possessed':
            root=Matrix.Translation((0,.072*(1-attack),-.054-.030*prep-.047*attack)) @ root
        if kind=='woodcutter':
            root=Matrix.Translation((0,-.09,-(.115 if moving else .225)*(1-dead))) @ root
        if summon:
            lean+=dict(stalker=.23,charger=.34,echo=-.13,host=.11,warden=-.05)[summon]*attack
            lean+=.17*moving+.21*hurt
            root@=Matrix.Rotation((.11*math.sin(TAU*t)+(.24*prep-.26*attack if summon=='charger' else .0))*(1-dead),4,'Z')
        root@=Matrix.Translation(pivot)@Matrix.Rotation(lean,4,'X')
        root@=Matrix.Rotation(.22*attack-.10*prep,4,'X')
        if summon:
            # Roll to the back. Avoid balancing the torso on a single cuff.
            root@=Matrix.Rotation(1.60*dead,4,'Y')@Matrix.Rotation(-1.27*dead,4,'Z')
        else:
            root@=Matrix.Rotation(1.28*dead,4,'Y')
        root@=Matrix.Translation(-pivot)
        p.target('core',root @ p.rig.data.bones['core'].matrix_local)
        if kind=='possessed':
            forward=.57+(.08*math.cos(t*TAU*2) if moving else 0)+.16*attack-.18*prep
            rib_turn=Matrix.Rotation(.071*math.sin(t*TAU) if moving else .08*attack,4,'Z')
            ribs=root @ Matrix.Translation(rib_pivot) @ rib_turn @ Matrix.Rotation(forward,4,'X') @ Matrix.Translation(-rib_pivot)
            p.target(spine,ribs @ p.rig.data.bones[spine].matrix_local)
        nod=(-.17 if summon=='charger' else .28)*attack-.26*prep+.22*hurt
        p.inherit('head',Matrix.Rotation(nod,3,'X'))
        p.inherit('hem',Matrix.Rotation(.10*math.sin(TAU*t-.6)+.16*attack,3,'X'))
        for s,sign in [('L',1),('R',-1)]:
            stride=(t+(.5 if s=='R' else 0))%1
            arm,fore,hand='arm'+s,'fore'+s,'hand'+s
            reaction=math.sin(TAU*stride)*(.39 if moving else .05)
            throw=(.83 if s=='L' else .47)*attack+(1.11 if s=='L' else .44)*prep
            if summon=='host':
                p.inherit('panel'+s,Matrix.Rotation(sign*(.23*prep-.53*attack-.13*hurt),3,'Y'))
            if summon=='echo':
                throw=.34*prep+.68*attack+.18*math.sin(TAU*t+sign)
            if summon=='warden':
                throw=.12*prep+.42*attack
            p.inherit(arm,Matrix.Rotation(-throw+reaction*.72-.14*hurt,3,'X')@Matrix.Rotation(sign*(.07+.31*attack),3,'Z'))
            p.inherit(fore,Matrix.Rotation(.27+.68*prep-.29*attack,3,'X'))
            p.inherit(hand,Matrix.Rotation(.18*attack-.10*prep,3,'X'))
            if summon=='echo':
                # Open both sleeves from the shoulders as the echo releases.
                b=p.rig.data.bones[arm]
                origin=Matrix.Translation(b.head_local)
                p.target(arm,root@origin@Matrix.Rotation(-sign*(.8*attack-.12*prep),4,'Y')@
                         Matrix.Rotation(-.36*attack,4,'X')@origin.inverted()@b.matrix_local)
                p.inherit(fore,Matrix.Rotation(.29*prep,3,'X'))
                p.inherit(hand)
            if summon=='charger' and s=='L':
                # The burden and the palm share the same pivot. Lift the
                # elbow to present the weight ahead of the moving chest.
                upper,lower,palm=(p.rig.data.bones[n] for n in (arm,fore,hand))
                a=upper.head_local
                aim=Vector((.32,-.18,.79)).lerp(Vector((.42,-.28,1.03)),prep)
                aim=aim.lerp(Vector((.29,-.57,1.17)),attack)
                bent,reached=joint(a,aim,upper.length,lower.length,1,splay=.76)
                p.segment(arm,root@a,root@bent)
                p.segment(fore,root@bent,root@reached)
                pivot=Matrix.Translation(palm.head_local)
                p.target(hand,root@Matrix.Translation(reached)@Matrix.Rotation(.13-.27*prep+.68*attack,4,'X')@
                         pivot.inverted()@palm.matrix_local)
            if kind=='possessed' and (attack or prep) and s=='L':
                shoulder,elbow,wrist=(p.world[name].translation for name in (arm,fore,hand))
                coiled=shoulder+Vector((-.098,-.17,-.043))
                released=shoulder+Vector((.129,-.534,.047))
                anchor=wrist.lerp(coiled,prep).lerp(released,attack)
                bent,reached=joint(shoulder,anchor,(elbow-shoulder).length,(wrist-elbow).length,1,splay=.66)
                palm=p.world[hand].to_3x3() @ Vector((0,p.rig.data.bones[hand].length,0))
                palm=palm.lerp(Vector((-.011,-.083,.038)),prep).lerp(Vector((.02,-.098,.014)),attack)
                p.segment(arm,shoulder,bent)
                p.segment(fore,bent,reached)
                p.segment(hand,reached,reached+palm)
            if floating:
                continue
            a,b,c,d,upper,lower,foot=legs[s]
            f=.60
            if stride<f:
                reach=.37*(stride/f-.5);steps=0
            else:
                v=(stride-f)/(1-f)
                reach=.37*(.5-smooth(v));steps=.13*math.sin(math.pi*v)
            tip=Vector(c)+Vector((0,reach if moving else 0,steps if moving else 0))
            if kind=='possessed' and not moving:
                tip.y+=(-.092-.09*attack if s=='L' else .052)
                tip.x+=sign*.026
                if s=='L':
                    tip.z+=.057*math.sin(math.pi*attack)
            if kind=='woodcutter' and not moving:
                tip+=Vector((sign*.063,-.16 if s=='L' else -.06,0))
            if dead:
                tip=tip.lerp(root@Vector(c),dead);tip.z=max(.07,tip.z)
            k,e=joint(root@Vector(a),tip,(Vector(b)-Vector(a)).length,(Vector(c)-Vector(b)).length,-1)
            p.segment(upper,root@Vector(a),k)
            p.segment(lower,k,e)
            p.segment(foot,e,e+Vector(d)-Vector(c))
    return skin,bones,animate


def prop_loft(skin, points, sizes, bone, color, sides=8):
    skin.tube(points,[pair[0] for pair in sizes],[pair[1] for pair in sizes],[bone]*len(points),color,sides)


def rope_loop(skin, center, radius, levels, pitch, thickness, bone, color, turns=1, *, tilt=(0,0)):
    x,y,z=center
    nodes=[(x+radius[0]*math.cos(a),y+radius[1]*math.sin(a),z+j/levels*pitch+tilt[0]*math.cos(a)+tilt[1]*math.sin(a))
           for j in range(levels*turns+1) for a in [j*TAU/levels]]
    prop_loft(skin,nodes,[(thickness,thickness)]*len(nodes),bone,color,6)


def wandering_ghost():
    skin=Skin()
    ink,underside,cloth,linen,flesh=map(tone,('3d352f','807564','c6bba4','e2d7bd','dacdb5'))
    root=(0,.018,.73)
    shoulder=(0,-.062,1.25)
    bones=[('core',root,shoulder,None),('head',(0,-.079,1.281),(0,-.109,1.55),'core'),
           ('hair',(0,.003,1.49),(0,.187,1.092),'head'),
           ('inside',(0,.03,.84),(0,.10,.34),'core'),
           ('trainL',(.07,.055,.79),(.115,.265,.25),'core'),('trainR',(-.07,.055,.79),(-.115,.27,.25),'core')]
    skin.loft([((0,.068,.75),.148,.101,'core',underside),((0,.026,.887),.141,.095,'core',cloth),
               ((0,-.014,1.06),.128,.081,'core',cloth),((0,-.052,1.192),.172,.100,'core',linen),
               ((0,-.089,1.268),.126,.063,'core',cloth),((0,-.100,1.335),.057,.053,'head',flesh)],14)
    skin.tube([(0,-.114,1.341),(0,-.128,1.396),(0,-.132,1.452),
               (0,-.112,1.532),(0,-.084,1.565)],[.040,.060,.082,.076,.039],
              [.041,.062,.065,.071,.043],['head']*5,flesh,14)
    skin.tube([(0,-.057,1.512),(.012,-.084,1.552),(.005,-.059,1.593)],
              [.081,.083,.035],[.082,.062,.047],['head']*3,ink,12)
    hair_locks=[(-.070,-.127,-.13,.021,1.042),(.067,-.13,.153,.025,.993),
                (-.045,-.029,-.119,.153,.991),(.018,.017,.095,.217,.954),
                (.070,-.033,.21,.209,1.041)]
    for i,(x,y,end_x,end_y,z) in enumerate(hair_locks):
        skin.loft([((x,y,1.533),.048,.042,'head',ink),((x*1.32,y+.019,1.385),.055,.039,'head',ink),
                  ((end_x*.83,end_y*.65,(z+1.385)*.5),.053,.022,{'head':.25,'hair':.75},mix(ink,underside,.26)),
                  ((end_x,end_y*.74,z),.012,.008,'hair',ink)],9)
    for side,s in [('L',1),('R',-1)]:
        skin.tube([(s*.045,-.157,1.229),(s*.066,-.134,1.143),(0,-.111,1.040),(s*.059,-.103,.912)],
                  [.033,.033,.025,.019],[.018,.017,.013,.008],['core']*4,underside,7)

    # Three lengths of cloth hang from the waist. Each panel has a differently shaped edge.
    for row,(offset,reach,color,num) in enumerate([(0,.13,underside,9),(.035,.22,cloth,9),(.071,.29,linen,8)]):
        for i in range(num):
            angle=TAU*(i+.12*row)/num
            sweep=TAU*(.91 if row==0 else .71)/num
            band=[]
            tail=('trainL' if math.cos(angle)>0 else 'trainR') if row else 'inside'
            bottom=.10+.140*row+.091*math.sin(i*2.47+row)
            for j,(z,xr,yr,drift) in enumerate([(.866,.102,.063,.027),(.697,.186+offset,.147+offset,.058),
              (bottom+.20,.162+offset,.124+offset,.093+reach*.32),(bottom,.137+offset,.075+offset,.082+reach*.51)]):
                band.append([skin.point((xr*math.cos(v)+(offset if j else 0)*math.sin(i*2.3),
                  yr*math.sin(v)+drift,z+(0 if j<2 else -.056*(k==1)+.033*math.sin(i*.8+k*2.45))),
                  mix(color,underside,.21+.11*math.sin(v*5)+(0 if k==1 else .22)),
                  'core' if j==0 else {'core':.49,tail:.51} if j==1 else tail)
                  for k,v in enumerate((angle-sweep/2,angle,angle+sweep/2))])
            for first,last in zip(band,band[1:]):
                skin.faces.extend([(first[0],first[1],last[1],last[0]),(first[1],first[2],last[2],last[1])])

    arms={}
    for side,s in [('L',1),('R',-1)]:
        a=(s*.129,-.056,1.207);b=(s*.234,-.099,1.007);c=(s*.242,-.171,.786);d=(s*.221,-.234,.698)
        arm,fore,hand='arm'+side,'fore'+side,'hand'+side
        bones.extend([(arm,a,b,'core'),(fore,b,c,arm),(hand,c,d,fore)])
        arms[side]=(a,b,c,d,arm,fore,hand)
        vertices=len(skin.vertices)
        sleeve_sides=14
        crease=lambda p,i:mix(cloth,linen,.59+.29*math.cos(i*1.39))
        skin.loft([(a,.091,.061,'core',linen),(Vector(a).lerp(Vector(b),.62),.097,.062,arm,cloth),
                   (b,.108,.056,{arm:.55,fore:.45},crease),((s*.258,-.128,.890),.138,.064,fore,crease),
                   ((s*.281,-.138,.787),.149,.049,fore,crease),((s*.278,-.13,.696),.121,.028,fore,cloth)],sleeve_sides)
        skin.faces.pop()
        # Stagger the broad points of the cuff. The hand remains outside the front opening.
        for i in range(sleeve_sides):
            index=vertices+5*sleeve_sides+i
            x,y,z=skin.vertices[index]
            drop=.054*math.sin(i*1.79+.48*s)+.017*math.sin(i*3.45)
            skin.vertices[index]=(x,y+(.028 if drop>0 else -.014),z+drop)
        skin.tube([c,(s*.235,-.215,.743),d],[.033,.033,.020],[.026,.020,.012],[hand]*3,flesh,10)

    def animate(p,action,t):
        brace,strike,flinch=action_curve(action,t)
        walk=action=='Walk'
        recoil=flinch if action=='Hurt' else 0
        fade=smooth((t-.18)/.76) if action=='Death' else 0
        wave=math.sin(TAU*t)
        pull=.046*brace-.084*strike+.07*recoil
        rise=.13+.026*math.sin(TAU*t-.5)+.041*brace+.032*strike-.44*fade
        pivot=Matrix.Translation(root)
        matrix=Matrix.Translation((.077*fade,pull,rise))@pivot@Matrix.Rotation(.079+.228*walk+.253*strike-.079*brace+.14*fade,4,'X')
        matrix@=Matrix.Rotation(-1.93*fade,4,'Y')@Matrix.Rotation(1.18*fade,4,'Z')@pivot.inverted()
        p.target('core',matrix@p.rig.data.bones['core'].matrix_local)
        p.inherit('head',Matrix.Rotation(.11*wave+.15*brace-.32*strike-.17*recoil,3,'X'))
        p.inherit('hair',Matrix.Rotation(-.18*walk-.26*strike+.12*wave,3,'X'))
        p.inherit('inside',Matrix.Rotation(-.15*walk+.09*wave,3,'X'))
        for side,sign in [('L',1),('R',-1)]:
            p.inherit('train'+side,Matrix.Rotation(-.27*walk-.22*strike+.15*wave*sign,3,'X')@
                      Matrix.Rotation(.08*math.sin(TAU*t+.6*sign),3,'Z'))
            a,b,c,d,arm,fore,hand=arms[side]
            drift=wave*.028*sign
            elbow=Vector(b)+Vector((sign*(.018*brace-.014*strike),-.19*strike+.043*brace,.111*strike+drift))
            wrist=Vector(c)+Vector((sign*(.023*strike),-.40*strike+.055*brace,.293*strike+.106*brace+drift))
            # Preserve sleeve lengths while reaching. The old target could
            # pull the hand out of the cuff by more than a forearm.
            elbow=Vector(a)+(elbow-Vector(a)).normalized()*(Vector(b)-Vector(a)).length
            wrist=elbow+(wrist-elbow).normalized()*(Vector(c)-Vector(b)).length
            tip=wrist+Vector(d)-Vector(c)+Vector((0,-.029*strike,.059*strike))
            p.segment(arm,matrix@Vector(a),matrix@elbow)
            p.segment(fore,matrix@elbow,matrix@wrist)
            p.segment(hand,matrix@wrist,matrix@tip)
    return skin,bones,animate


def ritual_shroud():
    cloth=Skin()
    dark,fold,edge,rope,inside=map(tone,('685849','ad9b81','cebea4','796040','29221d'))
    bones=[('core',(0,.02,.67),(0,-.02,1.22),None),('hood',(0,-.02,1.16),(0,-.21,1.55),'core'),
           ('hem',(0,.065,.75),(0,.236,.31),'core'),('rag',(.021,.19,.45),(.07,.35,.18),'hem')]
    bands=[(.18,.047,.329,.071,.080,'rag'),(.32,.035,.235,.128,.104,'hem'),
           (.49,-.024,.12,.149,.122,'hem'),(.67,-.027,.074,.161,.128,{'core':.48,'hem':.52}),
           (.81,-.020,.034,.145,.109,'core'),(.94,.010,-.002,.172,.141,'core'),
           (1.095,.021,-.047,.171,.156,'core'),(1.22,.014,-.093,.125,.114,'core')]
    rings=[]
    for z,x,y,rx,ry,weights in bands:
        row=[]
        for j in range(18):
            angle=j*TAU/18+.29*(z-.68)
            crease=math.cos(3*angle+3.4*z)+.36*math.sin(5*angle+1.3*z)
            fold_offset=(angle+3.2*(z-.59)+.33)%TAU-math.pi
            fold_depth=math.exp(-((fold_offset/.43)**2))*smooth((.81-z)/.19)*smooth((z-.18)/.24)
            wave=1+.13*crease-.14*fold_depth
            ragged=max(0,.52-z)*(.25*math.sin(2*angle+1)-.14*math.sin(5*angle))
            pigment=mix(dark,edge,clamp(.55+.21*crease-.13*math.sin(angle)-.18*fold_depth))
            row.append(cloth.point((x+math.cos(angle)*rx*wave,y+math.sin(angle)*ry*wave,z+ragged),pigment,weights))
        rings.append(row)
    for first,last in zip(rings,rings[1:]):
        for j in range(18):
            n=(j+1)%18
            cloth.faces.append((first[j],first[n],last[n],last[j]))
    cloth.faces.append(tuple(rings[-1]))
    # The hanging folds start on the lining mesh and turn across it as they separate.
    for index,mid,torn,tip,width in [
            (9,(-.147,.150,.517),(-.162,.232,.341),(-.105,.280,.260),.083),
            (0,(.143,.131,.497),(.170,.219,.301),(.154,.255,.218),.075),
            (4,(.007,.226,.485),(-.018,.316,.264),(.032,.398,.146),.084)]:
        hoop=rings[3]
        root=[hoop[(index+j)%18] for j in (-1,0,1)]
        start=root
        outward=Vector((math.cos(index*TAU/18),math.sin(index*TAU/18),0))
        tangent=Vector((-outward.y,outward.x,0))
        for center,spread,bulge,skew,weight in [(mid,width,.025,.010,'hem'),
                (torn,width*.65,.016,.038,{'hem':.43,'rag':.57}),(tip,width*.28,.007,.032,'rag')]:
            profile=[Vector(center)-tangent*spread+Vector((0,0,skew)),
                     Vector(center)+outward*bulge,Vector(center)+tangent*(spread*.82)-Vector((0,0,skew*.61))]
            blends=(.18,.42,.27)
            darkening=(.23,.08,.03)
            row=[cloth.point(point,mix(mix(cloth.colors[root[j]],fold,blends[j]),dark,darkening[j]),weight)
                 for j,point in enumerate(profile)]
            cloth.faces.extend((start[j],start[j+1],row[j+1],row[j]) for j in range(2))
            start=row
    # Model a curled, double-walled hood. Its opening faces diagonally down and forward.
    shell=[]
    for x,y,z,rx,rz,col in [(0,.026,1.282,.117,.143,fold),(.012,-.072,1.393,.131,.212,fold),
                           (.018,-.204,1.416,.135,.211,fold),(.030,-.288,1.380,.117,.196,edge),
                           (.024,-.240,1.369,.080,.151,dark),(.003,-.130,1.370,.057,.108,inside)]:
        row=[]
        for j in range(16):
            angle=j*TAU/16
            turn=.013*math.cos(angle*2+.16)+.008*math.sin(angle*3)
            row.append(cloth.point((x+rx*math.cos(angle),y-.071*math.sin(angle)+turn,z+rz*math.sin(angle)),col,'hood'))
        shell.append(row)
    cloth.faces.append(tuple(reversed(shell[0])))
    for first,last in zip(shell,shell[1:]):
        for j in range(16):
            n=(j+1)%16
            cloth.faces.append((first[j],first[n],last[n],last[j]))
    cloth.faces.append(tuple(shell[-1]))
    rope_loop(cloth,(-.013,.041,.825),(.167,.127),24,.043,.024,'core',rope,3,tilt=(.04,-.02))
    rope_loop(cloth,(-.012,.106,.567),(.146,.122),24,.024,.017,'hem',mix(rope,dark,.32),tilt=(.082,.044))
    for side,top,low in [(-1,1.023,.676),(1,1.066,.697)]:
        prop_loft(cloth,[(side*.117,.102,top),(side*.176,-.022,top-.053),(side*.102,-.138,top-.117),
                         (-side*.025,-.139,.817),(-side*.112,-.097,low+.04),(-side*.159,-.024,low)],
                  [(.028,.025),(.026,.024),(.032,.027),(.028,.024),(.026,.023),(.023,.021)],'core',rope,8)
    cloth.loft([((.022,-.137,.797),.044,.031,'core',rope),((.030,-.166,.772),.041,.029,'core',rope),
                ((.042,-.144,.730),.019,.020,{'core':.82,'hem':.18},rope)],9)
    for side,tip in [(-1,(-.13,.096,.318)),(1,(.17,.165,.218))]:
        cloth.tube([(.034,-.137,.756),(side*.077,-.091,.624),(side*.124,.004,.454),tip],
                   [.027,.024,.016,.006],[.021,.017,.012,.007],['core',{'core':.4,'hem':.6},'hem','hem'],rope,7)

    def animate(p,action,t):
        prep,attack,react=action_curve(action,t)
        cycle=TAU*t
        death=smooth(t) if action=='Death' else 0
        flinch=react if action=='Hurt' else 0
        height=.069+.032*math.sin(cycle)+.058*prep+.062*flinch-.39*death
        drift=.073*attack-.042*prep
        root=Matrix.Translation((.06*death,-drift,height))
        pivot=Matrix.Translation((0,.01,.69))
        root@=pivot@Matrix.Rotation(.15*prep+.31*attack-.14*flinch,4,'X')@Matrix.Rotation(-1.53*death,4,'Y')@pivot.inverted()
        p.target('core',root@p.rig.data.bones['core'].matrix_local)
        p.inherit('hood',Matrix.Rotation(.19*prep-.21*attack-.13*flinch+.39*death,3,'X'))
        travel=.18 if action=='Walk' else .075
        p.inherit('hem',Matrix.Rotation(travel*math.sin(cycle-.7)+.24*attack,3,'X')@Matrix.Rotation(.11*math.sin(cycle),3,'Z'))
        p.inherit('rag',Matrix.Rotation(.12*math.sin(cycle-1.6)-.17*attack,3,'X'))
    return cloth,bones,animate


def ferry_warden():
    skin=Skin()
    gray,light,moss,depth,fiber=map(tone,('858171','c9bda6','65674b','2c2a24','c4a476'))
    bones=[('core',(0,0,.16),(0,.012,1.21),None),('crown',(0,.016,1.10),(0,.014,1.64),'core'),
           ('rootL',(.14,.006,.44),(.20,.02,.13),'core'),('rootR',(-.14,.006,.44),(-.20,.02,.13),'core')]
    # The eight corners describe cut stone edges and broad, mostly flat faces.
    corners=[(-.76,-1),(.73,-1),(1,-.57),(1,.67),(.64,1),(-.69,1),(-1,.60),(-1,-.63)]

    def stone(sections,bone,base,top):
        rings=[]
        for j,(x,y,z,wide,deep) in enumerate(sections):
            row=[]
            for i,(a,b) in enumerate(corners):
                paint=mix(base,top,(.53+.28*math.cos(i*1.43))*(.54+.46*j/(len(sections)-1)))
                row.append(skin.point((x+wide*a,y+deep*b,z+.009*math.sin(i*1.7+j*2.2)),paint,bone))
            rings.append(row)
        first_face=len(skin.faces)
        skin.faces.append(tuple(reversed(rings[0])))
        for a,b in zip(rings,rings[1:]):
            for i in range(8):
                j=(i+1)%8
                skin.faces.append((a[i],a[j],b[j],b[i]))
        skin.faces.append(tuple(rings[-1]))
        skin.facets.update(range(first_face,len(skin.faces)))

    stone([(0,.045,.028,.20,.14),(-.026,.045,.17,.232,.177),(.007,.04,.58,.186,.145),
           (-.015,.026,.91,.207,.163),(.012,.034,1.20,.218,.155),(0,.031,1.45,.214,.168)],'core',moss,gray)
    for x,y,width,height,bone in [(0,-.151,.143,.241,'core'),(-.177,-.127,.127,.238,'rootR'),
                                  (.172,-.13,.108,.195,'rootL'),(.229,.09,.097,.295,'rootL'),
                                  (-.234,.061,.091,.185,'rootR')]:
        stone([(x,y,.017,width*.71,.081),(x+.012,y,height*.44,width,.098),
               (x-.011,y,height*.81,width*.76,.068),(x+.029,y,height,width*.37,.045)],bone,moss,light)
    # The dark mouth is an actual break in the front stone between brow, cheeks and jaw.
    stone([(0,-.004,1.15,.219,.208),(.014,-.015,1.207,.255,.211),(-.018,-.012,1.29,.256,.204),
           (0,.01,1.48,.23,.176)],'crown',depth,gray)
    stone([(0,-.144,1.12,.210,.137),(.007,-.164,1.163,.259,.194),(-.015,-.206,1.209,.222,.183),
           (0,-.156,1.239,.192,.172)],'crown',gray,light)
    stone([(0,-.098,1.407,.193,.178),(.004,-.115,1.445,.267,.196),(.018,-.085,1.512,.270,.183),
           (0,-.042,1.598,.251,.181),(-.031,-.031,1.656,.173,.121)],'crown',gray,light)
    for sign in [-1,1]:
        x=sign*.218
        stone([(x,-.123,1.227,.056,.102),(x*1.10,-.203,1.262,.067,.127),
               (x*1.04,-.225,1.303,.065,.105),(x*.89,-.153,1.333,.052,.092)],'crown',gray,light)
        prop_loft(skin,[(sign*.024,-.324,1.398),(sign*.126,-.337,1.416),
                       (sign*.233,-.277,1.459),(sign*.284,-.151,1.473)],
                  [(.035,.048),(.049,.048),(.044,.053),(.029,.036)],'crown',light,6)
    stone([(0,-.237,1.305,.067,.115),(-.001,-.273,1.339,.091,.133),
           (0,-.217,1.401,.056,.133),(0,-.165,1.452,.039,.121)],'crown',gray,light)
    rope_loop(skin,(0,.006,.967),(.257,.208),16,.046,.039,'core',fiber,3)
    prop_loft(skin,[(-.077,-.206,1.105),(0,-.25,1.029),(.071,-.23,.975),(.039,-.198,.917)],
              [(.021,.024),(.047,.037),(.040,.035),(.016,.017)],'core',fiber,8)
    for i in range(7):
        angle=(i*.46-.18)*math.pi
        x,y=.237*math.cos(angle),.193*math.sin(angle)
        prop_loft(skin,[(x,y,1.085),(x*1.09,y*1.1,.92),(x*.91+.021,y*1.04,.70),
                        (x*.93+.03,y*.94,.31+.097*(i%4))],
                  [(.021,.022),(.029,.028),(.018,.019),(.008,.009)],'core',mix(fiber,moss,.12*(i%3)),8)
    # Mineral inlays under the overhanging stone brow.
    for x in (-.142,.142):
        prop_loft(skin,[(x*.63,-.333,1.37),(x,-.344,1.374),(x*1.41,-.31,1.393)],
                  [(.006,.012),(.023,.021),(.007,.01)],'crown',tone('96e5d5'),6)
    return skin,bones,construct_pose('ferry_warden')


def guardian(kind):
    skin=Skin()
    cap=1.86 if kind=='pier_warden' else 1.74 if kind=='warden' else 1.43
    wood,dark,face,rope=map(tone,{
        'pier_warden':('79593f','49382e','c0b195','c7ab7e'),
        'warden':('785642','3d2d28','ac8666','947854'),
        'binding':('866446','4d392a','c49f6c','dfc08a'),
        'earthbound':('6f6d53','48453a','a4967a','939789'),
    }[kind])
    specs=[('core',(0,0,.16),(0,.012,1.25),None),('crown',(0,.016,cap-.40),(0,.015,cap),'core'),
           ('rootL',(.124,.015,.48),(.19,.02,.13),'core'),('rootR',(-.124,.015,.48),(-.19,.02,.13),'core')]
    def weather(p,i):
        v=.17*math.sin(p.z*11+i*1.32)+.13*math.sin(p.z*27+i*.74)
        return mix(mix(wood,dark,.30+v),face,clamp(.20+v))
    if kind=='pier_warden':
        for s,d,n in [(1,.203,'L'),(-1,-.220,'R')]:
            bone='root'+n
            # Broken piers are canted in depth as well as width. A side view keeps two feet.
            base=(s*.396,d,.017); ankle=(s*.379,d*.92,.25)
            shin=(s*.323,d*.57,.59 if s>0 else .66)
            shoulder=(s*.218,d*.32,1.16 if s>0 else 1.24);top=(s*.146,d*.16,1.59)
            cut=lambda p,i:mix(weather(p,i),tone('9f805b'),.39 if (i+int(s>0))%3!=1 else .12)
            skin.loft([(base,.125,.121,bone,cut),(ankle,.164,.148,bone,weather),
                       (shin,.159,.144,{'core':.42,bone:.58},weather),
                       (shoulder,.162,.149,'core',weather),(top,.131,.134,'crown',weather)],8,flat=True)
            for offset in [-.108,-.053,.042,.102]:
                root=(base[0]+offset,base[1]-.11,.045+.026*math.sin(offset*45))
                tip=(ankle[0]+offset*.82,ankle[1]-.12,.36+.11*math.cos(offset*17))
                prop_loft(skin,[root,Vector(root).lerp(Vector(tip),.65),tip],[(.019,.019),(.016,.021),(.006,.007)],
                          bone,mix(wood,face,.27+abs(offset)),5)
            for amount in (.35,.79):
                line=Vector(shin).lerp(Vector(shoulder),amount)
                rope_loop(skin,line,(.171,.156),20,.039,.028,'core',rope,2,
                          tilt=(s*(.09 if amount<.5 else -.063),.038))
            prop_loft(skin,[(top[0],top[1]-.153,1.58),(shoulder[0]+.02,shoulder[1]-.184,1.20),
                            (shin[0]-.033,shin[1]-.175,.77),(shin[0]-.077,shin[1]-.17,.62)],
                      [(.027,.030),(.032,.032),(.025,.024),(.010,.012)],'core',rope,7)
        skin.loft([((0,-.033,1.41),.208,.156,'crown',dark),((.009,-.058,1.48),.257,.195,'crown',face),
                   ((-.016,-.039,1.58),.244,.215,'crown',weather),((.009,-.041,1.671),.276,.216,'crown',face),
                   ((-.032,-.010,1.804),.270,.202,'crown',face),
                   ((-.027,-.008,cap),.214,.157,'crown',face)],8,flat=True)
        prop_loft(skin,[(-.153,-.228,1.552),(-.061,-.265,1.519),(.044,-.273,1.504),(.152,-.226,1.548)],
                  [(.031,.035),(.037,.044),(.039,.040),(.025,.030)],'crown',dark,7)
        prop_loft(skin,[(-.214,-.195,1.678),(-.097,-.240,1.659),(-.008,-.269,1.621),(.098,-.234,1.67),(.194,-.194,1.693)],
                  [(.029,.031),(.039,.045),(.032,.035),(.043,.045),(.025,.029)],'crown',face,7)
        prop_loft(skin,[(-.25,-.153,1.23),(-.125,-.223,1.065),(.137,-.181,1.07),(.244,-.06,1.25)],
                  [(.027,.029),(.028,.027),(.024,.025),(.021,.022)],'core',rope,8)
    else:
        r=.148 if kind=='binding' else .151
        trunk=[((0,.026,.019),.209,.159,'core',dark),((0,.024,.213),r*1.04,.143,'core',weather),
                   ((0,.018,.48),r*.92,.119,'core',weather),((.024,.034,.88),r*.91,.124,'core',weather),
                   ((.006,.017,cap-.37),r*1.14,.155,{'core':.54,'crown':.46},weather),((0,.028,cap-.13),r*1.19,.172,'crown',weather),
                   ((-.015,.029,cap),r*.78,.127,'crown',face)]
        if kind=='warden':
            trunk[-3:]=[((.014,-.026,1.30),.166,.177,{'core':.46,'crown':.54},weather),
                        ((.005,-.056,1.42),.219,.193,'crown',face),
                        ((-.019,-.054,1.57),.199,.185,'crown',weather),
                        ((-.037,-.022,cap),.159,.147,'crown',face)]
        skin.loft(trunk,8,flat=kind=='warden')
        if kind=='binding':
            z=cap-.39
            prop_loft(skin,[(-.51,0,z-.068),(-.32,0,z-.031),(0,-.021,z),(.32,.01,z+.041),(.50,.023,z+.094)],
                      [(.09,.070),(.092,.077),(.074,.081),(.090,.087),(.079,.071)],'core',wood,7)
        if kind=='warden':
            for side in (-1,1):
                reach=-.12 if side<0 else .14
                prop_loft(skin,[(side*.066,.013,1.134),(side*.211,reach*.42,1.16),
                               (side*.350,reach,1.10),(side*.442,reach*1.28,1.01 if side<0 else 1.18)],
                          [(.091,.094),(.084,.090),(.071,.073),(.045,.054)],'core',weather,7)
        for i in range(7):
            a=TAU*i/7
            x,y=math.cos(a),math.sin(a)
            r=.23+.028*(i%3)
            prop_loft(skin,[(x*.102,y*.09,.30),(x*.15,y*.12,.174),(x*r,y*r,.041),(x*(r+.082),y*(r+.035),.016)],
                      [(.071,.07),(.068,.041),(.052,.03),(.01,.013)],'rootL' if x>0 else 'rootR',dark,8)
        rope_loop(skin,(0,.008,.57),(.183,.137),16,.040,.019,'core',rope,2)
        if kind=='binding':
            skin.loft([((.006,.017,.94),.148,.144,'core',weather),((.008,.014,1.19),.159,.146,'crown',weather),
                       ((-.025,.021,1.38),.143,.137,'crown',face),((-.009,.022,1.49),.116,.097,'crown',face)],6)
            for s in [-1,1]:
                prop_loft(skin,[(s*.28,-.036,.99),(s*.145,-.18,.84),(-s*.155,-.164,.725),(-s*.32,.006,.99)],
                          [(.032,.028)]*4,'core',rope,7)
                prop_loft(skin,[(s*.47,-.045,1.035),(s*.365,-.078,1.00),(s*.34,-.085,.87)],
                          [(.022,.022),(.026,.025),(.016,.016)],'core',rope,7)
            red=tone('a24132')
            for s in [-1,1]:
                prop_loft(skin,[(s*.116,-.17,.66),(s*.072,-.205,.61),(0,-.217,.575),(-s*.06,-.19,.391),
                                (s*.03,-.16,.26)],[(.036,.028),(.042,.022),(.043,.023),(.033,.016),(.014,.013)],'core',red,8)
    if kind=='earthbound':
        pale=tone('e1cda0')
        prop_loft(skin,[(0,-.112,1.23),(0,-.165,1.046),(0,-.158,.812)],
                  [(.082,.014),(.089,.016),(.075,.010)],'core',pale,6)
        rope_loop(skin,(0,.006,.88),(.196,.178),16,.044,.022,'core',pale,2)
        for i in range(3):
            z=1.11-.073*i
            prop_loft(skin,[(-.024,-.169,z),(.008,-.181,z-.009),(.035,-.17,z-.023)],
                      [(.004,.005)]*3,'core',tone('9c6253'),6)
    if kind=='warden':
        # A deep cut under the brow and a separate projecting jaw remain legible obliquely.
        cut_wood=tone('c6a480')
        recess=tone('35261f')
        prop_loft(skin,[(-.214,-.129,1.55),(-.127,-.245,1.525),(0,-.271,1.485),
                        (.118,-.251,1.530),(.209,-.136,1.581)],
                  [(.047,.052),(.068,.056),(.040,.049),(.060,.055),(.057,.040)],'crown',cut_wood,6)
        prop_loft(skin,[(-.187,-.167,1.479),(-.096,-.259,1.454),(0,-.265,1.426),
                        (.104,-.252,1.464),(.178,-.167,1.507)],
                  [(.030,.035),(.042,.039),(.027,.024),(.037,.032),(.028,.029)],'crown',recess,6)
        prop_loft(skin,[(0,-.223,1.49),(0,-.297,1.411),(.012,-.323,1.367),(.018,-.241,1.353)],
                  [(.041,.036),(.048,.040),(.035,.032),(.022,.021)],'crown',face,5)
        prop_loft(skin,[(-.184,-.142,1.345),(-.082,-.248,1.295),(.028,-.278,1.292),(.172,-.174,1.366)],
                  [(.041,.046),(.049,.054),(.047,.045),(.039,.048)],'crown',cut_wood,6)
    return skin,specs,construct_pose(kind)


def construct_pose(model):
    def animate(p,kind,t):
        prep,attack,react=action_curve(kind,t)
        # Each joint remains attached to its own load. Timing differs
        # between a rigid stone post, yielding timber and a suspended lamp.
        dead=smooth((t-.08)/.79) if kind=='Death' else 0
        fall=smooth((t-.21)/.54) if kind=='Death' else 0
        rebound=math.sin(math.pi*clamp((t-.75)/.19))**2 if kind=='Death' else 0
        hurts=react if kind=='Hurt' else 0
        gait=math.sin(t*TAU)*(1-dead)
        walk=kind=='Walk'
        pivot=Vector((0,0,.27))
        drift=Vector((gait*(.047 if walk else .006),-.072*attack,0))
        swivel=bank=0
        hinge=.09*attack-.05*prep
        step=.12*gait if walk else 0
        spread=0
        twist=-.14*prep+.23*attack-.18*hurts-1.69*dead
        if model in {'binding','earthbound'}:
            drift*=0
            twist=-.15*hurts-1.64*dead
            hinge+=.06*gait
            step=0
        elif model=='empty_bier':
            pivot.z=.61
            # Roll about the long axis. Rails, roof and pennants stay tied.
            twist=-.092*prep+.10*attack-.06*hurts
            bank=(.056 if walk else .019)*gait+1.51*dead-.102*rebound
            drift.z=.028*gait-.18*dead
            drift.x-=.35*dead
            step=0
            hinge=0
        elif model=='lantern':
            pivot.z=.69
            twist=-.18*prep+.34*attack-.27*hurts-1.77*dead
            bank=.17*gait+.23*hurts
            drift.z=.254+.062*gait+.062*prep-.32*dead
            step=0
            hinge=0
        elif model=='ferry_warden':
            twist=-.072*prep+.147*attack-.081*hurts-1.68*fall+.04*rebound
            hinge=-.05*fall
            drift.x*=.18
            step=0
        elif model=='pier_warden':
            bank=.067*gait+.135*hurts+.09*dead
            twist=-.125*prep+.22*attack-.11*hurts-1.66*dead
            spread=.18*prep+.32*fall
            hinge-=.126*fall
        elif model=='eater':
            hinge=-.36*prep+.41*attack+.08*gait+.24*dead
            twist=-.23*prep+.34*attack-.21*hurts-1.62*dead
            drift.y-=.094*attack
            spread=.24*prep
        else:
            swivel=.19*prep-.31*attack
            bank=.04*gait+.16*hurts
            twist+=.085*rebound
            spread=.24*dead
        root=Matrix.Translation(drift)@Matrix.Translation(pivot)@Matrix.Rotation(swivel,4,'Z')
        root@=Matrix.Rotation(twist,4,'X')@Matrix.Rotation(bank,4,'Y')@Matrix.Translation(-pivot)
        p.target('core',root@p.rig.data.bones['core'].matrix_local)
        p.inherit('crown',Matrix.Rotation(hinge,3,'X'))
        for sign,name in [(1,'rootL'),(-1,'rootR')]:
            swing=step*sign
            if model=='lantern':
                swing=(.24 if kind in {'Walk','Idle'} else .075)*math.sin(TAU*t-.55*sign)*(1-dead)-.28*attack+.16*prep+.72*dead
            p.inherit(name,Matrix.Rotation(swing,3,'X')@Matrix.Rotation(sign*spread,3,'Z'))
    return animate


def lantern(spirit=False):
    skin=Skin()
    gold,paper,night,trim=map(tone,('768385','d4decb','514638','826849') if spirit else ('c69342','ead09b','3f332b','7d6243'))
    specs=[('core',(0,0,.18),(0,0,.67),None),('crown',(0,0,.64),(0,0,.87),'core'),
           ('rootL',(0,0,.202),(.03,0,.032),'core'),('rootR',(.03,0,.032),(.05,.09,-.103),'rootL')]
    if spirit:
        # Each tassel is pinned independently to the lower rail.
        specs[-1]=('rootR',(.09,-.028,.244),(.09,-.057,.047),'core')
        # Four planar wood faces surround a cool hanging flame. The forked tails use their own joints.
        glow,mid,rust,frame=map(tone,('faefd1','a2c6be','aa5f43','644a32'))
        skin.loft([((0,0,.213),.238,.192,'core',frame),((0,0,.29),.242,.197,'core',frame),
                   ((0,0,.328),.210,.168,'core',mid),((0,0,.465),.214,.173,'core',glow),
                   ((0,0,.592),.221,.177,'core',rust),((0,0,.66),.248,.190,'core',frame),
                   ((0,0,.708),.240,.185,'crown',frame)],4)
        for x,y in [(.236,0),(-.236,0),(0,.188),(0,-.188)]:
            prop_loft(skin,[(x,y,.245),(x,y,.465),(x,y,.683)],[(.023,.024)]*3,'core',frame,6)
        for s in (-1,1):
            prop_loft(skin,[(s*.076,0,.705),(s*.066,0,.806),(s*.038,0,.85),(0,0,.865)],
                      [(.015,.011)]*4,'crown',gold,6)
        for x,key in [(-.12,'rootL'),(.09,'rootR')]:
            skin.tube([(x,-.028,.275),(x,-.057,.105),(x*.7,-.022,-.022),(x*.56,.076,-.16)],
                      [.033,.043,.019,.004],[.022,.009,.008,.004],['core',key,key,key],mid,7)
        return skin,specs,construct_pose('lantern')
    sides=12
    skin.loft([((0,0,.25),.058,.055,'core',trim),((0,0,.286),.145,.117,'core',gold),
               ((0,0,.391),.174,.145,'core',paper),((0,0,.557),.157,.137,'core',gold),
               ((0,0,.648),.109,.097,'crown',trim),((0,0,.691),.043,.042,'crown',night)],sides)
    # Only the paper is luminous. Its frame and the surrounding terrain retain their lighting.
    skin.emission=(range(1+sides,1+4*sides),tone('ffc16d'),.63)
    for n in range(8):
        x,y=math.cos(n*TAU/8),math.sin(n*TAU/8)
        prop_loft(skin,[(x*.098,y*.094,.263),(x*.18,y*.148,.39),(x*.164,y*.142,.557),(x*.107,y*.103,.657)],
                  [(.012,.012),(.013,.013),(.012,.012),(.010,.01)],'core',night,6)
    for z,wide in [(.277,.105),(.639,.12)]:
        rope_loop(skin,(0,0,z),(wide,wide*.87),16,0,.018,'core',night)
    loop=[(.073*math.cos(i*TAU/14),0,.75+.078*math.sin(i*TAU/14)) for i in range(15)]
    prop_loft(skin,loop,[(.011,.011)]*15,'crown',night,6)
    for j in range(4):
        x=.028*(j-1.5)
        skin.tube([(x,0,.279),(x,.018,.122),(x+.026,.057,.04),(x+.046,.081,-.091+j*.024)],
                  [.017,.027,.017,.008],[.013,.014,.005,.003],['core','rootL','rootR','rootR'],trim,8)
    return skin,specs,construct_pose('lantern')


def empty_bier():
    skin=Skin()
    lacquer, rail, curtain, roof, bronze=map(tone,('5c382d','a78362','e8d9b9','625a58','cf9d49'))
    specs=[('core',(0,0,.14),(0,0,.90),None),('crown',(0,0,.89),(0,0,1.37),'core'),
           ('rootL',(-.46,0,.35),(-.46,0,.55),'core'),('rootR',(.46,0,.35),(.46,0,.55),'core')]
    for s,name in [(1,'R'),(-1,'L')]:
        x=s*.405
        for y in (-.71,.71):
            prop_loft(skin,[(x,y,.24),(x,y,.51),(x,y,.875),(x,y,1.03)],
                      [(.048,.043),(.052,.049),(.046,.044),(.042,.038)],'core',rail,6)
            prop_loft(skin,[(x,y,.875),(x*1.04,y,1.06),(x*1.15,y*1.13,1.14)],
                      [(.051,.044),(.046,.043),(.013,.022)],'crown',bronze,8)
            tassel_x=s*.542
            prop_loft(skin,[(tassel_x,y*1.165,1.20),(tassel_x,y*1.181,1.005),
                            (tassel_x+s*.015,y*1.19,.91),(tassel_x+s*.028,y*1.18,.78)],
                      [(.012,.018),(.017,.015),(.043,.033),(.025,.022)],'crown',bronze,8)
        prop_loft(skin,[(x,-1.305,.195),(x,-.88,.205),(x,0,.215),(x,.89,.205),(x,1.305,.195)],
                  [(.033,.03),(.047,.046),(.05,.043),(.044,.043),(.027,.024)],'core',rail,8)
        for z in (.27,.87):
            prop_loft(skin,[(x,-.766,z),(x,-.51,z),(x,.51,z),(x,.766,z)],
                      [(.049,.049),(.053,.049),(.053,.049),(.047,.046)],'core',lacquer,6)
        for j in range(12):
            y=(j-5.5)*.112
            tip=.614+.036*math.sin(j*1.9)
            z=.90
            bone='root'+name
            section=[(x*1.08,y,z),(x*1.10,y-.021,z-.11),(x*1.10,y+.011,z-.23),(x*1.08,y+.024,tip)]
            prop_loft(skin,section,[(.058,.030),(.051,.029),(.049,.022),(.034,.008)],bone,
                      mix(curtain,rail,.09+(j%3)*.13),6)
        # Sweep each roof plane into the eave; tile bands follow the roof's curvature.
        stations=[]
        for j in range(19):
            f=j/18;y=(2*f-1)*.88
            flare=abs(2*f-1)**5
            section=[(0,y,1.417+.143*flare),(s*.17,y,1.278+.095*flare),
                     (s*.34,y,1.093+.075*flare),(s*.58,y,1.035+.155*flare)]
            stations.append([skin.point(p,mix(roof,rail,.08+.10*(j%2)), 'crown') for p in section])
        for first,second in zip(stations,stations[1:]):
            for j in range(3):
                face=(first[j],first[j+1],second[j+1],second[j])
                skin.faces.append(face if s==1 else tuple(reversed(face)))
        for j,y in enumerate((-.83,-.54,-.25,.04,.33,.62,.85)):
            f=abs(y/.88)**5
            prop_loft(skin,[(s*.019,y,1.418+.142*f),(s*.17,y,1.288+.095*f),(s*.34,y,1.105+.075*f),
                            (s*.58,y,1.05+.155*f)],[(.029,.026)]*4,'crown',mix(roof,curtain,.32+(j%2)*.07),7)
        edge=[(s*.59,y,1.044+.153*abs(y/.88)**5) for y in (-.88,-.74,-.47,-.22,0,.22,.47,.74,.88)]
        prop_loft(skin,edge,[(.029,.021)]*len(edge),'crown',rail,7)
    for y in [-.84,.84]:
        prop_loft(skin,[(-.435,y,.30),(-.246,y,.31),(.246,y,.31),(.435,y,.30)],
                  [(.05,.067)]*4,'core',rail,6)
        prop_loft(skin,[(0,y*.95,1.394),(0,y,1.474),(0,y*1.07,1.561)],
                  [(.039,.031),(.029,.026),(.011,.01)],'crown',bronze,9)
    prop_loft(skin,[(0,-.899,1.591),(0,-.720,1.479),(0,0,1.427),(0,.720,1.479),(0,.899,1.591)],
              [(.025,.028),(.048,.022),(.033,.021),(.048,.022),(.025,.028)],'crown',rail,8)
    # A frayed mourning knot hangs from each gable.
    for side in (-1,1):
        for x in (-.066,.066):
            prop_loft(skin,[(0,side*.873,1.51),(x,side*.9,1.32),(x*.62,side*.89,1.18),
                            (x*1.7,side*.865,.86+x)],[(.04,.035),(.064,.041),(.045,.03),(.012,.013)],
                      'crown',tone('a13929'),6)
    return skin,specs,construct_pose('empty_bier')


def summon_form(kind):
    # The active summon designs are the spectral actors in shared/assets/actors.
    if kind=='lantern':
        return lantern(True)
    if kind=='earthbound':
        return guardian('earthbound')
    if kind=='eater':
        return eater()
    skin,bones,animate=humanoid('shade' if kind in {'host','warden'} else 'ghost',kind)
    cloth,light,wood=map(tone,('596c79','acb7ad','81745b'))
    for n,(x,y,z) in enumerate(skin.vertices):
        if z>1.39 and kind not in {'warden'}:
            coeff=.18 if y<-.04 else .55
        else:
            coeff=clamp(.43+.27*math.sin(z*12+x*7))
        skin.colors[n]=mix(mix(skin.colors[n],cloth,.74),light,coeff*.55)
    linen,pale,oak,braid=map(tone,('cdbf9e','c4d3c7','9b7754','d3bb85'))
    if kind=='stalker':
        prop_loft(skin,[(-.159,-.128,1.289),(-.077,-.143,1.133),(.083,-.128,.929),(.139,-.132,.787)],
                  [(.066,.026),(.071,.027),(.054,.021),(.017,.015)],'core',linen,7)
        prop_loft(skin,[(.143,-.113,1.284),(.174,-.092,1.056),(.186,-.069,.746),(.062,-.071,.476),
                        (.033,-.067,.255)],[(.063,.031),(.068,.028),(.079,.035),(.064,.032),(.011,.008)],
                  'core',linen,7)
    if kind=='host':
        for s in (1,-1):
            x=s*.405
            panel='panel'+('L' if s>0 else 'R')
            bones.append((panel,(x,.01,.39),(x,.01,1.56),'core'))
            # Door leaves pivot around the hinge facing the shroud.
            prop_loft(skin,[(s*.13,.012,1.23),(s*.248,.01,1.15),(x,.01,1.13)],
                      [(.064,.053),(.062,.048),(.035,.034)],'core',wood,7)
            prop_loft(skin,[(x,.013,.382),(x,.034,.52),(x,.018,.90),(x,-.011,1.42),
                            (x,-.036,1.62)],[(.025,.028),(.127,.052),(.172,.066),(.168,.061),(.097,.037)],
                      panel,oak,7)
            prop_loft(skin,[(x,-.057,.528),(x,-.084,.722),(x,-.092,1.145),(x,-.075,1.457)],
                      [(.037,.016),(.067,.020),(.071,.020),(.051,.018)],panel,braid,7)
            for z in [.70,.94,1.18]:
                prop_loft(skin,[(x-.093,-.059,z),(x,-.117,z+.014),(x+.093,-.063,z)],
                          [(.011,.013)]*3,panel,wood,6)
    if kind=='warden':
        prop_loft(skin,[(0,-.179,1.362),(.006,-.238,1.47),(0,-.212,1.597),(0,-.184,1.663)],
                  [(.068,.039),(.096,.061),(.105,.055),(.061,.039)],'head',oak,6)
        prop_loft(skin,[(0,-.272,1.444),(0,-.287,1.51),(0,-.268,1.588)],
                  [(.014,.012),(.024,.016),(.018,.011)],'head',braid,7)
        for z in (.79,.86,.93):
            rope_loop(skin,(0,.015,z),(.190,.166),16,.022,.023,'core',braid)
        for s,n in [(-1,'R'),(1,'L')]:
            prop_loft(skin,[(s*.155,-.064,1.27),(s*.223,-.11,1.097),(s*.267,-.139,.989)],
                      [(.082,.034),(.064,.038),(.029,.027)],'arm'+n,wood,7)
    if kind=='charger':
        # Dark ferrule and a tied band at the gripped part of the shaft.
        prop_loft(skin,[(.296,-.143,.695),(.314,-.146,.743),(.33,-.142,.794)],
                  [(.048,.046),(.049,.047),(.041,.042)],'handL',wood,8)
        prop_loft(skin,[(.421,-.114,1.273),(.435,-.115,1.314),(.453,-.114,1.35)],
                  [(.052,.05),(.062,.053),(.071,.061)],'handL',wood,8)
        prop_loft(skin,[(.25,-.137,.51),(.306,-.143,.77),(.365,-.133,1.10),(.464,-.101,1.48)],
                  [(.030,.028),(.030,.029),(.029,.027),(.026,.025)],'handL',oak,7)
        prop_loft(skin,[(.442,-.10,1.308),(.467,-.118,1.407),(.488,-.132,1.537),(.486,-.108,1.582)],
                  [(.077,.066),(.141,.111),(.133,.102),(.063,.051)],'handL',braid,6)
        prop_loft(skin,[(-.141,-.134,1.22),(-.052,-.139,1.128),(.13,-.134,.977)],
                  [(.039,.018),(.041,.020),(.032,.017)],'core',linen,7)
    if kind=='echo':
        # The motif repeats in two open arcs above the shoulders.
        for z,r in [(1.50,.205),(1.45,.252)]:
            arc=[(r*math.cos(i*math.pi/10),.045,z+r*math.sin(i*math.pi/10)) for i in range(11)]
            prop_loft(skin,arc,[(.016,.015)]*11,'head',pale,6)
            for sign in (-1,1):
                prop_loft(skin,[(sign*.053,-.027,z-.1),(sign*.162,.015,z-.054),(sign*r,.045,z)],
                          [(.021,.022),(.019,.018),(.016,.015)],'head',braid,6)
        for s,n in [(1,'L'),(-1,'R')]:
            prop_loft(skin,[(s*.112,-.04,1.343),(s*.242,-.027,1.219),(s*.32,.004,1.009),
                            (s*.338,-.004,.852)],[(.114,.084),(.118,.071),(.084,.053),(.039,.039)],
                      'arm'+n,linen,8)
            prop_loft(skin,[(s*.064,-.095,1.554),(s*.075,-.129,1.42),(s*.119,-.103,1.24)],
                      [(.031,.03),(.043,.022),(.058,.018)],'head',pale,8)
    return skin,bones,animate


def eater():
    skin=Skin()
    peat,mask,edge,hole=map(tone,('42463b','b9ae87','dacf9e','1c1d19'))
    specs=[('core',(0,.02,.39),(0,-.08,.91),None),('crown',(0,-.068,.91),(0,-.19,1.43),'core'),
           ('rootL',(.27,.03,.51),(.34,-.018,.14),'core'),('rootR',(-.27,.03,.51),(-.34,-.018,.14),'core')]
    skin.loft([((0,.069,.095),.148,.129,'core',peat),((0,.053,.27),.309,.234,'core',peat),
               ((0,.044,.505),.339,.252,'core',peat),((0,.062,.79),.347,.287,'core',peat),
               ((0,.067,1.06),.253,.247,'crown',peat),((0,.035,1.32),.176,.157,'crown',mask)],15)
    # Face is built around a recessed mouth. The lower rim is a distinct volume.
    skin.loft([((0,-.129,.409),.141,.106,'core',peat),((0,-.178,.578),.209,.146,'core',mask),
               ((0,-.191,.64),.277,.164,'core',hole),((0,-.188,.918),.29,.161,'crown',hole),
               ((0,-.164,1.047),.229,.162,'crown',mask),((0,-.136,1.224),.162,.141,'crown',mask)],14)
    for i in range(10):
        angle=math.pi*i/9
        j=.26*math.cos(angle)
        for upper,z in [(True,1.035+.044*math.sin(angle)),(False,.602-.048*math.sin(angle))]:
            # Anchor every tooth in the curved gum rather than a plane.
            edge_depth=.318-.137*(j/.26)**2
            prop_loft(skin,[(j*.73,-edge_depth+.066,z),(j*.91,-edge_depth-.033,z+(-.039 if upper else .046)),
                            (j*.89,-edge_depth-.018,z+(-.122 if upper else .125))],
                      [(.023,.016),(.021,.015),(.004,.006)],'crown' if upper else 'core',edge,7)
    for s,n in [(1,'L'),(-1,'R')]:
        prop_loft(skin,[(s*.105,-.277,1.136),(s*.20,-.278,1.152),(s*.303,-.238,1.208)],
                  [(.064,.034),(.063,.033),(.027,.018)],'crown',edge,8)
        prop_loft(skin,[(s*.262,.014,.774),(s*.347,.01,.622),(s*.37,.014,.335),(s*.462,-.132,.057)],
                  [(.108,.114),(.119,.114),(.081,.078),(.035,.046)],'root'+n,peat,10)
        prop_loft(skin,[(s*.169,.12,.357),(s*.191,.092,.114),(s*.245,-.048,.035)],
                  [(.104,.083),(.081,.054),(.068,.037)],'root'+n,mask,8)
    return skin,specs,construct_pose('eater')


def replace_with_hull(skin, data, scale):
    from mathutils.kdtree import KDTree
    tree=KDTree(len(skin.vertices))
    for i,p in enumerate(skin.vertices):
        tree.insert(tuple(p[n]*scale[n] for n in range(3)),i)
    tree.balance()
    result=Skin()
    for world in data['vertices']:
        neighbors=tree.find_n(world,5)
        total=sum(1/(.015+n[2])**2 for n in neighbors)
        color=[0.0,0.0,0.0]
        influences={}
        for _,index,distance in neighbors:
            amount=1/((.015+distance)**2*total)
            for k,base in enumerate(skin.colors[index]):
                color[k]+=amount*base
            for name,weight in skin.weights[index].items():
                influences[name]=influences.get(name,0)+amount*weight
        top=sorted(influences,key=influences.get,reverse=True)[:4]
        mass=sum(influences[name] for name in top)
        normalized={name:influences[name]/mass for name in top}
        result.point(tuple(world[n]/scale[n] for n in range(3)),color,normalized)
    result.faces=data['faces']
    return result


def decimate_hull(obj,rig):
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    rig.data.pose_position='REST'
    m=obj.modifiers.new('Sampled solid cleanup','DECIMATE')
    m.ratio=.42
    m.use_collapse_triangulate=True
    bpy.ops.object.modifier_move_up(modifier=m.name)
    bpy.ops.object.modifier_apply(modifier=m.name)
    rig.data.pose_position='POSE'


def make_actions(rig,animate,skin,kind):
    # Keep the loaded edge of the post on the support plane. Use the
    # weighted surface, not an arbitrary bone origin or a runtime offset.
    planted=kind in {'warden','ferry_warden','pier_warden','summon_earthbound','summon_eater'}
    if planted:
        rest={b.name:b.matrix_local.inverted() for b in rig.data.bones}
        points=[(Vector(v),list(w.items())) for v,w in zip(skin.vertices,skin.weights) if v[2]<.55]
    rig.animation_data_create()
    tracks=rig.animation_data.nla_tracks
    for label,stop in ACTIONS.items():
        action=bpy.data.actions.new(label)
        action.use_fake_user=True
        rig.animation_data.action=action
        for n in range(stop):
            q=Pose(rig)
            animate(q,label,n/(stop-1))
            if planted and label!='Death':
                pose={k:m@rest[k] for k,m in q.world.items()}
                floor=min(sum((pose[k]@v).z*w for k,w in weights) for v,weights in points)
                q.target('core',Matrix.Translation((0,0,-floor))@q.world['core'])
            for b in rig.pose.bones:
                for key in ('location','rotation_quaternion'):
                    b.keyframe_insert(key,frame=n+1,group=b.name)
        track=tracks.new()
        track.name=label
        track.strips.new(label,1,action)
        track.mute=True
    rig.animation_data.action=None


def check_connections(obj,rig):
    """Trace material islands through physical seams on the evaluated skin.

    Two faces can belong to separate lofts and still intersect. Check that
    every solid part has a path back to the body, including ears and teeth
    on the *same* joint as the skull. Tolerance is 2 mm per BVH surface.
    """
    from mathutils.bvhtree import BVHTree
    faces=[tuple(face.vertices) for face in obj.data.polygons]
    links=list(range(len(obj.data.vertices)))

    def root(i):
        while i!=links[i]:
            links[i]=links[links[i]]
            i=links[i]
        return i

    for face in faces:
        for i in face[1:]:
            links[root(i)]=root(face[0])
    shells=[root(i) for i in range(len(links))]
    for name,phase in [('Idle',0),('Walk',.33),('Prepare',1),('Attack',.61),
                       ('Recover',.15),('Hurt',.5),('Death',.5),('Death',1)]:
        rig.animation_data.action=bpy.data.actions[name]
        bpy.context.scene.frame_set(1+round(phase*(ACTIONS[name]-1)))
        model=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        points=[model.matrix_world@v.co for v in model.data.vertices]
        tree=BVHTree.FromPolygons(points,faces,epsilon=.002)
        links=shells.copy()
        for a,b in tree.overlap(tree):
            links[root(faces[a][0])]=root(faces[b][0])
        loose=next((i for i in range(len(links)) if root(i)!=root(0)),None)
        if loose is not None:
            raise ValueError(f'{obj.name}/{name}@{phase} disconnected surfaces near vertex {loose}: {points[loose]}')


def scene_lights():
    world=bpy.data.worlds.new('Yeonmok ambience')
    world.use_nodes=True
    world.node_tree.nodes['Background'].inputs[0].default_value=(.27,.29,.31,1)
    world.node_tree.nodes['Background'].inputs[1].default_value=.52
    bpy.context.scene.world=world
    for pos,power,color in [((-4,-4,7),320,(1,.91,.77)),((3,2,5),165,(.74,.85,1))]:
        light=bpy.data.lights.new('Field light','AREA')
        light.energy=power;light.color=color;light.shape='DISK';light.size=4
        obj=bpy.data.objects.new(light.name,light);bpy.context.collection.objects.link(obj)
        obj.location=pos;obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()


def review(rig, output, poses=(('Idle',[0],[0,1,2,4,6]),('Walk',[.08,.33,.58,.83],[1,2]),
                              ('Attack',[.25,.62],[1]),('Death',[.8],[1])), *, matte=False):
    scene=bpy.context.scene
    scene.render.engine='BLENDER_EEVEE_NEXT'
    scene.render.resolution_x=288
    scene.render.resolution_y=244
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.eevee.taa_render_samples=12
    scene.view_settings.view_transform='Standard'
    scene_lights()
    if matte:
        material=bpy.data.materials.new('Neutral shape study')
        material.use_nodes=True
        shader=material.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value=(.36,.36,.36,1)
        shader.inputs['Roughness'].default_value=.92
        for obj in scene.objects:
            if obj.type=='MESH':
                obj.data.materials.clear()
                obj.data.materials.append(material)
            elif obj.type=='LIGHT':
                obj.data.color=(1,1,1)
    camera=bpy.data.cameras.new('Orthographic 30deg')
    camera.type='ORTHO';camera.ortho_scale=3.10
    camera_obj=bpy.data.objects.new(camera.name,camera)
    bpy.context.collection.objects.link(camera_obj);scene.camera=camera_obj
    output.mkdir(parents=True,exist_ok=True)
    for clip,phases,angles in poses:
        rig.animation_data.action=bpy.data.actions[clip]
        for phase in phases:
            scene.frame_set(1+round((ACTIONS[clip]-1)*phase))
            for bearing in angles:
                a=bearing*math.pi/4
                theta=math.atan2(2*math.cos(a)-math.sin(a),2*math.cos(a)+math.sin(a))
                eye=Vector((math.sin(math.pi/4-theta)*6, -math.cos(math.pi/4-theta)*6, 6/math.sqrt(3)))
                focus=Vector((0,0,.52))
                camera_obj.location=focus+eye
                camera_obj.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
                scene.render.filepath=str(output/f'{clip}-{phase:.2f}-{bearing}.png')
                bpy.ops.render.render(write_still=True)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('kind',choices=tuple(MODELS))
    parser.add_argument('--model-dir',type=Path,default=HERE.parent/'model')
    parser.add_argument('--asset-dir',type=Path,default=ROOT/'topview/assets/characters3d')
    parser.add_argument('--review',type=Path)
    parser.add_argument('--matte',action='store_true',help='render review frames with a neutral material')
    parser.add_argument('--paint-reference',action='store_true')
    parser.add_argument('--hull',type=Path)
    parser.add_argument('--reference-uv',action='store_true')
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps=30
    mesh,bones,animate=MODELS[args.kind]()
    scales={'hound':(.98,.55,1), 'boar':(.9,.65,1.03), 'stag':(.9,.76,.92),
            'bat':(.86,.91,.88), 'crow':(1.17,1.14,1.12), 'ferry_warden':(.95,.95,1.18),
            'empty_bier':(.94,.89,.95)}
    scale=scales.get(args.kind,(1,1,1))
    if args.hull:
        mesh=replace_with_hull(mesh,json.loads(args.hull.read_text()),scale)
    rig=skeleton(args.kind,bones)
    obj=mesh.bind(args.kind+' skin',rig)
    rig.scale=scale
    if args.hull:
        decimate_hull(obj,rig)
    make_actions(rig,animate,mesh,args.kind)
    if not args.hull and (args.kind.startswith('summon_') or args.kind in {
            'hound','stag','boar','bat','crow','ghost','shade','lantern',
            'empty_bier','ferry_warden','pier_warden','warden'}):
        check_connections(obj,rig)
    if args.paint_reference or args.reference_uv:
        sys.path.insert(0,str(HERE))
        from reference_paint import paint,texture
        method=texture if args.reference_uv else paint
        method(obj,args.kind,ROOT/'topview/assets',rig.scale)
    rig.animation_data.action=bpy.data.actions['Idle']
    bpy.context.scene.frame_set(1)
    bpy.context.preferences.filepaths.save_version=0
    args.model_dir.mkdir(parents=True,exist_ok=True)
    args.asset_dir.mkdir(parents=True,exist_ok=True)
    model=args.model_dir/(args.kind+'.blend')
    bpy.ops.wm.save_as_mainfile(filepath=str(model.resolve()),compress=True)
    rig.animation_data.action=None
    for t in rig.animation_data.nla_tracks:
        t.mute=False
    asset=args.asset_dir/(args.kind+'.glb')
    obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(asset.resolve()),export_format='GLB',use_selection=True,
        export_animations=True,export_animation_mode='NLA_TRACKS',export_texcoords=args.reference_uv,export_morph=False,
        export_vertex_color='MATERIAL',export_optimize_animation_size=True,export_anim_slide_to_zero=True)
    report={'source':model.name,'boneCount':len(bones),'vertexCount':len(mesh.vertices),
            'glbSha256':hashlib.sha256(asset.read_bytes()).hexdigest(),
            'clips':{n:(f-1)/30 for n,f in ACTIONS.items()}}
    print('MONSTER',json.dumps(report,sort_keys=True))
    if args.review:
        for t in rig.animation_data.nla_tracks:
            t.mute=True
        review(rig,args.review,matte=args.matte)


MODELS={'hound':hound,'crow':crow,'boar':lambda:tusked_or_antlered(False),
        'stag':lambda:tusked_or_antlered(True),'bat':bat,
        'lantern':lantern,'empty_bier':empty_bier,'ferry_warden':ferry_warden,'shade':ritual_shroud,'ghost':wandering_ghost,
        **{kind:(lambda n=kind:guardian(n)) for kind in ('warden','pier_warden','binding')},
    **{kind:(lambda n=kind:humanoid(n)) for kind in ('possessed','mourner','medium','woodcutter','village_woman','village_healer','baeksan','yeonsil')},
        **{'summon_'+kind:(lambda n=kind:summon_form(n)) for kind in ('stalker','lantern','charger','warden','host','eater','echo','earthbound')}}

if __name__=='__main__':
    main()
