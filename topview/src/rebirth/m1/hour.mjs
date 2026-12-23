import {PASS} from './pass.mjs';

// The evening passes as 설오 climbs: dusk embers at the foot, a dark wood in
// the middle, the moon on the pass. It never runs backwards within one visit.
const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const long=[0];
for(let i=1;i<PASS.route.length;i++)long.push(long[i-1]+Math.hypot(PASS.route[i][0]-PASS.route[i-1][0],PASS.route[i][1]-PASS.route[i-1][1]));
export function climbShare(x,y){
  let best=Infinity,at=0;
  for(let i=1;i<PASS.route.length;i++){
    const [ax,ay]=PASS.route[i-1],dx=PASS.route[i][0]-ax,dy=PASS.route[i][1]-ay,l=dx*dx+dy*dy||1;
    const t=Math.min(1,Math.max(0,((x-ax)*dx+(y-ay)*dy)/l)),d=(x-ax-dx*t)**2+(y-ay-dy*t)**2;
    if(d<best){best=d;at=long[i-1]+(long[i]-long[i-1])*t;}
  }
  return at/long.at(-1);
}
export const hourAt=share=>smooth(share,.02,.36)+smooth(share,.60,.93);
export function createHour(){
  let visit,shown,target=0,last=0;
  return battle=>{
    const p=battle?.units?.find(u=>u.id==='p-archer')?.hpx?.position;
    if(!p)return shown??0;
    const key=battle.session??battle,now=performance.now();
    if(key!==visit){visit=key;shown=undefined;target=0;}
    target=Math.max(target,hourAt(climbShare(p.x,p.y)));
    if(shown===undefined)shown=target;
    else if(target-shown>.004){
      const next=Math.min(target,shown+Math.min(.4,(now-last)/1000)*.04);
      // Sky, shadows and film follow in small even steps.
      if(next-shown>=.008||next===target)shown=next;else return shown;
    }
    last=now;
    return shown;
  };
}
