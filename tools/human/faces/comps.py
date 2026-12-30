import sys;S=__import__('os').environ['HONRO_FACE_WORK'].rstrip('/')+'/';sys.path.insert(0,S)
from lib import *
def comps(m,tol=2e4):
  P,I=m['P'],m['I'];key=np.unique(np.round(P*tol).astype(int),axis=0,return_inverse=True)[1].ravel();p=list(range(key.max()+1))
  def f(a):
    while p[a]!=a:p[a]=p[p[a]];a=p[a]
    return a
  for t in key[I]:
    for j in (1,2):p[f(t[0])]=f(t[j])
  return np.array([f(k) for k in key])
if __name__=='__main__':
  for k in sys.argv[1:]:
    for m in load(k):
      g=comps(m);names=m['bones'];print('==',k,m['name'],len(m['I']))
      for q in np.unique(g):
        s=g==q;j=m['J'][s][np.arange(s.sum()),m['W'][s].argmax(1)]
        if m['P'][s][:,1].max()<1.05 and k not in('npc_child',):continue
        c=m['C'][s].mean(0) if m['C'] is not None else None
        print(int(q),s.sum(),'tri',np.isin(g[m['I'][:,0]],[q]).sum(),'bones',dict(zip(*np.unique(j,return_counts=True))),'y',m['P'][s][:,1].min().round(3),m['P'][s][:,1].max().round(3),'x',m['P'][s][:,0].min().round(3),m['P'][s][:,0].max().round(3),'z',m['P'][s][:,2].min().round(3),m['P'][s][:,2].max().round(3),'col',c.round(2),'uv',m['U'][s].min(0).round(3),m['U'][s].max(0).round(3))
