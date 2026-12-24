import {PASS} from './pass.mjs';

// The man who lights the pass goes up one evening, and is not down the next.
// This keeps only the time of it: which lamps burn, where he and his bell are,
// what hour the sky shows and what the lens holds. No scene, no sound, nothing
// saved. What the player hears and sees always has its cause here.
const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const span=(t,from,to,rise=.7,fall=.9)=>smooth(t,from,from+rise)*(1-smooth(t,to,to+fall));

export const firstTalk='rest-interlude-v1-1-tavern',secondTalk='rest-arrival-talk-v1-1';

const long=[0];
for(let i=1;i<PASS.route.length;i++)long.push(long[i-1]+Math.hypot(PASS.route[i][0]-PASS.route[i-1][0],PASS.route[i][1]-PASS.route[i-1][1]));
export const roadLength=long.at(-1);
export function roadAt(s){
  const at=Math.max(0,Math.min(roadLength,s));
  let i=1;while(i<long.length-1&&long[i]<at)i++;
  const [ax,ay]=PASS.route[i-1],[bx,by]=PASS.route[i],k=(at-long[i-1])/(long[i]-long[i-1]||1);
  return {x:ax+(bx-ax)*k,y:ay+(by-ay)*k,yaw:Math.atan2(bx-ax,by-ay)};
}
// How far up the road each lamp stands, in the order he comes to them.
export const lamps=PASS.lamps.map(({id,xy:[x,y]})=>{
  let best=Infinity,at=0;
  for(let s=0;s<=roadLength;s+=.5){const p=roadAt(s),d=(p.x-x)**2+(p.y-y)**2;if(d<best){best=d;at=s;}}
  return {id,at};
});

// The first picture of the game: he lights the first lamp of the pass.
export const kindling={strike:1.35,lower:2.6,leave:3.1,seconds:5.8,pace:1.12};
// One held shot: the lamps he still has to light, the night, and the next dusk.
export const night={
  light:[.5,3.4],deep:[.2,4.8],toll:6.3,hush:7.2,gust:7.7,out:8.3,each:.46,gutter:.95,
  dark:[12.2,12.85],morrow:13.1,dawn:[14.1,15.1],ring:16.4,end:18.0,
};
export const dusk=.42;
const last=lamps.length-1,firstLamp=lamps[0].at,pace=1.3,halt=3.4,catches=1.0;
// Gaps between the pulls at the harness bell: an animal's, never a clock's.
const pulls=[5.6,9.4,3.1,12.2,7.7,14.6,4.4,10.3];
const breath=4.1;

// `cold` opens on the man himself; `quiet` is for those who asked for less
// motion; `home` is any later evening, when he is safe and the lamps burn;
// `left` is a battle on the pass that waits for her.
export function createEvenings({evening=1,cold=false,quiet=false,home=false,left=false}={}){
  const settled=home||left;
  if(quiet||evening!==1||settled)cold=false;
  let clock=0,passage=null,struck=cold?0:1;
  const man={s:cold?firstLamp:lamps[1].at-16,wait:0,next:1,ring:1.4,step:0};
  const tug={at:3.2,n:0,held:0,hard:false};
  let sinceRing=Infinity,rung=0,out=null;
  const now={evening,hour:0,lit:new Set(),man:null,veil:0,view:null,caption:0,hush:0,gust:0,still:0,music:1,cues:[]};
  if(evening===2&&!settled){now.hour=dusk;now.music=0;now.hush=.55;}
  const cue=(sound,from,gain)=>now.cues.push({sound,from,gain});

  // The next lamp takes; he has it burning from here on.
  function kindle(){struck=Math.max(struck,++man.next);}
  function climb(dt){
    if(man.wait>0){
      const before=man.wait;man.wait=Math.max(0,man.wait-dt);
      if(before>halt-catches&&man.wait<=halt-catches&&man.next<=last)kindle();
      return;
    }
    man.s+=pace*dt;
    if(man.next<=last&&man.s>=lamps[man.next].at){man.s=lamps[man.next].at;man.wait=halt;cue('shake','man');return;}
    // The horse nods as it walks.
    man.ring-=dt;
    if(man.ring<=0){man.step++;man.ring=2.5+((man.step*7)%5)*.31;cue('walk','man');}
  }

  function throughNight(dt){
    const n=night,before=passage.time,t=passage.time+=dt;
    // Whatever a wave of the hand jumped over stays unheard.
    const hit=at=>before<at&&t>=at&&dt<.3,left=lamps.length-passage.first;
    for(let i=0;i<left;i++){
      const at=left===1?(n.light[0]+n.light[1])/2:n.light[0]+(n.light[1]-n.light[0])*i/(left-1);
      if(before<at&&t>=at)struck=Math.max(struck,passage.first+i+1);
      if(hit(at))cue(i%2?'shake':'walk','man');
    }
    if(t<n.dark[0]){
      const k=smooth(t,n.light[0]-.5,n.light[1]+1.6);
      man.s=passage.from+(roadLength-passage.from)*k;
      if(hit(n.light[1]+1.3))cue('walk','man',.6);
      now.man=k<1?{...roadAt(man.s),s:man.s}:null;
      now.hour=2.45*smooth(t,...n.deep)+.55*smooth(t,n.out-.5,n.out+3);
      now.hush=smooth(t,n.hush,n.hush+.45);
      now.gust=smooth(t,n.gust,n.gust+.8)*(1-smooth(t,n.out+2.6,n.out+4));
      if(hit(n.toll))cue('toll','beyond');
      if(hit(n.gust))cue('gust','crest');
      now.music=1-smooth(t,.6,n.toll-.4);
    }else{
      now.man=null;
      if(t>=n.dark[1])now.evening=2;
      now.hour=now.evening===2?dusk:3;
      now.hush=now.evening===2?.55:1;now.gust=0;now.music=0;
      if(hit(n.ring))ring();
    }
    // From the crest down, one after another, as the wind comes to them.
    out=new Set(lamps.filter((_,i)=>t>=n.out+(last-i)*n.each).map(row=>row.id));
    now.veil=smooth(t,...n.dark)*(1-smooth(t,...n.dawn));
    now.caption=smooth(t,n.morrow,n.morrow+.5)*(1-smooth(t,n.dawn[1]+.2,n.dawn[1]+1));
    now.view='valley';
    if(t>=n.end){
      const {done}=passage;passage=null;now.view=null;now.veil=now.caption=0;
      now.evening=2;tug.at=pulls[0]-(n.end-n.ring);
      done?.();
    }
  }
  function ring(){
    cue('tug','cart');if(tug.hard)cue('shake','cart');
    tug.hard=false;sinceRing=0;rung++;
  }

  return {
    now,
    get evening(){return now.evening;},
    get settled(){return settled;},
    get passing(){return !!passage;},
    get kindling(){return cold&&clock<kindling.seconds;},
    get rung(){return rung;},
    get sinceRing(){return sinceRing;},
    get age(){return clock;},
    // He comes to the next lamp as the words turn to him.
    reach(){if(!settled&&now.evening===1&&!passage&&man.next<=last&&!man.wait){man.s=lamps[man.next].at;man.wait=halt;cue('shake','man');}},
    pass(done){
      if(settled||now.evening!==1||passage)return false;
      cold=false;struck=Math.max(struck,1);
      if(man.wait>halt-catches&&man.next<=last)kindle();
      man.wait=0;
      passage={time:quiet?night.dark[0]:0,first:man.next,from:man.s,done};
      return true;
    },
    // A tap hurries what is being shown; it never leaves it half way through.
    hurry(){
      if(passage){
        if(passage.time<.8)return;
        if(passage.time<night.dark[0])passage.time=night.dark[0];
        else if(passage.time>=night.dawn[1])passage.time=night.end;
      }else if(cold&&clock>.4&&clock<kindling.seconds){clock=kindling.seconds;struck=Math.max(struck,1);}
    },
    // The bell is pulled as she comes in earshot, and she calls out. For a held
    // breath nothing answers; then something has the harness again, harder.
    call(){if(!settled){ring();tug.held=breath;tug.at=0;tug.hard=true;}},
    pull(){if(!settled)ring();},
    // `asleep`: a menu lies over it. `calm`: nothing pulls at the harness.
    step(dt,{asleep=false,calm=false}={}){
      now.cues.length=0;
      if(asleep)return now;
      now.view=null;now.veil=now.caption=0;
      clock+=dt;sinceRing+=dt;
      if(passage)throughNight(dt);
      else if(now.evening===1&&!settled){
        now.hour=0;now.hush=now.gust=0;now.music=1;
        if(cold&&clock<kindling.seconds){
          const k=kindling,hit=at=>clock-dt<at&&clock>=at;
          if(hit(k.strike))struck=1;
          if(hit(2.3))cue('shake','ahead');
          if(hit(k.leave+.9))cue('walk','ahead');
          man.s=firstLamp+Math.max(0,clock-k.leave-.35)*k.pace;
        }else climb(dt);
        now.man=man.s<roadLength?{...roadAt(man.s),s:man.s}:null;
      }else{
        now.man=null;now.gust=0;now.hour=home?0:dusk;now.music=settled?1:0;now.hush=settled?0:.55;
        tug.held=Math.max(0,tug.held-dt);
        now.still=smooth(breath-tug.held,.3,1.2)*smooth(tug.held,0,.5);
        if(!settled&&!calm){
          tug.at-=dt;
          if(tug.at<=0&&!tug.held){ring();tug.at=pulls[++tug.n%pulls.length];}
        }
      }
      now.lit.clear();
      if(home)for(const row of lamps)now.lit.add(row.id);
      else if(now.evening===1)for(const row of lamps.slice(0,struck))if(!out?.has(row.id))now.lit.add(row.id);
      return now;
    },
  };
}

// Who looks up at the pass on which line, by story and row.
const still={host:0,guest:0,point:0,sink:0};
const looks={
  [firstTalk]:[
    ()=>still,
    t=>({host:span(t,2.4,9),guest:span(t,3.1,9),point:0,sink:span(t,.35,1.7,.5,.6)}),
    t=>({host:span(t,0,2.9,.25),guest:span(t,.45,9),point:span(t,.15,2.5,.5),sink:0}),
    t=>({host:span(t,.2,1.1)*.4,guest:1-smooth(t,.35,1.2),point:0,sink:smooth(t,1.7,2.5)*.5}),
  ],
  [secondTalk]:[
    t=>({host:1-smooth(t,2.7,3.5),guest:span(t,.5,9),point:0,sink:0}),
    t=>({host:smooth(t,1.1,1.8),guest:1,point:0,sink:0}),
    t=>({host:1,guest:1-smooth(t,.5,1.3)*.9,point:0,sink:0}),
    t=>({host:1-smooth(t,.3,1.2),guest:1-smooth(t,2.1,2.9),point:0,sink:0}),
    ()=>still,
    t=>({...still,sink:span(t,.1,1.1,.4,.6)*.8}),
  ],
};
export const eveningLooks=(id,index,age)=>looks[id]?.[index]?.(age)??still;
// Between the lines, both listen for a moment whenever the bell moves.
export const listening=age=>({host:span(age,.45,2.6),guest:span(age,.2,1.7),point:0,sink:0});
