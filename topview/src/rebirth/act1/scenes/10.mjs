// 소단 — 놓지 못한 밤. The same water, some hours on. They have all drawn in round
// the root, and she sits in the middle of them with every cord in her fingers. One
// after another she lets them go; and when the last is gone the air that has stood
// still for two nights moves, and the tree lets go as well.
import {THREE} from '../../../../characters/world-api.mjs';
import {createPackBell} from '../../m1/pack-bell.mjs';
import {loadTree} from '../../m1/hero-tree.mjs';
import {createHold,handOf} from '../hold.mjs';
import {createKeepsake} from '../keepsakes.mjs';
import {watchPost} from '../snapped.mjs';
import {createLeafFall,FALL} from '../leaf-fall.mjs';
import {ties} from '../threads.mjs';
import {createYard,GROUP} from '../upper-yard.mjs';

let wood=null;
export async function prepare(){wood=await loadTree('ginkgo');}
const {lerp,clamp,smoothstep:smooth}=THREE.MathUtils;
const LAMPS={'west-lantern':'supply-lamp-west','east-lantern':'supply-lamp-east'},POST=[81.4,46.4];
const HELD=[['low-sw',3],['low-se',3],['low-s',4],['low-s',3],['low-sw',2],['low-se',2]];
// The two talks this scene keeps time with, by their rows.
const ROOFS=[['house-a',2.2,1.5,2.2],['house-b',-.6,1.3,2.1],['house-c',0,1.0,2.0],['house-d',.9,1.3,2.1],['house-e',-1.8,1.5,2.1]],CORDS=[['rim-cairn-a',0],['rim-cairn-b',1],['rim-cairn-b',2],[0,3],[1,3],[1,4],[2,4]];
const RELEASE='10-3a',LAST='10-3b',SOCKS=6,GIFT=18,FEET=[113.95,58.0];

export function createScene(parts){
  const {ground,land,look}=parts,bell=createPackBell(),gift=createKeepsake('skewer',{at:[0,0,0]}),socks=createKeepsake('socks',{at:[0,0,0]}),hand=new THREE.Vector3(),lamp={};
  const floor=(x,z)=>Math.max(ground.height(x,z),land.mere.level);
  let hold=null,leaves=null,by=null,world=null,clock=0,known=null,slipped=0,since=-1,ringAt=0,ripple=0,air=.05,bare=-1,broken=0;
  const yard=createYard(parts,wood,{folded:true,hands({limb,run}){
    hold=createHold(HELD.map(([n,i],k)=>limb(n,i,.1*(k%3))),(x,y)=>floor(x,y));
    run(limb('low-e',5,.15),[...POST,ground.height(...POST)+1.18],GROUP.hands,{bells:[.86]});run([...POST,ground.height(...POST)+1.05],[90.2,42.6,ground.height(90.2,42.6)+1.7],GROUP.hands);
    // Over the rim to every house below it, and from one to the next.
    const {local}=ties(parts.packet),eaves=ROOFS.map(([id,x,z,up])=>local(id,x,up,z));
    for(const [a,b] of CORDS)run(typeof a==='string'?local(a,0,1.0,0):eaves[a],eaves[b],GROUP.south,{bells:b%2?[.9]:[],k:.03});
  }});
  // The young trees the roots have sent up are of the same kind, and in the same colour tonight.
  let gilt=0;const gild=()=>{gilt++;world?.traverse(o=>{for(const m of [o.material].flat())if(m?.name==='A2_leaf'){m.color.setRGB(2.9,1.62,.30);gilt=99;}});};
  const post=watchPost(parts.kit,'binding_wood','sodan-binding',{height:.72,length:1.5,toward:[-1,-.3]});
  gift.mesh.visible=socks.mesh.visible=false;
  const ring=(app,camera,kind,vol)=>bell.ring(app,kind,{x:56+9*Math.sin(clock*7.1),y:17+3*Math.sin(clock*3.3),z:38+8*Math.cos(clock*5.3)},camera.position,camera,vol);
  return {glass:yard.glass,
    stir:()=>air,
    mount(into,renderer){
      by=renderer;world=into;yard.mount(into,renderer);yard.group.add(gift.mesh,socks.mesh);if(hold)yard.group.add(hold.group);if(post)yard.group.add(post.group);
      const tree=yard.tree;
      leaves??=createLeafFall({map:tree.leaf.map,cell:tree.leaf.cell,from:{x:tree.group.position.x,z:tree.group.position.z,foot:tree.group.position.y},floor,look,tone:[.95,.80,.62]});
      yard.group.add(leaves.mesh);
      socks.mesh.position.set(FEET[0],ground.height(...FEET),FEET[1]);
    },
    update(battle,dt,camera,app,paused){
      if(!battle)return;
      const step=paused?0:dt,s=battle.honroState??{},actors=app?.scene?.actors3d?.entries,cut=app?.scene?.cutscene,row=cut?.card.id===LAST?cut.index:-1;
      const gone=(s.coopHold||0)>=6,first=known!==battle;
      if(first){known=battle;slipped=s.coopHold||0;since=gone&&s.sodanWithdrawal?.announced?FALL.ends:-1;bare=-1;broken=s.sodanCoop?1:0;}
      if(gilt<40)gild();
      clock+=step;bell.prepare(app);post?.update(app,battle,step);
      slipped=Math.min(6,slipped+clamp((s.coopHold||0)-slipped,0,step*.45));broken=clamp(broken+(post?.broken||s.sodanCoop?step*1.6:0),0,1);
      if(gone&&(since>=0||cut?.card.id===RELEASE||s.sodanWithdrawal?.announced))since=Math.max(0,since)+step;
      // Six strands, a sixth of the night to each. The last goes when she says so.
      const going=since>=0?6:Math.min(slipped,5.4);
      for(const [id,marker] of Object.entries(LAMPS)){const on=!!battle.honroMarkers?.find(m=>m.id===marker)?.collected;lamp[id]=clamp((lamp[id]??(on?1:0))+(on?step/1.4:-1),0,1);}
      yard.update(battle,step,camera,app,{installed:()=>true});yard.light(since<0?1:1-smooth(since,0,2));
      hold?.update(actors?.get('boss'),{clock,camera,pixels:by?.domElement.height??720,strain:1-going/6,loose:i=>since>=0?(i===5?since*.8:1):going-i});
      const free=since<0?0:smooth(since,0,5),blow=since<0?0:smooth(since,.2,3)*(1.55-.75*smooth(since,9,20));
      air=lerp(.04,1,blow);
      yard.cords?.pull(GROUP.hands,{slack:.9*smooth(broken,0,1),shiver:lerp(.006,.001,broken)});
      for(const g of ['shrine','south','stones','hill'])yard.cords?.pull(GROUP[g],{slack:.8*free,shiver:lerp(.004,.0015,free),drift:.5*blow});
      yard.cords?.pull(GROUP.bells,{shiver:.03*blow});
      leaves?.at(since);
      const left=since<0?1:lerp(1,.05,smooth(since,FALL.first,FALL.last+1));
      if(Math.abs(left-bare)>.004){yard.tree.hang(left);bare=left;if(left<=.051)yard.tree.shadowsReady();}
      if(step&&blow>.1){
        ripple-=step;if(ripple<=0){ripple=.09+.5*smooth(since,8,20);const a=clock*9.7;yard.mere.stir(56+11*Math.sin(a)*Math.cos(a*.31),39+9*Math.cos(a*1.7),.35);}
        if(clock>ringAt){ringAt=clock+(since<9?.24+.3*Math.abs(Math.sin(clock*4.1)):4+6*Math.abs(Math.sin(clock)));ring(app,camera,since<9?'shake':'tug',since<9?.7:.35);}
      }else if(clock>ringAt){ringAt=clock+4+5*Math.abs(Math.sin(clock*3.7));if(since<0)ring(app,camera,'tug',.5);}
      socks.mesh.visible=row>=SOCKS;
      gift.mesh.visible=row>=GIFT&&!!handOf(actors?.get('p-archer'),0,hand);
      if(gift.mesh.visible){gift.mesh.position.copy(hand);gift.mesh.position.y+=.02;gift.mesh.rotation.set(0,.9,.55,'YXZ');}
    },
    view:(time,camera,above)=>yard.view(time,camera,above),
    level:id=>id in LAMPS?lamp[id]??0:undefined,
    hush(){bell.still();},
    dispose(){post?.dispose();bell.dispose();gift.dispose();socks.dispose();hold?.dispose();leaves?.dispose();yard.dispose();},
  };
}
