from heads import *
def mirror(P,N,T,I):
  """the sound half, clipped on the midline, and its reflection"""
  A=np.c_[P,N,T];A[np.abs(A[:,0])<.0006,0]=0;V=list(A);F=[];cutv={}
  def mid(a,b):
    k=(min(a,b),max(a,b))
    if k not in cutv:
      p,q=A[a],A[b];t=p[0]/(p[0]-q[0]);v=p+(q-p)*t;v[0]=0;cutv[k]=len(V);V.append(v)
    return cutv[k]
  for t in I:
    x=A[t,0]
    if (x>=0).all():
      if (x>0).any():F.append(tuple(t))
      continue
    if (x<=0).all():continue
    poly=[]
    for j in range(3):
      a,b=t[j],t[(j+1)%3]
      if A[a,0]>=0:poly.append(a)
      if A[a,0]*A[b,0]<0:poly.append(mid(a,b))
    for j in range(1,len(poly)-1):F.append((poly[0],poly[j],poly[j+1]))
  V=np.array(V);F=np.array(F);M=V.copy();M[:,0]*=-1;M[:,3]*=-1;c=V[:,0]==0;V[c,3]=0;M[c,3]=0
  P,N,T,I=np.r_[V[:,:3],M[:,:3]],np.r_[V[:,3:6],M[:,3:6]],np.r_[V[:,6],M[:,6]],np.r_[F,F[:,::-1]+len(V)]
  P,N,T,I=weld(P,N,T,I);u=np.unique(I);re=np.full(len(P),-1);re[u]=np.arange(len(u));return P[u],N[u],T[u],re[I]
