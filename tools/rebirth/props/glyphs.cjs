#!/usr/bin/env node
// Rasterises the carved/brushed lettering from the repository's Noto Serif KR subsets (OFL) into white-on-black masks.
// node glyphs.cjs <out dir>
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http');
const root=path.resolve(__dirname,'../../..'),out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
const css=fs.readFileSync(path.join(root,'web/styles',fs.readdirSync(path.join(root,'web/styles')).find(f=>/^game-src-fonts/.test(f))),'utf8');
const server=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/s/'){r.setHeader('content-type','text/html');return r.end('<style>'+css+'</style><body></body>');}
 fs.readFile(path.join(root,'web',u.replace(/^\/s\/|^\//,'')),(e,d)=>{if(e){r.statusCode=404;return r.end();}r.setHeader('content-type','font/woff2');r.end(d);});});
server.listen(0,async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:2000,height:1400}});p.on('requestfailed',r=>console.log('fail',r.url()));p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url());});
 await p.goto('http://127.0.0.1:'+server.address().port+'/s/');
 const fam=(css.match(/font-family:\s*["']?([^;"'}]+)/)||[])[1];console.log('family',fam);
 const jobs={post:['天下大將軍',300,true],sign:['고갯길',300,false],hangul:['천하대장군',300,true]};
 for(const [name,[t,s,v]] of Object.entries(jobs)){
  await p.evaluate(async([t,s,v,fam])=>{document.body.style.cssText='margin:0;background:#000';document.body.innerHTML='';const d=document.createElement('div');d.id='t';
   d.style.cssText=`display:inline-block;color:#fff;font:900 ${s}px "${fam}";line-height:1.12;padding:20px 30px;white-space:pre;text-align:center`;d.textContent=v?[...t].join('\n'):t;document.body.append(d);await document.fonts.load(`900 ${s}px "${fam}"`,t);await document.fonts.ready;},[t,s,v,fam]);
  await p.locator('#t').screenshot({path:path.join(out,name+'.png')});
  console.log(name,await p.evaluate(([t,fam])=>[...t].map(c=>document.fonts.check(`900 20px "${fam}"`,c)),[t,fam]));
 }
 await b.close();server.close();});
