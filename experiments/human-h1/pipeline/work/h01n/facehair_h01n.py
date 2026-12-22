"""facehair_h01n.py head.npz out.npz f9.png : src/facehair.py for the wrapped H01U face, with this brow change only (lashes, stubble, vellus as in the original).
The new brow is wrapped onto the height of H01U's painted brow: strands are .72 as long and stay inside the painted band (+1 mm), the tail thins out where the painted one ends."""
s=open('/home/user/human/src/facehair.py').read()
def sub(a,b):
    global s
    assert s.count(a)==1,a;s=s.replace(a,b)
sub(".0066,.0045])*rng",".0066,.0045])*.72*rng")
sub("# ---- brows ----","""def band(H_):
    x=np.abs(H_[...,0])*1000;z=H_[...,2]*1000;lo=np.interp(x,[12,14,20,28,35.5,41.8,48.4,53],[8.3,8.1,8.0,8.8,9.8,10.9,11.9,12.6]);up=np.interp(x,[12,14,20,26,31,36,42,47,53],[10.6,11,11.5,12.2,13,14.2,15,15.6,14.5])
    return (z>lo-.9).all(1)&(z<up+1.).all(1)&(z.mean(1)>lo[:,4]-.2)&(rng.random(len(H_))<np.interp(x[:,0],[11,16,42,47,51,53],[.2,1,1,.8,.3,0]))
# ---- brows ----""")
sub("keep=np.where(rng.random(n)<pr)[0];H_=H_[keep[:1200]]","keep=np.where((rng.random(n)<pr)&band(H_))[0];H_=H_[keep[:1000]]")
exec(compile(s,'facehair','exec'))
