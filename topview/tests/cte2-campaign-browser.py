"""Verify CTE2 actual campaign progress with title, field, story and combat inputs."""
import argparse
from hashlib import sha256
import json
import math
import os
from pathlib import Path
import subprocess
import time

from playwright.sync_api import Error as BrowserError, sync_playwright

from m35_practice import wait_tactical_aim
from native_entry import enter_chapter


ROOT=Path(__file__).resolve().parents[2]
CHROME=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
NEXT='[data-action=dialogue-next]:visible,.ui1-cinematic-actions button:visible:has-text("다음")'
SKIP='[data-action=dialogue-skip]:visible,.ui1-cinematic-actions button:visible:has-text("건너뛰기")'
READY="HonroApp.canInput()&&!HonroStory.turnPaused(HonroApp)&&!HonroApp.dialogue"
MAP3_PROFILE='honro-topview-1-profile-v1'

LEDGER='''()=>{
  const a=HonroApp,e=a.engine,b=e?.b,u=e?.active,s=a.scene,p=a.profile,d=a.dialogue;
  const actor=q=>q&&{id:q.id,side:q.side,hp:q.hp,maxHp:q.maxHp,move:q.moveLeft,r:q.r,
    foot:e.actorWorld(q),path:q.tvPath?.length??0,turn:q.acted,dead:!!q.dead,stride:q.tvStride??0,
    convoyStep:q.tvConvoyStep??0,surfaceId:q.tvCteSupport?.surfaceId};
  const current=d?.lines?.[d.index];
  return {screen:a.screen,stage:b?.honroStage,mode:b?.mode,map3:!!b?.tvMap3,custom:!!b?.honroCustom,
    world:!!e?.usesWorldCombat,cte:!!e?.combat3d?.cte,step:e?.simulationStep,phase:b?.phase,side:b?.side,
    round:b?.round,shot:b?.shot,seed:b?.seed,rng:b?.rng,revision:b?.tvElevationRevision,
    mapId:b?.tvCteMapId,bindingRevision:b?.tvCteBindingRevision,
    renderRevision:s?.worldStats?.elevationRevision,profileKey:HonroTopview.profileKey,difficulty:p.settings.difficulty,
    playback:{enemy:p.settings.speed,player:p.settings.playerSpeed},
    cleared:Object.keys(p.cleared),heroes:Object.fromEntries(Object.entries(p.heroes).map(([k,h])=>[k,{xp:h.xp,
    level:HONRO_CORE.heroLevel?.(h.xp),ranks:h.ranks}])),recruited:p.recruited,
    actor:actor(u),car:actor(e?.unit('objective')),enemies:b?.units.filter(q=>q.side===1&&!q.dead&&!q.honroObjectiveTarget).length,
    objective:b&&a.stage?HonroObjectives.state(b,a.stage).summary:null,
    destination:b?.honroMapAnchors?.exit,
    events:b?.honroState?.eventLog?.map(x=>x.id)??[],
    eventFlags:Object.keys(b?.honroState?.flags??{}).filter(k=>k.startsWith('event:')),
    airWarning:b?.honroState?.stage2Airborne?.warning,airReleased:!!b?.honroState?.stage2Airborne?.released,
    dialogue:d?{index:d.index,who:current?.[0],text:current?.[1],row:current?.[2]?.rowId??current?.[2]?.eventSource,
      card:s?.cutscene?.card.id,after:d.after,storyCamera:a.storyCamera}:null,
    camera:s?.worldStats?{yaw:s.viewYaw,pitch:s.viewPitch,zoom:s.zoomLevel,manual:s.manual,
      at:[s.cx,s.cy],device:s.worldStats.device}:null,
    error:a.lastError,canInput:a.canInput(),done:a.done,modal:a.modalKind};
}'''


class Campaign:
    def __init__(self,page,url,output):
        self.page=page
        self.url=url
        self.output=output
        self.started=time.monotonic()
        self.report={'url':url,'actions':[],'pageErrors':[],'failedResponses':[],
            'checkout':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),
            'scope':'actual mouse, keyboard and production title, turn, progression, save and scene controllers'}
        page.set_default_timeout(25000)
        page.on('pageerror',lambda e:self.report['pageErrors'].append(str(e)))
        page.on('response',lambda r:self.report['failedResponses'].append([r.status,r.url]) if r.status>=400 else None)

    def state(self):
        return self.page.evaluate(LEDGER)

    def record(self,label,detail=None):
        state=self.state()
        self.report['actions'].append({'atSec':round(time.monotonic()-self.started,2),'label':label,'state':state,'input':detail})
        self.save_report()
        print(label,state['stage'],state['round'],state['phase'],detail,flush=True)
        return state

    def save_report(self):
        (self.output/'campaign.json').write_text(json.dumps(self.report,ensure_ascii=False,indent=2)+'\n')

    def capture(self,name):
        self.page.screenshot(path=self.output/(name+'.jpg'),type='jpeg',quality=90,timeout=60000)

    def start(self,expect_stage=1,fixture=None):
        if fixture:
            key,value=fixture
            self.report['checkpointSha256']=sha256(value.encode()).hexdigest()
            self.page.add_init_script(f"""if(!sessionStorage.getItem('cte2-evidence-profile')){{
              localStorage.setItem({json.dumps(key)},{json.dumps(value)});
              sessionStorage.setItem('cte2-evidence-profile','1');}}""")
        self.page.goto(self.url,wait_until='domcontentloaded')
        self.page.wait_for_function('!!globalThis.HonroApp?.profile',timeout=120000)
        if fixture:
            self.page.locator('.honro-title [data-action=continue]').click(timeout=90000)
        else:
            enter_chapter(self.page)
        self.page.wait_for_function('n=>HonroApp.engine?.b?.honroStage===n&&HonroApp.scene?.worldStats?.frame>2',
            arg=expect_stage,timeout=90000)
        row=self.record('entry')
        assert row['world'] and row['mode']=='campaign' and not row['custom'] and row['revision']==row['renderRevision'],row
        if expect_stage<=2 and 'field=cte2-pilot' in self.url:
            assert row['cte'] and not row['map3'] and row['step']==1/30,row
        else:
            assert not row['cte'] and row['map3'],row
        return row

    def readers(self,mode='normal'):
        cards=set()
        deadline=time.monotonic()+100
        while time.monotonic()<deadline:
            d=self.state()['dialogue']
            if not d:
                return
            card=d.get('card')
            if card and card not in cards:
                cards.add(card)
                self.record('cutscene '+card,d)
                self.capture('cutscene-'+card)
            selector=SKIP if mode=='skip' else NEXT
            button=self.page.locator(selector).first
            try:
                if not button.count() or not button.is_enabled(timeout=900):
                    self.page.wait_for_timeout(220)
                    continue
                box=button.bounding_box(timeout=1200)
            except BrowserError:
                self.page.wait_for_timeout(220)
                continue
            if box:
                self.page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
            self.page.wait_for_timeout(180)
        raise AssertionError(('dialogue still open',self.state()))

    def ready(self,timeout=140):
        until=time.monotonic()+timeout
        while time.monotonic()<until:
            s=self.state()
            if s['error']:
                raise RuntimeError(s['error'])
            if s['dialogue']:
                self.readers()
            elif s['done'] or s['phase'] in ('won','lost') or self.page.evaluate(READY):
                return self.state()
            else:
                self.page.wait_for_timeout(120)
        raise AssertionError(('control did not return',self.state()))

    def scan(self):
        return self.page.evaluate('''()=>{
          const a=HonroApp,e=a.engine,t=HonroTopview.space,w=e.combat3d;
          const point=p=>p&&w.toWorld(p.x,p.y,0,p.surfaceId);
          const names=['start','first','cart','more','witness','ridge','exit','archerPerch','overwatchMiddle',
            'overwatchFerry','safeDescentUpper','safeDescentLower','procession','rightShelf','rightBasin'];
          return {anchors:Object.fromEntries(names.filter(k=>t.map.anchors[k]).map(k=>[k,point(t.point(k))])),
            convoy:t.map.convoy.map(point),events:e.b.honroEvents.map(q=>[q.id,q.when]),
            actors:e.b.units.map(u=>({id:u.id,role:u.allyRole,klass:u.cls,side:u.side,foot:e.actorWorld(u),
              hp:u.hp,radius:u.r/w.scale,awake:!!u.awake,loadout:u.loadout})),victory:a.stage.objective};
        }''')

    def settle_camera(self):
        self.page.wait_for_function('''()=>!HonroApp.scene.artilleryTransition &&
          !HonroApp.scene.storyTween && !document.querySelector('#turn-banner:not([hidden])')''',timeout=30000)

    def survey(self,chapter):
        self.settle_camera()
        self.capture(f'{chapter:02}-default')
        self.record('default campaign camera')
        area=self.page.locator('#battlecanvas').bounding_box()
        self.page.mouse.move(area['x']+area['width']*.52,area['y']+area['height']*.43)
        self.page.mouse.wheel(0,1200)
        self.page.wait_for_timeout(400)
        self.capture(f'{chapter:02}-wide')
        self.record('wheel out campaign camera')

    def mini(self,xy):
        fractions=self.page.evaluate('''([x,y])=>{
          const t=HonroTopview.space,w=HonroApp.engine.combat3d,at=w.toLegacy({x,y},false);
          return [at.x/t.width,at.y/t.height];
        }''',xy)
        rect=self.page.locator('#minimap').bounding_box()
        if rect and all(0<=q<=1 for q in fractions):
            self.page.mouse.click(rect['x']+rect['width']*fractions[0],rect['y']+rect['height']*fractions[1])
            self.page.wait_for_timeout(220)

    def defend(self):
        self.page.locator('[data-action=defend]:visible').first.click()
        self.record('defend')

    def walk(self,name,short_hop=False):
        if self.page.evaluate('HonroApp.scene.aimMode()'):
            self.page.locator('#move-lock').click()
        scan='''([name,shortHop])=>{
          const a=HonroApp,e=a.engine,u=e.active,space=HonroTopview.space,w=e.combat3d,s=a.scene;
          const canvas=s.canvas,rect=canvas.getBoundingClientRect(),dest=space.point(name),scale=w.scale;
          if(!dest)return {reason:'no anchor'};
          const t=e.actorWorld(u),original=w.toWorld(dest.x,dest.y,0,dest.surfaceId);
          const origin={x:u.x,y:u.y-u.h/2},offsets=[[0,0],[-.9,0],[.9,0],[0,.9],[0,-.9],[-1.25,1.25]];
          const options=[];
          for(const [dx,dy] of offsets){
            const ask={x:dest.x+dx*scale,y:dest.y+dy*scale,...(!dx&&!dy?dest:{})};
            if(!space.legal(ask,u.r))continue;
            const plan=w.cte?e.planWalk(u,ask):null;
            const route=plan?plan.points:space.route(origin,ask,u.r);
            if(!route?.length)continue;
            const close=route.filter(p=>Math.hypot(p.x-origin.x,p.y-origin.y)<=scale*2.8).slice(-2);
            for(const p of shortHop?close:[ask,...route.slice(-3).reverse(),...close]){
              const at=w.toWorld(p.x,p.y,0,p.surfaceId,Number.isFinite(p.z)?p.z+.02:Infinity),
                q=s.screenXYZ(at),clickable=q.x>6&&q.y>6&&q.x<rect.width-6&&q.y<rect.height-6&&
                    document.elementFromPoint(rect.x+q.x,rect.y+q.y)===canvas;
              if(Math.hypot(at.x-t.x,at.y-t.y)<.1)continue;
              if(!clickable)continue;
              const clicked=s.moveTarget(q.x,q.y);
              if(!clicked)continue;
              const offset=Math.hypot(clicked.x-p.x,clicked.y-p.y);
              if(offset>.26*scale)continue;
              const live=plan&&offset>.025*scale?e.planWalk(u,clicked):plan;
              if(live&&!live.points.length)continue;
              options.push({screen:[rect.x+q.x,rect.y+q.y],at,cost:live?.cost,clickSurface:clicked.surfaceId});
            }
          }
          return {option:options.sort((b,c)=>Math.hypot(b.at.x-original.x,b.at.y-original.y)-
            Math.hypot(c.at.x-original.x,c.at.y-original.y))[0]??null,origin:t,dest:original};
        }'''
        args=[name,short_hop]
        check=self.page.evaluate(scan,args)
        if not check.get('option') and check.get('dest'):
            self.mini([check['dest']['x'],check['dest']['y']])
            check=self.page.evaluate(scan,args)
        if not check.get('option'):
            self.record('walk unavailable '+name,check)
            return False
        before=self.state()['actor']
        target=check['option']
        self.page.mouse.click(*target['screen'],button='right')
        try:
            self.page.wait_for_function('''([id,stride])=>{
              const a=HonroApp,e=a.engine,u=e.unit(id);
              return (u.tvStride??0)>stride+3||!a.canInput()||a.dialogue;
            }''',arg=[before['id'],before['stride']],timeout=5500)
            self.page.wait_for_function('''()=>{const a=HonroApp,u=a.engine.active;
              return !u.tvPath?.length||u.moveLeft<1||!a.canInput()||a.dialogue;}''',timeout=85000)
        except Exception:
            pass
        after=self.record(('short right-click ' if short_hop else 'right-click ')+name,target)
        moved=after['actor']['stride']>before['stride']+3 or after['phase']=='won' or bool(after['dialogue'])
        if not moved and not short_hop and self.page.evaluate(READY):
            return self.walk(name,short_hop=True)
        return moved

    def aim_setup(self):
        skill=self.page.locator('#combat-skills [data-skill=A01]:visible')
        if not skill.count() or not skill.is_enabled():
            return False
        if self.page.evaluate("HonroApp.selected!=='A01'"):
            skill.click()
        if not self.page.evaluate('HonroApp.scene.aimMode()'):
            self.page.keyboard.press('z')
        if self.page.evaluate('HonroApp.scene.artilleryView'):
            stage=self.state()['stage']
            if not (self.output/f'{stage:02}-shoulder.jpg').exists():
                self.page.wait_for_function('HonroApp.scene.artilleryVisible',timeout=12000)
                self.capture(f'{stage:02}-shoulder')
        wait_tactical_aim(self.page)
        return True

    def fire(self,min_elevation_difference=None):
        if not self.aim_setup():
            return None
        options=self.page.evaluate('''minimum=>{
          const a=HonroApp,e=a.engine,s=a.scene,u=e.active,car=e.unit('objective'),p=e.actorWorld(u);
          const spec=HONRO_CORE.SKILLS.A01,el=e.aimElevation(u,spec);
          const from=e.aimWorld(u);
          const diff=q=>Math.hypot(p.x-q.x,p.y-q.y);
          const threats=e.actors(1).filter(t=>!t.honroObjectiveTarget&&!t.dead&&!t.honroAlly)
            .map(t=>({id:t.id,at:e.actorWorld(t),legacy:e.damageAim(t),hp:t.hp,airborne:!!t.fixed,t}));
          const screen=t=>{
            const p=s.screenXYZ(e.aimWorld(t)),r=s.canvas.getBoundingClientRect();
            return document.elementFromPoint(r.left+p.x,r.top+p.y)===s.canvas?[r.x+p.x,r.y+p.y]:null;
          };
          const carAt=car&&e.actorWorld(car);
          const score=q=>(screen(q.t)?100:0)+(carAt?10/Math.max(1,Math.hypot(q.at.x-carAt.x,q.at.y-carAt.y)):0)
            +Math.max(0,7-diff(q.at))+(q.hp<10?1:0);
          threats.sort((a,b)=>score(b)-score(a));
          const out=[];
          for(const q of threats.slice(0,12)){
            if(diff(q.at)>36||(minimum!=null&&p.z-q.at.z<minimum))continue;
            const aim=e.aimWorld(q.t),angle=Math.atan2(from.y-aim.y,aim.x-from.x)*180/Math.PI;
            const elevations=[...new Set([el.angle,el.min,el.min+4,-12,-8,-2,14,22].filter(v=>v>=el.min&&v<=el.max))];
            let best=null;
            for(const elev of elevations){
              const powers=[1,.84,.65,.46,.29,.18,.10];
              const hit=powers.map(power=>e.predict(u,spec,angle,power,q.t,false,false,elev).unit===q.id);
              const i=hit.indexOf(true);
              if(i<0)continue;
              if(i===0){best={elev,lo:1,hi:1};break;}
              if(hit[i+1]){best??={elev,lo:powers[i+1],hi:powers[i]};}
            }
            if(best)out.push({id:q.id,legacy:q.legacy,xyz:q.at,angle,hp:q.hp,screen:screen(q.t),...best});
          }
          return out;
        }''',min_elevation_difference)
        self.record('aim candidates',[(o['id'],o['elev'],o['hi'],o['screen'] is not None) for o in options])
        for target in options:
            if not target['screen']:
                self.mini([target['xyz']['x'],target['xyz']['y']])
                target['screen']=self.page.evaluate('''id=>{
                  const a=HonroApp,e=a.engine,s=a.scene,t=e.unit(id),p=s.screenXYZ(e.aimWorld(t));
                  const r=s.canvas.getBoundingClientRect();
                  return document.elementFromPoint(r.left+p.x,r.top+p.y)===s.canvas?[r.x+p.x,r.y+p.y]:null;
                }''',target['id'])
            if not target['screen']:
                continue
            self.page.mouse.click(*target['screen'])
            bearing=self.page.evaluate('HonroApp.engine.active.angle')
            if abs((bearing-target['angle']+180)%360-180)>2:
                continue
            elevation=self.page.evaluate('''()=>{
              const e=HonroApp.engine;
              return {el:e.aimElevation(e.active,HONRO_CORE.SKILLS.A01).angle,gain:(HonroApp.profile.settings.aimTurnScale??1)*.27};
            }''')
            if abs(elevation['el']-target['elev'])>1.45:
                x,y=target['screen']
                dy=(elevation['el']-target['elev'])/elevation['gain']
                self.page.mouse.move(x,y)
                self.page.mouse.down()
                self.page.mouse.move(x,y+dy)
                self.page.mouse.up()
            charged=self.page.evaluate('''id=>{
              const e=HonroApp.engine,u=e.active,target=e.unit(id),s=HONRO_CORE.SKILLS.A01;
              const el=e.aimElevation(u,s).angle;
              const hit=p=>e.predict(u,s,u.angle,p,target,false,false,el).unit===id;
              if(hit(1))return {lo:1,hi:1,elevation:el};
              let bands=[],v=null;
              for(let i=10;i<=100;i++){
                if(hit(i/100)){if(v)v[1]=i/100;else bands.push(v=[i/100,i/100]);}
                else v=null;
              }
              const best=bands.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0];
              return best&&best[1]-best[0]>.13?{lo:best[0],hi:best[1],elevation:el}:null;
            }''',target['id'])
            if not charged:
                continue
            self.install_shot_observer()
            click=self.page.evaluate('''()=>{
              const btn=document.querySelector('#fire'),r=btn.getBoundingClientRect();
              const [l,t]=[Math.max(0,r.left),Math.max(0,r.top)], [b,c]=[Math.min(r.right,innerWidth),Math.min(r.bottom,innerHeight)];
              if(l>=b||t>=c)return null;
              for(const x of [(l+b)/2,l+(b-l)*.8,l+(b-l)*.2])for(const y of [(t+c)/2,t+(c-t)*.66,t+(c-t)*.33])
                if(btn.contains(document.elementFromPoint(x,y)))return [x,y];
              return null;
            }''')
            assert click,('The fire button has no visible pointer target',self.state())
            self.page.mouse.move(*click)
            self.page.mouse.down()
            try:
                self.page.wait_for_function('lo=>HonroApp.spatialCharge?.rendered&&HonroApp.spatialCharge.power>=lo',
                    arg=charged['lo'],timeout=26000)
            finally:
                self.page.mouse.up()
            shot_before=self.state()['shot']
            self.page.wait_for_function('window.cte2NativeShot?.spec && window.cte2NativeShot?.contact',timeout=65000)
            result=self.page.evaluate('id=>({...cte2NativeShot,afterHP:HonroApp.engine.unit(id)?.hp})',target['id'])
            actual=result['contact'].get('xyz')
            prediction=result['spec'].get('predicted')
            drawn=result['spec'].get('displayed')
            result['errorMeters']=math.dist([actual[k] for k in 'xyz'],[prediction[k] for k in 'xyz']) if actual and prediction else None
            result['displayMatches']=all(result['spec'].get(k)==drawn.get(k) for k in ('angle','power','elevation')) if drawn else False
            drawn_at=drawn.get('xyz') if drawn else None
            result['displayImpactErrorMeters']=math.dist([actual[k] for k in 'xyz'],[drawn_at[k] for k in 'xyz']) if actual and drawn_at else None
            result['target']=target['id']
            result['targetWasHit']=target['hp']>result['afterHP'] and result['contact'].get('id')==target['id']
            result['verticalDifference']=result['spec']['from']['z']-target['xyz']['z']
            result['shot']=shot_before
            self.record('A01 mouse charge/release',result)
            assert result['errorMeters'] is not None and result['errorMeters']<.05 and result['displayMatches'],result
            assert result['displayImpactErrorMeters'] is not None and result['displayImpactErrorMeters']<.05,result
            return result
        if self.page.evaluate('HonroApp.scene.aimMode()'):
            self.page.keyboard.press('z')
        return None

    def install_shot_observer(self):
        self.page.evaluate('''()=>{
          const a=HonroApp,e=a.engine;
          window.cte2NativeShot={};
          if(e.cte2ObserveShot)return;
          e.cte2ObserveShot=true;
          const fire=e.fire,contact=e.onWorldContact,impact=e.impact;
          e.fire=function(key,angle,power,ai,order,elevation){
            if(!ai){
              const q=this.predict(this.active,HONRO_CORE.SKILLS[key],angle,power,undefined,true,false,elevation);
              const display=a.scene.xyzPreview;
              cte2NativeShot.spec={key,angle,power,elevation,from:this.actorWorld(this.active),
                predicted:q.xyz??q.firstContact?.xyz,id:q.unit,shownUnit:a.scene.pred?.unit,
                displayed:display&&{angle:display.angle,power:display.power,elevation:display.elevation,xyz:a.scene.pred?.xyz}};
              cte2NativeShot.owner=this.active.id;
            }
            return fire.call(this,key,angle,power,ai,order,elevation);
          };
          function capture(p,h){
            if(p.owner!==cte2NativeShot.owner||!h)return;
            cte2NativeShot.contact??={xyz:h.xyz,id:h.unit?.id??h.worldSurface?.id??h.terrain?.id??h.id};
          }
          e.onWorldContact=(p,h)=>{contact?.(p,h);capture(p,h);};
          e.impact=function(p,h,...args){capture(p,h);return impact.call(this,p,h,...args);};
        }''')

    def reload_live(self,expect_cutscene=False):
        state=self.state()
        checkpoint=self.page.evaluate('''()=>{const raw=localStorage.getItem(HonroTopview.profileKey),
          p=JSON.parse(raw),b=p?.honroBattle;return {size:raw?.length,stage:b?.honroStage,revision:b?.tvElevationRevision,
          shot:b?.shot,index:b?.honroStory?.index,phase:b?.phase};}''')
        assert checkpoint['revision']==state['revision'] and checkpoint['stage']==state['stage'],checkpoint
        if expect_cutscene:
            assert checkpoint.get('index')==state['dialogue']['index'],(state,checkpoint)
        self.page.reload(wait_until='domcontentloaded')
        self.page.locator('.honro-title [data-action=continue]').wait_for(timeout=120000)
        self.page.locator('.honro-title [data-action=continue]').click()
        self.page.wait_for_function('''id=>HonroApp.engine?.b?.honroStage===id&&HonroApp.scene?.worldStats?.frame>1''',
            arg=state['stage'],timeout=90000)
        if expect_cutscene:
            self.page.wait_for_function('''d=>HonroApp.dialogue?.index===d.index&&
                (!d.card||HonroApp.scene?.cutscene?.card.id===d.card)''',arg=state['dialogue'],timeout=35000)
        else:
            self.ready()
        after=self.record('reload and Continue',checkpoint)
        for k in ('stage','revision','bindingRevision','cte','map3','round','phase','shot','events','cleared','heroes'):
            assert after.get(k)==state.get(k),(k,state.get(k),after.get(k))
        if not expect_cutscene:
            assert after['actor']['foot']==state['actor']['foot'],(state,after)
        else:
            for k in ('card','index','row','text'):
                assert after['dialogue'].get(k)==state['dialogue'].get(k),(k,state['dialogue'],after['dialogue'])
        if state.get('car'):
            for k in ('foot','hp','convoyStep'):
                assert after['car'][k]==state['car'][k],(k,state,after)
        return after

    def depart(self,old_stage):
        self.page.locator('[data-action=result-continue]:visible').first.wait_for(timeout=95000)
        self.capture(f'{old_stage:02}-result')
        done=self.record('campaign victory')
        assert done['phase']=='won' and str(old_stage) in done['cleared'],done
        self.page.locator('[data-action=result-continue]:visible').first.click()
        self.page.wait_for_function("n=>HonroApp.screen==='rest'||HonroApp.engine?.b?.honroStage===n",arg=old_stage+1,timeout=35000)
        if self.page.evaluate("HonroApp.screen==='rest'"):
            self.readers()
            self.page.wait_for_function('performance.now()>=(HonroApp.journeyInputAfter||0)')
            self.page.locator('[data-action=journey-enter]:visible').first.click()
        self.page.wait_for_function('''n=>HonroApp.engine?.b?.honroStage===n&&HonroApp.scene?.worldStats?.frame>2''',
            arg=old_stage+1,timeout=110000)
        return self.record('normal journey advance '+str(old_stage+1))

    def set_playback(self,enemy,player):
        if self.page.evaluate('''([enemy,player])=>HonroApp.profile.settings.speed===enemy&&
            HonroApp.profile.settings.playerSpeed===player''',[enemy,player]):
            return
        self.page.keyboard.press('Escape')
        self.page.locator('[data-action=settings]:visible').first.click()
        self.page.locator('[data-action=settings-page][data-id=play]:visible').click()
        self.page.locator('[data-setting=speed]:visible').select_option(str(enemy))
        self.page.locator('[data-setting=playerSpeed]:visible').select_option(str(player))
        self.page.keyboard.press('Escape')
        self.page.keyboard.press('Escape')
        if not self.page.evaluate(READY):
            self.page.keyboard.press('Escape')
        self.page.wait_for_function(READY)
        assert self.page.evaluate('''([enemy,player])=>HonroApp.profile.settings.speed===enemy&&
            HonroApp.profile.settings.playerSpeed===player''',[enemy,player])
        self.record('set native playback in Settings',{'enemy':enemy,'player':player})

    def retry(self):
        before=self.state()
        self.page.keyboard.press('Escape')
        self.page.locator('[data-action=retry-menu]:visible').click()
        self.page.locator('[data-action=retry-confirm][data-id=battle]:visible').click()
        self.page.locator('[data-action=menu-confirm]:visible').click()
        self.page.wait_for_function('''([id,rev])=>HonroApp.engine?.b?.honroStage===id&&
          HonroApp.engine.b.tvElevationRevision===rev&&HonroApp.engine.b.shot===0&&
          HonroApp.engine.b.round===1&&HonroApp.scene.worldStats?.frame>0''',
          arg=[before['stage'],before['revision']],timeout=90000)
        self.ready()
        after=self.record('retry through pause menu')
        assert before['cleared']==after['cleared'] and before['heroes']==after['heroes'],(before,after)
        return after

    def checkpoint(self,filename):
        profile=self.page.evaluate('()=>[HonroTopview.profileKey,localStorage.getItem(HonroTopview.profileKey)]')
        assert profile[1],profile[0]
        (self.output/filename).write_text(json.dumps(profile,ensure_ascii=False))

    def stage_one(self,enemy_speed,player_speed,full_capture,fixture=None):
        self.start(fixture=fixture)
        self.ready()
        self.report['chapter1Layout']=self.scan()
        if full_capture:
            self.survey(1)
        self.set_playback(enemy_speed,player_speed)
        if not fixture:
            shot=self.fire()
            if not shot and self.report['chapter1Layout']['anchors'].get('first') and self.walk('first'):
                self.ready()
                shot=self.fire()
            assert shot and shot['targetWasHit'],('No actual tutorial A01 hit',shot,self.state())
            self.report['chapter1Shot']=shot
            self.capture('01-A01-hit')
            self.ready()
            self.checkpoint('earned-stage1-checkpoint.json')
            if full_capture:
                self.reload_live()
        for goal,range_m in (('cart',1.1),('more',1.1),('witness',1.05),('ridge',.45)):
            if goal not in self.report['chapter1Layout']['anchors']:
                continue
            where=self.report['chapter1Layout']['anchors'][goal]
            for _ in range(16):
                s=self.ready()
                if s['done'] or s['phase'] in ('won','lost'):
                    break
                if goal in s['events'] and goal!='ridge':
                    break
                at=s['actor']['foot']
                distance=math.hypot(where['x']-at['x'],where['y']-at['y'])
                if distance<=range_m and goal!='ridge':
                    self.defend()
                elif s['actor']['move']<7 or not self.walk(goal):
                    if self.state()['dialogue']:
                        continue
                    self.defend()
            self.capture('01-'+goal)
            self.record('passed '+goal)
            self.checkpoint('earned-stage1-checkpoint.json')
        s=self.ready()
        assert s['phase']=='won' and {'cart','more','witness','ridge'}.issubset(s['events']),s
        self.report['chapter1Finish']=s
        return self.depart(1)

    def stage_two(self,max_round):
        self.report['chapter2Layout']=self.scan()
        start=self.state()
        self.report['chapter2Start']=start
        assert start['car'] and start['car']['hp']>0 and start['actor']['foot']['z']-start['car']['foot']['z']>3,start
        if start['dialogue']:
            self.page.wait_for_function('''()=>{const a=HonroApp,d=a.dialogue,raw=localStorage.getItem(HonroTopview.profileKey);
              return !!d&&JSON.parse(raw)?.honroBattle?.honroStory?.index===d.index;}''',timeout=35000)
            self.report['earnedChapter2Checkpoint']=True
            self.checkpoint('earned-stage2-checkpoint.json')
            self.capture('02-entry-cutscene')
            self.reload_live(expect_cutscene=True)
        s=self.ready()
        self.survey(2)
        self.walk('archerPerch')
        self.ready()
        self.capture('02-perch')
        # A ford-side target is needed to establish a real high-to-low shot.
        shot=self.fire(min_elevation_difference=1)
        if shot:
            self.report.setdefault('chapter2Shots',[]).append(shot)
            self.capture('02-overwatch-hit')
        history=[]
        stalled=0
        last_step=None
        while True:
            s=self.ready()
            if s['done'] or s['phase'] in ('won','lost') or s['round']>max_round:
                break
            car=s['car']
            history.append({'round':s['round'],'foot':car['foot'],'convoyStep':car['convoyStep'],
                'hp':car['hp'],'events':s['events'],'airReleased':s['airReleased'],'airWarning':s.get('airWarning')})
            if last_step is not None and math.dist(list(last_step['foot'].values()),list(car['foot'].values()))<.18:
                stalled+=1
            else:
                stalled=0
            if car['convoyStep'] and car['convoyStep'] != (last_step or {}).get('convoyStep'):
                if not (last_step or {}).get('convoyStep'):
                    self.capture('02-convoy-advances')
            last_step=car
            self.report['convoy']=history
            at=s['actor']['foot']
            main='archerPerch'
            if car['convoyStep']>=7:
                main='overwatchFerry'
            elif car['convoyStep']>=3:
                main='overwatchMiddle'
            if stalled>=2 and car['convoyStep']<7:
                main='overwatchMiddle'
            if stalled>=4 or car['convoyStep']>=7:
                main='overwatchFerry'
            options=self.report['chapter2Layout']['anchors']
            where=options.get(main)
            if where and math.hypot(at['x']-where['x'],at['y']-where['y'])>1.35 and s['actor']['move']>30:
                self.walk(main)
                s=self.ready()
                if s['phase'] in ('won','lost'):
                    break
            hit=self.fire() if s['enemies'] else None
            if hit:
                self.report.setdefault('chapter2Shots',[]).append(hit)
            else:
                self.defend()
            self.save_report()
        self.report['chapter2Finish']=self.record('chapter 02 end')
        assert self.report['chapter2Finish']['phase']=='won',self.report['chapter2Finish']
        assert self.report['chapter2Finish']['car']['hp']>0 and history and history[-1]['convoyStep']>history[0]['convoyStep'],history
        next_stage=self.depart(2)
        assert next_stage['map3'] and not next_stage['cte'] and {'1','2'}.issubset(next_stage['cleared']),next_stage
        self.ready()
        self.capture('03-map3-handoff')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',default='http://127.0.0.1:3802/?field=cte2-pilot')
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--part',choices=['entry','campaign','retry','skip','dialogue'],default='campaign')
    parser.add_argument('--stage',type=int,default=1,choices=[1,2])
    parser.add_argument('--viewport',type=int,nargs=2,default=[1180,760],metavar=('WIDTH','HEIGHT'))
    parser.add_argument('--fixture',type=Path,help='A JSON [profileKey, savedProfileString] from a previous actual run')
    parser.add_argument('--run-rounds',type=int,default=24)
    parser.add_argument('--enemy-speed',type=int,choices=[1,2,3,4],default=1)
    parser.add_argument('--player-speed',type=int,choices=[1,2,3,4],default=1)
    parser.add_argument('--skip-repeated-captures',action='store_true',help='Reuse an earlier 01 camera and Continue check')
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    fixture=json.loads(args.fixture.read_bytes()) if args.fixture else None
    if args.stage==2 and not fixture:
        parser.error('stage 2 requires an actual exported checkpoint')
    with sync_playwright() as tool:
        browser=tool.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=CHROME)
        width,height=args.viewport
        context=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1)
        campaign=Campaign(context.new_page(),args.base,args.out)
        campaign.report.update(browser=browser.version,flags=CHROME,viewport=args.viewport)
        pilot='field=cte2-pilot' in args.base
        if pilot:
            old=json.loads((Path(__file__).with_name('fixtures')/'yeonmok-flat-xyz.json').read_text())['save']
            campaign.page.add_init_script(f"""if(!sessionStorage.getItem('cte2-evidence-legacy')){{
                localStorage.setItem({json.dumps(MAP3_PROFILE)},{json.dumps(old)});
                sessionStorage.setItem('cte2-evidence-legacy','1');}}""")
        try:
            if args.part=='entry':
                campaign.start(expect_stage=args.stage,fixture=fixture)
                campaign.report['layout']=campaign.scan()
                campaign.readers()
                campaign.ready()
                campaign.survey(args.stage)
            elif args.part in ('retry','skip','dialogue'):
                campaign.start(expect_stage=args.stage,fixture=fixture)
                if args.part=='retry':
                    campaign.ready()
                    campaign.retry()
                else:
                    initial=campaign.state()
                    assert initial['dialogue'],initial
                    if args.part=='dialogue':
                        campaign.reload_live(expect_cutscene=True)
                        campaign.capture(f'{args.stage:02}-dialogue-resumed')
                    campaign.readers(mode='skip' if args.part=='skip' else 'normal')
                    campaign.ready()
                    after=campaign.record('native reader returned control after '+args.part)
                    for key in ('round','shot','events','revision','bindingRevision'):
                        assert initial.get(key)==after.get(key),(key,initial,after)
                    if initial.get('car'):
                        for key in ('foot','hp','convoyStep'):
                            assert initial['car'][key]==after['car'][key],(key,initial,after)
            else:
                if args.stage==1:
                    campaign.stage_one(args.enemy_speed,args.player_speed,not args.skip_repeated_captures,fixture)
                else:
                    campaign.start(expect_stage=2,fixture=fixture)
                campaign.stage_two(args.run_rounds)
            assert not campaign.report['pageErrors'],campaign.report['pageErrors']
            if pilot:
                data=campaign.page.evaluate('''key=>[HonroTopview.profileKey,localStorage.getItem(key)]''',MAP3_PROFILE)
                assert data[0]!=MAP3_PROFILE and data[1]==old,data[0]
                campaign.report['legacyProfileUnchanged']=True
            campaign.report['complete']=True
        except Exception as failure:
            campaign.report['failure']=repr(failure)
            try:
                campaign.record('last visible state')
                campaign.capture('failure')
            except Exception as extra:
                campaign.report['diagnosticsFailure']=repr(extra)
            raise
        finally:
            campaign.save_report()
            browser.close()


if __name__=='__main__':
    main()
