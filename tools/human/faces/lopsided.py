# No face is the mirror of itself. A gentle field, in millimetres of the head,
# that sets one side against the other: brows, folds, corners of the mouth, the
# lie of a beard, the tone of the skin. The openings of the eyes stay level.
import numpy as np
FACE={ # eye (across, up), mouth, foot of the nose
'hwigyeom':(33.7,712.6,645,667),'damheo':(32.2,1551.3,1487,1508),'sodan':(31,1446.5,1384,1400),'seolo':(32.2,1611,1545,1565)}
# brow out, brow in, arch, corner down, corner out, fold, midline sway, grain, tone
CHAR={'hwigyeom':(3.0,-1.8,1.3,2.2,1.2,1.6,1.5,.9,.085),'damheo':(2.1,-1.0,1.0,1.5,1.0,1.7,1.4,1.0,.075),'sodan':(1.1,-.5,.7,.8,.5,.5,.5,.35,.03),'seolo':(1.7,-1.0,.9,1.2,.8,.9,.9,.7,.055)}
def _noise(seed,x,y,wave):
  r=np.random.default_rng(seed);o=0
  for i in range(7):
    a=r.uniform(0,6.283);f=6.283/wave*r.uniform(.6,1.5);o=o+np.sin((np.cos(a)*x+np.sin(a)*y)*f+r.uniform(0,6.283))
  return o/2.6
def field(k,x,y,face=None,char=None,seed=None):
  """x from the midline (+ is the figure's left), y up. -> dx, dy to look up at, tone"""
  ex,ey,my,ny=face or FACE[k];bo,bi,ar,cd,co,fo,sw,gr,to=char or CHAR[k];s=seed if seed is not None else sum(map(ord,k))
  g=lambda cx,cy,rx,ry:np.exp(-((x-cx)/rx)**2-((y-cy)/ry)**2)
  calm=1-np.minimum(1,sum(np.exp(-(((np.abs(x)-ex)/19)**4+((y-ey)/6.8)**4)) for _ in (0,)))
  L,R=1,-1
  dy=bo*g(L*(ex+9),ey+13,13,8)+bi*g(L*(ex-17),ey+12,9,8)-.35*bo*g(R*(ex+8),ey+13,12,8)-.5*bi*g(R*(ex-17),ey+11,8,8)+ar*g(R*ex,ey+14,9,7)
  dy=dy-cd*g(L*24,my,13,9)+.45*cd*g(R*24,my,12,9)
  dx=-co*g(L*25,my,13,10)+.4*co*g(R*25,my,12,10)-bi*.5*g(L*(ex-15),ey+12,9,8)
  dx=dx+fo*g(L*30,ny+2,10,14)-.6*fo*g(R*31,ny,9,13);dy=dy+.7*fo*g(L*34,ey-13,13,7)
  still=1-np.exp(-((x/36)**4+((y-my+1)/10.5)**4)) # lips and nostrils keep their line
  still=still*(1-.7*np.exp(-((x/19)**4+((y-ny-6)/9)**4)))
  # the midline itself wanders a little; hair and pores never repeat
  dx=dx+sw*np.sin((y-ey)/13.+s)*np.exp(-(x/11)**2)*np.where(y<ny-3,1,.55)*still
  low=1/(1+np.exp((y-ny-2)/4.))
  dx=dx+still*gr*(.45+.55*low)*_noise(s+1,x,y,13);dy=dy+still*gr*(.45+.55*low)*_noise(s+2,x,y,11)
  tone=1+to*(.55*_noise(s+3,x,y,46)+.45*_noise(s+4,x,y,17))
  return dx*calm,dy*calm,tone
