import test from 'node:test';
import assert from 'node:assert/strict';
import {JourneyMusic} from '../src/roam/music.mjs';
import {fires} from '../src/roam/events.mjs';

test('battle themes cycle, hold at the edge and resume after a safe place or a rite',()=>{
  const music=new JourneyMusic(()=>({
    readyState:4,paused:true,volume:0,
    async play(){this.paused=false;},pause(){this.paused=true;}
  }));
  const g={s:{p:fires[0],progress:0,quest:{}},site:{id:0},near:[]};
  music.unlock();music.update(g,2);
  assert.equal(music.index,0);
  g.s.p=fires[1];g.near.push(g.s.p);
  music.update(g,2);
  assert.equal(music.index,1);assert.ok(music.clips[0].paused);
  for(const i of [2,3,1,2]){
    music.clips[music.index].onended();music.update(g,2);assert.equal(music.index,i);
  }
  g.near=[];music.update(g,3);assert.equal(music.index,2);
  music.update(g,2);assert.equal(music.index,0);
  g.threatened=true;music.update(g,2);assert.equal(music.index,2);
  g.s.progress=9;g.s.quest={started:true,route:1};music.update(g,2);
  assert.equal(music.index,4);
  g.s.dialogue={part:'arrival'};music.update(g,2);assert.equal(music.index,0);
  g.s.dialogue=null;music.update(g,2);assert.equal(music.index,4);
  g.camp=8;music.update(g,2);assert.equal(music.index,0);
  g.camp=null;music.update(g,2);assert.equal(music.index,4);
  g.s.quest.route=30;g.threatened=false;g.camp=0;music.update(g,2);
  assert.equal(music.index,0);
  music.setMuted(true);music.update(g,2);
  assert.ok(music.clips.every(c=>c.paused&&c.volume===0));
  music.setMuted(false);music.update(g,2);assert.equal(music.clips[0].paused,false);
});
