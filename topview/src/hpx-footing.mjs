// The legs of a walking body (TERRAIN-PLAY 2026-12-26). HPX decides every
// contact, fall and impulse. What a pair of legs adds is only this: they hold
// the ground through a crease, they take a stair, and they look for a foothold
// when a body hangs between rocks with nothing under its sole.
import {HPX_GRAVITY} from './hpx-parameters.mjs';
import {MAX_WALK_SLOPE} from './cte/movement.mjs';

const point=(x,y,z=0)=>({x,y,z});
// The skin every HPX contact keeps: a sole flush with a deck catches its rim.
const skin=.001,lift=.01,minNormal=Math.cos(MAX_WALK_SLOPE)-1e-7;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
// The height one stride takes, by the height of the body: .42 m for a hero.
export const stepHeight=shape=>Math.max(.12,Math.min(.6,(shape.high+shape.radius-shape.origin.z)*.24));

export function createFooting({support,sweep,solid,deep}){
  const footing=floor=>floor&&floor.landable!==false&&floor.normal.z>=minNormal&&!deep(floor);
  // Up, across and down again: the whole body fits along the way of a step.
  function clear(shape,from,to,rim=false){
    const top=Math.max(from.z,to.z)+lift,over=point(from.x,from.y,top),above=point(to.x,to.y,top);
    // The point precisely under the sole can be below a thin deck's
    // underside at its rim. Lifting that point onto the supported lip must
    // still sweep every body capsule (including the head).
    const up=top-from.z>lift*2&&sweep(shape,from,over,rim);
    if(up&&up.normal.z<-.05||sweep(shape,over,above))return false;
    // Down to the sole's own height: an edge met before that would stay in the body.
    const drop=top-to.z-lift*.5,down=sweep(shape,above,point(to.x,to.y,to.z+lift*.5));
    return !down||down.normal.z>.5&&(1-down.t)*drop<=.02;
  }

  // Down a steep stair a round sole cannot lie flat on a narrow tread: it leans on the edge of the one behind.
  // How far over the tread it then rests; NaN where it does not get there.
  function leaning(shape,from,to){
    const top=from.z+lift,above=point(to.x,to.y,top);if(sweep(shape,point(from.x,from.y,top),above))return NaN;
    const down=sweep(shape,above,to);if(!down)return 0;
    const sit=(1-down.t)*(top-to.z);return down.normal.z>.35&&sit<=shape.radius*.62?sit+skin:NaN;
  }

  // Over something low with no foothold on it, a log or a root: up beside it, across, and down on ground of much the same height.
  function cross(shape,from,way,start,limit,rate,dt){
    for(let d=start+shape.radius;d<=start+shape.radius*2+limit;d+=.05){
      const floor=support(from.x+way.x*d,from.y+way.y*d,from.z+limit+lift),rise=floor?floor.z-from.z:NaN;
      if(!(Math.abs(rise)<=.16)||!footing(floor))continue;
      const to=point(floor.x,floor.y,floor.z+skin),on=point(to.x+way.x*.3,to.y+way.y*.3,to.z+.12);
      // Never into the middle of a ring of stones: there has to be room to walk on.
      if(sweep(shape,point(to.x,to.y,on.z),on))continue;
      for(const over of [limit*.4,limit*.7,limit]){
        const top=Math.max(from.z,to.z)+over,up=point(from.x,from.y,top),far=point(to.x,to.y,top);
        if(sweep(shape,point(from.x,from.y,from.z+lift),up)||sweep(shape,up,far))continue;
        const drop=top-to.z-lift*.5,down=sweep(shape,far,point(to.x,to.y,to.z+lift*.5));
        if(!down||down.normal.z>.5&&(1-down.t)*drop<=.02)return {from:{...from},to,rise,over,time:0,span:Math.max(dt,(d+over*.8)/rate),rate};
      }
    }
    return null;
  }

  /** The next tread, up, down or over a crack, of a body walking along `wish`. */
  function stride(body,shape,wish,dt){
    const rate=Math.hypot(wish.x,wish.y);
    if(!body.ground||rate<.25)return null;
    const from=body.position,limit=stepHeight(shape),reach=Math.max(.05,rate*dt*1.5);
    const heading=(turn=0)=>{const c=Math.cos(turn)/rate,s=Math.sin(turn)/rate;return point(wish.x*c-wish.y*s,wish.x*s+wish.y*c);};
    const at=(way,d)=>support(from.x+way.x*d,from.y+way.y*d,from.z+limit+lift);
    const tread=(way,start,end,fits,climbs=false,rim=false)=>{
      for(let d=start;d<=end;d+=.05){
        const floor=at(way,d),rise=floor?floor.z-from.z:NaN;
        if(!(Math.abs(rise)<=limit)||!fits(rise)||!footing(floor))continue;
        // A round sole rests a little above the point under its middle where the tread itself slopes.
        const sit=climbs?shape.radius*(1/floor.normal.z-1):0,to=point(floor.x,floor.y,floor.z+skin+sit);
        if(clear(shape,from,to,rim))return {from:{...from},to,rise:rise+sit,...(sit>skin&&{sit}),time:0,span:Math.max(dt,(d+Math.abs(rise)*.6)/rate),rate};
      }
      return null;
    };
    const way=heading(),hit=sweep(shape,from,point(from.x+way.x*reach,from.y+way.y*reach,from.z));
    if(hit){
      // The low lip of a ramp or a stair: rolled onto, it would hold the body with nothing under its sole.
      // Braking can leave the sole exactly on the vertical edge of a low
      // deck. Here the point ray sees a wall at t=0, not the rounded lip.
      // Try the same checked step onto the deck, never skip a collision.
      if(hit.t<1e-5&&Math.abs(hit.normal.z)<1e-5&&hit.kind!=='boundary'){
        const rim=tread(way,.04,reach+.04,rise=>rise>.004&&rise<=.03,true,true);
        if(rim)return rim;
      }
      const lip=hit.normal.z>.5&&hit.landable===false&&hit.faceNormal?.z<.5;
      if(hit.kind==='boundary'||hit.normal.z>.5&&!lip||!lip&&hit.normal.x*way.x+hit.normal.y*way.y>-.2)return null;
      const start=hit.t*reach+.04,up=rise=>rise>(lip?.004:.03);
      // A stair met at a slant: the foot goes to the tread beside it.
      for(const turn of [0,.45,-.45,.9,-.9]){const step=tread(turn?heading(turn):way,start,start+shape.radius*2+.16,up,true);if(step)return step;}
      // Met at a slant, it is walked along as before.
      return lip||hit.normal.x*way.x+hit.normal.y*way.y>-.7*Math.hypot(hit.normal.x,hit.normal.y)?null:cross(shape,from,way,start,limit,rate,dt);
    }
    const next=at(way,reach);
    if(next&&next.z>=from.z-Math.max(.09,reach*1.05)){
      // One that leans on the edge behind stands well above its tread; it goes on down, not out into the air.
      const under=at(way,0);if(!under||from.z-under.z<.08||under.normal.z<.999)return null;
    }
    // Over a crack no wider than a stride, else down to the lower tread.
    const on=tread(way,reach+.04,reach+limit*1.3,rise=>rise>=-.03)??tread(way,reach+.04,reach+shape.radius*2+.2,rise=>rise<-.03);if(on)return on;
    let best=null;
    for(let d=reach+.04;d<=reach+shape.radius+.1;d+=.03){
      const floor=at(way,d),rise=floor?floor.z-from.z:NaN;if(!(rise<-.03&&rise>=-limit)||!footing(floor))continue;
      const to=point(floor.x,floor.y,floor.z+skin),sit=leaning(shape,from,to);if(!(sit<(best?.sit??Infinity)-.004))continue;
      best={from:{...from},to:{...to,z:to.z+sit},rise:to.z+sit-from.z,sit,time:0,span:Math.max(dt,(d+Math.abs(rise)*.6)/rate),rate};
    }
    return best&&best.rise<-.004?best:null;
  }

  /** Carries a begun step on; true while it still owns the body. */
  function advance(body,dt){
    const s=body.step;
    if(!s)return false;
    s.time=Math.min(s.span,s.time+dt);
    const t=s.time/s.span,across=s.rise>0?smooth((t-.12)/.88):smooth(t/.88),height=s.rise>0?smooth(t/.72):smooth((t-.35)/.65);
    const last=body.position;
    body.position=point(s.from.x+(s.to.x-s.from.x)*across,s.from.y+(s.to.y-s.from.y)*across,s.from.z+s.rise*height+(s.over??0)*Math.sin(Math.PI*smooth(across)));
    body.quiet=0;body.passive=false;
    if(t<1){
      body.velocity=point((body.position.x-last.x)/dt,(body.position.y-last.y)/dt,(body.position.z-last.z)/dt);
      return true;
    }
    const floor=support(s.to.x,s.to.y,s.to.z+.02),length=Math.hypot(s.to.x-s.from.x,s.to.y-s.from.y)||1;
    const rate=s.rate??0,n=floor?.normal??point(0,0,1),x=(s.to.x-s.from.x)/length*rate,y=(s.to.y-s.from.y)/length*rate;
    body.position={...s.to};
    // What stood there may have broken under the step: then it falls.
    body.ground=floor&&Math.abs(floor.z+(s.sit??0)-s.to.z)<=.03?floor:null;
    if(body.ground&&!s.sit)body.position.z=floor.z+skin;
    body.velocity=point(x,y,body.ground?-(x*n.x+y*n.y)/n.z:0);
    delete body.step;
    return true;
  }

  /** A walking sole follows the slope over a crease instead of leaving it. */
  function hold(body,shape,start,dt){
    const p=body.position,run=Math.hypot(p.x-start.x,p.y-start.y);
    const reach=run*1.05+.012,floor=support(p.x,p.y,p.z+Math.min(.05,run+.004));
    if(!floor||p.z-floor.z>reach||floor.normal.z<minNormal)return false;
    const v=body.velocity,n=floor.normal,normal=v.x*n.x+v.y*n.y+v.z*n.z;
    const gap=p.z-floor.z;
    if(gap>=(body.blocked?skin*.4:-1e-7)&&gap<=skin*2.5&&Math.abs(normal)<=1e-7){body.ground=floor;return true;}
    // Faster upwards than one step of gravity takes back: a real leap.
    if(normal>HPX_GRAVITY*dt+1.2)return false;
    const to=point(p.x,p.y,floor.z+skin);
    if(gap>.004){const hit=sweep(shape,p,to);if(hit&&hit.normal.z<.5)return false;}
    body.position=to;
    body.velocity=point(v.x,v.y,-(v.x*n.x+v.y*n.y)/n.z);
    body.ground=floor;
    return true;
  }

  /** How deep a standing body is in the solids round it: squeezed between two, no drive frees it. */
  function pressed(shape,at){
    let depth=0;
    for(const [x,y] of [[.002,0],[-.002,0],[0,.002],[0,-.002]])depth=Math.max(depth,sweep(shape,at,point(at.x+x,at.y+y,at.z))?.overlap??0);
    return depth;
  }

  /** The nearest place a body hanging without support can set its feet. */
  function foothold(body,shape,fits){
    const from=body.position,rows=[];
    for(const r of [0,.12,.24,.36,.5,.7,.95,1.25])for(let i=0;i<(r?12:1);i++){
      const a=i*Math.PI/6,floor=support(from.x+Math.cos(a)*r,from.y+Math.sin(a)*r,from.z+.45);
      if(!footing(floor)||from.z-floor.z>1.6)continue;
      rows.push({floor,cost:r+Math.abs(floor.z-from.z)*.6});
    }
    rows.sort((a,b)=>a.cost-b.cost);
    const chest=(shape.high-shape.origin.z)*.6;
    for(const {floor} of rows){
      const to=point(floor.x,floor.y,floor.z);
      if(!fits(floor)||pressed(shape,to)>.02)continue;
      const a=point(from.x,from.y,from.z+chest),b=point(to.x,to.y,to.z+chest);
      // No wall may stand between the body and its foothold.
      if(!clear(shape,from,to)&&(solid(a,b)||solid(b,a)))continue;
      const distance=Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z);
      return {from:{...from},to,rise:to.z-from.z,time:0,span:Math.max(.1,distance/2),rate:0};
    }
    return null;
  }
  return {stride,advance,hold,foothold,pressed};
}
