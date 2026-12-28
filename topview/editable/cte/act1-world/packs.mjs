// Who has the valley now. Three hands laid the packs out: the ten chapters, whose own
// encounters stand where they always stood; the posts below, one for each new place;
// and the country itself, which fills what is left by wood, water, ridge and road.
// node --max-old-space-size=9000 editable/cte/act1-world/packs.mjs   (from topview, after bake.mjs)
import fs from 'node:fs';
import zlib from 'node:zlib';
import {decodeWorld} from '../../../src/openworld/codec.mjs';
import {buildWorldCollision} from '../../../src/world3d-collision.mjs';
import {createCteMovement} from '../../../src/cte/movement.mjs';
import {fromStage} from '../../../src/openworld/atlas.mjs';
import {regionAt,rests} from '../../../src/openworld/lands.mjs';

const home=new URL('../../../data/openworld/',import.meta.url);
const list=JSON.parse(fs.readFileSync(new URL('act1-world.json',home)));
const p=decodeWorld(new Uint8Array(zlib.gunzipSync(Buffer.concat(Array.from({length:list.parts},(_,i)=>fs.readFileSync(new URL(`act1-world.${i}.bin`,home)))))));
const c=buildWorldCollision(p,0,{prepareSweeps:false}),m=createCteMovement(p,c);

// ── What the ground is like, on a net of 1.6 m ───────────────────────
const S=1.6,W=Math.floor(648/S),H=Math.floor(448/S),at=(i,j)=>j*W+i;
const floor=new Array(W*H),height=new Float32Array(W*H).fill(NaN);
for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){
  const f=c.support(i*S,j*S,Infinity,q=>q.landable);
  if(f&&f.surfaceId==='ground'&&!m.standIssue(f,.34)&&m.waterDepth(f)<.85){floor[at(i,j)]=f;height[at(i,j)]=f.z;}
}
// Bridges join banks: the walk itself finds them, the net only needs to be one land.
const reach=new Uint8Array(W*H),step=S*Math.tan(34*Math.PI/180);
const spread=(x,y)=>{
  const q=[at(Math.round(x/S),Math.round(y/S))];if(!floor[q[0]]||reach[q[0]])return 0;reach[q[0]]=1;
  for(let n=0;n<q.length;n++)for(const d of [1,-1,W,-W,W+1,W-1,-W+1,-W-1]){const k=q[n]+d;
    if(floor[k]&&!reach[k]&&Math.abs(height[k]-height[q[n]])<=step*(Math.abs(d)===1||Math.abs(d)===W?1:1.41)){reach[k]=1;q.push(k);}}
  return q.length;
};
const lands=[[87,389],[240,176],[277,243],[342,290],[308,105],[452,297],[512,120],[549,413],[542,196],[59,218],[143,372],[590,403],[600,320],[232,373],[178,254],[222,92],[385,67],[439,352]].map(q=>spread(...q));
console.log('walkable',reach.reduce((n,v)=>n+v,0)*S*S,'m2, lands',lands.filter(Boolean).join(' '));

const TREES=/pine|cherry|maple|persimmon|zelkova|bamboo|ginkgo|willow|deadfall/,trees=p.placements.filter(q=>TREES.test(q.asset));
const count=new Uint8Array(W*H);
for(const t of trees){const i=Math.round(t.x/S),j=Math.round(t.y/S);for(let v=-5;v<=5;v++)for(let u=-5;u<=5;u++)if(u*u+v*v<=26&&i+u>=0&&i+u<W&&j+v>=0&&j+v<H)count[at(i+u,j+v)]++;}
const {nx,road}=p.ground;
const wet=(x,y,r)=>{for(let a=0;a<12;a++){const f=c.support(x+Math.cos(a/6*Math.PI)*r,y+Math.sin(a/6*Math.PI)*r,Infinity,q=>q.landable);if(f&&m.waterDepth(f)>.25)return true;}return false;};
const roadNear=(x,y)=>{const i=Math.round(x/(648/(nx-1))),j=Math.round(y/(648/(nx-1)));return (road[j*nx+i]??1e4)<320;};
const rise=(x,y)=>{const i=Math.round(x/S),j=Math.round(y/S),z=height[at(i,j)];let sum=0,n=0;for(let a=0;a<16;a++){const h=height[at(i+Math.round(Math.cos(a/8*Math.PI)*13),j+Math.round(Math.sin(a/8*Math.PI)*13))];if(h===h&&h!==undefined){sum+=h;n++;}}return n>5?z-sum/n:0;};

let seed=20261229;const random=()=>{seed=Math.imul(seed^seed>>>15,seed|1);seed^=seed+Math.imul(seed^seed>>>7,seed|61);return ((seed^seed>>>14)>>>0)/4294967296;};
const pick=a=>a[Math.floor(random()*a.length)];
const flying=new Set(['bat','crow','lantern']);
const taken=[];
const waders=new Set(['drowned','mudCrab','netGhost','waterwheel','dokkaebibul']);
const stand=(x,y,r=.9,depth=.4)=>{
  const i=Math.round(x/S),j=Math.round(y/S);if(!reach[at(i,j)])return null;
  if(taken.some(t=>Math.hypot(t[0]-x,t[1]-y)<r))return null;
  const f=c.support(x,y,Infinity,q=>q.landable);
  if(!f||f.surfaceId!=='ground'||m.standIssue(f,.42)||m.waterDepth(f)>depth)return null;
  return f;
};
const quiet=(x,y,pad=0)=>rests.some(r=>!r.until&&Math.hypot(x-r.x,y-r.y)<r.r+pad);
const packs=[],kinds=[],names=[];
const index=(table,v)=>{let i=table.indexOf(v);if(i<0)i=table.push(v)-1;return i;};
/** [kind, level, x, y, z, elite, name, scale] as numbers. */
function seat(kind,level,x,y,o={},tries=40,near=5){
  for(let n=0;n<tries;n++){
    const a=random()*Math.PI*2,r=n?Math.sqrt(n/tries)*near:0,q=stand(x+Math.cos(a)*r,y+Math.sin(a)*r,o.scale>1.2?1.6:1.05,waders.has(kind)?.82:.4);
    if(!q)continue;
    taken.push([q.x,q.y]);
    return [index(kinds,kind),level,+q.x.toFixed(2),+q.y.toFixed(2),+q.z.toFixed(2),o.elite?1:0,o.name?index(names,o.name)+1:0,o.scale??1];
  }
  return null;
}
function pack(id,members,o={}){
  members=members.filter(Boolean);if(!members.length)return null;
  const x=members.reduce((n,q)=>n+q[2],0)/members.length,y=members.reduce((n,q)=>n+q[3],0)/members.length;
  const row={id,at:[+x.toFixed(1),+y.toFixed(1)],who:members,...o};packs.push(row);return row;
}

// ── The chapters' own encounters ─────────────────────────────────────
const levels={1:2,2:4,3:5,4:6,5:7,6:8,7:9,8:10,9:12,10:13};
const scripted=/^(boss|objective|bier|knot|seal|sodan)|target/;
for(let n=1;n<=10;n++){
  const d=JSON.parse(fs.readFileSync(new URL(`../act1-${String(n).padStart(2,'0')}/campaign.json`,import.meta.url)));
  const place=v=>{const q=Array.isArray(v)?v:typeof v?.site==='string'?place(d.anchors[v.site]??d.actorSites[v.site]):typeof v==='string'?place(d.anchors[v]):v?.site;return q&&typeof q[0]==='number'?q:null;};
  const rows=[];
  for(const [id,s] of Object.entries({...d.actorSites,...d.spawnSites})){
    if(!s.kind||['npc','ally','site','target','boss'].includes(s.kind)||scripted.test(id))continue;
    const q=place(s);if(!q)continue;
    const [x,y]=fromStage(n,q[0],q[1]);rows.push({id,s,x,y,event:id.includes('/')});
  }
  const left=new Set(rows);let k=0;
  while(left.size){
    const first=left.values().next().value,group=[first];left.delete(first);
    for(let g=0;g<group.length&&group.length<8;g++)for(const q of [...left])if(group.length<(n===1?5:8)&&q.event===first.event&&Math.hypot(q.x-group[g].x,q.y-group[g].y)<8.5){left.delete(q);group.push(q);}
    if(group.every(q=>quiet(q.x,q.y,2)))continue;
    const event=first.event,who=group.slice(0,n===1&&!first.event?4:8).map(({s,x,y})=>seat(s.kind,levels[n]+(s.elite?1:0)+(s.level>6&&n===1?3:0),x,y,{elite:s.elite,name:s.name,scale:s.scale},24,3));
    // What came later in a chapter comes here when its hour comes.
    pack(`s${String(n).padStart(2,'0')}-${k++}`,who,n===10?{call:'finale'}:event?{call:'s'+String(n).padStart(2,'0')}:{});
  }
}
const inherited=packs.reduce((n,q)=>n+q.who.length,0);

// ── One post for each new place ──────────────────────────────────────
// kind*n, "!" an elite who leads, "(name~scale)" one with a name of its own.
const read=text=>text.split(' ').flatMap(t=>{const [,kind,elite,name,scale,n]=t.match(/^(\w+?)(!)?(?:\(([^~)]+)(?:~([\d.]+))?\))?(?:\*(\d+))?$/);return Array.from({length:+(n??1)},()=>({kind,elite:!!elite,name:name?.replaceAll('_',' '),scale:scale?+scale:undefined}));});
const posts=[
  ['kiln-fire',33,168,'dokkaebibul*3 shade*2'],['kiln-wood',26,182,'boar*3'],
  ['beacon-watch',60,104,'human*3 crow*4'],['beacon-foot',45,126,'hound*5'],
  ['ridge',90,49,'stag!(벼랑_사슴~1.35) stag*2'],['ridge-crows',104,44,'crow*5'],
  ['hives-boar',106,128,'boar!(꿀에_취한_멧돼지~1.3) boar*2'],['rock-bats',124,103,'bat*6'],
  ['dolmen-post',98,249,'warden*2 ghost*3'],['tarn-side',33,266,'mudCrab*3 drowned'],
  ['wash-crabs',180,386,'mudCrab*4'],['wash-line',170,398,'drowned*2 ghost'],
  ['grove-post',207,207,'warden!(성황고개_장승~1.2) warden*2 crow*3'],['grove-back',222,220,'hound*4 shade*2'],
  ['cross-road',290,186,'human*4 hound*2'],['cross-cart',276,186,'minecart*2'],
  ['hunter-pack',292,96,'hound!(눈먼_사냥개~1.3) hound*5'],['hunter-ridge',318,92,'stag*3'],
  ['standing-flock',302,50,'crow*6'],['standing-stag',306,58,'stag!(선바위_큰뿔~1.4) stag*2'],
  ['mireuk-lamp',306,142,'stoneLantern ghost*3'],
  ['altar-rite',366,180,'muyeo mourner*3 lantern*2'],['moor-run',352,164,'stag*4'],['fold-pack',390,144,'hound*5 boar*2'],['fold-ghosts',378,160,'ghost*3 shade*2'],
  ['paddy-straw',352,352,'human(들린_허수아비)*5'],['paddy-crows',344,366,'crow*5'],['paddy-water',356,378,'mudCrab*4'],['paddy-boars',330,368,'boar!(논둑_멧돼지~1.25) boar*3'],
  ['landing-net',326,416,'drowned*3 netGhost'],['market-road',318,304,'minecart*2 human*3'],['market-south',352,316,'hound*5'],
  ['gorge-foot-a',466,92,'crow*4 human*3'],['gorge-foot-b',474,138,'hound*6'],
  ['mill-wheel',470,306,'waterwheel!(구르는_물레~1.1) drowned*2'],['mill-road',494,330,'mourner*3 ghost*3'],
  ['pines-dark',562,340,'geuseundae*3'],['pines-pack',545,322,'hound!(솔숲_우두머리~1.35) hound*6'],['pines-shroud',566,322,'shade*4 lantern*2'],
  ['graves-gate',590,328,'mourner*4 stoneLantern'],['graves-lights',604,312,'dokkaebibul*5'],['graves-dead',608,326,'ghost*6 shade!(이름_지운_수의귀~1.25)'],
  ['marsh-bound',576,380,'drowned*4'],['marsh-crabs',580,378,'mudCrab*5'],['marsh-lights',562,376,'dokkaebibul*4'],
  ['isle-rite',592,408,'warden*2 muyeo ghost*3'],['wreck-net',612,420,'netGhost!(배를_놓지_못한_이~1.2) drowned*3'],['wreck-crabs',606,418,'mudCrab*4'],
  ['temple-lamps',520,130,'stoneLantern*3 ghost*3'],['temple-bats',500,108,'bat*6'],['temple-road',498,138,'human*4 mourner*2'],
  ['fort-gate',545,84,'sealGuard(옛_산성_군졸)*4 sealArcher(옛_산성_궁수)*3'],['fort-yard',552,68,'sealGuard!(무너진_산성_별장~1.25) sealGuard(옛_산성_군졸)*2 sealArcher(옛_산성_궁수)*4'],['fort-crows',560,60,'crow*5'],
  ['bamboo-dark',586,50,'geuseundae*3 shade*3'],['bamboo-edge',574,56,'human*3 bat*4'],
  ['dragon-bound',598,108,'drowned!(용소에_묶인_이~1.3) drowned*3'],['dragon-lamps',590,96,'lantern*4 ghost*2'],
  ['pass-gate',624,240,'warden*3 human*4'],['pass-pack',612,250,'hound*7'],['pass-stags',630,228,'stag!(고갯목_큰뿔~1.45) stag*3'],
];
for(const [id,x,y,text] of posts){
  const level=regionAt(x,y).level;
  const got=pack(id,read(text).map(q=>seat(q.kind,level+(q.elite?2:0),x,y,q,60,8)),{});
  if(!got||got.who.length<read(text).length)console.warn('post',id,got?.who.length??0,'/',read(text).length);
}
const posted=packs.reduce((n,q)=>n+q.who.length,0)-inherited;

// ── The country between ──────────────────────────────────────────────
const r=(a,b)=>a+Math.floor(random()*(b-a+1));
const ecology={
  wood:[[0,()=>`hound*${r(4,6)}`],[0,()=>`boar*${r(2,3)}`],[4,()=>`bat*${r(4,6)}`],[5,()=>`shade*${r(2,4)}`],[7,()=>`geuseundae*2`],[8,()=>`geuseundae*2 bat*3`],[9,()=>`hound*5 boar*2`],[11,()=>`geuseundae*3 shade*2`]],
  water:[[0,()=>`mudCrab*${r(3,4)}`],[3,()=>`dokkaebibul*${r(2,4)}`],[5,()=>`drowned*${r(2,3)}`],[8,()=>`drowned*2 mudCrab*3`],[10,()=>`drowned*3 netGhost`]],
  ridge:[[0,()=>`crow*${r(3,5)}`],[0,()=>`stag*${r(2,3)}`],[5,()=>`human*3 crow*2`],[9,()=>`human*4 lantern*2`],[11,()=>`sealArcher(옛_산성_궁수)*3 sealGuard(옛_산성_군졸)*2`]],
  road:[[0,()=>`ghost*${r(3,4)}`],[4,()=>`human*${r(2,3)} hound*2`],[5,()=>`mourner*3 ghost*2`],[7,()=>`minecart*2 ghost*2`],[8,()=>`mourner*3 lantern*2`],[10,()=>`mourner!  mourner*3 ghost*3`.replace('  ',' ')],[11,()=>`warden*2 ghost*3 lantern*2`]],
  open:[[0,()=>`hound*${r(4,5)}`],[0,()=>`boar*${r(2,3)}`],[0,()=>`stag*${r(2,3)}`],[4,()=>`human*3 crow*2`],[6,()=>`boar*3 hound*3`],[8,()=>`human*3 mourner*2`],[10,()=>`stag*3 hound*4`],[11,()=>`boar! boar*3 human*3`]],
};
const spots=[];for(let j=6;j<H-6;j++)for(let i=6;i<W-6;i++)if(reach[at(i,j)])spots.push([i*S,j*S]);
for(let i=spots.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[spots[i],spots[j]]=[spots[j],spots[i]];}
let wild=0;const by={};
for(const [x,y] of spots){
  const region=regionAt(x,y),gap=region.level<4?31:region.level<6?28:region.level<9?26:region.level<12?25:24;
  if(rests.some(q=>Math.hypot(x-q.x,y-q.y)<q.r+13)||packs.some(q=>!q.call&&Math.hypot(q.at[0]-x,q.at[1]-y)<gap))continue;
  const kind=wet(x,y,8)?'water':count[at(Math.round(x/S),Math.round(y/S))]>=4?'wood':rise(x,y)>1.7?'ridge':roadNear(x,y)?'road':'open';
  const rows=ecology[kind].filter(q=>q[0]<=region.level),row=rows[Math.min(rows.length-1,Math.floor(rows.length*Math.sqrt(random())))];
  const who=read(row[1]());
  const got=pack('wild-'+wild,who.map(q=>seat(q.kind,Math.max(2,region.level+(q.elite?1:0)+(random()<.22?1:random()<.2?-1:0)),x,y,q,30,5.5)));
  if(got&&got.who.length<Math.max(2,who.length-2)){packs.pop();continue;}
  if(got){wild++;(by[kind]??=[]).push(got.who.length);}
}
fs.writeFileSync(new URL('packs.json',home),JSON.stringify({kinds,names,packs}));
const total=packs.reduce((n,q)=>n+q.who.length,0),calls=packs.filter(q=>q.call).reduce((n,q)=>n+q.who.length,0);
console.log({packs:packs.length,total,calls,inherited,posted,wild,by:Object.fromEntries(Object.entries(by).map(([k,v])=>[k,v.length+':'+v.reduce((a,b)=>a+b,0)])),kinds:kinds.length});
const per={};for(const q of packs)for(const w of q.who)per[w[1]]=(per[w[1]]??0)+1;console.log(per);
