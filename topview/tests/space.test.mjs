import test from 'node:test';
import assert from 'node:assert/strict';
import {groundProjection,cameraView,preciseTurnRate,defaultZoom, sweepBox, sweepDisc, slide, steerHeading} from '../src/space.mjs';
import {actorBody,bowPlane,strikeVolume,sweptTorso} from '../src/body.mjs';
import {directions,spriteFrame} from '../src/actors.mjs';

test('screen ground vectors round trip at different aspect and tile sizes', () => {
  for (const sizes of [[96, 92, 46], [60, 64, 32]]) {
    const projection = groundProjection(...sizes);
    for (const [x, y] of [[0, 0], [-491, 1845], [312.17, 140.68]]) {
      const p = projection.forward(x, y), q = projection.inverse(p.x, p.y);
      assert.ok(Math.hypot(q.x - x, q.y - y) < 1e-9);
    }
  }
});
test('camera covers the authored rectangle at each corner and after resizing',()=>{
  for(const [w,h] of [[1180,760],[844,480],[390,844],[2560,1080],[420,1480]]){
    for(const x of [-1e5,0,1920,1e5])for(const y of [-1e5,0,1056,1e5]){
      const camera=cameraView(1920,1056,w,h,.01,x,y);
      assert.equal(camera.min,Math.max(.7*defaultZoom,w/1920,h/1056));
      assert.equal(camera.max,Math.max(1.5*defaultZoom,camera.min));
      assert.ok(camera.x-w/(2*camera.zoom)>=-1e-8 && camera.y-h/(2*camera.zoom)>=-1e-8);
      assert.ok(camera.x+w/(2*camera.zoom)<=1920+1e-8 && camera.y+h/(2*camera.zoom)<=1056+1e-8);
    }
  }
});
test('a fast arrow selects a real first contact and can leave a touched surface', () => {
  const rock = {x: 100, y: 100}, a = {x: 0, y: 100}, z = {x: 1000, y: 100};
  assert.equal(sweepDisc(a, z, rock, 20).x, 80);
  assert.equal(sweepDisc({x: 80, y: 100}, a, rock, 20), null);
  const wall = {x: 140, y: 90, w: 30, h: 30};
  assert.equal(sweepBox(a, z, wall, 3).x, 137);
});
test('diagonal movement keeps its tangent along a bank', () => {
  const wall = {x: 60, y: 0, w: 40, h: 200};
  const result = slide({x: 10, y: 10}, 100, 80, (a,z) => sweepBox(a,z,wall,10));
  assert.ok(Math.abs(result.x-50) < .02 && Math.abs(result.y-90) < .02);
});


test('precision turns cover the same intermediate screen angles at 60 and 120 Hz', () => {
  const projection=groundProjection(180,64,44);
  for(const rate of [60,120]){
    let aim={x:1,y:0};
    for(let t=0;t<rate/4;t++)aim=steerHeading(aim,{x:0,y:-1},projection,preciseTurnRate/rate);
    const v=projection.forward(aim.x,aim.y);
    assert.ok(Math.abs(Math.atan2(-v.y,v.x)-Math.PI*.055)<1e-8);
  }
});

test('painted chests and flying bodies intercept shots independently of foot contacts', () => {
  const projection=groundProjection(180,64,44);
  const foe={id:'bird',side:1,honroType:'bat',x:200,y:500,h:40};
  for(const u of [foe,{...foe,side:0,id:'p-archer'},{...foe,honroType:'boar'}]){
    const body=actorBody(u),q=strikeVolume(u,projection);
    const mapped=projection.forward(0,q.y-(u.y-u.h*.5));
    assert.ok(Math.abs(mapped.y-bowPlane+body.chest)<1e-8);
    const added=projection.forward(q.rx,q.ry).x-body.rx;
    assert.ok(added>=2.5-1e-8 && added<=5+1e-8);
    const sweep=y=>sweptTorso({x:q.x-q.rx-10,y},{x:q.x+q.rx+10,y},q,0);
    assert.ok(sweep(q.y));
    assert.ok(sweep(q.y+projection.inverse(0,body.ry+2).y));
    assert.equal(sweep(q.y+q.ry+.2),null);
    const footRay=u.y-u.h*.5+projection.inverse(0,bowPlane).y;
    assert.equal(sweep(footRay),null);
  }
});

test('all party directions have separately painted cells and never mirror the bow', () => {
  for(const kind of ['seolo','damheo','hwigyeom','sodan'])for(const [col] of directions.entries()){
    for(const [pose,row] of [['idle',0],['prepare',3],['attack',4],['hurt',5],['dead',6]]){
      const f=spriteFrame(kind,pose,col,0);
      assert.equal(f.image,'party-'+kind);assert.equal(f.col,col);assert.equal(f.row,row);assert.equal(f.flip,false);
    }
    assert.notEqual(spriteFrame(kind,'walk',col,0).row,spriteFrame(kind,'walk',col,76).row);
  }
});

test('the centered lens and its inputs are invariant over all camera bounds', async () => {
  const {strengths,perspectiveCamera,fieldLens,minimapFootprint}=await import('../src/perspective.mjs');
  const W=2200,H=1300;
  for(const [w,h] of [[1120,594],[390,682],[844,264]])for(const s of Object.values(strengths)){
    for(const zoom of [.05,1.25,3]){
      for(const x of [-1e4,W*.25,W*.5,W*.75,1e4])for(const y of [-1e4,H*.5,1e4]){
        const v=perspectiveCamera(W,H,w,h,zoom,x,y,s);
        const l=fieldLens(v.x,v.y,v.zoom,w,h,s);
        assert.equal(l.opticalX,w/2);
        assert.ok(Math.abs(v.x-Math.max(v.bounds.x,Math.min(v.bounds.right,x)))<1e-6);
        const [tl,tr,br,bl]=l.corners;
        assert.ok(Math.abs((tr.x+tl.x)/2-v.x)<1e-6&&Math.abs((br.x+bl.x)/2-v.x)<1e-6);
        assert.ok(Math.abs((tr.x-tl.x)*v.zoom*(1-s)-w)<1e-6);
        const reach=W*s/(1+s);
        for(const {x,y} of l.corners)assert.ok(x>=-reach-1e-6&&x<=W+reach+1e-6&&y>=-1e-6&&y<=H+1e-6);
        if(x<0)assert.ok(Math.abs(bl.x)<1e-6);
        if(x>W)assert.ok(Math.abs(br.x-W)<1e-6);
        if(y>H)assert.ok(Math.abs(bl.y-H)<1e-6);
        if(y<0)assert.ok(Math.abs(tl.y)<1e-6);
        for(const p of minimapFootprint(l.corners,W)){
          const at=l.screen(p.x,p.y);
          assert.ok(p.x>=-1e-6&&p.x<=W+1e-6);
          assert.ok(at.x>=-1e-6&&at.x<=w+1e-6&&at.y>=-1e-6&&at.y<=h+1e-6);
        }
        for(const z of [0,26,94]){
          const q=l.ground(32,h-27),g=l.unlift(q.x,q.y,z),p=l.lifted(g.x,g.y,z),r=l.screen(p.x,p.y);
          assert.ok(Math.hypot(r.x-32,r.y-h+27)<1e-6);
        }
      }
    }
  }
});
