from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'v6'))
from render_review import get_model,sheet
if __name__=='__main__':
 out=Path(sys.argv[2]).parent;models=[get_model(x) for x in sys.argv[1:3]]
 sheet([r(a) for r in models for a in [0,40,90,-40]],[f'V{v} / {a} deg' for v in [6,7] for a in [0,40,90,-40]],out/'face-comparison.jpg',4)
 sheet([r(a,True,('Idle',.3),w=280,h=520) for r in models for a in [0,40,90,180]],[f'V{v} / Idle / {a} deg' for v in [6,7] for a in [0,40,90,180]],out/'body-comparison.jpg',4)
 sheet([r(25,True,(a,t),w=320,h=520) for r in models for a,t in [('Idle',1.),('BellRite',.5),('Spirit',.5)]],[f'V{v} / {a}' for v in [6,7] for a in ['Idle','BellRite','Spirit']],out/'pose-comparison.jpg',3)
