// Serve the isolated package only. Source checkouts must run build-realtime-act1 first.
import http from 'node:http';
import {createReadStream,existsSync} from 'node:fs';
import {stat} from 'node:fs/promises';
import {createGzip} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {join,resolve,extname,sep} from 'node:path';
const base=fileURLToPath(new URL('../',import.meta.url));
const root=resolve(base,existsSync(join(base,'PLAY.txt'))?'.':'_local/realtime-act1');
if(!existsSync(join(root,'PLAY.txt')))throw Error('node experiments/build-realtime-act1.mjs');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript',
  '.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.json':'application/json',
  '.glb':'model/gltf-binary','.mp3':'audio/mpeg','.wav':'audio/wav'};
const port=Number(process.env.PORT||8316),host=process.env.HOST||'127.0.0.1';
http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    const file=resolve(root,'.'+(url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname)));
    if(!file.startsWith(root+sep)||!(await stat(file)).isFile())throw Error();
    const ext=extname(file);
    res.setHeader('Content-Type',types[ext]||'application/octet-stream');
    res.setHeader('Cache-Control',/\.(mjs|css|html|json)$/.test(file)?'no-cache':'private, max-age=86400');
    if(ext==='.mp3'){
      const {size}=await stat(file);
      res.setHeader('Accept-Ranges','bytes');
      const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range??'');
      if(range&&(range[1]||range[2])){
        const start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]));
        const end=range[1]&&range[2]?Math.min(Number(range[2]),size-1):size-1;
        if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();}
        res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});
        if(req.method==='HEAD')return res.end();
        return createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res);
      }
      res.setHeader('Content-Length',size);
    }
    const gzip=/gzip/.test(req.headers['accept-encoding'])&&['.mjs','.css','.json'].includes(ext);
    if(gzip)res.setHeader('Content-Encoding','gzip');
    if(req.method==='HEAD')return res.end();
    const stream=createReadStream(file);
    stream.on('error',()=>res.destroy());
    (gzip?stream.pipe(createGzip()):stream).pipe(res);
  }catch{res.writeHead(404);res.end();}
}).listen(port,host,()=>console.log('혼로  http://'+host+':'+port+'/'));
