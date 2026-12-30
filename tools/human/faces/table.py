import sys;from comps import *
for k in sys.argv[1:]:
  for m in load(k):
    g=comps(m);b=m['bones'];hd=b.index('head') if 'head' in b else -1;print('==',k,m['name'],m['mat'],len(m['I']),'bones',len(b),b[:4])
    for q in np.unique(g):
      s=g==q;j=m['J'][s][np.arange(s.sum()),m['W'][s].argmax(1)];P=m['P'][s]
      if (j==hd).mean()<.3 and not(P[:,1].max()>P[:,1].max()):
        if not (np.abs(P[:,0]).max()<.09 and P[:,1].min()>1.2):continue
      c=m['C'][s].mean(0);print(' ',int(q),'t',int((g[m['I'][:,0]]==q).sum()),'h%.1f'%(j==hd).mean(),'y %.3f %.3f x %.3f %.3f z %.3f %.3f'%(*np.array([P[:,1].min(),P[:,1].max(),P[:,0].min(),P[:,0].max(),P[:,2].min(),P[:,2].max()]),),'c',c.round(2),'uv',(m['U'][s].min(0)).round(2),m['U'][s].max(0).round(2))
