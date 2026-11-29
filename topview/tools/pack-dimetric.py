"""Register the November dimetric paint masters at ground contacts, preserving aspect ratios."""
import argparse
from functools import lru_cache
from pathlib import Path
from tempfile import NamedTemporaryFile
import numpy as np
from PIL import Image
from scipy import ndimage

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
SOURCE = ASSETS / 'source/dimetric'
HEROES = ('seolo','damheo','hwigyeom','sodan')
FAMILIES = {
    'labor': ('npc-woodcutter','ally-bokman','ally-baeksan'),
    'family': ('npc-yeonsil','npc-chunrye','ally-ropeguard'),
    'hamlet': ('resident-1','resident-2','resident-3'),
    'spirits': ('possessed','mourner','shade','medium'),
    'carried': ('funeral_bier','litter'),
    'effigies': ('warden','ferry_warden','pier_warden','empty_bier'),
}
FAUNA = ('hound','boar','stag','crow','bat','ghost')

@lru_cache(maxsize=3)
def cells(name, rows, cols):
    """Separate connected subjects, including bows and tassels outside nominal cells."""
    pic=Image.open(SOURCE/(name+'.webp')).convert('RGBA')
    alpha=np.asarray(pic.getchannel('A')); binary=alpha>52
    if np.mean(~binary)<.20:
        raise ValueError(f'{name}: expected transparent gutters')
    labels,_=ndimage.label(ndimage.binary_closing(binary,iterations=1))
    pieces=[]
    for index,sl in enumerate(ndimage.find_objects(labels),1):
        if sl is None:continue
        y,x=sl; component=labels[sl]==index;area=np.count_nonzero(component)
        if area<9:continue
        cy,cx=ndimage.center_of_mass(component)
        pieces.append((area,index,sl,(x.start+cx,y.start+cy)))
    largest=sorted(pieces,reverse=True,key=lambda p:p[0])[:rows*cols]
    if len(largest)!=rows*cols:raise ValueError(f'{name}: missing painted subjects')
    primary={p[1] for p in largest}
    subjects=sorted(largest,key=lambda p:p[3][1])
    result=[]
    for r in range(rows):
        row=[]
        for _,idx,(sy,sx),(cx,cy) in sorted(subjects[r*cols:(r+1)*cols],key=lambda p:p[3][0]):
            ids=[idx];slack=pic.width/cols*.13
            for area,other,(y,x),(px,py) in pieces:
                if other==idx or other in primary:continue
                # Assign disconnected weapons to the same subject only once.
                if sx.start-slack<x.stop and x.start<sx.stop+slack and sy.start-slack<y.stop and y.start<sy.stop+slack:
                    if min(largest,key=lambda q:(px-q[3][0])**2+(py-q[3][1])**2)[1]==idx:ids.append(other)
            ys,xs=np.nonzero(np.isin(labels,ids))
            l,t=max(0,xs.min()-4),max(0,ys.min()-4);rr,b=min(pic.width,xs.max()+5),min(pic.height,ys.max()+5)
            crop=pic.crop((l,t,rr,b)); keep=ndimage.binary_dilation(np.isin(labels[t:b,l:rr],ids),iterations=3)
            crop.putalpha(Image.fromarray(np.where(keep,alpha[t:b,l:rr],0).astype('uint8')))
            row.append(crop.crop(crop.getbbox()))
        result.append(row)
    return result

def attach(picture,cell,origin,scale,point=None):
    a=np.asarray(picture.getchannel('A'));h,w=a.shape
    if point is None:
        _,feet=np.nonzero(a[int(h*.90):,:]>88)
        foot_x=np.median(feet) if len(feet) else w/2
        point=(foot_x,h-1)
    x,y=point;ox,oy=origin
    # Leave enough transparent room; never squeeze a weapon to fit a body cell.
    fit=min((ox-2)/max(1,x),(cell[0]-ox-2)/max(1,w-x),(oy-1)/max(1,y),(cell[1]-oy-2)/max(1,h-y))
    scale=min(scale,fit);dest=Image.new('RGBA',cell)
    size=tuple(max(1,round(v*scale)) for v in picture.size)
    dest.alpha_composite(picture.resize(size,Image.Resampling.LANCZOS),(round(ox-x*scale),round(oy-y*scale)))
    return dest

def webp(image, target, **options):
    # A running local chapter must never decode a half-written field atlas.
    with NamedTemporaryFile(dir=target.parent, suffix='.webp', delete=False) as f:
        pending=Path(f.name)
    try:
        image.save(pending, format='WEBP', **options)
        pending.replace(target)
    finally:
        pending.unlink(missing_ok=True)

def write(name,atlas):
    # Lift the painted midtones under the native time-of-day grade. Highlights,
    # near-black cloth and the contact alpha remain at their authored endpoints.
    lift=14 if name.startswith('party-') else 8 if name.startswith(('bearing-','support-')) else 4
    lut=[min(255,round(v+lift*np.sin(np.pi*v/255))) for v in range(256)]
    r,g,b,a=atlas.split()
    atlas=Image.merge('RGBA',(r.point(lut),g.point(lut),b.point(lut),a))
    webp(atlas,ASSETS/'actors'/(name+'.webp'),quality=91,method=5,exact=True)

def party(name):
    cell=(256,256);foot=(128,223);atlas=Image.new('RGBA',(cell[0]*8,cell[1]*8))
    for g,side in enumerate(('west','east')):
        sets=cells(name+'-'+side,7,4)
        bow=cells('seolo-bow-'+side,3,4) if name=='seolo' else None
        angled=cells(name+'-ne-fix',2,4) if g==1 and name in ('seolo','damheo') else None
        for j in range(4):
            for action in range(8):
                if bow and action in (3,4,7):
                    part=bow[{3:0,4:1,7:2}[action]][j]
                elif angled and j==1:
                    part=angled[action//4][action%4]
                else:part=sets[action if action<7 else 0][j]
                if action==6:
                    scale=160/max(part.size);pt=(part.width*.5,part.height*.72)
                    dest=attach(part,cell,(128,201),scale,pt)
                else:
                    # Estimate the crown over the torso; a raised staff or tip above
                    # the head does not shorten the character. Death has its own axis.
                    a=np.asarray(part.getchannel('A'))>78;h,w=a.shape
                    yy,xx=np.nonzero(a[int(.38*h):int(.78*h)])
                    mid=float(np.median(xx)) if len(xx) else w/2
                    lo=max(0,int(mid-.15*h));hi=min(w,int(mid+.15*h)+1)
                    counts=a[:,lo:hi].sum(axis=1)
                    crown=np.flatnonzero(counts>=max(4,.035*h))
                    body=h-(crown[0] if len(crown) else 0)
                    height=160*(.955 if action in (1,2) else .945 if action==5 else 1)
                    dest=attach(part,cell,foot,height/body)
                atlas.alpha_composite(dest,((g*4+j)*cell[0],action*cell[1]))
    write('party-'+name,atlas)

def family(group):
    names=FAMILIES[group];support=group in ('labor','family','hamlet')
    poses=['idle'] if group=='carried' else ['idle','down'] if group=='effigies' else ['idle','step','down']
    src=[cells(group+'-'+pose,len(names),5) for pose in poses]
    for i,n in enumerate(names):
        size=(144,160) if support else (192,196)
        foot=(72,152) if support else (96,182)
        atlas=Image.new('RGBA',(size[0]*5,size[1]*len(poses)))
        for row,sheet in enumerate(src):
            for j,part in enumerate(sheet[i]):
                height=(110 if n=='npc-woodcutter' else 136) if support else 158
                grounded=foot;contact=None
                if poses[row]=='down':
                    scale=(125 if support else 161)/max(part.size)
                    contact=(part.width*.5,part.height*.69);grounded=(foot[0],round(foot[1]*.9))
                elif n in ('empty_bier','funeral_bier','litter'):
                    widths=[74,144,175,144,74] if n!='litter' else [54,141,174,141,54]
                    scale=min(widths[j]/part.width,158/part.height)
                else:scale=height/part.height
                atlas.alpha_composite(attach(part,size,grounded,scale,contact),(j*size[0],row*size[1]))
        write(('support-' if support else 'bearing-')+n,atlas)

def beast(name):
    # Use the neutral source of EACH facing as a ruler for that facing's entire
    # movement sequence. A crouching hound stays crouched and a flared wing grows.
    heights={'hound':[145,135,107,133,145],'boar':[139,131,111,132,142],
             'stag':[159,155,147,151,158],'ghost':[164]*5}
    cw,ch=216,192;atlas=Image.new('RGBA',(7*cw,5*ch));sheet=cells('fauna-'+name,5,7)
    bird=name in ('bat','crow')
    for r,row in enumerate(sheet):
        ref=row[0];scale=(178/ref.width if bird else heights[name][r]/ref.height)
        for j,p in enumerate(row):
            body=attach(p,(cw,ch),(108,186),scale,(p.width*.5,p.height-1))
            atlas.alpha_composite(body,(j*cw,r*ch))
    write('turns-'+name,atlas)

def falling_water():
    # A two-phase advected texture loop. The rock lip stays fixed while the
    # fine RGB/alpha detail accelerates toward the pool. Store as one GPU texture.
    width,height,frames=112,288,18
    atlas=Image.new('RGBA',(18*width,3*height))
    yy,xx=np.mgrid[0:height,0:width].astype(float)
    register=np.sin(np.pi*yy/(height-1))**.43
    for k,stream in enumerate(cells('fall-streams',1,3)[0]):
        raw=np.asarray(stream.resize((width,height),Image.Resampling.LANCZOS),dtype=float)
        for frame in range(frames):
            t=frame/frames;out=np.zeros_like(raw)
            for p in (t,(t+.5)%1):
                weight=1-abs(2*p-1)
                sy=yy-(p-.5)*(6+.14*yy)*register
                sx=xx+register*(p-.5)*np.sin(yy*.043+k+xx*.08)*2.2
                for ch in range(4):
                    out[:,:,ch]+=weight*ndimage.map_coordinates(raw[:,:,ch],(sy,sx),order=1,mode='nearest')
            atlas.paste(Image.fromarray(np.rint(out).astype('uint8')),(width*(k*6+frame%6),height*(frame//6)))
    webp(atlas,ASSETS/'props/fall-braids.webp',quality=87,method=5,exact=True)

def waterfall():
    falling_water()
    props=ASSETS/'props'
    rock=Image.open(SOURCE/'fall-rock.webp');rock.thumbnail((820,1100),Image.Resampling.LANCZOS)
    webp(rock,props/'fall_gate.webp',quality=90,method=5,exact=True)
    mist=Image.open(SOURCE/'plunge-foam.webp');mist.thumbnail((470,235),Image.Resampling.LANCZOS)
    webp(mist,props/'plunge-foam.webp',quality=90,method=5,exact=True)
    veil=Image.open(ASSETS/'source/act1/fall-curtain.webp').convert('RGBA')
    veil.thumbnail((800,400),Image.Resampling.LANCZOS)
    webp(veil,props/'fall_veil.webp',quality=88,method=6)

def landscape():
    waterfall()
    props=ASSETS/'props'
    names=['bedrock','erratic','washstones','schist']
    for i,row in enumerate(cells('river-stones',2,2)):
        for j,p in enumerate(row):
            p.thumbnail((440,250),Image.Resampling.LANCZOS);p.save(props/(names[2*i+j]+'.png'))
    tower=cells('watchtower',1,1)[0][0]
    tower.thumbnail((480,540),Image.Resampling.LANCZOS)
    tower.save(props/'lookout.png')
    a=np.array(tower);yy,xx=np.mgrid[:tower.height,:tower.width]
    # Split under the front eave. Layer union is pixel-identical to the full art.
    cuts=np.interp(xx/tower.width,[0,.12,.46,.87,1],[.25,.32,.41,.25,.22])
    roof=yy<tower.height*cuts
    for part,mask in [('roof',roof),('base',~roof)]:
        raw=a.copy();raw[:,:,3]=np.where(mask,a[:,:,3],0);Image.fromarray(raw).save(props/('lookout-'+part+'.png'))

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('groups',nargs='+',choices=['party','support','foes','terrain']);args=ap.parse_args()
    for group in args.groups:
        if group=='party':
            for n in HEROES:party(n)
        elif group=='support':
            for n in ('labor','family','hamlet'):family(n)
        elif group=='foes':
            for n in ('spirits','effigies','carried'):family(n)
            for n in FAUNA:beast(n)
        else:landscape()
