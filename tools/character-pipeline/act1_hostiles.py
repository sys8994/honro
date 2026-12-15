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
    'possessed': (.997, .94, '5f6774','6c6d73','4b4447','4c3730','1e191c','hwigyeom',1.14,1.08),
    'mourner': (1.047, 1.1, 'ac9d88','c9bba6','807264','756040','413224','hwigyeom',1.22,1.0),
    'medium': (.963, .98, 'c5b6a0','cebeaa','473e49','594037','aba196','sodan',1.12,1.06),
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
        # The lower half of the same atlas is now woven, stained hemp.
        # Keep face texel density and a single material across skin and costume.
        for i,(p,c,w,uv) in enumerate(self.vertices):
            if i<len(donors[LOOK[kind][7]][0]):
                pixel=(uv[0],.5*uv[1])
            else:
                x,y,z=p
                pixel=(.5+.84*x+.205*z,.526+.22*y-.09*z+.035*x)
                if y<1.46:
                    c *= 1+.115*sin(x*123+y*19+z*74)+.054*cos(y*177+z*105)
            self.vertices[i]=(p,c,w,pixel)

    def head(self,donor):
        self.skin = '8a715d' if self.hood else 'ae8a71' if self.woman else '917367'
        start = len(self.vertices)
        super().head(donor)
        # Carve the sunken cheek into the actual donor. Keep the head/neck seam.
        for p,c,_,uv in self.vertices[start:start+len(donor[0])]:
            p[0] *= 1-.14*np.exp(-((p[1]-1.538)/.032)**2)
            if self.hood:
                p[1] -= .018*np.exp(-((p[1]-1.5)/.025)**2)
                p[0] *= .91-.14*np.exp(-((p[1]-1.54)/.035)**2)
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
            img *= (1-.4*stain(22,67,29,19))[:,:,None]
            img *= (1-.98*np.minimum(1,stain(0,162,10,16)*1.85))[:,:,None]
        if self.woman:
            img *= (1+.47*stain(25,123,19,17)+.32*stain(14,85,22,8))[:,:,None]
            img *= (1-.46*(np.cos(.69*y+.06*dx)>.77)*stain(15,79,19,10))[:,:,None]
        eye = np.clip(stain(18,ry,7,2.8 if self.hood else 4.3)*1.64,0,1)[:,:,None]
        img = img*(1-eye)+[211,244,229]*eye
        img[230:]=255
        from scipy.ndimage import gaussian_filter
        rng=np.random.default_rng(337)
        raw=rng.normal(size=x.shape)
        large=gaussian_filter(raw,(6,3))*13
        fibre=gaussian_filter(raw,(3,.61))*5
        spots=np.minimum(0,1.06-large)*.36
        textile=(.91+.038*raw+.079*fibre+.062*large+spots-.053*np.cos(x*2.18))[:,:,None]
        img=np.vstack([img,255*textile*[1,.985,.956]])
        buf=io.BytesIO()
        Image.fromarray(img.clip(0,255).astype(np.uint8)).save(buf,'JPEG',quality=93,subsampling=0)
        self.texture=buf.getvalue()
        if self.hood:
            # Tall off-centre folded hemp hood and open side flaps.
            self.rings([(1.623,.154,.184,0,.016,.62),(1.653,.158,.184,0,.015,1.09),
                        (1.785,.101,.121,-.02,0,1),(1.888,.031,.038,-.039,-.022,1.05),
                        (1.901,.008,.011,-.064,-.067,.72)],18,'d2c5ac','head',.098,
                       lambda p,a,j:p+[.012*sin(4*a),.051*cos(a) if j<2 else .024*cos(3*a),.024*sin(6*a)])
            for i in range(13):
                a=1.03+4.19*i/12
                x,z=sin(a),cos(a)
                self.cord([(.096*x,1.741,.122*z),(.15*x,1.622,.172*z),
                           (.135*x,1.528,.164*z),(.13*x,1.39+.045*cos(4*i),.133*z)],
                          [.026,.049,.055,.02],'c3b493' if i%2 else 'ac9e8a','head',5,.71)
            for s,_ in SIDES:
                self.cord([(.104*s,1.686,.075),(.114*s,1.53,.11),(.136*s,1.364,.16),
                           (.154*s,1.152-.069*s,.184)],[.05,.041,.034,.017],'c6b391','head',5,.36)
            # Deep shadow under the folded brim; keep the eyes visible.
            self.rings([(1.602,.13,.153,0,0,.7),(1.643,.152,.18,0,.009,1.1)],
                       12,'8e7a5c','head',.02,lambda p,a,j:p+[0,.036*cos(a),0])
            self.cord([(-.04,1.853,-.052),(-.083,1.818,-.228),(-.06,1.883,-.321),
                       (-.076,1.811,-.396)],[.029,.032,.026,.001],'c7b591','head',4,.22)
        elif self.woman:
            for i in range(-6,7):
                x=i*.013
                self.cord([(x,1.647-abs(x)*.84,.132-abs(x)*.59),
                           (x*1.069,1.697-abs(x)*.58,.067),(x*.56,1.73,-.042)],
                          [.007,.012,.009],'d8cfbb' if i%2 else 'a8a096','head',5,.87)
            self.oval((0,1.735,-.034),(.058,.065,.066),'aaa093','head',9)
            for s,_ in SIDES:
                self.cord([(.026*s,1.765,-.05),(.064*s,1.764,-.092),(.088*s,1.73,-.147),
                           (.095*s,1.695+.034*s,-.201),(.111*s,1.689+.056*s,-.255),
                           (.115*s,1.653+.069*s,-.31),(.198*s,1.474+.111*s,-.419)],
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

        if not self.woman:
            for side,_ in SIDES:
                self.cord([(.014*side,1.605,.136),(.042*side,1.623,.127),(.083*side,1.628,.079)],
                          [.011,.015,.004],'302129','head',5)
                self.cord([(.032*side,1.54,.095),(.069*side,1.499,.076),(.019*side,1.43,.117)],
                          [.004,.016,.001],self.hair,'head',6)
            self.oval((0,1.47,.114),(.028,.033 if self.hood else .043,.017),'372626','head')
        if self.archer:
            self.oval((0,1.753,-.026),(.065,.069,.068),'201a20','head',10)
            for i in (-3,-2,-1,3):
                x=i*.02
                self.cord([(x,1.669,.091),(x*1.3,1.598,.147-.38*abs(x)),
                           (x*1.35+.015,1.497+.084*cos(i*3),.131-.53*abs(x))],
                          [.01,.007,.001],self.hair,'head',4)

    def dress(self):
        start=len(self.vertices)
        super().dress()
        # Cut down the undercoat. Rebuild its edge with weighted overlapping gores.
        for i,(p,c,w,_) in enumerate(self.vertices[start:]):
            x,y,z=p
            if i<(180 if self.woman else 108):
                a=np.arctan2(x,z)
                fold=.069*sin(12*a+1.9*y)+.035*cos(5*a-2*y)
                p[0]*=1+fold
                p[2]*=1+fold
                c *= .93+4.6*fold
                if self.woman:
                    if y<.26:
                        p[1]+=.018-.013*(1+sin(i*8.12))
                        c*=.58+.16*cos(i*2.3)
                    p[0]*=1.12
                    p[2]*=1.081
                    if y>=.94:
                        # At the high waist the back must follow the bent spine.
                        w.clear()
                        t=1. if y>1. else .56
                        w.update(core=t,hips=1-t)
                        p[0]*=.86
                        p[2]=p[2]*.82+.009
                else:
                    if y<.772:
                        p[1]-=.062*(.5+.5*sin(i*8.12))
                        c*=.55+.19*cos(2.3*i)
                    p[2]*=.91
            elif y>1.33 and c[0]>.51:
                c*=.64
        for i in range(22):
            a=TAU*i/22
            x,z=sin(a),cos(a)
            f='L' if x>0 else 'R'
            q=.58*abs(x)
            weights={'hips':1-q,'thigh'+f:q}
            if self.woman:
                # Bias the wrapping to the left and leave one long trailing sleeve tie.
                h=.62+.121*sin(i*2.1)
                points=[(.113*x,1.155,.109*z),(.184*x,.966,.161*z),
                        (.218*x,.725,.193*z),(.251*sin(a+.11),h,.226*cos(a+.11))]
                cloth=['92806e','c5b39b','b5a089'][i%3]
                if z<.44 or i%2:continue
            else:
                h=.524+.094*sin(i*5.14)
                points=[(.141*x,.969,.12*z),(.193*x,.863,.152*z),
                        (.242*x,.691,.179*z),(.257*sin(a+.078),h,.197*cos(a+.078))]
                cloth=(['635a5c','626775','484651'] if self.archer else ['a99b83','978872','c0b093'])[i%3]
            self.cord(points,[.042,.062,.051,.005],cloth,weights,5,.63)
        for side,_ in SIDES:
            self.cord([(.082*side,1.407,.021),(.149*side,1.322,.109),
                       (.137*side,1.142,.136),(.032*side,1.024,.157),(-.134*side,.963,.084)],
                      [.038,.056,.049,.04,.024],self.coat,'core',6,.51)
            if self.woman:
                self.cord([(.039*side,1.227,.146),(.072*side,1.112,.183),
                           (.114*side,.983,.207),(.154*side,.841,.204),(.216*side,.723,.227)],
                          [.026,.036,.031,.038,.007],'dcc7a8','core',6,.38)
        if self.hood:
            # Two depths of overlapping straw bundles and split, arcing reeds.
            for j in range(2):
                for i in range(41):
                    a=.93+4.46*(i+.23*j)/40
                    x,z=sin(a),cos(a)
                    h=.692+.218*j+.113*sin(i*4.487)
                    tint=['7d603f','b3966d','80613a','c6a775','967447'][(i+j)%5]
                    w=.32+.082*j+.032*sin(i*2)
                    self.cord([(.112*x,1.408,.083*z),(.221*x,1.344,.201*z),
                               (.302*x,1.231+.056*j,.259*z),(.342*x,1.025+.112*j,.321*z),
                               (w*x,h,.362*z-.062)],
                              [.016,.034,.032,.025,.002],tint,'core',4,.56)
                    if j:
                        self.cord([(.124*x,1.399,.092*z),(.239*x,1.358,.21*z),
                                   (.328*x,1.257,.291*z),(.383*x,1.174+.06*cos(5*i),.345*z-.043)],
                                  [.011,.018,.013,.002],'cbb07d' if i%2 else '765b3e','core',4,.7)
        if self.archer:
            for i in range(19):
                a=.45+5.38*i/18
                x,z=sin(a),cos(a)
                self.cord([(.097*x,1.383,.077*z),(.207*x,1.322,.171*z),
                           (.258*x,1.193,.218*z),(.29*x,.896+.151*sin(i*5),.276*z)],
                          [.049,.057,.053,.005],['5d5b68','7c706d','474451'][i%3],'core',5,.66)
        if self.woman:
            # Short outer jeogori and one split end. The skirt carries the volume.
            self.rings([(1.011,.181,.146,0,-.009,.65),(1.076,.17,.141,0,-.009,.87),
                        (1.153,.166,.144,0,-.008,1),(1.31,.189,.114,0,-.013,.95),
                        (1.374,.13,.084,0,0,1)],24,'c1ac93','core',.075,
                       lambda p,a,j:p+[0,.053*sin(a*5+.13) if j==0 else 0,0])
            for i in range(3):
                x=-.066-.032*i
                self.cord([(x,1.252,-.116),(x,1.031,-.138),(x*1.14,.921,-.143),
                           (x*1.29,.769+.055*i,-.149)],[.041,.059,.044,.01],
                          'bba68e' if i%2 else 'a9947b','core',6,.61)
        else:
            for i in range(3):
                self.cord([(.18*self.width*sin(a),.968+.019*i+.046*cos(a+i*2),.155*cos(a))
                           for a in np.linspace(0,TAU,20)],.015,'705142' if i==1 else '443535','core',5)
        self.cord([(-.086,1.318,.137),(-.103,1.248,.148),(-.087,1.131,.136)],
                  [.022,.027,.009],'803a2d','core',4,.24)

    def arm(self,side,s):
        x=side*self.shoulder
        start=len(self.vertices)
        super().arm(side,s)
        for i,(p,c,w,_) in enumerate(self.vertices[start:]):
            y=p[1]
            if i<129:
                a=sin(5.191*i+.48*y)
                factor=1+.18*a if self.woman else .78+.116*a
                p[0]=x+factor*(p[0]-x)
                p[2]*=factor
                c*=.83+.33*a
                if .82<y<.94:
                    c*=.58
                    if not self.woman:
                        p[1]+=.042
            elif y<.726 and (self.woman or side<0):
                p[1]+=.025
                p[2]*=.78
        for j in range(9):
            a=TAU*j/9
            u,v=sin(a),cos(a)
            r=.104 if self.woman else .074
            self.cord([(x+.05*u,1.042,.05*v),(x+.86*r*u,.955,.99*r*v),
                       (x+r*u,.867,r*v),(x+1.12*r*u,.83+.036*sin(j*4.6),1.21*r*v)],
                      [.023,.038,.031,.003],self.coat if j%3 else self.sleeve,'fore'+s,5,.56)
        if self.woman or side<0:
            for i in range(4):
                z=.018*(i-1.5)
                self.cord([(x,.749,z),(x-.012*side,.701,z*1.15),(x-.024*side,.647+.01*cos(i*2),z*1.29),
                           (x-.044*side,.63+.009*cos(i*3),z*1.27)],
                          [.013,.012,.009,.003],self.skin,'hand'+s,5)
        self.cord([(x,.947,0),(x,.875,0),(x,.798,0)],[.046,.039,.031],self.skin,'fore'+s,8)

    def leg(self,side,s):
        start=len(self.vertices)
        super().leg(side,s)
        x=side*.096
        for i,(p,c,w,_) in enumerate(self.vertices[start:]):
            if self.archer and ('boot'+s in w or p[1]<.297 and len(w)==1):
                c[:]=[.224,.146,.098] if p[1]>.01 else [.082,.044,.032]
                if 'boot'+s in w:
                    p[2]*=.85
                    if p[2]>.08:p[1]*=.69
            elif not self.woman and i<63:
                f=.9+.097*sin(i*5.2)
                p[0]=x+(p[0]-x)*f
                p[2]*=f
                p[1]+=.022*sin(4*i)
                c*=.79+.24*cos(3.93*i)
        if self.woman:return
        for i in range(8):
            a=TAU*i/8
            u,v=sin(a),cos(a)
            w={'thigh'+s:.47,'shin'+s:.53}
            self.cord([(x+.069*u,.526,.076*v),(x+.089*u,.423,.094*v),
                       (x+.09*u,.337,.096*v),(x+.092*u,.205+.061*cos(i*5),.082*v)],
                      [.022,.041,.031,.002],self.lower if i%2 else self.coat,w,5,.69)
        if self.archer:
            self.oval((x,.481,.069),(.055,.076,.033),self.skin,{'thigh'+s:.52,'shin'+s:.48})
            for i in range(5):
                self.oval((x+side*(i-2)*.022,.022,.154-.005*i),
                          (.018-.001*i,.021,.044-.004*i),self.skin,'boot'+s,5)
        else:
            for j in range(4):
                self.cord([(x+.063*sin(a),.112+.027*j+.023*sin(2*a),.072*cos(a))
                           for a in np.linspace(0,TAU,13)],.009,'645137','shin'+s,4)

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
