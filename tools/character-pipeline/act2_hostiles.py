"""Act 2 bodies: the dead miner (picks) and the mouthless hum (resonance).
Wardrobe, donor face, skin baking and GLB writer are the Act 1 ones; both poses are solved here.
  python -B act2_hostiles.py [kind ...] [--out DIR]
Dependencies as in act1_npc.py. Without --out the shipped GLBs and their manifest rows are written.
"""
from act1_npc import Villager, donor_face, color, unit, OUT, HERE, SIDES, TAU
from act1_hostiles import Hostile, LOOK, ease, xyz
import hashlib, io, json, subprocess, sys
from math import sin, cos, pi, sqrt, exp
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial.transform import Rotation, Slerp

LOOK['picks'] = (.985, 1.04, '5e564d','584f46','463f39','352e2a','2b2623','hwigyeom',1.02,1.10)
Y = np.array([0.,1,0])


def clampf(x,a=0.,b=1.): return max(a,min(b,x))
def lerp(a,b,t): return np.asarray(a)*(1-t)+np.asarray(b)*t
def bump(t): return sin(pi*clampf(t))**2
def frame(y,z):
    """Rotation whose Y runs along y and whose Z leans to z."""
    y = unit(np.asarray(y,float)); z = np.asarray(z,float); z = unit(z-y*(z@y)); return Rotation.from_matrix(np.c_[np.cross(y,z),y,z])


def two_bones(a,goal,l1,l2,pole):
    """World rotations of a limb that hangs along -Y in the bind pose; the joint bends toward the pole."""
    d = goal-a; reach = min(np.linalg.norm(d),(l1+l2)*.9985); d = unit(d)
    along = (l1*l1-l2*l2+reach*reach)/(2*reach); out = sqrt(max(0,l1*l1-along*along))
    side = unit(pole-d*(pole@d)); joint = a+d*along+side*out; end = a+d*reach
    return frame(a-joint,side),frame(joint-end,side),end


def textile(seed,top):
    """256 x 512: the face or bare surface above, worn cloth below."""
    y,x = np.mgrid[:256,:256]; raw = np.random.default_rng(seed).normal(size=x.shape)
    weave = .905+.040*raw+.085*gaussian_filter(raw,(3,.61))*5+.070*gaussian_filter(raw,(7,4))*13-.050*np.cos(x*2.18)-.028*np.cos(y*2.18)
    img = np.vstack([top,255*weave[:,:,None]*[1,.99,.965]]); buf = io.BytesIO()
    Image.fromarray(img.clip(0,255).astype(np.uint8)).save(buf,'JPEG',quality=92,subsampling=0); return buf.getvalue()


class Solid:
    def ground(self,root,rot,loose):
        """Lowest point of the skin, leaving out pieces that are placed on their own."""
        at,y,seen = {},np.zeros(len(self.positions)),np.ones(len(self.positions),bool)
        for b,(parent,bind) in self.bones.items():
            m = rot[b].as_matrix() if b in rot else np.eye(3); p = root
            if parent: q,o = at[parent]; p = o+q@(bind-self.bones[parent][1]); m = q@m
            at[b] = (m,p); ids,w = self.groups[b]
            if b in loose: seen[ids] = False
            else: y[ids] += ((self.positions[ids]-bind)@m[1]+p[1])*w
        return y[seen].min()

    def stone(self,at,size,cloth,bone,seed,n=6):
        """A broken lump with flat faces. Its corners are not shared, so it stays rock."""
        r = np.random.default_rng(seed); at = np.asarray(at,float); size = np.ones(3)*size
        planes = [unit(v) for v in r.normal(size=(11,3))]; cut = r.uniform(.62,.95,11)
        def point(i,j):
            a,b = TAU*i/n,pi*j/4
            u = np.array([sin(b)*sin(a),cos(b),sin(b)*cos(a)]); k = min([1.08]+[c/(u@p) for p,c in zip(planes,cut) if u@p>.1])
            return at+u*k*size
        for j in range(4):
            for i in range(n):
                for tri in ([(i,j),(i,j+1),(i+1,j+1)],[(i,j),(i+1,j+1),(i+1,j)]):
                    q = [point(*c) for c in tri]
                    if np.linalg.norm(np.cross(q[1]-q[0],q[2]-q[0]))<1e-7: continue
                    shade = color(cloth)*r.uniform(.82,1.16); first = len(self.vertices)
                    for p in q: self.vertex(p,shade,bone,(.5+p[0]*.9+p[2]*.4,.76+p[1]*.18))
                    self.faces.append((first,first+1,first+2))


class Miner(Solid,Hostile):
    """Bent double over the pick that will not let go of him. Rock dust, a dead lamp, no light in the eyes."""
    HAFT = .94

    def head(self,donor):
        self.skin = '857d73'; start = len(self.vertices)
        Villager.head(self,donor)
        for p,c,_,uv in self.vertices[start:start+len(donor[0])]:
            p[0] *= 1-.17*exp(-((p[1]-1.538)/.034)**2); p[1] -= .012*exp(-((p[1]-1.492)/.03)**2); c[:] = 1
        img = np.asarray(Image.open(io.BytesIO(self.texture)),float); y,x = np.mgrid[:256,:256]; dx = abs(x-128)
        def stain(cx,cy,w,h): return np.exp(-((dx-cx)/w)**2-((y-cy)/h)**2)
        # Dust greys the skin; sockets, cheeks and mouth stay black in it.
        grey = img.mean(axis=2,keepdims=True); img = (img*.42+grey*.58)*[.80,.79,.76]*(.95+.05*np.sin(x*.31+np.sin(y*.19)))[:,:,None]
        hollow = 1-.97*np.minimum(1,stain(19,93,15,10)*1.55)-.50*stain(37,136,14,26)-.86*np.minimum(1,stain(0,160,15,7)*1.3)-.30*stain(9,110,3,16)
        img *= hollow.clip(.02,1)[:,:,None]; img[230:] = 255
        self.texture = textile(911,img)
        # No topknot under the head cloth.
        for p,_,_,_ in self.vertices[start:]:
            if p[1]>1.690 and abs(p[0])<.062 and abs(p[2]+.007)<.075: p[1] = 1.690+(p[1]-1.690)*.10
        # Dead lamp on the brow: a small iron dish on its band, wick burnt out.
        self.rings([(1.640,.030,.026,0,.158,.8),(1.655,.041,.036,0,.160,1),(1.676,.043,.038,0,.158,.9),(1.678,.034,.029,0,.158,.35)],10,'4a423c','head')
        self.cord([(0,1.672,.158),(.010,1.690,.172),(.017,1.700,.186)],[.007,.006,.002],'1c1817','head',4)
        for s,_ in SIDES:
            for i in range(3):
                self.cord([(.066*s,1.655,.045-.045*i),(.100*s,1.575,.052-.05*i),((.088+.012*i)*s,1.480-.03*i,.076-.06*i),(.112*s,1.415,.094-.10*i)],
                          [.016,.018,.012,.001],self.hair,'head',4)

    def dress(self):
        first = len(self.vertices); super().dress()
        # Mine cloth is dark under its dust; the torn gores keep a little of their hemp.
        for p,c,w,_ in self.vertices[first:]:
            if c.mean()>.16: c *= .40
        # Hostile's red breast tie is the last cord it lays.
        for p,c,_,_ in self.vertices[-15:]: c[:] = color('2c2623')

    def props(self):
        rock = len(self.vertices)
        # The mine has begun to close over one shoulder and the bent back.
        for k,(at,size) in enumerate([((.155,1.405,-.045),(.135,.100,.125)),((.075,1.365,-.150),(.150,.125,.110)),((-.050,1.290,-.160),(.115,.130,.085)),
                                      ((.185,1.265,-.110),(.085,.110,.080)),((.050,1.170,-.150),(.115,.090,.070)),((.235,1.345,.025),(.075,.065,.075)),((-.125,1.375,-.120),(.075,.065,.065))]):
            self.stone(at,size,['6d6a66','5b5956','7a766f'][k%3],'core' if at[0]<.2 else {'core':.5,'armL':.5},k+3)
        self.rock = range(rock,len(self.vertices))
        # Pick: bind pose upright, butt at 0, head on top; +Z is the working point.
        self.joint('pick','core',0,1.0,.4); o = np.array([0,1.0,.4]); H = self.HAFT
        self.cord([o+[0,0,0],o+[.004,.30,.004],o+[-.004,.62,-.003],o+[0,H+.055,0]],[.022,.019,.0185,.024],'5a4636','pick',7)
        def spike(z,down,thick): return o+[0,H-down,z]
        iron = '4e4a47'
        for s,l in [(1,.375),(-1,.300)]:
            pts = [o+[0,H,s*z] - np.array([0,.30*(z**2)*1.9,0]) for z in np.linspace(0,l,6)]
            self.cord(pts,[.034,.033,.029,.023,.015,.003],iron,'pick',6,.72)
            first = len(self.vertices)-36
            for p,c,_,_ in self.vertices[first+24:]: c *= 1.9
        self.rings([(o[1]+H-.050,.031,.036,0,o[2],.8),(o[1]+H-.036,.040,.046,0,o[2],1),(o[1]+H+.034,.040,.046,0,o[2],1),(o[1]+H+.046,.030,.034,0,o[2],.8)],8,iron,'pick')
        # Black cord binds both hands to the haft; one end is grown into the forearm.
        for y0 in (.18,.47):
            self.cord([o+[(.026+.004*(i%2))*sin(i*1.05),y0+i*.0065,(.026+.004*(i%3))*cos(i*1.05)] for i in range(17)],.0105,'221f22','pick',5)
        x = self.shoulder
        self.cord([(x+.045*sin(i*.95),.985-i*.0125,.050*cos(i*.95)) for i in range(18)],.0105,'221f22','foreL',5)
        self.dust()

    def dust(self):
        p = np.array([v[0] for v in self.vertices]); tri = np.array(self.faces); n = np.zeros_like(p)
        face = np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]])
        for i in range(3): np.add.at(n,tri[:,i],face)
        n /= np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); pale = color('b3aa9b')
        for k,(q,c,w,uv) in enumerate(self.vertices):
            if 'pick' in w or (uv[1]<.5 and 'head' in w and c.min()==1): continue
            # Bent over, his back is what looks up.
            up = max(0,n[k,1]*.55-n[k,2]*.62) if ('core' in w or 'head' in w) else max(0,n[k,1])
            a = (.35 if k in self.rock else 1)*clampf(.05+.70*up+.10*sin(q[0]*37+q[1]*23+q[2]*41)); c[:] = c*(1-a)+pale*a*(.80+.2*sin(q[1]*61)**2)

    def clips(self): return dict(Idle=2.64,Walk=.96,Prepare=.45,Attack=.4,Recover=.62,Hurt=.55,Death=1.26)
    @property
    def stride(self): return .82*self.scale

    # name: hip height, hip x/z, core (pitch,yaw,roll), head, feet L/R (x,z), haft butt, haft direction, working-point direction, hands along the haft R/L
    KEYS = dict(
        lean = (.800,.015,-.06,(.92,.10,.05),(-.34,.16,.10),(.115,.06),(-.120,-.03),(.045,.905,.420),(-.06,-1,.055),(1,0,.25),(.07,.17)),
        drag = (.795,.0,-.02,(.88,-.06,.02),(-.44,.05,-.06),(.10,0),(-.10,0),(.215,.835,.300),(-.60,-.62,-.43),(-.2,-.6,.6),(.33,.13)),
        lift = (.840,-.02,-.10,(-.10,-.22,-.04),(.16,.18,.0),(.125,.16),(-.125,-.14),(.060,1.400,.215),(-.30,.86,-.42),(.1,.40,.90),(.40,.10)),
        blow = (.700,.03,.10,(1.02,.20,.03),(-.28,-.10,0),(.125,.34),(-.125,-.19),(.03,.700,.440),(-.05,-.50,.86),(0,-.86,-.50),(.46,.12)),
        flinch=(.790,-.01,-.13,(.40,.34,.12),(-.06,-.30,.10),(.12,.05),(-.12,-.08),(.20,1.03,.33),(-.80,-.30,.12),(.2,-.2,.9),(.45,.10)))

    def key(self,name):
        h,x,z,core,head,fl,fr,butt,d,point,grip = self.KEYS[name]
        return dict(root=np.array([x,h,z]),core=xyz(*core),head=xyz(*head),L=np.array([fl[0],0,fl[1]]),R=np.array([fr[0],0,fr[1]]),
                    butt=np.array(butt,float),pick=frame(d,point),grip=np.array(grip))

    def mix(self,a,b,t):
        return {k:(Slerp([0,1],Rotation.concatenate([a[k],b[k]]))(t) if isinstance(a[k],Rotation) else lerp(a[k],b[k],t)) for k in a}

    def state(self,clip,t):
        lean = self.key('lean')
        if clip=='Idle':
            jerk = bump((t-.60)/.13)
            lean['core'] = xyz(.018*sin(TAU*t)-.05*jerk,.02*sin(TAU*t))*lean['core']; lean['root'][1] += .006*sin(TAU*t)
            lean['head'] = xyz(.03*sin(TAU*t+1)-.20*jerk,.30*jerk,.10*jerk)*lean['head']; return lean
        if clip=='Walk':
            s = self.key('drag'); s['root'] += [.022*cos(TAU*t),.014*cos(2*TAU*t),0]; limp = bump((t-.55)/.4)
            s['core'] = xyz(.05*limp,.09*sin(TAU*t),.06*cos(TAU*t))*s['core']; s['head'] = xyz(-.05*limp,-.07*sin(TAU*t))*s['head']
            s['butt'] += [.012*cos(TAU*t),.012*cos(2*TAU*t),.022*sin(TAU*t)]
            for k,f in (('L',t),('R',(t+.5)%1)):
                S = self.stride/self.scale; z = S*(.25-f); y = 0
                if f>.5: q = (f-.5)*2; z += S*q*q*(3-2*q); y = (.075 if k=='L' else .030)*bump(q)
                s[k] = s[k]*[1,0,0]+[0,y,z-.03]
            return s
        lift,blow = self.key('lift'),self.key('blow')
        if clip=='Prepare': return self.mix(lean,lift,ease(t/.86))
        if clip=='Attack': s = self.mix(lift,blow,ease(clampf(t/.50))**1.35); s['root'][1] += .05*bump(t/.5); return s
        if clip=='Recover':
            tug = bump(t/.42); s = self.mix(blow,lean,ease((t-.26)/.74)); s['core'] = xyz(-.13*tug)*s['core']; s['root'][2] -= .05*tug; return s
        if clip=='Hurt': return self.mix(lean,self.key('flinch'),bump(t))
        return lean

    def pose(self,clip,t,axis):
        s = self.state(clip,t); root = s['root'].copy(); core = s['core']; r = {'core':core,'head':s['head']}
        for side,k in SIDES:
            hip = root+[side*.096,0,0]; ankle = s[k]+[0,.08,0]
            upper,lower,_ = two_bones(hip,ankle,.4,.4,np.array([.16*side,.05,1.]))
            r['thigh'+k] = upper; r['shin'+k] = upper.inv()*lower
            pitch = .9*clampf(s[k][1]/.075)*.35 if clip=='Walk' else 0
            r['boot'+k] = lower.inv()*xyz(pitch,.12*side)
        pick = s['pick']; self.at = s['butt']
        for side,k in SIDES:
            shoulder = root+core.apply([side*self.shoulder,.48,0]); hold = self.at+pick.apply([0,s['grip'][0 if k=='R' else 1],0])
            pole = np.array([side*.9,-.35,-.55]); goal = hold
            for _ in range(3):
                upper,lower,_ = two_bones(shoulder,goal,.29,.255,pole); goal = hold-lower.apply([0,-.070,.014])
            r['arm'+k] = core.inv()*upper; r['fore'+k] = upper.inv()*lower; r['hand'+k] = xyz(.10)
        if clip=='Death':
            base,fall = Villager.pose(self,clip,t,axis); q = ease(t/.40)
            for b in fall:
                r[b] = Slerp([0,1],Rotation.concatenate([r.get(b,Rotation.identity()),fall[b]]))(q)
            root = lerp(root,base,q)
            # The pick outlives the grip and drops where he stood.
            down = ease((t-.18)/.36)**1.6; bounce = .05*bump((t-.55)/.2)
            flat = frame((-.62,.02,.78),(.05,.05,1)); pick = Slerp([0,1],Rotation.concatenate([pick,frame(flat.apply([0,1,0]),(.78,.10,.62))]))(down)
            self.at = lerp(self.at,[.34,.055+bounce,.18],down)
        self.world = (root,r.get('hips',Rotation.identity())*r['core'],pick)
        r['pick'] = self.world[1].inv()*pick
        return root,r

    def prop_tracks(self,clip,phases):
        # The pick belongs to the world more than to him: place it there, then read it back in his frame.
        rows = []
        for t in phases:
            root,rot = self.pose(clip,t,self.axis); root = root.copy(); down = self.sole(root,rot)
            hips = rot.get('hips',Rotation.identity()); rows.append((hips*rot['core']).inv().apply(self.at-(root-[0,down,0])))
        return {'pick':np.array(rows)}

    def bake(self,axis):
        self.axis = axis; return super().bake(axis)

    # Feet and body decide the ground; the pick is already placed on it.
    def sole(self,root,rot): return self.ground(root,rot,('pick',))


class Hum(Solid,Villager):
    """A figure cast like a bell and never given a mouth. Three pieces of a bronze lip hang round it."""
    def __init__(self):
        self.kind = 'resonance'; self.scale = .985; self.vertices,self.faces,self.bones = [],[],{}
        self.joint('hips',None,0,.62,0); self.joint('core','hips',0,.62,0); self.joint('head','core',0,1.325,.0)
        self.body(); self.face(); self.hood()
        self.arcs = [(-1.05,2.30,.125,0),(1.62,1.45,.155,1),(3.45,1.30,.115,2)]
        for start,span,y,k in self.arcs: self.lip(start,span,y,'arc%d'%k)
        y,x = np.mgrid[:256,:256]; raw = np.random.default_rng(5).normal(size=x.shape)
        clay = 246*(.965+.030*gaussian_filter(raw,(18,11))*30+.022*gaussian_filter(raw,2.2)*5)
        self.texture = textile(23,clay[:,:,None]*[1,.99,.965])

    def paint(self,p,c,w,uv=None):
        self.vertex(p,np.asarray(c,float),w,uv or (.5+.33*np.arctan2(p[0],p[2])/pi*.9,.06+.36*clampf(p[1]/1.7)))

    def grid(self,rows,cols,point,tone,weight,closed=True):
        first = len(self.vertices)
        for j in range(rows):
            for i in range(cols):
                p = point(i,j); self.paint(p,tone(p,i,j),weight(p),(.05+.9*i/cols,.05+.40*j/rows))
        for j in range(1,rows):
            for i in range(cols if closed else cols-1):
                u,v = first+j*cols+i,first+j*cols+(i+1)%cols; self.faces.extend([(u-cols,v-cols,u),(u,v-cols,v)])

    def body(self):
        # Bell section: swelling low, drawn in at the lip, two plain raised bands.
        prof = [(.012,.270),(.004,.305),(.030,.318),(.120,.322),(.130,.311),(.260,.318),(.420,.314),(.600,.292),(.780,.256),(.940,.220),(1.050,.196),(1.130,.180),(1.190,.163),(1.235,.138),(1.268,.106),(1.300,.078),(1.33,.055)]
        pale,verd,soil = color('bdb5a5'),color('506459'),color('38322b'); N = 48
        def point(i,j):
            a = TAU*i/N; y,r = prof[j]; hang = clampf((1.0-y)/.55)*clampf((y-.12)/.10)
            # Long folds, pulled a little to one side: cloth first, casting after.
            fold = 1+hang*(.030*cos(9*a+1.4*y)+.018*cos(14*a-2*y+1))
            return np.array([r*fold*sin(a),y,r*fold*.86*cos(a)])
        def tone(p,i,j):
            a = TAU*i/N; run = .5+.5*sin(i*2.7+3*sin(i*.9)); y = p[1]; hang = clampf((1.0-y)/.55)*clampf((y-.12)/.10)
            green = .62*clampf((.66-y)/.45)*run**2; dirt = .85*clampf((.34-y)/.34)**1.4+.22*clampf(1-y)*(1-run)
            c = pale*(1-green)+verd*green; c = c*(1-dirt)+soil*dirt
            return c*(1+hang*(.16*cos(9*a+1.4*y)+.09*cos(14*a-2*y+1)))*(.80 if j in (4,) else 1)*(.10 if j==0 else 1)
        def weight(p):
            k = clampf((p[1]-.05)/.55); return {'core':k,'hips':1-k} if 0<k<1 else ({'core':1} if k else {'hips':1})
        self.grid(len(prof),N,point,tone,weight)
        # Hands folded inside the sleeves, as at a grave. The sleeves hang; no hand shows.
        path = np.array([(.030,1.280,-.012),(.140,1.243,-.012),(.212,1.150,.010),(.234,1.020,.080),(.178,.965,.172),(.060,.950,.222),(.010,.945,.232)])
        high = [.030,.054,.066,.082,.112,.150,.155]; deep = [.052,.066,.060,.054,.046,.036,.032]; tone0 = color('b3ab9c')
        for s,_ in SIDES:
            first = len(self.vertices); K = 12; rows = 22
            for j in range(rows):
                q = j/(rows-1)*(len(path)-1); k = min(len(path)-2,int(q)); f = q-k; f3 = f*f*(3-2*f)
                c = path[k]*(1-f)+path[k+1]*f; d = unit((path[min(k+2,6)]-path[k])*[1,0,1]+[1e-6,0,0]); h = high[k]*(1-f3)+high[k+1]*f3; w = deep[k]*(1-f3)+deep[k+1]*f3
                out = np.array([d[2],0,-d[0]]); out = out if out@[c[0],0,c[2]]>0 else -out
                for i in range(K):
                    a = TAU*i/K; v = cos(a); sag = (1+.95*clampf((q-2.6)/2) if v<0 else 1-.30*clampf((q-2.6)/2))
                    p = c+[0,v*h*sag,0]+out*w*sin(a)*(1+.18*cos(a*3+j*.8)); p = p*[s,1,1]
                    self.paint(p,tone0*(.98 if v>0 else .98+.40*v)*(1+.09*cos(j*2.1+a*2))*(1-.25*max(0,-sin(a))),'core')
                    if j:
                        u,b = first+j*K+i,first+j*K+(i+1)%K
                        self.faces.extend([(u-K,b-K,u),(u,b-K,b)] if s<0 else [(u-K,u,b-K),(u,b,b-K)])
            last = first+(rows-1)*K
            for i in range(1,K-1): self.faces.append((last,last+i,last+i+1) if s<0 else (last,last+i+1,last+i))
        # Crossed collar, the one thing that says it was meant to be somebody.
        for s,_ in SIDES:
            self.cord([(-.020*s,1.318,-.060),(.056*s,1.310,-.020),(.068*s,1.268,.078),(.040*s,1.200,.143),(-.012*s,1.105,.171),(-.050*s,1.010,.190)],[.018,.021,.023,.025,.026,.022],'8f8778' if s>0 else 'a29a8a','core',6,.42)

    def face(self):
        # One smooth casting. Brow, nose and shut lids are there; below them nothing was made.
        c = np.array([0,1.492,.012]); G = 1.13; rows,cols = 46,56; skin,shadow = color('d8d1c4'),color('6f675c')
        def g(x,y,w,h): return exp(-(x/w)**2-(y/h)**2)
        def point(i,j):
            a,b = TAU*i/cols,pi*(.012+.976*(1-j/(rows-1)))
            u = np.array([sin(b)*sin(a),cos(b),sin(b)*cos(a)]); y = u[1]
            w = .0775*(1-.24*clampf(-y)**1.5); q = np.array([u[0]*w,y*(.118 if y>0 else .116),u[2]*(.094-.012*clampf(-y))])
            if u[2]>0:
                x,h = q[0],q[1]; f = clampf(u[2]*1.6)
                q[2] += f*(.0125*g(x,h+.018,.0105,.018)+.012*g(x,h-.004,.0080,.026)+.0065*g(abs(x)-.028,h-.036,.024,.010)
                           -.0150*g(abs(x)-.031,h-.011,.017,.014)+.0070*g(abs(x)-.031,h-.008,.0135,.0085)
                           -.0050*g(abs(x)-.047,h+.040,.016,.024)+.0065*g(x,h+.092,.022,.018)-.0040*g(x,h+.050,.030,.010))
            return c+q*G
        def tone(p,i,j):
            x,h = p[0]/G,(p[1]-c[1])/G; front = p[2]>c[2]+.03
            lid = g(abs(x)-.031,h-.0015+.0035*(1-((abs(x)-.031)/.016)**2),.0165,.0022) if front else 0
            hollow = .34*g(abs(x)-.031,h-.013,.020,.013)+.18*g(abs(x)-.046,h+.040,.018,.026)+.07*g(x,h+.034,.013,.005) if front else 0
            a = clampf(.96*lid+hollow); return (skin*(1-a)+shadow*a*.62)*(.72+.28*clampf((h+.13)/.09))*(1-.55*lid)
        self.grid(rows,cols,point,tone,lambda p:'head')
        for s,_ in SIDES: self.oval((.0865*s,1.492,.004),(.0095,.031,.019),'c9c1b3','head',8)
        self.rings([(1.285,.080,.076,0,-.004,.66),(1.335,.058,.058,0,.002,.70),(1.41,.054,.057,0,.006,.78)],14,'c9c1b3',lambda p,j:[{'core':1},{'core':.5,'head':.5},{'head':1}][j])

    def hood(self):
        # The peaked cloth of the temple dance: brow to nape, open at the face.
        N,R = 34,9; pale,verd = color('c4bcad'),color('6a7a6e'); first = len(self.vertices)
        def point(i,j):
            a = TAU*i/N; q = j/(R-1); front = max(0,cos(a)); back = max(0,-cos(a)); rim = 1.395+.150*front**.8-.035*back
            peak = np.array([.014,1.748,-.060]); k = (1-q)**.66; y = rim+(peak[1]-rim)*q
            bulge = 1+.10*sin(pi*min(1,q*1.6))
            return np.array([peak[0]*q+.118*k*bulge*sin(a)*(1+.10*(1-q)*back),y,.004*(1-q)+peak[2]*q+(.130 if cos(a)>0 else .140)*k*bulge*cos(a)])
        def tone(p,i,j):
            a = TAU*i/N; crease = .10*cos(6*a+j*.5)+.08*cos(11*a); return (pale*.94+verd*.06)*(1+crease)*(.62 if j==0 else 1)
        self.grid(R,N,point,tone,lambda p:'head')

    def lip(self,start,span,y,bone):
        # A thick lip section from a cracked bell; its break shows bright metal.
        R = .560; mid = start+span/2; self.joint(bone,'hips',R*sin(mid),y,R*cos(mid)); n = max(6,int(span*9)); first = len(self.vertices)
        section = [(-.030,-.098),(.030,-.104),(.040,-.070),(.022,-.028),(.020,.050),(.012,.098),(-.018,.098),(-.024,-.010)]; m = len(section)
        bronze,verd = color('5d4d37'),color('465a52')
        for j in range(n+1):
            a = start+span*j/n; jag = .055*sin(j*2.3+start*5)*sin(j*.7+start)+.018*sin(j*5.1)
            for i,(q,h) in enumerate(section):
                r = R+q; p = np.array([r*sin(a),y+h+(jag if h>.06 else 0),r*cos(a)]); g = clampf(.5+.42*sin(a*5+h*31)+.35*sin(a*13+i))
                g *= .85 if i<5 else 1.; self.vertex(p,(bronze*(1-g)+verd*g)*(1.15 if h<-.04 else .85+.2*sin(a*31+i)),bone,(.10+.8*abs(((a*.5)%2)-1),.55+.38*i/m))
                if j: u,v = first+j*m+i,first+j*m+(i+1)%m; self.faces.extend([(u-m,u,v-m),(u,v,v-m)])
        for end,row in ((0,first),(1,first+n*m)):
            base = len(self.vertices)
            for i in range(m): self.vertex(self.vertices[row+i][0].copy(),color('9c7d4e'),bone,(.5,.75))
            for i in range(1,m-1): self.faces.append((base,base+i+1,base+i) if end==0 else (base,base+i,base+i+1))

    def clips(self): return dict(Idle=3.2,Walk=1.2,Prepare=.6,Attack=.37,Recover=.75,Hurt=.47,Death=1.3)
    @property
    def stride(self): return .90*self.scale

    def drift(self,clip,t):
        """(gap from rest, lift, turn, tilt) of the three lip pieces."""
        rows = []
        for start,span,y,k in self.arcs:
            ph = k*2.1; out,up,turn,tilt = 0.,.012*sin(TAU*t+ph),.10*sin(TAU*t+ph),.05*sin(TAU*t+ph+1)
            if clip=='Walk': up,turn,tilt = .018*sin(TAU*t+ph),.08*sin(TAU*t+ph),.07*cos(TAU*t+ph)
            if clip in ('Prepare','Attack','Recover','Hurt'): f = 1-t if clip=='Prepare' else t if clip=='Recover' else 0; up,turn,tilt = up*0+.012*sin(ph)*f,.10*sin(ph)*f,.05*sin(ph+1)*f
            if clip=='Prepare': q = ease(t/.85); out,up,turn = out-.150*q,up+(.62+.12*k)*q,turn-.60*q; tilt += .05*q*sin(t*40+ph)
            if clip=='Attack': q = ease(clampf(t/.40)); out,up,turn = -.150+.62*q,(.62+.12*k)*(1-q)+.10*q,-.60*(1-q)+.12*q; tilt += .30*q
            if clip=='Recover': q = 1-ease(t); out,up,turn = .470*q,up+.10*q,turn+.12*q; tilt += .30*q
            if clip=='Hurt': q = bump(t); out,tilt = .07*q,tilt+.30*q*cos(ph+1); up -= .05*q
            if clip=='Death': q = clampf((t-.10-.06*k)/.36)**2; up,turn,tilt = up*(1-q)-(y-.052)*q,.2*q,(pi/2-.05)*q; out = .13*q
            rows.append((out,up,turn,tilt))
        return rows

    def pose(self,clip,t,axis):
        # It never steps. It swings as a hung bell does, from the crown.
        sway = lambda a,b: (np.array([.50*sin(b),.62,-.50*sin(a)]),xyz(a,0,b)); nod = xyz(.06,.0,.10)
        if clip=='Idle': root,core = sway(.018*sin(TAU*t),.030*sin(TAU*t+.8)); nod = xyz(.06+.02*sin(TAU*t),.05*sin(TAU*t),.10)
        elif clip=='Walk': root,core = sway(-.075+.045*sin(TAU*t),.040*sin(TAU*t+.8)); nod = xyz(.12,0,.10)
        elif clip=='Prepare': q = ease(t/.85); root,core = sway(.13*q,.03*(1-q)*sin(.8)); nod = xyz(.06-.36*q,0,.10*(1-q))
        elif clip=='Attack': q = ease(clampf(t/.38)); shake = .030*sin(t*46)*exp(-3*t); root,core = sway(.13-.19*q,shake); nod = xyz(-.30+.50*q,0,shake*2)
        elif clip=='Recover': q = 1-ease(t); ring = .035*sin(t*TAU*2.5)*exp(-3.4*t); root,core = sway(-.06*q,.03*(1-q)*sin(.8)+ring); nod = xyz(.06+.14*q,0,.10*(1-q)-ring)
        elif clip=='Hurt': q = bump(t); root,core = sway(.17*q,.021-.11*q); nod = xyz(.06-.20*q,.15*q,.10+.16*q)
        else:
            q = ease((t-.08)/.62); root,core = sway(.05*q,.021+.42*q*q); nod = xyz(.06+.38*q,0,.10+.30*q)
        self.root = root; r = {'hips':core,'head':nod}
        for (out,up,turn,tilt),(start,span,y,k) in zip(self.drift(clip,t),self.arcs):
            mid = start+span/2; spin = Rotation.from_euler('y',turn); radial = np.array([sin(mid),0,cos(mid)])
            r['arc%d'%k] = core.inv()*spin*Rotation.from_rotvec(np.array([cos(mid),0,-sin(mid)])*tilt)
        return root,r

    def prop_tracks(self,clip,phases):
        tracks = {'arc%d'%k:[] for *_,k in self.arcs}
        for t in phases:
            root,rot = self.pose(clip,t,None); down = self.sole(root,rot)
            for (out,up,turn,tilt),(start,span,y,k) in zip(self.drift(clip,t),self.arcs):
                mid = start+span/2+turn; at = np.array([(.56+out)*sin(mid),y+up,(.56+out)*cos(mid)]); tracks['arc%d'%k].append(rot['hips'].inv().apply(at-(root-[0,down,0])))
        return {k:np.array(v) for k,v in tracks.items()}

    def sole(self,root,rot): return self.ground(root,rot,('arc0','arc1','arc2'))


def main():
    args = sys.argv[1:]; out = args[args.index('--out')+1] if '--out' in args else None
    kinds = [a for a in args if a in ('picks','resonance')] or ['picks','resonance']
    file = OUT/'manifest.json'; manifest = json.loads(file.read_text())
    donors = {k:donor_face(v,k) for k,v in json.loads(subprocess.check_output(['node',HERE/'npc-donor.mjs'])).items() if k=='hwigyeom'} if 'picks' in kinds else {}
    for kind in kinds:
        base = json.loads(json.dumps(manifest['possessed' if kind=='picks' else 'shade']['geometry']))
        model = Miner(kind,donors) if kind=='picks' else Hum(); data = model.bake(base['downAxis'])
        if out:
            from pathlib import Path
            (Path(out)/(kind+'.glb')).write_bytes(data); print(kind,len(model.bones),len(model.faces),len(data)); continue
        (OUT/(kind+'.glb')).write_bytes(data); asset = 'topview/assets/characters3d/%s.glb'%kind
        base.update(profile=kind,envelope=[.04,1.52,.19] if kind=='picks' else [.04,1.66,.27],source='authored with the model, metres, foot-relative',
                    sockets=dict(source='HPX aim origin'),asset=asset,legacyAttackProxy=True)
        row = dict(geometry=base,source='tools/character-pipeline/act2_hostiles.py',glb=asset,glbSha256=hashlib.sha256(data).hexdigest(),
                   triangles=len(model.faces),clips=model.clips(),strideM=round(model.stride,5))
        row.update(lightHumanoid=True) if kind=='picks' else row.update(creatureFamily='spirit')
        # One short read-modify-write: the manifest is shared.
        manifest = json.loads(file.read_text()); manifest[kind] = row; file.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
        subprocess.run(['node',OUT.parents[1]/'tools/sample-actor-geometry.mjs','--model',kind],check=True)


if __name__=='__main__': main()
