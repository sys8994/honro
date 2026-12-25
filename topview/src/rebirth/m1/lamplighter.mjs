// The man who keeps the lamps of the pass, on foot. He stops at a lamp that is
// dark until it has taken, walks by one that burns, and the bell that goes with
// him sounds as he walks. Time only: where the road lies is the caller's.
const halt=3.4,catches=1;

//   stops    distance of each lamp along his road, in the order he meets them
//   burning  whether lamp i burns already; kindle(i) when it takes
export function createLamplighter({stops,s=0,next=0,ring=1.4,pace=1.3,burning,kindle,cue}){
  let steps=0;
  const strike=()=>kindle(man.next++);
  const man={s,next,wait:0,
    // He is at the next lamp now.
    reach(){
      if(man.wait||man.next>=stops.length)return;
      man.s=stops[man.next];man.wait=halt;cue('shake');
    },
    // Whatever he has begun is done at once.
    finish(){if(man.wait>halt-catches)strike();man.wait=0;},
    step(dt){
      if(man.wait>0){
        const before=man.wait;man.wait=Math.max(0,before-dt);
        if(before>halt-catches&&man.wait<=halt-catches)strike();
        return;
      }
      man.s+=pace*dt;
      while(man.next<stops.length&&man.s>=stops[man.next]){
        if(!burning?.(man.next))return man.reach();
        man.next++;
      }
      ring-=dt;
      if(ring<=0){steps++;ring=2.5+((steps*7)%5)*.31;cue('walk');}
    },
  };
  return man;
}
