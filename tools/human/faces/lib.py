import json,base64,numpy as np
S=__import__('os').environ['HONRO_FACE_WORK'].rstrip('/')+'/'
SK={'seolo':('HM_skin',0,1.504,0.),'hwigyeom':('Hwigyeom skin',-.036,.603,.16),'sodan':('SkinInk',0,1.3485,.038),'damheo':('aged head skin',0,1.442,.020)}
def load(k):
  o=[]
  for m in json.load(open(S+k+'.json')):
    f=lambda n,t,w:np.frombuffer(base64.b64decode(m[n]),t).reshape(-1,w).copy() if m.get(n) else None
    o.append(dict(name=m['name'],mat=m['mat'],col=m['col'],P=f('pos','f4',3).astype(float),N=f('nor','f4',3).astype(float),U=f('uv','f4',2).astype(float),C=f('color','f4',3).astype(float),J=f('joint','u2',4),W=f('weight','f4',4),I=f('index','u4',3),bones=m.get('bones'),map=m['map']))
  return o
def cyl(P,k):
  _,x0,y0,z0=SK[k];return np.stack([128+np.arctan2(P[:,0]-x0,P[:,2]-z0)*52,202-(P[:,1]-y0)*980],1)
def raster(UV,I,A,w,h,Z=None):
  """interpolate vertex attrs A over triangles at pixel pos UV. returns img,mask"""
  out=np.zeros((h,w,A.shape[1]));mask=np.zeros((h,w),bool);zb=np.full((h,w),-1e9)
  for t in I:
    p=UV[t];x0=max(0,int(np.floor(p[:,0].min()-.5)));x1=min(w-1,int(np.ceil(p[:,0].max()+.5)));y0=max(0,int(np.floor(p[:,1].min()-.5)));y1=min(h-1,int(np.ceil(p[:,1].max()+.5)))
    if x1<x0 or y1<y0:continue
    d=(p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(p[1,1]-p[0,1])
    if abs(d)<1e-12:continue
    X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
    b=((X-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(Y-p[0,1]))/d;c=((p[1,0]-p[0,0])*(Y-p[0,1])-(X-p[0,0])*(p[1,1]-p[0,1]))/d;a=1-b-c
    e=-1e-4;ok=(a>=e)&(b>=e)&(c>=e)
    if not ok.any():continue
    z=(a*Z[t[0]]+b*Z[t[1]]+c*Z[t[2]]) if Z is not None else np.zeros_like(a)
    s=(slice(y0,y1+1),slice(x0,x1+1));ok&=z>zb[s]
    v=a[...,None]*A[t[0]]+b[...,None]*A[t[1]]+c[...,None]*A[t[2]]
    out[s][ok]=v[ok];mask[s]|=ok;zb[s][ok]=z[ok]
  return out,mask
