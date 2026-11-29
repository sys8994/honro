import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {terrainSpace} from '../src/terrain.mjs';
import {groundProjection} from '../src/space.mjs';

for(const field of ['terrain-lab','yeonmok',...Array.from({length:9},(_,i)=>'act1-'+String(i+2).padStart(2,'0'))]){
  const map=JSON.parse(readFileSync(new URL('../data/'+field+'.json',import.meta.url)));
  const space=terrainSpace(map),projection=groundProjection(map.cell,map.tileWidth,map.tileHeight);
  const world=([x,y])=>projection.inverse(x,y);
  for(const join of [...map.decks.map(d=>({id:d.id,axis:[d.start,d.end],broken:d.broken})),...map.relief.connectors]){
    test(field+' · '+join.id+' · 두 방향 통행',()=>{
      const [a,tip]=join.axis.map(world);
      const length=Math.hypot(tip.x-a.x,tip.y-a.y);
      const along=offset=>({x:tip.x+(tip.x-a.x)/length*offset,y:tip.y+(tip.y-a.y)/length*offset});
      // A finite-radius walker stops just inside a pier end.
      const b=join.broken?along(-35):tip;
      if(join.broken){
        assert.equal(space.legal(along(35),20),false);
        assert.ok(space.nearest(b,along(35),20));
        assert.equal(space.nearest(b,along(35),2,true,[],true),null);
      }
      for(const [start,end] of [[a,b],[b,a]]){
        assert.ok(space.legal(start,20)&&space.legal(end,20));
        assert.equal(space.nearest(start,end,20),null);
        const finish=space.move(start,end.x-start.x,end.y-start.y,20);
        assert.ok(Math.hypot(finish.x-end.x,finish.y-end.y)<.01);
      }
    });
  }
  for(const fall of map.relief.falls){
    test(field+' · '+fall.id+' · 발점/사선 분리',()=>{
      const [[x,y],[z,w]]=fall.lip;
      const a=world([(x+z)/2,(y+w)/2+fall.height/2]),b=world([(x+z)/2,(y+w)/2+fall.height+15]);
      assert.equal(space.legal(a,20),false);assert.equal(space.legal(b,20),false);
      assert.equal(space.nearest(a,b,2,true,[],true),null);
    });
  }
}
