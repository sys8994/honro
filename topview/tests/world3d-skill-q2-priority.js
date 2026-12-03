() => {
  const {engine:e,scene}=HonroApp,C=HONRO_CORE,world=e.combat3d;
  const tick=Object.getPrototypeOf(e).tick.bind(e),step=e.simulationStep??C.STEP;
  const assert=(condition,label,data)=>{if(!condition)throw Error(label+' '+JSON.stringify(data));};
  const predicted=()=>vfxTrial.prediction.affected;
  const hit=()=>vfxTrial.impactEvents.filter(e=>e.name==='worldDamage').map(e=>({target:e.hit.targetId,damage:e.hit.actual,at:e.xyz,step:e.step}));
  const cases={};
  for(const id of ['S00','S02','S03','S05','S07']){
    for(const [label,kind,lift] of [['ground','hound',0],['low','bat',0],['boundary','bat',1.82],['high','bat',2.12]]){
      const target='vfx-receipt-0';
      vfxStage(id,{cast:[8,28.5,0,.66,1],targets:[[8.75,28.5,kind,lift]],population:2,rank:4,watch:true});
      const guide=predicted(id)??[];
      const t=e.unit(target),body=e.attackShape(t),before=t.hp;
      vfxTrial.step(135);vfxTrial.draw(1/60);
      const row={guide,hit:hit(),hp:[before,t.hp],body,source:e.actorWorld(e.active)};
      cases[id+'-'+label]=row;
      const expected=label!=='high';
      assert(guide.includes(target)===expected&&(before>t.hp)===expected,id+' '+label,row);
    }
  }
  for(const [label,kind,lift,shield] of [['ground','hound',0,0],['air','bat',.67,0],['normal-air-boundary','bat',0,0],['high','crow',7,0],['ward','bat',.67,1500]]){
    const id='M06',target='vfx-receipt-0';
    vfxStage(id,{cast:[5,28.5,0,.48,.9],targets:[[13.9,28.5,kind,lift,shield]],population:2,rank:4,watch:true});
    const t=e.unit(target);t.shield=shield;
    const guide=predicted(id)??[],before=[t.hp,t.shield];
    vfxTrial.step(226);vfxTrial.draw(1/60);
    const row={guide,hit:hit(),hp:[before[0],t.hp],shield:[before[1],t.shield],foot:e.actorWorld(t),
      contacts:vfxTrial.contactDetails,impact:vfxTrial.impactEvents.filter(o=>o.name==='fireBloom')};
    cases['M06-'+label]=row;
    row.guideMatches=guide.includes(target)===(row.hp[1]<row.hp[0]||row.shield[1]<row.shield[0]);
    row.expectedHeight=guide.includes(target)===!['high','normal-air-boundary'].includes(label);
    assert(row.guideMatches&&row.expectedHeight,'Blast guide and actual XYZ',row);
  }
  for(const [id,kind,lift] of [['A01','hound',0],['M06','hound',0],['M13','boar',0],['M05','bat',0],['S05','bat',0]]){
    const cast=id==='S05'?[8,28.5,0,.66,1]:id==='A01'?[8,28.5,0,.47,1]:[5,28.5,0,.48,1];
    const x=id==='S05'?8.75:13.9,target='vfx-receipt-0';
    vfxStage(id,{cast,targets:[[x,28.5,kind,lift]],population:2,rank:4,watch:true});
    const b=e.b,start=b.active;
    e.enemyAction=()=>{};
    const effects=scene.projectiles3d,color=C.CLASSES[e.active.cls].color;
    let enters,leaves,lastEffect=-1,visibleReviewFrames=0;
    for(let i=1;i<930;i++){
      tick(step);
      if(b.phase==='review'&&!enters)enters={i,left:b.reviewLeft,active:b.active,projectiles:b.projectiles.length};
      effects.update(e,null,color,step,i*step,id);
      const playing=effects.hasMajorEffect(b),left=b.reviewLeft;
      if(playing){
        lastEffect=i;
        if(b.phase==='review')visibleReviewFrames++;
      }
      e.advanceVisualReview(step,playing);
      if(playing)assert(left===b.reviewLeft,'Review advanced while a major VFX was visible',{id,i,left});
      if(enters&&b.phase!=='review'){leaves={i,active:b.active,phase:b.phase};break;}
    }
    const observed=enters&&leaves?(leaves.i-Math.max(lastEffect,enters.i-1))*step:null;
    const row={start,enters,leaves,lastEffect,visibleReviewFrames,observed,remainingHP:e.unit(target)?.hp};
    cases[id+'-review']=row;
    assert(enters&&leaves&&visibleReviewFrames>0&&Math.abs(enters.left-1)<1e-7&&Math.abs(observed-1)<=step+1e-7&&
      enters.active===start&&enters.projectiles===0,'Review did not hold for one second after the last major VFX',row);
  }
  vfxStage('O14',{cast:[8,28.5,0,.36,1],rank:8,watch:true,population:6,targets:[
    [15.9,28.75,'hound'],[14.6,28.92,'boar'],[16.2,29.8,'warden'],[15.75,28.65,'crow',4.1],[20.2,28.5,'hound']
  ]});
  const crowd=e.b.units.filter(u=>u.side===1);
  crowd[2].boss=true;
  vfxTrial.step(187);
  let eater=e.b.units.find(u=>u.summonKind==='eater'),owner=e.active;
  assert(eater&&eater.eaterCaptureCount===2,'Capture count',[eater?.eaterCaptureCount,crowd.map(u=>u.eaterCapturedBy)]);
  const saved=JSON.parse(JSON.stringify(e.b)),restored=new e.constructor(saved);
  const captured=restored.b.units.filter(u=>u.eaterCapturedBy===eater.id);
  assert(captured.map(u=>u.id).join(',')==='vfx-receipt-0,vfx-receipt-1'&&captured.every(u=>u.eaterOrigin?.xyz),
    'Save lost the capture or included a high, boss or distant target',captured.map(u=>u.id));
  const before=eater.hp,original=crowd.slice(0,2).map(u=>u.hp);
  Object.assign(e.b,{active:owner.id,phase:'aim',side:0});
  Object.assign(owner,{loadout:['O01'],acted:false,cooldowns:{},focus:245});
  const aim=e.bestShot(owner,C.SKILLS.O01,eater);
  assert(e.fire('O01',aim?.angle??0,aim?.power??.94),'No released follow-up',aim);
  vfxTrial.step(211);
  const transferred=before-eater.hp,captives=crowd.slice(0,2).map((u,i)=>original[i]-u.hp);
  assert(transferred>0&&captives.every(n=>n===transferred),'Eater transfer differs from actual HP loss',{transferred,captives});
  e.b.round=eater.summonExpires+1;
  assert(e.expireSummon(eater)&&eater.dead,'Summon did not expire',eater.id);
  const freed=crowd.slice(0,2).map(u=>({id:u.id,xyz:e.actorWorld(u),captured:u.eaterCapturedBy??null}));
  assert(freed.every(u=>!u.captured&&world.support(u.xyz.x,u.xyz.y,u.xyz.z+.10)?.landable)&&
    Math.hypot(freed[0].xyz.x-freed[1].xyz.x,freed[0].xyz.y-freed[1].xyz.y)>.15,'Release placement',freed);
  const restoredOrigins=captured.map(u=>({id:u.id,origin:u.eaterOrigin}));
  const container=restored.unit(eater.id),source=restored.unit(owner.id),partial=captured.map(u=>u.hp);
  const rupture=[];
  restored.onEvent=ev=>{if(ev.name==='eaterRelease')rupture.push(ev.text);};
  container.hp=7;
  restored.hurt(container,1000,source.id,true,undefined,{x:source.x,y:source.y});
  const lost=captured.map((u,i)=>partial[i]-u.hp);
  assert(container.dead&&rupture.join(',')==='rupture'&&lost.every(n=>n===7)&&captured.every(u=>!u.eaterCapturedBy),
    'Rupture must transfer the actual seven HP and release once',{lost,rupture});

  cases.O14={rupture:{lost,events:rupture},captured:restoredOrigins,excluded:crowd.slice(2).map(u=>u.id),transferred,captives,freed};

  return cases;
}
