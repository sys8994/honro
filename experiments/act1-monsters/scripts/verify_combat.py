"""Record native attack cues and player movement in the Act I field."""
import argparse
import base64
import json
from pathlib import Path
import shutil
import subprocess

from playwright.sync_api import sync_playwright
from verify_field import wait_play
from native_entry import enter_chapter

TRACE="""()=>{
 const a=HonroApp,e=a.engine,s=a.scene,c=HonroTopview.characterBench;
 const render=s.render,fire=e.fire,hurt=e.hurt,at=performance.now(),rows=[],events=[];
 window.combatAt=at;
 const elapsed=()=>performance.now()-at;
 s.render=function(...args){
   const r=render.apply(this,args),hero=e.unit('p-archer'),dog=e.unit('watch-1-pass-1-1');
   rows.push({t:elapsed(),phase:e.b.phase,hero:[hero.x,hero.y,hero.hp],dog:[dog.x,dog.y,dog.hp],
     heroPose:c.clip(hero.id),dogPose:c.clip(dog.id),beast:dog.beastAction?.elapsed,charge:!!a.charging,
     projectiles:e.b.projectiles.length});
   return r;
 };
 e.fire=function(...args){
   const owner=e.active?.id,ok=fire.apply(this,args);
   events.push({kind:'fire',t:elapsed(),owner,skill:args[0],ok});
   return ok;
 };
 e.hurt=function(...args){
   const target=args[0];
   const prior=target.hp,result=hurt.apply(this,args);
   if(target.hp<prior)events.push({kind:'damage',t:elapsed(),target:target.id,owner:args[2],prior,hp:target.hp});
   return result;
 };
 window.finishCombat=()=>{
   s.render=render;e.fire=fire;e.hurt=hurt;
   return {rows,events};
 };
}"""

ATTACK="""()=>{
 const a=HonroApp,e=a.engine,b=e.b,p=e.unit('p-archer'),h=e.unit('watch-1-pass-1-1'),space=HonroTopview.space;
 const foot={x:p.x,y:p.y-p.h*.5},reach=h.r+p.r+9;
 let dest=null;
 for(const k of [-1,1])for(const j of [0,-.4,.4,-.8,.8]){
   const next={x:foot.x+k*reach*Math.cos(j),y:foot.y+reach*Math.sin(j)};
   if(space.legal(next,h.r)){dest=next;break;}
 }
 if(!dest)throw Error('No legal test contact');
 h.x=dest.x;h.y=dest.y+h.h*.5;h.hp=h.maxHp;h.dead=false;h.acted=false;h.hurt=0;h.moveLeft=400;
 p.hurt=0;h.tvEnemyBearing={x:foot.x-dest.x,y:foot.y-dest.y};h.tvHeading=h.tvEnemyBearing;
 b.projectiles.length=0;b.active=h.id;b.side=1;b.phase='enemy';
 const angle=Math.atan2(dest.y-foot.y,foot.x-dest.x)*180/Math.PI;
 return {p:p.hp,h:h.hp,result:e.fire('HBM01',angle,.92,true)};
}"""


def start_recording(page):
    cdp=page.context.new_cdp_session(page)
    frames=[]

    def collect(frame):
        frames.append((frame['metadata']['timestamp'],base64.b64decode(frame['data'])))
        cdp.send('Page.screencastFrameAck',{'sessionId':frame['sessionId']})

    cdp.on('Page.screencastFrame',collect)
    cdp.send('Page.startScreencast',{'format':'jpeg','quality':86,'everyNthFrame':1})

    def finish(out):
        cdp.remove_listener('Page.screencastFrame',collect)
        cdp.send('Page.stopScreencast')
        assert len(frames)>=8,f'Only {len(frames)} compositor frames'
        capture=out.parent/'frames'
        capture.mkdir(exist_ok=True)
        sequence=[]
        for i,(stamp,jpeg) in enumerate(frames):
            path=capture/f'{i:03}.jpg'
            path.write_bytes(jpeg)
            sequence.append(f"file '{path.name}'")
            if i+1<len(frames):
                sequence.append(f'duration {max(.04,frames[i+1][0]-stamp):.3f}')
        sequence.append(f"file '{path.name}'")
        listing=capture/'sequence.txt'
        listing.write_text('\n'.join(sequence)+'\n')
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',str(listing),
                        '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-threads','1','-pix_fmt','yuv420p',str(out)],check=True)
    return finish


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('out',type=Path)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=shutil.which('chromium'),args=[
            '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=b.new_page(viewport={'width':1180,'height':760})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(args.base,wait_until='domcontentloaded')
        enter_chapter(page)
        wait_play(page)
        page.wait_for_function("!document.querySelector('#turn-banner:not([hidden])')")
        finish_recording=start_recording(page)
        page.evaluate(TRACE)
        page.keyboard.down('w')
        page.keyboard.down('d')
        page.wait_for_timeout(180)
        page.keyboard.up('w')
        page.keyboard.up('d')
        page.locator('[data-lock]').click()
        target=page.evaluate("""()=>{
           const a=HonroApp,p=a.engine.damageAim(a.engine.unit('watch-1-pass-1-1'));
           return a.scene.screenPoint(p.x,p.y,26);
        }""")
        page.mouse.click(target['x'],target['y'])
        page.locator('#fire').hover()
        page.mouse.down()
        page.wait_for_timeout(1100)
        page.mouse.up()
        page.wait_for_function("HonroApp.engine.unit('watch-1-pass-1-1').hp<76",timeout=16000)
        page.wait_for_timeout(800)
        started=page.evaluate(ATTACK)
        assert started['result'],started
        page.wait_for_function("!!HonroApp.engine.unit('watch-1-pass-1-1').beastAction?.struck",timeout=7000)
        page.wait_for_timeout(680)
        trace=page.evaluate('finishCombat()')
        finish_recording(args.out/'combat.mp4')
        (args.out/'combat.json').write_text(json.dumps(trace,ensure_ascii=False,indent=2)+'\n')
        assert not errors,errors
        print(trace['events'])
        b.close()


if __name__=='__main__':
    main()
