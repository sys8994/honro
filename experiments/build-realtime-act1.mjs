// Assemble files from this checkout. Never invoke the campaign publisher.
import {cp,mkdir,readFile,writeFile,rm,mkdtemp,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname,join,basename} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url)),out=join(root,'_local','realtime-act1');
await mkdir(dirname(out),{recursive:true});
const work=await mkdtemp(out+'-');
const include=[
  'game/src/fonts.css','shared/assets/fonts/noto-serif-kr','shared/assets/environment/title/hanja-wordmark.png',
  'shared/assets/portraits/approved-v1','shared/assets/sfx','topview/assets/sound/yeonmok',
  'topview/characters/world-api.mjs','topview/characters/MESHOPT-LICENSE.txt','topview/characters/THREE-LICENSE.txt',
  'topview/assets/loading/act-1.webp','topview/assets/rebirth','topview/assets/characters3d','topview/assets/world3d/act1','topview/src',
  'experiments/serve-act1.mjs'
];
for(const path of include)await cp(join(root,path),join(work,path),{recursive:true,filter:f=>
  !f.includes('assets/rebirth/act2')&&!basename(f).startsWith('mukjong-b')});
const source=await readFile(join(root,'experiments/realtime-act1.html'),'utf8');
await writeFile(join(work,'index.html'),source.replaceAll('../topview/','./topview/').replaceAll('../shared/','./shared/').replaceAll('../game/','./game/'));
await writeFile(join(work,'PLAY.txt'),[
  '혼로 · 연목의 밤  |  실시간 1막 독립판',
  '압축을 모두 푼 뒤 이 폴더에서 Node.js 20 이상으로 실행하세요.',
  'node experiments/serve-act1.mjs',
  '브라우저에서 http://127.0.0.1:8316/ 을 여세요. 게임을 마치면 터미널에서 Ctrl+C로 닫습니다.',
  'WebGL 2와 하드웨어 가속이 필요합니다. index.html을 파일로 열면 모듈과 그림이 차단됩니다.',
  'WASD 이동, 우클릭 끌기 시점, 왼쪽 누르고 끌어서 조준 후 놓기, E 살피기, Tab 조작법.',
  '저장 위치는 이 브라우저의 이 주소입니다. 다른 주소나 브라우저에서는 별도로 시작합니다.'
].join('\r\n'));
await writeFile(join(work,'Play.cmd'),'@echo off\r\ncd /d "%~dp0"\r\nnode experiments\\serve-act1.mjs\r\npause\r\n');
await rm(out,{recursive:true,force:true});
await rename(work,out);
console.log(out);
