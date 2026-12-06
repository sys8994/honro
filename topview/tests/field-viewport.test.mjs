import assert from 'node:assert/strict';
import test from 'node:test';
import {blendFieldViewport,clearFieldViewport,measureFieldViewport} from '../src/field-viewport.mjs';

function screen(rect){
  const owner={},created=[],children=[owner];
  const host={isConnected:true,get firstElementChild(){return children[0];},
    ownerDocument:{createElement(tag){
      const node={tag,style:{},attributes:{},children:[],
        setAttribute(name,value){this.attributes[name]=value;},
        append(child){this.children.push(child);},
        getBoundingClientRect(){if(rect instanceof Error)throw rect;return rect;},
        remove(){const index=children.indexOf(this);if(index>=0)children.splice(index,1);}};
      created.push(node);return node;
    }},
    append(node){assert.equal(this.firstElementChild,owner);children.push(node);},
  };
  return {host,created,children,owner};
}

test('departure reads the CSS-owned rect without replacing the real screen or leaving a fake battle',()=>{
  const fixture=screen({left:25.5,top:18.25,width:359.75,height:611.5});
  const actual=measureFieldViewport(fixture.host,{left:17,top:12});
  assert.deepEqual(actual,{left:8.5,top:6.25,width:359.75,height:611.5});
  assert.deepEqual(fixture.children,[fixture.owner]);
  const [probe,view]=fixture.created;
  assert.equal(probe.tag,'main');assert.equal(probe.className,'battle battle-screen tv-field');
  assert.equal(probe.inert,true);assert.equal(probe.attributes['aria-hidden'],'true');
  assert.match(probe.style.cssText,/visibility:hidden/);
  assert.match(probe.style.cssText,/pointer-events:none/);
  assert.equal(view.className,'battle-view');assert.deepEqual(probe.children,[view]);
  assert.ok(fixture.created.every(node=>!('id' in node)&&!['canvas','button','input'].includes(node.tag)));
});

test('a failed or invalid measurement always removes the temporary view and protects a detached owner',()=>{
  for(const result of [new Error('layout read failed'),{left:0,top:0,width:960,height:0}]){
    const fixture=screen(result);
    assert.throws(()=>measureFieldViewport(fixture.host,{left:0,top:0}),/layout read failed|Invalid native/);
    assert.deepEqual(fixture.children,[fixture.owner]);
  }
  const fixture=screen({left:0,top:0,width:960,height:530});fixture.host.isConnected=false;
  assert.throws(()=>measureFieldViewport(fixture.host,{left:0,top:0}),/Missing connected/);
  assert.deepEqual(fixture.created,[]);
});

test('the final canvas uses the complete native rect, including insets and fractional resize values',()=>{
  for(const [w,h,target] of [[960,640,{left:0,top:0,width:960,height:530}],
    [390,844,{left:8.5,top:4.25,width:373,height:600.75}],
    [844,390,{left:12,top:3,width:820,height:230.5}]]){
    assert.deepEqual(blendFieldViewport(w,h,target,0),{left:0,top:0,width:w,height:h});
    assert.deepEqual(blendFieldViewport(w,h,target,1),target);
    assert.deepEqual(blendFieldViewport(w,h,target,2),target);
    assert.deepEqual(blendFieldViewport(w,h,target,-1),{left:0,top:0,width:w,height:h});
    const halfway=blendFieldViewport(w,h,target,.5);
    assert.equal(halfway.left,target.left/2);assert.equal(halfway.top,target.top/2);
    assert.equal(halfway.width,(w+target.width)/2);assert.equal(halfway.height,(h+target.height)/2);
  }
});

test('reset and cached-canvas release clear only departure bounds, preserving reveal opacity',()=>{
  const values=new Map([['left','8px'],['top','4px'],['width','374px'],['height','610px'],['opacity','.5']]);
  const canvas={style:{removeProperty:key=>values.delete(key)}};
  clearFieldViewport(canvas);clearFieldViewport(canvas);
  assert.deepEqual([...values],[['opacity','.5']]);
});
