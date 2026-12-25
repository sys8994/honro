#!/usr/bin/env node
// node tools/rebirth/package-preview.mjs <empty output folder> [preview id] [extra folder ...]
// Copies only what the playable game loads into a standalone static folder and
// gives that copy its own save slots. The repository itself is not changed.
// Act 2:  node tools/rebirth/package-preview.mjs /tmp/honro-genesis-g2 genesis-g2
// Any id of the form genesis-g2-… opens on act 2 too, and all of them share the
// slots of genesis-g2, so that a journey goes on from one build to the next.
import fs from 'node:fs';
import path from 'node:path';
import {campaign} from '../../topview/src/cte/campaign-pilot.mjs';
import {actTwoPreview} from '../../topview/src/rebirth/options.mjs';
const [,,out,id='rebirth-r1',...extra]=process.argv;
if(!out||fs.existsSync(out)&&fs.readdirSync(out).length)throw Error('give an empty output folder');
const actTwo=actTwoPreview(id),slot=actTwo?'genesis-g2':id;
const root=path.resolve(import.meta.dirname,'../..'),files=new Set();
const walk=(dir,keep=()=>true)=>{
  for(const e of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){
    const p=path.posix.join(dir,e.name);
    if(!keep(p))continue;
    if(e.isDirectory())walk(p,keep);else files.add(p);
  }
};
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),isText=p=>/\.(mjs|js|json|css|html|svg)$/.test(p);
files.add('index.html');
walk('topview/src');
walk('topview/characters',p=>!/node_modules|\.source\.|package/.test(p));
walk('topview/assets',p=>!/^topview\/assets\/source|\.(blend\d*|psd|py|md|exr)$/.test(p)||/LICEN|CREDITS|SOURCES/.test(p));
for(const f of fs.readdirSync(path.join(root,'topview')))if(f.endsWith('.css'))files.add('topview/'+f);
const native=JSON.parse(read('topview/generated/native.json'));
const unbuilt=campaign.stages.filter(stage=>!native.campaignRevisions[stage]);
if(unbuilt.length||Object.keys(native.campaignRevisions).length!==campaign.stages.length)
  throw Error('the build does not match the published chapters: npm run build'+(unbuilt.length?' ('+unbuilt+')':''));
files.add('topview/generated/native.json');
for(const f of [...native.modules,...native.styles])files.add(f.replace(/^\.\//,''));
for(const f of fs.readdirSync(path.join(root,'topview/data')))if(/^cte-practice|^dss-act\d/.test(f))files.add('topview/data/'+f);
for(const id of campaign.stages)files.add('topview/'+campaign.entry(id).packet);
files.add(read('index.html').match(/data-dss-packet="([^"]+)"/)[1]);
walk('experiments/human-h2/licenses');
walk('web/fonts');walk('web/styles');
files.add('web/manifest.json');
for(const dir of extra)walk(dir);
for(const f of fs.readdirSync(path.join(root,'assets/bgm')))if(/\.(mp3|json)$/.test(f))files.add('assets/bgm/'+f);
// Built files under web/ and generated/ carry their hash in the name: keep the
// ones that something already included mentions, until nothing new turns up.
const pool=[];
const collect=dir=>{for(const e of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){const p=dir+'/'+e.name;e.isDirectory()?collect(p):pool.push(p);}};
collect('web');collect('topview/generated');if(fs.existsSync(path.join(root,'assets/rc11')))collect('assets/rc11');
let queue=[...files].filter(p=>isText(p)&&p!=='web/manifest.json');
while(queue.length){
  const text=queue.map(read).join('\n'),next=[];
  for(const p of pool)if(!files.has(p)&&text.includes(path.posix.basename(p))){files.add(p);if(isText(p))next.push(p);}
  queue=next;
}
let bytes=0;
for(const p of files){
  const to=path.join(out,p);
  if(!fs.existsSync(path.join(root,p)))throw Error('missing '+p);
  fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(path.join(root,p),to);bytes+=fs.statSync(to).size;
}
const patch=(p,from,to)=>{const at=path.join(out,p),s=fs.readFileSync(at,'utf8');if(s.split(from).length!==2)throw Error('patch '+p);fs.writeFileSync(at,s.replace(from,()=>to));};
patch('index.html','<html lang="ko"',`<html lang="ko" data-honro-preview="${id}"`);
patch('index.html','<meta charset="utf-8">','<meta charset="utf-8"><meta name="robots" content="noindex">');
patch('topview/src/boot.mjs','`honro-cte-editor-test:${key}`:key;',`\`honro-cte-editor-test:\${key}\`:\`honro-${slot}:\${key}\`;`);
patch('topview/src/control-style.mjs',"'honro-control-style'",`'honro-${slot}:control-style'`);
// The page is readable before its modules: its first button says what it does.
if(actTwo&&campaign.has(11))patch('index.html','title-early-new">새 여정<','title-early-new">2막 시작<');
fs.writeFileSync(path.join(out,'.nojekyll'),'');
const credits=[...files].filter(p=>/LICEN|CREDITS|SOURCES/.test(p));
console.log(files.size+' files, '+(bytes/1e6).toFixed(0)+' MB · chapters '+campaign.stages.at(0)+'-'+campaign.stages.at(-1)+' · saves honro-'+slot+':\ncredits '+credits.join(' '));
