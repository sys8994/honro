"""Seolo's bust clothing, end to end.
  /home/user/human/tv/bin/python cloth.py head.npz [out.blend] [mesh=.005] [from=white|green|build|blend]
stages: weave maps (tex/) -> drape.py white (inner collar garment) -> drape.py green (robe over it, arms lowered from a T pose, loaded strap)
        -> build.py (render geometry: folded bands, stitches, strap, base) -> blend.py (materials, bust cut, cloth.blend)"""
import sys,os,subprocess,time
H=os.path.dirname(os.path.abspath(__file__));os.chdir(H);TV='/home/user/human/tv/bin/python';BV='/home/user/bvenv/bin/python'
pos=[os.path.abspath(a) for a in sys.argv[1:] if '=' not in a];kw=dict(a.split('=') for a in sys.argv[1:] if '=' in a);head=pos[0];out=pos[1] if len(pos)>1 else H+'/cloth.blend';h=kw.get('mesh','.005');os.makedirs('tmp',exist_ok=True)
order=['white','green','build','blend'];st=order.index(kw.get('from','white').replace('body','white'))
def run(*c): t=time.time();print('>',*[os.path.basename(x) for x in c],flush=True);subprocess.run(['nice','-n','10',*c],check=True);print(f'  {time.time()-t:.0f}s',flush=True)
if not os.path.exists('tex/white_t.png'): run(TV,'weave.py','tex')
if st<=0: run(TV,'drape.py',head,'white',h)
if st<=1: run(TV,'drape.py',head,'green',h)
if st<=2: run(TV,'build.py','tmp/white.pkl','tmp/green.pkl',head,'tmp/parts.npz')
run(BV,'blend.py','tmp/parts.npz',out)
