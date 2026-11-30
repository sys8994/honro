"""Record an unmodified Yeonmok cast and check its measured XYZ image evidence."""
import argparse
import json
import os
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from native_entry import enter_chapter
from world3d_review import ready


TARGET = 'watch-1-pass-1-1'
RECORDING_TOOLS = Path(__file__).resolve().parents[2] / 'experiments/act1-monsters/scripts'
sys.path.insert(0, str(RECORDING_TOOLS))
from verify_combat import start_recording


def normal_flight(page, out):
    # Use the public arena entry and ordinary input, including actual charge time.
    page.keyboard.down('w')
    page.keyboard.down('d')
    page.wait_for_timeout(180)
    page.keyboard.up('w')
    page.keyboard.up('d')
    step = page.evaluate('''()=>{
      const a=HonroApp,u=a.engine.active;
      return a.scene.screenPoint(u.x+65,u.y-u.h/2+10);
    }''')
    page.mouse.click(step['x'], step['y'], button='right')
    page.wait_for_function('!HonroApp.engine.active.tvPath?.length')
    lock=page.locator('[data-lock]')
    charge=None
    for attempt in range(2):
        lock.click()
        assert lock.get_attribute('aria-pressed')=='true'
        target = page.evaluate('''id=>{
          const a=HonroApp,e=a.engine,p=e.damageAim(e.unit(id));
          return a.scene.screenXYZ(p.xyz);
        }''',TARGET)
        page.mouse.click(target['x'], target['y'])
        charge=page.evaluate('''id=>{
          const e=HonroApp.engine,u=e.active,s=HONRO_CORE.SKILLS.A01;
          let best=[],run=[];
          for(let i=0;i<=25;i++){
            const power=i/25;
            if(e.predict(u,s,u.angle,power,undefined,false).unit===id){
              run.push(power);if(run.length>best.length)best=run.slice();
            } else run=[];
          }
          return best.length?{lo:best[0],hi:best.at(-1)}:null;
        }''',TARGET)
        if charge and (charge['hi']-charge['lo']>=.16 or attempt==1):
            break
        if attempt==1:
            raise AssertionError('No clear shot in the sampled charge range')
        lock.click()
        retreat=page.evaluate('''id=>{
          const a=HonroApp,e=a.engine,u=e.active,v=e.unit(id);
          const x=u.x,y=u.y-u.h*.5,dx=x-v.x,dy=y-v.y+v.h*.5,n=Math.hypot(dx,dy)||1;
          return a.scene.screenPoint(x+dx/n*345,y+dy/n*345);
        }''',TARGET)
        page.mouse.click(retreat['x'],retreat['y'],button='right')
        page.wait_for_function('!HonroApp.engine.active.tvPath?.length')
    assert charge
    page.wait_for_function('HonroApp.scene.pred?.points?.some(p=>p.xyz)')
    page.screenshot(path=out/'aim.jpg',quality=90)
    health = page.evaluate('id=>HonroApp.engine.unit(id).hp',TARGET)
    # Record native renderer output after each drawn frame. These wrappers
    # observe the shot and first contact without changing any input or state.
    page.evaluate('''()=>{
      const {engine:e,scene}=HonroApp,record=window.xyzRecording={frames:[]};
      const fire=e.fire,impact=e.impact,render=scene.render;
      record.charging=[];
      e.fire=function(id,angle,power,...args){
        if(id==='A01'&&this.active?.id==='p-archer'){
          const q=this.predict(this.active,HONRO_CORE.SKILLS[id],angle,power);
          record.prediction={xyz:q.xyz,id:q.unit,angle,power};
          record.guide={xyz:scene.pred?.xyz,id:scene.pred?.unit,power:scene.xyzPreview?.power,angle:scene.xyzPreview?.angle,
            affected:scene.pred?.affected,groundSegments:scene.projectiles3d.groundSegments?.length};
        }
        return fire.call(this,id,angle,power,...args);
      };
      e.impact=function(p,h,...args){
        if(!record.hit&&p.skill==='A01'&&p.owner==='p-archer')record.hit={id:h.unit?.id, xyz:h.xyz};
        return impact.call(this,p,h,...args);
      };
      scene.render=function(...args){
        const result=render.apply(this,args),stats=this.worldStats;
        if(args[4])record.charging.push({power:args[3],guideMs:stats.guideMs,submitMs:stats.submitMs,
          projectileVisualMs:stats.projectileVisualMs,calls:stats.calls,triangles:stats.triangles});
        const p=e.b.projectiles.find(p=>p.skill==='A01'&&p.owner==='p-archer');
        if(p?.xyz){
          const models=this.projectiles3d.models.arrow.count;
          record.frames.push({age:p.age, xyz:{x:p.xyz.x,y:p.xyz.y,z:p.xyz.z},models,
            screen:this.screenXYZ(p.xyz),frame:this.worldStats.frame,guideMs:this.worldStats.guideMs,
            projectileVisualMs:this.worldStats.projectileVisualMs});
        }
        return result;
      };
    }''')
    button = page.locator('#fire').bounding_box()
    finish = start_recording(page)
    page.wait_for_timeout(380)
    page.mouse.move(button['x']+button['width']/2,button['y']+button['height']/2)
    page.mouse.down()
    requested=charge['lo']+(charge['hi']-charge['lo'])*.42
    page.wait_for_function('power=>HonroApp.spatialCharge?.power>=power',arg=requested,timeout=9000)
    page.mouse.up()
    page.wait_for_function('([id,hp])=>HonroApp.engine.unit(id).hp<hp',arg=[TARGET,health],timeout=25000)
    page.wait_for_timeout(1800)
    finish(out/'yeonmok-xyz-flight.mp4')
    page.screenshot(path=out/'hit.jpg',quality=90)
    evidence = page.evaluate('id=>({...xyzRecording,targetHP:HonroApp.engine.unit(id).hp,device:HonroApp.scene.worldStats.device})',TARGET)
    evidence['chargeWindow']={**charge,'requested':requested}
    (out/'xyz-flight-video.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2)+'\n')
    assert evidence['prediction']['id']==evidence['hit']['id']==TARGET,evidence
    assert evidence['guide']['power']==evidence['prediction']['power'],evidence
    assert evidence['guide']['angle']==evidence['prediction']['angle'],evidence
    assert TARGET in evidence['guide']['affected'] and evidence['guide']['groundSegments']>0,evidence
    for key in ('x','y','z'):
        assert abs(evidence['hit']['xyz'][key]-evidence['prediction']['xyz'][key])<.002,evidence
        assert abs(evidence['hit']['xyz'][key]-evidence['guide']['xyz'][key])<.002,evidence
    assert any(f['models']>0 and f['screen']['depth']>0 for f in evidence['frames']),evidence


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--base',required=True,help='Full 3D entry URL')
    p.add_argument('--out',required=True,type=Path)
    args=p.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),
            args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=browser.new_page(viewport={'width':1180,'height':760},device_scale_factor=1)
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto(args.base,wait_until='domcontentloaded')
        enter_chapter(page)
        ready(page)
        assert page.evaluate('HonroApp.engine.usesWorldCombat && HonroApp.scene.world3d')
        normal_flight(page,args.out)
        assert not errors,errors
        browser.close()


if __name__=='__main__':
    main()
