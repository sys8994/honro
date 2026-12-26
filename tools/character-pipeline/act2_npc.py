"""2막과 3막 사람들. numpy, scipy, Pillow, fast-simplification 0.2.0.

    python -B tools/character-pipeline/act2_npc.py [kind ...]

얼굴과 걸음의 원천, GLB 기록은 act1_npc.py의 것을 그대로 쓴다. 옷자락, 소매, 늘어진
끈은 굽는 동안 천으로 풀어 뼈에 옮긴다. 지정한 종류의 GLB와 manifest 행만 쓴다.
치수는 키 1.70 m 기준 미터, +Z가 앞, +X가 몸의 왼쪽이다.
"""
import base64, hashlib, io, json, subprocess, sys
from math import acos, atan2, ceil, cos, pi, sin, sqrt

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation, Slerp

from act1_npc import GLB, HERE, OUT, SIDES, TAU, Villager, color, donor_face, unit

SOURCE = 'tools/character-pipeline/act2_npc.py'
V = lambda *p: np.array(p,float)


def ease(f):
    q = min(1.,max(0.,f))
    return q*q*(3-2*q)


def turn(x,y=0,z=0):
    return Rotation.from_euler('YXZ',[y,x,z])


def basis(y,z):
    """y축을 지키고 z축을 맞춘 전역 회전."""
    y = unit(V(*y))
    x = unit(np.cross(y,V(*z)))
    return Rotation.from_matrix(np.c_[x,y,np.cross(x,y)])


def hexed(linear):
    return ''.join('%02x'%int(round(255*min(1,max(0,c))**(1/2.2))) for c in linear)


# ---------------------------------------------------------------- 배역
# sleeve: rolled 걷은 소매 / cuff 흰 끝동 / wide 넓은 소매
# rest: 서 있을 때의 손. sit, kneel, weep, hammer: 자세의 갈래
CAST = {
    'npc_resident11': dict(scale=.985,girth=1.05,donor='hwigyeom',jaw=1.13,length=.97,skin=(.93,.90,.88),
        coat='524a35',trim='3b3226',sleeve='rolled',arm='5b523c',under='d8cdb6',lower='74664f',hem=.62,
        sash='4b3b2c',hair='2b221d',style='topknot',band=None,beard='short',brow=.10,stoop=.10,rest='hang',
        extra=('shawl','hatchet'),shawl='b07d2e',shoe='straw',stubble=.35,profile='woodcutter',near='woodcutter',
        sit='raise',kneel='thigh'),
    'npc_seokgong': dict(scale=.962,girth=1.17,donor='damheo',jaw=1.16,length=.97,skin=(1.26,1.20,1.16),hand=1.38,
        coat='4a474d',trim='38353b',sleeve='rolled',arm='514e55',under='d9cfbe',lower='5d564e',hem=.62,
        sash='6d5a44',hair='6b655f',style='topknot',band='77707c',beard='long',stoop=.20,rest='belt',
        extra=('apron','mason'),shoe='straw',dust=.75,profile='woodcutter',near='chilbok',
        sit='raise',kneel='thigh',hammer='chisel'),
    'npc_gilchan': dict(scale=1.0,girth=1.0,donor='hwigyeom',jaw=1.02,length=.98,skin=(1.02,.99,.97),hand=1.08,
        coat='41557a',trim='35455f',sleeve='rolled',arm='455a80',under='e4dccb',lower='b7a88d',hem=.65,
        sash='77716a',hair='201a18',style='loose',band=None,beard=None,stoop=.05,rest='hang',
        extra=('strap','maul'),shoe='straw',profile='woodcutter',near='bokman',
        sit='cross',kneel='thigh',hammer='maul'),
    'npc_okbun': dict(scale=.94,girth=.97,donor='sodan',jaw=1.13,length=.99,skin=(.97,.90,.87),
        coat='7e4b3a',trim='2c2628',sleeve='cuff',arm='7e4b3a',under='e2d8c6',lower='3d393d',hem=.075,skirt=True,
        sash=None,hair='352b28',style='bun',band=None,beard=None,stoop=.07,rest='clasp',
        extra=('cloth',),shoe='straw',profile='villager',near='village_woman',
        sit='mound',kneel='lap',weep='cloth'),
    'npc_mansu': dict(scale=1.0,girth=1.17,donor='hwigyeom',jaw=1.22,length=.96,skin=(.90,.86,.84),hand=1.12,
        coat='43322a',trim='6d5b49',sleeve='rolled',arm='cdbfa6',under='d9ccb6',lower='6f665c',hem=.60,
        sash='7b746e',hair='231c1a',style='topknot',band='7f6a55',beard='goatee',stoop=.12,rest='hang',
        extra=(),shoe='straw',stubble=.55,profile='woodcutter',near='bokman',
        sit='hug',kneel='thigh',weep='fist'),
    'npc_child': dict(scale=.575,girth=.98,donor='sodan',jaw=1.2,length=.88,skin=(.99,.94,.91),head=1.42,
        coat='d0b06a',trim='a8604a',sleeve='cuff',arm='d0b06a',under='e6dcc8',lower='cfc6b0',hem=.70,
        sash='a8604a',hair='2a211e',style='braid',band=None,beard=None,stoop=.03,rest='shy',
        extra=(),shoe='one',profile='villager',near='village_woman',
        sit='hug',kneel='lap',envelope=(.03,1.0,.13)),
    'npc_nosung': dict(scale=.972,girth=.88,donor='hwigyeom',jaw=.90,length=1.03,skin=(.94,.90,.89),gaunt=.9,aged=1,
        coat='7e7a84',trim='6b6771',sleeve='wide',arm='7e7a84',under='ddd4c4',lower='6e6a70',hem=.10,
        sash='6b6771',hair='8b857d',style='shaved',band=None,beard=None,stoop=.21,rest='beads',
        extra=('kasa',),shoe='straw',profile='medium',near='chilbok',
        sit='cross',kneel='pray',bow=True),
    'npc_jeja': dict(scale=.99,girth=.97,donor='hwigyeom',jaw=1.0,length=.98,skin=(1.03,1.0,.98),
        coat='4b5a75',trim='3d4a62',sleeve='wide',arm='4b5a75',under='e2dac9',lower='8d8880',hem=.12,
        sash='948e86',hair='2b2523',style='shaved',band=None,beard=None,stoop=.03,rest='clasp',
        extra=('palm',),shoe='straw',profile='medium',near='bokman',
        sit='cross',kneel='pray',bow=True),
    'npc_yuheon': dict(scale=1.105,girth=.84,donor='hwigyeom',jaw=.92,length=1.07,skin=(.86,.87,.90),gaunt=.8,hand=1.1,
        coat='24272b',trim='15171a',sleeve='wide',arm='24272b',under='cdc5b6',lower='1d1f22',hem=.09,
        sash='3b3a3c',hair='1b1718',style='cloth',band='17181b',beard='long',stoop=.02,rest='cords',
        extra=('cords','strips'),shoe='black',stubble=.2,profile='keeper',near='bokman',
        sit='cross',kneel='slack',fighter=True,envelope=(.04,1.84,.17)),
    'npc_ungaek': dict(scale=1.0,girth=.95,donor='hwigyeom',jaw=.98,length=1.0,skin=(1.05,1.03,1.02),
        coat='e4e0d6',trim='d3cec2',sleeve='wide',arm='e4e0d6',under='f0ebe0',lower='dcd7cb',hem=.085,
        sash='93a3a5',hair='1f1b1b',style='hat',band=None,beard=None,stoop=.01,rest='sleeves',
        extra=('stone',),shoe='white',profile='villager',near='bokman',
        sit='stone',kneel='lap'),
    # 이름 없는 동굴 주민. 앉고 일하고 우는 마을을 채운다.
    'npc_cave_man': dict(scale=.985,girth=1.03,donor='hwigyeom',jaw=1.09,length=1.0,skin=(.95,.91,.89),
        coat='6a6256',trim='4c463e',sleeve='rolled',arm='736b5e',under='cfc4b0',lower='5c5650',hem=.62,
        sash='4a443d',hair='2a2320',style='topknot',band='6b655c',beard='short',stoop=.11,rest='hang',
        extra=('mason',),shoe='straw',stubble=.4,profile='woodcutter',near='woodcutter',
        sit='cross',kneel='thigh',hammer='chisel',weep='fist'),
    'npc_cave_woman': dict(scale=.95,girth=.99,donor='sodan',jaw=1.15,length=.97,skin=(.95,.88,.85),
        coat='77786a',trim='4b4a44',sleeve='cuff',arm='77786a',under='d8cdb9',lower='57483f',hem=.075,skirt=True,
        sash=None,hair='2e2624',style='kerchief',band='b3a68d',beard=None,stoop=.08,rest='clasp',
        extra=('bib',),shoe='straw',profile='villager',near='village_woman',
        sit='mound',kneel='lap',weep='cloth'),
    'npc_cave_elder': dict(scale=.925,girth=.93,donor='damheo',jaw=1.04,length=.95,skin=(1.24,1.17,1.12),gaunt=.4,
        coat='837a6d',trim='625a50',sleeve='cuff',arm='837a6d',under='d6cbb8',lower='7b7165',hem=.52,
        sash='5c5349',hair='a5a099',style='topknot',band=None,beard='long',stoop=.27,rest='clasp',
        extra=(),shoe='straw',profile='villager',near='chilbok',
        sit='hug',kneel='lap',weep='fist'),
}
# 3막 · 읍성 사람들.
CAST.update({
    'npc_gwakjin': dict(scale=1.035,girth=1.12,donor='hwigyeom',jaw=1.12,length=.98,skin=(.95,.91,.88),hand=1.1,
        coat='33424c',trim='7b3a2b',sleeve='cuff',arm='6b3a30',under='d8cdb8',lower='4a443e',hem=.46,
        sash='7b3a2b',hair='211b1a',style='topknot',band=None,beard='short',brow=.10,stoop=.03,rest='belt',
        extra=('jeonrip','sword','plates'),shoe='black',stubble=.45,strike=True,profile='woodcutter',near='bokman',
        sit='raise',kneel='thigh'),
    'npc_soldier': dict(scale=1.0,girth=1.02,donor='hwigyeom',jaw=1.02,length=1.0,skin=(1.0,.96,.93),
        coat='4b5a5c',trim='34403f',sleeve='rolled',arm='b9ad94',under='d8cdb8',lower='7d7362',hem=.58,
        sash='6b3a30',hair='241d1b',style='topknot',band=None,beard=None,stoop=.05,rest='belt',
        extra=('jeonrip','sword'),shoe='straw',stubble=.2,strike=True,profile='woodcutter',near='bokman',
        sit='hug',kneel='thigh'),
    'npc_porter': dict(scale=.985,girth=1.13,donor='hwigyeom',jaw=1.18,length=.95,skin=(.88,.83,.80),hand=1.18,
        coat='6d5a43',trim='4a3d30',sleeve='rolled',arm='c4b89e',under='d0c5ae',lower='857a66',hem=.66,
        sash='5a4a38',hair='2c241f',style='topknot',band='a89a7e',beard='goatee',stoop=.19,rest='belt',
        extra=('pack',),shoe='straw',stubble=.5,profile='woodcutter',near='bokman',sit='raise',kneel='thigh'),
    'npc_townswoman': dict(scale=.945,girth=.96,donor='sodan',jaw=1.09,length=1.0,skin=(1.0,.94,.91),
        coat='8f8a78',trim='5b3f48',sleeve='cuff',arm='8f8a78',under='e2d9c8',lower='4d5866',hem=.07,skirt=True,
        sash=None,hair='2a2220',style='bun',band=None,beard=None,stoop=.05,rest='clasp',
        extra=('bib',),shoe='straw',profile='villager',near='village_woman',sit='mound',kneel='lap',weep='cloth'),
    'npc_townsman': dict(scale=.99,girth=.98,donor='hwigyeom',jaw=1.05,length=1.01,skin=(.98,.94,.92),
        coat='a59a82',trim='6c604e',sleeve='wide',arm='a59a82',under='ddd3bf',lower='9a907b',hem=.30,
        sash='5e5648',hair='2b2421',style='topknot',band='4b433b',beard='short',stoop=.07,rest='hang',
        extra=(),shoe='straw',profile='villager',near='bokman',sit='cross',kneel='thigh',weep='fist'),
    'npc_boatman': dict(scale=.95,girth=.97,donor='damheo',jaw=1.06,length=.97,skin=(1.08,.98,.92),gaunt=.3,hand=1.15,
        coat='77705c',trim='544d3f',sleeve='rolled',arm='c0b59c',under='d8cdb6',lower='6a6455',hem=.64,
        sash='4b4437',hair='8d8780',style='topknot',band='6a7472',beard='long',stoop=.24,rest='belt',
        extra=('shawl',),shawl='8b7a4e',shoe='straw',profile='woodcutter',near='chilbok',sit='raise',kneel='thigh'),
})
# 20장에서 달이는 두 짝을 신고 걷는다.
CAST['npc_child_shod'] = dict(CAST['npc_child'],shoe='straw')


# ---------------------------------------------------------------- 천
class Cloth:
    """허리에 물린 옷자락. 16열 격자를 풀고 8열만 뼈로 옮긴다."""
    COLS = 16

    def __init__(self,top,hem,profile,full=0):
        n = max(3,round((top-hem)/.105)+1)
        self.top, self.hem, self.profile = top,hem,profile
        self.full = full
        self.y = np.linspace(top,hem,n)
        self.rest = np.array([[self.cone(TAU*c/self.COLS,y) for c in range(self.COLS)] for y in self.y])
        self.rows = [n//2,n-1] if n<6 else [round((n-1)/3),round((n-1)*2/3),n-1]
        ids = np.arange(n*self.COLS).reshape(n,self.COLS)
        self.groups = []
        def link(a,b,pull,push):
            a,b = a.ravel(),b.ravel()
            flat = self.rest.reshape(-1,3)
            self.groups.append((a,b,np.linalg.norm(flat[a]-flat[b],axis=1),pull,push))
        side = np.roll(ids,-1,1)
        for o in (0,1):
            link(ids[o:-1:2],ids[o+1::2],1.,.55)
            link(ids[1:,o::2],side[1:,o::2],.9,.16)
            link(ids[o:-1:2],side[o+1::2],.5,.05)
            link(side[o:-1:2],ids[o+1::2],.5,.05)
        for o in range(4):
            link(ids[1:,o::4],np.roll(ids,-2,1)[1:,o::4],.12,.10)

    def cone(self,a,y,out=0):
        ys,w,d,z = np.array(self.profile).T
        w,d,z = (np.interp(y,ys,v) for v in (w,d,z))
        return V((w+out)*sin(a),y,z+(d+out)*cos(a))

    def bones(self):
        for j,row in enumerate(self.rows):
            for c in range(8):
                yield f'hem{j}{c}',self.rest[row,c*2]

    def drape(self,a,y):
        f = (a/TAU*8)%8
        c,u = int(f),f-int(f)
        level = [self.top]+[self.y[r] for r in self.rows]
        k = min(len(level)-2,max(0,sum(y<h for h in level)-1))
        v = min(1,max(0,(level[k]-y)/(level[k]-level[k+1])))
        out = {}
        for r,share in ((k,1-v),(k+1,v)):
            if share<.004: continue
            if not r: out['hips'] = share
            else:
                for col,s in ((c,1-u),((c+1)%8,u)):
                    if s>.004: out[f'hem{r-1}{col}'] = share*s
        total = sum(out.values())
        return {b:w/total for b,w in out.items()}

    def frame(self,p):
        """격자점마다 천의 방향. 처음 모양과의 차이가 뼈의 회전이 된다."""
        side = np.roll(p,-1,1)-np.roll(p,1,1)
        down = np.empty_like(p)
        down[1:-1] = p[2:]-p[:-2]
        down[0],down[-1] = p[1]-p[0],p[-1]-p[-2]
        y = -down/np.maximum(np.linalg.norm(down,axis=2,keepdims=True),1e-6)
        z = np.cross(side,y)
        z /= np.maximum(np.linalg.norm(z,axis=2,keepdims=True),1e-6)
        return np.stack([np.cross(y,z),y,z],3)

    def solve(self,p,pins,capsules,steps,state):
        flat = p.reshape(-1,3)
        prev = state
        for pin,(a,b,r) in zip(pins,capsules):
            v = (flat-prev)*.955
            prev = flat.copy()
            flat += v
            flat[:,1] -= 9.8/3600
            if self.full:
                c = pin.mean(0)
                d = flat-c; d[:,1] = 0
                flat += d/np.maximum(np.linalg.norm(d,axis=1,keepdims=True),.05)*self.full/3600
            for _ in range(steps):
                flat[:self.COLS] = pin
                for i,j,rest,pull,push in self.groups:
                    d = flat[j]-flat[i]
                    length = np.maximum(np.linalg.norm(d,axis=1),1e-6)
                    gap = (length-rest)/length
                    k = np.where(gap>0,pull,push)
                    held = i<self.COLS
                    move = d*(gap*k)[:,None]
                    flat[i] += move*np.where(held,0,.5)[:,None]
                    flat[j] -= move*np.where(held,1,.5)[:,None]
                collide(flat,a,b,r)
            low = flat[:,1]<.016
            flat[low,1] = .012
            flat[low] = flat[low]*[.45,1,.45]+prev[low]*[.55,0,.55]
        return flat.reshape(p.shape),prev


def collide(p,a,b,r):
    axis = b-a
    t = np.einsum('pkc,kc->pk',p[:,None]-a,axis)/np.maximum((axis**2).sum(1),1e-9)
    near = a+np.clip(t,0,1)[:,:,None]*axis
    d = p[:,None]-near
    dist = np.linalg.norm(d,axis=2)
    depth = r-dist
    k = depth.argmax(1)
    rows = np.arange(len(p))
    hit = depth[rows,k]>0
    push = d[rows,k]/np.maximum(dist[rows,k],1e-6)[:,None]*depth[rows,k][:,None]
    p[hit] += push[hit]


class Strands:
    """손가락의 줄과 늘어진 끈."""
    def __init__(self):
        self.rows = []

    def add(self,bone,at,length,segments=6,bones=3):
        self.rows.append((bone,V(*at),length,segments,bones))
        return len(self.rows)-1

    def names(self,k):
        return [f'cord{k}{j}' for j in range(self.rows[k][4])]


# ---------------------------------------------------------------- 자세
class Frame:
    def __init__(self,person,root=(0,.872,0),rot=None):
        self.m = person
        self.root = V(*root)
        self.rot = {b:Rotation.identity() for b in person.bones}
        self.props = {}
        for b,r in (rot or {}).items(): self.rot[b] = r

    def at(self,bone):
        parent,bind = self.m.bones[bone]
        if parent is None: return self.rot[bone],self.root
        r,p = self.at(parent)
        return r*self.rot[bone],p+r.apply(bind-self.m.bones[parent][1])

    def set(self,bone,x=0,y=0,z=0):
        self.rot[bone] = turn(x,y,z)

    def face(self,bone,rotation):
        self.rot[bone] = self.at(self.m.bones[bone][0])[0].inv()*rotation

    def limb(self,upper,lower,end,goal,pole,bend):
        joint = [self.m.bones[b][1] for b in (upper,lower,end)]
        a,b = np.linalg.norm(joint[1]-joint[0]),np.linalg.norm(joint[2]-joint[1])
        start = self.at(upper)[1]
        d = V(*goal)-start
        reach = min(max(np.linalg.norm(d),abs(a-b)+.03),(a+b)*.9985)
        n = unit(d)
        along = (a*a-b*b+reach*reach)/(2*reach)
        pole = V(*pole)
        out = unit(pole-n*(pole@n))
        mid = start+n*along+out*sqrt(max(0,a*a-along*along))
        first,second = unit(mid-start),unit(start+n*reach-mid)
        z = -bend*out if bend>0 else out
        self.face(upper,basis(-first,z))
        hinge = self.at(upper)[0].apply([1,0,0])
        y = -second
        self.face(lower,Rotation.from_matrix(np.c_[hinge,y,np.cross(hinge,y)]))

    def leg(self,s,ankle,pole=(0,0,1),toe=None,sole=None):
        self.limb('thigh'+s,'shin'+s,'boot'+s,ankle,pole,-1)
        side = 1 if s=='L' else -1
        self.face('boot'+s,basis(sole or (0,1,0),toe or (.16*side,0,1)))

    def arm(self,s,wrist,pole,fingers=None,palm=None,curl=.35):
        self.limb('arm'+s,'fore'+s,'hand'+s,wrist,pole,1)
        side = 1 if s=='L' else -1
        if fingers is not None:
            y = -unit(V(*fingers))
            x = -side*V(*palm)
            x = unit(x-y*(x@y))
            self.face('hand'+s,Rotation.from_matrix(np.c_[x,y,np.cross(x,y)]))
        self.rot['curl'+s] = turn(0,0,-side*curl)

    def chest(self,s,at,pole,fingers=None,palm=None,curl=.35):
        """가슴에 붙은 좌표로 손을 둔다."""
        r,p = self.at('chest')
        base = self.m.bones['chest'][1]
        put = lambda q:p+r.apply(V(*q)-base)
        go = lambda q:None if q is None else r.apply(V(*q))
        self.arm(s,put(at),r.apply(V(*pole)),go(fingers),go(palm),curl)

    def skin(self,ids=None):
        m = self.m
        out = np.zeros_like(m.positions)
        for bone,(idx,w) in m.flesh.items():
            r,p = self.at(bone)
            out[idx] += (r.apply(m.positions[idx]-m.bones[bone][1])+p)*w[:,None]
        return out[m.solid if ids is None else ids]

    def ground(self,level=0):
        self.root = self.root-V(0,self.skin()[:,1].min()-level,0)
        return self


class Person(Villager):
    """act1의 얼굴과 걸음 위에 새 몸을 세운다."""
    def __init__(self,kind,donors):
        look = self.look = CAST[kind]
        self.kind = kind
        self.scale,self.width = look['scale'],look['girth']
        self.woman = self.elder = self.guard = False
        self.jaw,self.length = look['jaw'],look['length']
        self.hand = look.get('hand',1.)
        self.vertices,self.faces,self.zones,self.parts = [],[],[],[]
        self.zone,self.part = 'cloth','body'
        self.bones = {}
        self.strands = Strands()
        self.joint('hips',None,0,.88,0)
        self.joint('core','hips',0,.90,0)
        self.joint('chest','core',0,1.12,-.01)
        self.joint('head','chest',0,1.473,.014)
        self.shoulder = (.158 if look['donor']=='sodan' else .182)*self.width
        for side,s in SIDES:
            x = side*self.shoulder
            self.joint('arm'+s,'chest',x*.985,1.330,-.004)
            self.joint('fore'+s,'arm'+s,x,1.07,-.004)
            self.joint('hand'+s,'fore'+s,x,.815,-.004)
            self.joint('curl'+s,'hand'+s,x,.815-.078*self.hand,-.004)
            for n,par,y in [('thigh','hips',.88),('shin','thigh'+s,.48),('boot','shin'+s,.08)]:
                self.joint(n+s,par,side*.096,y,0)
        w = self.width
        hem = look['hem']
        if look.get('skirt'):
            profile = [(hem,.315,.285,-.012),(.40,.268,.232,-.006),(.72,.215,.172,0),(.95,.168,.137,0),(1.16,.158,.127,.004)]
            self.top = 1.13
        else:
            long = hem<.4
            flare = 1.10 if long else 1.
            profile = [(hem,.226*w*flare,.196*flare,-.004),(.70,.205*w,.168,0),(.84,.184*w,.150,0),(.97,.158*w,.128,.002)]
            if long: profile.insert(1,(.40,.226*w,.186,-.002))
            self.top = .955
        self.cloth = Cloth(self.top,hem,profile,2.6 if look.get('skirt') else .5 if hem<.4 else 0)
        for name,at in self.cloth.bones(): self.joint(name,'hips',*at)
        self.head(donors[look['donor']])
        self.torso()
        self.skirt()
        for side,s in SIDES:
            self.part = 'arm'+s
            self.sleeve(side,s)
            self.palm(side,s)
            self.part = 'body'
            self.trouser(side,s)
            self.shoe(side,s)
        self.dress_up()
        self.finish()

    # ------------------------------------------------ 만들기
    def vertex(self,p,c,w,uv=None):
        self.vertices.append((np.array(p,float),np.array(c,float),{w:1} if isinstance(w,str) else dict(w),uv))
        self.zones.append(self.zone)
        self.parts.append(self.part)

    def strip(self,left,right,cloth,weights):
        """두 가장자리를 잇는 얇은 천."""
        first = len(self.vertices)
        for j,(a,b) in enumerate(zip(left,right)):
            for i in range(3):
                f = i/2
                p = V(*a)*(1-f)+V(*b)*f
                self.vertex(p,color(cloth)*(1.06 if i==1 else .92),weights(j,f))
                if i and j:
                    k = len(self.vertices)-1
                    self.faces.extend([(k-4,k-1,k-3),(k-3,k-1,k)])
        return first

    def head(self,donor):
        look = self.look
        points,tri,uv,jpeg = donor
        self.paint(jpeg)
        start = len(self.vertices)
        gaunt = look.get('gaunt',0)
        self.zone = 'face'
        self.faces.extend(tri+start)
        tint = np.array(look['skin'])
        for (x,y,z),pixel in zip(points,uv):
            jaw = max(0,1-abs(y-.042)/.083)
            hollow = gaunt*np.exp(-((y-.062)/.03)**2)*min(1,abs(x)/.045)
            self.vertex([x*(1+(self.jaw-1)*jaw)*(1-.11*hollow),1.47+y*self.length,
                         .036+z*.9-.012*jaw*(z/.13)**3-.006*hollow],tint,'head',pixel)
        self.zone = 'skin'
        thin = 1-.12*gaunt
        self.rings([(1.33,.082,.07,0,-.006,.58),(1.40,.060*thin,.058*thin,0,.006,.72),(1.455,.054*thin,.056*thin,0,.016,.8),
                    (1.545,.054,.06,0,.028,.9)],12,self.skin,
                   lambda p,j:[{'chest':1},{'chest':.8,'head':.2},{'chest':.25,'head':.75},{'head':1}][j])
        self.hair(look['style'])
        size = look.get('head',1)
        if size!=1:
            pivot = V(0,1.425,.01)
            for (p,c,w,_) in self.vertices[start:]:
                f = w.get('head',0)
                if f: p[:] = p*(1-f)+(pivot+(p-pivot)*size)*f

    def hair(self,style):
        look = self.look
        tone = look['hair']
        female = look['donor']=='sodan'
        self.zone = 'skin'
        if female: self.oval((0,1.57,.014),(.081,.113,.093),self.skin,'head',14)
        for side,_ in SIDES:
            self.oval((side*.081,1.566,.036),(.013,.031,.02),self.skin,'head',8)
        if style=='shaved':
            # 원본 머리는 정수리가 잘려 있다. 깎은 머리의 둥근 윗면을 잇는다.
            r = (.057,.068,.029)
            tone = hexed(color(self.skin)*.80+color('6f6e74')*.16)
            top = 1.47+.178*self.length
            self.rings([(top,r[0],r[1],0,r[2],1),(top+.013,r[0]*.90,r[1]*.90,0,r[2],1),(top+.026,r[0]*.68,r[1]*.68,0,r[2],1),
                        (top+.034,r[0]*.38,r[1]*.38,0,r[2],1),(top+.036,.004,.004,0,r[2],1)],16,tone,'head',open_hem=True)
            return
        self.zone = 'hair'
        def sweep(p,a,j):
            c = cos(a)
            edge = 1.486+.160*max(0,c)**.66+.054*max(0,1-abs(c)*3.6)+.036*max(0,-c)+.01*sin(a*2)
            p[1] = edge+(1.716-edge)*[0,.19,.48,.74,.92,1][j]
            front = max(0,c)
            p[2] -= .015*(1-front)*(1-j/5)
            if j==0 and c<0: p[[0,2]] *= .92
            if style=='kerchief' and j: p[[0,2]] *= .93
            p[2] -= front**3*[.02,.014,.01,.006,.006,.004][j]
            return p
        self.rings([(0,.081,.122,0,.026,.62),(0,.092,.125,0,.022,.86),(0,.096,.122,0,.016,1),
                    (0,.085,.106,0,.012,1.16),(0,.058,.083,0,.007,1.2),(0,.023,.034,0,.004,1.05)],26,tone,'head',.016,sweep)
        self.oval((0,1.594,-.031),(.082,.094,.080),tone,'head',11)
        for side,_ in SIDES if style!='kerchief' else ():
            self.cord([(.022*side,1.690,.104),(.076*side,1.630,.082),(.087*side,1.595,.067),(.081*side,1.55,.072)],
                      [.012,.017,.010,.001],tone,'head')
        if style in ('topknot','loose','cloth'):
            self.oval((0,1.742,-.012),(.040,.050,.044),tone,'head',9)
            self.zone = 'cloth'
            self.rings([(1.706,.030,.032,0,-.010,.8),(1.722,.031,.033,0,-.011,1)],9,look['trim'],'head')
            self.zone = 'hair'
        if style=='loose':
            for i,(x,y,z,l) in enumerate([(.05,1.70,.10,.10),(-.03,1.70,.11,.085),(.075,1.66,.07,.12),(-.078,1.66,.07,.14),
                                          (.055,1.66,-.07,.15),(-.05,1.65,-.08,.17)]):
                self.cord([(x,y,z),(x*1.32,y-l*.45,z*1.18),(x*1.42,y-l,z*1.12)],[.011,.010,.001],tone,'head',4,.6)
        if style=='bun':
            self.oval((0,1.515,-.092),(.066,.055,.054),tone,'head',11)
            for side,_ in SIDES:
                self.cord([(side*.082,1.60,.07),(side*.093,1.53,.078),(side*.088,1.455,.085)],[.010,.007,.001],tone,'head',4)
            self.zone = 'wood'
            self.cord([(-.088,1.512,-.092),(.090,1.532,-.092)],.0055,'a98a5a','head')
        if style=='braid':
            for j in range(6):
                self.oval((.004*(-1)**j,1.50-.050*j,-.100-.010*j),(.030-.002*j,.033,.028-.002*j),tone,'head' if j<2 else {'head':.45,'chest':.55} if j<3 else 'chest',8)
            self.zone = 'cloth'
            for side,_ in SIDES:
                self.cord([(0,1.225,-.152),(.022*side,1.17,-.168),(.030*side,1.10,-.165)],[.016,.022,.012],'98302b','chest',5,.35)
            self.oval((0,1.232,-.150),(.026,.020,.022),'98302b','chest',7)
        if style=='kerchief':
            self.zone = 'cloth'
            def fold(p,a,j):
                c = cos(a)
                p[1] = [1.545,1.60,1.664,1.712,1.738][j]+[.085,.055,.026,.01,0][j]*max(0,c)-[.055,.02,0,0,0][j]*max(0,-c)
                return p
            self.rings([(0,.098,.126,0,.012,.7),(0,.106,.134,0,.010,.95),(0,.103,.129,0,.008,1.02),(0,.074,.094,0,.004,1.1),
                        (0,.022,.028,0,0,1.05)],20,look['band'],'head',.012,fold)
            for side,_ in SIDES:
                self.cord([(0,1.52,-.108),(.030*side,1.47,-.135),(.040*side,1.40,-.130)],[.022,.024,.006],look['band'],'head',5,.4)
        elif look['band']:
            self.zone = 'cloth'
            band = look['band']
            tilt = lambda p,a,j:p+np.array([0,.014*cos(a)+.006*sin(a),0])
            self.rings([(1.612,.097,.130,0,.020,.65),(1.622,.101,.134,0,.019,1),(1.662,.102,.132,0,.016,1),
                        (1.671,.092,.112,0,.015,.75)],20,band,'head',shape=tilt)
            if style=='cloth':
                # 유헌의 두건은 머리를 덮고 등으로 길게 늘어진다.
                self.rings([(1.655,.099,.128,0,.014,.9),(1.72,.086,.108,0,.006,1),(1.775,.055,.066,0,-.012,1.05),
                            (1.795,.018,.020,0,-.018,1)],16,band,'head',.02)
            else:
                self.oval((-.045,1.632,-.112),(.022,.018,.018),band,'head',7)
                self.cord([(-.046,1.632,-.112),(-.078,1.585,-.150),(-.070,1.505,-.158)],[.014,.024,.012],band,'head',5,.34)
                self.cord([(-.044,1.630,-.112),(-.050,1.575,-.150),(-.030,1.520,-.150)],[.012,.021,.010],band,'head',5,.34)
        if look['beard']:
            self.zone = 'hair'
            shade = tone if look['donor']=='damheo' else '2f2622'
            for s,_ in SIDES:
                self.cord([(0,1.524,.139),(.019*s,1.519,.139),(.034*s,1.499,.124)],[.002,.0048,.001],shade,'head',4)
            low = dict(short=1.462,goatee=1.440,long=1.392)[look['beard']]
            self.cord([(0,1.489,.119),(0,1.470,.115),(0,low,.106)],
                      [.022,.026 if look['beard']!='short' else .018,.006],shade,'head',9,.55)
        if style=='hat':
            self.zone = 'hair'
            self.oval((0,1.50,-.090),(.050,.045,.042),tone,'head',9)
            self.zone = 'brim'
            brim = lambda p,a,j:p+np.array([0,(-.020 if j<2 else 0)*cos(a)**2+.004*sin(5*a)*(j<2),0])
            self.rings([(1.628,.375,.375,0,.004,.93),(1.640,.372,.372,0,.004,1.02),(1.715,.262,.262,0,.002,1),(1.795,.150,.150,0,0,1),
                        (1.868,.058,.058,0,-.002,1.02),(1.892,.012,.012,0,-.002,1)],28,'ece7da','head',.006,brim,open_hem=True)
            self.rings([(1.632,.366,.366,0,.004,.30),(1.700,.250,.250,0,.002,.26),(1.700,.080,.100,0,.01,.16)],28,'b8ae98','head',0,
                       lambda p,a,j:brim(p,a,0) if j==0 else p,open_hem=True)
            self.zone = 'cloth'
            for s,_ in SIDES:
                self.cord([(.118*s,1.668,.03),(.088*s,1.55,.062),(.045*s,1.452,.108),(.006*s,1.430,.118)],.0055,'8e9da0','head',4)

    def torso(self):
        look,w = self.look,self.width
        self.zone = 'cloth'
        coat = look['coat']
        def trunk(p,j):
            f = ease((p[1]-1.02)/.17)
            return {'core':1-f,'chest':f}
        if look.get('skirt'):
            rows = [(1.06,.150*w,.118,0,.004,.55),(1.095,.170*w,.142,0,.004,.86),(1.17,.166*w,.142,0,.006,1),(1.255,.172*w,.146,0,.006,1.03),
                    (1.318,.166*w,.120,0,0,1.04),(1.362,.132*w,.094,0,-.004,1.06),(1.398,.090,.074,0,.002,1),(1.424,.066,.062,0,.008,.85)]
        else:
            rows = [(.90,.150*w,.116,0,0,.5),(.965,.156*w,.125,0,.002,.82),(1.06,.160*w,.128,0,.004,.95),(1.16,.172*w,.136,0,.005,1),
                    (1.250,.180*w,.139,0,.004,1.03),(1.306,.174*w,.121,0,-.002,1.04),(1.352,.136*w,.097,0,-.005,1.05),
                    (1.398,.094,.076,0,.001,1),(1.424,.066,.062,0,.008,.85)]
        self.rings(rows,22,coat,trunk,.012)
        # 흰 동정과 여민 깃. 왼 자락이 오른쪽을 덮는다.
        self.rings([(1.345,.082,.076,0,.030,.95),(1.395,.069,.062,0,.024,.96),(1.434,.061,.056,0,.020,.86)],14,look['under'],'chest')
        for s in (-1,1):
            lapel = [(0,1.438,-.060),(-.070*s,1.434,-.022),(-.079*s,1.408,.074),(-.050*s,1.352,.128),(-.004*s,1.282,.152)]
            if s==1: lapel += [(.066,1.196,.152),(.118*w,1.112,.118)] if not look.get('skirt') else [(.062,1.200,.150),(.098,1.128,.132)]
            self.cord(lapel,[.026,.028,.029,.030,.030]+[.029,.022][:len(lapel)-5],look['trim'],trunk_weight(lapel),6,.42)
            self.cord([(x*.86+.012*s,y+.010,z+.008) for x,y,z in lapel[:5]],[.012,.014,.015,.015,.006],look['under'],'chest',5,.5)
        if look['sash']:
            sash = look['sash']
            self.rings([(.932,.166*w,.137,0,.002,.7),(.948,.171*w,.142,0,.002,1),(.985,.169*w,.141,0,.002,.86),(1.018,.168*w,.139,0,.002,1),
                        (1.030,.160*w,.131,0,.002,.7)],20,sash,'core',.008)
            knot = V(.072*w,.975,.136)
            self.oval(knot,(.032,.027,.022),sash,'core',8)
            for dx,l in ((-.012,.20),(.026,.25)):
                pts = [knot+V(0,-.01,.010),knot+V(dx*.6,-.07,.030),knot+V(dx*1.4,-l,.036)]
                weights = [{'core':1},self.cloth.drape(.5,.90),self.cloth.drape(.5,max(self.cloth.hem,.975-l))]
                self.cord(pts,[.016,.024,.020],sash,lambda j:weights[j],5,.30)

    def cord(self,points,r,cloth,bone,n=5,flat=1):
        # 마디마다 다른 뼈를 줄 수 있게 넓혔다.
        first = len(self.vertices)
        super().cord(points,r,cloth,'hips',n,flat)
        for i in range(first,len(self.vertices)):
            j = (i-first)//n
            w = bone(j) if callable(bone) else bone
            self.vertices[i][2].clear()
            self.vertices[i][2].update({w:1} if isinstance(w,str) else w)

    def skirt(self):
        look,cloth = self.look,self.cloth
        self.zone = 'cloth'
        tone = look['lower'] if look.get('skirt') else look['coat']
        n = 32
        long = cloth.hem<.4
        ys = np.linspace(cloth.hem,self.top+.02,9 if long else 6)
        pleat = (.050 if look.get('skirt') else .026)
        first = len(self.vertices)
        base = color(tone)
        # 앞자락은 겹치고 끝이 아래로 갈라진다.
        lap = 0 if look.get('skirt') else 1
        for j,y in enumerate(ys):
            low = 1-(y-cloth.hem)/(self.top-cloth.hem)
            for i in range(n+lap):
                a = TAU*i/n+(.16 if lap else 0)
                k = 9 if look.get('skirt') else 6
                f = pleat*(.25+.75*low)*(cos(k*a+.6*sin(2*a))+.4*cos((2*k+1)*a+1.1))
                p = cloth.cone(a,y,.012*lap*(i==n)*low)
                p[[0,2]] *= 1+f
                if j==0: p[1] += .008*sin(5*a)
                shade = (.90+.10*(1-low))*(1+2.1*f)*(.80 if j==0 else 1)
                w = cloth.drape(a,y)
                if j==len(ys)-1: w = {'core':.6,'hips':.4}
                self.vertex(p,base*shade,w)
                if j and i<n:
                    o = first+j*(n+lap)
                    u,v = o+i,o+(i+1 if lap else (i+1)%n)
                    self.faces.extend([(u-n-lap,v-n-lap,u),(u,v-n-lap,v)])
        if lap:
            edge = [cloth.cone(.16,y,.020) for y in ys[:-1]]
            rows = list(ys[:-1])
            self.cord(edge,.010,look['trim'],lambda j:cloth.drape(.16,rows[j]),4,.5)
        if look.get('skirt'):
            # 치마 위로 내려온 저고리의 짧은 도련과 검은 고름.
            self.oval((.052,1.196,.150),(.026,.020,.016),look['trim'],'chest',7)
            for dx,l in ((.012,.30),(-.026,.24)):
                pts = [V(.052,1.192,.160),V(.052+dx*.6,1.10,.172),V(.052+dx*1.6,1.192-l,.186)]
                ws = [{'chest':1},{'core':1},cloth.drape(.25,1.192-l)]
                self.cord(pts,[.012,.019,.017],look['trim'],lambda j:ws[j],5,.28)

    def sleeve(self,side,s):
        look = self.look
        x = side*self.shoulder
        tone,kind = look['arm'],look['sleeve']
        self.zone = 'cloth'
        z = -.004
        def joint(p,j):
            y = p[1]
            if y>1.27:
                f = ease((y-1.27)/.09)*.74
                return {'chest':f,'arm'+s:1-f}
            f = ease((y-1.015)/.11)
            return {'fore'+s:1-f,'arm'+s:f}
        slope = lambda p,a,j:p
        full = dict(rolled=.92,cuff=1.,wide=1.10)[kind]
        top = [(1.190,.063*full,.077*full,x*.995,z,1),(1.255,.060*full,.077*full,x*.975,z,1.02),
               (1.302,.053*full,.069*full,x*.935,z,1.04),(1.338,.040,.054,x*.85,z,1.05),(1.368,.022,.036,x*.70,z,1)]
        if kind=='rolled':
            rows = [(.952,.060,.066,x,z,.66),(.965,.069,.076,x,z,.95),(1.02,.070,.080,x,z,.92),(1.068,.072,.084,x,z,1),
                    (1.12,.068,.080,x,z,.94)]+top
        elif kind=='cuff':
            rows = [(.858,.056,.062,x,z,.7),(.876,.068,.078,x,z,.95),(.95,.076,.092,x,z-.006,.92),(1.02,.078,.094,x,z-.006,.97),
                    (1.068,.077,.092,x,z-.002,1),(1.12,.072,.086,x,z,.94)]+top
        else:
            rows = [(.99,.070,.084,x,z,.8),(1.03,.077,.094,x,z,.95),(1.068,.078,.096,x,z,1),(1.12,.074,.090,x,z,.95)]+top
        self.rings(rows,13,tone,joint,.03,slope)
        # 굽힌 팔꿈치의 빈자리를 메운다.
        part,self.part = self.part,'fill'
        self.oval((x,1.07,z),(.056*full,.062,.062*full),tone,'arm'+s,9)
        self.part = part
        if kind=='rolled':
            self.rings([(.940,.052,.058,x,z,.7),(.948,.066,.073,x,z,.95),(.970,.074,.081,x,z,1.03),(.992,.072,.079,x,z,.94),
                        (1.000,.060,.066,x,z,.7)],13,look['under'],'fore'+s,.02)
        elif kind=='cuff':
            self.rings([(.848,.050,.056,x,z,.7),(.856,.062,.071,x,z,1),(.892,.067,.077,x,z,.96),(.902,.060,.068,x,z,.7)],
                       12,look['under'],'fore'+s)
        else:
            self.bag(side,s,tone)
        self.zone = 'skin'
        h = (.9+.1*self.hand)*(.86 if look['donor']=='sodan' else 1)*(1-.10*look.get('gaunt',0))
        h *= 1+.5*(self.hand-1)
        self.rings([(.800,.027*h,.034*h,x,z,.92),(.845,.028*h,.034*h,x,z,.96),(.905,.037*h,.041*h,x,z,1),(.965,.042*h,.046*h,x,z,.95),
                    (1.03,.043*h,.046*h,x,z,.8)],10,self.skin,
                   lambda p,j:{'fore'+s:.45,'hand'+s:.55} if j==0 else {'fore'+s:.85,'hand'+s:.15} if j==1 else {'fore'+s:1})

    def bag(self,side,s,tone):
        """넓은 소매. 팔을 내리면 접히고 들면 아래로 늘어진다."""
        x = side*self.shoulder
        pivot = V(x,.93,-.045)
        self.joint('bag'+s,'fore'+s,*pivot)
        n = 14
        rows = [(.795,.40,.048),(.83,.41,.054),(.90,.385,.058),(.98,.30,.062),(1.05,.17,.068),(1.085,.09,.066)]
        first = len(self.vertices)
        for j,(y,deep,wide) in enumerate(rows):
            for i in range(n):
                a = TAU*i/n
                q = .5-.5*cos(a)                       # 앞 0, 뒤 1
                z = .070-(deep+.070)*q
                narrow = wide*(1-.45*q)*(abs(sin(a))**.8)*np.sign(sin(a))
                f = ease((-z-.02)/.22)
                yy = y+.022*q*(j<2)
                self.vertex([x+narrow,yy,z],color(tone)*(.78 if j==0 else .92+.10*cos(3*a+j)),{'fore'+s:1-f,'bag'+s:f} if f>.004 else 'fore'+s)
                if j:
                    o = first+j*n
                    u,v = o+i,o+(i+1)%n
                    self.faces.extend([(u-n,v-n,u),(u,v-n,v)])
        self.cord([(x+(.050*(1-.45*(.5-.5*cos(a)))*sin(a)),.797+.022*(.5-.5*cos(a)),.070-.47*(.5-.5*cos(a))) for a in np.linspace(0,TAU,15)],
                  .007,self.look['under'],lambda j:(lambda f:{'fore'+s:1-f,'bag'+s:f} if f>.004 else 'fore'+s)(
                      ease((-(.070-.47*(.5-.5*cos(TAU*j/14)))-.02)/.22)),4)

    def palm(self,side,s):
        x,z,h = side*self.shoulder,-.004,self.hand*(.90 if self.look['donor']=='sodan' else 1)
        self.zone = 'skin'
        skin = self.skin
        y = lambda d:.815-d*h
        self.rings([(y(.088),.012*h,.036*h,x-side*.004,z+.002,.88),(y(.070),.0155*h,.041*h,x-side*.002,z+.002,1),(y(.038),.017*h,.039*h,x,z+.002,1),
                    (y(.012),.0205*h,.031*h,x,z,.96),(y(-.02),.024*h,.031*h,x,z,.94)],10,skin,
                   lambda p,j:{'hand'+s:.6,'fore'+s:.4} if j==4 else {'hand'+s:1})
        # 네 손가락은 한 마디로 접히고, 엄지는 손바닥 앞에 선다.
        for dz,l,r in ((.030,.066,.0098),(.0105,.075,.0102),(-.0095,.071,.0098),(-.0285,.056,.0088)):
            pts = [(x-side*.002*h,y(.074),z+dz*h),(x-side*.009*h,y(.074+l*.52),z+dz*1.06*h),(x-side*.026*h,y(.074+l),z+dz*1.02*h)]
            self.cord(pts,[r*h*1.06,r*h,r*h*.72],skin,'curl'+s,5)
        self.cord([(x-side*.004*h,y(.020),z+.028*h),(x-side*.014*h,y(.052),z+.050*h),(x-side*.024*h,y(.090),z+.050*h)],
                  [.0145*h,.0125*h,.0085*h],skin,'hand'+s,6)

    def trouser(self,side,s):
        look = self.look
        x = side*.096
        self.zone = 'cloth'
        tone = look['lower'] if not look.get('skirt') else 'cfc5b1'
        slim = .86 if look['hem']<.4 else 1.
        if side>0: self.oval((0,.875,-.006),(.142*self.width,.115,.122),tone,'hips',14)
        def bend(p,j):
            f = ease((p[1]-.41)/.14)
            return {'thigh'+s:f,'shin'+s:1-f}
        self.rings([(.215,.056,.060,x,-.002,.8),(.262,.078*slim,.084*slim,x,-.004,.92),(.330,.088*slim,.098*slim,x,-.008,1),(.42,.085*slim,.095*slim,x,-.004,.95),
                    (.48,.083*slim,.090*slim,x,0,.93),(.54,.086*slim,.093*slim,x,0,1),(.68,.093*slim,.104*slim,x,-.002,1),(.80,.090*slim,.104*slim,x,-.004,.85),
                    (.90,.060,.070,x*.9,0,.6)],12,tone,bend,.02)
        self.part = 'fill'
        self.oval((x,.48,.004),(.078*slim,.080*slim,.082*slim),tone,'thigh'+s,10)
        self.part = 'body'
        # 행전과 대님
        wrap = dict(black='1b1c1f',white='e9e4d8').get(look['shoe'],look.get('gaiter','a4967d'))
        self.rings([(.068,.040,.046,x,.002,.7),(.10,.043,.050,x,.002,.92),(.205,.058,.064,x,-.002,1),(.236,.063,.069,x,-.004,.92),(.246,.052,.057,x,-.004,.7)],
                   11,wrap,'shin'+s)
        for y in (.118,.214):
            r = .046+.075*(y-.10)/.7+(.010 if y>.2 else 0)
            self.rings([(y-.008,r,r*1.12,x,0,.7),(y,r+.006,r*1.12+.006,x,0,1),(y+.010,r,r*1.12,x,0,.7)],11,look['sash'] or look['trim'],'shin'+s)

    def shoe(self,side,s):
        kind = self.look['shoe']
        x = side*.096
        boot = 'boot'+s
        if kind=='one' and s=='R':
            self.zone = 'skin'
            self.rings([(.002,.034,.100,x,.050,.62),(.016,.042,.112,x,.052,.9),(.040,.040,.096,x,.044,1),(.072,.038,.060,x,.016,1),(.105,.036,.040,x,0,.95)],
                       11,self.skin,boot)
            for i in range(5):
                self.oval((x+side*(i-2)*.0155,.014,.158-.004*i-.003*i*i),(.0105-.0008*i,.012,.017),self.skin,boot,6)
            return
        sock = dict(black='17181a',white='efeae0').get(kind,'d9d0bd')
        sole = dict(black='101113',white='cfc6b0').get(kind,'9c8560')
        self.zone = 'cloth'
        self.rings([(.014,.046,.118,x,.050,.8),(.040,.050,.120,x,.050,1),(.066,.047,.098,x,.036,1),(.098,.044,.060,x,.010,.95),(.122,.043,.048,x,0,.85)],12,sock,boot)
        self.zone = 'straw' if kind!='black' else 'cloth'
        self.rings([(.0,.050,.130,x,.052,.45),(.010,.058,.138,x,.052,.8),(.026,.060,.140,x,.052,1.05),(.040,.054,.131,x,.052,.9)],14,sole,boot)
        if kind in ('straw','one'):
            for q in (-1,1):
                self.cord([(x+q*.056,.034,.128),(x+q*.030,.068,.104),(x-q*.010,.082,.066)],.0085,sole,boot,4)
                self.cord([(x+q*.056,.036,-.010),(x+q*.050,.082,-.026),(x,.096,-.052)],.0080,sole,boot,4)
            self.cord([(x-.052,.040,.050),(x-.030,.080,.056),(x+.030,.080,.056),(x+.052,.040,.050)],.0080,sole,boot,4)

    def dress_up(self):
        look,cloth,w = self.look,self.cloth,self.width
        for name in look['extra']: getattr(self,'wear_'+name)()

    def panel(self,span,top,low,tone,out,zone='cloth',shade=None,cols=11,rows=7):
        """앞치마나 덧자락. 옷자락과 같은 뼈를 쓴다."""
        first = len(self.vertices)
        self.zone = zone
        for j,y in enumerate(np.linspace(low,top,rows)):
            for i in range(cols):
                a = span*(2*i/(cols-1)-1)
                p = self.cloth.cone(a,min(y,self.top),out)
                p[1] = y+(.010*sin(4*a) if j==0 else 0)
                f = .012*cos(7*a)*(1-j/rows)
                p[[0,2]] *= 1+f
                w = self.cloth.drape(a,y) if y<self.top-.01 else {'core':1}
                self.vertex(p,color(tone)*(1+3*f)*(shade(a,y) if shade else 1),w)
                k = len(self.vertices)-1
                if i and j: self.faces.extend([(k-cols-1,k-cols,k-1),(k-1,k-cols,k)])

    def wear_apron(self):
        # 돌가루가 밑에서부터 앉은 앞치마.
        dust = lambda a,y:1+1.5*ease((.80-y)/.35)*(.75+.25*cos(5*a))
        self.panel(1.02,.955,.44,self.look['sash'],.020,shade=dust)

    def wear_bib(self):
        self.panel(.80,1.10,.36,'9c8b6d',.016)

    def wear_shawl(self):
        # 죽은 아내의 목도리. 어깨를 두르고 가슴 앞에서 한 번 묶었다.
        tone = self.look['shawl']
        self.zone = 'cloth'
        w = self.width
        def wrap(p,a,j):
            front = max(0,cos(a))
            p[1] += [-.075,-.045,0,0,0][j]*front+[-.055,-.03,0,0,0][j]*max(0,-cos(a))+.010*sin(4*a+j)
            return p
        def hold(p,j):
            f = .55*ease((abs(p[0])-.13)/.09)*ease((1.40-p[1])/.10)
            return {'chest':1-f,'arm'+('L' if p[0]>0 else 'R'):f}
        self.rings([(1.225,.262*w,.172,0,0,.72),(1.245,.270*w,.180,0,0,1),(1.325,.232*w,.160,0,-.002,.95),(1.395,.134*w,.112,0,0,1.06),(1.438,.082,.080,0,.008,.9)],
                   24,tone,hold,.028,wrap,open_hem=True)
        self.cord([(-.13,1.402,-.02),(-.110,1.390,.070),(-.040,1.318,.150),(.040,1.268,.172)],[.030,.034,.034,.022],tone,'chest',7,.6)
        self.cord([(.13,1.402,-.02),(.112,1.392,.070),(.060,1.330,.146),(.020,1.274,.172)],[.030,.034,.034,.022],tone,'chest',7,.6)
        self.oval((.030,1.262,.178),(.030,.026,.020),tone,'chest',8)
        for dx,l in ((-.040,.18),(.050,.22)):
            self.cord([(.030,1.255,.186),(.030+dx*.6,1.255-l*.5,.190),(.030+dx,1.255-l,.182)],[.018,.032,.026],tone,'chest',6,.30)

    def wear_strap(self):
        self.zone = 'cloth'
        self.cord([(-.02,1.02,-.135),(-.105,1.24,-.145),(-.112,1.375,-.085),(-.100,1.405,.010),(-.090,1.365,.098),(-.030,1.22,.150),(.070,1.06,.142),(.115,1.0,.118)],
                  .021,'9c8156',lambda j:'chest' if 0<j<6 else 'core',6,.42)
        self.oval((-.096,1.392,.052),(.030,.026,.028),'8d7348','chest',7)

    def wear_hatchet(self):
        # 허리 뒤에 꽂은 손도끼.
        self.zone = 'wood'
        self.cord([(-.03,.80,-.165),(-.10,1.02,-.170),(-.135,1.13,-.166)],[.013,.012,.013],'7a5634','core',6)
        self.zone = 'cloth'
        self.cord([(-.118,1.115,-.168),(-.165,1.125,-.170),(-.205,1.118,-.172)],[.018,.022,.034],'4d5052','core',6,.45)

    def tool(self,name,at):
        self.joint(name,'core',*at)
        return V(*at)

    def wear_mason(self):
        # 망치와 정. 쓰지 않을 때는 허리춤에 꽂는다.
        o = self.tool('tool',(-.196*self.width,.985,.020))
        self.part = 'tool'
        self.zone = 'wood'
        self.cord([o+V(0,-.16,0),o+V(0,.13,0)],[.0145,.0125],'8a6238','tool',7)
        self.zone = 'cloth'
        self.cord([o+V(0,.115,-.072),o+V(0,.118,-.040),o+V(0,.118,.040),o+V(0,.115,.072)],[.027,.032,.032,.027],'5a5d60','tool',8)
        o = self.tool('chisel',(.182*self.width,1.01,-.030))
        self.cord([o+V(0,-.13,0),o+V(0,-.10,0),o+V(0,.10,0),o+V(0,.105,0)],[.004,.0115,.0125,.016],'65696c','chisel',6)
        self.part = 'body'

    def wear_maul(self):
        # 등에 멘 떡메. 축을 맞출 때 두 손으로 내려친다.
        o = self.tool('tool',(.02,1.10,-.205))
        self.part = 'tool'
        self.zone = 'wood'
        self.cord([o+V(0,-.42,0),o+V(0,0,0),o+V(0,.40,0)],[.016,.0155,.017],'94703f','tool',7)
        self.cord([o+V(0,.40,-.135),o+V(0,.40,-.125),o+V(0,.40,.125),o+V(0,.40,.135)],[.060,.074,.074,.060],'86633b','tool',11)
        self.zone = 'cloth'
        for z in (-.088,.088):
            self.cord([o+V(.077*sin(a),.40+.077*cos(a),z) for a in np.linspace(0,TAU,12)],.008,'4a4c4e','tool',4)
        self.part = 'body'

    def wear_jeonrip(self):
        # 전립. 검은 모자에 짧은 붉은 술.
        self.zone = 'brim'
        brim = lambda p,a,j:p+np.array([0,(.014*cos(2*a) if j<2 else 0),0])
        self.rings([(1.645,.225,.235,0,.004,.80),(1.655,.223,.233,0,.004,1.3),(1.672,.122,.138,0,.004,1.1),(1.735,.104,.116,0,0,1),(1.785,.066,.074,0,0,1.1),(1.800,.012,.012,0,0,1.1)],18,'25221f','head',.004,brim)
        self.zone = 'cloth'
        self.cord([(.112*sin(a),1.684,.004+.128*cos(a)) for a in np.linspace(0,TAU,17)],.010,'6b2a20','head',4,.6)
        for i in range(5): self.cord([(0,1.798,0),(.03*sin(i*1.3),1.812,-.03),(.045*sin(i*1.3),1.765,-.095-.01*i),(.03*sin(i),1.71,-.135)],[.005,.010,.010,.002],'7a2a1e','head',4)
        for s,_ in SIDES: self.cord([(.105*s,1.662,.02),(.086*s,1.55,.060),(.040*s,1.452,.106),(.004*s,1.432,.116)],.0055,'5a2a22','head',4)

    def wear_plates(self):
        # 전복 위에 덧댄 가죽 조각 갑옷.
        self.zone = 'cloth'; w = self.width
        for k,(y,ww,d) in enumerate([(1.075,.176,.146),(1.145,.186,.152),(1.215,.196,.156),(1.285,.196,.148)]):
            for i in range(9):
                a = -1.10+2.20*i/8; bone = 'chest' if y>1.12 else 'core'; x,z = sin(a),cos(a)
                self.cord([(ww*w*x,y-.045,.004+d*z),(ww*w*x*1.02,y+.035,.004+d*z*1.01)],.030,'5a4030' if (i+k)%2 else '4b352a',bone,4,.28)
        for s,side in SIDES: self.cord([(s*.105*w,1.31,.125),(s*.120*w,1.41,.010),(s*.100*w,1.33,-.115)],.026,'3b2a22','chest',5,.4)

    def wear_sword(self):
        # 왼 허리의 환도. 칼은 뽑히고 집은 남는다.
        w = self.width; o = V(.205*w,.985,.045); d = unit(V(.05,-.42,-.90)); self.zone = 'wood'
        self.cord([o+d*.02,o+d*.30+V(.012,.012,0),o+d*.68+V(.018,.050,0)],[.020,.018,.012],'2c211c','core',6,.6)
        self.zone = 'cloth'; self.cord([o+V(-.04,.03,.02),o+d*.10],.010,'6b2a20','core',4)
        self.joint('tool','core',*o); self.part = 'tool'; b = -d
        self.zone = 'wood'; self.cord([o+b*.015,o+b*.17],.0145,'4a2a20','tool',6)
        self.zone = 'cloth'; self.cord([o+b*.008+V(-.03,0,0),o+b*.008+V(.03,0,0)],.013,'8a7142','tool',6,.5)
        self.cord([o+d*.01,o+d*.35+V(.006,.006,0),o+d*.60+V(.010,.022,0),o+d*.66+V(.010,.034,0)],[.014,.013,.011,.002],'8d949a','tool',4,.32)
        self.part = 'body'; self.edge = d

    def wear_pack(self):
        # 등짐. 자리에 만 이불과 솥 하나.
        self.zone = 'cloth'
        self.oval((0,1.14,-.255),(.185,.20,.125),'8d8266','chest',12); self.oval((.03,1.36,-.225),(.150,.075,.095),'6a7472','chest',10)
        for y in (1.06,1.22): self.cord([(.19*sin(a),y,-.255+.130*cos(a)) for a in np.linspace(0,TAU,13)],.010,'5b4b34','chest',4)
        for s,_ in SIDES: self.cord([(s*.10,1.02,-.16),(s*.155,1.10,.03),(s*.135,1.28,.135),(s*.105,1.41,.03),(s*.09,1.34,-.13)],.017,'5b4b34','chest',5,.5)

    def cut(self,clip,t):
        """칼을 뽑아 오른 어깨 위로 들고, 한 걸음 디뎌 내려 벤다."""
        up = ease(t) if clip=='Prepare' else 1-ease(t/.40) if clip=='Attack' else 0
        out = ease(t/.40) if clip=='Attack' else 1-ease(t/.7) if clip=='Recover' else 0
        f = Frame(self,(0,.872-.025*up-.050*out,-.030*up+.065*out)); s = self.look['stoop']
        f.set('core',s*.5-.05*up+.16*out,.18*up-.20*out); f.set('chest',s*.5-.06*up+.12*out,.22*up-.24*out); f.set('head',-.02,-.30*up+.32*out)
        f.leg('L',(.115,.08,.050+.140*out),(.16,0,1)); f.leg('R',(-.115,.08,-.060-.080*out),(-.20,0,1),toe=(-.35,0,1))
        x = self.shoulder; w = self.width; q = max(0,1-up-out)
        low,high,far = V(.150*w,1.02,.190),V(-(x+.085),1.500,.080),V(.060,1.020,.500)
        at = (low*q+high*up+far*out)/(q+up+out); tip = unit(self.edge*q+V(.10,.70,-.72)*up+V(.42,-.40,.86)*out)
        f.arm('R',at-tip*-.0,(-1,-.35,-.45),unit(V(.75,-.2,.6)*q+V(.30,.35,.85)*up+V(.75,-.15,.65)*out),unit(V(.1,-1,-.2)*q+V(.85,.1,-.4)*up+V(.1,-1,-.1)*out),1.45)
        f.chest('L',(.205*w,.985+.05*up,.130),(1,-.1,-.6),(-.6,-.6,.3),(-.4,-.2,-1),.9)
        r,hand = f.at('curlR'); palm = hand+r.apply(V(.030,-.016,0)*self.hand)
        base = np.c_[unit(np.cross(self.edge,V(0,0,1))),self.edge,np.cross(unit(np.cross(self.edge,V(0,0,1))),self.edge)]; side = unit(np.cross(tip,V(0,0,1)+V(0,.001,0)))
        aim = np.c_[side,tip,np.cross(side,tip)]; rot = Rotation.from_matrix(aim@base.T)
        if q<.999: f.props['tool'] = (rot,palm+tip*.085)
        return f

    def wear_cloth(self):
        # 오른손에 쥔 흰 수건.
        h = self.bones['curlR'][1]
        self.zone = 'cloth'
        self.part = 'armR'
        k = self.strands.add('curlR',h+V(.020,-.030,.004),.17,4,2)
        self.ribbon(k,[.026,.040,.030],'eee8db',.45,bunch=True)
        self.oval(h+V(.012,-.028,.004),(.030,.026,.036),'eee8db','curlR',8)
        self.part = 'body'

    def wear_palm(self):
        # 왼 손바닥의 먹글씨.
        x = self.shoulder
        self.zone = 'cloth'
        for i,(z,a,b) in enumerate([(.022,.030,.074),(.004,.026,.080),(-.015,.032,.070)]):
            self.cord([(x-.0175,.815-a,z-.004),(x-.0185,.815-(a+b)/2,z+.002),(x-.0160,.815-b,z-.005)],[.0022,.0034,.0018],'14131a','handL',4,.5)

    def wear_stone(self):
        # 바둑돌 하나.
        h = self.bones['curlR'][1]
        self.zone = 'cloth'
        self.part = 'armR'
        self.oval(h+V(.030,-.064,.020),(.0135,.0135,.0075),'121316','curlR',9)
        self.part = 'body'

    def ribbon(self,k,r,tone,flat,n=5,bunch=False):
        bone,at,length,segments,count = self.strands.rows[k]
        names = self.strands.names(k)
        for j,name in enumerate(names):
            self.joint(name,bone,*(at-V(0,length*(j+1)/count,0)))
        steps = count*2
        pts = [at-V(0,length*j/steps,0) for j in range(steps+1)]
        r = list(np.interp(np.linspace(0,1,steps+1),np.linspace(0,1,len(r)),r))
        def weight(j):
            f = j/2
            i = int(f)
            u = f-i
            chain = [bone]+names
            return {chain[i]:1} if u<.01 else {chain[i]:1-u,chain[i+1]:u}
        self.cord(pts,r,tone,weight,n,flat)

    def wear_cords(self):
        # 손가락마다 묶인 검은 줄. 끝마다 작은 쇳조각이 달렸다.
        for side,s in SIDES:
            self.part = 'arm'+s
            x = side*self.shoulder
            for i,(dz,l) in enumerate(((.030,.62),(.0105,.86),(-.0095,.74),(-.0285,.54))):
                h = self.hand
                at = V(x-side*.022*h,.815-(.074+.062)*h,-.004+dz*h)
                self.zone = 'cloth'
                k = self.strands.add('curl'+s,at,l,8,3)
                self.ribbon(k,[.0062,.0070,.0062,.0074],'0b0b0d',1.,4)
                tip = self.strands.names(k)[-1]
                self.oval(at-V(0,l+.012,0),(.013,.022,.010),'6c6a55' if i%2 else '57604f',tip,6)
                # 손가락 마디의 매듭
                self.oval(at+V(0,.012,0),(.0125*h,.0085,.0125*h),'0b0b0d','curl'+s,6)
        self.part = 'body'

    def wear_strips(self):
        look,w = self.look,self.width
        self.zone = 'cloth'
        for (x,z,l,c) in ((-.105*w,.118,.58,'cbc3b3'),(-.060*w,.140,.72,'b7ae9d'),(.128*w,.095,.66,'c4bbab'),(-.120*w,-.105,.62,'bab1a1'),(.100*w,-.120,.74,'c8c0b0')):
            k = self.strands.add('core',(x,.965,z*1.12),l,7,3)
            self.ribbon(k,[.012,.021,.024,.013],c,.24)
        for s,_ in SIDES:
            k = self.strands.add('head',(.040*s,1.650,-.128),.60+.08*s,6,3)
            self.ribbon(k,[.020,.030,.034,.012],look['band'],.26)
        self.oval((0,1.650,-.122),(.034,.024,.022),look['band'],'head',8)

    def wear_kasa(self):
        """왼 어깨에 걸친 해진 가사. 조각마다 물이 다르게 빠졌다."""
        cloth,w = self.cloth,self.width
        self.zone = 'kasa'
        tone = '82523f'
        n,m = 30,9
        first = len(self.vertices)
        trunk = [(.97,.158*w,.128,.002),(1.06,.163*w,.131,.004),(1.16,.175*w,.139,.005),(1.255,.185*w,.143,.004),(1.318,.186*w,.124,-.002),(1.375,.140*w,.100,-.005),(1.43,.084,.080,.004)]
        ty,tw,td,tz = np.array(trunk).T
        for j in range(m):
            for i in range(n+1):
                a = -2.45+TAU*i/n*1.02                 # 오른 옆구리에서 여민다
                left = .5+.5*sin(a-.12)
                top = 1.03+.385*left**.85
                low = .33+.10*(1-left)+.016*sin(3*a)
                y = low+(top-low)*j/(m-1)
                if y>cloth.top-.02:
                    wx,dz,z0 = (np.interp(y,ty,v) for v in (tw,td,tz))
                    out = .017+.004*cos(6*a)
                    p = V((wx+out)*sin(a),y,z0+(dz+out)*cos(a))
                    f = ease((y-1.02)/.17)
                    weight = {'core':1-f,'chest':f} if f>.004 else {'core':1}
                else:
                    p = cloth.cone(a,y,.021+.010*cos(6*a)*(cloth.top-y))
                    weight = cloth.drape(a,y)
                if i==n: p[[0,2]] *= 1.05
                self.vertex(p,color(tone)*(.72 if j==0 else .9+.1*cos(6*a)),weight,(.505+.42*i/n,.008+.235*(1-(y-.3)/1.15)))
                k = len(self.vertices)-1
                if i and j: self.faces.extend([(k-n-2,k-n-1,k-1),(k-1,k-n-1,k)])
        self.zone = 'cloth'
        for q in (0,1):
            self.cord([(.075,1.395-.012*q,-.092),(.118,1.425,-.040),(.128,1.432,.020),(.100,1.395,.092),(.060,1.330,.140)],[.034,.050,.052,.046,.032],
                      '7d4230' if q else '8b4a35','chest',7,.34)
        self.zone = 'wood'
        self.cord([(.060+.026*sin(a),1.300+.026*cos(a),.166) for a in np.linspace(0,TAU,11)],.0055,'b79a62','chest',5)

    # ------------------------------------------------ 마감
    def paint(self,jpeg):
        look = self.look
        face = np.asarray(Image.open(io.BytesIO(jpeg)).convert('RGB'),float)[:256,:256].copy()
        y,x = np.mgrid[:256,:256]
        dx = np.abs(x-128)
        spot = lambda cx,cy,w,h:np.exp(-((dx-cx)/w)**2-((y-cy)/h)**2)
        if look['donor']=='hwigyeom':
            # 휘겸의 뺨 상처는 지운다.
            mirror = face[:,::-1]
            keep = np.exp(-(((x-160)/15.)**4)-((y-116)/21.)**4)[:,:,None]
            face = face*(1-keep)+mirror*keep
        lum = face.mean(2)
        cheek = np.median(face[118:146,88:168].reshape(-1,3),0)
        shade = np.ones((256,256))
        gaunt = look.get('gaunt',0)
        shade -= gaunt*(.30*spot(39,132,11,24)+.22*spot(20,104,15,6)+.16*spot(60,80,14,22))
        old = 1 if look['donor']=='damheo' else look.get('aged',0)
        if look.get('aged'):
            # 센 눈썹, 꺼진 눈두덩, 입가와 눈가의 골.
            brow = np.clip((95-lum)/45,0,1)*spot(26,80,24,11)
            face = face*(1-brow[:,:,None])+np.array([172,164,154])*brow[:,:,None]
            for cx,cy,w,h,k in ((23,158,3.2,19,.26),(47,100,7,3,.20),(49,108,8,2.4,.16),(22,111,13,3.4,.26),(13,86,2.2,7,.16)):
                shade -= k*spot(cx,cy,w,h)
            face = face*.90+face.mean(2,keepdims=True)*.10
        shade -= (.10*old+.10*gaunt)*(np.cos(y*.62+.08*dx)>.55)*spot(0,56,36,15)
        shade -= .12*(look['donor']!='sodan')*spot(27,128,5,16)
        shade -= .20*(look['donor']=='sodan' and look.get('head',1)==1)*(spot(20,108,16,5)+.55*spot(25,140,4,13))
        face *= shade[:,:,None]
        stubble = look.get('stubble',0)*(spot(0,170,46,24)*.9+spot(48,140,20,26)*.4)
        if look['style']=='shaved': stubble = np.maximum(stubble,.34*np.clip((62+.12*dx-y)/14,0,1)+.30*np.clip((dx-74)/9,0,1)*(y<128))
        face = face*(1-stubble[:,:,None])+np.array([84,82,84])*stubble[:,:,None]
        if look['donor']=='sodan':
            # 분을 지우고 햇볕과 불빛에 그을린 살빛으로 맞춘다.
            mean = face[70:200,90:166].mean((0,1))
            face = face*(1-.35)+(face/mean*np.array([196,142,108]))*.35
            lips = spot(0,170,16,8)[:,:,None]
            face = face*(1-.45*lips)+np.array([166,104,86])*.45*lips
        face[226:] = 255
        face = np.clip(face,0,255)
        if look['donor']=='sodan': cheek = cheek*.65+cheek/cheek.mean()*165*.35
        tone = (cheek/255.)**2.2*np.array(look['skin'])
        self.skin = hexed(tone*.94)
        rng = np.random.default_rng(int(hashlib.sha256(self.kind.encode()).hexdigest()[:8],16))
        atlas = np.full((512,512,3),250.)
        atlas[:256,:256] = face
        soft = gaussian_filter(rng.normal(size=(128,256)),(7,7))
        plain = 1+.055*soft/soft.std()*.6
        atlas[:128,256:] = 246*np.clip(plain,.8,1.03)[:,:,None]
        fibre = gaussian_filter(rng.normal(size=(128,256)),(14,.9))
        coarse = gaussian_filter(rng.normal(size=(128,256)),(20,4))
        atlas[128:256,256:] = 232*np.clip(1+.10*fibre/fibre.std()+.06*coarse/coarse.std(),.55,1.09)[:,:,None]
        h,wide = 256,512
        raw = rng.normal(size=(h,wide))
        blot = gaussian_filter(raw,(26,22)); blot /= blot.std()
        crease = gaussian_filter(raw,(13,3.2)); crease /= crease.std()
        weave = gaussian_filter(raw,(.5,1.8))+gaussian_filter(rng.normal(size=(h,wide)),(1.8,.5)); weave /= weave.std()
        yy = np.arange(h)[:,None]/h
        # 자락 아래쪽일수록 흙과 재가 앉는다. v가 클수록 위다.
        dirt = np.clip((.17-yy)/.17,0,1)*(.55+.25*blot)
        wear = .925+.045*blot+.040*crease+.030*weave-.20*np.maximum(0,blot-1.55)
        cloth = 250*np.clip(wear,.5,1.05)[:,:,None]*np.ones(3)
        cloth = cloth*(1-.30*np.clip(dirt,0,1)[:,:,None])+np.array([150,128,100])*.30*np.clip(dirt,0,1)[:,:,None]
        atlas[256:] = cloth
        if 'kasa' in look['extra']:
            # 논배미처럼 이은 조각 천.
            k = 250*np.clip(.90+.05*gaussian_filter(rng.normal(size=(128,256)),(5,5))/.05*.35,.6,1.05)[:,:,None]*np.ones(3)
            edges = np.zeros((128,256))
            for c in range(8):
                x0,x1 = c*32,c*32+32
                cut = [0]+sorted(rng.choice(np.arange(18,112,6),3,replace=False))+[128]
                for a,b in zip(cut,cut[1:]):
                    k[a:b,x0:x1] *= rng.uniform(.62,1.04)*np.array([1,rng.uniform(.93,1.08),rng.uniform(.9,1.12)])
                    edges[a:a+3,x0:x1] = 1
                edges[:,x0:x0+3] = 1
            k *= (1-.45*gaussian_filter(edges,.7))[:,:,None]
            k *= .93+.05*weave[:128,:256,None]
            atlas[:128,256:480] = k[:,:224]                      # 오른쪽 끝 32칸은 살빛으로 남긴다
        self.atlas = np.clip(atlas,0,255).astype(np.uint8)
        buf = io.BytesIO()
        Image.fromarray(self.atlas).save(buf,'JPEG',quality=80,subsampling=2)
        self.texture = buf.getvalue()

    def finish(self):
        look = self.look
        p = np.array([v[0] for v in self.vertices])
        tri = np.array(self.faces)
        a,b,c = p[tri].transpose(1,0,2)
        normal = np.cross(b-a,c-a)
        area = np.linalg.norm(normal,axis=1)/2
        # 붙은 면끼리 생기는 그늘을 정점색에 남긴다. 팔은 따로 움직이므로 서로 가리지 않는다.
        rng = np.random.default_rng(7)
        parts = np.array(self.parts)
        shade = np.ones(len(p))
        norms = np.zeros_like(p)
        for i in range(3): np.add.at(norms,tri[:,i],normal)
        norms /= np.maximum(np.linalg.norm(norms,axis=1,keepdims=True),1e-9)
        for part in set(self.parts)-{'fill'}:
            faces = np.flatnonzero(parts[tri[:,0]]==part)
            ids = np.flatnonzero(parts==part)
            count = 9000
            pick = rng.choice(faces,count,p=area[faces]/area[faces].sum())
            u,v = rng.random((2,count))
            flip = u+v>1
            u[flip],v[flip] = 1-u[flip],1-v[flip]
            samples = a[pick]*(1-u-v)[:,None]+b[pick]*u[:,None]+c[pick]*v[:,None]
            each = area[faces].sum()/count
            tree = cKDTree(samples)
            for i,near in zip(ids,tree.query_ball_point(p[ids]+norms[ids]*.006,.13)):
                d = samples[near]-p[i]
                dist = np.linalg.norm(d,axis=1)
                face = np.maximum(0,(d@norms[i])/np.maximum(dist,1e-6)-.12)
                shade[i] = max(.0,1-min(1,(face*each/(pi*np.maximum(dist,.022)**2)).sum()))
        shade = .46+.54*shade
        shade[parts=='fill'] = .84
        dust = look.get('dust',.35)
        grey = color('a39a8a')
        for i,(q,c,_,uv) in enumerate(self.vertices):
            zone = self.zones[i]
            if zone!='face':
                c *= shade[i]
                if zone=='cloth' and self.parts[i]=='body' and look['shoe'] not in ('black','white'):
                    f = dust*ease((.46-q[1])/.46)*.55
                    c[:] = c*(1-f)+grey*f*shade[i]
            else: c *= .5+.5*shade[i]
            x,y,z = q
            if zone=='face': uv = (uv[0]*.5,uv[1]*.5)
            elif uv is None:
                if zone=='skin': uv = (.969 if 'kasa' in look['extra'] else .52+.46*(.5+.5*sin(3*x+2*z)),.01+.23*(.5+.5*sin(4*y)))
                elif zone=='brim':
                    a = atan2(x,z-.003)/TAU+.5
                    uv = (.51+.48*abs((a*5)%2-1),.262+.23*min(1,sqrt(x*x+z*z)/.38))
                elif zone in ('hair','straw','wood'): uv = (.75+.24*max(-1,min(1,(x*1.9+z*1.1)*1.2)),.262+.23*(.5+.5*sin(5.2*y)))
                else: uv = (min(.995,max(.005,.5+.82*x+.47*z)),.505+.485*min(1,max(0,y/1.80)))
            self.vertices[i] = (q,np.clip(c,0,1),self.vertices[i][2],uv)

    # ------------------------------------------------ 동작
    @property
    def stride(self):
        look = self.look
        return (.92 if look.get('stoop',0)>.17 else .98 if look['donor']=='sodan' else 1.14)*self.scale

    def clips(self):
        look = self.look
        c = dict(Idle=3.6,Walk=.89,Talk=3.2,Sit=4.2,Kneel=4.0,SitTalk=3.2,KneelTalk=3.2)
        if look.get('hammer'): c['Hammer'] = 4.2 if look['hammer']=='chisel' else 1.9
        if look.get('weep'): c['Weep'] = 4.4
        if look.get('bow'): c['Bow'] = 6.8
        if look.get('fighter'):
            c.pop('SitTalk')
            c.update(Prepare=.70,Attack=.44,Recover=.80)
        if look.get('strike'): c.update(Prepare=.50,Attack=.40,Recover=.70)
        c.update(Hurt=.68,Death=1.26)
        return c

    def rate(self,clip):
        """초당 키. 박자가 있는 동작만 촘촘히 남긴다."""
        return dict(Walk=36,Hammer=18,Weep=12,Attack=30,Prepare=20,Recover=18,Hurt=24,Death=28,Bow=6).get(clip,6)

    def base(self,clip,t,axis):
        root,rot = super().pose(clip,t,axis)
        core = rot['core'].as_euler('YXZ')
        f = Frame(self,root,rot)
        stoop = self.look['stoop']
        if clip!='Death':
            f.rot['core'] = Rotation.from_euler('YXZ',core*.6)*turn(stoop*.55)
            f.rot['chest'] = Rotation.from_euler('YXZ',core*.4)*turn(stoop*.45)
            f.rot['head'] = turn(-stoop*.55)*rot['head']
        return f

    def stand(self,t,bend=0,spread=.012,lead=0):
        look = self.look
        sway = sin(TAU*t)
        f = Frame(self,(.006*sway,.872-bend,-.004))
        s = look['stoop']
        breath = .012*sin(TAU*t*2-.6)
        f.set('core',s*.55+breath*.6,0,.010*sway)
        f.set('chest',s*.45+breath)
        f.set('head',-s*.55-breath*1.2,.05*sin(TAU*t+.9))
        for side,leg in SIDES:
            f.leg(leg,(side*(.096+spread),.08,side*lead),(side*.16,0,1))
        return f

    def hands(self,f,t,style):
        """서 있거나 걸을 때의 두 손. 가슴 좌표로 둔다."""
        b = .008*sin(TAU*t*2-.6)
        x = self.shoulder
        w = self.width
        if style=='hang':
            for side,s in SIDES:
                f.chest(s,(side*(x+.052),.838,.050+.010*side+.004*sin(TAU*t+side)),(side*.35,0,-1),(-side*.10,-1,.10),(-side,-.05,-.15),.50)
        elif style=='shy':
            for side,s in SIDES:
                f.chest(s,(side*.050,.925+b,.170),(side,-.2,-.5),(-side*.62,-.76,.12),(0,-.2,-1),.7)
        elif style=='belt':
            f.chest('L',(.150*w,.985+b,.150),(1,-.1,-.6),(-.8,-.55,.12),(0,-.1,-1),.95)
            f.chest('R',(-(x+.060),.842,.055),(-.35,0,-1),(.10,-1,.12),(1,-.05,-.15),.75)
        elif style=='clasp':
            f.chest('L',(.074,.985+b,.176),(1,-.35,-.45),(-.88,-.42,.16),(.05,-.35,-1),.55)
            f.chest('R',(-.078,.972+b,.192),(-1,-.35,-.45),(.86,-.46,.10),(0,-.3,-1),.60)
        elif style=='beads':
            f.chest('L',(.072,1.030+b,.186),(1,-.45,-.35),(-.70,.10,.55),(-.45,-.25,-1),.75)
            f.chest('R',(-.082,.985+b,.180),(-1,-.35,-.45),(.88,-.40,.12),(0,-.3,-1),.60)
        elif style=='sleeves':
            f.chest('L',(-.030,1.055+b,.178),(1,-.50,-.10),(-1,-.10,.05),(0,-.2,-1),.3)
            f.chest('R',(.030,1.035+b,.205),(-1,-.50,-.10),(1,-.10,.05),(0,-.2,-1),.3)
        elif style=='cords':
            for side,s in SIDES:
                lift = .020*sin(TAU*t+side*1.1)
                f.chest(s,(side*(x+.135),.985+lift+.050*(side<0),.205),(side*.8,-.15,-.8),(side*.30,-.80,.55),(-side*.35,-.55,-.62),.12+.05*sin(TAU*t*2+side))

    def seat(self,t,style):
        """땅에 앉은 하체. 골반이 뜨지 않게 살갗으로 바닥을 맞춘다."""
        breath = .012*sin(TAU*t*2-.5)
        f = Frame(self,(0,.128,0))
        cross = lambda s,side,ankle,lift=.0:f.leg(s,ankle,(side,.02+lift,.30),toe=(-side*.95,-.10,.28),sole=(side*.28,.30,-.9))
        if style in ('cross','stone'):
            f.set('hips',.02)
            cross('L',1,(-.085,.070,.300))
            cross('R',-1,(.085,.075,.205))
        elif style=='raise':
            f.set('hips',-.06,0,0)
            cross('L',1,(-.075,.070,.245))
            f.leg('R',(-.150,.082,.330),(-.22,1,.25),toe=(-.18,0,1))
        elif style=='hug':
            f.set('hips',-.16)
            for side,s in SIDES: f.leg(s,(side*.085,.082,.345),(side*.10,1,.22),toe=(side*.12,0,1))
        elif style=='mound':
            f.root[1] = .165
            f.set('hips',.02,-.10,.03)
            for side,s in SIDES:
                f.leg(s,(side*.045-.075,.060,-.060),(side*.30-.10,-.10,1),toe=(-.55,-.05,-1),sole=(-.2,-1,.2))
        f.ground()
        return f,breath

    def sit(self,t,style,talk=0):
        f,b = self.seat(t,style)
        s = self.look['stoop']
        nod = .02*sin(TAU*t)
        if style=='cross':
            f.set('core',.08+s*.5+b*.6); f.set('chest',.07+s*.6+b); f.set('head',.05-s*.35-b+nod,.05*sin(TAU*t+1))
            monk = self.look.get('bow')
            for side,h in SIDES:
                if monk:                                          # 선정인
                    f.arm(h,f.at('hips')[1]+V(side*.085,.055,.205+.012*side),(side,-.1,-.25),(-side*.95,-.05,.18),(0,1,.1),.25)
                else:
                    r,k = f.at('shin'+h)
                    f.arm(h,k+V(-side*.105,.120,-.040),(side*.9,.1,-.6),(side*.40,-.30,.86),(0,-1,.05),.30)
        elif style=='stone':
            f.set('core',.05+b*.5); f.set('chest',.05+b); f.set('head',.13-b,-.08)
            r,k = f.at('shinL')
            f.arm('L',k+V(-.110,.125,-.045),(.9,.1,-.6),(.40,-.30,.86),(0,-1,.05),.25)
            r,c = f.at('chest')
            lift = .012*sin(TAU*t-.7)
            f.arm('R',c+V(-.115,.030+lift,.290),(-.8,-.8,-.1),(.10,.52,.85),(.55,-.80,.25),.62)
        elif style=='raise':
            f.set('core',.16+s*.4+b*.6,-.05); f.set('chest',.12+s*.4+b,-.05); f.set('head',.06-s*.3-b+nod,.12+.05*sin(TAU*t+1))
            r,k = f.at('shinR')
            f.arm('R',k+V(.030,.045,.165),(-1,.05,-.15),(.20,-.86,.36),(.35,-.25,-.85),.40)
            r,k = f.at('shinL')
            f.arm('L',k+V(-.105,.122,-.045),(.9,.1,-.6),(.40,-.30,.86),(0,-1,.05),.35)
        elif style=='hug':
            f.set('core',.30+s*.4+b*.6); f.set('chest',.26+s*.3+b); f.set('head',.24-s*.3-b+nod)
            for side,h in SIDES:
                r,k = f.at('shin'+h)
                f.arm(h,k+V(-side*.010,-.105+.018*side,.118+.012*side),(side,.05,-.25),(-side*.97,-.12,.10),(0,-.1,-1),.55)
        elif style=='mound':
            f.set('core',.10+s*.5+b*.6); f.set('chest',.09+s*.4+b); f.set('head',.16-b+nod,.06*sin(TAU*t+1))
            o = f.at('hips')[1]
            f.arm('L',o+V(.072,.135,.250),(1,-.1,-.3),(-.90,-.25,.30),(.05,-.9,-.35),.45)
            f.arm('R',o+V(-.082,.150,.262),(-1,-.1,-.3),(.90,-.28,.22),(0,-.9,-.35),.50)
        if talk: self.gesture(f,t,talk)
        return f

    def heels(self,t,lean=0):
        """두 무릎을 꿇고 발꿈치에 앉은 하체."""
        f = Frame(self,(0,.205,0))
        f.set('hips',.05+lean)
        for side,s in SIDES:
            f.leg(s,(side*.080,.058,-.030),(side*.12,-.05,1),toe=(-side*.10,-.14,-1),sole=(0,-1,.14))
        return f.ground()

    def kneel(self,t,style,talk=0):
        f = self.heels(t)
        b = .012*sin(TAU*t*2-.5)
        s = self.look['stoop']
        nod = .018*sin(TAU*t)
        if style in ('thigh','lap','slack'):
            lean = dict(thigh=.16,lap=.13,slack=.34)[style]
            f.set('core',lean+s*.4+b*.6); f.set('chest',lean*.7+s*.4+b)
            f.set('head',dict(thigh=.16,lap=.18,slack=.46)[style]-s*.3-b+nod,.04*sin(TAU*t+1))
            for side,h in SIDES:
                r,hip = f.at('thigh'+h)
                knee = f.at('shin'+h)[1]
                if style=='slack':
                    f.arm(h,V(side*(self.shoulder+.115),.090+.004*sin(TAU*t+side),.215),(side*.5,.2,-1),(side*.12,-.25,.96),(-side*.25,-.96,-.2),.20)
                else:
                    on = hip*(.42 if style=='thigh' else .52)+knee*(.58 if style=='thigh' else .48)
                    if style=='thigh': f.arm(h,on+V(side*.012,.128,-.030),(side*.9,.10,-.6),(-side*.28,-.28,.92),(0,-1,-.1),.28)
                    else: f.arm(h,V(side*.078,on[1]+.130,on[2]+.010+.010*side),(side,-.1,-.4),(-side*.90,-.30,.28),(0,-1,-.2),.45)
        else:                                                      # 합장
            f.set('core',.10+s*.4+b*.6); f.set('chest',.08+s*.4+b); f.set('head',.22-s*.3-b+nod)
            self.palms(f,b)
        if talk: self.gesture(f,t,talk)
        return f

    def palms(self,f,b=0,up=0):
        for side,h in SIDES:
            f.chest(h,(side*.026,1.125+up+b*.5,.205),(side,-.75,-.10),(0,.96,.28),(-side,0,.02),.03)

    def gesture(self,f,t,amount):
        """말하는 동안 오른손이 말을 따른다."""
        beat = .5-.5*cos(TAU*t)
        roll = sin(TAU*t*2)
        r = f.rot
        r['chest'] = r['chest']*turn(.03*roll,-.07*beat)
        r['head'] = r['head']*turn(.05*sin(TAU*t*3)-.10*beat,.09*sin(TAU*t))
        fingers,palm = (.12,.30,.95),(.35,.90,.12)
        f.chest('R',(-(self.shoulder-.010),1.030+.075*beat+.018*roll,.235+.045*beat),(-.7,-.8,-.4),fingers,palm,.30-.12*beat)

    def talk(self,t):
        f = self.stand(t)
        self.hands(f,t,self.look['rest'])
        if self.look['rest']=='cords':
            f.set('head',.03+.03*sin(TAU*t*3),.08*sin(TAU*t))
            f.chest('R',(-(self.shoulder+.040),1.18+.04*sin(TAU*t),.270),(-.8,-.6,-.4),(.05,.62,.70),(.45,.50,-.6),.22)
        elif self.look['rest']=='sleeves':
            f.set('head',.02*sin(TAU*t*3),.07*sin(TAU*t))
        else:
            self.gesture(f,t,1)
            if 'palm' in self.look['extra']:
                # 먹글씨가 있는 손바닥을 앞으로 내보인다.
                b = .5-.5*cos(TAU*t)
                f.chest('L',(.150,1.115+.03*b,.270),(.8,-.8,-.2),(-.05,.88,.45),(-.15,.42,1),.10)
        return f

    def weep(self,t,style):
        sob = sum(np.exp(-((t-c)/.022)**2) for c in (.10,.22,.34,.58,.70,.82))
        heave = .5-.5*cos(TAU*t*2)
        f = self.heels(t,.06 if style=='cloth' else .16)
        s = self.look['stoop']
        if style=='cloth':
            f.set('core',.34+.035*heave+.05*sob); f.set('chest',.36+.03*heave+.045*sob); f.set('head',.40+.05*sob,.10)
            r,h = f.at('head')
            put = lambda q:h+r.apply(V(*q))
            f.arm('R',put((-.045,-.030,.192)),(-.75,-.75,.10),r.apply([.42,.82,-.30]),r.apply([.15,.10,-1]),.50)
            f.arm('L',put((.062,-.060,.185)),(.75,-.75,.10),r.apply([-.62,.70,-.25]),r.apply([-.15,.10,-1]),.60)
        else:
            f.set('core',.50+.03*heave+.045*sob); f.set('chest',.40+.03*heave+.04*sob); f.set('head',.34+.05*sob,-.12)
            f.arm('L',V(.185,.105,.520),(.7,.35,-.5),(-.25,-.55,.80),(-.45,-.80,-.3),1.55)
            r,h = f.at('head')
            f.arm('R',h+r.apply([-.060,.030,.182]),(-.85,-.55,.10),r.apply([.96,.22,-.10]),r.apply([0,.1,-1]),.70)
        return f

    def bow(self,t):
        down = ease((t-.14)/.24)*(1-ease((t-.62)/.27))
        f = Frame(self,(0,.872-.012*down,-.115*down))
        s = self.look['stoop']
        f.set('core',s*.45+.56*down); f.set('chest',s*.45+.30*down); f.set('head',-s*.4+.10+.26*down)
        for side,leg in SIDES: f.leg(leg,(side*.074,.08,0),(side*.05,0,1),toe=(side*.10,0,1))
        self.palms(f,.008*sin(TAU*t*3)*(1-down),.03*down)
        return f

    def hammer(self,t,style):
        look = self.look
        s = look['stoop']
        if style=='chisel':
            # 세 번 치고 정을 고쳐 댄다.
            clock = t*4.2
            swing = 0
            for hit in (.95,1.85,2.75):
                rise,fall = ease((clock-hit+.62)/.44),ease((clock-hit+.13)/.13)
                swing = max(swing,rise*(1-fall))
                swing -= .10*np.exp(-((clock-hit-.10)/.07)**2)
            shift = ease((clock-3.05)/.35)*(1-ease((clock-3.75)/.35))
            jolt = sum(np.exp(-((clock-h-.03)/.05)**2) for h in (.95,1.85,2.75))
            f = Frame(self,(.010,.800+.008*swing,-.045))
            f.set('hips',.06)
            f.set('core',.30+s*.2-.05*swing+.02*jolt,.10+.16*swing); f.set('chest',.20+s*.2-.06*swing,.10*swing)
            f.set('head',.16-.04*swing+.10*shift,-.14*swing+.06)
            f.leg('L',(.150,.08,.165),(.25,0,1)); f.leg('R',(-.150,.08,-.120),(-.25,0,1),toe=(-.45,0,1))
            aim = V(.030,.800+.030*shift,.505-.020*shift)         # 정이 닿는 자리
            lean = unit(V(-.10,1,-.42))
            grip = aim+lean*.115
            f.arm('L',grip+V(.085,.018,-.052),(1,-.35,-.35),(-.80,-.16,.55),(-.55,-.35,-.75),1.45)
            head = aim+lean*.245
            up = head+V(-.200,.460,-.330)
            at = head*(1-swing)+up*swing+V(-.10,.02,-.05)*shift
            tilt = unit(V(.02,.12,1)*(1-swing)+V(-.05,1.,-.05)*swing)     # 자루가 뻗는 쪽
            strike = unit(V(.05,-1,.35)*(1-swing)+V(.10,.15,1)*swing)
            handle = Rotation.from_matrix(np.c_[unit(np.cross(tilt,strike)),tilt,np.cross(unit(np.cross(tilt,strike)),tilt)])
            hold = at-tilt*.215                                             # 쥔 자리
            f.arm('R',hold+V(-.050,.028,-.075),(-1,-.30,-.55),unit(V(.55,-.25,.55)*(1-swing)+V(.55,.10,.80)*swing),(.55,-.65,-.35),1.55)
            r,hand = f.at('curlR')
            palm = hand+r.apply(V(.030,-.016,0)*self.hand)
            f.props['tool'] = (handle,palm+tilt*(.215-.118))
            r,hand = f.at('curlL')
            f.props['chisel'] = (basis(lean,(0,0,1)),aim+lean*.130)
            return f
        # 떡메. 어깨 뒤로 넘겼다가 온몸으로 내려친다.
        rise = ease(t/.46)
        fall = ease((t-.55)/.125)
        q = rise*(1-fall)
        rest = ease((t-.80)/.20)
        jolt = np.exp(-((t-.700)/.035)**2)
        f = Frame(self,(0,.830-.040*(1-q)+.030*q,-.050-.035*q))
        f.set('hips',.05)
        f.set('core',.34-.46*q+.04*jolt,-.10*q); f.set('chest',.24-.26*q,-.22*q); f.set('head',.10+.10*q,.14*q)
        f.leg('L',(.165,.08,.190),(.25,0,1)); f.leg('R',(-.180,.08,-.130),(-.25,0,1),toe=(-.5,0,1))
        low,high = V(0,.755,.420),V(-.150,1.560,.030)
        mid = low*(1-q)+high*q+V(0,.02,.16)*sin(pi*min(1,q))
        tilt = unit(V(0,-.42,1)*(1-q)+V(.10,.40,-1)*q+V(0,1.1,0)*sin(pi*q)*.9)
        side = unit(np.cross(tilt,V(1,0,0)))
        handle = Rotation.from_matrix(np.c_[np.cross(tilt,side),tilt,side])
        f.props['tool'] = (handle,mid+tilt*.150)
        for sd,h,back in ((1,'L',-.215),(-1,'R',.035)):
            at = mid+tilt*back
            f.arm(h,at-tilt*.012+V(sd*.055,0,0)+side*.070*(1 if side[1]>0 else -1),(sd,-.35,-.5),unit(V(-sd*.9,0,0)-side*.42*(1 if side[1]>0 else -1)),unit(-side*(1 if side[1]>0 else -1)-V(sd*.25,0,0)),1.55)
        return f

    def ritual(self,clip,t):
        """줄을 걷어 올리고, 던지고, 거둔다."""
        if clip=='Prepare': up,out = ease(t),0
        elif clip=='Attack': up,out = 1-ease(t/.42),ease(t/.42)
        else: up,out = 0,1-ease(t/.85)
        f = Frame(self,(0,.872-.030*up-.055*out,-.030*up+.060*out))
        f.set('core',.02-.16*up+.22*out); f.set('chest',.02-.18*up+.16*out); f.set('head',-.02+.10*up-.14*out)
        f.leg('L',(.110+.01*up,.08,.040+.150*out),(.16,0,1)); f.leg('R',(-.112,.08,-.050-.090*out),(-.18,0,1),toe=(-.35,0,1))
        x = self.shoulder
        for side,s in SIDES:
            low = V(side*(x+.135),.985+.050*(side<0),.205)
            high = V(side*(x+.255),1.590+.04*side,.115)
            far = V(side*.120,1.235-.050*side,.560)
            at = low*(1-up-out)+high*up+far*out if up+out<=1 else (high*up+far*out)/(up+out)
            fingers = unit(V(side*.30,-.80,.55)*(1-up-out)+V(side*.10,.95,-.15)*up+V(-side*.05,.16,1)*out)
            palm = unit(V(-side*.35,-.55,-.62)*(1-up-out)+V(-side*.15,.15,1)*up+V(-side*.20,-1,.15)*out)
            f.chest(s,at,(side*.8,-.45,-.7),fingers,palm,.12+.45*up*(1-out)-.05*out)
        return f

    def pose(self,clip,t,axis):
        look = self.look
        if clip=='Idle':
            f = self.stand(t)
            self.hands(f,t,look['rest'])
        elif clip=='Walk':
            f = self.base(clip,t,axis)
            if look['rest'] in ('clasp','beads','sleeves','shy'):
                if look['rest']!='shy': self.hands(f,t,look['rest'])
            elif look['rest']=='cords': self.hands(f,t,'cords')
        elif clip=='Talk': f = self.talk(t)
        elif clip in ('Hurt','Death'):
            f = self.base(clip,t,axis)
        elif clip.startswith('Sit'): f = self.sit(t,look['sit'],clip=='SitTalk')
        elif clip.startswith('Kneel'): f = self.kneel(t,look['kneel'],clip=='KneelTalk')
        elif clip=='Weep': f = self.weep(t,look['weep'])
        elif clip=='Bow': f = self.bow(t)
        elif clip=='Hammer': f = self.hammer(t,look['hammer'])
        elif look.get('strike'): f = self.cut(clip,t)
        else: f = self.ritual(clip,t)
        for side,s in SIDES:
            if clip in ('Walk','Hurt','Death') and 'curl'+s in f.rot:
                f.rot['curl'+s] = turn(0,0,-side*.45)
        return f

    # ------------------------------------------------ 굽기
    def colliders(self,f):
        rows = []
        hips,root = f.at('hips')
        w = self.width
        rows.append((root+hips.apply([-.055*w,.0,0]),root+hips.apply([.055*w,.0,0]),.108))
        rows.append((root+hips.apply([-.045*w,.10,0]),root+hips.apply([.045*w,.10,0]),.105))
        for side,s in SIDES:
            thigh,shin,boot = (f.at(b+s) for b in ('thigh','shin','boot'))
            rows.append((thigh[1],shin[1],.106))
            rows.append((shin[1],shin[1]+V(0,.001,0),.118))
            rows.append((shin[1],boot[1],.078))
            rows.append((boot[1]+boot[0].apply([0,-.03,-.03]),boot[1]+boot[0].apply([0,-.045,.13]),.045))
        a,b,r = zip(*rows)
        return np.array(a),np.array(b),np.array(r)

    def secondary(self,clip,frames,seconds):
        """옷자락, 소매, 끈의 뼈를 굽는다. 반환: 키마다 {뼈:(전역 회전, 전역 자리)}."""
        loop = clip not in ('Hurt','Death','Prepare','Attack','Recover')
        cloth = self.cloth
        start = self.starting(clip)
        chain = [start,start]+frames
        def pins(f):
            r,p = f.at('hips')
            return p+r.apply(cloth.rest[0]-self.bones['hips'][1])
        pin = np.array([pins(f) for f in chain])
        caps = [self.colliders(f) for f in chain]
        ca,cb,cr = (np.array([c[i] for c in caps]) for i in range(3))
        tie = [[f.at(bone)[1]+f.at(bone)[0].apply(at-self.bones[bone][1]) for bone,at,*_ in self.strands.rows] for f in chain]
        tie = np.array(tie).reshape(len(chain),-1,3)
        body = np.array([[f.at('hips')[1],f.at('chest')[1]] for f in chain])
        step = seconds/(len(frames)-1)
        path = [(0,1,.5),(1,2,.9 if start is not frames[0] else .3)]
        if loop:
            path.append((2,2,.7))
            cycles = 2 if seconds<2.5 else 1
            cycle = [(i+2,i+3,step) for i in range(len(frames)-1)]
        else:
            cycles,cycle = 0,[(i+2,i+3,step) for i in range(len(frames)-1)]
        # 천의 상태
        r,p = start.at('hips')
        grid = p+r.apply((cloth.rest-self.bones['hips'][1]).reshape(-1,3)).reshape(cloth.rest.shape)
        prev = grid.reshape(-1,3).copy()
        cords = [tie[0,k]-np.linspace(0,1,row[3]+1)[:,None]*V(0,row[2],0) for k,row in enumerate(self.strands.rows)]
        before = [c.copy() for c in cords]
        out = []
        def advance(i,j,span):
            nonlocal grid,prev
            n = max(1,round(span*60))
            u = (np.arange(n)+1)/n
            mix = lambda arr:[arr[i]*(1-q)+arr[j]*q for q in u]
            pp,aa,bb,tt,yy = mix(pin),mix(ca),mix(cb),mix(tie),mix(body)
            grid,prev = cloth.solve(grid,pp,[(a,b,cr[i]) for a,b in zip(aa,bb)],7,prev)
            for q in range(n):
                for k,row in enumerate(self.strands.rows):
                    self.pull(cords,before,k,tt[q][k],row,aa[q],bb[q],cr[i],yy[q],clip)
        for part in path[:-1] if loop else path: advance(*part)
        if loop:
            for k,row in enumerate(self.strands.rows):
                at = tie[2,k]
                if row[0].startswith('curl') and row[2]>.4 and at[1]<.45:
                    side = 1 if row[0].endswith('L') else -1
                    way = side*(.25+.34*(k%4))-.10*side
                    for j in range(1,len(cords[k])):
                        d = max(0,row[2]*j/row[3]-at[1]*.7)
                        cords[k][j] = at*V(1,0,1)+V(sin(way+.5*d*side)*d,max(.012,at[1]*(1-j*.6)),cos(way+.5*d*side)*d)
                    before[k] = cords[k].copy()
            advance(*path[-1])
        for _ in range(cycles):
            for part in cycle: advance(*part)
        first = (grid.copy(),[c.copy() for c in cords])
        out.append(first)
        for part in cycle:
            advance(*part)
            out.append((grid.copy(),[c.copy() for c in cords]))
        if loop:
            # 한 바퀴 돌아온 천의 차이를 고르게 나눠 이음매를 없앤다.
            n = len(out)-1
            dg = out[-1][0]-out[0][0]
            dc = [a-b for a,b in zip(out[-1][1],out[0][1])]
            out = [(g-dg*(i/n),[c-d*(i/n) for c,d in zip(cs,dc)]) for i,(g,cs) in enumerate(out)]
        rest = cloth.frame(cloth.rest)
        keys = []
        for f,(g,cs) in zip(frames,out):
            row = {}
            now = cloth.frame(g)
            for j,level in enumerate(cloth.rows):
                for c in range(8):
                    m = now[level,c*2]@rest[level,c*2].T
                    row[f'hem{j}{c}'] = (Rotation.from_matrix(m),g[level,c*2])
            for k,line in enumerate(cs):
                names = self.strands.names(k)
                every = self.strands.rows[k][3]/len(names)
                for j,name in enumerate(names):
                    x = (j+1)*every
                    lo = min(len(line)-2,int(x))
                    at = line[lo]+(line[lo+1]-line[lo])*(x-lo)
                    tangent = line[min(len(line)-1,int(round(x+1)))]-line[max(0,int(round(x-1)))]
                    ref = f.at(self.strands.rows[k][0])[0].apply([0,0,1]) if self.strands.rows[k][0]!='head' else V(0,0,1)
                    y = -unit(tangent)
                    if abs(y@unit(ref))>.94: ref = f.at('hips')[0].apply([0,1,0])
                    row[name] = (basis(y,ref),at)
            for side,s in SIDES:
                if 'bag'+s in self.bones:
                    r,p = f.at('fore'+s)
                    at = p+r.apply(self.bones['bag'+s][1]-self.bones['fore'+s][1])
                    hang = r.apply([0,0,-1])
                    down,most = unit(V(side*.10,-1,-.06)),1.45
                    room = (at[1]-.035)/.36
                    if room<1:
                        # 바닥에 닿은 소매는 팔 옆으로 눕는다.
                        flat = np.cross(r.apply([0,-1,0]),V(0,1,0))
                        away = at-f.at('chest')[1]
                        flat = flat*(1 if flat@hang+.6*(flat@away)>=0 else -1)*V(1,0,1)
                        if np.linalg.norm(flat)>.05:
                            drop = max(-.1,room)
                            down,most = unit(unit(flat)*sqrt(1-drop*drop)-V(0,drop,0)),2.6
                    ang = acos(max(-1,min(1,hang@down)))
                    axis = np.cross(hang,down)
                    if np.linalg.norm(axis)<1e-4: axis = r.apply([1,0,0])
                    row['bag'+s] = (Rotation.from_rotvec(unit(axis)*min(ang,most))*r,at)
            keys.append(row)
        return keys

    def pull(self,cords,before,k,anchor,row,a,b,r,body,clip):
        p,prev = cords[k],before[k]
        v = (p-prev)*(.90 if row[0].startswith('curl') else .93)
        before[k] = p.copy()
        p += v
        p[:,1] -= 9.8/3600
        rest = row[2]/row[3]
        if clip=='Attack' and row[0].startswith('curl'):
            fan = V((.16 if row[0].endswith('L') else -.16)+.11*(k%4-1.5),.04*(k%3-1),1)
            p[1:] += (anchor+unit(fan)*rest*np.arange(1,len(p))[:,None]-p[1:])*.13
        for _ in range(10):
            p[0] = anchor
            for o in (0,1):
                i = np.arange(o,len(p)-1,2)
                d = p[i+1]-p[i]
                length = np.maximum(np.linalg.norm(d,axis=1),1e-6)
                move = d*((length-rest)/length)[:,None]
                fixed = (i==0)[:,None]
                p[i] += np.where(fixed,0,.5)*move
                p[i+1] -= np.where(fixed,1,.5)*move
            d = p[2:]-p[:-2]
            length = np.maximum(np.linalg.norm(d,axis=1),1e-6)
            fold = d*(np.minimum(0,length-1.93*rest)/length)[:,None]*.22
            p[2:] -= fold
            p[1:-2] += fold[1:]
            collide(p[1:],np.vstack([a,body[:1]]),np.vstack([b,body[1:]]),np.append(r+(.055 if self.cloth.hem<.4 else .02),.135))
        low = p[:,1]<.012
        p[low,1] = .012
        p[low] = p[low]*[.5,1,.5]+before[k][low]*[.5,0,.5]

    def starting(self,clip):
        if clip in ('Hurt','Death','Prepare'): return self.first
        if clip=='Attack': return self.wound
        if clip=='Recover': return self.spent
        return self.first

    def bake(self,axis):
        g = GLB()
        g.doc['asset']['generator'] = 'HONRO Act 2'
        order = list(self.bones)
        pos,col,skin,uv = zip(*self.vertices)
        self.positions = p = np.array(pos)
        tri = np.array(self.faces)
        a,b,c = p[tri].transpose(1,0,2)
        normal = np.cross(b-a,c-a)
        norms = np.zeros_like(p)
        for i in range(3): np.add.at(norms,tri[:,i],normal)
        norms /= np.maximum(np.linalg.norm(norms,axis=1,keepdims=True),1e-9)
        joints = np.zeros((len(p),4),np.uint8)
        weights = np.zeros((len(p),4))
        for i,w in enumerate(skin):
            assert len(w)<=4,(self.kind,w)
            for j,(bone,amount) in enumerate(sorted(w.items(),key=lambda q:-q[1])):
                joints[i,j],weights[i,j] = order.index(bone),amount
        byte = lambda v:np.rint(np.clip(v,0,1)*255).astype(np.uint8)
        packed = byte(weights/weights.sum(1,keepdims=True))
        packed[:,0] = 255-packed[:,1:].sum(1)
        loose = tuple(['hem','cord','bag','tool','chisel'])
        rigid = [i for i,n in enumerate(order) if not n.startswith(loose)]
        share = np.where(np.isin(joints,rigid),packed,0).sum(1)
        self.solid = np.flatnonzero(share>250)
        self.flesh = {}
        for i in rigid:
            idx,j = np.where((joints==i)&(packed>0))
            if len(idx): self.flesh[order[i]] = (idx,packed[idx,j]/255.)
        attrs = dict(POSITION=g.data(p*self.scale),NORMAL=g.data(norms),TEXCOORD_0=g.data(np.array(uv,np.float32)),
                     COLOR_0=g.data(np.c_[byte(col),np.full(len(p),255,np.uint8)],True),JOINTS_0=g.data(joints),WEIGHTS_0=g.data(packed,True))
        inverse,nodes = [],[]
        for i,(name,(parent,v)) in enumerate(self.bones.items()):
            m = np.eye(4)
            m[:3,3] = -v*self.scale
            inverse.append(m.T.flatten())
            nodes.append(dict(name=name,translation=list((v-self.bones[parent][1] if parent else v)*self.scale)))
            if parent: nodes[order.index(parent)].setdefault('children',[]).append(i)
        nodes.append(dict(name=self.kind+'_skin',mesh=0,skin=0))
        g.doc.update(nodes=nodes,scenes=[dict(nodes=[0,len(order)])],scene=0,
            skins=[dict(joints=list(range(len(order))),skeleton=0,inverseBindMatrices=g.data(inverse))],
            images=[dict(bufferView=g.view(self.texture),mimeType='image/jpeg')],textures=[dict(source=0)],
            materials=[dict(name='Cotton and skin',doubleSided=True,pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.93,baseColorTexture=dict(index=0)))],
            meshes=[dict(primitives=[dict(attributes=attrs,indices=g.data(tri.flatten().astype(np.uint16)),material=0)])])
        self.first = self.pose('Idle',0,axis).ground()
        if self.look.get('fighter') or self.look.get('strike'):
            self.wound = self.pose('Prepare',1,axis).ground()
            self.spent = self.pose('Attack',1,axis).ground()
        for clip,seconds in self.clips().items():
            n = max(8,round(seconds*self.rate(clip)))
            phases = np.linspace(0,1,n+1)
            frames = [self.pose(clip,t,axis) for t in phases]
            for f in frames: f.ground()
            keys = self.secondary(clip,frames,seconds)
            self.write(g,order,clip,phases*seconds,frames,keys)
        return g.bytes()

    def stow(self,f,clip,t):
        """쓰지 않는 연장의 자리."""
        spots = {}
        if 'tool' not in self.bones: return spots
        r,p = f.at('core')
        base = self.bones['core'][1]
        maul = self.look.get('hammer')=='maul'
        if self.look.get('strike'): return {'tool':(r,p+r.apply(self.bones['tool'][1]-base))}
        put = lambda q,rot:(r*rot,p+r.apply(V(*q)-base))
        # 머리는 옆으로, 자루 끝은 바닥에 닿게 눕힌다.
        ground = lambda x,z,yaw:(turn(pi/2-.084,yaw,0)*turn(0,pi/2,0),V(x,.052,z))
        down = clip.startswith(('Sit','Kneel','Weep'))
        if maul:
            spots['tool'] = ground(-.54,.10,.25) if down else put((.015,1.115,-.215),turn(0,0,.52))
            if clip=='Death':
                q = ease((t-.10)/.55)
                fall = ground(-.60,-.05,.5)
                spots['tool'] = (Slerp([0,1],Rotation.concatenate([spots['tool'][0],fall[0]]))(q),spots['tool'][1]*(1-q)+fall[1]*q+V(0,.10,0)*sin(pi*q))
        else:
            spots['tool'] = put(self.bones['tool'][1],turn(-.10,0,.10))
            spots['chisel'] = put(self.bones['chisel'][1],turn(.12,0,-.14))
        return spots

    def write(self,g,order,clip,times,frames,keys):
        n = len(times)
        stamp = g.data(times.astype(np.float32))
        channels,samplers,chunk,rows = [],[],bytearray(),[]
        def track(bone,path,values):
            # 회전은 16비트로 줄이고 한 동작의 열쇠를 한 뷰에 모은다.
            values = np.array(values)
            if path=='rotation': data,kind = np.rint(np.clip(values,-1,1)*32767).astype('<i2'),dict(componentType=5122,type='VEC4',normalized=True)
            else: data,kind = values.astype('<f4'),dict(componentType=5126,type='VEC3')
            channels.append(dict(sampler=len(samplers),target=dict(node=order.index(bone),path=path)))
            samplers.append(dict(input=stamp,output=len(g.doc['accessors'])+len(rows)))
            rows.append(dict(byteOffset=len(chunk),count=n,**kind))
            chunk.extend(data.tobytes())
        def quats(rows):
            q = np.array([r.as_quat() for r in rows])
            for i in range(1,n):
                if q[i]@q[i-1]<0: q[i] *= -1
            return q
        moved = {}
        for i,(f,key) in enumerate(zip(frames,keys)):
            spots = self.stow(f,clip,times[i]/times[-1])
            spots.update(f.props)
            for bone,(r,p) in {**key,**spots}.items():
                parent = self.bones[bone][0]
                pr,pp = key[parent] if parent in key else f.at(parent)
                moved.setdefault(bone,[]).append((pr.inv()*r,pr.inv().apply(p-pp)))
        track('hips','translation',[f.root*self.scale for f in frames])
        for bone in order:
            if bone in moved:
                track(bone,'rotation',quats([r for r,_ in moved[bone]]))
                track(bone,'translation',[p*self.scale for _,p in moved[bone]])
            else:
                turns = quats([f.rot[bone] for f in frames])
                if np.abs(turns[:,:3]).max()>1e-5: track(bone,'rotation',turns)
        view = g.view(bytes(chunk))
        g.doc['accessors'] += [dict(bufferView=view,**row) for row in rows]
        g.doc['animations'].append(dict(name=clip,samplers=samplers,channels=channels))


def trunk_weight(points):
    ys = [q[1] for q in points]
    def weight(j):
        f = ease((ys[min(j,len(ys)-1)]-1.02)/.17)
        return {'core':1-f,'chest':f} if .004<f<.996 else 'chest' if f>.5 else 'core'
    return weight


def register(manifest,kind,model,data):
    look = model.look
    near = manifest[look['near']]['geometry']
    asset = (OUT/(kind+'.glb')).relative_to(HERE.parents[1]).as_posix()
    # 앞막의 가까운 몸이 쓰던 쓰러짐 축과 주검 대리체를 물려받는다.
    geometry = {k:near[k] for k in ('version','root','effectCenter','downAxis','downed')}
    geometry.update(profile=look['profile'],envelope=list(look.get('envelope',(.04,round(1.70*model.scale,2),.17))),
        source=SOURCE,asset=asset,sockets=dict(source='HPX ally action origin'),legacyAttackProxy=True)
    if model.scale<.8:
        geometry['effectCenter'] = round(near['effectCenter']*model.scale,3)
        geometry['downed'] = dict(near['downed'],parts=[[round(v*model.scale/.95,6) for v in row] for row in near['downed']['parts']])
    manifest[kind] = dict(geometry=geometry,source=SOURCE,glb=asset,glbSha256=hashlib.sha256(data).hexdigest(),
        triangles=len(model.faces),clips=model.clips(),npc=True,strideM=round(model.stride,5))
    if look.get('fighter') or look.get('strike'): manifest[kind]['lightHumanoid'] = True


def main():
    args = sys.argv[1:]
    trial = None
    if '--out' in args:                                         # 등록하지 않고 시안만 굽는다.
        from pathlib import Path
        i = args.index('--out')
        trial = Path(args[i+1]); del args[i:i+2]
    kinds = args or list(CAST)
    file = OUT/'manifest.json'
    axis = json.loads(file.read_text())
    source = json.loads(subprocess.check_output(['node',HERE/'npc-donor.mjs']))
    donors = {k:donor_face(v,k) for k,v in source.items()}
    made = {}
    for kind in kinds:
        model = Person(kind,donors)
        data = model.bake(axis[CAST[kind]['near']]['geometry']['downAxis'])
        ((trial or OUT)/(kind+'.glb')).write_bytes(data)
        made[kind] = (model,data)
        print(kind,len(model.bones),'뼈',len(model.faces),'면',len(data),'바이트',flush=True)
    if trial: return
    manifest = json.loads(file.read_text())
    for kind,(model,data) in made.items(): register(manifest,kind,model,data)
    file.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    for kind in kinds:
        subprocess.run(['node',OUT.parents[1]/'tools/sample-actor-geometry.mjs','--model',kind],check=True)


if __name__=='__main__': main()
