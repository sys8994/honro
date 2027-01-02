// Static CTE scenery, in HPX metres. The battle stores only irreversible changes.
// Each threshold is one delivered impulse (N·s). No accumulation from locomotion.
import {sceneryFire} from './hpx-fire.mjs';
import {attackImpulse,attackProfile} from './hpx-attacks.mjs';
import {createCtePlacementIndex} from './cte/movement.mjs';
import {GIMMICKS} from './gimmicks/kinds.mjs';

const groups={
  tree:['pine_a','pine_b','naru-pine','persimmon_tree','act1-oak-a','act1-oak-b','act1-fir','act1-fir-b','act1-birch','act1-birch-b','act1-hornbeam','act1-hornbeam-b','act1-alder'],foliage:['fern','mountain-grass','shrub','act1-sasa-a','act1-sasa-b'],
  stone:['rock_small','schist','cave-fallen-rock'],outcrop:['rock_large','erratic','bedrock','bedrock-slab','washstones','terrace_wall','rim-schist','cave-stone-house','cave-stone-column','cave-stalagmite','stone-offering-altar','altar'],
  // The pass (rebirth/m1): a roped stack any arrow lets go, and the path lamps
  // nothing breaks. A fire in a ring of stones is as low and as lasting.
  logpile:['log-pile','trap-boulder'],gallows:['trap-load','trap-bell','trap-snag'],pillar:['trap-column'],deadwood:['trap-deadwood','jangseung-great'],oil:['trap-oil'],lantern:['pass-lamp','watch_fire'],
  // Act 2: a spirit cord on its stake.
  knot:['act2-knot','act4-net-knot'],
  // Stone that somebody hung up and left: the rope is what gives.
  hung:['act2-hung-rock-high','act2-stone-gate-weight'],
  // Act 4: a stool of bamboo. It stops a shot once, and goes over with it.
  bamboo:['act4-bamboo-a','act4-bamboo-b','act4-bamboo-c'],
  plank:['cargo_crate','cargo','cut-log','stump'],logs:['firewood-stack','deadfall','rice_rick'],brush:['rice_stook','scarecrow','jige_load'],pottery:['cave-jar'],
  sack:['cargo_basket','cargo_sack'],lamp:['stone_lantern'],cairn:['seonang-cairn'],
  house:['hut','shed','cave-lean-house','water_mill'],stockade:['palisade'],timber:['lookout','pier','grain_cart','broken_pier','tavern-daybed','cave-timber-gateway','bell_rack','well','ruin_gate'],
  ornament:['pine-torch','cave-candle','tavern-eave-lantern','soul-knot-rust','soul-knot-wine','soul-knot-violet'],
  ceramic:['cave-oil-lamp'],
  ritual:['shrine','ritual_rope','funeral_flags','sacred-zelkova','ancient-guardtree','guardtree']
};
const families=new Map(Object.entries(groups).flatMap(([k,list])=>list.map(id=>[id,k])));
const strength={tree:182,bamboo:58,brush:48,stockade:145,fieldstone:232,drystone:232,stone:222,plank:96,logpile:24,gallows:24,pillar:24,deadwood:24,oil:24,knot:24,hung:24,shade:6,logs:107,
  pottery:43,sack:61,lamp:205,cairn:137,house:244};
const stone=new Set(['hung','stone','outcrop','lamp','lantern','cairn','pillar','granite','fieldstone','drystone']);
const material=family=>stone.has(family)?'rock':family==='pottery'||family==='ceramic'||family==='oil'?'pottery':
  ['foliage','sack','brush','seop','ornament','shade'].includes(family)?'brush':'wood';
const fixed=/^(rest-|v4-|grove-vow-|ledger-|tavern-)|^(seonang|landing-stone-lantern)$/;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Where the stone hangs, in the model: across, forward, height of its foot, girth, tall.
const aloft={'act2-hung-rock-high':[0,0,4.65,.95,1.8],'act2-stone-gate-weight':[5.55,-.85,7.35,.9,3]};
const norm=v=>Math.hypot(v.x,v.y,v.z);
const direction=(v,r,p)=>Math.atan2(v.y||r.y-p.y,v.x||r.x-p.x);
const base=(id,family,x,y,z,radius,height,scale,protectedSite)=>({
  id,family,x,y,z,radius,height,material:material(family),scale,
  limit:protectedSite?Infinity:(strength[family]??Infinity)*clamp(scale**1.45,.66,1.8)
});

export function sceneryRows(packet){
  const rows=[],stage=packet.campaign?.stage;
  const mounted=new Set((packet.placements??[]).filter(p=>p.mount?.parent&&p.asset!=='tavern-eave-lantern').map(p=>p.mount.parent));
  for(const r of packet.placements??[]){
    if(r.kind!=='doodad')continue;
    // `shade-…` only looks like the thing it copies: any touch undoes it.
    const family=r.id.startsWith('shade-')?'shade':families.get(r.asset)??(r.asset.startsWith('jangseung-')?'timber':null);
    if(!family)continue;
    const size=r.scale??1;
    const protect=family!=='shade'&&(mounted.has(r.id)||fixed.test(r.id)||stage===5&&['lamp','cairn'].includes(family)||
      family==='stone'&&(r.radius>1.18||size>1.5));
    const height=family==='tree'?5:family==='bamboo'?4.6:family==='house'?3:family==='foliage'?.58:family==='lamp'?1.05:family==='gallows'?3.5:GIMMICKS[r.asset]?.tall?GIMMICKS[r.asset].tall:
      family==='ornament'||family==='ceramic'?.28:1.12;
    const radius=family==='tree'?.22*size:GIMMICKS[r.asset]?.tall?.42*size:Math.max(.14,r.radius??.25);
    const row=base(r.id,family,r.x,r.y,r.z,radius,height*size,size,protect);
    if(family==='tree')row.height=/^act1-(?!oak)/.test(r.asset)?r.visual.act1Model.solid[2]*.95*size:/^act1-oak/.test(r.asset)?(r.asset==='act1-oak-a'?8.6:7)*size:5.09*((r.visual?.height??197.86*size)/197.86)+(r.trunkExtension??0);
    row.rotation=r.rotation??0;
    row.asset=r.asset;row.tone=r.variation?.parameters?.tint??0;
    if(family==='hung'){
      const [side,front,foot,girth,tall]=aloft[r.asset],a=row.rotation,c=Math.cos(a),s=Math.sin(a);
      Object.assign(row,{x:r.x+(side*c+front*s)*size,y:r.y+(front*c-side*s)*size,z:r.z+foot*size,radius:girth*size,height:tall*size,drop:foot*size});
    }
    rows.push(row);
  }
  for(const f of packet.cte?.fences??[])for(const [i,seg] of f.segments.entries()){
    const {id,style,a,b,height}=seg;
    const row=base(id,style,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,.24,height,1,false);
    row.path=f.id;row.segment=seg;row.order=i;
    rows.push(row);
  }
  return rows;
}

function bridgeRows(packet,rows){
  for(const l of packet.cte?.links??[]){
    if(!l.members)continue;
    const {id,style,start,endZ,dir,length}=l;
    const row=base(id,style,start[0]+dir[0]*length/2,start[1]+dir[1]*length/2,
      (endZ[0]+endZ[1])/2,length/2,1,1,true);
    row.link=l;
    rows.set(id,row);
    l.members.forEach((part,i)=>rows.set(id+'/'+part.kind+'-'+i,row));
  }
}

function landing(row,yaw,collision){
  // Probe along the stem, stopping short of masonry, cliff lips and overhangs.
  const height=row.height;
  const {x,y,z}=row;
  let best;
  for(const turn of [0,.37,-.37,.76,-.76]){
    const a=yaw+turn;
    let length=.48,rise=0;
    for(let d=.55;d<height;d+=.44){
      const u=x+d*Math.cos(a),v=y+d*Math.sin(a);
      const bed=collision.support(u,v,z+1.7,t=>t.kind!=='prop'&&t.kind!=='water');
      if(!bed||Math.abs(bed.z-z-rise)>.48||Math.abs(bed.z-z)>d*.65)break;
      if(collision.sweep({x:u,y:v,z:bed.z+.18},{x:u,y:v,z:bed.z+1.25},.16,t=>t.kind==='prop'&&t.id!==row.id))break;
      length=d;rise=bed.z-z;
    }
    const score=length-Math.abs(turn)*height*.32;
    if(!best||score>best.score)best={yaw:a,length,rise,score};
    if(length>=height*.88)break;
  }
  const {length,rise}=best;
  return {yaw:best.yaw,length,rise};
}

export function createSceneryField(packet,world){
  const {collision,movement}=world;
  let index;
  const bridges=new Map(),broken=new Map();
  // Things the chapter puts up or takes away: `state:{flag,is}` on a placement.
  const staged=(packet.placements??[]).filter(p=>p.state),absent=new Set();
  const away=battle=>staged.filter(({state:{flag,is=true}})=>
    ![is].flat().includes((battle?.honroJourney??battle?.honroState)?.flags?.[flag]??false)).map(p=>p.id);
  bridgeRows(packet,bridges);
  const decks=[...new Set(bridges.values())];
  const receipts=new WeakMap();
  function duplicate(engine,p,at,phase){
    if(p.id===undefined)return false;
    const shot=p.shot??engine.b.shot;
    let book=receipts.get(engine);
    if(!book||book.shot!==shot)receipts.set(engine,book={shot,seen:new Set()});
    const key=[p.owner,p.id,p.skill,p.mode,p.bounces,p.pierces,p.returning,phase,
      ...[at.x,at.y,at.z].map(v=>Math.round(v*100))].join('/');
    if(book.seen.has(key))return true;
    book.seen.add(key);
    return false;
  }
  const placements=()=>index??=createCtePlacementIndex(sceneryRows(packet));
  const fire=sceneryFire(world,lookup,q=>placements().query(q),broken,deliver);
  function lookup(id){
    return placements().get(id)??bridges.get(id);
  }
  function change(row,damage){
    if((row.family==='tree'||row.family==='pillar'||row.family==='deadwood')&&!damage.fall)damage.fall=landing(row,damage.yaw,collision);
    broken.set(row.id,damage);
    return row.family!=='house'&&collision.removeProp(row.id);
  }
  function restore(battle){
    const changes=battle?.sceneryDamage??[],gone=away(battle);
    if(broken.size===changes.length&&changes.every(r=>broken.get(r.id)===r)&&
      absent.size===gone.length&&gone.every(id=>absent.has(id)))return;
    broken.clear();absent.clear();
    let refresh=collision.resetProps();
    for(const id of gone){absent.add(id);refresh=collision.removeProp(id)||refresh;}
    for(const damage of changes){
      const {id,yaw}=damage;
      const row=lookup(id);
      if(Number.isFinite(row?.limit)&&Number.isFinite(yaw))refresh=change(row,damage)||refresh;
    }
    if(refresh)movement.sceneryChanged();
  }
  function detach(engine,removed){
    const b=engine.b;
    b.sceneVersion=(b.sceneVersion??0)+1;
    engine.unreachableFloors?.clear();
    movement.sceneryChanged();
    for(const u of b.units){
      const body=u.hpx,floor=body?.ground;
      const lostBed=floor&&collision.removed(floor.id??floor.surfaceId?.split('/solid/')[0]);
      const freed=body?.wedged&&removed.some(r=>Math.hypot(body.position.x-r.x,body.position.y-r.y)<r.radius+1.4);
      if(!lostBed&&!freed)continue;
      delete body.wedged;body.stalled=0;
      body.ground=null;body.quiet=0;body.passive=false;body.window=[];body.recent=null;
      delete body.safe;delete u.tvCteSupport;
    }
    if(b.lodgedTerrain){
      b.lodgedTerrain=b.lodgedTerrain.filter(({attachment:a})=>{
        return !collision.removed(a.scenery??a.surface?.split('/solid/')[0]);
      });
    }
  }
  // The chapter turned a flag: swap what stands there, and let go of anyone it held.
  function stage(engine){
    if(!staged.length||engine.previewing)return;
    const gone=away(engine.b),lost=gone.filter(id=>!absent.has(id));
    if(!lost.length&&gone.length===absent.size)return;
    restore(engine.b);
    detach(engine,staged.filter(p=>lost.includes(p.id)).map(({x,y,radius=1})=>({x,y,radius})));
  }
  function deliver(engine,hits,cause){
    const removed=[];
    const paths=new Map(),events=[];
    // Do not turn a blast radius into a cut across an entire switchback.
    for(const hit of hits.sort((a,b)=>b.j-a.j)){
      const {row,j,yaw,point}=hit,{id,family,path,limit}=row;
      if(absent.has(id)||(broken.has(id)&&family!=='house')||j<(family==='foliage'?1.2:6))continue;
      let destroy=j>=limit&&!broken.has(id);
      if(destroy&&path){
        const first=paths.get(path);
        if(!first)paths.set(path,row);
        else{
          const d=row.order-first.order;
          if(Math.abs(d)!==1||(d>0?row:first).segment.first)destroy=false;
        }
      }
      const hot=destroy&&engine.b.fires?.some(f=>f.id===id);
      if(destroy){
        const angle=Math.round(yaw*1000)/1000;
        const damage={id,yaw:angle};
        // Preserve the actual projectile / impulse across the break. A
        // delayed collision may outlive its shooter's turn or even life.
        if(engine.combat3d?.pass?.sites.has(id)||engine.combat3d?.gimmicks?.owns(id)){
          damage.owner=cause?.owner??'';
          damage.shot=cause?.shot??engine.b.shot;
        }
        const stains=engine.b.sceneryScorches;
        if(stains?.includes(id)){
          damage.charred=true;
          stains.splice(stains.indexOf(id),1);
          if(!stains.length)delete engine.b.sceneryScorches;
        }
        if(hot){
          damage.charred=true;
          engine.b.fires=engine.b.fires.filter(f=>f.id!==id);
          if(!engine.b.fires.length)delete engine.b.fires;
        }
        (engine.b.sceneryDamage??=[]).push(damage);
        if(change(row,damage))removed.push(row);
      }
      events.push({id,j,hot,yaw:destroy?broken.get(id).yaw:yaw,point,destroy,family,material:row.material});
    }
    if(removed.length)detach(engine,removed);
    if(events.length){
      // Give structural breaks first use of the shared voice and particle budget.
      events.sort((a,b)=>Number(b.destroy)-Number(a.destroy));
      engine.emit('fx',{name:'sceneryImpact',hits:events});
    }
  }
  function contact(engine,hit,v,cause){
    if(engine.previewing||!hit?.point||!v||!(norm(v)>=6))return;
    const p=hit.point;
    let row=lookup(hit.id);
    if(!row&&['terrainBody','cliff','ground'].includes(hit.kind)&&
      (hit.kind!=='ground'||/rock|stone/i.test(hit.material)))row={id:hit.id,family:'outcrop',material:'rock',limit:Infinity};
    if(row)deliver(engine,[{row,point:p,j:norm(v),yaw:Math.atan2(v.y,v.x)}],cause);
  }
  function strike(engine,p,hit){
    if(engine.previewing||!hit?.worldSurface||!p.skill)return;
    const xyz=hit.xyz??hit.worldSurface.point,source={xyz,velocity:hit.velocity,hpxStopped:hit.hpxStopped};
    const profile=attackProfile(p.skill);
    if(!profile.amount||duplicate(engine,p,xyz,'direct'))return;
    const owner=engine.unit(p.owner);
    const impulse=attackImpulse({skill:p.skill,attack:p,source,normal:hit.worldNormal??hit.worldSurface.normal,outgoing:hit.hpxOutgoing,unitAt:xyz,reach:p.blast/world.scale,
      ownerAt:owner?engine.aimWorld(owner):xyz,rank:p.skillRank??1});
    contact(engine,hit.worldSurface,impulse,p);
    if(p.skill==='M06'&&p.mode==='fireChip')fire.ignite(engine,xyz,.13,false);
  }
  function burst(engine,p,xyz,radius,shock=false,band){
    if(engine.previewing||!p?.skill||!(radius>0))return;
    const profile=attackProfile(p.skill);
    if(!profile.amount&&p.mode!=='meteor'||profile.type==='momentum'&&!shock||
        duplicate(engine,p,xyz,shock?'shock':'burst'))return;
    const hits=[],owner=engine.unit(p.owner),ownerAt=owner?engine.aimWorld(owner):xyz;
    const reach=band?radius:radius+Math.min(2.6,.8+radius*.72);
    // A deck can be much longer than the blast. Use its nearest point, not its centre.
    for(const row of decks){
      const {start,dir,across,length,width,endZ}=row.link;
      const dot=axis=>(xyz.x-start[0])*axis[0]+(xyz.y-start[1])*axis[1];
      const t=clamp(dot(dir),0,length),u=clamp(dot(across),-width/2,width/2);
      const point={x:start[0]+t*dir[0]+u*across[0],y:start[1]+t*dir[1]+u*across[1],
        z:endZ[0]+(endZ[1]-endZ[0])*t/length};
      const d=Math.hypot(xyz.x-point.x,xyz.y-point.y,xyz.z-point.z);
      if(d<radius&&!band){
        const v=attackImpulse({skill:p.skill,attack:p,unitAt:{...point,z:point.z+.01},ownerAt,source:{xyz},
          blast:{xyz,radius,distance:d,shock},rank:p.skillRank??1});
        if(v)hits.push({row,j:norm(v),point,yaw:direction(v,point,xyz)});
      }
    }
    for(const row of placements().query({...xyz,radius:reach})){
      if(broken.has(row.id)&&row.family!=='house')continue;
      const {x,y,z,height,family,id}=row;
      const foliage=family==='foliage',tree=family==='tree';
      const flat=Math.hypot(x-xyz.x,y-xyz.y);
      const plane=xyz.z+(band?flat*Math.tan(band.pitch):0);
      if(band){
        const a=Math.atan2(y-xyz.y,x-xyz.x)-band.heading;
        if(Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))>band.span/2+Math.asin(Math.min(1,row.radius/Math.max(.01,flat)))||
           plane+band.half<z||plane-band.half>z+height)continue;
      }
      const point={x,y,z:clamp(plane,z+.09,z+height)};
      if(flat<.001&&point.z===xyz.z)point.z+=.001;
      const d=Math.max(0,Math.hypot(x-xyz.x,y-xyz.y,point.z-xyz.z)-row.radius);
      const fringe=d>=radius;
      if(fringe&&(!foliage&&!tree||d>=reach))continue;
      const r=foliage||fringe?reach:radius;
      const v=attackImpulse({skill:p.skill,attack:p,unitAt:point,ownerAt,source:{xyz,hpxStrike:p.mode==='skyWait'},
        blast:{xyz,radius:r,distance:d,shock},rank:p.skillRank??1});
      if(!v)continue;
      // The pressure fringe moves needles and leaves only. It cannot split a trunk.
      const j=Math.min(fringe&&tree?46:Infinity,norm(v)*(['directional','inward'].includes(profile.type)?1-d/r:1));
      if(!(j>1))continue;
      const target={x,y,z:Math.max(point.z,z+Math.min(.48,height*.55))};
      const wall=collision.sweep({...xyz,z:xyz.z+.045},target,0,f=>f.id!==id&&f.kind!=='water'&&
        (!row.path||!f.id.startsWith(row.path+'/span/')));
      if(wall&&wall.t>.012)continue;
      const near=flat>0?Math.min(.98,row.radius/flat):0;
      point.x+=(xyz.x-x)*near;point.y+=(xyz.y-y)*near;
      hits.push({row,j,point,yaw:direction(v,row,xyz)});
    }
    deliver(engine,hits,p);
    if(!shock&&!band&&(p.skill==='M06'||p.skill==='H2STONE'))fire.ignite(engine,xyz,radius,true);
  }
  /** A weight coming down shakes what stands round it; one loosed thing may let go the next. */
  function shock(engine,xyz,radius,j,cause,from){
    if(engine.previewing)return;
    const hits=[];
    for(const row of placements().query({...xyz,radius})){
      if(row.id===from||broken.has(row.id)&&row.family!=='house')continue;
      const flat=Math.hypot(row.x-xyz.x,row.y-xyz.y),d=Math.max(0,flat-row.radius);
      if(d>radius||row.z>xyz.z+2||row.z+row.height<xyz.z-1)continue;
      const yaw=Math.atan2(row.y-xyz.y,row.x-xyz.x);
      hits.push({row,j:j*(1-.55*d/radius),yaw,point:{x:row.x,y:row.y,z:clamp(xyz.z,row.z+.09,row.z+row.height)}});
    }
    deliver(engine,hits,cause);
  }
  const room=packet.placements?.find(p=>p.interior&&p.asset==='hut');
  return {room,fire,lookup,restore,stage,contact,strike,burst,shock,broken,staged,absent};
}
