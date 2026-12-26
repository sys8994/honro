// 실험 페이지를 이 저장소에서 바로 연다: node experiments/serve.mjs [포트]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),port=+(process.argv[2]??8315);
const types={html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',
  svg:'image/svg+xml',webp:'image/webp',png:'image/png',jpg:'image/jpeg',mp3:'audio/mpeg',ogg:'audio/ogg',wasm:'application/wasm',woff2:'font/woff2'};
http.createServer((request,response)=>{
  let name;
  try{name=decodeURIComponent(new URL(request.url,'http://localhost').pathname);}
  catch{response.writeHead(400).end();return;}
  if(name==='/'){response.writeHead(302,{location:'/experiments/realtime-exploration.html'}).end();return;}
  const file=path.join(root,name),stat=file.startsWith(root+path.sep)&&fs.statSync(file,{throwIfNoEntry:false});
  if(!stat||!stat.isFile()){response.writeHead(404).end();return;}
  // Always the files as they are now; unchanged ones are answered without a body.
  const tag=`"${stat.size.toString(36)}-${stat.mtimeMs.toString(36)}"`;
  const head={'content-type':types[path.extname(file).slice(1)]??'application/octet-stream','cache-control':'no-cache',etag:tag,'accept-ranges':'bytes'};
  if(request.headers['if-none-match']===tag){response.writeHead(304,head).end();return;}
  const range=/^bytes=(\d+)-(\d*)$/.exec(request.headers.range??'');
  const from=range?+range[1]:0,to=range&&range[2]?Math.min(+range[2],stat.size-1):stat.size-1;
  if(from>to&&stat.size){response.writeHead(416).end();return;}
  response.writeHead(range?206:200,{...head,'content-length':stat.size?to-from+1:0,
    ...(range?{'content-range':`bytes ${from}-${to}/${stat.size}`}:null)});
  if(!stat.size||request.method==='HEAD')response.end();
  else fs.createReadStream(file,{start:from,end:to}).pipe(response);
}).listen(port,'127.0.0.1',()=>console.log(`http://localhost:${port}/`));
