"""Audit every selectable hero action and compare controlled outcomes in the shipped field."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

from review_campaign_terrain import open_stage


def run(page, url, output, cases_only=False):
    open_stage(page, url, 5)
    cases = page.evaluate(Path(__file__).with_name('projectile_cases.js').read_text())
    output.mkdir(parents=True, exist_ok=True)
    (output / 'outcomes.json').write_text(json.dumps(cases, ensure_ascii=False, indent=1))
    if cases_only:
        failed = {k:v for k,v in cases.items() if not v['pass']}
        if failed:
            raise AssertionError(failed)
        print(f'{len(cases)} focused outcomes passed')
        return
    ids = page.evaluate("Object.values(HONRO_CORE.SKILLS).filter(s=>/^[AMSO][0-9]+$/.test(s.id)&&!s.enemyOnly).map(s=>s.id)")
    catalog = page.evaluate("""()=>Object.values(HONRO_CORE.SKILLS).filter(s=>/^[AMSO]P?[0-9]+$/.test(s.id)&&!s.enemyOnly).map(s=>({id:s.id,name:s.name,desc:s.desc,mode:s.mode,passive:!!s.passive,policy:HONRO_CORE.PLAYER_RANGE_TUNING[s.id]?HONRO_CORE.flightPolicy(s):null}))""")
    (output / 'skills.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=1))
    rows = []
    output.mkdir(parents=True, exist_ok=True)
    for skill_id in ids:
      batch = page.evaluate("""id => {
      const C=HONRO_CORE,base=HonroApp.engine.b,rows=[];
      const s=C.SKILLS[id],passives=Object.values(C.SKILLS).filter(p=>p.cls===s.cls&&p.passive&&!p.enemyOnly);
      const items=C.EQUIPMENT_ITEMS.filter(it=>(!it.characterClass||it.characterClass===s.cls)&&(!C.EQUIPMENT_SKILL_OPTIONS[it.itemId]||C.EQUIPMENT_SKILL_OPTIONS[it.itemId].skills.includes(id)));
      for(const environment of ['calm','wind','field']){
        for(const angle of [0,45,90,135,180,-135,-90,-45])for(const power of [.12,.52,1]){
          const b=structuredClone(base),e=new HonroTopview.Engine(b),u=e.active;
          Object.assign(u,{cls:s.cls,loadout:[s.id],focus:10000,maxFocus:10000,ranks:{[s.id]:8},acted:false});
          b.mode='practice';b.wind=environment==='calm'?0:55;
          b.physics=C.makePhysics({gravity:{x:0,y:0},flow:{x:0,y:environment==='calm'?0:-75},
            regions:environment==='field'?[{id:'lateral-current',x:u.x-220,y:u.y-300,w:560,h:660,flow:{x:-280,y:190},dragScale:1.4}]:[]});
          const item=items[rows.length%items.length];
          if(environment!=='calm'){
            for(const ps of passives)u.ranks[ps.id]=8;
            if(item){u.equipmentIds=C.validateEquipmentIds([item.itemId],s.cls);b.honroEquipmentRewardRevision=2;}
          }
          const aim=e.predict(u,s,angle,power),fired=e.fire(s.id,angle,power);
          const roots=[...b.projectiles],p=roots[Math.floor(roots.length/2)],modes=new Set();
          let frames=0,impact=null;
          while(frames++<2000&&b.projectiles.length){
            for(const q of [...b.projectiles]){
              const before=q.mode;modes.add(q.mode);e.stepProjectile(q,C.STEP);
              if(q===p&&!impact&&(before!==q.mode||!b.projectiles.includes(q)||q.returning||q.wraithState==='manifest'))impact={x:q.x,y:q.y};
            }
          }
          const error=impact?Math.hypot(aim.x-impact.x,aim.y-impact.y):null;
          rows.push({id:s.id,name:s.name,environment,angle,power,items:u.equipmentIds||[],fired,frames,modes:[...modes],error,
            pass:fired&&!b.projectiles.length&&(error===null||error<.05)&&(!p?.body||e.grounded(u))});
        }
      }
      return rows;
    }""", skill_id)
      rows.extend(batch)
      print(skill_id, len(rows), flush=True)
    output.mkdir(parents=True, exist_ok=True)
    report = {'chapter': 5, 'cases': cases, 'casts': rows}
    (output / 'projectiles.json').write_text(json.dumps(report, ensure_ascii=False, indent=1))
    failed = [k for k, v in cases.items() if not v['pass']] + [r for r in rows if not r['pass']]
    if failed:
        raise AssertionError(failed)
    print(f'{len(rows)} casts, {len(cases)} outcome comparisons passed')


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--cases-only', action='store_true')
    cli.add_argument('--base', required=True)
    cli.add_argument('--out', required=True, type=Path)
    args = cli.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'), args=['--no-sandbox'])
        run(browser.new_page(), args.base, args.out, args.cases_only)
