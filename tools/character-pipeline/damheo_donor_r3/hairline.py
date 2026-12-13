# shared by build.py and features.py — front hairline: straight, a very slight V in the middle, rounding down at the temples
import numpy as _np
def _ss(a,b,t):
    t=_np.clip((_np.asarray(t,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def zline(ax):
    ax=_np.abs(_np.asarray(ax,float)); return 1.6085-0.0030*_np.exp(-(ax/0.013)**2)-0.019*_ss(0.040,0.060,ax)
def front_w(ax,z):
    return _ss(0.086,0.076,_np.abs(ax))*_ss(1.580,1.590,z)*_ss(1.656,1.636,z)
def side_lift(x,y):
    # beyond the temples there is no hairline: everything above the ear line is hair (same rule as the geometry)
    th=_np.arctan2(_np.abs(x),-(_np.asarray(y,float)+0.020)); return 0.05*_ss(_np.radians(42),_np.radians(62),th)
