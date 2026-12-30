"""3막의 적. 봉문군의 빈 갑옷, 장부귀, 물에 묶인 이. act1_npc.py의 의존성으로 돈다.

    python -B tools/character-pipeline/act3_hostiles.py [kind ...] [--out 폴더]

갑옷 안에는 얼굴도 손도 만들지 않는다. 투구 속과 소매 끝은 어두운 빈자리다.
"""
import hashlib, io, json, subprocess, sys
from math import cos, pi, sin

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

from act1_npc import GLB, HERE, OUT, SIDES, TAU, Villager, color, donor_face
from act1_hostiles import Hostile, LOOK, ease, xyz

#          키     품   겉      소매     아래     깃      머리     원천      턱   길이
LOOK.update({
    'seal_guard': (1.03,1.10,'3b4350','343b46','2d3038','6b3a2c','17161a','hwigyeom',1,1),
    'seal_archer': (1.0,.97,'5a3a30','4c332c','2f2e33','2f3a44','17161a','hwigyeom',1,1),
    'taerok': (1.17,1.16,'2c2a2f','2a282d','222126','7a2f22','131216','hwigyeom',1,1),
    'paper_shade': (1.0,.90,'c9bea2','c2b696','b7ab8c','5b4a3a','2a2422','hwigyeom',1.0,1.12),
    'drowned': (.99,.95,'5d6a63','56635d','47524d','39433f','14181a','sodan',1.10,1.06),
})
VOID = '08080a'


class Armour(Hostile):
    """입은 사람이 없는 갑옷 한 벌."""
    def __init__(self,kind,donors):
        self.lord, self.bow = kind=='taerok', kind=='seal_archer'
        self.hood, self.archer, self.stance_width = False, self.bow, .10
        Villager.__init__(self,kind,donors,LOOK)
        rng = np.random.default_rng(311)
        raw = rng.normal(size=(256,256))
        worn = gaussian_filter(raw,9)*34; scratch = gaussian_filter(raw,(.4,3.2))*.55; pit = np.minimum(0,gaussian_filter(raw,1.6)*3.2+.35)*.42
        self.texture = self.jpeg(np.clip(.80+.13*worn+.10*scratch+pit,0,1.1)[:,:,None]*[250,247,240])
        self.vertices = [(p,c,w,(.5+.9*p[0]+.35*p[2],.5+.62*p[1]-.2*p[2])) for p,c,w,_ in self.vertices]

    @staticmethod
    def jpeg(img):
        b = io.BytesIO(); Image.fromarray(np.asarray(img).clip(0,255).astype(np.uint8)).save(b,'JPEG',quality=90); return b.getvalue()

    def stud(self,p,n,r,tone,bone):
        p,n = np.asarray(p,float),np.asarray(n,float); n = n/np.linalg.norm(n)
        a = np.cross(n,[0,1,0]); a /= max(1e-6,np.linalg.norm(a)); b = np.cross(a,n); o = len(self.vertices)
        for q in (a,b,-a,-b): self.vertex(p+q*r,color(tone)*.62,bone)
        self.vertex(p+n*r*.75,color(tone)*1.25,bone)
        self.faces.extend([(o+i,o+(i+1)%4,o+4) for i in range(4)])

    def tiers(self,levels,n,bone,span=(0,TAU),tone=None,shape=None):
        """겹친 미늘 띠. levels: (아래y, 위y, 폭, 깊이, 앞뒤 중심)."""
        for k,(lo,hi,w,d,z) in enumerate(levels):
            cloth = tone or self.coat; first = len(self.vertices); full = span[1]-span[0]>TAU-.01; m = n if full else n+1
            for j,(y,g,s) in enumerate([(lo,1.055,.52),(lo+.012,1.07,1.22),(lerp1(lo,hi,.55),1.02,.96),(hi,.955,.60)]):
                for i in range(m):
                    a = span[0]+(span[1]-span[0])*i/n
                    p = np.array([w*g*sin(a),y,z+d*g*cos(a)])
                    if shape: p = shape(p,a)
                    plate = 1.13 if (i+k)%2 else .86
                    self.vertex(p,color(cloth)*s*plate,bone(p) if callable(bone) else bone)
            for j in range(3):
                for i in range(n):
                    a,b = first+j*m+i,first+j*m+(i+1)%m; self.faces.extend([(a,b,a+m),(a+m,b,b+m)])

    def head(self,donor):
        lord = self.lord; steel = '4a4d52' if not lord else '3a3a3f'; h = 'head'; gold = '8a6a38' if lord else '6d6048'
        # 투구 속은 비었다.
        self.rings([(1.44,.060,.070,0,.012,1),(1.55,.082,.100,0,.010,1),(1.655,.090,.108,0,.008,1)],14,VOID,h)
        self.rings([(1.612,.112,.132,0,.008,.6),(1.625,.116,.137,0,.008,1.15),(1.690,.107,.126,0,.004,1),
                    (1.752,.080,.094,0,0,.9),(1.800,.036,.042,0,-.004,.95),(1.818,.020,.022,0,-.004,1.3),
                    (1.850,.012,.012,0,-.004,1.1),(1.900 if not lord else 1.955,.003,.003,0,-.004,1.2)],16,steel,h)
        for i in range(4):
            a = i*pi/2+pi/4; self.cord([(.110*sin(a),1.640,.008+.130*cos(a)),(.095*sin(a),1.720,.002+.112*cos(a)),(.034*sin(a),1.802,.040*cos(a))],[.011,.010,.006],gold,h,4,.6)
        # 챙과 콧날.
        self.cord([(.124*sin(a),1.618-.012*cos(a),.010+.150*cos(a)) for a in np.linspace(-1.15,1.15,9)],.014,gold,h,4,.7)
        # 볼과 목을 덮는 드림.
        fall = 1.405 if not lord else 1.375
        def flap(p,a):
            drop = (1.63-p[1])/.22; return p+[0,-.03*cos(3*a)*drop,0]
        self.tiers([(1.545,1.628,.124,.140,-.002),(1.470,1.558,.140,.152,-.008),(fall,1.482,.158,.166,-.014)],13,h,(.62,TAU-.62),self.trim if not lord else '35242a',flap)
        for j,y in enumerate((1.585,1.51,1.43)):
            for i in range(9):
                a = .80+(TAU-1.60)*i/8; r = 1.03; self.stud((.128*r*(1+.13*j)*sin(a),y,-.004*j+.142*r*(1+.07*j)*cos(a)),(sin(a),0,cos(a)),.009,gold,h)
        # 상모.
        for i in range(7 if lord else 4):
            a = i*2.4; self.cord([(0,1.895 if not lord else 1.945,0),(.030*sin(a),1.90+(.05 if lord else .01),.03*cos(a)-.02),(.060*sin(a),1.80,.05*cos(a)-.09),(.05*sin(a+.4),1.66-.05*(i%3),.03*cos(a)-.16)],[.006,.015,.014,.002],'5e1f18' if i%2 else '7a2a1e',h,4)

    def dress(self):
        w = self.width; lord = self.lord; gold = '8a6a38' if lord else '6d6048'
        # 속에 남은 어둠과 배자.
        self.rings([(.90,.150*w,.112,0,0,1),(1.18,.150*w,.112,0,.004,1),(1.36,.135*w,.085,0,0,1),(1.40,.080,.070,0,.01,1)],12,VOID,'core')
        def skirt(p):
            f = 'L' if p[0]>0 else 'R'; o = 'R' if f=='L' else 'L'; down = min(1.,max(0.,(.95-p[1])/.30)); m = min(1.,abs(p[0])/.15); q = down*.86
            return {'thigh'+f:q*(.5+.5*m),'thigh'+o:q*(.5-.5*m),'hips':1-q}
        low = .50 if lord else .56 if not self.bow else .60; n = 5 if not self.bow else 4
        rows = []
        for k in range(n):
            t = k/n; hi = lerp1(.96,low,t)+.03; lo = lerp1(.96,low,(k+1)/n); g = 1+.36*(k+1)/n; rows.append((lo,hi,.170*w*g,.135*g,-.004))
        self.tiers(rows,20,skirt,shape=lambda p,a:p*np.array([1,1,1])+[0,.05*max(0,1-p[1])*(abs(sin(a))**6),0])
        body = [(.930,1.020,.172*w,.140,.002),(1.005,1.090,.170*w,.138,.004),(1.075,1.165,.174*w,.140,.006),(1.150,1.245,.184*w,.143,.006),(1.230,1.335,.190*w,.134,.004)]
        self.tiers(body,20,'core'); self.rings([(1.318,.176*w,.112,0,0,.8),(1.372,.120*w,.092,0,0,1),(1.402,.082,.078,0,.008,.7)],16,self.coat,'core')
        for k,(lo,hi,ww,d,z) in enumerate(body):
            for i in range(11):
                a = -1.35+2.7*i/10; self.stud((ww*1.06*sin(a),lerp1(lo,hi,.42),z+d*1.06*cos(a)),(sin(a),0,cos(a)),.0095,gold,'core')
        # 띠와 매듭, 가슴의 문장.
        self.rings([(.955,.186*w,.154,0,0,.6),(.975,.192*w,.160,0,0,1),(1.004,.190*w,.158,0,0,1),(1.020,.180*w,.150,0,0,.7)],16,self.trim,'core')
        self.oval((0,.985,.160),(.040,.030,.020),gold,'core'); self.cord([(.03,.975,.168),(.055,.86,.190),(.040,.74,.205)],[.020,.018,.006],self.trim,'hips',5,.5)
        ring = [(.052*sin(a),1.225+.052*cos(a),.158+.004*cos(a)) for a in np.linspace(0,TAU,13)]
        self.cord(ring,.0075,'a88b52' if not lord else 'b89550','core',4); self.cord([(0,1.285,.160),(0,1.165,.156)],.0075,'a88b52','core',4); self.cord([(-.035,1.215,.160),(.035,1.215,.160)],.0075,'a88b52','core',4)
        if lord:
            # 찢긴 전포.
            for i in range(9):
                x = -.20+.05*i; self.cord([(x*.7,1.36,-.10),(x*.95,1.10,-.19),(x*1.15,.74,-.25-.02*(i%2)),(x*1.25,.40+.10*sin(i*2.3),-.29)],[.042,.050,.052,.006],['4d1a16','3b1412','5a211a'][i%3],{'core':.7,'hips':.3},5,.30)

    def arm(self,side,s):
        x = side*self.shoulder; a,f = 'arm'+s,'fore'+s; gold = '8a6a38' if self.lord else '6d6048'; big = 1.18 if self.lord else 1.0
        for k,(lo,hi,r) in enumerate([(1.265,1.395,.090),(1.185,1.290,.104),(1.110,1.205,.110)]):
            first = len(self.vertices); self.tiers([(lo,hi,r*big,r*1.10*big,0)],10,a if k else {a:.7,'core':.3})
            for i in range(first,len(self.vertices)): self.vertices[i][0][0] += x+side*.012*k
        self.rings([(1.03,.060,.066,x,0,.8),(1.10,.070,.080,x,0,1),(1.20,.064,.074,x,0,.8)],9,self.sleeve,{a:.6,f:.4})
        # 토시 끝은 비었다.
        self.rings([(.835,.058,.062,x,0,1.1),(.850,.060,.064,x,0,1.3),(.95,.054,.060,x,0,.9),(1.06,.060,.068,x,0,.8)],10,self.trim,f,open_hem=True)
        self.rings([(.842,.050,.054,x,0,1),(.93,.040,.045,x,0,1)],8,VOID,f)
        for i in range(3): self.cord([(x+.060*sin(t),.875+.055*i,.066*cos(t)) for t in np.linspace(0,TAU,9)],.006,gold,f,3)
        # 손 대신, 쥔 자리만 남은 가죽 장갑.
        self.rings([(.690,.014,.028,x-side*.02,.004,.6),(.730,.029,.046,x-side*.006,.004,1),(.790,.032,.046,x,0,.9),(.835,.036,.042,x,0,.6)],8,'2a2320','hand'+s)

    def leg(self,side,s):
        x = side*.096
        self.rings([(.42,.074,.080,x,0,.7),(.52,.082,.088,x,0,1),(.72,.084,.092,x,0,.8)],9,self.lower,{'thigh'+s:1})
        self.rings([(.40,.066,.072,x,0,.9),(.50,.074,.080,x,0,.7)],9,VOID,{'thigh'+s:.5,'shin'+s:.5})
        for lo,hi,r in [(.10,.25,.066),(.23,.43,.074)]:
            first = len(self.vertices); self.tiers([(lo,hi,r,r*1.1,0)],9,'shin'+s,tone='4a4d52' if not self.bow else self.coat)
            for i in range(first,len(self.vertices)): self.vertices[i][0][0] += x
        self.rings([(0,.055,.120,x,.050,.5),(.022,.063,.135,x,.050,.9),(.055,.062,.120,x,.048,1.1),(.10,.058,.090,x,.024,1),(.16,.058,.066,x,0,.8)],10,'2b2422','boot'+s)

    def props(self):
        x = self.shoulder-.012
        if self.bow:
            Hostile.props(self); return
        if self.lord:
            # 언월도: 오른손에 쥔다.
            x = -x; self.joint('blade','handR',x,.742,.015)
            self.cord([(x,-.10,.015),(x,.75,.015),(x,1.52,.015)],[.017,.019,.017],'3a211a','blade',7)
            for y in (.45,1.40,1.50): self.cord([(x,y,.015),(x,y+.05,.015)],.027,'8a6a38','blade',7)
            o = len(self.vertices)
            for j in range(11):
                t = j/10; y = 1.55+.62*t; back = .015-.045*sin(t*pi*.9)-.03*t; w = .125*(1-t)**.45*(.75+.5*t); front = back+w+.05*t*t
                for dx,z,k in ((0,back,.8),(.010,lerp1(back,front,.45),1.0),(0,front,1.9),(-.010,lerp1(back,front,.45),1.0)): self.vertex((x+dx*(1-.7*t),y,z),color('6f757b')*k,'blade')
                if j:
                    for i in range(4): a,b = o+j*4+i,o+j*4+(i+1)%4; self.faces.extend([(a-4,b-4,a),(a,b-4,b)])
            for i in range(5): self.cord([(x,1.53,.015),(x+.05*sin(i*1.3),1.44,.015+.06*cos(i*1.3)),(x+.06*sin(i*1.3),1.27,.015+.06*cos(i*1.3))],[.010,.014,.002],'7a2a1e','blade',4)
            return
        # 방패: 쥔 주먹보다 앞. 오른손에 짧은 환도.
        self.joint('shield','foreL',x,.93,.02); y0 = .90
        o = len(self.vertices); nu,nv = 9,11
        for side_ in (0,1):
            for j in range(nv):
                for i in range(nu):
                    u,v = i/(nu-1)*2-1,j/(nv-1)*2-1; half = .30*(1-.10*v*v-(.16 if v<0 else 0)*v*v)
                    z = .320-.085*u*u-side_*.022; rim = abs(u)>.86 or abs(v)>.90; rim = rim
                    c = color('6d6048')*1.0 if rim else color('4a2620' if not side_ else '3a2c22')*(.85+.2*sin(u*17))
                    self.vertex((x+.02+u*half,y0+v*.56,z),c,'shield')
        for s_ in (0,1):
            for j in range(nv-1):
                for i in range(nu-1):
                    a = o+s_*nu*nv+j*nu+i; q = [(a,a+1,a+nu),(a+nu,a+1,a+nu+1)]; self.faces.extend(q if not s_ else [(p[0],p[2],p[1]) for p in q])
        face = lambda dx,dy: (x+.02+dx,y0+.10+dy,.326-.95*dx*dx)
        self.cord([face(.155*sin(a),.155*cos(a)) for a in np.linspace(0,TAU,19)],.012,'b0935a','shield',4,.6)
        self.cord([face(0,.155),face(0,0),face(0,-.155)],.012,'b0935a','shield',4,.6); self.cord([face(-.10,.02),face(0,.02),face(.10,.02)],.011,'a88b52','shield',4,.6)
        x = -x; self.joint('blade','handR',x,.742,.015); self.cord([(x,.735,-.10),(x,.742,.09)],.017,'3a211a','blade',6); self.cord([(x-.05,.742,.098),(x+.05,.742,.098)],[.012,.012],'6d6048','blade',5,.5)
        o = len(self.vertices)
        for j in range(7):
            t = j/6; z = .10+.66*t; y = .742+.075*t*t; w = .021*(1-.75*max(0,t-.7)/.3)
            for dx,dy,k in ((0,w,.7),(.006,0,1),(0,-w,1.9),(-.006,0,1)): self.vertex((x+dx,y+dy,z),color('7b8288')*k,'blade')
            if j:
                for i in range(4): a,b = o+j*4+i,o+j*4+(i+1)%4; self.faces.extend([(a-4,b-4,a),(a,b-4,b)])

    def prop_tracks(self,clip,phases): return Hostile.prop_tracks(self,clip,phases) if self.bow else {}
    def clips(self): return dict(Idle=3.0,Walk=1.0,Prepare=.55,Attack=.42,Recover=.70,Hurt=.55,Death=1.3)

    @property
    def stride(self): return .96*self.scale

    def load_shift(self,clip,t): return Hostile.load_shift(self,clip,t) if self.bow else np.array([0,-.030,0])

    def pose(self,clip,t,axis):
        if self.bow: return Hostile.pose(self,clip,t,axis)
        root,r = Villager.pose(self,clip,t,axis)
        if clip=='Death': return root,r
        wind = ease(t) if clip=='Prepare' else 1-ease(t/.4) if clip=='Attack' else 0
        hit = ease(t/.42) if clip=='Attack' else 1-ease(t) if clip=='Recover' else 0
        hurt = sin(pi*t)**2 if clip=='Hurt' else 0; breath = sin(TAU*t) if clip=='Idle' else 0
        turn = (.34 if self.lord else .30)*wind-.42*hit
        r['core'] = xyz(.06+.10*hit-.06*wind-.16*hurt+.008*breath,turn if self.lord else -turn)*r['core']; r['head'] = xyz(.05*hit+.10*hurt,-turn*.7 if self.lord else turn*.7,0)*r['head']
        if self.lord:
            # 한 손으로 자루를 세워 짚고 섰다가, 뒤로 들어 한 번에 긋는다.
            r['armR'] = xyz(-.42-1.55*wind-1.15*hit+.02*breath,-.10+.55*wind-.75*hit,-.30-.50*wind); r['foreR'] = xyz(-.95+.15*wind+.70*hit)
            r['armL'] = xyz(-.08-.45*wind-.25*hit-.25*hurt,.12,.26); r['foreL'] = xyz(-.62-.55*wind)
            whole = r['core']*r['armR']*r['foreR']*r['handR']
            r['blade'] = whole.inv()*xyz(.04-1.05*wind+1.52*hit+.10*breath*.2,-.2*wind+.55*hit,.05+.30*wind)
        else:
            r['armL'] = xyz(-.50-.32*wind-.42*hit+.02*breath,-.30-.12*hit,.12); r['foreL'] = xyz(-1.02+.10*wind+.52*hit)
            whole = r['core']*r['armL']*r['foreL']; r['shield'] = whole.inv()*xyz(.04-.10*wind+.16*hit+.20*hurt,-.12,0)
            r['armR'] = xyz(.24+.45*wind-1.00*hit,.10,-.22); r['foreR'] = xyz(-1.05-.35*wind+.65*hit)
            whole = r['core']*r['armR']*r['foreR']*r['handR']; r['blade'] = whole.inv()*xyz(-.35-.35*wind+.30*hit,.10,0)
        return root,r


class Paper(Hostile):
    """장부귀. 사람 모양으로 감긴 장부의 종이."""
    def __init__(self,kind,donors): super().__init__(kind,donors)

    def dress(self):
        super().dress(); rng = np.random.default_rng(77)
        for k in range(46):
            a = rng.uniform(0,TAU); y = rng.uniform(.95,1.40); l = rng.uniform(.28,.62); r0 = .16+.05*sin(3*a); out = rng.uniform(.04,.15); x,z = sin(a),cos(a)
            bone = 'core' if y>1.08 else {'core':.5,'hips':.5}; self.leafs([(r0*x,y,.8*r0*z),((r0+out*.8)*x,y-.35*l,(.8*r0+out*.8)*z),((r0+out)*sin(a+.2),y-l,(.8*r0+out)*cos(a+.2))],rng.uniform(.030,.055),a,bone,k)

    def leafs(self,pts,w,a,bone,seed):
        """먹글씨 줄이 남은 종이 한 장."""
        o = len(self.vertices); p = [np.array(q,float) for q in pts]; side = np.array([cos(a),0,-sin(a)]); m = 7
        for j in range(m):
            t = j/(m-1); c = (1-t)**2*p[0]+2*t*(1-t)*p[1]+t*t*p[2]; curl = .25*sin(t*3+seed)
            for i in range(4):
                u = i/3*2-1; ink = .30 if (j+seed)%3 and i in (1,2) and (seed*7+j*3+i)%4 else 1
                self.vertex(c+side*u*w+np.array([sin(a),0,cos(a)])*curl*w*u*u,color('d8ccae')*(.86+.14*sin(seed*1.7))*ink,bone)
            if j:
                for i in range(3): q = o+j*4+i; self.faces.extend([(q-4,q-3,q),(q,q-3,q+1)])

    def head(self,donor):
        super().head(donor); rng = np.random.default_rng(5)
        # 얼굴은 종이가 덮었다. 눈 자리만 어둡다.
        for k in range(15):
            a = -1.5+3.0*(k%8)/7+rng.uniform(-.1,.1); top = 1.70-.05*(k//8); self.leafs([(.075*sin(a),top,.012+.09*cos(a)),(.115*sin(a),1.60,.02+.145*cos(a)),(.095*sin(a),1.44-.05*rng.uniform(0,1),.02+.125*cos(a))],.024,a,'head',k)

    def props(self): self.archer = False
    def clips(self): return dict(Idle=2.8,Walk=1.0,Prepare=.6,Attack=.40,Recover=.60,Hurt=.55,Death=1.26)


class Drowned(Hostile):
    """물에 묶인 이. 젖은 머리와 동아줄."""
    def dress(self):
        super().dress()
        for k in range(3): self.cord([((.205-.012*k)*self.width*sin(a),1.02+.075*k+.035*sin(a*2+k),.165*cos(a)) for a in np.linspace(0,TAU,19)],.017,'5a5440','core',5)
        self.cord([(.10,1.02,.17),(.16,.80,.22),(.12,.52,.27),(.20,.16,.30),(.14,.03,.42)],[.017,.017,.016,.015,.012],'5a5440',{'hips':.6,'thighL':.4},5)
        for i in range(8):
            a = TAU*i/8; self.cord([(.25*sin(a),.40,.21*cos(a)),(.27*sin(a+.2),.25,.24*cos(a+.2)),(.26*sin(a),.10+.03*sin(i*4),.23*cos(a))],[.020,.016,.002],'34423a',{'shinL' if a<pi else 'shinR':.5,'hips':.5},4)

    def head(self,donor):
        super().head(donor)
        for p,c,w,_ in self.vertices[len(donor[0]):]: c[:] = color('12161a')*(.7+.3*min(1.,c.mean()*2))
        for i in range(17):
            a = -2.3+4.6*i/16; l = 1.10+.10*sin(i*3.1) if abs(a)>.75 else 1.36+.07*sin(i*5); self.cord([(.055*sin(a),1.745,-.02+.06*cos(a)),(.108*sin(a),1.64,.010+.125*cos(a)),(.118*sin(a),1.47,.012+.140*cos(a)),(.135*sin(a),l,.02+.150*cos(a))],[.020,.022,.017,.002],'12161a','head',5,.6)


def lerp1(a,b,t): return a*(1-t)+b*t


KINDS = {'seal_guard':(Armour,'sealGuard',[.04,1.90,.23]),'seal_archer':(Armour,'sealArcher',[.04,1.86,.19]),'taerok':(Armour,'taerok',[.04,2.18,.25]),
         'paper_shade':(Paper,'ledgerGhost',[.04,1.72,.17]),'drowned':(Drowned,'drowned',[.04,1.72,.17])}


def main():
    args = sys.argv[1:]; out = None
    if '--out' in args: i = args.index('--out'); out = args[i+1]; del args[i:i+2]
    kinds = args or list(KINDS); file = OUT/'manifest.json'; axis = json.loads(file.read_text())['possessed']['geometry']
    donors = {k:donor_face(v,k) for k,v in json.loads(subprocess.check_output(['node',HERE/'npc-donor.mjs'])).items() if k in ('hwigyeom','sodan')}
    for kind in kinds:
        cls,profile,envelope = KINDS[kind]; model = cls(kind,donors); data = model.bake(axis['downAxis'])
        print(kind,len(model.bones),len(model.faces),len(data),flush=True)
        if out:
            from pathlib import Path
            (Path(out)/(kind+'.glb')).write_bytes(data); continue
        (OUT/(kind+'.glb')).write_bytes(data); asset = 'topview/assets/characters3d/%s.glb'%kind; base = json.loads(json.dumps(axis))
        base.update(profile=profile,envelope=envelope,source='authored with the model, metres, foot-relative',sockets=dict(source='HPX aim origin'),asset=asset,legacyAttackProxy=True)
        row = dict(geometry=base,source='tools/character-pipeline/act3_hostiles.py',glb=asset,glbSha256=hashlib.sha256(data).hexdigest(),triangles=len(model.faces),clips=model.clips(),strideM=round(model.stride,5),lightHumanoid=True)
        manifest = json.loads(file.read_text()); manifest[kind] = row; file.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
        subprocess.run(['node',OUT.parents[1]/'tools/sample-actor-geometry.mjs','--model',kind],check=True)


if __name__=='__main__': main()
