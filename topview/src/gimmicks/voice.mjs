// What the party says of the ground: the first time a thing that one shot can
// let go comes into view, somebody reads it aloud. Later, on any field, one
// short remark when several foes have gathered where it would fall. They say
// what they see; whether to shoot stays with the player.
const alone={
  'log-pile':'통나무를 밧줄 하나로 묶어 놨군. 줄을 맞히면 비탈 아래로 다 쏟아지겠어.',
  'trap-boulder':'저 바위, 잔돌 하나에 걸려 있군. 한 발이면 그대로 굴러 내려가겠어.',
  'trap-snag':'부러진 가지가 나무에 걸려 있군. 밑에 들어섰을 때 맞히면 그 위로 떨어지겠어.',
  'trap-deadwood':'밑동이 다 썩은 나무야. 한 발 세게 먹이면 저편으로 넘어가겠어.',
  'trap-column':'밑이 삭은 석순이군. 한 발 세게 먹이면 저편으로 무너지겠어.',
  'trap-load':'돌짐을 높이 매달아 뒀군. 밑에 들어섰을 때 밧줄을 맞히면 그 위로 떨어지겠어.',
  'trap-bell':'종이 아직 매달려 있군. 떨어뜨리면 그 울림에 둘레가 다 비틀거리겠어.',
  'trap-oil':'기름독이야. 화살 한 대면 터지면서 둘레를 다 밀쳐 내겠군.',
  edge:'벼랑 끝에 붙어 섰군. 밀어내기만 해도 떨어지겠어.',
};
const together={
  'log-pile':[['설오','통나무를 밧줄 하나로 묶어 놨습니다. 줄을 맞히면 비탈 아래로 다 쏟아지겠어요.'],['담허','저 통나무는 줄 하나로 버티고 있군. 줄을 맞히면 비탈 아래로 다 쏟아질 걸세.']],
  'trap-boulder':[['휘겸','저 바위는 잔돌 하나에 걸려 있소. 맞히면 그대로 굴러 내려갈 것이오.'],['설오','저 바위, 잔돌 하나에 걸려 있습니다. 맞히면 굴러 내려가겠어요.']],
  'trap-snag':[['담허','부러진 가지가 나무에 걸렸군. 밑에 들어섰을 때 맞히면 그 위로 떨어질 걸세.'],['설오','부러진 가지가 나무에 걸려 있습니다. 맞히면 밑으로 떨어지겠어요.']],
  'trap-deadwood':[['휘겸','밑동이 다 썩은 나무요. 세게 치면 저편으로 넘어갈 것이오.'],['설오','밑동이 다 썩은 나무입니다. 세게 맞히면 저편으로 넘어가겠어요.']],
  'trap-column':[['담허','밑이 삭은 석순일세. 세게 치면 저편으로 무너질 걸세.'],['설오','밑이 삭은 석순입니다. 세게 맞히면 저편으로 무너지겠어요.']],
  'trap-load':[['담허','돌짐을 높이 매달아 뒀군. 밑에 들어섰을 때 밧줄을 맞히면 그 위로 떨어질 걸세.'],['설오','위에 돌짐이 매달려 있습니다. 밧줄을 맞히면 밑으로 떨어지겠어요.']],
  'trap-bell':[['소단','저 종, 줄이 다 낡았어요. 떨어지면 그 울림에 가까이 있는 것들은 한동안 비틀거릴 거예요.'],['담허','종이 아직 매달려 있군. 떨어뜨리면 그 울림에 둘레가 다 비틀거릴 걸세.']],
  'trap-oil':[['설오','기름독입니다. 화살 한 대면 터지면서 둘레를 다 밀쳐 내겠어요.'],['담허','기름독일세. 불씨 하나면 둘레가 다 날아가겠군.']],
  edge:[['담허','저놈은 벼랑 끝에 섰네. 밀어내기만 해도 떨어질 걸세.'],['휘겸','벼랑 끝에 붙어 섰소. 밀어내기만 해도 떨어질 것이오.']],
};
const gathered={
  'log-pile':{solo:'통나무 아래로 모였군.',휘겸:'통나무 아래로 모여들었소.'},
  'trap-boulder':{solo:'바위 바로 아래 들어섰군.',담허:'바위 바로 아래 들어섰네.'},
  'trap-snag':{solo:'걸린 가지 밑에 모여 있군.',담허:'걸린 가지 밑에 모여 있네.'},
  'trap-deadwood':{solo:'썩은 나무 곁에 모여 있군.',휘겸:'썩은 나무 곁에 모여 있소.'},
  'trap-column':{solo:'석순 곁에 모여 있군.',담허:'석순 곁에 모여 있네.'},
  'trap-load':{solo:'돌짐 밑에 모여 있군.',담허:'돌짐 밑에 모여 있네.'},
  'trap-bell':{solo:'종 가까이 모여 있군.',소단:'종 가까이 모여 있어요.'},
  'trap-oil':{solo:'기름독 곁에 모여 있군.',설오:'기름독 곁에 모여 있습니다.'},
};
export const LINES={alone,together,gathered};
const SIGHT=27,PAUSE=2;
const flat=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const under=(site,p)=>{
  const at=site.at??site,d=flat(at,p);
  if(site.law==='roll')return d>1.5&&d<15&&p.z<site.z-1;
  if(site.law==='topple')return d<(site.tall??5)*(site.scale??1);
  return d<(site.reach??site.radius??3)*.9;
};
/** Solid ground ends just behind them, seen from here. */
export function onTheEdge(world,from,p){
  const d=flat(from,p);
  if(d<2||d>22)return false;
  const ux=(p.x-from.x)/d,uy=(p.y-from.y)/d;
  return [1.3,2.2].some(r=>{
    const floor=world.support(p.x+ux*r,p.y+uy*r,p.z+.6);
    return !floor||floor.z<p.z-3;
  });
}
/** What is worth saying now, or null. `learnt` holds the lessons already heard. */
export function remark({world,b,eye,foes,learnt,sees}){
  const broken=new Set((b.sceneryDamage??[]).map(d=>d.id));
  const sites=[...world.gimmicks?.sites.values()??[]].filter(s=>!broken.has(s.id)&&!b.m1?.logs?.[s.id]&&flat(s,eye)<SIGHT)
    .sort((a,c)=>flat(a,eye)-flat(c,eye)).filter(s=>sees({x:s.x,y:s.y,z:s.z+1.6}));
  const fresh=sites.find(s=>!learnt(s.asset));
  if(fresh)return {kind:fresh.asset,lesson:fresh.asset};
  if(!learnt('edge')&&foes.some(p=>onTheEdge(world,eye,p)&&sees({...p,z:p.z+1})))return {kind:'edge',lesson:'edge'};
  if(b.honroState?.fieldVoice?.gathered)return null;
  const ripe=sites.find(s=>foes.filter(p=>under(s,p)).length>=2);
  return ripe?{kind:ripe.asset,gathered:true}:null;
}
export function lineFor(found,present){
  if(present.length===1&&present[0]==='설오')return ['설오',found.gathered?gathered[found.kind].solo:alone[found.kind]];
  if(found.gathered){
    const row=gathered[found.kind],who=present.find(name=>row[name]);
    return who?[who,row[who]]:null;
  }
  return together[found.kind].find(([who])=>present.includes(who))??null;
}

const showing=new WeakMap();
/** One card on the shared battlefield subtitle. Returns true while it is up. */
export function tick(app,now,node){
  const e=app.engine,b=e?.b,world=app.scene?.fieldWorld;
  if(!node||!world||app.training||b.honroCustom||app.done||app.dialogue||app.modal?.classList.contains('open')||document.hidden)return false;
  const barks=globalThis.HonroStoryBarks,shown=showing.get(b);
  if(shown){
    if(now<shown.until){barks.present(node,app,shown.line,shown.id,()=>{shown.until=now;});return true;}
    showing.delete(b);
  }
  if(b.side!==0||!app.canInput?.()||app.charging||!e.active?.hpx)return false;
  const memory=(b.honroState??={}).fieldVoice??={round:-9,gathered:false};
  if(b.round-memory.round<PAUSE&&memory.round>=0)return false;
  const watch=app.fieldVoiceWatch??={};
  // A breath after taking the turn, and not on every frame.
  if(watch.unit!==e.active.id||watch.b!==b||watch.round!==b.round)Object.assign(watch,{b,unit:e.active.id,round:b.round,at:now+900});
  if(now<watch.at)return false;
  watch.at=now+500;
  const foot=e.active.hpx.position,eye={x:foot.x,y:foot.y,z:foot.z+1.5};
  const seen=app.profile.seen,key=id=>'field-law-v1-'+id;
  const found=remark({world,b,eye,learnt:id=>!!seen[key(id)]||id==='log-pile'&&!!b.honroMarkers?.some(m=>m.id==='trace-logs'&&m.collected),
    foes:b.units.filter(u=>u.side===1&&!u.dead&&u.hpx).map(u=>u.hpx.position),
    sees:p=>!e.sweepTerrain(eye,p,0,face=>face.kind!=='water'&&face.kind!=='prop')});
  if(!found)return false;
  const present=['설오','담허','휘겸','소단'].filter(who=>app.speakerUnits(who).some(u=>u.side===0&&!u.dead&&u.hp>0));
  const line=lineFor(found,present);
  if(!line)return false;
  memory.round=b.round;if(found.gathered)memory.gathered=true;
  if(found.lesson)seen[key(found.lesson)]=true;
  const id='field-'+(found.gathered?'gathered-':'')+found.kind;
  showing.set(b,{line,id,until:now+barks.duration(line)+900});
  app.dirty=true;globalThis.HonroStory?.save(app);
  return true;
}
