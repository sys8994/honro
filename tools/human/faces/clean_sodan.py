import cv2,numpy as np
S=__import__('os').environ['HONRO_FACE_WORK'].rstrip('/')+'/'
im=cv2.cvtColor(cv2.imread(__import__('os').getcwd()+'/art/portraits/approved-v1/sodan.png'),cv2.COLOR_BGR2RGB)
m=np.zeros(im.shape[:2],'u1')
def line(p,w):cv2.polylines(m,[np.array([[int(x*16),int(y*16)] for x,y in p],np.int32)],False,255,w,cv2.LINE_AA,4)
line([(618,205),(603,230),(590,247)],15);line([(590,247),(578,264),(562,274)],9);line([(566,272),(545,283),(512,293)],7);line([(560,279),(535,286)],7);line([(597,238),(612,222),(640,185)],7)
m=(m>60).astype('u1')*255
im=cv2.inpaint(im,m,4,cv2.INPAINT_TELEA)
# the eye the strand crossed, drawn again
k=8;x0,y0,x1,y1=540,240,620,285;e=cv2.resize(im[y0:y1,x0:x1],None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)
P=lambda pts:np.array([[(x-x0)*k*16,(y-y0)*k*16] for x,y in pts],np.int32)
white=P([(562,257),(568,262),(575,268.5),(583,271),(592,268),(590,257),(578,254.5)]);w=np.zeros(e.shape[:2],'u1');cv2.fillPoly(w,[white],255,cv2.LINE_AA,4)
def mix(img,mask,col,blur=5):
  a=cv2.GaussianBlur(mask,(0,0),blur)[...,None]/255.;return (img*(1-a)+np.array(col)*a).astype('u1')
e=mix(e,w,(196,176,160))
c=(int((582.5-x0)*k),int((262.6-y0)*k));lid=np.zeros_like(w);cv2.fillPoly(lid,[P([(562,254),(568,262),(576,269.6),(583,271.2),(594,269.5),(604,274),(600,263),(592,256.5),(578,253.5)])],255,cv2.LINE_AA,4)
def disc(r,col,blur,at=c):
  global e
  q=np.zeros_like(w);cv2.circle(q,at,int(r*k),255,-1,cv2.LINE_AA);e=mix(e,cv2.min(q,lid),col,blur)
disc(9.4,(58,44,42),4);disc(8,(98,76,68),5);disc(4,(36,27,28),4);disc(1.3,(238,232,226),2,(c[0]-14,c[1]-26))
def stroke(p,w_,col,blur=2.5):
  global e
  q=np.zeros_like(w);cv2.polylines(q,[P(p)],False,255,int(w_*k),cv2.LINE_AA,4);e=mix(e,q,col,blur)
stroke([(552,252),(562,253.5),(576,253),(588,255.2),(597,260),(603.5,268.5)],2.8,(42,30,30));stroke([(549,250.8),(560,252.6)],1.6,(48,35,34))
stroke([(562,257.5),(568,263),(576,269.5),(584,271.8),(593,270.5)],.8,(150,104,88),4)
im[y0:y1,x0:x1]=cv2.resize(e,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA)
# brow made whole
k=8;x0,y0,x1,y1=565,218,625,252;e=cv2.resize(im[y0:y1,x0:x1],None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC);w=np.zeros(e.shape[:2],'u1')
stroke([(570,229.5),(584,228.6)],2.6,(78,64,58),7);stroke([(580,228.8),(594,230.6),(606,234.2),(618,239.2),(626,243.4)],5.2,(70,56,52),9);stroke([(608,235.5),(620,240.4),(629.5,245.5)],7.2,(64,50,47),9)
im[y0:y1,x0:x1]=cv2.resize(e,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA)
cv2.imwrite(S+'art_sodan.png',cv2.cvtColor(im,cv2.COLOR_RGB2BGR));cv2.imwrite(S+'chk.png',cv2.cvtColor(cv2.resize(im[170:440,490:710],None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC),cv2.COLOR_RGB2BGR))
