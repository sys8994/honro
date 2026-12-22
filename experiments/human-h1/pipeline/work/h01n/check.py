"""check.py : surface distance of head_h01n against the user-edited face H01U (both directions, exact point to triangle) and the clay overlay sheet"""
import sys;sys.path.insert(0,'/home/user/human/work/h01n')
from prev import *
from scipy.spatial import cKDTree
import json,os
def ptri(p,a,b,c):
    ab,ac,ap=b-a,c-a,p-a;D=lambda x,y:(x*y).sum(-1);d1,d2=D(ab,ap),D(ac,ap);bp=p-b;d3,d4=D(ab,bp),D(ac,bp);cp=p-c;d5,d6=D(ab,cp),D(ac,cp);va,vb,vc=d3*d6-d5*d4,d5*d2-d1*d6,d1*d4-d3*d2;s=va+vb+vc+1e-20
    q=a+ab*(vb/s)[...,None]+ac*(vc/s)[...,None];S=lambda a,b:(lambda t:a+(b-a)*t[...,None])(np.clip(D(p-a,b-a)/(D(b-a,b-a)+1e-20),0,1));ins=(va>=0)&(vb>=0)&(vc>=0);c4=np.stack([q,S(a,b),S(b,c),S(a,c)]);d=np.linalg.norm(p-c4,axis=-1);d[0][~ins]=1e9;return d.min(0)
def dist(p,V,F,n=400000,k=8):
    r=np.random.default_rng(0);a=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1);f=np.concatenate([np.arange(len(F)),r.choice(len(F),n,p=a/a.sum())]);u=r.random((len(f),2));s=np.sqrt(u[:,:1]);S=V[F[f,0]]*(1-s)+V[F[f,1]]*s*(1-u[:,1:])+V[F[f,2]]*s*u[:,1:];i=cKDTree(S).query(p,k=k,workers=2)[1];t=F[f[i]];return ptri(p[:,None],V[t[...,0]],V[t[...,1]],V[t[...,2]]).min(1)
D=np.load(B+'head_h01n.npz');w=np.load(B+'t/w.npz');sv=D['sv']*1000;F=tri(D['sq']);d=dist(sv,UV*1000,UF);ar=np.zeros(len(sv));fa=np.linalg.norm(np.cross(sv[F[:,1]]-sv[F[:,0]],sv[F[:,2]]-sv[F[:,0]]),axis=1)/6
for k in range(3): ar+=np.bincount(F[:,k],fa,len(sv))
x,y,z=sv.T;wd=w['wd'];hl=np.interp(y,[-12,-5,2,8,25,45,60,70],[50,47,40,30,20,2,-18,-25]);ext=w['ext'];rim=cKDTree(sv[w['rimI']]).query(sv)[0];M=model();ear=np.zeros(M.n);ear[D['ears']]=1
q=M.quads[M.faces_of('skin')];e1=np.zeros(len(sv),bool);sq=D['sq'];e1[np.unique(sq[np.repeat((ear[q]>0).any(1),4)])]=1
face=ext&(z<hl-4)&(z>-104)&(y<70)&~e1;nose=face&(np.abs(x)<19)&(z<-33)&(z>-51)&(y<-2);lid=face&(rim<4);lips=face&(np.abs(x)<24)&(z<-62)&(z>-77)&(y<4);clean=face&~nose&~lid
reg={'clean face (no lids, lower nose, hairline)':clean,'forehead and brow':clean&(z>5),'cheeks and midface':clean&(z<=5)&(z>-62)&(np.abs(x)>15),'nose bridge and tip above wings':clean&(np.abs(x)<=15)&(z<=5)&(z>-34),'lips':lips,'jaw and chin':clean&(z<=-77),'lower nose (wings, nostrils)':nose,'lids within 4 mm of the opening':lid,'whole face':face,'ears':e1&ext,'scalp under hair':ext&(z>hl+6)&(z>-20)&~e1}
O={}
for n,k in reg.items():
    o=d[k].argsort();c=np.cumsum(ar[k][o])/ar[k].sum();P=lambda t:float(d[k][o][np.searchsorted(c,t)]);O[n]=dict(mean=round(float((d[k]*ar[k]).sum()/ar[k].sum()),2),p50=round(P(.5),2),p95=round(P(.95),2),max=round(float(d[k].max()),2),within_half_mm=round(100*float(ar[k][d[k]<.5].sum()/ar[k].sum()),1));print(f'{n:46s}',O[n])
u=UV*1000;kf=(u[:,2]<np.interp(u[:,1],[-12,-5,2,8,25,45,60,70],[50,47,40,30,20,2,-18,-25])-4)&(u[:,2]>-104)&(u[:,1]<65);b=dist(u[kf],sv,F);O['H01U face vertices to H01N']=dict(mean=round(float(b.mean()),2),p95=round(float(np.percentile(b,95)),2));print('reverse',O['H01U face vertices to H01N'])
json.dump(O,open(B+'distance.json','w'),indent=1)
# overlay sheet from the final clay renders: H01U | H01N | blend with outlines | distance map
rows=[]
s=w['ext'];c=np.zeros((len(sv),3));t=np.clip(d/1.5,0,1);c=np.stack([np.clip(t*2,0,1),np.clip(1.15-np.abs(t-.33)*1.6,0,1),np.clip(1-t*2.2,0,1)],1)
for v,az in (('front',0),('q45r',-45),('sider',-90)):
    p=[B+f'../cmp/{n}_clay_{v}.jpg' for n in ('H01Un','H01Nn')];side=v=='sider'
    if side: p[0]=B+'t/H01Un_clay_sider.jpg'       # the older H01U side view has the framing before side views were moved 35 mm back in src/rig.py
    if not all(map(os.path.exists,p)): continue
    a,h=[cv2.imread(i)[...,::-1].astype(float) for i in p];cam=R.Cam(az,0,.42,(0,.055 if side else .02,-.03),85,800,1000);er=np.concatenate([M.faces_of('left_eye','eye_exteriors'),M.faces_of('right_eye','eye_exteriors')]);V=np.concatenate([D['sv'],D['v']]);FF=np.concatenate([F,tri(M.quads[er])+len(sv)]);col=np.concatenate([c,np.full((len(D['v']),3),.6)])
    tid,_,bc=cam.raster(V,FF);T2=cam.raster(UV,UF)[0];k=R.interp(col,FF,tid,bc)*255*(.35+.75*h.mean(-1,keepdims=True)/200);k[tid<0]=60;m=(a+h)/2
    for T_,co in ((T2,(255,40,40)),(tid,(30,90,255))):
        cn=cv2.findContours((T_>=0).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0];m=np.ascontiguousarray(m);cv2.drawContours(m,cn,-1,co,1)
    im=[np.ascontiguousarray(i[130:830].clip(0,255).astype(np.uint8)) for i in (a,h,m,k)]
    for i,tx in zip(im,('H01U user shape','H01N wrap','50/50, outlines red=H01U blue=H01N','distance: blue 0, green .5, red >=1.5 mm')): cv2.putText(i,tx,(12,24),0,.6,(255,255,255),1,cv2.LINE_AA)
    rows.append(np.concatenate(im,1))
if rows: cv2.imwrite(B+'overlay.jpg',np.concatenate(rows,0)[...,::-1],[1,92])
