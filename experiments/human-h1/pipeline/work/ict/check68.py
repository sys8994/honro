"""draw the 68 landmark list of the ICT repository on the neutral mesh"""
import sys;sys.path[:0]=['/home/user/human/work/ict','/home/user/human/src'];import numpy as np,cv2,ictlib as I,raster as R
m=I.load();print(m.v0.min(0),m.v0.max(0),m.idn.shape,m.ex.shape,m.F.shape,list(m.mat));README=[1225,1888,1052,367,1719,1722,2199,1447,966,3661,4390,3927,3924,2608,3272,4088,3443,268,493,1914,2044,1401,3615,4240,4114,2734,2509,978,4527,4942,4857,1140,2075,1147,4269,3360,1507,1542,1537,1528,1518,1511,3742,3751,3756,3721,3725,3732,5708,5695,2081,0,4275,6200,6213,6346,6461,5518,5957,5841,5702,5711,5533,6216,6207,6470,5517,5966]
print('json list == readme list',(m.lm68==np.array(README)).all())
print('id mode rms displacement cm (face)',np.sqrt((m.idn[:,:9409]**2).sum(-1).mean(1)).round(3)[[0,1,2,5,10,20,50,99]])
F=I.tris(m.F[I.part_faces(m.F,'face','head','mouth','eyeL','eyeR')]);out=[]
S=lambda v:np.stack([v[:,0],-v[:,2],v[:,1]],-1)*.01   # rig space, metres
V=S(m.v0);c=(V[21451:23021].mean(0)+V[23021:24591].mean(0))/2;V=V-c
for az in(0,-45):
    cam=R.Cam(az,0,height=.30,W=900,H=1125);im=R.shade(V,F,cam);p=cam.project(V[m.lm68])[0]
    for i,q in enumerate(p):
        cv2.circle(im,tuple(int(x) for x in q),4,(255,40,40),-1);cv2.putText(im,str(i),(int(q[0])+4,int(q[1])-3),0,.42,(20,20,200),1,cv2.LINE_AA)
    out.append(im)
cv2.imwrite('/home/user/human/work/ict/check68.jpg',np.hstack(out)[...,::-1])
