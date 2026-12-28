// Assemble files from this checkout. Never invoke the campaign publisher.
import {cp,mkdir,readFile,writeFile,rm,mkdtemp,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname,join,basename} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url)),out=join(root,'_local',process.argv.includes('--candidate')?'act1-candidate':'realtime-act1');
await mkdir(dirname(out),{recursive:true});
const work=await mkdtemp(out+'-');
const bank='web/data/HONRO_SKILL_AUDIO.8038318ebe87f2df.json';
const assets=Object.values(JSON.parse(await readFile(join(root,bank),'utf8')).assets);
const include=[bank,...assets.map(a=>a.src.$honroAsset),
  'shared/runtime/content.js','shared/runtime/world.js','shared/runtime/contribution-xp.js','shared/runtime/progression.js','game/config/progression.json',
  'shared/runtime/quest-targets.js','game/src/fonts.css','shared/assets/fonts/noto-serif-kr','shared/assets/environment/title/hanja-wordmark.png',
  'shared/assets/portraits/approved-v1','shared/assets/sfx','topview/assets/sound/yeonmok',
  'topview/characters/world-api.mjs','topview/characters/MESHOPT-LICENSE.txt','topview/characters/THREE-LICENSE.txt',
  'topview/assets/loading/act-1.webp','topview/assets/rebirth','topview/assets/characters3d','topview/assets/world3d/act1','topview/src',
  'topview/generated/core.4f5fcc2df96cc150.mjs','topview/assets/projectiles/vfx1','topview/assets/world3d/vfx',
  'topview/assets/ui3b','topview/assets/ui4','topview/ui4.css','game/src/skill-icons.css','shared/assets/skill-icons/v1',
  'assets/bgm/01_메인_혼로.mp3','assets/bgm/11_연목_고갯마루.mp3','assets/bgm/12_연목_물그늘.mp3',
  'assets/bgm/13_연목_그림자밟기.mp3','assets/bgm/14_연목보스전_살풀이.mp3','experiments/serve-act1.mjs'
];
for(const path of include)await cp(join(root,path),join(work,path),{recursive:true,filter:f=>
  !f.includes('assets/rebirth/act2')&&!basename(f).startsWith('mukjong-b')});
const source=await readFile(join(root,'experiments/realtime-act1.html'),'utf8');
await writeFile(join(work,'index.html'),source.replaceAll('../topview/','./topview/').replaceAll('../shared/','./shared/').replaceAll('../game/','./game/'));
await writeFile(join(work,'PLAY.txt'),[
  '혼로 · 연목의 밤  |  실시간 1막 독립판',
  '압축을 모두 푼 뒤 이 폴더에서 Node.js 22 이상으로 실행하세요.',
  'node experiments/serve-act1.mjs',
  '브라우저에서 http://127.0.0.1:8316/ 을 여세요. 게임을 마치면 터미널에서 Ctrl+C로 닫습니다.',
  'WebGL 2와 하드웨어 가속이 필요합니다. index.html을 파일로 열면 모듈과 그림이 차단됩니다.',
  '화면 클릭으로 고정, 마우스로 둘러보기, 우클릭 1인칭, 왼쪽 누르고 놓아 발사, Esc 잠금 해제.',
  'WASD 이동, Shift 달리기, Space 도약, 1–4 기술, Tab 교체, E 상호작용, Q 태세, R 수색, F 수비, V 조망.',
  'G 목표 확인, M 지도, J 여정첩과 기술 교체, F1 조작법, F2 자유 설정.',
  'Tab으로 처음부터 네 사람을 교체합니다. 개별 경지와 기예는 F2에서 정한 뒤 설정 적용을 누릅니다.',
  '시작 화면의 자유 설정에서 출발지를 버들 활터로 바꿀 수 있습니다. E로 시작하고 20, 40, 60 m 등을 쏘세요.',
  '왼쪽 버튼을 누른 채 걸을 수 있습니다. 시위를 끝까지 당길 때까지 약 2.5초 걸립니다.',
  'M에서 작은 원을 고르면 길 안내가 열립니다. 완료한 의뢰의 쉼터로는 다시 이동할 수 있습니다.',
  '저장 위치는 이 브라우저의 이 주소입니다. 다른 주소나 브라우저에서는 별도로 시작합니다.'
].join('\r\n'));
await writeFile(join(work,'Play.cmd'),'@echo off\r\ncd /d "%~dp0"\r\nnode experiments\\serve-act1.mjs\r\npause\r\n');
await rm(out,{recursive:true,force:true});
await rename(work,out);
console.log(out);
