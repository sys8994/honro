// Collision, rows of doodads.json and topview/editable/terrain/act2-landmarks.json
// for the act 2 landmarks. Run after build.mjs: node register.mjs <deps>
import {readFileSync,writeFileSync} from 'node:fs';import path from 'node:path';
import {repo} from './stone.mjs';import {bar,box,rings} from './parts.mjs';
import * as B from './buddha-form.mjs';import {radius} from './bell.mjs';import {gate} from './gate.mjs';import {frameAt,hallAt,hoistAt,stairAt} from './wood.mjs';
const props=path.join(repo,'topview/assets/world3d/props/'),terrain=path.join(repo,'topview/editable/terrain/'),r2=v=>Math.round(v*100)/100;
export function points(name){ // every vertex of a GLB, node by node
  const d=readFileSync(props+name+'.glb'),n=d.readUInt32LE(12),j=JSON.parse(d.subarray(20,20+n)),bin=d.subarray(28+n),out={};
  for(const node of j.nodes)for(const p of j.meshes[node.mesh]?.primitives??[]){const a=j.accessors[p.attributes.POSITION],v=j.bufferViews[a.bufferView],f=new Float32Array(bin.buffer.slice(bin.byteOffset+v.byteOffset,bin.byteOffset+v.byteOffset+v.byteLength)),t=node.translation??[0,0,0],s=node.scale??[1,1,1],l=out[node.name]??=[];for(let i=0;i<f.length;i+=3)l.push([f[i]*s[0]+t[0],f[i+1]*s[1]+t[1],f[i+2]*s[2]+t[2]]);}
  return out;
}
// ---- act2-buddha -------------------------------------------------------------
// Terraces people can stand on: centre [x,z], half sizes [along,across], yaw of
// `along` in the ground plane (from +x toward -z), top. Model metres.
const down=Math.atan2(3.3,4.6); // the left forearm runs from the elbow toward -x, +z
export const walk={
  'ledge-left':{centre:[-13.9,8.6],half:[1.5,1.6],yaw:0,top:2.0},'ledge-right':{centre:[14.4,8.2],half:[1.3,1.3],yaw:0,top:2.0},'ledge-middle':{centre:[-5.6,10.0],half:[1.5,.8],yaw:0,top:1.95},
  'knee-right':{centre:[-5.9,6.3],half:[1.5,1.6],yaw:0,top:6.8},'knee-right-outer':{centre:[-13.0,5.0],half:[.75,1.8],yaw:0,top:6.7},
  'knee-left':{centre:[10.6,7.0],half:[2.6,1.7],yaw:0,top:6.75},'foot':{centre:[5.4,8.2],half:[2.2,.7],yaw:0,top:7.0},
  'hand-right':{centre:[-9.6,7.4],half:[1.5,1.2],yaw:0,top:9.1},
  'palm':{centre:[0,7.35],half:[3.6,1.05],yaw:0,top:7.9},'thumb':{centre:[1.0,8.75],half:[2.1,.45],yaw:0,top:8.45},
  'wrist':{centre:[4.0,7.05],half:[.75,.95],yaw:down,top:8.85},
  'forearm-1':{centre:[5.35,6.15],half:[.72,1.0],yaw:down,top:9.45},'forearm-2':{centre:[6.65,5.35],half:[.85,1.15],yaw:down,top:10.0},'forearm-3':{centre:[8.15,4.55],half:[.62,1.25],yaw:down,top:10.75},
  'forearm-4':{centre:[9.35,3.75],half:[.62,1.35],yaw:down,top:11.68},'elbow':{centre:[10.75,3.05],half:[.80,1.45],yaw:down,top:12.55},
  'shoulder-right':{centre:[-8.8,.7],half:[1.2,1.3],yaw:0,top:22.7},'shoulder-left':{centre:[9.6,.7],half:[1.3,1.3],yaw:0,top:22.45},
};
const terrace=({centre:[x,z],half:[a,b],yaw,top},low,grow=0)=>box([x,(low+top-.05)/2,z],[a*2+grow,top-.05-low,b*2+grow],yaw);
function buddhaHulls(all){
  const P=all['act2-buddha'],at=(f,levels,o)=>rings(P.filter(f),levels,o);
  return [
    at(([x,y,z])=>Math.abs(x)<16.6&&y<2.2&&z>-2,[-1.6,0,1.85],{sides:16,band:.9}),
    at(([x,y,z])=>Math.abs(x)<13.9&&y>1.9&&y<7&&z>-1&&z<9.4,[1.9,4.2,6.55],{sides:16,band:1.0,inset:.12}),
    at(([x,y,z])=>Math.abs(x)<7.3&&y>6&&y<23&&z>-3&&z<(y<11?5.7:6),[6.5,10,14,18,20.6],{sides:14,band:1,inset:.1}),
    at(([x,y,z])=>Math.abs(x)<7.0&&y>20&&y<23.2&&z>-3&&z<4,[20.5,22.7],{sides:12,band:.8,inset:.1}),
    at(([x,y,z])=>Math.abs(x)<4.6&&y>22.5&&z>-2.4,[22.6,24.6,27.5,30.4,32.4,33.7],{sides:14,band:.8,inset:.05}),
    at(([x,y,z])=>x<-7&&x>-13.2&&y>8.6&&y<23&&z>-1.2&&z<6.4,[9.2,12.5,16,19.6,22.0],{sides:10,band:1,inset:.1}),
    at(([x,y,z])=>x>7.6&&x<13.4&&y>11.8&&y<23&&z>-1.6&&z<(y<17?1.6:4),[12.4,16,19.6,22.0],{sides:10,band:1,inset:.1}),
    ...['palm','thumb','wrist','forearm-1','forearm-2','forearm-3','forearm-4','elbow','hand-right'].map(k=>terrace(walk[k],k==='palm'||k==='thumb'?6.9:6.4,.1)),
    ...['shoulder-right','shoulder-left'].map(k=>terrace(walk[k],21.2)),
    at(([x,y,z])=>x<-13.0,[1,8,16,24,32,37],{sides:10,band:2,inset:.2}),at(([x,y,z])=>x>13.2,[1,8,16,24,32,37],{sides:10,band:2,inset:.2}),
    box([0,28.6,-3.2],[27,17,3.0]),box([0,11,-3.4],[27,19,3.6]),
  ];
}
const pick=(name,...nodes)=>name+'#'+nodes.join(',');
// name, picture, footprint [w,d,h], what it is made of, hulls, more
export function rowsOf(){
  const buddha=points('act2-buddha'),stoneGate=points('act2-stone-gate'),seat=points('act2-bell-seat'),F=hallAt.floor,Y=frameAt.axle[1],H=hoistAt.axle[1];
  const bell=[0,1.6,4.6,7.4,8.45].map(y=>Array.from({length:16},(_,i)=>{const a=(i+.5)/16*Math.PI*2,r=radius(y)+(y>8.4?-.35:.08);return [r2(Math.cos(a)*r),y,r2(Math.sin(a)*r)];}));
  const cradle=[];for(let i=1;i<9;i++){const a=Math.PI/2+i/9*Math.PI*2,c=Math.cos(a),s=Math.sin(a),yaw=Math.PI/2-a;cradle.push(box([c*4.05,.55,s*4.05],[2.9,1.2,2.0],yaw),box([c*4.72,1.5,s*4.72],[2.8,.8,.82],yaw));}
  const W=gate.channel,frameHulls=[
    rings(stoneGate.frame.filter(([x])=>x<-3.45),[-.5,3,7,10.2],{sides:8,band:1.4,centre:[-6.4,-1.2],inset:.1}),box([W+2.9,6,-1.3],[2.3,13,3.0]),box([4.05,5.2,-1.2],[1.05,10.6,2.8]),box([W,6,-2.35],[2.1,13,.9]),
    box([0,9.25,-.35],[9.1,2.35,1.3]),box([.4,14.7,-1.1],[17,2.9,3.0]),box([0,11.2,-2.5],[8.8,6.4,.7]),box([-6.0,11.8,-1.3],[6.6,3.4,2.8]),bar([-2.5,gate.wheel[0],gate.wheel[1]],[6.9,gate.wheel[0],gate.wheel[1]],.4,.4)];
  const slab=dy=>[box([0,4.17+dy,gate.slot],[7.72,8.4,.86])],weight=dy=>[box([W,10.6-1.75+dy,-.85],[1.6,2.95,1.05])];
  const legs=[];for(const x of hallAt.columns)for(const z of hallAt.lines.slice(1))legs.push(bar([x,-2.4,z],[x,F-.4,z],.56,.56));
  const hall=[...legs,box([0,F-.30,.05],[12.4,.60,8.2]),...hallAt.columns.map(x=>bar([x,F,3.4],[x,hallAt.eave-.3,3.4],.38,.38)),
    ...[-1,1].map(s=>box([s*5.4,F+1.4,-1.6],[.34,2.9,4.2])),box([0,F+1.4,-3.6],[11,2.9,.3]),box([-3.62,F+1.25,.4],[3.7,2.5,.24]),box([3.62,F+1.25,.4],[3.7,2.5,.24]),box([0,F+2.5,.4],[3.5,.5,.24]),
    box([.2,F+.45,3.93],[11.6,.9,.14]),box([5.95,F+.45,2.35],[.14,.9,3.1]),box([-5.95,F+.45,3.25],[.14,.9,1.3]),box([0,hallAt.eave-.18,0],[13.6,.44,7.4]),
    // Two slopes of the roof as wedges from eave to ridge.
    ...[-1,1].map(s=>{const o=s*5.0,e=hallAt.eave+.12,t=hallAt.ridge+.1,c=[[7.2,0],[7.2,1],[-7.2,1],[-7.2,0]].map(([x,k])=>[x,k?Math.max(o,-.1):Math.min(o,-.1)]);return [0,1].map(up=>c.map(([x,z])=>{const eaveSide=Math.abs(z)>1;return [x,r2(eaveSide?e+(up?.12:-.32):up?t+.35:hallAt.eave+.4),z];}));})];
  const frame=[];for(const sx of [-1,1]){for(const sz of [-1,1])frame.push(box([sx*7.1,.75,sz*5.1],[3.0,1.9,2.8]),bar([sx*7.1,1.4,sz*5.1],[sx*5.55,Y-.55,sz*.82],.72,.72));for(const [y,z,x] of [[5.2,4.5,6.05],[9.6,3.0,5.65]])frame.push(box([sx*x,y,0],[.4,.46,z*2]));frame.push(box([sx*5.5,Y-.3,0],[.9,1.0,3.0]));}
  for(const s of [-1,1])frame.push(bar([-6.6,Y-1.32,s*1.18],[6.6,Y-1.32,s*1.18],.5,.6));
  const drum=[box([0,Y,0],[7.0,2.0,2.0]),bar([-6.35,Y,0],[7.7,Y,0],.7,.7),box([7.35,Y,0],[.6,4.6,4.6])],falls=[bar([-1.95,frameAt.hook+.3,0],[1.95,frameAt.hook+.3,0],.35,.5)];
  const hoist=[];for(const sx of [-1,1]){hoist.push(box([sx*2.35,.0,0],[.5,.5,5.8]),box([sx*2.35,H-.35,0],[.55,.75,1.9]));for(const sz of [-1,1])hoist.push(bar([sx*2.35,.2,sz*2.2],[sx*2.35,H-.3,sz*.52],.36,.36));}for(const s of [-1,1])hoist.push(bar([-2.75,.1,s*2.32],[2.75,.1,s*2.32],.4,.36),bar([-2.35,H-1,s*.8],[2.35,H-1,s*.8],.24,.28));
  const axle=[bar([-3.05,H,0],[3.05,H,0],.38,.38),box([0,H,0],[2.3,1.1,1.1])],deck=[box([0,-.16,0],[3.35,.34,3.35])],{rise,run,steps,width}=stairAt;
  const stair=Array.from({length:steps},(_,i)=>box([0,rise*(i+1)/steps-.05,-run*(i+.5)/steps],[width,.10,.42]));stair.push(box([0,-.06,.42],[2.1,.4,.9]));
  const near=(w,d)=>[[-w,-d],[w,-d],[w,d],[-w,d]];
  return {
    'act2-buddha':['마애석불','act2-buddha',[33,13,34],'stone',buddhaHulls(buddha),{support:true,search:'마애석불 석불 부처 벼랑'}],
    'act2-mukjong':['묵종','act2-mukjong',[7.9,7.9,10],'metal',[bell,box([0,9.25,0],[2.0,1.5,.7])],{search:'묵종 종 큰 종'}],
    'act2-bell-seat':['종 받침',pick('act2-bell-seat','seat'),[10.4,10.4,2.1],'stone',cradle,{support:true,search:'묵종 받침 석좌'}],
    'act2-bell-wedge':['종 쐐기',pick('act2-bell-seat','wedge'),[1.4,3.5,1.3],'wood',[box([0,.7,4.95],[1.3,1.0,3.3])],{support:true,search:'묵종 쐐기'}],
    'act2-bell-frame':['인양틀',pick('act2-bell-frame','sockets','frame'),[17.4,13.4,15.2],'wood',frame,{support:true,search:'묵종 인양틀 틀'}],
    'act2-bell-axle':['인양틀 굴대',pick('act2-bell-frame','axle','drum'),[14.5,5.4,17.3],'wood',drum,{search:'묵종 굴대 바퀴'}],
    'act2-bell-ropes':['인양틀 밧줄',pick('act2-bell-frame','ropes'),[4,2,15],'metal',falls,{search:'묵종 밧줄 멍에'}],
    'act2-stone-gate':['석문',pick('act2-stone-gate','frame','works','counterweight-rope'),[18,4,16],'stone',frameHulls,{support:true,search:'석문 바위문 틀'}],
    'act2-stone-gate-slab':['석문 문짝',pick('act2-stone-gate','slab','slab-ropes'),[7.7,.9,8.4],'stone',slab(0),{search:'석문 문짝 닫힘'}],
    'act2-stone-gate-slab-up':['석문 문짝 · 들림',pick('act2-stone-gate','slab^'+gate.lift,'slab-ropes*.09'),[7.7,.9,13.8],'stone',slab(gate.lift),{search:'석문 문짝 열림'}],
    'act2-stone-gate-weight':['석문 균형추',pick('act2-stone-gate','counterweight'),[1.6,1.1,10.7],'stone',weight(0),{search:'석문 균형추 매달림'}],
    'act2-stone-gate-weight-down':['석문 균형추 · 내림',pick('act2-stone-gate','counterweight^-'+gate.drop),[1.6,1.1,3.6],'stone',weight(-gate.drop),{support:true,search:'석문 균형추 떨어짐'}],
    'act2-hoist':['승강틀',pick('act2-hoist','frame'),[5.6,6.4,4.7],'wood',hoist,{support:true,search:'승강기 도르래 틀'}],
    'act2-hoist-axle':['승강틀 축',pick('act2-hoist','axle'),[6.1,2.2,5.4],'wood',axle,{search:'승강기 축 굴대'}],
    'act2-hoist-platform':['승강판',pick('act2-hoist','platform','rope'),[3.4,3.4,3.9],'wood',deck,{support:true,search:'승강기 발판'}],
    // The deck let down to a floor 12.6 m under the mouth.
    'act2-hoist-platform-low':['승강판 · 내림',pick('act2-hoist','platform^-12.6','rope*9.13'),[3.4,3.4,3.9],'wood',[box([0,-12.76,0],[3.35,.34,3.35])],{support:true,search:'승강기 발판 내림'}],
    'act2-jamunsa':['잠운사','act2-jamunsa',[14.4,10.2,10],'wood',hall,{support:true,building:true,search:'잠운사 절 법당 전각'}],
    'act2-jamunsa-stair':['잠운사 계단','act2-jamunsa-stair',[2.2,5.9,4.6],'wood',stair,{support:true,search:'잠운사 계단 나무 계단'}],
  };
}
const three=hull=>hull.map(ring=>ring.map(p=>p.map(v=>Math.round(v*1e3)/1e3)));
function row([name,model,[w,d,h],material,hulls,{support,building,search}]){
  return {name,regionTags:building?['temple']:['cave'],search,type:building?'building':'landmark',width:w*40,height:h*40,rx:w*20,ry:Math.round(d*13.75*1e3)/1e3,anchor:[.5,.84],movement:true,projectile:true,surfaces:['grass','dirt','path','rock'],
    act1Model:{library:'props',model,axes:[1,1,1],solid:[w,d,h]},physical:{material,height:h,...(support?{support:true}:{})},collisionRings:hulls.map(three)};
}
export const facts=()=>({
  about:'2막 큰 조형의 원점, 마디, 발판. 단위는 모형 미터(+Y 위, +Z 앞). tools/genesis/act2/landmarks/register.mjs가 쓴다.',
  'act2-buddha':{origin:'벼랑 밑선 가운데. 절벽은 z -5..3, 무릎 앞은 z 9.6, 대좌 앞은 z 11.2. 벼랑 폭 x -21..21, 높이 40.',eyes:[[-1.99,27.0,6.36],[.26,27.07,6.74]].map(p=>p.map(r2)),gaze:B.headAxes.z.map(r2),palm:{centre:[0,7.9,7.35],half:[3.6,1.05]},
    walk:Object.fromEntries(Object.entries(walk).map(([k,{centre,half,yaw,top}])=>{const c=Math.cos(yaw),s=Math.sin(yaw);return [k,{centre:[r2(centre[0]),top,r2(centre[1])],half,yaw:r2(yaw),corners:[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>[r2(centre[0]+c*a*half[0]+s*b*half[1]),r2(centre[1]+c*b*half[1]-s*a*half[0])])}];}))},
  'act2-mukjong':{origin:'종 입술의 가운데. 받침 위에서는 z(높이)를 +1.15.',lip:7.45,height:10,loop:[0,9.3,0],struck:[0,2.35,3.9]},
  'act2-bell-seat':{origin:'받침 바닥 가운데. 쐐기 틈은 +Z.',lip:1.15,nodes:['seat','wedge'],inner:3.0,outer:5.2},
  'act2-bell-frame':{origin:'종과 같은 바닥 가운데. 굴대는 X축.',nodes:['sockets','frame','axle','drum','ropes'],axle:frameAt.axle,hook:frameAt.hook,feet:[[-7.1,-5.1],[7.1,-5.1],[7.1,5.1],[-7.1,5.1]],turn:'axle과 drum은 rotation.x, ropes는 scale.y',rise:3},
  'act2-stone-gate':{origin:'문지방 가운데, 앞면 z 0. 뒤는 z -3.1까지.',nodes:['frame','works','slab','slab-ropes','counterweight','counterweight-rope'],opening:[7,8],slab:{at:[0,0,gate.slot],lift:gate.lift},ropes:'slab-ropes scale.y 1 → .09',counterweight:{at:[gate.channel,10.6,-.85],drop:gate.drop}},
  'act2-hoist':{origin:'수직굴 입의 가운데, 바닥 높이. 굴 입은 3.6 x 3.6.',nodes:['frame','axle','rope','platform'],axle:hoistAt.axle,platform:[3.3,3.3],rope:'원점은 위쪽 끝, 기하 길이 1 m. 발판이 d m 내려가면 scale.y = 1.55 + d'},
  'act2-jamunsa':{origin:'기둥 밑 땅높이의 가운데. 바위는 z -4 뒤.',floor:hallAt.floor,veranda:{centre:[0,hallAt.floor,2.15],half:[5.9,1.65]},room:{centre:[0,hallAt.floor,-1.6],half:[5.2,1.8]},entry:'난간은 왼쪽(-X) z .5..2.5가 비어 있다',nodes:['legs','hall','roof']},
  'act2-jamunsa-stair':{origin:'첫 디딤의 앞. -Z로 오른다.',...stairAt},
});
if(import.meta.url===`file://${process.argv[1]}`){
  const rows=Object.fromEntries(Object.entries(rowsOf()).map(([k,v])=>[k,row(v)])),file=terrain+'doodads.json';
  writeFileSync(terrain+'act2-landmarks.json',JSON.stringify(facts(),null,1).replace(/\[\s+([^\[\]{}]*?)\s+\]/g,(_,t)=>'['+t.replace(/\s*\n\s*/g,'')+']')+'\n');
  // One line a row, at the end; every other line of the table stays as it was.
  const mine=new RegExp('^  "('+Object.keys(rows).join('|')+')": \\{.*\\},?$'),kept=readFileSync(file,'utf8').trimEnd().split('\n').filter(l=>!mine.test(l));
  if(kept.pop()!=='}')throw Error('doodads.json: unexpected end');while(kept.at(-1)==='')kept.pop();kept[kept.length-1]=kept.at(-1).replace(/,?$/,',');
  const text=[...kept,Object.entries(rows).map(([k,v])=>`  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n'),'}',''].join('\n');JSON.parse(text);writeFileSync(file,text);
  for(const [k,v] of Object.entries(rows))console.log(k,v.collisionRings.length,'hulls',v.collisionRings.reduce((n,h)=>n+h.length*h[0].length,0),'points');
}
