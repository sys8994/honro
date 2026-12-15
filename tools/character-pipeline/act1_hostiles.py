"""Act 1 human monsters. Reuse the wardrobe, donor UVs, UAL1 and planted legs.
Run from the repo root with the dependencies of act1_npc.py.
"""
from act1_npc import (Villager, donor_face, OUT, HERE, SIDES, TAU)
import hashlib
import io
import json
import subprocess
from math import sin, cos, pi
import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation

# Palette, marked silhouettes and roles from topview/assets/actors/{kind}.webp.
LOOK = {
    'possessed': (.997, .94, '686265','736968','544e51','4c3730','1e191c','hwigyeom',1.14,1.08),
    'mourner': (1.047, 1.1, '958364','b49f78','67533f','756040','413224','hwigyeom',1.22,1.0),
    'medium': (.963, .98, 'c5b6a0','cebeaa','493c42','6e5247','aba196','sodan',1.12,1.06),
}


def ease(f):
    q = min(1,max(0,f))
    return q*q*(3-2*q)


def xyz(x,y=0,z=0):
    return Rotation.from_euler('YXZ',[y,x,z])


class Hostile(Villager):
    hem_span = .145


    def __init__(self,kind,donors):
        self.hood = kind=='mourner'
        self.archer = kind=='possessed'
        self.stance_width = .086 if self.archer else .042 if self.hood else .009
        super().__init__(kind,donors,LOOK)

    def head(self,donor):
        self.skin = '796756' if self.hood else '908175' if self.woman else '877264'
        start = len(self.vertices)
        super().head(donor)
        # Carve the sunken cheek into the actual donor. Keep the head/neck seam.
        for p,c,_,uv in self.vertices[start:start+len(donor[0])]:
            p[0] *= 1-.14*np.exp(-((p[1]-1.538)/.032)**2)
            if self.hood:
                p[1] -= .018*np.exp(-((p[1]-1.5)/.025)**2)
                p[0] *= .91
            c[:] = 1
        # Hand-placed tonal masks in the shared cylinder projection.
        img = np.asarray(Image.open(io.BytesIO(self.texture)),float)
        y,x = np.mgrid[:256,:256]
        dx = abs(x-128)
        def stain(cx,cy,w,h):
            return np.exp(-((dx-cx)/w)**2-((y-cy)/h)**2)
        ry = 103 if self.woman else 92
        grain = .93+.04*np.sin(x*.26+np.sin(y*.17))+.025*np.cos(.32*y+.39*x)
        shade = (1-.72*stain(19,ry,18,12)-.42*stain(37,135,15,27)
                 -.78*stain(0,165 if self.woman else 159,18,10))
        shade -= .36*stain(18+.28*(y-146),151,2,16)
        shade -= .37*stain(22-1.7*np.sin(y*.31),112,1.8,22)
        img *= (grain*shade)[:,:,None]*[.74,.81,.84]
        if self.hood:
            # The wailing mourner has a hollow, dropped jaw under the hood.
            img *= (1-.98*np.minimum(1,stain(0,162,10,16)*1.85))[:,:,None]
        if self.woman:
            img *= (1-.46*(np.cos(.69*y+.06*dx)>.77)*stain(15,79,19,10))[:,:,None]
        eye = np.clip(stain(18,ry,7,3.2)*1.64,0,1)[:,:,None]
        img = img*(1-eye)+[211,244,229]*eye
        img[230:]=255
        buf=io.BytesIO()
        Image.fromarray(img.clip(0,255).astype(np.uint8)).save(buf,'JPEG',quality=93,subsampling=0)
        self.texture=buf.getvalue()
        if self.hood:
            # Tall off-centre folded hemp hood and open side flaps.
            self.rings([(1.623,.154,.184,0,.016,.62),(1.653,.158,.184,0,.015,1.09),
                        (1.785,.101,.121,-.02,0,1),(1.888,.031,.038,-.039,-.022,1.05),
                        (1.901,.008,.011,-.064,-.067,.72)],12,'dfcba5','head',.048,
                       lambda p,a,j:p+[0,.033*cos(a) if j<2 else 0,0])
            for s,_ in SIDES:
                self.cord([(.115*s,1.686,.075),(.132*s,1.53,.093),(.136*s,1.364,.126),
                           (.153*s,1.26-.067*s,.16)],[.04,.038,.029,.018],'c6b391','head',5,.36)
            # Deep shadow under the folded brim; keep the eyes visible.
            self.rings([(1.602,.13,.153,0,0,.7),(1.643,.152,.18,0,.009,1.1)],
                       12,'8e7a5c','head',.02,lambda p,a,j:p+[0,.036*cos(a),0])
            self.cord([(-.04,1.853,-.052),(-.083,1.818,-.228),(-.06,1.883,-.321),
                       (-.076,1.811,-.396)],[.029,.032,.026,.001],'c7b591','head',4,.22)
        elif self.woman:
            self.oval((0,1.735,-.034),(.058,.065,.066),'aaa093','head',9)
            for s,_ in SIDES:
                self.cord([(.026*s,1.765,-.05),(.064*s,1.764,-.092),(.088*s,1.73,-.147),
                           (.095*s,1.695+.034*s,-.201),(.111*s,1.689+.056*s,-.255),
                           (.115*s,1.653+.069*s,-.31),(.156*s,1.513+.097*s,-.39)],
                          [.018,.03,.039,.04,.035,.031,.003],'e2d5bb','head',5,.23)
                self.cord([(.041*s,1.67,.088),(.081*s,1.614,.08),(.083*s,1.534,.095),
                           (.064*s,1.449,.121)],[.014,.014,.009,.001],'ded1ba','head',4)
        else:
            for s,_ in SIDES:
                for i in range(3):
                    self.cord([(.065*s,1.66,.053-.04*i),(.107*s,1.578,.062-.051*i),
                               ((.092+.014*i)*s,1.475-.035*i,.089-.07*i),(.134*s,1.405,.11-.115*i)],
                              [.018,.021,.014,.001],self.hair,'head',4)
            self.cord([(0,1.73,-.019),(.031,1.788,-.042),(-.018,1.801,-.14)],
                      [.037,.035,.008],self.hair,'head',6)

    def dress(self):
        start=len(self.vertices)
        super().dress()
        # Ragged lower edge, over a continuous skirt. No loose floating cards.
        for i,(p,c,_,_) in enumerate(self.vertices[start:]):
            if p[1]<(.255 if self.woman else .772):
                p[1] -= (.012 if self.woman else .047)*(.5+.5*sin(i*8.12))
                c *= .67+.19*cos(2.3*i)
            if self.woman and .94<p[1]<1.16 and i<180:
                p[2] += .045
            if not self.woman and p[1]>1.33 and c[0]>.51: c *= .58
        edge = '897968' if self.woman else '6c6160' if self.archer else '807153'
        for i in range(11):
            a=TAU*i/11
            x,z=sin(a),cos(a)
            if abs(x)>.93: continue
            y=.55+.108*sin(i*7.6) if not self.woman else .64+.14*cos(i*4)
            self.cord([(.145*x,1.045,.123*z),(.18*x,.89,.153*z),(.205*x,.732,.177*z),
                       (.235*x,y,.188*z)],[.022,.044,.052,.003],edge,
                      {'hips':.56,'thigh'+('L' if x>0 else 'R'):.44},4,.38)
        if self.hood:
            for j in range(2):
                # Broad layered straw shoulder mass with tapered, broken edges.
                for i in range(19):
                    a=.92+4.44*i/18
                    x,z=sin(a),cos(a)
                    length=.165*j+.124*sin(i*4.48)
                    self.cord([(.116*x,1.386,.10*z),(.241*x,1.328,.21*z),
                               (.308*x,1.202,.262*z),((.36+.048*sin(i*5))*x,.803+length,.37*z)],
                              [.028,.071,.063,.002],['7f633e','c0a876','6f5337','a28958'][(i+j)%4],'core',4,.52)
            for i in range(14):
                a=.99+4.27*i/13
                x,z=sin(a),cos(a)
                self.cord([(.143*x,1.389,.105*z),(.254*x,1.334,.209*z),(.328*x,1.17+.067*sin(5*i),.267*z)],
                          [.026,.057,.001],'cbb17e' if i%2 else '887049','core',4,.48)
        if self.archer:
            for i in range(14):
                a=.66+4.97*i/13
                x,z=sin(a),cos(a)
                self.cord([(.112*x,1.38,.097*z),(.21*x,1.315,.174*z),(.314*x,1.113+.112*sin(i*5),.248*z)],
                          [.045,.061,.003],['5e585c','90817a','544e55'][i%3],'core',4,.43)
        if self.woman:
            # Loose coat tails. The shoulder and waist follow the same chest.
            for side,_ in SIDES:
                for j in range(3):
                    x=side*(.061+.05*j)
                    self.cord([(x,1.34,-.081),(x,1.217,-.146+.009*j),
                               (1.07*x,.98,-.177+.01*j),(x*1.33,.71+.121*j,-.21)],
                              [.051,.067,.056,.012],'b3a18b','core',5,.45)
        # A faded seal with a torn corner rather than text.
        self.cord([(-.086,1.318,.137),(-.103,1.248,.148),(-.087,1.131,.136)],
                  [.022,.027,.009],'803a2d','core',4,.24)

    def arm(self,side,s):
        start=len(self.vertices)
        super().arm(side,s)
        x=side*self.shoulder
        for p,c,_,_ in self.vertices[start:]:
            if .822<p[1]<.93:
                c *= .51
                if self.woman: p[0] = x+1.23*(p[0]-x)
        for i in range(4):
            a=i*1.65
            rx,rz=.056*sin(a),.066*cos(a)
            self.cord([(x+rx,.976,rz),(x+rx*1.52,.87,rz*1.5),(x+rx*1.62,.766+.034*sin(i*4),rz*1.65)],
                      [.017,.035,.001],self.sleeve,'fore'+s,4,.43)

    def leg(self,side,s):
        start=len(self.vertices)
        super().leg(side,s)
        if not self.archer:return
        # Torn trousers, exposed ankles and a low, splayed bare forefoot.
        x=side*.096
        for i,(p,c,w,_) in enumerate(self.vertices[start:]):
            if 'boot'+s in w or p[1]<.297 and len(w)==1:
                c[:] = [.224,.146,.098] if p[1]>.01 else [.082,.044,.032]
                if 'boot'+s in w:
                    p[2]*=.85
                    if p[2]>.08:p[1]*=.69
            elif p[1]<.32:
                p[1]+=.043*sin(4*i)
                c*=.58
        for i in range(5):
            self.oval((x+side*(i-2)*.022,.022,.154-.005*i),
                      (.018-.001*i,.021,.044-.004*i),self.skin,'boot'+s,5)

    def props(self):
        if self.woman:return
        # A separate prop pivot sits inside the curled palm. The gameplay
        # origin and the silhouette of the carried prop are independent.
        x=self.shoulder-.017
        self.joint('grip','handL',x,.742,.015)
        self.oval((x,.743,.013),(.035,.043,.048),self.skin,'handL')
        if self.hood:
            self.cord([(x,.266,.002),(x-.012,.631,.008),(x,.742,.015),(x+.027,1.001,.009),
                       (x+.005,1.132,.048),(x-.03,1.163,.073)],
                      [.013,.018,.02,.025,.031,.021],'583620','grip',7)
            self.cord([(x+.02,.954,.011),(x+.027,1.016,.012)],.029,'b29460','grip',7)
        else:
            self.joint('draw','grip',x,.742,-.088)
            for s,_ in SIDES:
                self.cord([(x,.742,.015),(x,.742+s*.13,.054),(x,.742+s*.288,.015),
                           (x,.742+s*.411,-.088),(x,.742+s*.492,-.067)],
                          [.017,.021,.018,.012,.006],'7c4932','grip',6)
                self.cord([(x,.742+s*.29,.013),(x,.742+s*.324,-.014)],.02,'cb9a60','grip')
                first=len(self.vertices)
                self.cord([(x,.742,-.088),(x,.742+s*.407,-.088)],.003,'b8ded8','grip',3)
                for _,_,w,_ in self.vertices[first:first+3]:
                    w.clear()
                    w['draw']=1

    def prop_tracks(self,clip,phases):
        if not self.archer or clip not in ('Prepare','Attack'): return {}
        a=self.bones['draw'][1]-self.bones['grip'][1]
        return {'draw':np.array([a+self.draw_offset(clip,t) for t in phases])}

    def draw_offset(self,clip,t):
        amount=ease((t-.32)/.68) if clip=='Prepare' else 1-ease(t/.36) if clip=='Attack' else 0
        return amount*np.array([-.14,-.08,-.387])

    def load_shift(self,clip,t):
        crouch = .091 if self.archer else .051 if self.hood else .037
        shift = np.array([0,-crouch*(.63 if clip=='Walk' else 1.),0])
        if clip not in ('Prepare','Attack','Recover','Wail'): return shift
        back=ease(t) if clip=='Prepare' else 1-ease(t/.73) if clip!='Recover' else 0
        front=0 if clip=='Prepare' else 1-ease(t) if clip=='Recover' else 1-back
        return shift+np.array([.042*(front-back),-.021*back-.045*front,.018*(front-back)])

    def clips(self):
        clips=dict(Idle=2.64,Walk=.89,Prepare=.45,Attack=.4,Recover=.56,Hurt=.68,Death=1.26)
        if self.hood: clips['Wail']=.52
        return clips

    @property
    def stride(self):
        return (.86 if self.hood or self.woman else 1.03)*self.scale

    def pose(self,clip,t,axis):
        cycle=clip in ('Prepare','Attack','Wail','Recover')
        root,r=super().pose(clip,t,axis)
        dead=clip=='Death'
        weight=1-ease(t/.54) if dead else 1
        winding=ease(t) if clip=='Prepare' else 1 if clip in ('Attack','Wail') else 1-ease(t) if clip=='Recover' else 0
        through=ease(t/.64) if clip in ('Attack','Wail') else 1-ease(t) if clip=='Recover' else 0
        # Take the upper-body rhythm from UAL and keep its counter-swing.
        lean=.56 if self.archer else .395 if self.hood else .51
        pitch=(lean+(.039*sin(t*TAU) if clip=='Idle' else 0))*weight
        pitch-=winding*(.486 if self.archer else .495)
        pitch+=through*(.14 if self.archer else .5)
        wail=sin(t*pi)**2 if clip=='Wail' else 0
        pitch-=.38*wail
        yaw=(-.46 if self.archer else -.24)*winding+.34*through
        r['core']=xyz(pitch,yaw)*r['core']
        r['head']=xyz(-pitch*.78,-yaw*.77,.13*weight if self.woman else -.071*weight)*r['head']
        for side,s in SIDES:
            left=s=='L'
            arm,fore='arm'+s,'fore'+s
            if not dead:
                f=.49 if self.woman else .34
                if clip=='Walk':
                    r[arm]=xyz(-lean*.71,-side*.11,.09*side)*r[arm]
                else:
                    a=-lean+.094-.12*side+.07*sin(TAU*t+side) if not cycle else .018
                    if clip=='Hurt': a-=.52*sin(pi*t)**2
                    r[arm]=xyz(a,-.16*side,.26*side)
                    r[fore]=xyz(-f-.074*sin(TAU*t)**2)
                if cycle:
                    if self.archer:
                        if left:
                            r[arm]=xyz(.018-1.46*winding+.4*through,-.16+.48*winding,.26-.14*winding)
                            r[fore]=xyz(-.34+.17*winding)
                        else:
                            r[arm]=xyz(.018-.37*winding+.55*through,.16+.72*winding,.26*side-.38*winding)
                            r[fore]=xyz(-.34-1.76*winding+.71*through)
                    else:
                        lead=left if self.hood else not left
                        r[arm]=xyz(.018-(1.22 if lead else .58)*winding-.69*through,
                                   side*(-.16+.27*winding),side*(.26+.41*(winding-through)+.59*wail))
                        r[fore]=xyz(-.27*wail-f-(.95 if lead else .54)*winding+(.94 if lead else .41)*through)
                    r[arm]=xyz((-lean+.094-.12*side-.018)*(1-winding))*r[arm]
            if left and not self.woman:
                absolute=r['core']*r[arm]*r[fore]*r['handL']
                tilt=.72*sin(pi*t)**2 if clip=='Hurt' else 0
                r['grip']=absolute.inv()*xyz(.16+.59*through,.12,.13 if self.hood else -.34-tilt)
        return root,r


if __name__=='__main__':
    file=OUT/'manifest.json'
    manifest=json.loads(file.read_text())
    donors={k:donor_face(v,k) for k,v in json.loads(subprocess.check_output(['node',HERE/'npc-donor.mjs'])).items()
            if k in ('hwigyeom','sodan')}
    for kind in LOOK:
        model=Hostile(kind,donors)
        entry=manifest[kind]
        path=OUT/(kind+'.glb')
        data=model.bake(entry['geometry']['downAxis'])
        path.write_bytes(data)
        entry.pop('bounds',None)
        entry.update(source='tools/character-pipeline/act1_hostiles.py',lightHumanoid=True,
                     glb=entry['geometry']['asset'],glbSha256=hashlib.sha256(data).hexdigest(),
                     triangles=len(model.faces),clips=model.clips(),strideM=round(model.stride,5))
        print(kind,len(model.bones),len(model.faces),len(data))
    file.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    for kind in LOOK:
        subprocess.run(['node',OUT.parents[1]/'tools/sample-actor-geometry.mjs','--model',kind],check=True)
