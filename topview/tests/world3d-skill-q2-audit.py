import argparse, base64, json, math, os
from pathlib import Path
from playwright.sync_api import sync_playwright
def capture_event(skill,row):
    kinds={'A10':'worldDamage','M05':'lightningBolt','M07':'worldDamage','M09':'ring','M10':'ring','M12':'worldSkillShape',
           'M14':'worldSkillShape','M15':'worldSkillShape','M99':'worldDamage','O12':'worldDamage','O13':'ring','O14':'eaterSwallow',
           'O15':'worldDamage','O16':'worldDamage','S05':'worldSkillShape','S08':'worldDamage'}
    ground=next((x[0] for x in row['events'] if x[1]==kinds.get(skill,'worldDamage') and x[2]!='preview-caster'),None)
    if ground is None:ground=next((x[0] for x in row['events'] if x[1] in ('worldImpact','worldLanding','fireBloom','swordCut')),2.15)
    return min(6.5,ground+(.16 if skill in ('O14','M05','M09','M10','M99') else .075))

def check(skill,rank,row):
    events=row['events']
    damage=[x for x in events if x[1]=='worldDamage' and x[2] and x[2].startswith('preview-target')]
    victims={e[2] for e in damage}
    fx={x[1] for x in events}
    projectiles=[p for p in row['projectiles'] if p['skill']==skill]
    own=[c for c in row['castsLog'] if c['owner']=='preview-caster']
    states=row['states']
    caster=states.get('preview-caster',{})
    ally=next((u for u in row['final'] if u['id']=='preview-ally'),{})
    all_states={t for u in states.values() for t in u['touched']}
    modes={m for p in projectiles for m in p['modes']}
    moved=any(math.dist(list(a['at'].values()),list(b['at'].values()))>.10
              for a,b in zip(row['initial'],row['final']) if a['id']==b['id'] and a['id']!='preview-caster')
    rebuilt={s['skill']:s for s in row['stakes']}
    summon=lambda kind:any(u.get('summoned')==kind for u in row['final'])
    hits=bool(damage)
    contact=next((a for a in row['hpChanges'] if a['lost']>0 and a['target']=='preview-target-0'),{})
    path=next(iter(projectiles),{})
    covered=path.get('crossed',[])
    first_target=row['final'][1] if len(row['final'])>1 else {}
    outcomes={
      'A01':(hits and 'arrowLodged' in fx,'직접 명중과 실제 화살 부착'),
      'A02':(len(victims)>=2,'한 화살이 일렬 표적을 관통'),
      'A03':(len(victims)>=2,'접촉 뒤 다른 표적으로 연쇄'),
      'A04':(len(projectiles)>1 and hits,'정상 충전 발사에서 산개탄과 실제 명중'),
      'A05':(hits and any(q['skill']=='A05' and q['speedChange']>0 for q in row.get('physics',[])),'실제 피해와 표적 충격 후 속도 변화'),
      'A06':(hits and contact.get('focusGain',0)>0 and contact.get('healed',0)>0,'명중한 물리 스텝에서 시전자의 체력과 기력을 회수'),
      'A07':(hits and 'arrowLodged' in fx,'쇄암시 중심 타격과 실제 부착'),
      'A08':(len(projectiles)>1 and hits,'철화 파편의 분출 및 피해'),
      'A09':(hits and row.get('directCover') and path.get('peak',0)>4 and 'arrowLodged' in fx,'가려진 표적에 고각으로 도달해 실제 직격'),
      'A10':('prepared' in all_states and [c['id'] for c in own[:2]]==['A10','A14'] and hits,'정심 상태 뒤 실제 강화 화살'),
      'A11':(hits and any(p.get('peak',0)>=2 for p in projectiles),'큰 낙차와 실제 단일 타격'),
      'A12':(hits and any(p.get('returned') for p in projectiles),'실제 귀환 궤적과 피해'),
      'A13':(hits and abs(path.get('turn',0))>.08,'실제 비행 중 수평으로 방향을 바꾸어 명중'),
      'A14':(hits and 'arrowLodged' in fx,'멀리서 실제 급소시 명중'),
      'A15':(len(projectiles)==8 and len(victims)>=2,'모탄 1·자탄 7, 다대상 피해'),
      'A99':(hits and 'arrowLodged' in fx,'절명시 장거리 명중'),
      'M01':(hits and 'qiBurst' in fx,'압축파 실제 직격'),
      'M02':(row['follow'] and hits and 'frostBloom' in fx and 'slowed' in all_states,'빙호 반사·수동 기폭 및 감속'),
      'M03':(hits and 'worldSkillShape' in fx,'구면 파면의 실제 명중'),
      'M04':(hits and 'lightningBolt' in fx,'착탄에서 실제 뇌호 방전'),
      'M05':(len(victims)>=2 and 'lightningBolt' in fx,'천뢰호의 다대상 수직 타격'),
      'M06':(hits and 'fireBloom' in fx,'구형 화염 폭발 및 실제 HP 감소'),
      'M07':('M07' in rebuilt and hits and 'burst' in fx,'진목 설치·적 턴 접근·파진 피해'),
      'M08':('M08' in rebuilt and hits and moved and states.get('preview-target-0',{}).get('moveMin')==0,'접근과 접촉 피해·이동 종료'),
      'M09':(row['follow'] and sum(s['skill']=='M09' for s in row['stakes'])==2 and
              math.dist(list(row['initial'][0]['at'].values()),list(row['final'][0]['at'].values()))>2,'연결된 쌍 진목으로 실제 축지'),
      'M10':(ally.get('hp',0)>250 and ally.get('focus',0)>45 and 'M10' in rebuilt,'실제 부상 동행의 체력·기력 회복'),
      'M11':(hits and 'worldSkillShape' in fx and (rank==1 or len(damage)>len(victims)),'벽 반사·실제 왕복 피해, 8경지 중첩 표적에 두 번 타격'),
      'M12':(len(victims)>=2 and 'worldSkillShape' in fx and 'preview-target-3' not in victims,'사면체 유효 모서리·면 타격과 바깥 제외'),
      'M13':(hits and sum(e[1]=='fireBloom' for e in events)>2,'연속 실제 착탄과 피해'),
      'M14':(victims=={'preview-target-0'} and 'worldSkillShape' in fx,'둥근 띠가 중앙을 비우고 타격'),
      'M15':(hits and 'preview-target-2' not in victims and 'worldSkillShape' in fx,'팔괘 기벽과 높은 표적 제외'),
      'M99':(rebuilt.get('M99',{}).get('active') and len(damage)>len(victims) and
              'preview-target-2' not in victims and 'slowed' in all_states,'접근 후 활성화·감속·실제 경계 타격'),
      'S00':(hits and 'swordCut' in fx,'평참 실피격'),
      'S01':(hits and 'worldLanding' in fx,'도약 후 실제 착지 타격'),
      'S02':(hits and bool(own) and own[0]['before']['hp']>own[0]['after']['hp'],'사생참 체력 소비와 적 HP 감소'),
      'S03':(hits and 'swordCut' in fx,'횡참 sector 타격'),
      'S04':(hits and row['follow'] and path.get('peak',0)-path.get('last',{}).get('z',0)>1.5 and 'worldLanding' in fx,'상판에서 1.5m 이상 수동 급강하 후 착지 피해'),
      'S05':(len(victims)>=3 and len(damage)==len(victims) and 'worldSkillShape' in fx,'회전 한 번으로 주위 세 표적 타격'),
      'S06':(hits and 'worldLanding' in fx and 'swordCut' in fx,'이동 경로 회전 베기와 착지'),
      'S07':(len(damage)>=2 and 'swordCut' in fx,'실제 연속 베기'),
      'S08':('martialGuard' in caster.get('touched',[]) and hits and any(x[2]=='preview-caster' for x in events if x[1]=='worldDamage'),'적 공격 수신·응수세 반격'),
      'S09':(hits and bool(projectiles),'반달 검기의 실제 비행과 피해'),
      'S10':(hits and moved and 'inkLine' in fx,'실제 견인 이동 및 검기의 타격'),
      'S11':(len(victims)>=2 and len(projectiles)==1,'검기의 실제 관통'),
      'S12':(len(damage)>=2 and len(projectiles)==1,'여러 공전 검기의 실제 타격'),
      'S13':(hits and row['follow'] and [x['id'] for x in own[:2]]==['S13','S00'],'파진연격 착지 뒤 실제 평참 후속'),
      'S14':(hits and 'worldSkillShape' in fx,'검압 실제 종점 피해'),
      'S15':(hits and 'worldLanding' in fx,'지면 돌격과 타격·착지'),
      'O01':(hits and 'burst' in fx,'혼령탄 비행과 직접 명중'),
      'O02':(hits and '산길 전석' in covered and path.get('passedTarget'),'바위를 통과하고 대상을 스친 뒤 비행을 계속함'),
      'O03':(hits and 'spiritRain' in modes and len(projectiles)==8,'원혼비 7기와 실제 피해'),
      'O04':(hits and 'wood-1-3' in covered and victims=={'preview-target-0'},'물리 장벽을 통과해 처음 만난 표적에서 정지'),
      'O05':(hits and any(p.get('returned') or 'wraithReturn' in p['modes'] for p in projectiles),'돌아오는 혼령의 피해'),
      'O06':(hits and bool({'curseAttack','curseArmor'}&all_states),'쇠약의 실제 상태와 피해'),
      'O07':(hits and bool({'betrayalUntil','curseDebuff'}&all_states),'증오의 실제 상태와 피해'),
      'O08':(hits and 'manifested' in all_states and row['follow'],'혼령의 현형·후속 탄'),
      'O09':(hits and 'enthrall' in all_states and first_target.get('side')==1 and not first_target.get('enthrall')
              and any(a['owner']=='preview-target-0' and a['target']=='preview-target-1' and a['lost']>0 for a in row['hpChanges']),
              '편입된 대상의 실제 공격, 사역 종료와 원래 진영 복귀'),
      'O10':(hits and 'earthbind' in all_states and row['follow'],'지박 상태·후속 혼령탄'),
      'O11':(summon('stalker') and hits and any(m['dy']>1.2 for m in row['summonMoves'].values())
              and any(a['owner'].startswith('summon-') and a['lost']>0 for a in row['hpChanges']),'배회령의 실제 남북 이동과 소환 귀속 피해'),
      'O12':(summon('lantern') and len(victims)>=(1 if rank<4 else 2),'등불귀의 실제 경지별 추적 공격'),
      'O13':(summon('warden') and states.get('preview-ally',{}).get('shieldMax',0)>0 and ally.get('hp',0)>250,'호혼령의 실제 회복과 아군 방호'),
      'O14':('eaterSwallow' in fx and 'eaterRelease' in fx and
              'eaterTransferred' in all_states and not any(u.get('captured') for u in row['final']),
              '먹귀 실제 포획·HP 전달·만료 방출'),
      'O15':(summon('echo') and row['follow'] and any(p.get('echo') for p in row['projectiles']) and len(damage)>=2,'반향령과 본체의 교차 공격'),
      'O16':(len(projectiles)==(11 if rank==1 else 15) and len(damage)>=2,'만혼귀결의 실제 자혼령 수와 귀결 피해')
    }
    ok,required=outcomes[skill]
    impulses=[receipt for receipt in row.get('physics',[]) if receipt.get('skill')==skill]
    finite=all(math.isfinite(receipt['magnitude']) and math.isfinite(receipt['speedChange']) for receipt in impulses)
    physical=any(receipt['speedChange']>0 for receipt in impulses)
    if 'physics' in row and skill in ('A02','A05','A07','M05','M07','M13','M99','S10','S14',
                                      'O01','O02','O03','O04','O05','O11','O12','O16'):
        ok=ok and physical
    if skill in ('S07','O06','O07','O08','O09','O10','O13'):ok=ok and not physical
    if skill=='O15':
        echo=[q['magnitude'] for q in row.get('physics',[]) if q.get('skill')=='O01' and q['speedChange']>0]
        ok=ok and len(echo)>=2 and math.isclose(echo[1],.45*echo[0],abs_tol=1e-6)
    return {'pass':bool(ok and finite and row['fired'] and row['rank']==rank and row['sourceStable']),
            'expected':required,'victims':sorted(victims),'actualHitCount':len(damage),'states':sorted(all_states)}

args=argparse.ArgumentParser()
args.add_argument('--port',type=int,default=49881);args.add_argument('--native',action='store_true');args.add_argument('--out',type=Path,required=True);args.add_argument('--ids');args.add_argument('--capture',action='store_true');args=args.parse_args()
args.out.mkdir(exist_ok=True,parents=True)
if args.capture:(args.out/'preview').mkdir(exist_ok=True)
with sync_playwright() as pw:
    flags=[] if os.name=='nt' else [
        '--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=flags)
    page=b.new_page(viewport={'width':1180,'height':840})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    entry='' if args.native else 'topview/world3d.html?shake=0'
    page.goto(f'http://127.0.0.1:{args.port}/{entry}',wait_until='domcontentloaded')
    if args.native:
        page.wait_for_function('!!globalThis.HonroApp?.profile&&!!globalThis.HonroTopview?.world3d',timeout=65000)
        page.evaluate("async()=>{await HonroCampaignLoader.ensureStage(1);HonroApp.launch(1,true,'A01');}")
        page.wait_for_function('HonroApp.training&&!!globalThis.HonroSkillPreview',timeout=65000)
    else:
        page.locator('.honro-title [data-action=training]').click(timeout=60000)
        page.wait_for_function('HonroApp.scene?.worldStats.frame>1',timeout=60000)
        page.locator('[data-training-action=apply]').click()
    page.evaluate("""()=>{
      window.advanceQ2=HonroSkillPreview.tick;
      HonroSkillPreview.tick=(a,p,dt)=>p.spatial?undefined:advanceQ2(a,p,dt);
    }""")
    ids=args.ids.split(',') if args.ids else page.evaluate("""()=>[...Object.values(HONRO_CORE.SKILLS).filter(
      x=>!x.enemyOnly&&!x.passive&&HONRO_CORE.CLASS_IDS.includes(x.cls)&&x.id in HonroSkillPreview.scenarios).map(x=>x.id)]""")
    if not args.ids: assert len(ids)==64,ids
    registry=page.evaluate("""()=>{
      const C=HONRO_CORE;
      return {passives:C.TALENTS.filter(t=>t.passive).map(t=>({id:t.id,name:C.SKILLS[t.id].name,
        values:Array.from({length:8},(_,i)=>C.skillEffectRows(t.id,i+1))})),
        equipment:C.EQUIPMENT_EFFECTS.map(({effectId,targetSkills,params,limits,implementation,implementationNote})=>
          ({effectId,targetSkills,params,limits,implementation,implementationNote}))};
    }""")
    assert len(registry['passives'])==20 and len(registry['equipment'])==32,registry
    (args.out/'registry.json').write_text(json.dumps(registry,ensure_ascii=False,indent=2),encoding='utf8')
    results={}
    for id in ids:
      levels=(1,) if id in ('A01','M01','S00','O01') else (1,8)
      for rank in levels:
        page.evaluate("""([id,rank])=>{
          const a=HonroApp,s=HONRO_CORE.SKILLS[id],h=a.engine.b.heroes[s.cls];
          window.qaBefore=JSON.stringify([a.engine.b,a.profile,localStorage]);
          a.talent(id,null,{...h,ranks:{...h.ranks,[id]:rank}});
        }""",[id,rank])
        try:
          page.wait_for_function('HonroApp.preview?.spatial&&HonroApp.preview?.e',timeout=7000)
        except Exception:
          results[f'{id}-{rank}']={'noPreview':True}
          page.evaluate('HonroApp.close()')
          continue
        row=page.evaluate("""()=>{
          const a=HonroApp,p=a.preview,e=p.e,b=p.b;
          p.hold=true;p.view.draw=()=>p.stats;
          const h=()=>b.units.map(u=>({id:u.id,side:u.side,at:e.actorWorld(u),hp:u.hp,shield:u.shield,focus:u.focus,move:u.moveLeft,
            dead:u.dead,curse:u.curseOwner,enthrall:u.enthrall,manifestedUntil:u.manifestedUntil,betrayalUntil:u.betrayalUntil,curseDebuff:u.curseDebuff,
            states:['enthrall','weaken','curse','grudge','bound','slowed','earthbind','eaterCapturedBy','eaterTransferred','eaterCaptureCount','eaterReleased',
              'prepared','martialGuard','curseAttack','curseArmor','manifested','curseDebuff','weakness','weakenedUntil','betrayalUntil','meleeFollow','ward','soulAffinityBonus','formation'].filter(k=>u[k]),
            summoned:u.summonKind,feints:u.defenseBroken,captured:u.eaterCapturedBy,transfer:u.eaterTransferred}));
          const baseline=h(),events=[],projectiles={},casts=[],states={},stages=new Set(),turns=new Set(),
            hpChanges=[],summonMoves={},measureCover=['A09','O02','O04'].includes(p.id),target=e.unit('preview-target-0');
          const reference=p.id==='A09'?HONRO_CORE.SKILLS.A01:p.skill;
          const referencePower=p.id==='A09'?.40:p.aim.power;
          const directCover=measureCover&&target?e.sweepTerrain(e.projectileOrigin(p.hero,reference,p.aim.angle,referencePower,0).xyz,e.aimWorld(target),0)?.id:null;
          const hurt=e.hurt.bind(e);
          e.hurt=(victim,amount,owner,...rest)=>{
            const source=e.unit(owner),hp=victim.hp,focus=source?.focus,life=source?.hp;
            const result=hurt(victim,amount,owner,...rest);
            if(victim.hp<hp)hpChanges.push({owner,target:victim.id,lost:hp-victim.hp,existence:result,
              focusGain:(source?.focus??0)-(focus??0),healed:(source?.hp??0)-(life??0)});
            return result;
          };
          const fire=e.fire.bind(e);e.fire=(id,...args)=>{
            const owner=e.active?.id,before={hp:e.active?.hp,focus:e.active?.focus};
            const ok=fire(id,...args);
            if(ok)casts.push({id,owner,before,after:{hp:e.unit(owner)?.hp,focus:e.unit(owner)?.focus},cost:b.cast?.cost});
            return ok;
          };
          const physics=[];
          if(e.worldBodies){
            const impulse=e.worldBodies.impulse;
            e.worldBodies.impulse=(unit,j,cause)=>{
              const before={...(unit.hpx?.velocity??{x:0,y:0,z:0})};
              const applied=impulse(unit,j,cause);
              const after=unit.hpx?.velocity??before;
              physics.push({skill:cause?.skill,owner:cause?.owner,target:unit.id,magnitude:Math.hypot(j.x,j.y,j.z),
                speedChange:Math.hypot(after.x-before.x,after.y-before.y,after.z-before.z)});
              return applied;
            };
          }
          const receive=e.onEvent;
          e.onEvent=ev=>{
            if(ev.type==='fx'){
              events.push([p.age,ev.name,ev.hit?.targetId??ev.targetId??ev.actorVisual?.targetId??null,
                ev.hit?.actual??ev.damage??null,ev.impact?.mode??ev.actorVisual?.kind??null,ev.xyz??null,ev.text?.slice?.(0,225)??null]);
            }
            receive(ev);
          };
          e.onWorldFlight=(q,at)=>{const f=projectiles[q.id]??={id:q.id,skill:q.skill,from:at,last:at,modes:[]};
            if(!f.modes.includes(q.mode))f.modes.push(q.mode);
            if(measureCover&&f.last){
              const cover=e.sweepTerrain(f.last,at,0);
              if(cover&&!(f.crossed??=[]).includes(cover.id))f.crossed.push(cover.id);
              if(p.id==='O02'&&target)f.passedTarget||=(at.x-e.actorWorld(target).x)*at.vx>7;
            }
            if(p.id==='A13'){
              const bearing=Math.atan2(at.vy,at.vx),start=f.bearing??=bearing;
              const turn=Math.atan2(Math.sin(bearing-start),Math.cos(bearing-start));
              if(Math.abs(turn)>Math.abs(f.turn??0))f.turn=turn;
            }
            f.last={x:at.x,y:at.y,z:at.z};
            f.peak=Math.max(f.peak??at.z,at.z);f.bounces=Math.max(f.bounces??0,q.bounces??0);
            f.returned||=!!q.returning||q.wraithState==='return';f.chain=Math.max(f.chain??0,q.chain??0);
            f.echo||=!!q.echoSource;
          };
          const begin=performance.now();
          const steps=p.id==='O09'?1560:['M08','M99'].includes(p.id)?1000:410;
          for(let i=0;i<steps;i++){
            advanceQ2(a,p,1/60);
            for(const q of b.projectiles){
              const f=projectiles[q.id]??={id:q.id,skill:q.skill,from:q.xyz,last:q.xyz,modes:[]};
              if(!f.modes.includes(q.mode))f.modes.push(q.mode);
            }
            if(p.fired&&(i%3===0||b.phase==='summon')){
              stages.add(b.phase);turns.add(b.round);
              for(const u of h()){
                if(u.summoned){
                  const m=summonMoves[u.id]??={from:u.at,dx:0,dy:0,dz:0};
                  for(const dim of ['x','y','z'])m['d'+dim]=Math.max(m['d'+dim],Math.abs(u.at[dim]-m.from[dim]));
                }
                const s=states[u.id]??={touched:[],hpMin:u.hp,shieldMax:u.shield,focusMin:u.focus,moveMin:u.move};
                s.hpMin=Math.min(s.hpMin,u.hp);
                s.hpMax=Math.max(s.hpMax??u.hp,u.hp);s.focusMax=Math.max(s.focusMax??u.focus,u.focus);
                s.shieldMax=Math.max(s.shieldMax,u.shield);
                s.focusMin=Math.min(s.focusMin,u.focus);s.moveMin=Math.min(s.moveMin,u.move);
                for(const t of u.states)if(!s.touched.includes(t))s.touched.push(t);
              }
            }
          }
          return {ms:Math.round(performance.now()-begin),id:p.skill.id,rank:p.rank,fired:p.fired,follow:p.follow,casts:p.casts,aim:p.aim,
            initial:baseline,final:h(),castsLog:casts,states,events,projectiles:Object.values(projectiles),stages:[...stages],turns:[...turns],
            predicted:p.pred.affected,stakes:b.stakes,directCover,hpChanges,summonMoves,
            physics:e.worldBodies?physics:undefined,sourceStable:qaBefore===JSON.stringify([a.engine.b,a.profile,localStorage])};
        }""")
        row['audit']=check(id,rank,row)
        results[f'{id}-{rank}']=row
        hit=[r for r in row['events'] if r[1]=='worldDamage']
        print(id,rank,'casts',row['casts'],'hits',len(hit),'fx',','.join(sorted({r[1] for r in row['events']})),'proj',len(row['projectiles']),
          'end',len(row['stakes']),[u.get('summoned') for u in row['final'] if u.get('summoned')],flush=True)
        page.evaluate('HonroApp.close()')
        if args.capture and rank==(levels[-1]):
            event=capture_event(id,row)
            page.evaluate("""([id,rank])=>{
              const a=HonroApp,s=HONRO_CORE.SKILLS[id],h=a.engine.b.heroes[s.cls];
              a.talent(id,null,{...h,ranks:{...h.ranks,[id]:rank}});
            }""",[id,rank])
            page.wait_for_function('HonroApp.preview?.spatial&&HonroApp.preview?.e',timeout=15000)
            data=page.evaluate("""target=>{
              const a=HonroApp,p=a.preview;p.hold=true;
              for(let i=0;i<200&&p.age<target;i++)advanceQ2(a,p,1/30);
              return p.canvas.toDataURL('image/jpeg',.79);
            }""",event)
            (args.out/'preview'/f'{id}.jpg').write_bytes(base64.b64decode(data.split(',',1)[1]))
            page.evaluate('HonroApp.close()')
        (args.out/'receipts.json').write_text(json.dumps(results,ensure_ascii=False,separators=(',',':')),encoding='utf8')
    (args.out/'errors.json').write_text(json.dumps(errors,ensure_ascii=False),encoding='utf8')
    assert not errors,errors
    failed=[key for key,row in results.items() if not row.get('audit',{}).get('pass')]
    print(f'{len(results)-len(failed)}/{len(results)} effect checks, {len(ids)} active skills',flush=True)
    if failed:raise SystemExit('Unverified effects '+', '.join(failed))
