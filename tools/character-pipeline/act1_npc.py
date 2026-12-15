"""Act 1 villagers. Run with Python, numpy, scipy, Pillow and fast-simplification 0.2.0.
All measurements in metres on a 1.70 m block. +Z faces camera, +X anatomical left.
"""
from pathlib import Path
from math import pi, sin, cos, sqrt, atan2, acos
import base64, hashlib, io, json, struct, subprocess

import fast_simplification
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from scipy.spatial.transform import Rotation

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'topview/assets/characters3d'
SCORES = json.loads((HERE / 'motion-p0/scores/ual.json').read_text())
# rig scale, girth, coat, sleeves, skirt/trousers, trim, hair, donor, jaw, face length
COSTUMES = {
    'jumo':          (.964, 1.07,'8d4435','974f40','3e4651','432c2b','281c19','sodan',1.19,.97),
    'yeonsil':       (.948, .91,'dac9ac','dfcfb5','554038','634437','211917','sodan',1.08,1.05),
    'village_healer':(.930, 1.04,'875648','9e7261','453832','4e332a','554b43','sodan',1.17,1.02),
    'village_woman': (.954, .96,'704231','75473b','373a42','2e2725','2a201c','sodan',1.12,.99),
    'woodcutter':    (.961, 1.03,'573829','c4a987','635245','9b7050','281d18','hwigyeom',1.12,.94),
    'bokman':        (1.00, 1.10,'a88c67','c7b596','4f4a42','544837','281d19','hwigyeom',1.20,.98),
    'baeksan':       (1.028,1.05,'403a33','d2ba97','4c5355','86523b','201c1b','hwigyeom',.95,1.03),
    'nowi':          (1.015,1.06,'404f56','767c78','373536','843f32','322b27','hwigyeom',1.09,1.05),
    'deoksu':        (.993, 1.02,'51362b','d4bda2','655044','765039','29211d','hwigyeom',1.14,.97),
    'chilbok':       (.960, .94,'535054','615d5d','403b39','917259','78716a','damheo',1.03,.93),
}
# Existing HPX profiles remain authoritative, including their fall axes.
PROXIES = dict(bokman='woodcutter', deoksu='woodcutter', chilbok='woodcutter',
               jumo='village_woman', nowi='hwigyeom')
SIDES = [(1,'L'),(-1,'R')]
TAU = pi*2


def donor_face(raw, name):
    """Bake the visible skin into a small cylindrical patch *before* reduction.
    This keeps the painted eyes and mouth independent of the old UV seams.
    """
    vertices = np.array(raw['vertices'])
    p, uv = vertices[:,:3].copy(), vertices[:,3:]
    y0, z0 = dict(hwigyeom=(1.572,.022), sodan=(1.392,.035), damheo=(1.442,.020))[name]
    p -= [0,y0,z0]
    tri = np.array(raw['indices']).reshape(-1,3)
    texture = np.array(Image.open(io.BytesIO(base64.b64decode(raw['texture']))).convert('RGB'))
    # A white border also supplies the untextured cloth in the same material.
    def project(v):
        x,y,z = v.T
        return np.c_[128+np.arctan2(x,z)*52, 202-y*980]
    screen = project(p)
    patch = np.zeros((256,256,3),np.uint8)
    depth = np.full((256,256),-1.)
    for face in tri:
        pts = screen[face]
        x0,y = np.maximum(np.ceil(pts.min(0)).astype(int),0)
        x1,y1 = np.minimum(np.floor(pts.max(0)).astype(int),[255,225])
        if x0>x1 or y>y1 or x1-x0>82: continue
        (a,b),(c,d) = pts[1:] - pts[0]
        det = a*d-b*c
        if abs(det)<1.e-8: continue
        j,i = np.mgrid[y:y1+1,x0:x1+1].reshape(2,-1)
        x2,y2 = i-pts[0,0],j-pts[0,1]
        s,t = (x2*d-y2*c)/det, (y2*a-x2*b)/det
        w = np.c_[1-s-t,s,t]
        r = w @ np.hypot(p[face,0],p[face,2])
        ok = (w.min(1)>=-1e-7)&(r>depth[j,i])
        if not ok.any(): continue
        xx,yy = np.rint((w[ok]@uv[face])*(np.array(texture.shape[1::-1])-1)).astype(int).T
        patch[j[ok],i[ok]] = texture[yy,xx]
        depth[j[ok],i[ok]] = r[ok]
    patch = patch[tuple(distance_transform_edt(depth<0,return_distances=False,return_indices=True))]
    patch[230:] = 255
    buf = io.BytesIO()
    Image.fromarray(patch).save(buf,'JPEG',quality=88,subsampling=0)
    # Weld the UV splits. Remove the hidden neck extension under the collar.
    points, idx = np.unique(p.round(5),axis=0,return_inverse=True)
    faces = idx.reshape(-1)[tri]
    faces = faces[(points[faces,1].max(1)>-.067)&(points[faces,1].min(1)<.197)]
    points, faces = fast_simplification.simplify(points,faces.astype(np.int32),target_count=820)
    return points, faces, (project(points)+.5).clip(1,[255,221])/256, buf.getvalue()


def color(hexcode):
    return (np.array(list(bytes.fromhex(hexcode)))/255.)**2.2


def unit(v):
    return v/max(1.e-10,np.linalg.norm(v))


class Villager:
    def __init__(self, kind, donors, costumes=COSTUMES):
        self.kind = kind
        (self.scale, self.width, self.coat, self.sleeve, self.lower, self.trim, self.hair,
         donor, self.jaw, self.length) = costumes[kind]
        self.woman = donor=='sodan'
        self.elder = donor=='damheo'
        self.guard = kind in ('baeksan','nowi')
        self.skin = 'c69171' if self.woman else 'af7352'
        self.vertices, self.faces = [], []
        self.bones = {}
        self.joint('hips',None,0,.88,0)
        self.joint('core','hips',0,.88,0)
        self.joint('head','core',0,1.473,.014)
        self.shoulder = (.17 if self.woman else .188)*self.width
        for side,s in SIDES:
            x = side*self.shoulder
            self.joint('arm'+s,'core',x,1.36,0)
            self.joint('fore'+s,'arm'+s,x,1.07,0)
            self.joint('hand'+s,'fore'+s,x,.815,0)
            for n,par,y in [('thigh','hips',.88),('shin','thigh'+s,.48),('boot','shin'+s,.08)]:
                self.joint(n+s,par,side*.096,y,0)
        self.head(donors[donor])
        self.dress()
        for side,s in SIDES:
            self.arm(side,s)
            self.leg(side,s)
        self.props()

    def joint(self,name,parent,x,y,z):
        self.bones[name] = (parent,np.array([x,y,z]))

    def vertex(self,p,c,w,uv=(.5,.957)):
        self.vertices.append((np.asarray(p),c,{w:1} if isinstance(w,str) else w,uv))

    def rings(self, rows, n, cloth, weight, fold=0, shape=None, open_hem=False):
        # Bottom to top. Each section is y, width, depth, centre x/z, pigment.
        first = len(self.vertices)
        for j,(y,w,d,x,z,shade) in enumerate(rows):
            for i in range(n):
                a = TAU*i/n
                f = 1+fold*cos(7*a+.3*y)
                p = np.array([x+w*f*sin(a), y, z+d*f*cos(a)])
                if shape: p = shape(p,a,j)
                self.vertex(p, color(cloth)*shade*(1+fold*3*cos(7*a+.3*y)),
                            weight(p,j) if callable(weight) else weight)
                if j:
                    o = first+j*n
                    u,v = o+i,o+(i+1)%n
                    self.faces.extend([(u-n,v-n,u),(u,v-n,v)])
        last = first+(len(rows)-1)*n
        for i in range(1,n-1):
            # A flat fan spanning both shins folds through the legs on a step.
            if not open_hem:self.faces.append((first,first+i+1,first+i))
            self.faces.append((last,last+i,last+i+1))

    def oval(self,at,r,cloth,bone,n=8):
        x,y,z = at
        self.rings([(y+r[1]*cos(t),r[0]*sin(t),r[2]*sin(t),x,z,b)
                    for t,b in [(2.81,.52),(2.14,.83),(1.23,1),(.43,1.08)]],n,cloth,bone)

    def cord(self,points,r,cloth,bone,n=5,flat=1):
        p = np.array(points)
        axis = np.array([0,0,1]) if abs(unit(p[-1]-p[0])[2])<.88 else np.array([1,0,0])
        first = len(self.vertices)
        for j,center in enumerate(p):
            tangent = unit(p[min(len(p)-1,j+1)]-p[max(0,j-1)])
            side = unit(np.cross(axis,tangent))
            up = np.cross(tangent,side)
            radius = r[j] if isinstance(r,list) else r
            for i in range(n):
                a = TAU*i/n
                self.vertex(center+radius*(cos(a)*side+sin(a)*up*flat),color(cloth)*(.84+.16*cos(a)),bone)
                if j:
                    o = first+j*n
                    u,v = o+i,o+(i+1)%n
                    self.faces.extend([(u-n,v-n,u),(u,v-n,v)])
        last = first+(len(p)-1)*n
        for i in range(1,n-1):
            self.faces.extend([(first,first+i+1,first+i),(last,last+i,last+i+1)])

    def head(self, donor):
        points,tri,uv,self.texture = donor
        start = len(self.vertices)
        self.faces.extend(tri+start)
        tint = color('f1d7be' if self.woman else 'fff3e8')
        if self.kind=='yeonsil': tint = color('fff0de')
        for (x,y,z),pixel in zip(points,uv):
            jaw = max(0,1-abs(y-.042)/.083)
            # Change jaw mass, forehead, face length and nose projection.
            self.vertex([x*(1+(self.jaw-1)*jaw),1.47+y*self.length,
                         .036+z*(.88 if self.woman else .9)-.012*jaw*(z/.13)**3],
                        tint,'head',pixel)
        self.rings([(1.32,.078,.079,0,0,.58),(1.425,.056,.06,0,.012,.75),
                    (1.545,.056,.06,0,.028,.86)],12,self.skin,
                   lambda p,j:[{'core':1},{'core':.5,'head':.5},{'head':1}][j])
        hair = self.hair
        if self.woman:
            self.oval((0,1.57,.014),(.081,.113,.093),self.skin,'head',14)
        def sweep(p,a,j):
            # Low pulled nape, raised over the ears, a part above the brow.
            c = cos(a)
            edge = 1.482+.164*max(0,c)**.66+.054*max(0,1-abs(c)*3.6)+.052*max(0,-c)+.01*sin(a*2)
            p[1] = edge+(1.714-edge)*[0,.19,.48,.74,.92,1][j]
            front = max(0,c)
            p[2] -= .015*(1-front)*(1-j/5)
            if j==0 and c<0: p[[0,2]] *= .92
            p[2] -= front**3*[.02,.014,.01,.006,.006,.004][j]
            return p
        self.rings([(0,.079,.122,0,.026,.55),(0,.09,.125,0,.023,.86),
                    (0,.094,.121,0,.017,1),(0,.083,.104,0,.014,1.2),
                    (0,.057,.081,0,.008,1.2),(0,.023,.034,0,.004,1)],
                   26,hair,'head',.016,sweep)
        for side,_ in SIDES:
            self.oval((side*.079,1.568,.041),(.014,.033,.021),self.skin,'head',8)
            self.cord([(.022*side,1.689,.104),(.076*side,1.627,.081),
                       (.086*side,1.595,.067),(.079*side,1.556,.074)],
                      [.012,.017,.009,.001],hair,'head')
        if not self.woman:
            # Fill the nape between the temple and occiput under the headband.
            self.oval((0,1.594,-.031),(.08,.094,.078),hair,'head',11)
        if self.woman:
            y = 1.544 if self.kind=='jumo' else 1.498
            self.oval((0,y,-.089),(.071,.061,.059),hair,'head',11)
            if self.kind!='yeonsil':
                self.cord([(-.091,y,-.087),(.092,y+.021,-.087)],.005,'ae8a55','head')
            if self.kind in ('village_healer','jumo'):
                for side,_ in SIDES:
                    self.cord([(0,1.684,.102),(side*.064,1.639,.098),(side*.083,1.592,.072)],
                              [.003,.007,.003],'867469' if self.kind=='village_healer' else '503731','head',4)
            if self.kind=='yeonsil':
                self.cord([(.073,1.646,.092),(.086,1.587,.083),(.079,1.535,.122),(.089,1.48,.1)],
                          [.006,.004,.003,.001],hair,'head',5)
        else:
            band = self.trim if not self.elder else '787370'
            if self.kind=='bokman': band='d7c7a6'
            if self.kind=='baeksan': band='403027'
            if self.kind!='woodcutter':
                self.oval((0,1.73,-.007),(.044,.052,.052),hair,'head')
            self.rings([(1.61,.095,.129,0,.021,.65),(1.623,.098,.132,0,.02,1),
                        (1.653,.099,.13,0,.018,1),(1.66,.09,.108,0,.017,.79)],19,band,'head',
                       shape=lambda p,a,j:p+np.array([0,.014*cos(a)+.008*sin(a),0]))
            self.cord([(-.034,1.65,-.084),(-.065,1.58,-.116),(-.048,1.531,-.12)],
                      [.015,.02,.011],band,'head',5,.31)
            if self.kind=='woodcutter':
                self.rings([(1.648,.192,.19,0,.006,.84),(1.663,.188,.184,0,.006,1),
                            (1.746,.073,.073,0,0,1.09),(1.79,.019,.019,0,0,1)],
                           16,'b18750','head',.015)
            if self.kind not in ('bokman','baeksan'):
                beard = '49312a' if self.kind=='woodcutter' else '38302b' if self.kind=='nowi' else hair
                for s,_ in SIDES:
                    self.cord([(0,1.524,.139),(.021*s,1.518,.14),(.036*s,1.502,.123)],
                              [.002,.006,.001],beard,'head')
                if self.elder or self.kind=='nowi':
                    self.cord([(0,1.489,.12),(0,1.467,.115),(0,1.405 if self.elder else 1.451,.108)],
                              [.028,.031,.008],beard,'head',9,.59)

    def dress(self):
        w = self.width
        def skirt(p,j):
            # Follow the leading knee at each side. Blend into the belt.
            s = 'L' if p[0]>0 else 'R'
            influence = [.84,.88,.82,.7,.25,0][j]
            shin = [.72,.64,.22,0,0,0][j]*influence if self.woman else 0
            # Spread the moving hem across the stride instead of snapping
            # the centre pleat to one thigh at the next vertex.
            span = self.hem_span or (.102 if self.stride/self.scale>1 and 'Walk' in self.clips() else .073)
            mix = min(1.,abs(p[0])/(.18 if self.woman else span))
            other = 'R' if s=='L' else 'L'
            return {'thigh'+s:(influence-shin)*mix,'shin'+s:shin*mix,
                    'thigh'+other:(1-mix)*influence*.5,'hips':1-influence*(.5+.5*mix)}
        if self.woman:
            self.rings([(.142,.284*w,.243,0,-.009,.72),(.21,.281*w,.235,0,-.01,.88),
                        (.396,.263*w,.212,0,0,.96),(.715,.219*w,.157,0,0,.88),
                        (.94,.168*w,.127,0,0,.75),(1.157,.139*w,.106,0,0,.57)],
                       30,self.lower,skirt,.056,open_hem=self.kind!='jumo')
        else:
            self.rings([(.686,.224*w,.172,0,0,.73),(.739,.217*w,.167,0,0,.93),
                        (.797,.208*w,.153,0,0,1),(.863,.194*w,.144,0,0,.96),
                        (.965,.163*w,.127,0,0,.85),(1.03,.153*w,.115,0,0,.67)],
                       18,self.coat,skirt,.035)
        hem = 1.095 if self.woman else .944
        self.rings([(hem,.162*w,.124,0,.005,.69),(hem+.04,.165*w,.13,0,.005,.86),
                    (1.183,.168*w,.127,0,.007,1),(1.28,.189*w,.139,0,.005,1.06),
                    (1.335,.187*w,.109,0,0,1.04),(1.38,.146*w,.091,0,.004,1.07),
                    (1.411,.074,.06,0,.012,.84)],18,self.coat,'core',.015)
        self.rings([(1.334,.08,.075,0,.04,.98),(1.391,.069,.061,0,.03,.96),
                    (1.428,.062,.057,0,.023,.83)],12,'dcc8a4','core')
        # Crossed cotton collar, dark facing, tie at the left breast.
        for s,_ in SIDES:
            lapel = [(0,1.434,-.062),(-.073*s,1.431,-.023),(-.08*s,1.409,.079),
                     (-.047*s,1.36,.13),(.007*s,1.29,.16)]
            if s==1: lapel.extend([(.08,1.213,.145),(.12,1.158,.112)])
            self.cord(lapel,.035,self.trim,'core',6,.42)
            self.cord([(x+.018*s,y+.009,z+.016) for x,y,z in lapel],.011,'e6d7bb','core',5,.45)
        if self.woman:
            self.oval((.083,1.212,.142),(.047,.027,.027),self.trim,'core')
            self.cord([(.09,1.216,.151),(.073,1.113,.165),(.127,.986,.116)],
                      [.025,.024,.015],self.trim,'core',5,.34)
            self.cord([(.08,1.21,.157),(.025,1.155,.175),(.017,1.055,.158)],
                      [.022,.018,.014],self.trim,'core',5,.38)
        else:
            self.rings([(.94,.177*w,.136,0,0,.69),(.958,.18*w,.14,0,0,1),
                        (.988,.176*w,.14,0,0,.8),(1.022,.173*w,.136,0,0,1)],
                       16,self.trim,'core')
            self.oval((.11,.98,.116),(.05,.039,.038),self.trim,'core')
            self.cord([(.11,.98,.129),(.138,.92,.127),(.124,.823,.139)],.026,self.trim,'hips',6,.45)

    def leg(self,side,s):
        x = side*.096
        if self.woman:
            # Only the shin and shoe emerge below the full skirt.
            self.rings([(.075,.043,.046,x,0,.5),(.245,.059,.065,x,0,.87),
                        (.36,.062,.068,x,0,.74)],8,self.lower,'shin'+s)
        else:
            def trouser(p,j):
                knee = [0,0,.05,.54,.95,1,1][j]
                return {'thigh'+s:knee,'shin'+s:1-knee}
            # Tuck the hidden thigh behind the coat even at full stride.
            self.rings([(.25,.062,.069,x,0,.87),(.335,.085,.085,x,.002,.86),
                        (.378,.094,.098,x,0,1),(.48,.087,.088,x,0,.84),
                        (.601,.089,.098,x,0,1),(.69,.078,.084,x,0,.87),
                        (.793,.052,.054,x,0,.64)],9,self.lower,trouser,.02)
            self.rings([(.072,.054,.058,x,0,.7),(.137,.054,.065,x,0,1),(.25,.068,.071,x,0,.95),
                        (.287,.074,.08,x,0,.8)],9,'95826a' if not self.guard else '504138','shin'+s)
        self.rings([(0,.054,.119,x,.052,.49),(.023,.062,.134,x,.052,.85),(.052,.062,.123,x,.051,1.22),
                    (.088,.057,.101,x,.03,1),(.121,.05,.06,x,.001,.82)],10,'392c25','boot'+s)

    def arm(self,side,s):
        x = side*self.shoulder
        def elbow(p,j):
            t = [0,0,.16,.54,.87,1,1,.74,.44][j]
            return {'fore'+s:1-t,'arm'+s:t} if j<7 else {'core':1-t,'arm'+s:t}
        self.rings([(.866,.062,.076,x,0,.63),(.905,.07,.088,x,0,.98),
                    (1.013,.08,.099,x,-.008,.87),(1.066,.091,.105,x,0,1),
                    (1.101,.089,.102,x,0,.89),(1.22,.077,.10,x,0,1.02),
                    (1.307,.078,.111,x,0,1),(1.347,.074,.096,x*.95,0,1.08),
                    (1.369,.045,.066,x*.78,0,.92)],11,self.sleeve,elbow,.035,lambda p,a,j:p-[0,side*sin(a)*max(0,j-5)*.012,0])
        self.rings([(.823,.059,.066,x,0,.68),(.856,.069,.078,x,0,1),
                    (.902,.077,.096,x,0,.84)],10,'d2bc9e' if not self.guard else '594331','fore'+s)
        # Relaxed HAND-LITE. A single curled finger pad with an opposed thumb.
        self.rings([(.671,.014,.029,x-side*.026,.003,.73),(.71,.026,.045,x-side*.009,0,.91),
                    (.771,.027,.046,x,0,1),(.818,.024,.031,x,0,.94),(.88,.037,.041,x,0,.71)],
                   8,self.skin,'hand'+s)
        self.cord([(x,.794,.017),(x-side*.019,.756,.046),(x-side*.036,.723,.033)],
                  [.024,.017,.01],self.skin,'hand'+s)
        if self.kind=='village_healer':
            self.rings([(.785,.032,.041,x,0,.92),(.813,.03,.037,x,0,1),(.846,.031,.041,x,0,.82)],
                       8,'eee3c9','hand'+s)

    def props(self):
        if self.kind=='woodcutter':
            for side,_ in SIDES:
                self.cord([(.156*side,.908,-.165),(.144*side,1.293,-.16),(.13*side,1.398,0),
                           (.131*side,1.366,.102),(.132*side,1.288,.132),(.151*side,1.076,.079),(.16*side,.999,-.113)],
                          .019,'a58853','core')
            for j in range(4):
                y,z = 1.028+j*.114,-.218
                length = [.276,.313,.258,.285][j]
                self.cord([(-length,y,z),(length,y,z)],.066,'715034','core',8)
                for side,_ in SIDES:
                    self.cord([(length*side,y,z),((length+.003)*side,y,z)],.054,'bc9460','core',8)
                    x = .137*side
                    self.cord([(x,.967,-.157),(x,.976,-.273),(x,1.395,-.277),(x,1.427,-.193),
                               (x,1.309,-.143)],.014,'a38756','core')
        if self.kind in ('bokman','nowi'):
            for j in range(2):
                self.cord([(.109+.108*cos(t),1.166+.155*sin(t),-.149-j*.022)
                           for t in np.linspace(0,TAU,13)],.015,'aa8452','core',5)
            self.cord([(.162,1.301,-.187),(.127,1.399,-.032),(.121,1.368,.11),(.074,1.247,.174),(-.012,1.148,.181),(-.132,1.01,.118)],
                      .022,'936c41','core')
        if self.guard:
            for h in [1.068,1.14,1.213]:
                self.rings([(h,.178,.142,0,.004,.72),(h+.013,.182,.147,0,.004,1),
                            (h+.062,.189,.147,0,.004,.89)],14,self.coat,'core')
            for side,_ in SIDES:
                self.cord([(.136*side,1.043,-.109),(.135*side,1.305,-.116),(.132*side,1.368,-.081),
                           (.131*side,1.399,0),(.131*side,1.369,.094),(.127*side,1.29,.126),
                           (.104*side,1.055,.132)],.025,self.trim,'core',6,.5)
                self.oval((.119*side,1.256,.132),(.016,.016,.012),'d2a465','core',6)
        if self.kind in ('village_healer','village_woman'):
            # Medicine roll or knotted cloth, resting just below the tie.
            at = -.116 if self.kind=='village_healer' else .106
            self.oval((at,1.032,.119),(.067,.076,.045),'d9c4a3' if at<0 else '987356','hips')
            self.cord([(at-.041,1.074,.15),(at+.041,1.074,.15)],.008,self.trim,'hips',5)
        if self.kind in ('jumo','chilbok'):
            # Apron panel on the front of the same skirt, following the same knees.
            for j,y in enumerate([.436,.665,.91,1.11] if self.woman else [.704,.785,.868,.976]):
                for i in range(11):
                    a = -.92+.184*i
                    x = sin(a)*([.276,.24,.196,.171][j] if self.woman else .214)
                    z = cos(a)*([.254,.208,.17,.153][j] if self.woman else .168)
                    w = [1,.76,.32,0][j]
                    self.vertex([x,y+.019*sin(a*3),z],color('c0aa83' if self.woman else '917458')*(1+.1*cos(a*12)),
                                {'hips':1-w,'thigh'+('L' if x>0 else 'R'):w})
                    k = len(self.vertices)-1
                    if i and j:self.faces.extend([(k-12,k-11,k-1),(k-1,k-11,k)])

    @property
    def stride(self):
        return (.98 if self.woman or self.kind=='woodcutter' else 1.19)*self.scale

    def clips(self):
        c = {'Idle':3.36 if self.elder else 2.84}
        if self.kind=='jumo': return c  # tavern gestures layer over Idle
        if self.kind not in ('deoksu','village_woman','chilbok'): c['Walk']=.89
        if not self.guard and self.kind!='bokman': c['Talk']=2.32
        if self.guard or self.kind=='woodcutter': c.update(Attack=.72, Guard=.92)
        elif self.kind=='bokman': c.update(Escort=.84, Clear=.79)
        else: c['Aid']=.98
        # The last surviving ally in stage 2 can take over the bier.
        if self.kind=='yeonsil': c['Clear']=.79
        c.update(Hurt=.68, Death=1.26)
        return c

    stance_width = 0
    hem_span = None

    def load_shift(self,clip,t):
        return None

    def prop_tracks(self,clip,phases):
        return {}

    def pose(self,clip,t,axis):
        # Quaternius UAL1 sampled for the party. Its hand excursions drive
        # the free arms. Refit stance and foot travel for the shorter legs.
        key = clip if clip in SCORES else 'Idle'
        pulse = sin(pi*t)**2
        u = (pulse if key=='Hurt' else t)*16
        score = np.array(SCORES[key])
        i = min(15,int(u))
        pitch,yaw,turn,nod,x,y,ry,rz,ly,lz = score[i]+(score[i+1]-score[i])*(u-i)
        pitch,yaw,turn,nod = np.deg2rad([pitch,yaw,turn,nod])/10
        walking, talking = clip=='Walk',clip=='Talk'
        hit = pulse if clip=='Hurt' else 0
        cover = pulse if clip=='Guard' else 0
        reaching = pulse if clip in ('Aid','Escort') else 0
        # Forward wrist travel from UAL1 Punch_Cross, sparse samples in mm
        # using the same DEF-handR relative frame as sample-ual.mjs.
        reach_keys = [247,238,227,365,536,547,547,547,545,531,501,458,407,353,301,262,247]
        swing = np.clip((np.interp(t*16,range(17),reach_keys)-247)/300,0,1) if clip=='Attack' and (self.guard or self.kind=='woodcutter') else 0
        if clip=='Clear': swing=pulse
        lean = .19 if self.kind=='woodcutter' else .119 if self.elder else .049 if self.guard else .019
        root = np.array([x*.001 if not walking else -.019*sin(TAU*t),.867-.051*cover-.083*hit-.045*reaching-.035*swing,0])
        if walking:
            root[1] = .854+(y-914)*.00078
            yaw += .163
        shift = self.load_shift(clip,t)
        if shift is not None: root += shift
        rot = {'core':[lean+pitch+.18*reaching+.14*swing+.09*cover,yaw+.23*swing+.22*cover,.028*sin(t*TAU)*talking],
               'head':[-lean*.53+nod-pitch*.47,turn-yaw*.46,.022*sin(TAU*t)]}
        for side,s in SIDES:
            z = .02*side
            lift = 0
            if walking:
                # Anchor the stance half to HPX metres. Hermite return with
                # matched velocity at toe-off and contact.
                f = (t+(.5 if side<0 else 0))%1
                stride = self.stride/self.scale
                z = stride*(.25-f)
                if f>.5:
                    q = (f-.5)*2
                    z += stride*q*q*(3-2*q)
                    lift = .093*sin(pi*q)**2
            height = root[1]-.08-lift
            z -= root[2]
            dx = side*self.stance_width-root[0]
            roll = atan2(dx,height)
            reach = sqrt(height**2+dx**2+z*z)
            a = acos(min(.99998,reach/.8))
            thigh = -atan2(z,height)-a
            rot['thigh'+s] = [thigh,0,roll]
            rot['shin'+s] = [2*a,0,0]
            rot['boot'+s] = [-thigh-2*a,.066*side,-roll]
            hand_z, hand_y = (lz,ly) if side>0 else (rz,ry)
            fore = -.32-.25*self.guard-.49*hit
            arm = .055-lean-.4*hit
            spread = .164 if self.woman else .123
            if walking:
                arm -= (hand_z-80)*.00184
                fore -= (hand_y+500)*.0021
            elif talking:
                arm -= (hand_z-150)*.00165
                fore -= .28+(hand_y+252)*.0027
            else:
                arm -= .035*sin(TAU*t+.7*side)
                fore -= .042*cos(TAU*t)
            if side<0:
                arm -= 1.375*swing+.8*reaching
                fore += .23*swing-.49*reaching
            else:
                arm -= .24*reaching
                fore -= .64*swing+.61*reaching
            rest = (1-pulse if clip not in ('Idle','Talk') else 1) if not walking else 0
            folded = (self.woman or self.elder or self.kind=='bokman') and clip!='Talk'
            if folded:
                # Hands close over the apron, a slightly raised supporting arm.
                fore -= rest*(.99+.05*side)
                arm += rest*(.077-.048*side)
            elif self.guard and not walking:
                fore -= rest*(.12+.16*side)
            # Draw both elbows in to cover, with the front wrist higher.
            arm -= (.69+.13*side)*cover
            fore -= (.99-.25*self.guard)*cover
            converge = (.76 if self.kind=='bokman' else .694)*rest if folded else .16
            rot['arm'+s] = [arm,-side*(converge+.28*cover+.24*talking+.12*reaching),side*(spread+.2*hit+.1*swing)]
            rot['fore'+s] = [fore,0,0]
            rot['hand'+s] = [.08,-side*(.31 if folded else .13),0]
        if clip=='Death':
            def ease(start,end):
                f = np.clip((t-start)/(end-start),0,1)
                return f*f*(3-2*f)
            fall, fold, settle = ease(.14,.79),ease(0,.49),ease(.52,.96)
            bend = fold-.87*settle
            # HPX rotates the whole pose toward the actual fall heading.
            root[[0,2]] = -.095*fold*np.array(axis[:2])
            rot['hips'] = [-1.53*fall,atan2(-axis[0],-axis[1])*ease(.04,.73),.14*fall]
            rot['core'] = [lean*(1-fall)+.49*bend,.27*fall,.071*fall]
            rot['head'] = [.15*bend,.42*fall,0]
            for side,s in SIDES:
                rot['thigh'+s] = [-.17-.66*bend+.13*side*fall,0,.14*side*fall]
                rot['shin'+s] = [.33+1.12*bend,0,0]
                rot['boot'+s] = [-.16-.57*bend+.38*fall,side*.23*fall,0]
                rot['arm'+s] = [.05-.34*bend,.15*side,side*(.18+.61*fold)]
                rot['fore'+s] = [-.29-.27*bend-.18*side*fall,0,0]
        rotations = {b:Rotation.from_euler('YXZ',[v[1],v[0],v[2]]) for b,v in rot.items()}
        if clip=='Death' and t>.52:
            # Align the actual core-to-neck axis with the preserved corpse footprint.
            dx,_,dz = (rotations['hips']*rotations['core']).apply([0,.593,.014])
            angle = atan2(axis[0]*dz-axis[1]*dx,axis[0]*dx+axis[1]*dz)
            rotations['hips'] = Rotation.from_euler('y',angle*settle)*rotations['hips']
        return root,rotations

    def sole(self,root,rot):
        # Actual weighted surface, including hems, hair and carried effects.
        transforms = {}
        y = np.zeros(len(self.positions))
        for b,(parent,bind) in self.bones.items():
            matrix = rot[b].as_matrix() if b in rot else np.eye(3)
            at = root
            if parent:
                basis,pivot = transforms[parent]
                at = pivot+basis@(bind-self.bones[parent][1])
                matrix = basis@matrix
            transforms[b] = (matrix,at)
            ids,w = self.groups[b]
            y[ids] += ((self.positions[ids]-bind)@matrix[1]+at[1])*w
        return y.min()

    def bake(self,axis):
        g = GLB()
        bones = list(self.bones)
        pos,col,skin,uv = zip(*self.vertices)
        self.positions = p = np.array(pos)
        tri = np.array(self.faces)
        norms = np.zeros_like(p)
        a,b,c = p[tri].transpose(1,0,2)
        normal = np.cross(b-a,c-a)
        for i in range(3): np.add.at(norms,tri[:,i],normal)
        norms /= np.maximum(np.linalg.norm(norms,axis=1,keepdims=True),1.e-9)
        joints = np.zeros((len(p),4),np.uint8)
        weights = np.zeros_like(joints,dtype=float)
        for row,w in enumerate(skin):
            for j,(bone,amount) in enumerate(w.items()):
                joints[row,j] = bones.index(bone)
                weights[row,j] = amount
        def byte(v): return np.rint(np.clip(v,0,1)*255).astype(np.uint8)
        assert np.allclose(weights.sum(axis=1),1)
        packed = byte(weights)
        packed[:,0] = 255-packed[:,1:].sum(axis=1)
        self.groups = {}
        for i,bone in enumerate(bones):
            idx,j = np.where((joints==i)&(weights>0))
            self.groups[bone] = (idx,packed[idx,j]/255.)
        attrs = dict(POSITION=g.data(p*self.scale), NORMAL=g.data(norms),
                     TEXCOORD_0=g.data(uv), COLOR_0=g.data(byte(col),True),
                     JOINTS_0=g.data(joints), WEIGHTS_0=g.data(packed,True))
        inverse = []
        nodes = []
        for i,(name,(parent,v)) in enumerate(self.bones.items()):
            matrix = np.eye(4)
            matrix[:3,3] = -v*self.scale
            inverse.append(matrix.T.flatten())
            offset = v-self.bones[parent][1] if parent else v
            nodes.append(dict(name=name,translation=list(offset*self.scale)))
            if parent: nodes[bones.index(parent)].setdefault('children',[]).append(i)
        nodes.append(dict(name=self.kind+'_skin',mesh=0,skin=0))
        g.doc.update(nodes=nodes,scenes=[dict(nodes=[0,len(bones)])],scene=0,
                     skins=[dict(joints=list(range(len(bones))),skeleton=0,inverseBindMatrices=g.data(inverse))],
                     images=[dict(bufferView=g.view(self.texture),mimeType='image/jpeg')],
                     textures=[dict(source=0)],materials=[dict(name='Cotton and skin',doubleSided=True,
                     pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.91,baseColorTexture=dict(index=0)))],
                     meshes=[dict(primitives=[dict(attributes=attrs,indices=g.data(tri.flatten().astype(np.uint16)),material=0)])])
        for clip,seconds in self.clips().items():
            phases = np.linspace(0,1,41 if clip=='Death' else 33 if clip=='Walk' else 17)
            times = g.data(phases*seconds)
            samples = []
            for t in phases:
                root,rot = self.pose(clip,t,axis)
                root[1] -= self.sole(root,rot)
                samples.append([root*self.scale]+[rot[b].as_quat() if b in rot else [0,0,0,1] for b in bones])
            channels,samplers = [],[]
            for bone,offsets in self.prop_tracks(clip,phases).items():
                channels.append(dict(sampler=len(samplers),target=dict(node=bones.index(bone),path='translation')))
                samplers.append(dict(input=times,output=g.data(offsets*self.scale)))
            for j,track in enumerate(zip(*samples)):
                track = np.array(track)
                if j and np.array_equal(track,np.tile([0,0,0,1],(len(track),1))):continue
                target = dict(node=max(0,j-1),path='rotation' if j else 'translation')
                channels.append(dict(sampler=len(samplers),target=target))
                samplers.append(dict(input=times,output=g.data(track)))
            g.doc['animations'].append(dict(name=clip,samplers=samplers,channels=channels))
        return g.bytes()


class GLB:
    def __init__(self):
        self.bin = bytearray()
        self.doc = dict(asset=dict(version='2.0',generator='HONRO Act 1'),animations=[],accessors=[],bufferViews=[])

    def view(self,chunk):
        views = self.doc['bufferViews']
        views.append(dict(buffer=0,byteOffset=len(self.bin),byteLength=len(chunk)))
        self.bin.extend(chunk)
        self.bin.extend(bytes(-len(self.bin)%4))
        return len(views)-1

    def data(self,values,normalized=False):
        a = np.array(values)
        component = {'uint16':5123,'uint8':5121}.get(str(a.dtype),5126)
        if component==5126:a=a.astype('<f4')
        size = 1 if a.ndim==1 else a.shape[1]
        row = dict(bufferView=self.view(a.tobytes()),count=len(a),componentType=component,
                   type={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}[size])
        if normalized:row.update(normalized=True)
        if size in (1,3) and component==5126:
            row.update(min=a.reshape(-1,size).min(0).tolist(),max=a.reshape(-1,size).max(0).tolist())
        self.doc['accessors'].append(row)
        return len(self.doc['accessors'])-1

    def bytes(self):
        self.doc['buffers']=[dict(byteLength=len(self.bin))]
        data=json.dumps(self.doc,separators=(',',':')).encode()
        data+=b' '*(-len(data)%4)
        return (struct.pack('<4sIII4s',b'glTF',2,28+len(data)+len(self.bin),len(data),b'JSON')+
                data+struct.pack('<I4s',len(self.bin),b'BIN\0')+self.bin)


def main():
    file = OUT/'manifest.json'
    manifest = json.loads(file.read_text())
    source = json.loads(subprocess.check_output(['node',HERE/'npc-donor.mjs']))
    donors = {k:donor_face(v,k) for k,v in source.items()}
    outputs = {}
    for kind in COSTUMES:
        model = Villager(kind,donors)
        path = OUT/(kind+'.glb')
        asset = path.relative_to(HERE.parents[1]).as_posix()
        proxy = PROXIES.get(kind,kind)
        geom = manifest[proxy]['geometry']
        data = model.bake(geom['downAxis'])
        if kind in PROXIES:
            geom = {key:geom[key] for key in ['version','profile','root','envelope','effectCenter','downAxis','source','downed']}
            geom.update(asset=asset,sockets=dict(source='HPX ally action origin'),legacyAttackProxy=True)
        if kind=='jumo':
            geom.pop('downed')
        entry = dict(geometry=geom,source='tools/character-pipeline/act1_npc.py',glb=asset,
                     glbSha256=hashlib.sha256(data).hexdigest(),triangles=len(model.faces),
                     clips=model.clips(),npc=True)
        if 'Walk' in entry['clips']:entry.update(strideM=round(model.stride,5))
        manifest[kind] = entry
        outputs[path] = data
        print(kind,len(model.faces),len(data),list(entry['clips']))
    for path,data in outputs.items(): path.write_bytes(data)
    file.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    subprocess.run(['node',OUT.parents[1]/'tools/sample-actor-geometry.mjs','--npc'],check=True)


if __name__=='__main__': main()
