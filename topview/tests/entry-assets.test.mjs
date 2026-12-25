import assert from 'node:assert/strict';
import test from 'node:test';
import {gzipSync} from 'node:zlib';
import {readPacket,entryIssues,noteEntry,entryRenderer} from '../src/entry-assets.mjs';

const data={cte:{mapId:'고갯길'},placements:[1,2]};
const json=JSON.stringify(data),gzip=gzipSync(json);
const url='https://host.invalid/user/topview/data/map.json.gz?player=private#save';

test('read raw gzip, HTTP-decoded JSON and prefetched blobs without trusting headers',async()=>{
  for(const bytes of [gzip,Buffer.from(json),gzipSync(gzip)]){
    const wire=bytes.length===gzip.length?bytes:new Response(bytes).body;
    const payload=bytes.length===gzip.length?wire:bytes[0]===31?wire.pipeThrough(new DecompressionStream('gzip')):wire;
    const response=new Response(payload,{headers:{'Content-Encoding':'gzip'}});
    const blob=await response.blob();
    assert.deepEqual(await readPacket(new Response(blob),url),data);
  }
  const parts=new ReadableStream({start(c){
    for(const v of [new Uint8Array(),gzip.subarray(0,1),gzip.subarray(1)])c.enqueue(v);
    c.close();
  }});
  assert.deepEqual(await readPacket(new Response(parts),url),data);
});

test('do not reinterpret a damaged packet or a successful HTML response as map data',async t=>{
  t.mock.method(console,'warn',()=>{});
  entryRenderer('test renderer');
  for(const [body,status,kind] of [[null,503,'http'],['',200,'empty'],[gzip.subarray(0,-4),200,'gzip'],
    ['<html>private</html>',200,'json'],['null',200,'json']]){
    await assert.rejects(readPacket(new Response(body,{status}),url),error=>{
      noteEntry('title',error);
      assert.equal(error.assetKind,kind);
      assert.equal(error.assetStatus,status);
      return true;
    });
  }
  const rows=entryIssues();
  assert.doesNotMatch(JSON.stringify(rows),/host|user|private|save/);
  assert.equal(rows[0].path,'/topview/data/map.json.gz');
  rows[0].renderer=null;
  assert.equal(entryIssues()[0].renderer,'test renderer');
});
