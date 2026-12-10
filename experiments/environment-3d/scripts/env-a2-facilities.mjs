import {model, ring, rect, rock, dressed, timber, iron} from './env-a2-model.mjs';

const blackWood=[.105,.074,.048], wornWood=[.32,.22,.13];
const ropeColor=[.36,.284,.168];

function beam(model,a,b,r,color=timber) {
  const d=b.map((v,i)=>v-a[i]);
  model.tube([a,b],r,color,4,Math.abs(d[2])>Math.hypot(d[0],d[1])?[1,0,0]:[0,0,1]);
}

export function caveFacilities(){
  const out=[];
  const make=(id,label,tags,author)=>{
    const m=model(id,label,'ground',tags);
    const contract=author(m);
    out.push({...m.build(),contract});
  };
  const cave=['cave'], shared=['cave','village'];

  make('cave-rock-portal','자연 암굴 입구',cave,m=>{
    m.part('karst-jambs','damp');
    for(const side of [-1,1]){
      const shapes=[[0,1.97,.68,.71],[.52,2.07,.69,.77],[1.58,2.00,.58,.64],[2.56,1.85,.54,.67],
        [3.15,1.56,.64,.63],[3.64,1.24,.69,.52]];
      m.loft(shapes.map(([y,x,r,d])=>ring(y,r,d,side*x,-.15,10).map(([x,y,z],i)=>
        [x+.125*Math.cos(i*2.5+y),y,z+.10*Math.sin(i*5+y)])),rock,{solid:true});
    }
    m.loft([[3.14,.93,.58],[3.42,1.52,.76],[3.71,1.88,.81],[4.03,1.42,.62],[4.16,.77,.48]]
      .map(([y,r,d])=>ring(y,r,d,0,-.18,14)),dressed,{solid:true});
    return {sockets:{entry:[0,0,1],exit:[0,0,-1]},opening:[2.65,2.9,1.9]};
  });
  for(const open of [false,true])make(open?'cave-stone-gate-open':'cave-stone-gate-closed',open?'열린 동굴 석문':'닫힌 동굴 석문',cave,m=>{
    m.part('stone-jambs-and-lintel','stone');
    // Broken chamfered dressing stones at the base, never inside the clear opening.
    for(const side of [-1,1]){
      m.loft([rect(side*1.75,0,.43,.36,.20),rect(side*1.74,.22,.42,.31,.17),rect(side*1.72,.37,.41,.22,.13)],rock);
    }
    for(const x of [-1.66,1.66]){
      m.box(x,0,0,.57,.32,1.02,dressed,true);
      m.box(x,.32,0,.49,2.74,.82,rock,true);
      for(const y of [.91,1.54,2.17,2.78])m.box(x,y,0,.52,.045,.85,dressed);
    }
    m.box(0,3.06,0,3.96,.49,1.05,rock,true);
    m.box(0,3.49,0,3.73,.15,1.1,dressed);
    const y=open?3.16:.07;
    m.part('sliding-leaf','stone',[0,y,0]);
    m.loft([rect(0,y,0,2.77,.31),rect(0,y+.20,0,2.82,.38),rect(0,y+2.91,0,2.82,.40),rect(0,y+3.03,0,2.65,.35)],
      [.246,.269,.265],{solid:true});
    m.part('latch','iron',[0,y+.89,.23]);
    m.box(0,y+.90,.23,1.95,.11,.13,iron);
    for(const x of [-.74,.74])m.box(x,y+.79,.27,.16,.32,.15,iron);
    return {state:open?'open':'closed',sockets:{entry:[0,0,1],exit:[0,0,-1],latch:[0,y+.95,.34]},
      opening:[2.80,3.06,1.10],axis:[0,1,0],travel:[.07,3.16]};
  });
  for(const open of [false,true])make(open?'cave-sluice-open':'cave-sluice-closed',open?'열린 목제 수문':'닫힌 목제 수문',cave,m=>{
    m.part('wet-stone-channel-piers','damp');
    for(const x of [-1.66,1.66]){
      m.loft([rect(x,0,0,.76,1.40),rect(x,.24,0,.76,1.40),rect(x,1.48,0,.56,1.13)],rock,{solid:true});
      for(const y of [.43,.96])m.box(x,y,.57,.58,.09,.06,dressed);
      // Dark waterline and uneven stone repair at the outer pier only.
      m.loft([rect(x,.04,.55,.58,.16),rect(x+.025,.27,.53,.51,.15)],rock);

    }
    m.part('timber-gantry','wood');
    for(const x of [-1.65,1.65])m.box(x,1.35,0,.25,2.23,.35,blackWood,true);
    m.box(0,3.37,0,3.83,.29,.38,timber,true);
    const y=open?1.74:.04;
    m.part('sluice-leaf','wood',[0,y,0]);
    for(let i=0;i<10;i++)m.box((i-4.5)*.27,y,0,.29,1.61,.16,i%3?wornWood:timber,true);
    m.part('leaf-braces','iron',[0,y,0]);
    for(const h of [.26,1.29])m.box(0,y+h,.13,2.72,.11,.09,iron);
    m.part('spindle-and-crank','iron',[0,3.46,0]);
    m.tube([[0,y+1.58,0],[0,3.67,0]],.057,iron);
    m.tube([[-.45,3.77,0],[.48,3.77,0]],.054,iron);
    return {state:open?'open':'closed',sockets:{upstream:[0,0,-.72],downstream:[0,0,.72],crank:[0,3.77,0]},
      opening:[2.56,1.73,1.40],movingParts:['sluice-leaf','leaf-braces','spindle-and-crank'],axis:[0,1,0],travel:[.04,1.74]};
  });
  make('cave-waterwheel','지하 수차',cave,m=>{
    const cy=1.72;
    m.part('bearings','wood');
    for(const z of [-.69,.69]){
      m.box(0,0,z,.52,.21,.64,dressed,true);
      m.box(0,.21,z,.24,1.61,.24,blackWood,true);
      for(const x of [-.58,.58])beam(m,[x,.18,z],[0,1.58,z],.093);
    }
    m.part('paddle-wheel','wood',[0,cy,0]);
    for(const z of [-.37,.37]){
      const path=Array.from({length:29},(_,i)=>[1.49*Math.cos(i*Math.PI/14),cy+1.49*Math.sin(i*Math.PI/14),z]);
      m.tube(path,.078,wornWood,6);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        beam(m,[0,cy,z],[1.42*Math.cos(a),cy+1.42*Math.sin(a),z],.065);
      }
    }
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7, v=(r,t,z)=>[r*Math.cos(a)-t*Math.sin(a),cy+r*Math.sin(a)+t*Math.cos(a),z];
      const f=[v(1.33,-.11,-.44),v(1.59,.12,-.44),v(1.59,.12,.44),v(1.33,-.11,.44)];
      m.quad(...f,wornWood);m.quad(...f.reverse(),timber);
    }
    // Fasteners at the outer wheel spokes and weathered wooden hubs, no change in wheel radius/axis.
    for(const z of [-.38,.38])m.tube([[0,cy,z-.055],[0,cy,z+.055]],.22,blackWood,14,[0,1,0]);
    m.part('axle','iron',[0,cy,0]);
    m.tube([[0,cy,-.88],[0,cy,.88]],.10,iron,12,[0,1,0]);
    return {sockets:{axle:[0,cy,0],intake:[0,.35,0]},movingParts:['axle','paddle-wheel'],axis:[0,0,1],rotateDegrees:[0,360],
      physical:['bearings']};
  });
  make('cave-hoist','채석장 목조 인양틀',cave,m=>{
    const y=3.73;
    m.part('braced-frame','wood');
    for(const x of [-1.45,1.45])for(const z of [-.75,.75]){
      m.box(x,0,z,.53,.26,.52,rock,true);
      m.box(x,.26,z,.24,4.5,.26,timber,true);
      beam(m,[x,.52,z],[x*.32,2.72,z],.091);
      beam(m,[x,3.08,z],[x*.62,4.60,z],.092);
    }
    for(const z of [-.75,.75])m.box(0,4.53,z,3.25,.34,.30,blackWood,true);
    m.box(0,4.64,0,.32,.24,1.87,timber,true);
    // Existing load frame reinforced with a visibly later repair at the upper shoulders.
    for(const z of [-.75,.75]){
      beam(m,[-1.45,3.78,z],[-.74,4.55,z],.082,wornWood);
      beam(m,[1.45,3.82,z],[.78,4.55,z],.082,blackWood);
    }
    m.part('winding-drum','wood',[0,y,-.67]);
    m.tube([[-1.42,y,-.67],[1.67,y,-.67]],.14,blackWood,12);
    for(const x of [-.47,.47])m.tube([[x-.06,y,-.67],[x+.06,y,-.67]],.35,wornWood,16);
    m.tube([[-.43,y,-.67],[.43,y,-.67]],.24,ropeColor,18);
    m.part('handwheel','iron',[1.57,y,-.67]);
    const rim=Array.from({length:25},(_,i)=>[1.62,y+.44*Math.cos(i*Math.PI/12),-.67+.44*Math.sin(i*Math.PI/12)]);
    m.tube(rim,.036,iron,7,[1,0,0]);
    for(const [dy,dz] of [[-.44,0],[.44,0],[0,-.44],[0,.44]])beam(m,[1.62,y,-.67],[1.62,y+dy,-.67+dz],.035,iron);
    m.part('pulley','iron',[0,4.47,0]);
    m.tube([[-.13,4.47,0],[.13,4.47,0]],.18,iron,16);
    m.part('hoist-rope','wood',[0,4.47,0]);
    m.tube([[0,y+.21,-.67],[0,4.61,-.09],[0,4.60,.10],[0,1.21,.16]],.034,ropeColor);
    return {sockets:{drum:[0,y,-.67],grip:[1.62,y+.44,-.67],pulley:[0,4.47,0],load:[0,1.21,.16]},
      movingParts:['winding-drum','handwheel','pulley','hoist-rope'],axis:[1,0,0],rotateDegrees:[0,360],ropeTravel:[.45,4.1]};
  });
  make('cave-hoist-chain','인양 사슬과 쇠고리',cave,m=>{
    m.part('chain-links','iron',[0,2.75,0]);
    for(let i=0;i<15;i++){
      const y=.16+i*.181;
      const loop=Array.from({length:13},(_,j)=>{
        const a=Math.PI*j/6,u=.083*Math.cos(a);
        return [i%2?0:u,y+.128*Math.sin(a),i%2?u:0];
      });
      m.tube(loop,.023,iron,6,i%2?[1,0,0]:[0,0,1]);
    }
    m.part('foot-anchor','iron');
    m.box(0,0,0,.39,.09,.38,iron);
    return {sockets:{top:[0,2.75,0],anchor:[0,.09,0]},visualOnly:true};
  });
  make('cave-hoist-anchor','암반 인양 고정구',cave,m=>{
    m.part('anchor-stone','damp');
    m.loft([rect(0,0,0,1.57,1.40),rect(0,.24,0,1.63,1.45),rect(0,.56,0,1.41,1.26)],rock,{solid:true});
    m.part('saddle-and-key','iron',[0,.58,0]);
    m.box(0,.52,0,.66,.12,.54,iron,true);
    m.tube([[-.27,.61,0],[-.28,.91,0],[0,1.10,0],[.28,.91,0],[.27,.61,0]],.079,iron,10);
    m.box(.35,.61,0,.55,.098,.13,[.26,.27,.25]);
    return {sockets:{chain:[0,1.04,0],grip:[.55,.68,0]},movingParts:['saddle-and-key'],axis:[1,0,0],travel:[0,.46]};
  });
  make('cave-quarry-cart','석재 운반 수레',shared,m=>{
    m.part('cart-box-and-shafts','wood');
    for(const x of [-.55,.55])m.box(x,.43,.01,.125,.19,1.79,blackWood,true);
    const lower=rect(0,.57,0,1.24,1.57),upper=rect(0,.98,0,1.47,1.75);
    m.loft([lower,upper],wornWood,{solid:true});
    for(const x of [-.36,.36])beam(m,[x,.58,.74],[x*.78,.74,1.76],.066);
    for(const side of [-1,1]){
      beam(m,[side*.61,.58,-.71],[side*.68,.97,.56],.047,blackWood);
      m.box(side*.74,.77,.0,.035,.28,.105,iron);
    }
    m.part('wheelset','wood',[0,.38,-.09]);
    for(const x of [-.78,.78]){
      m.tube([[x-.06,.385,-.09],[x+.06,.385,-.09]],.382,timber,18);
      m.tube([[x-.075,.385,-.09],[x+.075,.385,-.09]],.399,iron,18);
      for(const a of [.4,2.5,4.6])beam(m,[x*1.11,.385,-.09],[x*1.11,.385+.32*Math.sin(a),-.09+.32*Math.cos(a)],.025,wornWood);
    }
    m.part('cut-stone-load','stone');
    for(const [x,z,h] of [[-.31,-.29,.31],[.32,-.24,.20],[-.11,.28,.25]])
      m.loft([rect(x,.97,z,.53,.45),rect(x+.04,.97+h,z,.48,.42)],dressed);
    return {sockets:{grips:[[-.28,.74,1.76],[.28,.74,1.76]],axle:[0,.385,-.09],cargo:[0,.98,0]},
      movingParts:['wheelset'],axis:[1,0,0],rotateDegrees:[0,360]};
  });
  make('cave-quarry-brace','채석장 쐐기 버팀목',cave,m=>{
    m.part('timber-prop','wood');
    m.box(0,0,0,.83,.21,.73,rock,true);
    m.loft([rect(0,.20,0,.30,.29),rect(.29,2.74,-.1,.28,.26)],timber,{solid:true});
    m.box(.29,2.67,-.1,.81,.17,.49,blackWood,true);
    m.loft([rect(.29,2.81,-.10,.70,.36),rect(.54,2.91,-.10,.16,.32)],wornWood);
    beam(m,[-.26,.19,.12],[.21,1.66,-.04],.065,blackWood);
    return {sockets:{ground:[0,0,0],bearing:[.29,2.88,-.1]}};
  });
  return out;
}
