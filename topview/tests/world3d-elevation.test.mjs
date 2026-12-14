import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createWorldCombat} from '../src/world3d-combat.mjs';

const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
const map=read('yeonmok'),flat=JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/yeonmok-world3d.json.gz',import.meta.url)))),packet=read('yeonmok-world3d-hybrid');
const world=createWorldCombat(map,packet),old=createWorldCombat(map,flat);
const near=(a,b,epsilon=1e-5)=>assert.ok(Math.abs(a-b)<epsilon,`${a} differs from ${b}`);
const key=(x,y,z)=>[x,y,z].join(',');

test('the hybrid physical and display ground reuse the same vertices and triangle planes',()=>{
  const rendered=new Set();
  for(const material of ['grass','path','pathEdge','dirt','rock']){
    const positions=packet.surfaces[material]??[],normals=packet.surfaceNormals[material]??[];
    assert.equal(normals.length,positions.length);
    for(let i=0;i<positions.length;i+=9){
      const points=[0,3,6].map(j=>key(positions[i+j],positions[i+j+2],positions[i+j+1]));
      rendered.add(points.sort().join('|'));
    }
  }
  const levels=packet.collision.surfaces.filter(s=>s.kind==='ground');
  assert.ok(levels.length>=2);
  for(const row of levels){
    const vertices=new Map();
    for(let i=0;i<row.points.length;i+=9){
      const [ax,ay,az,bx,by,bz,cx,cy,cz]=row.points.slice(i,i+9);
      assert.ok(rendered.has([key(ax,ay,az),key(bx,by,bz),key(cx,cy,cz)].sort().join('|')));
      for(const [x,y,z] of [[ax,ay,az],[bx,by,bz],[cx,cy,cz]]){
        const k=key(x,y,row.level);
        if(vertices.has(k))near(vertices.get(k),z,2e-5);
        vertices.set(k,z);
      }
      const cross=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(cross>1e-6){
        const dzdx=((bz-az)*(cy-ay)-(cz-az)*(by-ay))/cross;
        const dzdy=((bx-ax)*(cz-az)-(cx-ax)*(bz-az))/cross;
        assert.ok(Math.atan(Math.hypot(dzdx,dzdy))*180/Math.PI<10.01);
      }
    }
    assert.ok(new Set(vertices.values()).size>8);
  }
});

test('a single Major cliff has varying physical crest and foot and its profiles stop low shots',()=>{
  const gaps=[];
  for(const face of map.relief.faces){
    const [a,b]=face.line;
    const sx=packet.metersPerCell/map.tileWidth,sy=packet.metersPerCell/map.tileHeight;
    const dx=(b[0]-a[0])*sx,dy=(b[1]-a[1])*sy,n=Math.hypot(dx,dy);
    for(const t of [.15,.32,.51,.72,.86]){
      const x=a[0]*sx+dx*t,y=(a[1]+face.high*map.relief.rise)*sy+dy*t;
      // Sample from each side of the surveyed point so a rounded clip vertex
      // on the shared edge cannot fall outside both triangle tolerances.
      const side=[-1,1].map(k=>[x-dy/n*.018*k,y+dx/n*.018*k]);
      const top=side.map(([x,y])=>world.groundSurface(x,y,face.high)).find(Boolean);
      const bottom=side.map(([x,y])=>world.groundSurface(x,y,face.low)).find(Boolean);
      if(top&&bottom)gaps.push(top.z-bottom.z);
    }
  }
  assert.ok(gaps.length>20,JSON.stringify(gaps));
  assert.ok(Math.max(...gaps)-Math.min(...gaps)>.18,JSON.stringify(gaps));
  const a={x:4.6,y:13,z:.65},b={x:4.6,y:6,z:.65};
  assert.equal(world.collision.sweep(a,b,.03).kind,'cliff');
  assert.equal(world.collision.sweep({...a,z:1.82},{...b,z:1.82},.03),undefined);
});

test('keeping projected XY preserves anchors and gives the same physical support to actors and picking',()=>{
  let raised=0;
  for(let x=190;x<world.scale*44;x+=113){
    for(let y=200;y<world.scale*35;y+=118){
      const a=world.toWorld(x,y),b=old.toWorld(x,y);
      near(a.x,b.x);near(a.y,b.y);
      const floor=world.groundSurface(a.x,a.y,world.levelAt(x,y));
      if(!floor || Math.abs(floor.z-a.z)>1e-5)continue;
      const p=world.toLegacy(a,floor);
      near(p.x,x);near(p.y,y);
      if(Math.abs(a.z-b.z)>.02)raised++;
    }
  }
  assert.ok(raised>80,raised);
  for(const deck of packet.bridges){
    const points=deck.sides.flat(),[x,y]=[0,1].map(i=>points.reduce((s,p)=>s+p[i],0)/4*
        packet.metersPerCell/(i?map.tileHeight:map.tileWidth));
    const above=world.support(x,y),below=world.support(x,y,-.25);
    assert.equal(above.id,deck.id);assert.equal(below.kind,'water');
    near(above.z,.025);near(below.z,-.34);
  }
});

test('A11 tolerates a continuous minor crest but does not go through obstacle shapes',()=>{
  const strip=(x,z,next,nextZ)=>[x,0,z,next,0,nextZ,next,1,nextZ,x,0,z,next,1,nextZ,x,1,z];
  const ground={kind:'ground',id:'test:ground',landable:true,level:0,
    points:[...strip(0,0,1,.15),...strip(1,.15,2,0)]};
  const wall={kind:'wall',id:'test:wall',landable:false,
    points:[1.4,0,0,1.4,1,0,1.4,1,.8,1.4,0,0,1.4,1,.8,1.4,0,.8]};
  const terrain=(surfaces,elevated)=>{
    const p={...packet,elevationRevision:elevated?'fixture':undefined,collision:{version:1,surfaces}};
    const w=createWorldCombat(map,p);
    class Base {constructor(){this.b={honroStage:1,units:[],projectiles:[]};}}
    const Engine=w.wrapEngine(Base,{},{});
    return new Engine();
  };
  const mark={at:{x:.04,y:.5,z:.006},ground:ground.id};
  assert.equal(terrain([ground],false).dropSurfacePoint(mark,1.96,.5),null);
  assert.ok(terrain([ground],true).dropSurfacePoint(mark,1.96,.5));
  assert.equal(terrain([ground,wall],true).dropSurfacePoint(mark,1.96,.5),null);
});
