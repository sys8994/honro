# front view of a donor with its painted face -> landmarks in 3d
import sys;S=__import__('os').environ['HONRO_FACE_WORK'].rstrip('/')+'/';sys.path.insert(0,S)
from lib import *;from lm import landmarks;from PIL import Image
from comps import comps
def front(k,png,box,z=2500):
  ms=load(k);m=[m for m in ms if SK[k][0] in m['mat']][0];x0,y0,w,h=box
  at=np.array(Image.open(png).convert('RGB')).astype(float)/255;H,W=at.shape[:2]
  uv=np.stack([(m['P'][:,0]-x0)*z,(y0-m['P'][:,1])*z],1);A,mk=raster(uv,m['I'],np.c_[m['U'],m['P'],m['N']],int(w*z),int(h*z),m['P'][:,2])
  img=np.zeros((*mk.shape,3));img[~mk]=.4;u=A[mk];img[mk]=at[(u[:,1]*H).astype(int).clip(0,H-1),(u[:,0]*W).astype(int).clip(0,W-1)]*(.35+.65*np.clip(u[:,2+3:]@[-.3,.4,.85],0,1))[:,None]
  return (img.clip(0,1)*255).astype('u1'),A[...,2:5],mk
if __name__=='__main__':
  for k,png in (('damheo','new_damheo.png'),('sodan','new_sodan.png')):
    ms=load(k);m=[m for m in ms if SK[k][0] in m['mat']][0];g=comps(m)
    for q in np.unique(g):
      s=g==q;print(k,s.sum(),m['P'][s].min(0).round(3),m['P'][s].max(0).round(3))
    y0=m['P'][:,1].max()+.01;img,P,mk=front(k,S+png,(-.1,y0,.2,.3))
    p,f=landmarks(img,250,{'damheo':280,'sodan':200}[k]*1.,480);print(f);np.save(S+f'dlm_{k}.npy',p)
    X=[];
    for x,y in p:
      i,j=int(round(y-.5)),int(round(x-.5));r=0
      while True:
        a=mk[max(0,i-r):i+r+1,max(0,j-r):j+r+1]
        if a.any():X.append(P[max(0,i-r):i+r+1,max(0,j-r):j+r+1][a].mean(0));break
        r+=1
    np.save(S+f'd3_{k}.npy',np.array(X))
    import cv2
    for x,y in p:cv2.circle(img,(int(x),int(y)),1,(0,255,0),-1)
    Image.fromarray(img).save(S+f'../shots/d_{k}.jpg')
