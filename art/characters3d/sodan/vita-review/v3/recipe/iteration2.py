from tune import *
from functools import lru_cache

def improved(s=1.15,cf=1):
 PP,NN,FF,fa,rim=candidate(s,1,1)
 # avoid skin fragments caused by coarse intersections: fit each upper cloth vertex outside the actual torso surface.
 @lru_cache(maxsize=400)
 def sect(y):
  return section(PP[10],F[10],y)
 # raise the edge slightly out from the exact donor ring, then drape the adjoining fabric over the donor
 for id in [0,247,3717,3753]:
  ii=comp[id]
  for i in ii:
   p=PP[0][i]; x,y,z=p
   if y<.660 or y>.785 or abs(x)>.14:continue
   sec=sect(round(y,4))
   if len(sec)==0:continue
   angle=np.arctan2(x,z-.016);r=np.hypot(x,z-.016);rad=ray_on_sec(sec,angle)
   # constrain only visible collar, not the lower body: clearance up to 5mm to tolerate triangle interpolation
   margin=.0065*(.55+.45*ss(y,.69,.75)); target=rad+margin
   dr=max(0,target-r)*cf
   p[[0,2]]+=dr*np.array([np.sin(angle),np.cos(angle)])
 # Improve hair cap fit: undo narrow cap where scalp peaks through; no change to tied hair or ribbon.
 for id in [1870,2466,2609]:
  ii=comp[id];p=PP[0][ii];orig=P[0][ii]; p[:,0]=orig[:,0]*(1-.02*ss(p[:,1],.87,.96));p[:,2]+= .002*ss(p[:,1],.86,.95);PP[0][ii]=p
 # lower face geometry with natural closed relaxed mouth, adjust oral opening separately with material-consistent transform
 for j in [1,8]:
  p=PP[j];x,y,z=p.T
  # reduce separation locally in mouth opening while maintaining aligned lip pigment.
  p[:,1] -= .20*(y-.826)*g(y,.826,.009)*g(x,0,.025)*ss(z,.068,.089)
 # Preserve normal continuity by subtracting original polygon-normal estimate before updating existing normal.
 for j in range(len(PP)):
  n=N[j]+normals(PP[j],FF[j])-normals(P[j],F[j]);NN[j]=n/np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-9)
 return PP,NN,FF,fa,rim
if __name__=='__main__':
 sets=[(P,N,F,fac)];names=['Vita V2 - before']
 for s in [.85,1.15]:
  p,n,f,fa,r=improved(s);sets.append((p,n,f,fa));names.append(f'Fitted collar & tuned face {s}')
 sheet(sets,names,out/'iteration2.jpg',W=360,H=380)
