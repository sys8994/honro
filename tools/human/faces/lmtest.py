from lm import *
from PIL import Image
R=__import__('os').getcwd()+'/art/portraits/npc-game-tone-v3/'
B={'guard_spirit':(590,336,300),'keeper':(600,250,260),'man_elder':(570,298,330),'monk_elder':(600,280,360),'monk_young':(560,310,340),'woman_mature':(590,317,340),'worker_mature':(570,317,340),'worker_young':(541,317,320),'yeonsil':(561,298,330)}
if __name__=='__main__':
  o=np.zeros((900,1500,3),'u1')
  for i,(k,b) in enumerate(B.items()):
    im=np.array(Image.open(R+k+'.png').convert('RGB'));p,f=landmarks(im,*b);print(k,round(f,2),p.min(0).round(),p.max(0).round());np.save(S+f'lm_{k}.npy',p)
    c=(p.min(0)+p.max(0))/2;z=300/(1.15*np.ptp(p,axis=0).max());M=np.array([[z,0,150-z*c[0]],[0,z,150-z*c[1]]])
    a=cv2.warpAffine(im,M,(300,300),flags=cv2.INTER_AREA);q=p@M[:,:2].T+M[:,2]
    for j,(x,y) in enumerate(q):cv2.circle(a,(int(x*8),int(y*8)),6 if j<468 else 8,(0,255,0) if j<468 else (255,60,60),-1,cv2.LINE_AA,3)
    o[i//5*450:i//5*450+300,i%5*300:i%5*300+300]=a
  Image.fromarray(o[:760]).save(S+'../shots/lm.jpg')
