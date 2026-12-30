import {PASS} from './pass.mjs';

// The evening 설오 comes to the inn. The man who lights the pass went up the
// night before and is not down: his lamps have burned out, and his horse's bell
// is pulled at from one place. Only the time of it is kept here; what is seen
// and heard always has its cause in it. Nothing is saved.
const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const span=(t,from,to,rise=.7,fall=.9)=>smooth(t,from,from+rise)*(1-smooth(t,to,to+fall));

export const inn='rest-interlude-v1-1-tavern',dusk=.42;
const lamps=PASS.lamps.map(row=>row.id);
// Gaps between the pulls at the harness bell: an animal's, never a clock's.
const pulls=[5.6,9.4,3.1,12.2,7.7,14.6,4.4,10.3];
const breath=4.1;

// `home`: any later evening, when he is safe and the lamps burn. `left`: a
// battle on the pass waits for 설오, and holds the lamps as they were.
export function createEvening({home=false,left=false}={}){
  const settled=home||left,tug={at:3.2,n:0,held:0,hard:false};
  let sinceRing=Infinity;
  const now={hour:home?0:dusk,lit:new Set(home?lamps:[]),hush:settled?0:.45,still:0,cues:[]};
  const cue=(sound,from)=>now.cues.push({sound,from});
  function ring(){
    cue('tug','cart');if(tug.hard)cue('shake','cart');
    tug.hard=false;sinceRing=0;
  }
  return {
    now,settled,
    get sinceRing(){return sinceRing;},
    // One stroke from beyond the ridge: the wind that takes the lamp follows it.
    toll(){if(!settled)cue('toll','beyond');},
    // The bell is pulled as 설오 comes in earshot and calls out. For a held
    // breath nothing answers; then something has the harness again, harder.
    call(){if(!settled){ring();tug.held=breath;tug.at=0;tug.hard=true;}},
    pull(){if(!settled)ring();},
    // `asleep`: a menu lies over it. `calm`: nothing pulls at the harness.
    // What was rung between two steps is heard on the second.
    step(dt,{asleep=false,calm=false}={}){
      if(asleep){now.cues.length=0;return now;}
      sinceRing+=dt;
      tug.held=Math.max(0,tug.held-dt);
      now.still=smooth(breath-tug.held,.3,1.2)*smooth(tug.held,0,.5);
      if(!settled&&!calm){
        tug.at-=dt;
        if(tug.at<=0&&!tug.held){ring();tug.at=pulls[++tug.n%pulls.length];}
      }
      return now;
    },
    heard(){now.cues.length=0;},
  };
}

// The talk, line by line: where the lens stands, and what 주모 does about it.
// `look` is how long she looks up from the pot, from the moment a line begins;
// `pass` turns her to the road up, `point` lifts her hand to it.
const quiet={look:0,pass:0,point:0,rest:0,bow:0};
export const talk=[
  {shot:'pair',   host:t=>({...quiet,look:smooth(t,1.1,1.7)})},
  {shot:'host',   host:t=>({...quiet,look:1-span(t,.7,2.3,.5,.6)})},
  {shot:'guest',  host:()=>({...quiet,look:1})},
  {shot:'pass',   host:t=>({...quiet,look:span(t,-1,.3,.5,.5)+smooth(t,4.4,5.1),pass:span(t,.4,4.2,.6,.8),point:span(t,.7,2.7,.6,.9),rest:span(t,.3,4.4)})},
  {shot:'guest',  host:t=>({...quiet,look:1,rest:smooth(t,.3,1)})},
  {shot:'over',   host:t=>({...quiet,look:1-span(t,2.1,3.3,.5,.5),rest:1-smooth(t,1.2,2.2)})},
  {shot:'host',   host:t=>({...quiet,look:1-span(t,.1,1.1,.3,.5)*.8,bow:span(t,.1,1,.4,.6)})},
  {shot:'host',   host:t=>({...quiet,look:1-span(t,1.4,2.8,.4,.5)})},
  {shot:'guest',  host:t=>({...quiet,look:1-smooth(t,1.6,2.4)})},
];
// Without words she works, looks up at the guest now and then, and stops
// whenever the bell moves.
export function atWork(t,sinceRing){
  const heard=span(sinceRing,.5,2.5,.6,.8),beat=(t+3)%8.6;
  return {...quiet,look:span(beat,4.6,6.1,.5,.6)*(1-heard),pass:heard*.8,rest:heard};
}
