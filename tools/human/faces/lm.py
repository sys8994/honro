import sys;S=__import__('os').environ['HONRO_FACE_WORK'].rstrip('/')+'/';sys.path.insert(0,S)
import numpy as np,cv2
from ai_edge_litert.interpreter import Interpreter
N={}
def run(name,crop):
  if name not in N:N[name]=Interpreter(S+f'../mpold/m/mediapipe/modules/{name}/{name}.tflite',num_threads=4);N[name].allocate_tensors()
  n=N[name];n.set_tensor(n.get_input_details()[0]['index'],(crop[None]/255).astype('f4'));n.invoke()
  return {d['name']:n.get_tensor(d['index']).ravel() for d in n.get_output_details()}
def crop(im,cx,cy,size,ang,px,flip=False):
  c,s=np.cos(ang),np.sin(ang);k=px/size;M=np.array([[c*k,s*k,px/2-k*(c*cx+s*cy)],[-s*k,c*k,px/2-k*(-s*cx+c*cy)]])
  if flip:M[0]*=-1;M[0,2]+=px
  a=im
  if k<.5:a=cv2.GaussianBlur(im,(0,0),.35/k)
  return cv2.warpAffine(a,M,(px,px),flags=cv2.INTER_LINEAR if k<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),cv2.invertAffineTransform(M)
# 468 of the face; then for the eye at the image's left and right: 71 of lids and brow, 5 of the iris
def landmarks(im,cx,cy,size,rounds=5):
  ang=0.
  for r in range(rounds):
    a,inv=crop(im,cx,cy,size,ang,192);o=run('face_landmark',a);m=[v for v in o.values() if v.size==1404][0].reshape(-1,3)[:,:2];f=[v for v in o.values() if v.size==1][0]
    q=m@inv[:,:2].T+inv[:,2];cx,cy=(q.min(0)+q.max(0))/2;d=q[263]-q[33];ang=np.arctan2(d[1],d[0]);size=1.5*max(np.ptp(q[:,0]),np.ptp(q[:,1]))
  out=[q]
  for (i,j),flip in (((33,133),False),((263,362),True)):
    c=(q[i]+q[j])/2;w=np.hypot(*(q[i]-q[j]))*2.3;a,inv=crop(im,*c,w,ang,64,flip);o=run('iris_landmark',a)
    e=[v for v in o.values() if v.size==213][0].reshape(-1,3)[:,:2];p=[v for v in o.values() if v.size==15][0].reshape(-1,3)[:,:2];out+=[e@inv[:,:2].T+inv[:,2],p@inv[:,:2].T+inv[:,2]]
  return np.concatenate(out),float(f[0])
