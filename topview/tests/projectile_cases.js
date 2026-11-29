// Controlled comparisons on a walkable lane in the loaded campaign chapter.
// Each cast uses a private copy of the same battle and native RNG.
() => {
  const C=HONRO_CORE, source=HonroApp.engine.b, space=HonroTopview.space, results={};
  const aim=(e,u,p)=>{const a=e.damageAim(u);return Math.atan2(a.y-p.y,p.x-a.x)*180/Math.PI;};
  let lane;
  for(let y=240;y<space.height-120&&!lane;y+=100)for(let x=160;x<space.width-1000&&!lane;x+=130){
    const a={x,y},z={x:x+950,y};
    if(space.legal(a,44)&&!space.nearest(a,z,44)&&!space.nearest(a,z,8,true,[],true))lane=a;
  }
  if(!lane)throw Error('No clear test lane');
  function fixture(id){
    const s=C.SKILLS[id],b=structuredClone(source),e=new HonroTopview.Engine(b),u=e.active;
    const enemy=structuredClone(b.units.find(t=>t.side===1&&!t.fixed&&!t.honroObjectiveTarget));
    Object.assign(u,{cls:s.cls,loadout:[id],ranks:{[id]:8},focus:10000,maxFocus:10000,cooldowns:{},x:lane.x,y:lane.y+u.h*.5,acted:false});
    Object.assign(b,{active:u.id,phase:'aim',side:0,mode:'practice',wind:0,units:[u],projectiles:[],waters:[],fields:[],drafts:[],physics:C.makePhysics({gravity:{x:0,y:0}})});
    function target(name,dx,dy=0){
      const t=structuredClone(enemy);Object.assign(t,{id:name,side:1,x:lane.x+dx,y:lane.y+dy+enemy.h*.5,dead:false,hp:20000,maxHp:20000,shield:0,fixed:false,armor:0,awake:true});b.units.push(t);
      const a=e.damageAim(t);t.y+=lane.y+dy-a.y;return t;
    }
    return {b,e,u,s,target};
  }
  function shoot(f,angle,power,order){
    const {e,u,s,b}=f,pr=order?e.predictTurn(u,angle,power,order):e.predict(u,s,angle,power);
    if(!e.fire(s.id,angle,power,false,order))throw Error('Cast rejected '+s.id);
    const root=b.projectiles[0],path=[],modes=new Set(),before=new Map(b.units.map(t=>[t.id,t.hp]));
    for(let i=0;i<2000&&b.projectiles.length;i++){
      for(const p of [...b.projectiles]){modes.add(p.mode);e.stepProjectile(p,C.STEP);}
      path.push({x:root.x,y:root.y});
    }
    if(b.projectiles.length)throw Error('Flight timed out '+s.id);
    return {root,pr,path,modes:[...modes],loss:t=>before.get(t.id)-t.hp};
  }
  function check(name,pass,detail){results[name]={pass:!!pass,detail};}
  for(const id of ['A13','A15']){
    const f=fixture(id),t=f.target('off-axis',380,60),q=shoot(f,0,.76);
    check(id+' guidance',q.loss(t)>0&&(id==='A13'||q.modes.includes('seekChild')),{damage:q.loss(t),modes:q.modes});
  }
  for(const direction of [-1,1]){
    const f=fixture('A05'),t=f.target('push',0,100*direction),a=aim(f.e,f.u,f.e.damageAim(t)),start={x:t.x,y:t.y},q=shoot(f,a,.48);
    for(let i=0;i<75;i++)f.e.stepUnits(C.STEP);
    check('A05 '+direction,q.loss(t)>0&&(t.y-start.y)*direction>10,{dx:t.x-start.x,dy:t.y-start.y,damage:q.loss(t)});
  }
  for(const id of ['M06','A11','M05','A01']){
    const f=fixture(id),near=f.target('front',120),far=f.target('goal',420),angle=aim(f.e,f.u,f.e.damageAim(far));
    const sample=C.unobstructed(f.e,f.u,f.s,angle,.43);far.x=sample.x;far.y+=sample.y-f.e.damageAim(far).y;
    const q=shoot(f,angle,.43);
    check(id+' stop',id==='A01'?q.loss(near)>0&&q.loss(far)===0:q.loss(near)===0&&q.loss(far)>0,{front:q.loss(near),goal:q.loss(far)});
  }
  for(const s of Object.values(C.SKILLS).filter(s=>s.branch==='stake'&&!s.passive)){
    const f=fixture(s.id),near=f.target('crossed',145),q=shoot(f,0,.49),installed=f.b.stakes?.at(-1);
    check(s.id+' stake flight',q.root.planar?.lob&&q.root.planar.stop===2&&q.root.planar.hit==='none'&&
      q.loss(near)===0&&installed?.skill===s.id&&installed.expires>f.b.round&&space.legal(installed,s.id==='M09'?f.u.r:5),
      {damage:q.loss(near),installation:installed?.skill,round:installed?.expires});
  }
  // Find the front and rear of a real authored projectile blocker.
  const original=lane;
  let wall;
  for(let y=150;y<space.height-100&&!wall;y+=60)for(let x=120;x<space.width-740&&!wall;x+=60){
    const a={x,y},z={x:x+650,y},h=space.nearest(a,z,6,true,[],true);
    if(h&&h.x-x>110&&h.x-x<340&&space.legal(a,40)&&space.legal(z,32))wall={a,z};
  }
  if(!wall)throw Error('Missing occupied cover test lane');
  lane=wall.a;
  for(const id of ['A01','M06','O04','O02','O12']){
    const f=fixture(id),t=f.target('behind-cover',650),a=aim(f.e,f.u,f.e.damageAim(t)),q=shoot(f,a,.88);
    const crossed=q.root.x>t.x-70;
    check(id+' cover',id==='O04'?crossed&&q.loss(t)>0:id==='O02'?crossed:id==='O12'?crossed&&f.b.units.some(v=>v.summonKind==='lantern'):!crossed&&q.loss(t)===0,
      {crossed,damage:q.loss(t),endpoint:q.root.x,cover:wall.a.x});
  }
  lane=original;
  for(const id of ['S01','S04','S06','S13','S15']){
    const f=fixture(id),hp=f.u.hp,xy={x:f.u.x,y:f.u.y};
    const q=shoot(f,90,.12),distance=Math.hypot(f.u.x-xy.x,f.u.y-xy.y);
    check(id+' north landing',distance>0&&!f.u.airborne&&f.u.hp===hp&&space.legal({x:f.u.x,y:f.u.y-f.u.h*.5},f.u.r),
      {distance,damage:hp-f.u.hp,seconds:q.root.age});
  }
  const damage=[];
  for(const charge of [.42,.90]){
    const f=fixture('A01'),t=f.target('target',400),angle=aim(f.e,f.u,f.e.damageAim(t)),p=C.unobstructed(f.e,f.u,f.s,angle,.42);
    t.x=p.x;t.y+=p.y-f.e.damageAim(t).y;const q=shoot(f,angle,charge);damage.push(q.loss(t));
  }
  check('A01 precise vs overshoot',damage[0]>damage[1]*1.8&&damage[1]>0,damage);
  {
    const f=fixture('M09'),q=shoot(f,0,.39);f.b.phase='aim';f.u.acted=false;
    const pair=f.b.stakes,dest=pair?.[1],first=f.e.useGate(),second=f.e.useGate();
    check('M09 actual pair and turn lock',pair?.length===2&&first&&!second&&Math.hypot(f.u.x-dest.x,f.u.y-f.u.h*.5-dest.y)<1,{pair:pair?.length,first,second,xy:[f.u.x,f.u.y]});
  }
  {
    const f=fixture('A09'),base=f.e.predict(f.u,f.s,0,.75),sample=base.turnSamples?.[4];
    if(!sample)throw Error('No public A09 steering anchors');
    const q=shoot(f,0,.75,{age:sample.age,delta:0,heading:-Math.PI/4});
    check('A09 planned turn',q.root.turned&&Math.hypot(q.pr.x-q.root.x,q.pr.y-q.root.y)<.1,{anchor:sample.age,turned:q.root.turned});
  }
  {
    const f=fixture('S13');shoot(f,0,.3);
    const reserved=C.finishWarrior(f.e);f.u.loadout=['S13','S00'];
    const blade=f.e.fire('S00',0,.35);
    check('S13 landing follow-up',reserved&&blade&&!!f.u.meleeAction,{reserved,blade});
  }
  {
    const f=fixture('S04');f.e.fire('S04',0,.9);
    const p=f.b.projectiles[0];for(let i=0;i<12;i++)f.e.stepProjectile(p,C.STEP);
    const before={x:p.x,y:p.y},input=f.e.manualDive();f.e.stepProjectile(p,C.STEP);
    check('S04 manual landing',input&&!f.u.airborne&&Math.hypot(p.x-before.x,p.y-before.y)<1,{input,dived:p.dived});
  }
  {
    const f=fixture('M02'),t=f.target('early-burst',130);
    f.e.fire('M02',0,.8);const p=f.b.projectiles[0];
    for(let i=0;i<12;i++)f.e.stepProjectile(p,C.STEP);
    const hp=t.hp,manual=f.e.detonateIceGourd();
    check('M02 early detonation',manual&&t.hp<hp,{manual,damage:hp-t.hp});
  }
  {
    const f=fixture('A01');f.u.ranks.AP01=8;f.e.fire('A01',0,.6);
    const root=f.b.projectiles[0],template=f.b.volley,roots=[root];
    for(let i=0;i<180&&f.b.volley;i++){f.e.stepVolley(C.STEP);}
    roots.push(...f.b.projectiles.filter(p=>p.followup));
    check('AP01 volley charge and independent goals',!!template&&roots.length>1&&roots.every(q=>q.planar?.seconds===root.planar.seconds)&&roots.slice(1).some(q=>Math.hypot(q.planar.goal.x-root.planar.goal.x,q.planar.goal.y-root.planar.goal.y)>1),{count:roots.length,seconds:root.planar.seconds});
  }
  {
    const f=fixture('A01'),passives=Object.values(C.SKILLS).filter(s=>/^[AMSO]P[0-9]+$/.test(s.id)&&s.passive&&!s.enemyOnly);
    const rejected=passives.every(s=>{f.u.cls=s.cls;f.u.loadout=[s.id];f.u.ranks[s.id]=8;return !f.e.fire(s.id,0,.5);});
    check('passive skills stay passive',passives.length===20&&rejected&&!f.b.projectiles.length,{count:passives.length,rejected});
  }
  for(const id of ['HCW01','HBT01']){
    const f=fixture(id),victim=f.target('distant',800);
    f.u.side=f.b.side=1;victim.side=0;f.u.honroVariant=id==='HCW01'?'crow':'bat';
    const pr=f.e.predict(f.u,f.s,0,.12);
    const fired=f.e.fire(id,0,.12,true),p=f.b.projectiles[0],hp=victim.hp;
    for(let i=0;i<480&&f.b.projectiles.includes(p);i++)f.e.stepProjectile(p,C.STEP);
    check(id+' enemy finite miss',fired&&!!p.planar&&!f.b.projectiles.includes(p)&&hp===victim.hp&&Math.hypot(pr.x-p.x,pr.y-p.y)<.05,{distance:p.x-lane.x,seconds:p.age,damage:hp-victim.hp});
  }
  for(const id of ['M06','S06']) {
    const f=fixture(id);
    f.e.fire(id,20,.48);
    for(let i=0;i<8;i++)f.e.stepProjectile(f.b.projectiles[0],C.STEP);
    const resumed=new HonroTopview.Engine(JSON.parse(JSON.stringify(f.b)));
    const finish=e=>{
      const root=e.b.projectiles[0];
      for(let i=0;i<2000&&e.b.projectiles.length;i++)for(const p of [...e.b.projectiles])e.stepProjectile(p,C.STEP);
      return [root.x,root.y,e.active.x,e.active.y,e.active.hp,e.active.airborne,e.b.projectiles.length];
    };
    const live=finish(f.e),cold=finish(resumed);
    check(id+' airborne snapshot',live.at(-1)===0&&JSON.stringify(live)===JSON.stringify(cold),{live,cold});
  }
  {
    const f=fixture('S06'),hp=f.u.hp;f.e.fire('S06',90,.12);
    const p=f.b.projectiles[0];delete p.planar;p.age=10;p.y=-1200;f.u.y=p.y+f.u.h*.5;
    const resumed=new HonroTopview.Engine(JSON.parse(JSON.stringify(f.b))),body=resumed.b.projectiles[0];
    resumed.stepProjectile(body,C.STEP);
    check('old north rush save lands',resumed.b.projectiles.length===0&&resumed.grounded(resumed.active)&&resumed.active.hp===hp,{hpBefore:hp,hpAfter:resumed.active.hp});
  }
  lane=wall.a;
  {
    const f=fixture('M02');f.e.fire('M02',0,.90);const p=f.b.projectiles[0];
    const aim=p.planar.goal,trace=[];let reflected=false,ended=false;
    for(let i=0;i<1000&&f.b.projectiles.includes(p);i++){
      const previous=p.bounces;f.e.stepProjectile(p,C.STEP);
      if(p.bounces!==previous){reflected=true;trace.push([p.bounces,C.arcSample(p).height]);}
    }
    ended=f.b.projectiles.some(q=>q.mode==='frostChip');
    check('M02 reflects then spends budget in ice chips',reflected&&ended&&trace.every(r=>r[1]<1)&&Math.hypot(p.x-aim.x,p.y-aim.y)>5,{trace,ended});
  }
  {
    const f=fixture('S06'),hp=f.u.hp;const pr=f.e.predict(f.u,f.s,0,1),q=shoot(f,0,1);
    check('rush does not cross authored obstacle',f.e.grounded(f.u)&&f.u.hp===hp&&space.legal({x:f.u.x,y:f.u.y-f.u.h*.5},f.u.r)&&Math.hypot(pr.x-pr.goal.x,pr.y-pr.goal.y)>5,{hp,actual:q.root.x,goal:pr.goal.x});
  }
  lane=original;
  for(let angle=0;angle<360;angle+=45){
    const f=fixture('A05'),heading=angle*Math.PI/180,v={x:Math.cos(heading),y:-Math.sin(heading)};
    const origin=f.e.damageAim(f.u);
    function place(name,d){
      return f.target(name,origin.x-lane.x+d*v.x,origin.y-lane.y+d*v.y);
    }
    const first=place('front',95),second=place('behind',95+first.r*2+9);
    const before={x:second.x,y:second.y,hp:second.hp};
    shoot(f,angle,.52);
    for(let i=0;i<80;i++){f.e.stepUnits(C.STEP);C.tickRedesign(f.e,C.STEP);}
    const dx=second.x-before.x,dy=second.y-before.y;
    check('chain push '+angle,second.hp<before.hp&&dx*v.x+dy*v.y>1,{hpLoss:before.hp-second.hp,dx,dy});
  }
  {
    const f=fixture('A02'),a=f.target('one',190),b=f.target('two',340),q=shoot(f,0,.80);
    check('A02 contact damage without first body stop',q.loss(a)>0&&q.loss(b)>0&&q.root.pierces>=2,{damages:[q.loss(a),q.loss(b)],pierces:q.root.pierces});
  }
  {
    const f=fixture('S06'),a=f.target('one',125),b=f.target('two',255),q=shoot(f,0,1);
    check('S06 sweep crosses both targets',q.loss(a)>0&&q.loss(b)>0&&f.u.x>b.x,{damages:[q.loss(a),q.loss(b)],end:f.u.x});
  }
  {
    const f=fixture('A15');f.target('left',500,80);f.target('right',600,-90);f.e.fire('A15',0,.72);
    const root=f.b.projectiles[0];for(let i=0;i<1000&&f.b.projectiles.includes(root);i++)f.e.stepProjectile(root,C.STEP);
    const children=f.b.projectiles.filter(p=>p.mode==='seekChild'),targets=new Set(children.map(q=>q.targetId));
    check('seven guided children share available targets',children.length===7&&targets.size===2&&children.every(p=>Number.isFinite(p.planar.seconds)),{count:children.length,targets:[...targets]});
  }
  {
    const f=fixture('M12');let shape;
    f.e.onEvent=ev=>{if(ev.name==='skillGeometry')shape=JSON.parse(ev.text);};
    shoot(f,0,.18);check('M12 forms a finite triangle in open terrain',shape?.points?.length===3,{points:shape?.points});
  }
  {
    const f=fixture('A13'),policy=C.flightPolicy(f.s);
    check('precision is authored independently of contact',policy.hit==='contact'&&policy.precision===1&&['A02','A04','A12','A15','M05','O04','S06'].every(id=>C.precisionFactor(C.SKILLS[id])===1)&&C.precisionFactor(C.SKILLS.A01)===2,{precision:policy.precision});
  }
  {
    const f=fixture('A01'),other=f.target('enemy',340);f.u.side=f.b.side=2;f.u.honroAlly=true;
    const pred=f.e.predict(f.u,f.s,0,.76),hp=other.hp,fired=f.e.fire('A01',0,.76,true),p=f.b.projectiles[0];
    for(let i=0;i<500&&f.b.projectiles.length;i++)f.e.stepProjectile(p,C.STEP);
    check('coalition archer fires with live contact',fired&&!!p.planar&&other.hp<hp&&Math.hypot(pred.x-p.x,pred.y-p.y)<.05,{damage:hp-other.hp});
  }
  {
    const f=fixture('M09');shoot(f,0,.38);
    const gates=f.b.stakes;f.b.phase='aim';f.u.acted=false;
    const dest=gates.find(g=>g.x>lane.x+20);dest.x=-2000;dest.y=-2000;
    check('M09 rejects unsupported exit',!f.e.useGate()&&Math.hypot(f.u.x-lane.x,f.u.y-f.u.h*.5-lane.y)<.1,{rejected:!f.e.gateResolution().ok});
  }
  for(const [id,effect] of [['A11','se_drop'],['S09','hw_blade']]){
    const f=fixture(id),item=C.EQUIPMENT_ITEMS.find(v=>v.effectId===effect);
    f.u.equipmentIds=[item.itemId];f.b.honroEquipmentRewardRevision=2;
    const q=shoot(f,0,.18),p=q.root,traveled=p.x-f.u.x;
    check(id+' grounded equipment follow-up',traveled>150&&(p.equipment.bounced||p.equipment.groundLeft!==undefined),{traveled,item:item.itemId,bounced:p.equipment.bounced,groundLeft:p.equipment.groundLeft});
  }
  return results;
}
