# quick shaded turntable of the light heads
import pickle,sys;from heads import *
def view(b,yaw,tex=None,z=1500,w=330,h=420,cy=None):
  a=np.radians(yaw);c,s=np.cos(a),np.sin(a);Rm=np.array([[c,0,-s],[0,1,0],[s,0,c]]);P=b['P']@Rm.T;N=b['N']@Rm.T;cy=cy or (b['P'][:,1].max()+.01)
  uv=np.stack([w/2+P[:,0]*z,(cy-P[:,1])*z],1);A,mk=raster(uv,b['I'],np.c_[N,b['uv'],b['T']],w,h,P[:,2])
  sh=np.clip(.35+.75*(A[...,:3]@np.array([-.35,.45,.8])),0,1.2)[...,None]
  col=np.repeat(.75-.5*A[...,5:6],3,2)
  if tex is not None:
    t=np.array(tex.convert('RGB')).astype(float)/255;i=(A[...,4]*t.shape[0]).astype(int).clip(0,t.shape[0]-1);j=(A[...,3]*t.shape[1]).astype(int)%t.shape[1];col=t[i,j]
  o=np.full((h,w,3),.35);o[mk]=(col*sh)[mk];return (o.clip(0,1)*255).astype('u1')
if __name__=='__main__':
  d=pickle.load(open(S+'heads.pkl','rb'));Image.fromarray(np.vstack([np.hstack([view(d[h],y) for y in (0,-35,-90,-140,180)]) for h in d])).save(S+'../shots/d.jpg')
