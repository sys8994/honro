import {readFile,writeFile,rename,unlink} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {gunzipSync} from 'node:zlib';

// Publish complete generated files together. In particular, a failed write in
// a cloud-synced workspace must not truncate the previous playable HTML.
export async function writeGenerated(file,data){
  try{
    const previous=await readFile(file),next=typeof data==='string'?Buffer.from(data):data;
    if(previous.equals(next))return;
    // JSON packet names identify their payload. Keep the attested compressed
    // bytes when another zlib version encodes that exact payload differently.
    if(String(file).endsWith('.json.gz')&&gunzipSync(previous).equals(gunzipSync(next)))return;
  }catch(error){if(error.code!=='ENOENT')throw error;}
  const temporary=file+'.build-'+randomUUID();
  try{await writeFile(temporary,data);await rename(temporary,file);}
  finally{try{await unlink(temporary);}catch(error){if(error.code!=='ENOENT')throw error;}}
}
