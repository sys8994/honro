import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';

// GLSL leaves smoothstep undefined unless edge0 < edge1. To fall with x, write 1.-smoothstep(low,high,x).
test('no shader hands smoothstep its edges the wrong way round',()=>{
  const root=new URL('../src/',import.meta.url),n='(-?(?:\\d+\\.?\\d*|\\.\\d+))',found=[];
  for(const name of readdirSync(root,{recursive:true})){
    if(!name.endsWith('.mjs'))continue;
    const text=readFileSync(new URL(name.replaceAll('\\','/'),root),'utf8');
    for(const m of text.matchAll(new RegExp(`(?<![.\\w])smoothstep\\(${n},${n},`,'g')))if(+m[1]>=+m[2])found.push(name+' '+m[0]);
    for(const m of text.matchAll(/(?<![.\w])smoothstep\(([a-zA-Z][\w.]*)(?:\+[\w.*]+)?,(?:\1-|\1\*0?\.\d)/g))found.push(name+' '+m[0]);
  }
  assert.deepEqual(found,[]);
});
