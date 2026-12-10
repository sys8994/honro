import { model, ring, rect, rock, dressed, timber, iron } from './env-a2-model.mjs';

const clay = [.21,.085,.049];
const tile = [.098,.124,.13];
const shadow = [.073,.078,.071];
const stone = [.37,.38,.335];
const caveBronze = ([x,y,z]) => {
  const patina = .48 + .17*Math.sin(x*2.6+z*2.7)*Math.sin(y*1.9-x*1.3)
    + .12*Math.cos(y*.51+z*1.9) + .064*Math.sin(y*6.1+z*9.8);
  return [.135+patina*.067,.163+patina*.12,.145+patina*.10];
};

export function temple() {
  const m=model('cave-jamunsa','잠운사 절벽 전각','building',['cave','temple']);
  m.part('weathered-stylobate','stone');
  m.loft([rect(0,0,0,10.2,6.4),rect(0,.27,0,10.3,6.45),rect(0,.71,0,9.85,6.15)],rock,{solid:true});
  m.box(0,.71,0,10,.16,6.30,dressed,true);
  // Uneven dressed blocks and the surviving worn central step, cut into the existing stylobate silhouette.
  for(const [x,w,h,z] of [[-4.50,.91,.20,3.14],[-3.43,1.10,.25,3.12],[-2.28,1.04,.23,3.13],[2.28,1.05,.21,3.14],[3.43,1.13,.26,3.12],[4.49,.91,.20,3.13]]){
    m.loft([rect(x,.31,z,w,.16),rect(x+.035,.31+h,z-.016,w*.91,.14)],rock);
  }
  m.box(0,.22,3.27,2.18,.24,.29,rock);
  m.box(.035,.46,3.18,2.04,.22,.32,dressed);
  for(let row=0;row<2;row++)for(let i=0;i<8;i++){
    if(i===3||i===4)continue;
    m.box((i-3.5)*1.21+(row-.5)*.13,.07+row*.28,3.14,1.17,.24,.17,i%3?stone:rock);
  }
  m.part('hall-and-maru','wood');
  m.box(0,.87,-.53,8.45,3.25,4.23,shadow,true);
  for(const x of [-4.45,-1.53,1.53,4.45])for(const z of [-2.62,2.38]){
    m.loft([ring(.87,.29,.28,x,z,10),ring(1.06,.27,.27,x,z,10)],dressed);
    m.loft([ring(1.04,.183,.172,x,z,10),ring(2.12,.200,.187,x,z,10),ring(3.91,.157,.15,x,z,10)],clay,{solid:true,smooth:true});
    m.box(x,3.74,z,.53,.24,.47,timber);
    m.box(x,3.98,z,.79,.18,.75,clay);
    m.box(x,4.14,z,1.05,.15,.86,[.13,.18,.145]);
  }
  for(const z of [-2.6,2.40])m.box(0,3.89,z,9.5,.21,.28,clay);
  for(const x of [-3,0,3]){
    m.box(x,1.08,1.615,2.32,2.48,.1,timber);
    m.box(x,1.24,1.676,2.08,2.25,.056,[.23,.215,.135]);
    for(let i=0;i<10;i++)m.box(x+(i-4.5)*.219,1.18,1.726,.036,2.38,.048,shadow);
    for(const y of [1.78,2.32,2.68,3.12,3.49])m.box(x,y,1.749,2.20,.043,.034,shadow);
  }
  // Repaired braces, lintel and narrow boarded side wall: dark, weathered timber joinery.
  for(const side of [-1,1]){
    m.tube([[side*4.42,3.16,2.38],[side*3.68,3.89,2.38]],.095,timber,6);
    m.tube([[side*4.42,3.16,-2.62],[side*3.72,3.89,-2.62]],.095,timber,6);
    for(let i=0;i<7;i++){
      const z=-2.48+i*.65;
      m.box(side*4.19,1.06,z,.085,2.49,.56,i===3?[.28,.18,.10]:timber);
    }
  }
  m.box(0,3.43,2.54,.90,.34,.06,shadow);
  m.box(0,3.77,2.48,2.1,.19,.17,timber);
  m.part('upswept-tiled-roof','stone');
  const roofY=(x,z)=>5.83-1.65*Math.pow(Math.abs(z)/3.72,.68)+.51*Math.pow(Math.abs(x)/5.78,5)+.17*Math.pow(Math.abs(z)/3.72,8);
  for(const side of [-1,1]){
    const rows=[0,.12,.15,.26,.29,.40,.43,.54,.57,.68,.71,.82,.85,.96,1].map((t,j)=>Array.from({length:41},(_,i)=>{
      const x=(i/20-1)*(4.68+1.1*t),z=side*t*3.72;
      return [x,roofY(x,z)+(i%2)*(.060+.009*Math.cos(i*1.8))-.045*Math.sin(i*.42)*Math.sin(t*Math.PI)-(j%2===1?.020:0)*Math.sin(t*Math.PI),z];
    }));
    for(let j=1;j<rows.length;j++)for(let i=0;i<40;i++){
      const q=[rows[j-1][i],rows[j][i],rows[j][i+1],rows[j-1][i+1]];
      m.quad(...(side>0?q:q.reverse()),tile.map(c=>c*(i%2?.97:1.05)*(j%2===0?.84:1.03)));
    }
    const eave=rows.at(-1);
    for(let i=1;i<eave.length;i++){
      const a=eave[i-1],b=eave[i],down=([x,y,z])=>[x,y-.19,z];
      m.quad(...(side>0?[a,down(a),down(b),b]:[b,down(b),down(a),a]),tile);
    }
  }
  for(const side of [-1,1]){
    const end=(t,sign)=>{const x=side*(4.68+1.1*t),z=sign*t*3.72;return [x,roofY(x,z),z]};
    for(const sign of [-1,1]){
      const points=[0,.19,.38,.58,.78,1].map(t=>end(t,sign));
      m.tube(points,.075,tile,8,[0,1,0]);
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],lower=([x,,z])=>[x-side*.51,4.13,z*.76];
        const q=[a,b,lower(b),lower(a)];
        m.quad(...(side*sign>0?q:q.reverse()),shadow);
      }
    }
  }
  m.tube([[-4.92,6.16,0],[-4.45,5.94,0],[-3,5.91,0],[3,5.91,0],[4.45,5.94,0],[4.92,6.16,0]],.12,tile);
  return {...m.build(),contract:{sockets:{recordDoor:[0,.87,1.64],frontSill:[0,.87,3.15],lamp:[3.8,.87,2.70]}}};
}

function reliefLoft(m, profile, color, shape, sides=48) {
  const sections=[];
  for(let j=1;j<profile.length;j++)for(let k=0;k<4;k++){
    const t=k/4;
    sections.push(profile[j-1].map((v,i)=>v*(1-t)+profile[j][i]*t));
  }
  sections.push(profile.at(-1));
  m.loft(sections.map(([y,rx,rz,z])=>ring(y,rx,rz,0,z,sides).map(shape)),color,{smooth:true});
}

export function buddha() {
  const m=model('cave-relief-buddha','거대 마애 석불','ground',['cave','temple']);
  m.part('weathered-cliff-and-nimbus','stone');
  const slab=[[0,4.06,1.16,-.5],[1.08,4.38,1.20,-.55],[3.9,4.21,1.17,-.60],
    [6.85,3.98,1.23,-.75],[9.85,3.18,1.08,-.96],[11.61,2.25,.97,-1.06],[12.23,.93,.50,-1.05]];
  m.loft(slab.map(([y,rx,rz,z])=>ring(y,rx,rz,0,z,14).map(([x,y,pz],i)=>[
    x*(1+.085*Math.cos(i*7.2+y*.39)),y+.19*Math.sin(i*2.1)*Math.min(1,y),pz])),rock,{solid:true});
  const mineral = ([x,y,z]) => {
    const wash=.95+.081*Math.sin(x*1.9-y*.59+z*.6)+.049*Math.sin(y*2.2+x*.8);
    return stone.map(c=>c*wash);
  };
  for(const [radius,depth] of [[2.49,.46],[2.61,.35]]){
    const points=Array.from({length:49},(_,i)=>{
      const a=i/48*Math.PI*2;
      return [Math.cos(a)*radius,7.88+Math.sin(a)*radius*1.20,depth+.12*Math.sin(a)];
    });
    m.tube(points,.068,rock,6);
  }
  m.part('lotus-and-seated-robes','stone');
  m.loft([ring(.38,3.59,1.18,0,.32,30),ring(.62,3.78,1.24,0,.34,30),
    ring(.93,3.61,1.26,0,.35,30),ring(1.19,3.33,1.24,0,.40,30)],dressed,{solid:true});
  const lap=[[1.09,2.9,1.06,.54],[1.30,3.36,1.25,.51],[1.75,3.56,1.33,.57],[2.29,3.34,1.29,.60],
    [2.78,3.01,1.18,.57],[3.18,2.42,1.02,.53],[3.61,1.64,.91,.54]];
  m.collision(lap.map(([y,rx,rz,z])=>ring(y,rx*.94,rz*1.13,0,z,14)));
  reliefLoft(m,lap,mineral,([x,y,z])=>{
    // Broad draped stone robe, asymmetric layered hems, not concentric mechanical corrugation.
    const folds=.082*Math.cos(y*8.6-x*x*.58)+.038*Math.cos(y*15.8+x*1.25)*Math.exp(-Math.pow((y-2.3)/1.0,2));
    const knees=.18*Math.exp(-Math.pow((Math.abs(x)-2.23)/.72,2)-Math.pow((y-2.58)/.72,2));
    return [x,y,z+Math.max(0,z-.59)*(.21+folds+knees)];
  });
  const torso=[[2.55,1.44,.96,.52],[3.43,1.62,1.10,.52],[4.24,1.91,1.15,.50],[5.17,2.04,1.16,.47],
    [5.93,1.87,1.08,.43],[6.50,1.56,.91,.44],[6.94,.99,.82,.45],[7.24,.62,.70,.47],[7.55,.54,.67,.49]];
  m.collision(torso.map(([y,rx,rz,z])=>ring(y,rx*.94,rz*1.01,0,z,12)));
  reliefLoft(m,torso,mineral,([x,y,z])=>{
    const front=Math.max(0,z-.63);
    const collar=Math.exp(-Math.pow((y-(5.46+.78*Math.abs(x)))/.15,2))*.22;
    const folds=Math.cos((x*.46+y*.36+Math.pow(x+.14,2)*.14)*12)*.099*Math.exp(-Math.pow((y-4.65)/1.7,2));
    const shoulder=Math.exp(-Math.pow((x+.98)/.50,2)-Math.pow((y-5.85)/1.2,2))*.17;
    return [x,y,z+front*(collar+folds+shoulder)];
  });
  m.part('hands-and-mudra','stone');
  const handProfile=[[2.77,.13,.12],[2.94,.28,.185],[3.13,.54,.21],[3.32,.69,.20],[3.45,.48,.17],[3.53,.24,.13]];
  m.loft(handProfile.map(([y,rx,rz])=>ring(y,rx,rz,.28,1.72,24)),mineral,{smooth:true});
  m.tube([[-1.49,5.71,.88],[-1.67,4.76,1.03],[-1.71,4.0,1.39],[-1.70,3.35,1.70],[-1.30,2.94,1.89]],
    [.55,.42,.30,.27,.19],mineral,16);
  m.tube([[1.48,5.72,.84],[1.60,4.90,1.10],[1.31,4.08,1.40],[.94,3.51,1.66],[.58,3.30,1.71]],
    [.55,.42,.30,.22,.18],mineral,16);
  m.loft([[2.44,.11,.10],[2.70,.23,.15],[2.98,.26,.20],[3.17,.17,.17]].map(([y,rx,rz])=>
    ring(y,rx,rz,-1.39,1.87,20)),mineral,{smooth:true});
  m.part('carved-head-and-usnisa','stone');
  const head=[[7.29,.41,.59,.52],[7.55,.61,.72,.54],[7.84,.81,.80,.52],[8.18,1.02,.88,.51],
    [8.59,1.09,.90,.52],[9.03,1.11,.85,.51],[9.42,1.00,.79,.49],[9.75,.78,.65,.46],[10.02,.38,.48,.44],
    [10.26,.39,.39,.41],[10.43,.26,.26,.40],[10.51,.065,.075,.38]];
  m.collision(head.map(([y,rx,rz,z])=>ring(y,rx*.94,rz*1.06,0,z+.06,12)));
  reliefLoft(m,head,([x,y,z])=>mineral([x,y,z]).map(c=>c*(y>9.46?.77:1)),([x,y,z])=>{
    if(z<.88)return [x,y,z];
    const bump=(fx,fy,w,h,a)=>a*Math.exp(-Math.pow((x-fx)/w,2)-Math.pow((y-fy)/h,2));
    // Calm Korean rock-carved expression: soft orbital transitions, heavy closed upper lids,
    // shallow lip seam and broader, less projecting nose. The surface is continuous.
    const ax=Math.abs(x);
    const nose=bump(0,8.64,.21,.43,.235)+bump(0,8.40,.27,.13,.12);
    const brow=bump(Math.sign(x)*.45,8.89,.38,.16,.075);
    const lidY=8.70-.11*Math.pow((ax-.40)/.39,2);
    const lid=.095*Math.exp(-Math.pow((ax-.43)/.34,4)-Math.pow((y-lidY)/.075,2));
    const seam=-.071*Math.exp(-Math.pow((ax-.43)/.32,4)-Math.pow((y-lidY+.045)/.043,2));
    const cheek=bump(Math.sign(x)*.54,8.36,.36,.29,.07);
    const lips=bump(0,8.045,.33,.104,.072)+bump(0,7.92,.28,.098,.050)-bump(0,7.994,.30,.024,.035);
    const chin=bump(0,7.72,.49,.17,.035);
    return [x,y,z+nose+brow+lid+seam+cheek+lips+chin];
  },64);
  for(const x of [-1.03,1.03])m.loft([[7.85,.085,.102],[8.15,.16,.16],[8.77,.19,.20],[9.08,.10,.11]].map(([y,rx,rz])=>
    ring(y,rx,rz,x,.74,12)),mineral,{smooth:true});
  return {...m.build(),contract:{sockets:{wallContact:[0,5,-1.55],offeringDatum:[0,0,2.2]},visualOnly:['halo','upper robe details','hands'],front:'+Z'}};
}

export function bell(id, label, hanging) {
  const m=model(id,label,'ground',['cave','temple']);
  const lip=hanging?4.9:.49;
  m.part('bell-body','bronze',[0,lip,0]);
  const path=[[.24,.11],[.24,3.23],[.12,3.47],[0,3.59],[.07,3.66],[.22,3.68],[.35,3.58],[.63,3.53],[1.3,3.45],[2.45,3.40],
    [4.45,3.34],[5.65,3.20],[6.42,3.04],[7.18,2.75],[7.49,2.38],[7.71,1.45],[7.77,.79],[7.77,.09]];
  // Lower inner wall faces back toward the hollow mouth. The body rim remains open underneath.
  const contour=[[.25,3.24],[1.34,3.19],[3.8,3.08],[5.8,2.91],[6.91,2.46],[7.32,1.74],[7.41,.18]].reverse();
  const wall=[...contour,...path.slice(2)];
  m.loft(wall.map(([y,r])=>ring(lip+y,r,r,0,0,64)),caveBronze,{smooth:true});
  if(hanging){
    const sections=[[0,3.60,3.24],[.22,3.66,3.24],[1.3,3.45,3.17],[4.45,3.34,3.01],[6.42,3.04,2.72],[7.5,2.38,1.26]];
    for(let i=0;i<24;i++){
      const a=2*Math.PI*i/24,b=2*Math.PI*(i+1)/24;
      m.collision(sections.map(([y,r,inset])=>[[a,r],[b,r],[b,inset],[a,inset]].map(([t,d])=>
        [d*Math.cos(t),lip+y,d*Math.sin(t)])));
    }
    m.collision([ring(lip+7.50,2.36,2.36,0,0,20),ring(lip+7.77,.78,.78,0,0,20)]);
  }else{
    // In this pose the mouth is on its stone seating, so the bell can be a continuous scenery solid.
    m.collision([[0,3.64],[.25,3.65],[1.3,3.45],[4.45,3.34],[6.42,3.04],[7.5,2.38],[7.77,.79]]
      .map(([y,r])=>ring(lip+y,r,r,0,0,20)));
  }
  m.part('casting-bands-and-bosses','bronze',[0,lip,0]);
  const lipColor=[.235,.29,.223];
  // Thin worn casting ribs and rectangular frames around the existing nine bosses.
  // The two poses share these precise local coordinates; no change to the mouth or swept envelope.
  for(let section=0;section<4;section++){
    const a0=section*Math.PI*.5+Math.PI*.25,at=(a,y,r)=>[r*Math.cos(a),lip+y,r*Math.sin(a)];
    for(const y of [5.42,6.28]){
      m.tube(Array.from({length:9},(_,i)=>at(a0-.19+i*.0475,y,3.245-(y-5.42)*.16)),.026,lipColor,6);
    }
    for(const sign of [-1,1]){
      m.tube([at(a0+sign*.19,5.42,3.245),at(a0+sign*.19,5.85,3.18),at(a0+sign*.19,6.28,3.107)],.027,lipColor,6);
    }
  }
  for(const [y,r] of [[.18,3.69],[.44,3.57],[.79,3.515],[5.39,3.26],[6.64,2.98],[7.23,2.71]]){
    const band=[[y-.055,r-.027],[y,r],[y+.055,r-.027]];
    m.loft(band.map(([v,rad])=>ring(lip+v,rad,rad,0,0,64)),lipColor,{caps:false,smooth:true});
  }
  for(let section=0;section<4;section++){
    const a0=section*Math.PI*.5+Math.PI*.25;
    for(let row=0;row<3;row++)for(let column=-1;column<=1;column++){
      const a=a0+column*.105, y=5.56+.31*row,r=3.22-.04*row;
      m.loft([ring(lip+y-.035,.084,.084,r*Math.cos(a),r*Math.sin(a),10),
        ring(lip+y+.055,.056,.056,(r+.09)*Math.cos(a),(r+.09)*Math.sin(a),10)],lipColor,{smooth:true});
    }
    const a=a0+Math.PI*.25, cx=Math.cos(a),cz=Math.sin(a);
    const strike=Array.from({length:25},(_,i)=>{
      const t=2*Math.PI*i/24,l=.43*Math.cos(t),r=3.45+.012*Math.cos(t*7);
      return [r*cx+l*cz,lip+1.51+.43*Math.sin(t),r*cz-l*cx];
    });
    m.tube(strike,.045,lipColor,6,[cx,0,cz]);
    // Worn eight-petal striking medallion in shallow relief.
    for(let petal=0;petal<8;petal++){
      const t=petal*Math.PI/4;
      const v=(rr,aa)=>[3.46*cx+rr*Math.cos(aa)*cz,lip+1.51+rr*Math.sin(aa),3.46*cz-rr*Math.cos(aa)*cx];
      m.tube([v(.10,t),v(.27,t-.14),v(.32,t),v(.27,t+.14),v(.10,t)],.018,lipColor,5,[cx,0,cz]);
    }
  }
  m.part('dragon-loop-and-sound-pipe','bronze',[0,lip+7.77,0]);
  m.tube([[-.66,lip+7.73,.05],[-.78,lip+8.20,.08],[-.47,lip+8.73,.06],[.11,lip+8.98,.04],
    [.57,lip+8.79,0],[.65,lip+8.37,-.04],[.48,lip+8.10,-.08],[.25,lip+8.18,-.20]],
    [.32,.37,.33,.27,.28,.34,.24,.13],caveBronze,16);
  m.loft([[7.77,.24],[8.1,.28],[8.44,.24],[8.70,.26]].map(([y,r])=>ring(lip+y,r,r,-.73,-.54,22)),lipColor,{smooth:true});
  if(hanging){
    m.part('suspension-shackle','iron',[0,lip+8.88,0]);
    m.tube([[-.18,lip+8.70,0],[-.28,lip+9.26,0],[0,lip+9.50,0],[.29,lip+9.26,0],[.18,lip+8.70,0]],.10,iron);
    m.part('bell-suspension-frame','wood');
    for(const x of [-4.17,4.17])for(const z of [-1.54,1.54]){
      m.box(x,0,z,.72,.54,.75,rock,true);
      m.loft([rect(x,.54,z,.39,.39),rect(x*.94,14.50,z,.34,.36)],timber,{solid:true});
    }
    for(const z of [-1.54,1.54]){
      m.box(0,14.34,z,8.61,.55,.54,timber,true);
      for(const x of [-3.96,3.96]){
        m.tube([[x,12.55,z],[x*.56,14.49,z]],.14,timber,4);
        m.box(x,14.25,z,.49,.30,.61,iron);
      }
    }
    m.box(0,14.31,0,.61,.58,3.79,timber,true);
    m.part('seating-blocks','stone');
  }else m.part('seating-blocks','stone');
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=3.30*Math.cos(a),z=3.30*Math.sin(a);
    m.loft([ring(0,.66,.50,x,z,6),ring(.36,.68,.52,x,z,6),ring(.49,.61,.48,x,z,6)],rock,{solid:true});
  }
  return {...m.build(),contract:{state:hanging?'suspended':'seated',sockets:{centre:[0,lip+4,0],lip:[0,lip,0],
    hang:[0,lip+8.81,0],restingDatum:[0,.49,0],strike:[0,lip+1.51,3.46]},
    movingParts:['bell-body','casting-bands-and-bosses','dragon-loop-and-sound-pipe'],axis:[0,1,0],travel:[.49,4.9],sweptRadius:3.70}};
}
