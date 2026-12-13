# Damheo donor R3 — step 4: staff hold. The left arm carries the staff the way a walking staff is held: upper arm down by the ribs,
# elbow at or just under the hand, forearm forward, the hand closed round the shaft (fingers and thumb wrapped, nothing through the palm).
# The staff itself is moved forward and out of the sleeve and stood more upright. Applied to every clip in which the hand sits on the grip.
# usage: python3 -I staff_fix.py -- in.blend out.blend
import bpy,sys,os,json,math,numpy as np
a_=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=a_[0])
arm=bpy.data.objects['damheo | Armature']; sc=bpy.context.scene
exec(open(os.path.dirname(os.path.abspath(__file__))+'/staff_lib.py').read())
pb=arm.pose.bones; BN=arm.data.bones
REST={b.name:b.matrix_local.copy() for b in BN}
FING=[f'{f}_0{k}_l' for f in ('index','middle','ring','pinky') for k in (1,2,3)]; THUMB=['thumb_01_l','thumb_02_l','thumb_03_l']
ARM=['upperarm_l','lowerarm_l','hand_l']; KEYB=ARM+FING+THUMB
# ---- design of the hold in the Idle pose (armature space: character faces -Y, left is +X)
G0=Vector((0.319,-0.249,1.052))      # where the shaft passes through the fist
LEAN=Vector((-0.052,0.035,1.0))      # shaft direction: nearly upright, top a little toward the body
FDIR=Vector((0.406,-0.913,0.0))      # direction the hand points (forward, a little outward)
EREF=Vector((0.228,0.062,1.050))     # where the elbow wants to be: down by the ribs, a little behind the shoulder
setact(bpy.data.actions['Idle']); sc.frame_set(0); bpy.context.view_layer.update()
H0=pb['Held'].matrix.copy(); H0i=H0.inverted(); SP0=pb['spine_03'].matrix.copy()
EREF_L=SP0.inverted()@EREF
L1=(pb['lowerarm_l'].matrix.translation-pb['upperarm_l'].matrix.translation).length; L2=(pb['hand_l'].matrix.translation-pb['lowerarm_l'].matrix.translation).length
RR0=(H0i@pb['hand_l'].matrix).copy()
# ---- shaft cross-sections in the Held bone's space
dg=bpy.context.evaluated_depsgraph_get(); so=bpy.data.objects['Staff | root and fork']; e_=so.evaluated_get(dg); m_=e_.to_mesh()
SV=[H0i@(e_.matrix_world@v.co) for v in m_.vertices]; SE=[tuple(ed.vertices) for ed in m_.edges]; e_.to_mesh_clear()
def section(y0):
    pts=[]
    for i,j in SE:
        a,b=SV[i],SV[j]
        if (a.y-y0)*(b.y-y0)<0: pts.append(a+(b-a)*((y0-a.y)/(b.y-a.y)))
    c=sum(pts,Vector())/len(pts); return c,pts
footL=(H0i@pb['StaffFoot'].matrix).translation; FOOTZ=pb['StaffFoot'].matrix.translation.z
R0=H0.to_3x3(); Rn=(R0@Vector((0,1,0))).rotation_difference(LEAN.normalized()).to_matrix()@R0
yg=float(min(np.arange(-0.05,0.22,0.002),key=lambda y:abs((Rn@(section(y)[0]-footL)).z+FOOTZ-G0.z)))
cg=section(yg)[0]; tanL=(section(yg+0.02)[0]-section(yg-0.03)[0]).normalized()
RS=max(((p-cg)-tanL*(p-cg).dot(tanL)).length for p in section(yg)[1])
Hn=Matrix.Translation(G0-Rn@cg)@Rn.to_4x4(); D=Hn@H0i
print('staff: section radii',sorted(round(((p-cg)-tanL*(p-cg).dot(tanL)).length,4) for p in section(yg)[1]))
print('staff: grip height on shaft (Held y) %.3f  shaft radius %.4f  foot now %s'%(yg,RS,[round(v,3) for v in (Hn@footL)]))
# ---- palm frame of the hand bone (rest): u across the knuckles (index -> little finger), Y along the hand, N out of the palm
Rhi=REST['hand_l'].inverted()
hl=lambda n: Rhi@BN[n].head_local
tl=lambda n: Rhi@BN[n].tail_local
ul=hl('pinky_01_l')-hl('index_01_l'); ul.y=0; ul.normalize(); Yl=Vector((0,1,0)); Nl=ul.cross(Yl)
pc=lambda p: Vector((p.dot(ul),p.dot(Yl),p.dot(Nl)))          # hand-local point -> palm coordinates (u,Y,N)
ho=bpy.data.objects['Skin | original hands']; gi={g.index:g.name for g in ho.vertex_groups}
def wverts(name,wmin=0.5): return [Rhi@(ho.matrix_world@v.co) for v in ho.data.vertices if any(gi[g.group]==name and g.weight>wmin for g in v.groups)]
def bone_r(name):
    h,t=hl(name),tl(name); ax=(t-h).normalized(); L=(t-h).length; ds=[((p-h)-ax*(p-h).dot(ax)).length for p in wverts(name,0.6) if 0.1*L<(p-h).dot(ax)<0.9*L]
    return float(np.median(ds)) if ds else 0.008
umin=min(pc(hl(f+'_01_l')).x for f in ('index','pinky')); umax=max(pc(hl(f+'_01_l')).x for f in ('index','pinky'))
pv=[pc(p) for nm in ('hand_l','thumb_01_l') for p in wverts(nm)]
def clearN(yc): return max([q.z+math.sqrt(RS*RS-(q.y-yc)**2) for q in pv if abs(q.y-yc)<RS and umin-0.02<q.x<umax+0.012]+[0.0])
YC=float(os.environ.get('YC','0.088')); PALM=clearN(YC)-RS      # the shaft rests on the palm, clear of the thumb's base
UC=0.5*(umin+umax); NC=PALM+RS+float(os.environ.get('NPAD','0.0005'))
CL=ul*UC+Yl*YC+Nl*NC                                             # shaft centre in hand-local coordinates; shaft runs along ul
print('staff: palm skin %.4f  shaft centre in palm (u,Y,N) %.3f %.3f %.3f'%(PALM,UC,YC,NC))
def d2(h,t,s0=0.0):
    # distance from the shaft axis to the segment h-t (from fraction s0 on), in the plane across the shaft (hand-local)
    a=pc(h-CL); b=pc(t-CL); a2=np.array([a.y,a.z]); b2=np.array([b.y,b.z]); ab=b2-a2; s=np.clip(-(a2@ab)/max(1e-12,ab@ab),s0,1); return float(np.linalg.norm(a2+ab*s))
LREL={n:REST[BN[n].parent.name].inverted()@REST[n] for n in FING+THUMB}
BL={n:BN[n].length for n in FING+THUMB}; BR={n:bone_r(n)*1.35 for n in FING+THUMB}
def wrap(Mpar,name,sign,maxdeg,step=1,s0=1.0,mindeg=-30,close=False):
    # turn the joint round the shaft direction until the segment rests on the shaft; close=True first brings a spread finger square to the shaft
    M0=Mpar@LREL[name]; qa=Quaternion()
    if close:
        d=M0.to_3x3()@Vector((0,1,0)); d=d-Nl*d.dot(Nl); al=math.atan2(d.dot(ul),d.dot(Yl))
        qa=Quaternion(M0.to_3x3().inverted()@Nl,al); M0=M0@qa.to_matrix().to_4x4()
    ax=M0.to_3x3().inverted()@ul; q=Quaternion(); M=M0
    for deg in range(mindeg,maxdeg+1,step):
        q=Quaternion(ax,sign*math.radians(deg)); M=M0@q.to_matrix().to_4x4()
        if d2(M.translation,M@Vector((0,BL[name],0)),s0)<=RS+BR[name]: break
    return M,qa@q,d2(M.translation,M@Vector((0,BL[name],0)),s0)-(RS+BR[name])
GRIP={}
for f in ('index','middle','ring','pinky'):
    M=Matrix.Identity(4)
    for k,mx in ((1,88),(2,105),(3,75)):
        n=f'{f}_0{k}_l'; M,q,gap=wrap(M,n,1,mx,close=(k==1)); GRIP[n]=q
    print('staff: finger',f,[round(math.degrees(GRIP[f'{f}_0{k}_l'].angle)) for k in (1,2,3)],'tip gap %.4f'%gap,'tip palm coords',[round(v,3) for v in pc((M@Vector((0,BL[n],0)))-CL)])
# thumb: comes over the top of the shaft just above the index finger
UT=pc(hl('index_01_l')).x-BR['index_01_l']-BR['thumb_02_l']
def thumb(rv):
    q1=Quaternion(rv.normalized(),rv.length) if rv.length>1e-6 else Quaternion()
    M1=LREL['thumb_01_l']@q1.to_matrix().to_4x4(); h1=M1.translation; t1=M1@Vector((0,BL['thumb_01_l'],0))
    M2,q2,g2=wrap(M1,'thumb_02_l',-1,80,4,mindeg=-28); t2=M2@Vector((0,BL['thumb_02_l'],0))
    M3,q3,g3=wrap(M2,'thumb_03_l',-1,80,4,mindeg=-28); t3=M3@Vector((0,BL['thumb_03_l'],0))
    c=0.0
    for p,wt in ((t1,0.5),(t2,1.0),(t3,1.0)): c+=wt*((pc(p).x-UT)/0.004)**2            # stays in one plane beside the index finger
    c+=(max(0,g2)/0.003)**2+(max(0,g3)/0.003)**2                                       # rests on the shaft
    c+=(min(0,g2)/0.0015)**2+(min(0,g3)/0.0015)**2                                     # never inside it
    c+=(min(0,d2(h1,t1)-(RS+BR['thumb_02_l']))/0.0015)**2
    c+=(max(0,NC-pc(t2).z)/0.003)**2                                                   # goes over the shaft, not under it
    c+=0.25*rv.length**2
    return c,(q1,q2,q3)
rng=np.random.default_rng(5); best=(1e18,None,None)
for i in range(2500):
    v=rng.normal(size=3); v=Vector(v/np.linalg.norm(v))*float(rng.uniform(0,1.4)); c,qs=thumb(v)
    if c<best[0]: best=(c,v,qs)
for s_ in (0.25,0.12,0.06,0.03):
    for i in range(250):
        v=best[1]+Vector(rng.normal(size=3)*s_); c,qs=thumb(v)
        if c<best[0]: best=(c,v,qs)
for n,q in zip(THUMB,best[2]): GRIP[n]=q
print('staff: thumb cost %.3f angles'%best[0],[round(math.degrees(q.angle)) for q in best[2]])
# ---- hand placement on the shaft (Idle frame 0), stored relative to the Held bone
up=(Rn@tanL).normalized(); uw=-up; Yw=(FDIR-uw*FDIR.dot(uw)).normalized(); Nw=uw.cross(Yw)
Rhw=Matrix((uw,Yw,Nw)).transposed()@Matrix((ul,Yl,Nl))        # world palm axes x (palm axes in hand space)^T
MH0=Matrix.Translation(G0-Rhw@CL)@Rhw.to_4x4(); R1=Hn.inverted()@MH0
RELH=REST['lowerarm_l'].to_3x3().inverted()@REST['hand_l'].to_3x3(); TWK=float(os.environ.get('TWK','0.5')); BMAX=math.radians(float(os.environ.get('BMAX','35')))
def frame(Y,n):
    Y=Y.normalized(); X=(n-Y*n.dot(Y)).normalized(); return Matrix((X,Y,X.cross(Y))).transposed()
def solve(S,T,pole,nprev):
    d=T-S; dist=d.length; dmax=(L1+L2)*0.985; cl=dist>dmax
    if cl: T=S+d*(dmax/dist); dist=dmax
    dn=(T-S).normalized(); a=(L1*L1+dist*dist-L2*L2)/(2*dist); h=math.sqrt(max(0.0,L1*L1-a*a)); mid=S+dn*a
    p=pole-mid; p=p-dn*p.dot(dn)
    if p.length<1e-4: p=Vector((0,1,-1))-dn*(dn.y-dn.z)
    E=mid+p.normalized()*h; n=(E-S).cross(T-E)
    n=n.normalized() if n.length>1e-6 else nprev
    return E,T,n,cl,(d.length)/(L1+L2)
def gripped():
    Rr=pb['Held'].matrix.inverted()@pb['hand_l'].matrix; q=Rr.to_quaternion().rotation_difference(RR0.to_quaternion())
    return 1.0 if ((Rr.translation-RR0.translation).length<0.02 and math.degrees(min(q.angle,2*math.pi-q.angle))<8.0) else 0.0
HAND=bpy.data.objects['Skin | original hands']
def hand_hits():
    dg=bpy.context.evaluated_depsgraph_get(); bh=BVHTree.FromPolygons(*evalmesh(HAND,dg)); return sum(len(BVHTree.FromPolygons(*evalmesh(s,dg)).overlap(bh)) for s in STAFF)
def hand_inside():
    # hand vertices lying inside the staff, counted per bone (deepest first)
    dg=bpy.context.evaluated_depsgraph_get(); e=HAND.evaluated_get(dg); m=e.to_mesh(); res={}
    bs=[BVHTree.FromPolygons(*evalmesh(s_,dg)) for s_ in STAFF]
    for v in m.vertices:
        p=e.matrix_world@v.co
        for b in bs:
            loc,nr,_,dist=b.find_nearest(p,0.03)
            if loc is not None and (p-loc).dot(nr)<-0.0005:
                g=max(HAND.data.vertices[v.index].groups,key=lambda g:g.weight); nm=gi[g.group]; d_=res.setdefault(nm,[0,0.0]); d_[0]+=1; d_[1]=max(d_[1],dist)
    e.to_mesh_clear(); return {k:(v[0],round(v[1]*1000,1)) for k,v in sorted(res.items())}
ONLY=os.environ.get('ONLY'); report={}
for act in sorted(bpy.data.actions,key=lambda a:a.name):
    if ONLY and act.name not in ONLY.split(','): continue
    setact(act); f0,f1=[int(v) for v in act.frame_range]
    sc.frame_set(f0); bpy.context.view_layer.update(); ws=gripped(); sc.frame_set(f1); bpy.context.view_layer.update(); we=gripped()
    if ws==0 and we==0: print('staff: skipped',act.name); continue
    frames=list(range(f0,f1+1)); before=0; hb=0; orig=[]
    for fr in frames:
        sc.frame_set(fr); bpy.context.view_layer.update(); before+=overlaps(); hb+=hand_hits()
        orig.append(dict(q={b:pb[b].rotation_quaternion.copy() for b in KEYB},loc={b:pb[b].location.copy() for b in ARM},held=pb['Held'].matrix.copy(),
                         S=pb['upperarm_l'].matrix.translation.copy(),sp=pb['spine_03'].matrix.copy()))
    prev={b:None for b in KEYB+['Held']}; reach=0; clamp=0; nprev=Vector((-1,0,0)); elbow=[]; twist=[]; obl=[]
    for fr,o in zip(frames,orig):
        t=(fr-f0)/max(1,f1-f0); w=ws+(we-ws)*(t*t*(3-2*t))
        sc.frame_set(fr); bpy.context.view_layer.update()
        Hf=D@o['held']; MB_=Hf@R1; MHf=MB_; bt=0.0; cl=False
        for it in range(3):
            T0=MHf.translation.copy(); E,T,n,c_,rr=solve(o['S'],T0,o['sp']@EREF_L,nprev)
            if it==0: reach=max(reach,rr)
            if c_:                                              # arm cannot reach: the staff comes with the hand
                cl=True; sh=Matrix.Translation(T-T0); Hf=sh@Hf; MB_=sh@MB_; MHf=sh@MHf
            Rm=MB_.to_3x3(); Nw_=(Rm@Nl).normalized(); Rc=MHf.to_3x3(); Yc_=(Rc@Yl).normalized(); f=T-E; f=f-Nw_*f.dot(Nw_)
            if f.length>1e-4:                                   # oblique grip: the hand turns in the palm plane toward the forearm
                f.normalize(); bt=max(-BMAX,min(BMAX,bt+math.atan2(Yc_.cross(f).dot(Nw_),Yc_.dot(f))))
                piv=MB_@CL; MHf=Matrix.Translation(piv)@Quaternion(Nw_,bt).to_matrix().to_4x4()@Matrix.Translation(-piv)@MB_
        E,T,n,c_,rr=solve(o['S'],MHf.translation.copy(),o['sp']@EREF_L,nprev); nprev=n; clamp+=int(cl); obl.append(math.degrees(bt))
        Mu=Matrix.Translation(o['S'])@frame(E-o['S'],n).to_4x4(); Rl=frame(T-E,n); Mh=MHf.copy(); Mh.translation=T
        ax=(T-E).normalized(); qq=(Mh.to_3x3()@(Rl@RELH).inverted()).to_quaternion(); phi=2*math.atan2(Vector(qq[1:4]).dot(ax),qq[0])
        phi=(phi+math.pi)%(2*math.pi)-math.pi; twist.append(math.degrees(phi))
        Ml=Matrix.Translation(E)@(Quaternion(ax,TWK*phi).to_matrix()@Rl).to_4x4()
        pb['upperarm_l'].matrix=Mu; bpy.context.view_layer.update(); pb['lowerarm_l'].matrix=Ml; bpy.context.view_layer.update(); pb['hand_l'].matrix=Mh; bpy.context.view_layer.update()
        for b in ARM:
            pb[b].location=o['loc'][b]; q=o['q'][b].slerp(pb[b].rotation_quaternion.copy(),w)
            if prev[b] is not None and prev[b].dot(q)<0: q.negate()
            pb[b].rotation_quaternion=q; prev[b]=q; pb[b].keyframe_insert('rotation_quaternion',frame=fr)
        for b in FING+THUMB:
            q=o['q'][b].slerp(GRIP[b],w)
            if prev[b] is not None and prev[b].dot(q)<0: q.negate()
            pb[b].rotation_quaternion=q; prev[b]=q; pb[b].keyframe_insert('rotation_quaternion',frame=fr)
        Ho=o['held']; Mb=Matrix.Translation(Ho.translation.lerp(Hf.translation,w))@Ho.to_quaternion().slerp(Hf.to_quaternion(),w).to_matrix().to_4x4()
        pb['Held'].matrix=Mb; bpy.context.view_layer.update(); q=pb['Held'].rotation_quaternion.copy()
        if prev['Held'] is not None and prev['Held'].dot(q)<0: q.negate(); pb['Held'].rotation_quaternion=q
        prev['Held']=q; pb['Held'].keyframe_insert('rotation_quaternion',frame=fr); pb['Held'].keyframe_insert('location',frame=fr)
        if w>0.999: elbow.append(E.z-T.z)
    after=0; ha=0
    for fr in frames:
        sc.frame_set(fr); bpy.context.view_layer.update(); after+=overlaps(); ha+=hand_hits()
    if act.name=='Idle': sc.frame_set(0); bpy.context.view_layer.update(); print('staff: hand vertices inside staff at Idle 0 (count, depth mm):',hand_inside())
    report[act.name]=dict(frames=len(frames),w=(ws,we),cloth_before=before,cloth_after=after,hand_before=hb,hand_after=ha,reach=round(reach,3),clamped=clamp,wrist_twist_deg=[round(min(twist)),round(max(twist))],oblique_deg=[round(min(obl)),round(max(obl))],
                          elbow_minus_hand_cm=[round(100*min(elbow),1),round(100*max(elbow),1)] if elbow else None)
    print('staff:',act.name,report[act.name])
arm.animation_data.action=None
json.dump(report,open(os.path.dirname(a_[1])+'/staff_report.json','w'),indent=1)
bpy.ops.wm.save_as_mainfile(filepath=a_[1])
print('staff: saved; cloth',sum(r['cloth_before'] for r in report.values()),'->',sum(r['cloth_after'] for r in report.values()),' hand',sum(r['hand_before'] for r in report.values()),'->',sum(r['hand_after'] for r in report.values()),' clips',len(report))
