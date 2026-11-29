"""Check the Act I runtime coverage and capture authored units in the real field."""
import argparse
import json
from pathlib import Path
import shutil
from sys import path
from time import monotonic

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[3]
path.insert(0,str(ROOT/'topview/tests'))

SNAP="""async ()=>{
  const a=HonroApp,b=a.engine.b,c=HonroTopview.characterBench;
  const {actorKind}=await import(new URL('topview/src/body.mjs',document.baseURI));
  const units=b.units.concat(Object.values(b.honroStaging?.hidden??{})).filter(u=>u.side===1);
  return {chapter:b.honroStage,stage:a.stage.name,renderer:c.atlas.device,
    actorKinds:units.map(u=>{
      const kind=actorKind(u);
      return {id:u.id,name:u.name,kind,manifest:c.handles(u)&&Object.hasOwn(c.manifest,kind),
       retained:b.units.includes(u),visible:!!a.scene.visibleActors.find(v=>v.u.id===u.id),
       special:u.honroMonsterPattern??u.honroMonsterEffectSkill??null};
    })};
}"""

FOCUS="""({id,zoom,bearing})=>{
  const a=HonroApp,s=a.scene,u=a.engine.unit(id);
  const p=HonroTopview.projection.forward(u.x,u.y-u.h/2);
  const angle=bearing*Math.PI/4;
  u.tvHeading={x:-Math.sin(angle),y:Math.cos(angle)};
  s.pan(0,0,true);s.manual=true;s.placeCamera(p.x,p.y-24,zoom);
}"""

DETAIL="""id=>{
  const s=HonroApp.scene,a=s.visibleActors.find(v=>v.u.id===id);
  if(!a)return null;
  const [m,,b,d,x,y]=a.matrix,k=s.currentLens().screen(m*a.at.x+b*a.at.y+x,d*a.at.y+y);
  return {x:k.x,y:k.y,key:a.art.key,zoom:s.zoomLevel,
    action:HonroTopview.characterBench.clip(id),phase:HonroTopview.characterBench.present.get(id)?.phase};
}"""


def wait_play(page):
    deadline=monotonic()+24
    while monotonic()<deadline:
        button=page.locator('[data-action="dialogue-skip"]:visible')
        if button.count():
            button.first.click(force=True)
        elif page.evaluate("window.HonroApp?.canInput()&&!HonroStory.turnPaused(HonroApp)"):
            return
        page.wait_for_timeout(100)
    raise AssertionError('The native battle did not finish its entry dialogue')


def capture(page, output, unit, label, zoom, bearing, clip=None, phase=None):
    target=unit['id']
    page.evaluate(FOCUS,dict(id=target,zoom=zoom,bearing=bearing))
    page.evaluate("""v=>window.actorCheck=v""",dict(id=target,baseline=label=='B',clip=clip,phase=phase))
    if label=='A':
        page.wait_for_function("""id=>{
          const runtime=HonroTopview.characterBench,entry=runtime.art(id);
          return entry&&HonroApp.scene.visibleActors.some(v=>v.u.id===id&&v.art.model&&
            v.art.key.endsWith('|'+entry.stamp));
        }""",arg=target)
        if clip:
            page.wait_for_function("""([id,c,p])=>{const now=HonroTopview.characterBench.clip(id);
                 return now?.name===c&&Math.abs(now.phase-p)<.001;}""",arg=[target,clip,phase])
    else:
        page.wait_for_function("""id=>HonroApp.scene.visibleActors.some(v=>v.u.id===id&&!v.art.key.startsWith('3d|'))""",arg=target)
    page.evaluate('''()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))''')
    details=page.evaluate(DETAIL,target)
    assert details and details['key'].startswith('3d|') == (label=='A'), (unit,details)
    out=output/f"{unit['kind']}-{label}-{zoom:.2f}-{bearing}{'-'+clip+'-'+str(phase) if clip else ''}.png"
    page.locator('#battlecanvas').screenshot(path=out)
    return dict(file=out.name,kind=unit['kind'],unit=target,**details)


def contact(output, records):
    for start in range(0,len(records),12):
        examples=records[start:start+12]
        w,h=178,175
        cols=4
        canvas=Image.new('RGB',(cols*(2*w+18)+8,((len(examples)+cols-1)//cols)*(h+28)+10),'#3b4037')
        draw=ImageDraw.Draw(canvas)
        for i,(name,both) in enumerate(examples):
            x=(i%cols)*(2*w+18)+8;y=(i//cols)*(h+28)+8
            draw.text((x,y),name,fill='white')
            for j,row in enumerate(both):
                image=Image.open(output/row['file'])
                a=round(row['x']-w/2);b=round(row['y']-138)
                canvas.paste(image.crop((a,b,a+w,b+h)),(x+j*(w+2),y+18))
        canvas.save(output/f'field-compare-{start//12+1:02}.jpg',quality=94,subsampling=0)


def main():
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('base')
    args.add_argument('out',type=Path)
    args.add_argument('--chapters',nargs='+',type=int,default=list(range(1,11)))
    args.add_argument('--kinds',nargs='+')
    args.add_argument('--art',action='store_true')
    args.add_argument('--open-ground',action='store_true')
    args.add_argument('--bearings',nargs='+',type=int,choices=range(8))
    args.add_argument('--motions',nargs='+',choices=['Walk','Prepare','Attack','Recover','Hurt','Death'])
    args.add_argument('--motion-bearings',nargs='+',type=int,choices=range(8),default=[2])
    args.add_argument('--motion-zoom',type=float,choices=(1.70,1.19),default=1.70)
    cfg=args.parse_args()
    cfg.out.mkdir(parents=True,exist_ok=True)
    known=set()
    report={}
    plates=[]
    with sync_playwright() as p:
        chromium=p.chromium.launch(executable_path=shutil.which('chromium'),args=[
            '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for stage in cfg.chapters:
            context=chromium.new_context(viewport={'width':1180,'height':760},reduced_motion='reduce')
            page=context.new_page()
            errors=[]
            page.on('pageerror',lambda e:(errors.append(str(e)),print(e,flush=True)))
            page.goto(cfg.base,wait_until='domcontentloaded')
            page.wait_for_function('!!window.HonroApp?.profile',timeout=50000)
            page.evaluate("""async id=>{const a=HonroApp;await HonroCampaignLoader.ensureStage(id);
                for(let i=1;i<id;i++)a.profile.cleared[i]={visits:1}; a.launch(id);}""",stage)
            page.wait_for_function('id=>window.HonroApp?.scene?.currentLens&&HonroApp.engine.b.honroStage===id',arg=stage,timeout=60000)
            wait_play(page)
            page.mouse.move(25,125)
            row=page.evaluate(SNAP)
            assert all(u['manifest'] for u in row['actorKinds']),[u for u in row['actorKinds'] if not u['manifest']]
            if cfg.art:
                page.evaluate("""()=>{
                    const c=HonroTopview.characterBench,art=c.art.bind(c),has=c.handles.bind(c),pose=c.creature.bind(c);
                    c.art=id=>window.actorCheck?.id===id&&window.actorCheck.baseline?undefined:art(id);
                    c.handles=u=>window.actorCheck?.id===u.id&&window.actorCheck.baseline?false:has(u);
                    c.creature=function(u,...args){
                        const r=pose(u,...args),a=window.actorCheck;
                        return a?.id===u.id&&a.clip?{...r,clip:a.clip,phase:a.phase}:r;
                    };
                }""")
                for u in row['actorKinds']:
                    if not u['retained'] or u['kind'] in known or (cfg.kinds and u['kind'] not in cfg.kinds):
                        continue
                    known.add(u['kind'])
                    restore=None
                    if cfg.open_ground:
                        restore=page.evaluate("""id=>{
                          const e=HonroApp.engine, u=e.unit(id),space=HonroTopview.space,pr=HonroTopview.projection;
                          const old=[u.x,u.y],at=pr.forward(u.x,u.y-u.h*.5),map=space.map;let best=null;
                          const props=map.objects.map(o=>{const x=o.x*map.tileWidth,y=o.y*map.tileHeight;
                              return [x-o.width*.5,y-o.height,x+o.width*.5,y+9];});
                          for(let gy=-8;gy<=8;gy++)for(let gx=-8;gx<=8;gx++){
                            const x=at.x+gx*22,y=at.y+gy*22,p=pr.inverse(x,y);
                            if(!space.legal(p,u.r))continue;
                            const hidden=props.filter(([a,b,c,d])=>x+36>a&&x-36<c&&y-71<d&&y+12>b).length;
                            const score=Math.hypot(gx,gy)+hidden*10;
                            if(!best||score<best.score)best={p,score};
                          }
                          if(best){u.x=best.p.x;u.y=best.p.y+u.h*.5;}
                          return old;
                        }""",u['id'])
                    evidence=[capture(page,cfg.out,u,label,1.7,1) for label in 'AB']
                    plates.append((u['kind'],evidence))
                    if u['kind'] not in {'sodan'}:
                        row.setdefault('artFar',[]).append(capture(page,cfg.out,u,'A',1.19,2))
                    if cfg.bearings and u['kind']!='sodan':
                        row.setdefault('turntable',[]).extend(
                            capture(page,cfg.out,u,'A',zoom,bearing,'Idle',.2)
                            for zoom in (1.70,1.19) for bearing in cfg.bearings)
                    if cfg.motions and u['kind']!='sodan':
                        row.setdefault('motionSamples',[]).extend(
                            capture(page,cfg.out,u,'A',cfg.motion_zoom,bearing,clip,phase)
                            for bearing in cfg.motion_bearings for clip in cfg.motions for phase in (.04,.26,.50,.76,.95))
                    if restore:
                        page.evaluate('([id,x,y])=>{const u=HonroApp.engine.unit(id);u.x=x;u.y=y;}',[u['id'],*restore])
                page.evaluate('window.actorCheck=null')
            assert not errors,errors
            row['stats']=page.evaluate('HonroTopview.characterBench.stats()')
            report[stage]=row
            (cfg.out/'stages.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
            print(stage,len(row['actorKinds']),row['renderer']['renderer'],len(known),flush=True)
            context.close()
        chromium.close()
    contact(cfg.out,plates)


if __name__=='__main__':
    main()
