import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp,readFile,readdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {writeGenerated} from '../shared/write-generated.mjs';

test('an unchanged shipped title payload retains its published gzip bytes across compression settings',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'honro-generated-'));
  try{
    const name=(await readdir('topview/data')).find(file=>file.startsWith('title-kit.'));
    const original=await readFile('topview/data/'+name);
    const file=join(dir,'title-kit.bin.gz'),payload=gunzipSync(original);
    const encoded=gzipSync(payload,{level:1});assert.notDeepEqual(encoded,original);
    await writeFile(file,original);await writeGenerated(file,encoded);
    assert.deepEqual(await readFile(file),original);
    const changed=Buffer.from('{"changed":true}\n');
    await writeGenerated(file,gzipSync(changed));
    assert.deepEqual(gunzipSync(await readFile(file)),changed);
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('ordinary text and binary generated assets still update completely',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'honro-generated-'));
  try{
    for(const data of ['actual text',Buffer.from([0,255,4,128])]){
      const file=join(dir,'asset');await writeGenerated(file,data);await writeGenerated(file,data);
      assert.deepEqual(await readFile(file),Buffer.from(data));
    }
  }finally{await rm(dir,{recursive:true,force:true});}
});
