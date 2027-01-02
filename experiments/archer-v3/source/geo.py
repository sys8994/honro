"""Small mesh authoring library. Positions are always in the common bind frame."""
import numpy as np
import math
from math import sin,cos,pi,sqrt
from collections import defaultdict
joints={}
parts=defaultdict(list)
def bone(name,parent,pos):
    assert name not in joints,name
    joints[name]=(parent,np.array(pos,dtype=float))
bone('Hips',None,(0,.905,0))
bone('Spine','Hips',(0,1.025,0))
bone('Chest','Spine',(0,1.235,0))
bone('Neck','Chest',(0,1.435,0))
bone('Head','Neck',(0,1.54,0))
for s,c in [(1,'L'),(-1,'R')]:
    bone('Clav'+c,'Chest',(s*.04,1.396,0))
    bone('Arm'+c,'Clav'+c,(s*.191,1.387,0))
    bone('Elbow'+c,'Arm'+c,(s*.191,1.091,.005))
    bone('Wrist'+c,'Elbow'+c,(s*.191,.839,.012))
    # The ulna is a hinge. Carry pronation along the forearm while keeping
    # the wrist free to bend. The other helpers reshape the cloth at flexion.
    bone('ArmFold'+c,'Arm'+c,(s*.191,1.091,.005))
    bone('Forearm'+c,'Elbow'+c,(s*.191,1.091,.005))
    bone('Radius'+c,'Elbow'+c,(s*.191,1.091,.005))
    bone('Thigh'+c,'Hips',(s*.097,.905,0))
    bone('Knee'+c,'Thigh'+c,(s*.097,.496,.023))
    bone('KneeFold'+c,'Thigh'+c,(s*.097,.496,.023))
    bone('Ankle'+c,'Knee'+c,(s*.097,.083,0))
    bone('Toe'+c,'Ankle'+c,(s*.097,.032,.132))
def rgb(c):
    if isinstance(c,str):
        c=c.lstrip('#')
        return np.array(list(bytes.fromhex(c)),float)
    return np.array(c,float)
def cols(c,n):
    if isinstance(c,str) or (len(c)==3 and isinstance(c[0],(int,float,np.number))):return np.tile(rgb(c),(n,1))
    if isinstance(c[0],str):return np.array([rgb(k) for k in c])
    return np.asarray(c,float)
def ws(w,n):
    return [w]*n if isinstance(w,(dict,str)) else list(w)
def mesh(name, verts, faces, colors, weights, mat='cloth', uv=None, morphs=None):
    v=np.asarray(verts,float)
    assert len(v)>0 and v.shape[1]==3 and np.isfinite(v).all(),name
    f=np.array([(a[0],a[j],a[j+1]) for a in faces for j in range(1,len(a)-1)],int)
    co=cols(colors,len(v))
    we=ws(weights,len(v))
    assert len(we)==len(v)==len(co),(name,len(v),len(we),len(co))
    assert f.min()>=0 and f.max()<len(v),name
    group=name if morphs else mat
    parts[(group,mat)].append((v,f,co,we,uv,morphs or {}))
def unit(a):
    return a/max(np.linalg.norm(a),1.e-12)
def tube(name,points,radii,colors,weights,sides=8,mat='cloth',ref=None,caps=True):
    p=np.array(points,float);n=len(p)
    r=np.array(radii if not np.isscalar(radii) else [radii]*n)
    if r.ndim==1:r=np.stack([r,r],1)
    c=cols(colors,n);w=ws(weights,n)
    v=[];f=[];t=np.arange(sides)*math.tau/sides
    h=np.array(ref,float) if ref is not None else np.eye(3)[abs(p[1]-p[0]).argmin()]
    for i in range(n):
        d=unit(p[min(n-1,i+1)]-p[max(0,i-1)])
        if np.linalg.norm(np.cross(d,h))<.0001:h=np.eye(3)[abs(d).argmin()]
        u=unit(np.cross(d,h));h=unit(np.cross(u,d))
        v.extend(p[i]+r[i,0]*np.outer(np.cos(t),h)+r[i,1]*np.outer(np.sin(t),u))
        if i>0:
            for j in range(sides):
                a=(i-1)*sides+j;b=(i-1)*sides+(j+1)%sides
                f.append((a,b,b+sides,a+sides))
    if caps:f.extend([list(reversed(range(sides))),list(range((n-1)*sides,n*sides))])
    mesh(name,v,f,np.repeat(c,sides,axis=0),[x for x in w for _ in range(sides)],mat)
def ball(name,center,radii,color,weight,mat='cloth',seg=16,rings=10,rot=None):
    v=[];f=[]
    for i,t in enumerate(np.linspace(-pi/2,pi/2,rings+1)):
        for j,a in enumerate(np.arange(seg)*math.tau/seg):
            v.append([cos(t)*sin(a),sin(t),cos(t)*cos(a)])
            if i:
                l=(i-1)*seg+j;k=(i-1)*seg+(j+1)%seg
                f.append([l,k,k+seg,l+seg])
    v=np.array(v)*radii
    if rot is not None:v=v@np.array(rot).T
    mesh(name,v+center,f,color,weight,mat)
