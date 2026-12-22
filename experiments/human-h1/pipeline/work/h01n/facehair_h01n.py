"""facehair_h01n.py head.npz out.npz f9.png : src/facehair.py for the wrapped H01U face, with these brow changes only (lashes, stubble, vellus as in the original).
1. The original starts every brow root 20 mm in front of the face and snaps it to the nearest vertices; on H01U's flat, quickly receding brow ridge that pulls all
   tail roots inwards into one blunt clump. Here a root starts on the skin right behind its (x,z).
2. The new brow is wrapped onto the height of H01U's painted brow: strands are .72 as long and stay inside the painted band (+1 mm), the tail thins out where the painted one ends."""
s=open('/home/user/human/src/facehair.py').read()
def sub(a,b):
    global s
    assert s.count(a)==1,a;s=s.replace(a,b)
sub("p,nn=near(p);p,nn=near(p)\n","f_=ext[(vn[ext][:,1]<-.1)&(V[ext][:,1]<.05)];j_=cKDTree(V[f_][:,[0,2]]).query(p[:,[0,2]],k=4)[1];p[:,1]=V[f_[j_],1].mean(1)\n    for _ in range(2): h_,nn=near(p);p=p-((p-h_)*nn).sum(1,keepdims=True)*nn\n")
sub(".0066,.0045])*rng",".0066,.0045])*.72*rng")
sub("# ---- brows ----","""def band(H_):
    x=np.abs(H_[...,0])*1000;z=H_[...,2]*1000;lo=np.interp(x,[12,14,20,28,35.5,41.8,48.4,53],[8.3,8.1,8.0,8.8,9.8,10.9,11.9,12.6]);up=np.interp(x,[12,14,20,26,31,36,42,47,53],[10.6,11,11.5,12.2,13,14.2,15,15.6,14.5])
    return (z>lo-.9).all(1)&(z<up+1.).all(1)&(z.mean(1)>lo[:,4]-.2)&(rng.random(len(H_))<np.interp(x[:,0],[11,16,42,47,51,53],[.2,1,1,.8,.3,0]))
# ---- brows ----""")
sub("&(b_>.10))[0][:1250]","&(b_>.10)&band(H_))[0][:1000]")
exec(compile(s,'facehair','exec'))
