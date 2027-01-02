// 촬영장: 테이크 한 벌(takes.mjs)을 연습과 본촬영이 함께 쓴다.
import path from 'node:path';import {stage} from './cap.mjs';import {hands} from './hand.mjs';
export function kit(page,r){
  const ev=(f,...a)=>page.evaluate(f,...a),h=hands(page,r);
  const blind=async v=>{r.mute=v;await ev(v=>{__cap.blind=v;},v);};
  const run=s=>r.run(s);
  const skip=async()=>{let n=0;for(;n<40;n++){const s=await ev(()=>{const a=HonroApp;if(a.dialogue){HonroStory.finish(a);return 'd';}if(a.scene?.cutscene||a.scene?.priorityCamera)return 'c';return a.canInput()||a.engine.flow?'ok':'w';});await r.run(.3);if(s==='ok'&&n>1)break;}return n;};
  const k={page,r,ev,h,run,skip,blind,
    // 소란(획득 알림, 첫 말풍선)이 가신 뒤에 시작한다.
    async ready({hero,skill,lock=true,hud=true,settle=7}={}){await skip();await run(settle);await ev(([hero,skill,lock,hud])=>{__h.hud(hud);if(hero){const u=HonroApp.engine.b.units.find(u=>u.side===0&&u.cls===hero);u&&__h.pick(u.id);}if(skill)__h.skill(skill);if(lock)__h.lock();},[hero,skill,lock,hud]);await run(.6);},
    put:(id,x,y,face,z)=>ev(([id,x,y,f,z])=>__h.put(id,x,y,z??Infinity,f),[id,x,y,face,z]),
    hero:c=>ev(c=>HonroApp.engine.b.units.find(u=>u.side===0&&u.cls===c)?.id,c),
    solve:(id,o)=>ev(([id,o])=>__h.solve(id,o),[id,o??{}]),
    foes:()=>ev(()=>__h.foes()),
    async shoot(angle,elev,power,{aim=1.1,hold=.25,after=.6,max=12,each}={}){await h.aim(angle,elev,aim,{each});await run(hold);await h.charge(power,each);await h.release();await run(.3);
      await h.until(()=>!HonroApp.scene.artilleryAttack&&HonroApp.engine.b.phase!=='flight'&&HonroApp.engine.b.phase!=='review',max,after);},
  };return k;
}
export async function open(page,t){await stage(page,t.stage,{level:t.level,skills:t.skills,rank:t.rank});}
export const script=path.join(import.meta.dirname,'hands.js');
