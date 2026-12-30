import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {departureLength,placeMapRest,sampleDeparture} from '../src/rest-layout.mjs';
import {campaign} from '../src/cte/campaign-pilot.mjs';
import {createRims,RIM_REACH} from '../src/cte/rims.mjs';
import {drawnExits} from '../src/cte/drawn-exits.mjs';
import {walkRound} from '../src/cte/walk-round.mjs';
import {drawnScene,drawnSolids,furnish,readPacket} from '../tools/drawn-scene.mjs';
import {closedWays,compareProps} from '../tools/drawn-collision.mjs';

// The drawn scene keeps the loaders of the page alive.
after(()=>setTimeout(()=>process.exit(process.exitCode??0),200));
const open=async stage=>{const packet=await readPacket(campaign.entry(stage).packet);return {packet,scene:await drawnScene(packet)};};
const inn=await open(1),yard=await open(21);

test('설오 leaves the inn past the sign, the jars and the straw, through none of them',async()=>{
  const {packet,scene}=inn,rest=placeMapRest(packet,scene.spatial,['archer']),parts=[...scene.parts];
  furnish({...scene,parts},rest);
  const solids=await drawnSolids({...scene,parts}),length=departureLength(rest.route),met=new Map();
  // The first half metre is the edge of the bed 설오 gets up from.
  for(let d=.5;d<=length;d+=.1)for(const hit of solids.touching(sampleDeparture(rest.route,d,rest.floor),.24))met.set(hit.id,d);
  assert.deepEqual([...met],[]);
  let turned=0;
  for(let d=.4;d<length-.4;d+=.2){
    const [a,b]=[d-.2,d+.2].map(at=>sampleDeparture(rest.route,at,rest.floor).heading);
    turned=Math.max(turned,Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a))));
  }
  assert(turned<.75,'nobody swerves: '+turned);
});

test('a line is led round what stands on it and otherwise left alone',()=>{
  const line=Array.from({length:81},(_,i)=>({x:i*.15,y:0})),post=(x,y)=>Math.hypot(x-6,y-.1)>.6;
  assert.equal(walkRound(line,()=>true),line);
  const round=walkRound(line,post);
  assert(round.slice(4,-4).every(p=>post(p.x,p.y)));
  assert.deepEqual([round[0],round.at(-1)],[line[0],line.at(-1)]);
  assert(round.every((p,i)=>!i||Math.abs(p.y-round[i-1].y)<.09)&&Math.max(...round.map(p=>Math.abs(p.y)))<.62);
  assert.equal(walkRound(line,x=>Math.abs(x-6)>1),null,'a wall has no way round');
});

test('a walker goes round what is drawn past a hull, and may always leave it',()=>{
  const {packet,scene}=yard,{movement:m}=scene.spatial,rims=createRims(packet),body={bodyHeight:1.8,bodyRadius:.3},r=.3;
  const cart=packet.placements.filter(p=>p.asset==='act3-load-cart').find(p=>rims.near(p.x,p.y+1.6,.9).length||rims.near(p.x+1.6,p.y,.9).length);
  let tried=0;
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,out=m.surfaceAt(cart.x+Math.cos(a)*4.4,cart.y+Math.sin(a)*4.4),into={x:cart.x,y:cart.y};
    if(!out||!m.canStand(out,r,undefined,false,undefined,false,body)||rims.depth(out,r))continue;
    tried++;
    const end=m.walk(out,into,r,body).point;
    assert(rims.depth(end,r)<1e-3,'stopped at the edge');
  }
  assert(tried>6);
  const inside=[];
  for(let x=-3;x<=3;x+=.2)for(let y=-3;y<=3;y+=.2){
    const p=m.surfaceAt(cart.x+x,cart.y+y);
    if(p&&rims.depth(p,r)>.1&&m.canStand(p,r,undefined,false,undefined,false,body))inside.push(p);
  }
  assert(inside.length,'a thrown body can come to rest there');
  for(const p of inside){
    let far=0;
    for(let i=0;i<16;i++){const q=m.walk(p,{x:p.x+Math.cos(i*Math.PI/8)*1.6,y:p.y+Math.sin(i*Math.PI/8)*1.6},r,body).point;far=Math.max(far,Math.hypot(q.x-p.x,q.y-p.y));}
    assert(far>.5,'and walk out again');
  }
  assert(RIM_REACH<=.3);
});

test('held keys lead out of ground that the picture shuts in',()=>{
  const {packet,scene}=inn,{movement:m}=scene.spatial,r=.3,body={bodyHeight:1.8,bodyRadius:r};
  let tried=0;
  for(const [n,...flat] of drawnExits[packet.campaign.manifest.mapId]){
    const ground=m.surfaceAt(flat[0],flat[1]),[x,y]=flat.slice(-2);
    if(!m.canStand(ground,r,undefined,false,undefined,false,body))continue;
    tried++;
    const seen=new Set(),open=[ground];
    let out=false;
    while(open.length&&seen.size<3000&&!out){
      const f=open.shift();
      out=Math.hypot(f.x-x,f.y-y)<.35;
      for(let i=0;i<16;i++){
        const d=m.steer(f,Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8),r),q=m.walk(f,{x:f.x+d[0]*.1,y:f.y+d[1]*.1},r,body).point;
        const key=Math.round(q.x*12)+','+Math.round(q.y*12);
        if(!seen.has(key)){seen.add(key);open.push(q);}
      }
    }
    assert(out,'out of '+flat.slice(0,2)+' by the keys');
  }
  assert(tried);
});

test('held keys are led along what is drawn, never into it nor back and forth',()=>{
  const {packet,scene}=yard,{movement:m}=scene.spatial,rims=createRims(packet),r=.3;
  const cart=packet.placements.filter(p=>p.asset==='act3-load-cart').find(p=>rims.near(p.x,p.y+1.6,.9).length||rims.near(p.x+1.6,p.y,.9).length);
  let slid=0;
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24,dx=-Math.cos(a),dy=-Math.sin(a);
    let p=m.surfaceAt(cart.x-dx*4,cart.y-dy*4),side=0,turned=0;
    if(!p||rims.depth(p,r))continue;
    for(let step=0;step<200;step++){
      const [x,y,way]=m.steer(p,dx,dy,r,side);
      if(side&&way&&way!==side)turned++;
      side=way;
      if(!x&&!y)break;
      if(Math.abs(x-dx)+Math.abs(y-dy)>.01)slid++;
      p={...p,x:p.x+x*.04,y:p.y+y*.04};
      assert(rims.depth(p,r)<1e-3,'into the drawing');
    }
    assert(turned<3,'no trembling');
  }
  assert(slid>20);
  const clear={x:cart.x+400,y:cart.y,z:0};
  assert.deepEqual(m.steer(clear,1,0,r,1),[1,0,0]);
});

test('the pictures close no road and no named place',async()=>{
  for(const {packet,scene} of [inn,yard])assert.deepEqual(closedWays(packet,scene.spatial).closed.filter(g=>g.grave).map(g=>g.by),[]);
  for(const stage of [9,36]){
    const {packet,scene}=await open(stage);
    assert.deepEqual(closedWays(packet,scene.spatial).closed.filter(g=>g.grave).map(g=>g.by),[],'chapter '+stage);
  }
});

test('carts, eaves and lamp posts of a yard are no longer walked into',async()=>{
  const {packet,scene}=yard,solids=await drawnSolids(scene),area=rows=>rows.filter(r=>/cart|straw-house|paper-lamp|mud-wall|spear-rack|lean-to|burnt/.test(r.asset)).reduce((sum,r)=>sum+r.openArea,0);
  const before=area(await compareProps(packet,scene,{solids})),now=area(await compareProps(packet,scene,{solids,rims:createRims(packet)}));
  assert(now<before*.45,`${before} m2 before, ${now} m2 now`);
});

test('whoever is thrown into ground the picture shuts in walks out of it, and nobody walks in',async()=>{
  const {drawnExits}=await import('../src/cte/drawn-exits.mjs');
  const row=await readPacket(campaign.entry(4).packet),{movement:m}=(await drawnScene(row)).spatial,rims=createRims(row),r=.3,body={bodyHeight:1.8,bodyRadius:r};
  const exits=drawnExits[row.campaign.manifest.mapId];
  assert(exits.length);
  for(const [n,...flat] of exits){
    const ground={x:flat[0],y:flat[1]},end={x:flat.at(-2),y:flat.at(-1)};
    const lane=[];for(let i=n*2;i<flat.length;i+=2)lane.push({x:flat[i],y:flat[i+1]});
    const inside=Array.from({length:n},(_,i)=>({x:flat[i*2],y:flat[i*2+1]})).sort((a,b)=>Math.hypot(a.x-lane[0].x,a.y-lane[0].y)-Math.hypot(b.x-lane[0].x,b.y-lane[0].y))[0];
    assert(rims.leaves(inside,lane[0])&&rims.leaves(lane[0],end),'out');
    if(lane.length>4)assert(!rims.leaves(end,lane[0]),'not in');
    const from=m.surfaceAt(inside.x,inside.y);
    assert(from&&!rims.depth(from,r-.05));
  }
});
