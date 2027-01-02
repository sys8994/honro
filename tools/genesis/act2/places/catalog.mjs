// Rows of topview/editable/terrain/doodads.json for the act 2 places: the ground
// each needs, what stops a body or an arrow, and what that is made of.
import {readFileSync,writeFileSync} from 'node:fs';
import {add,boxHull,cross,frame,lerp,mul,range,roundHull,sub,TAU,turner,unit} from './lib.mjs';
import {bent,covers} from './covers.mjs';
import {leanSize,wing,wingAt} from './houses.mjs';
import {walls} from './streets.mjs';
import {arch,archiveHigh,archiveLow,archiveUp,chi,gateHigh,gateLow,gateUp,halls,donSize,ring,wallTop} from './castle.mjs';
import {culvert,postern} from './act3-01.mjs';
import {gate as burntGate,ginkgoLimbs,bay as fallenBay} from './act3-08.mjs';
import {brashHulls,fall as iceFall,fieldHulls,floeHulls,heapHulls,hullOf as iceHull,jamHulls,sheets as iceSheets} from './act3-10.mjs';
import {pineLog} from './act2-03.mjs';
import {scaffold as flowScaffold,wedge as wedgeBlock,cut as cutFace,steps as cutSteps} from './act2-07.mjs';
import {niches as nicheCliff,stage as carverStage} from './act2-06.mjs';
import {falls as rootFalls,floor as innFloor,spineOf as rootSpine} from './act2-10.mjs';
import {archLimbs,backLimbs,childStems} from './act1-10.mjs';
import {rib as vault} from './under.mjs';
import {shut,span,spans,stair as sunkStair} from './act3-05.mjs';
import {hallHulls} from './town.mjs';
import {streetlifeRows} from './streetlife.mjs';
import {housePlan,houses,landing as mooring,perch,perchHulls,planks,rampartHulls,ramparts,skywalk,skywalkHulls,staging,stagingHulls,step,stair as galleryStair,steep,steepHulls,tread,watersideHulls} from './waterside.mjs';
import {leaf,sluice,sluiceHall} from './weir.mjs';
import {pontoon} from './river.mjs';
import {gangway,homeboat,riftSize,portHouse,wharf,wreckSize} from './strand.mjs';
import {boards,landing,post as heartPost,side as tier,stair} from './pagoda.mjs';
import {stepRun} from './landscape.mjs';
import {kiln} from './dwell.mjs';
import {oakTrunks} from './yeonmok.mjs';
import {stems} from './broadleaf.mjs';
import {marshBoat,marshDolmen,marshWalk} from './act4-01.mjs';

const r3=v=>+v.toFixed(3),clean=hull=>hull.map(ring=>ring.map(p=>p.map(r3)));
// A bar from a to b, w across (level) and h high.
const bar=(a,b,w,h)=>{const d=unit(sub(b,a)),x=unit(cross(d,Math.abs(d[1])>.9?[0,0,1]:[0,1,0])),z=cross(x,d);return clean([a,b].map(p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>add(add(p,x,i*w/2),z,j*h/2))));};
// Round timber or limb: [x,y,z,r] points.
const limb=(pts,n=6)=>clean(pts.map((p,i)=>{const d=unit(sub(pts[Math.min(pts.length-1,i+1)].slice(0,3),pts[Math.max(0,i-1)].slice(0,3))),x=unit(cross(d,Math.abs(d[2])>.9?[1,0,0]:[0,0,1])),z=cross(x,d);return range(n,k=>{const a=k/n*TAU;return add(add(p.slice(0,3),x,Math.cos(a)*p[3]),z,Math.sin(a)*p[3]);});}));
// A stone of half extents, turned as it lies.
const stone=(at,half,turn=[0,0,0],n=8)=>{const r=turner(...turn);return clean([[-.86,.62],[-.25,.95],[.38,.90],[.88,.56]].map(([y,k])=>range(n,i=>{const a=i/n*TAU;return add(at,r([Math.cos(a)*half[0]*k,y*half[1],Math.sin(a)*half[2]*k]));})));};
const roof=(x0,x1,ridge,eave,front,back,t=.20)=>[[front,1],[-back,-1]].map(([z])=>bar([(x0+x1)/2,eave,z],[(x0+x1)/2,ridge,z*.03],x1-x0,t));
const px=([x,z,rx,rz])=>[x*40,z*27.5,rx*40,rz*27.5].map(v=>+v.toFixed(1));

const tieStake=limb([[-.60,-.05,.02,.075],[-.665,.62,0,.068],[-.80,1.5,-.06,.05]]),tieStone=stone([.57,.36,0],[.30,.50,.26],[.35,0,-.08]);
const gateCheek=s=>boxHull(...(s<0?[-2.95,-1.62]:[1.62,2.95]),-.70,.70,-.05,2.95),gatePosts=[-1,1].map(s=>boxHull(...(s<0?[-1.84,-1.58]:[1.58,1.84]),-.40,.40,2.95,5.65)),gateTop=[boxHull(-2.3,2.3,-.40,.40,5.5,6.15)];
const crossbeams=[-1,1].map(s=>boxHull(-2.42,2.42,s*.47-.13,s*.47+.13,3.20,3.42));
const box=(w,d,h,x=0,z=0)=>boxHull(x-w/2,x+w/2,z-d/2,z+d/2,0,h);
const trunkOf=pts=>limb(pts,8);

// id: [이름, model, [너비,깊이,높이], 재질, 충돌, 그 밖]
export const rows={
  'act2-knot':['혼매듭','knot',[1.7,.6,1.5],'wood',[tieStake,tieStone,boxHull(-.72,.34,-.06,.07,.42,1.14)],{search:'혼매듭 매듭 무명줄 붉은 실'}],
  'act2-knot-loose':['거둔 혼매듭','knot-loose',[1.7,.6,1.5],'wood',[tieStake,tieStone],{search:'혼매듭 거둔 줄'}],
  'act2-outer-gate':['무너진 외문','outer-gate',[6.2,1.2,4.2],'stone',[boxHull(-3.05,-1.40,-.43,.43,-.05,2.3,{top:[.10,0]}),boxHull(1.40,2.25,-.43,.43,-.05,1.95),boxHull(2.25,3.10,-.43,.43,-.05,.95),roundHull(-1.15,0,[[.20,-.05],[.18,3.15]]),roundHull(1.18,0,[[.20,-.05],[.19,1.95]]),bar([-1.62,3.12,0],[1.86,2.13,.05],.30,.30),bar([-2.05,3.80,0],[1.95,2.70,0],1.9,.50),boxHull(-1.02,-.94,-.02,.92,.12,2.2)],{piers:[[-2.2,0,.85,.45],[2.2,0,.85,.45]],landmark:true,search:'외문 문루 폐문'}],
  'act2-loop-rock':['되돌아오는 바위','loop-rock',[5.4,2.9,3.6],'rock',[stone([1.05,1.02,.05],[1.40,1.15,1.20],[.3,0,.06]),(()=>{const r=turner(-.10,.05,.56);return clean([[-.50,.80],[0,.98],[.48,.84]].map(([y,k])=>[[-1,-.8],[-.4,-1],[.5,-1],[1,-.75],[1,.6],[.4,.98],[-.5,.95],[-1,.6]].map(([x,z])=>add([-.42,2.38,-.08],r([x*2.15*k,y,z*1.02*k])))));})(),stone([-1.72,.42,.35],[.90,.70,.78],[1.1,0,-.1]),stone([2.55,.32,.72],[.58,.44,.52])],{support:true,landmark:true,search:'돌림진 바위'}],
  'act2-loop-pine':['굽은 마른 소나무','loop-pine',[.9,.9,7.1],'wood',[limb([[0,-.1,0,.40],[.16,.9,.03,.27],[.62,1.75,.06,.25],[1.42,2.35,0,.23],[2.18,2.95,-.1,.21]]),limb([[2.18,2.95,-.1,.21],[2.42,3.85,-.12,.18],[2.02,4.75,-.02,.15],[1.22,5.45,.1,.11],[.52,6.15,.1,.08]]),limb([[1.40,2.33,0,.13],[2.1,2.0,.45,.10],[2.95,2.12,.80,.07]]),limb([[2.25,3.05,-.1,.13],[3.0,3.35,-.45,.09],[3.72,3.3,-.55,.06]])],{landmark:true,search:'고사목 돌림진'}],
  'act2-loop-cart':['바퀴 빠진 수레','loop-cart',[2.0,2.3,1.3],'wood',[bar([.10,1.13,-1.02],[.0,.62,1.02],1.34,.42),boxHull(-1.02,-.80,-.68,.56,0,1.26),bar([0,.62,1.02],[-.02,.16,2.25],1.10,.12),box(1.0,.6,.42,1.15,.25)],{search:'수레 돌림진'}],
  'act2-signstone':['길표','signstone',[.95,.60,1.65],'stone',[boxHull(-.42,.44,-.20,.20,-.05,1.62,{top:[.10,.05]})],{search:'길표 돌림진 표석'}],
  'act2-straw-shoe':['아이 짚신','straw-shoe',[.12,.20,.05],null,null,{search:'짚신'}],
  'act2-mist-post':['안개 길목 기둥','mist-post',[.36,.36,2.3],'wood',[roundHull(0,0,[[.09,-.05],[.075,2.3]],6)],{search:'안개 말뚝 무명'}],
  'act2-counterweight':['균형추','counterweight',[1.4,1.3,2.4],'stone',[stone([0,.92,0],[.86,.88,.80],[.4,.1,.05]),roundHull(.01,0,[[.10,1.75],[.05,6.4]],6)],{search:'균형추 추 매단 돌'}],
  'act2-hung-rock':['매달린 바위','hung-rock',[1.6,1.3,2.4],'stone',[stone([0,.86,0],[.95,.84,.86],[1.1,.12,-.10]),roundHull(.02,0,[[.10,1.75],[.06,6.4]],6)],{search:'매단 바위 사슬'}],
  'act2-hung-rock-high':['높이 매달린 바위','hung-rock-high',[1.6,1.3,19],'stone',[stone([0,5.46,0],[.95,.84,.86],[1.1,.12,-.10])],{search:'매단 바위 사슬 높은'}],
  'act2-sluice-gate-closed':['닫힌 수문','sluice-gate-closed',[6.0,1.5,6.1],'wood',[gateCheek(-1),gateCheek(1),...gatePosts,...gateTop,...crossbeams,boxHull(-1.70,1.70,-.20,.20,-.05,3.12)],{landmark:true,search:'수문'}],
  'act2-sluice-gate-open':['열린 수문','sluice-gate-open',[6.0,1.5,6.1],'wood',[gateCheek(-1),gateCheek(1),...gatePosts,...gateTop,...crossbeams,boxHull(-1.70,1.70,-.20,.20,2.55,5.62)],{piers:[[-2.3,0,.66,.72],[2.3,0,.66,.72]],landmark:true,search:'수문'}],
  'act2-sluice-wheel':['수문 손바퀴','sluice-wheel',[2.0,1.4,1.95],'wood',[boxHull(-.98,.98,-.72,.50,-.05,.20),boxHull(-.66,.76,-.70,-.12,.20,.95),boxHull(-.46,.46,-.12,.12,.20,1.75),boxHull(-.76,.76,.22,.40,.42,1.94,{top:[.30,0]})],{search:'손바퀴 수문'}],
  'act2-broken-handle':['부러진 손잡이','broken-handle',[1.1,1.1,1.0],'stone',[boxHull(-.46,.46,-.54,-.12,-.05,1.0)],{search:'손잡이 수문'}],
  'act2-house-a':['돌너와집 · 낮은 집','house-a',[4.6,3.0,3.1],'stone',[boxHull(-2.18,2.18,-1.52,1.55,-.05,2.0),clean([[2.0,1.45],[2.95,.10]].map(([y,z])=>[[-2.35,y,-z],[2.35,y,-z],[2.35,y,z],[-2.35,y,z]])),...roof(-2.48,2.48,3.08,1.92,1.90,1.74),boxHull(.92,2.12,1.55,2.06,0,.45),roundHull(-1.72,1.87,[[.17,0],[.28,.36],[.20,.66]])],{lit:true,building:true,search:'민가 등잔'}],
  'act2-house-b':['너와집 · 툇마루 집','house-b',[4.0,4.0,3.2],'stone',[boxHull(-1.96,1.96,-1.55,1.18,-.05,2.05),clean([[2.05,1.0],[2.80,.10]].map(([y,z])=>[[-1.96,y,-z],[1.96,y,-z],[1.96,y,z],[-1.96,y,z]])),...roof(-2.07,2.07,3.08,1.84,2.52,1.76),...[-1.73,1.70].map(x=>roundHull(x,2.20,[[.10,-.05],[.09,1.85]],6)),boxHull(-1.64,.36,1.20,1.92,0,.43),roundHull(1.42,1.5,[[.14,0],[.23,.30],[.17,.55]])],{lit:true,building:true,search:'민가 등잔'}],
  'act2-house-c':['돌너와집 · 두 층 집','house-c',[3.6,3.0,4.7],'stone',[boxHull(-1.80,1.80,-1.50,1.50,-.05,2.0),boxHull(-1.66,1.66,-1.32,1.68,2.0,3.72),clean([[3.72,1.35],[4.45,.10]].map(([y,z])=>[[-1.60,y,.16-z],[1.60,y,.16-z],[1.60,y,.16+z],[-1.60,y,.16+z]])),...roof(-1.88,1.88,4.60,3.66,1.98,1.72).map(h=>h.map(ring=>ring.map(([x,y,z])=>[x,y,r3(z+.16)])))],{lit:true,building:true,search:'민가 등잔'}],
  'act2-granary':['곳간','granary',[3.1,2.4,3.0],'wood',[boxHull(-1.46,1.46,-1.10,1.10,-.05,2.10),...roof(-1.64,1.64,2.88,2.08,1.42,1.38),box(.7,.36,.34,0,1.37)],{building:true,search:'곳간 창고'}],
  'act2-lantern-post':['갈림길 등롱','lantern-post',[.36,.36,2.35],'wood',[roundHull(0,0,[[.09,-.05],[.075,2.32]],6)],{practical:true,search:'등롱 등잔 조명'}],
  'act2-well':['돌우물','well',[2.2,1.9,1.9],'stone',[roundHull(0,0,[[.90,-.05],[.88,.72]],10),...[-1,1].map(s=>roundHull(s,0,[[.08,-.05],[.075,1.78]],6)),bar([-1.14,1.68,0],[1.18,1.68,0],.14,.14)],{search:'우물 두레박'}],
  'act2-drying-rack':['시래기 걸대','drying-rack',[2.3,.8,1.7],'wood',[boxHull(-1.12,1.12,-.24,.24,0,1.02),boxHull(-1.12,1.12,-.08,.08,1.02,1.70)],{search:'건조대 시래기'}],
  'act2-jars':['장독대','jars',[2.5,1.4,1.1],'stone',[boxHull(-1.28,1.28,-.62,.70,-.05,.13),...[[-.72,-.22,.92,1],[.02,-.26,1.02,.95],[.74,-.20,.84,1],[-.34,.26,.54,1],[.38,.24,.60,1.08],[.86,.33,.40,1],[-.86,.32,.34,1.2]].map(([x,z,h,f])=>roundHull(x,z,[[h*.24*f,.12],[h*.43*f,.12+h*.55],[h*.28*f,.12+h*1.06]]))],{search:'장독 항아리'}],
  'act2-door-shut':['닫힌 돌문','door-shut',[2.4,.9,2.4],'stone',[boxHull(-1.16,1.16,-.28,.24,-.05,2.40)],{search:'문 살문'}],
  'act2-pavilion':['운상정','pavilion',[5.3,5.3,6.1],'wood',[roundHull(0,0,[[2.58,-.05],[2.58,.29]],6),boxHull(-.62,.62,2.58,3.09,-.05,.20),roundHull(0,0,[[1.98,.30],[1.98,.88]],6),boxHull(-.46,.46,1.70,2.25,.28,.60),...range(6,i=>{const a=i/6*TAU;return roundHull(Math.cos(a)*2.02,Math.sin(a)*2.02,[[.14,.28],[.11,3.0]],6);}),
    ...[0,2,3,4,5].map(i=>{const p=k=>[Math.cos(k/6*TAU)*2.05,1.12,Math.sin(k/6*TAU)*2.05];return bar(p(i),p(i+1),.16,.52);}),roundHull(0,0,[[3.45,2.92],[3.50,3.12],[1.75,4.05],[.24,5.20]],12)],{piers:range(6,i=>{const a=i/6*TAU;return [Math.cos(a)*2.02,Math.sin(a)*2.02,.3,.3];}),support:true,building:true,search:'정자 육모정 기와 운상정'}],
  'act2-cherry':['운상정 산벚나무','cherry-tree',[1.3,1.3,5.6],'wood',[limb([[0,-.1,0,.34],[.16,.75,.04,.26],[.42,1.35,.08,.24],[.62,1.85,.06,.22]]),limb([[.58,1.75,.06,.19],[1.25,2.45,.25,.15],[2.05,3.05,.35,.11]],5),limb([[.50,1.60,.10,.16],[-.25,2.35,.55,.13],[-1.10,2.90,.80,.09]],5)],{search:'산벚 벚꽃 꽃나무'}],
  'act2-maple':['새잎 단풍나무','maple-tree',[.9,.9,4.3],'wood',[limb([[0,-.1,0,.25],[-.12,.70,.06,.18],[-.02,1.30,.02,.16],[.22,1.90,-.05,.14],[.16,2.55,.02,.11]])],{search:'단풍 새잎'}],
  'act2-azalea':['철쭉','azalea',[1.3,1.2,.9],null,null,{search:'철쭉 진달래 꽃'}],
  'act2-asters':['구절초','asters',[1.1,.9,.4],null,null,{search:'구절초 들꽃'}],
  'act2-irises':['붓꽃','irises',[.9,.8,.5],null,null,{search:'붓꽃 들꽃'}],
  'act2-lilies':['수련','lilies',[2.0,1.5,.12],null,null,{search:'수련 연못 연잎'}],
  'act2-cliff-pine-a':['벼랑 소나무 · 기운 것','cliff-pine-a',[1.0,.8,2.4],'wood',[limb([[0,-.1,0,.19],[.28,.62,.04,.16],[.78,.98,.02,.14],[1.18,1.42,-.06,.12],[1.30,2.30,.02,.08]])],{search:'소나무 벼랑 운상정'}],
  'act2-cliff-pine-b':['벼랑 소나무 · 선 것','cliff-pine-b',[.8,.8,3.1],'wood',[limb([[0,-.1,0,.20],[-.20,.75,.05,.17],[-.10,1.35,.02,.15],[.18,1.90,-.03,.13],[-.04,3.0,.04,.08]])],{search:'소나무 벼랑 운상정'}],
  'act2-rainbow-bridge':['홍예다리','rainbow-bridge',[8.9,2.3,5.4],'stone',[boxHull(-4.4,-2.8,-1,1,-6,-1.72),boxHull(2.8,4.4,-1,1,-6,-.98),boxHull(-2.8,2.8,-1,1,-2.1,-1.46)],{search:'홍예 무지개 돌다리 운상정'}],
  'act2-cairn':['돌탑','cairn',[1.0,.9,1.7],'rock',[roundHull(0,0,[[.46,-.05],[.36,.62],[.20,1.15],[.06,1.62]],8)],{search:'돌탑 소원 운상정'}],
  'act2-cloud-pine':['운해의 소나무','cloud-pine',[4.0,2.5,8.9],'wood',[stone([.55,.18,.10],[1.70,1.0,1.25],[.3,.05,-.10]),stone([-1.25,.02,-.25],[1.10,.78,1.0],[1.2,0,.10]),limb([[-.40,.75,.06,.46],[-.22,1.55,.12,.42],[.42,2.20,.12,.40],[1.22,2.72,-.05,.37],[1.70,3.45,-.18,.34]]),limb([[1.70,3.45,-.18,.34],[1.52,4.30,-.10,.30],[.82,4.95,.08,.26],[.05,5.55,.18,.22],[-.18,6.35,.08,.18],[.22,7.05,-.08,.14]]),limb([[1.55,3.25,-.12,.23],[2.35,3.10,.28,.19],[3.20,3.42,.42,.15],[3.95,3.28,.78,.11]]),limb([[1.46,4.42,-.05,.19],[.70,4.30,.78,.15],[-.25,4.55,1.22,.11]])],{landmark:true,search:'소나무 노송 운상정'}],
  'act2-slab-bridge':['외나무 돌다리','slab-bridge',[10.8,1.3,5],null,null,{search:'돌다리 석판'}],
  'act2-baduk':['바둑판','baduk',[.6,.55,.28],'wood',[boxHull(-.23,.23,-.24,.24,0,.26)],{search:'바둑'}],
  'act2-pond-stone-a':['못가 너럭돌','pond-stone-a',[1.6,1.1,.3],'rock',[stone([0,.05,0],[.90,.24,.60],[.2,.03,.02])],{support:true,search:'못 연못 돌'}],
  'act2-pond-stone-b':['못가 선돌','pond-stone-b',[1.0,.8,1.1],'rock',[stone([0,.36,0],[.40,.64,.33],[.5,.05,.12]),stone([.42,.05,.20],[.34,.22,.28])],{support:true,search:'못 연못 돌'}],
  'act2-pond-stone-c':['못가 잔돌','pond-stone-c',[1.8,.9,.3],'rock',[stone([-.55,.02,0],[.38,.19,.31]),stone([.05,.04,.12],[.33,.23,.29]),stone([.58,0,-.04],[.36,.16,.29])],{support:true,search:'못 연못 돌'}],
  'act2-axle':['인양틀의 축','axle',[2.5,.8,.6],'wood',[bar([-1.25,.36,0],[1.25,.36,0],.42,.42)],{search:'축 인양틀'}],
  'act2-anvil':['모루','anvil',[1.0,1.2,.8],'metal',[roundHull(0,0,[[.31,-.05],[.27,.74]],8),boxHull(-.47,.37,.55,.88,0,.30)],{search:'모루 작업장'}],
  'act2-tools':['연장 걸침대','tools',[1.9,.7,.4],'wood',[boxHull(-.88,.88,-.25,.22,0,.36)],{search:'연장 망치 작업장'}],
  'act2-prop-post':['버팀 기둥','prop-post',[.9,.4,3.0],'wood',[roundHull(0,0,[[.18,-.05],[.16,2.82]],8),boxHull(-.74,.74,-.15,.15,2.82,3.0)],{search:'동발 갱목 버팀목'}],
  'act2-offerings':['두고 온 것들','offerings',[1.6,1.0,.4],'stone',[boxHull(-.78,.78,-.48,.44,-.05,.15)],{practical:true,search:'제물 밥그릇 망치 놋그릇'}],
  'act2-old-plate':['금 간 철판','old-plate',[1.7,.8,1.15],'metal',[bar([0,.02,.05],[0,1.12,-.20],1.6,.10),boxHull(-.62,.62,-.52,-.18,0,.40)],{search:'철판 봉인'}],
  'act2-tavern-ruin':['주막 터','tavern-ruin',[6.0,3.6,.7],'stone',[boxHull(1.22,2.50,-1.05,-.05,-.05,.52,{top:[.15,.10]}),stone([-1.30,.20,-.42],[.44,.32,.34],[.7,0,0])],{piers:[[1.86,-.55,.62,.48],[-1.30,-.42,.40,.32]],landmark:true,search:'주막 터 폐허'}],
  // Off the road: quiet.mjs.
  'act2-hideaway':['숨어 살던 자리','hideaway',[3.2,1.6,.5],'wood',[roundHull(1.28,-.42,[[.17,-.02],[.20,.26],[.14,.46]],8),roundHull(.92,.12,[[.44,-.03],[.40,.12]],9)],{search:'짚자리 불자리 피난'}],
  'act2-tally':['바퀴를 세던 돌탑들','tally',[3.3,1.1,.5],'rock',[[-1.35,.10,.20],[-.72,-.22,.23],[-.05,.02,.19],[.55,-.28,.24],[1.18,-.04,.18]].map(([x,z,k])=>roundHull(x,z,[[k*1.05,-.05],[k*.8,k],[k*.4,k*2.1]],7)),{search:'작은 돌탑 무명'}],
  'act2-tally-one':['바퀴를 세던 돌탑','tally-one',[.5,.45,.4],'rock',[roundHull(0,0,[[.21,-.05],[.16,.2],[.08,.36]],7)],{search:'작은 돌탑 무명'}],
  'act2-small-buddhas':['작은 부처들','small-buddhas',[2.7,.7,.8],'stone',[boxHull(-1.32,1.30,-.34,.30,-.05,.62,{top:[.12,.10]})],{search:'부처 석불 작은'}],
  'act2-small-buddhas-rough':['깎다 만 부처들','small-buddhas-rough',[2.6,.7,.7],'stone',[boxHull(-1.26,1.44,-.28,.26,-.05,.60,{top:[.10,.08]})],{search:'부처 석불 미완'}],
  'act2-set-table':['넷이 앉던 상','set-table',[1.1,.85,.3],'wood',[boxHull(-.53,.53,-.40,.40,0,.31)],{search:'소반 상 밥그릇 빈집'}],
  'act2-sent-lamp':['흘려보낸 등잔','sent-lamp',[.34,.20,.13],null,null,{practical:true,search:'등잔 물 유등'}],
  'act2-sent-lamp-out':['흘려보낸 등잔 (꺼짐)','sent-lamp-out',[.34,.20,.09],null,null,{search:'등잔 물 유등'}],
  'act2-failed-pins':['부러진 고정쇠들','failed-pins',[1.9,.6,.1],null,null,{search:'고정쇠 핀 석공'}],
  'act2-bell-rack':['혀를 뺀 종들','bell-rack-mute',[2.1,.65,1.46],'wood',[boxHull(-1.02,1.02,-.12,.24,-.05,.24),boxHull(-.86,.86,-.08,.08,.86,1.40),...[-1,1].map(s=>roundHull(s*.92,0,[[.06,-.05],[.05,1.46]],6))],{search:'작은 종 추 석종'}],
  'act2-bell-rack-tongued':['작은 종들','bell-rack-tongued',[2.1,.65,1.46],'wood',[boxHull(-1.02,1.02,-.12,.24,-.05,.24),boxHull(-.86,.86,-.08,.08,.86,1.40),...[-1,1].map(s=>roundHull(s*.92,0,[[.06,-.05],[.05,1.46]],6))],{search:'작은 종 추 석종'}],
  ...Object.fromEntries([['act2-thick-tree','굵은 나무'],['act2-thick-tree-arrow','굵은 나무 · 깃']].map(([id,name])=>[id,[name,id.slice(5),[2.6,2.6,14],'wood',[trunkOf([[0,-.1,0,1.30],[0,.5,0,1.12],[.04,1.2,0,.98],[-.05,2.8,-.08,.98],[-.08,3.5,-.08,.92]]),
    trunkOf([[-.05,3.2,-.05,.62],[-.85,4.5,.35,.50],[-1.95,5.5,.30,.41],[-2.75,6.9,.85,.33],[-4.05,7.9,.75,.24]]),trunkOf([[0,3.3,-.05,.64],[.45,4.8,-.30,.54],[.25,6.4,-.05,.45],[.95,7.9,-.35,.36],[.70,9.5,0,.27]]),trunkOf([[.10,3.1,.05,.58],[1.25,4.3,.55,.46],[2.45,5.0,.45,.38],[3.45,6.3,.95,.29],[4.75,6.9,.70,.20]]),trunkOf([[-.05,3.2,-.20,.54],[-.40,4.7,-1.25,.42],[-.15,6.1,-2.05,.33],[-.95,7.6,-2.85,.24]]),trunkOf([[.05,3.3,.20,.42],[.35,4.9,1.35,.33],[.05,6.4,2.10,.24]])],{landmark:true,search:'고목 느티 주막 터'}]])),
  'act2-willow-old':['나루의 버드나무','willow-old',[1.9,1.9,7.2],'wood',[trunkOf([[0,-.1,0,.84],[.05,.6,0,.68],[.10,1.4,.03,.62],[-.08,2.5,.02,.60]]),trunkOf([[-.10,2.2,0,.42],[-.85,3.2,.25,.33],[-1.85,4.2,.20,.25],[-2.75,5.0,.60,.16]]),trunkOf([[-.05,2.3,.02,.44],[.25,3.5,-.20,.35],[.05,4.8,.10,.27],[.70,5.9,-.10,.18]]),trunkOf([[.05,2.1,.05,.38],[1.05,2.9,.45,.29],[2.15,3.7,.50,.22],[3.0,4.7,.95,.14]])],{landmark:true,search:'버드나무 능수버들 나루'}],
};
// House windows and lamps burn at full strength; the dark twins have none.
for(const k of ['a','b','c'])rows['act2-house-'+k+'-dark']=[rows['act2-house-'+k][0]+' (불 꺼짐)','house-'+k+'-dark',...rows['act2-house-'+k].slice(2,5),{building:true,search:'민가 빈집'}];
for(const k of ['a','b','c'])rows['act2-house-'+k+'-cold']=[rows['act2-house-'+k][0]+' (찬 불)','house-'+k+'-cold',...rows['act2-house-'+k].slice(2,5),{building:true,lit:true,search:'민가 혼불'}];
// ---------------------------------------------------------------- 3막 · 읍성
const town={building:true,search:'읍성 기와'},yes={support:true},raise=(hulls,y)=>hulls.map(h=>h.map(ring=>ring.map(([a,b,c])=>[a,r3(b+y),c]))),tools={boxHull,roundHull,bar};
const gauge=n=>{const h=halls[n],W=(Array.isArray(h.w)?h.w.reduce((a,b)=>a+b,0):h.w*h.bays.length)+1.24;return [r3(W),r3(h.depth+1.24),r3((h.base??.42)+(h.sill??.42)+(h.H??2.55)+(h.rise??1.55)+.5)];};
const housed=(id,name,n,more={})=>['act3-'+id,[name,id,gauge(n),'wood',hallHulls(halls[n],tools),{...town,...yes,...more}]];
Object.assign(rows,Object.fromEntries([
  housed('tile-house','기와집 · 세 칸','tile-house',{lit:true}),housed('tile-house-b','기와집 · 네 칸','tile-house-b',{lit:true}),housed('shop','가겟집','shop'),housed('storehouse','관창','storehouse'),
  housed('office','동헌','office',{lit:true,landmark:true}),housed('shrine-hall','사당','shrine-hall'),housed('watch-room','수직방','watch-room',{lit:true}),housed('airing-hall','누각 · 트인 대청','airing-hall',{landmark:true}),
  housed('row-shops','시전 행랑','row-shops'),housed('row-rooms','행랑','row-rooms',{lit:true}),housed('cloister','회랑','cloister'),housed('inner-gate','내삼문','inner-gate',{landmark:true}),housed('great-hall','객사 정전','great-hall',{lit:true,landmark:true}),
]));
// A dark house is one nobody has mended; a cold one is kept by something else. Each has its own roof, so its own file.
for(const [id,name] of [['tile-house','기와집 · 세 칸'],['tile-house-b','기와집 · 네 칸'],['office','동헌'],['watch-room','수직방'],['row-rooms','행랑'],['great-hall','객사 정전']])for(const [k,file,word,lit] of [['dark','old','불 꺼짐 · 묵은 지붕',false],['cold','chill','찬 불',true]])rows[`act3-${id}-${k}`]=[`${name} (${word})`,`${id}-${file}`,...rows['act3-'+id].slice(2,5),{...town,...yes,...(lit?{lit}:{})}];
// 3막의 다른 집들: names of houses.mjs. Roofs that reach past the plain slope get their own planes.
{const slab=(x0,x1,z0,y0,z1,y1,t=.24)=>clean([[[x0,y0-t/2,z0],[x1,y0-t/2,z0],[x1,y1-t/2,z1],[x0,y1-t/2,z1]],[[x0,y0+t/2,z0],[x1,y0+t/2,z0],[x1,y1+t/2,z1],[x0,y1+t/2,z1]]]),turnHull=h=>h.map(ring=>ring.map(([x,y,z])=>[r3(-z+wingAt[0]),y,r3(x+wingAt[1])]));
  const straw=(id,name,n,more)=>{const [key,row]=housed(id,name,n,more);row[2][2]=r3(row[2][2]+.25);row[4]=row[4].map((h,i)=>i<row[4].length-2?h:h.map(ring=>ring.map(([x,y,z])=>[x,r3(y+.26),z])));rows[key]=row;};
  Object.assign(rows,Object.fromEntries([housed('step-shop','겹처마 가겟집','step-shop',{search:'읍성 기와 가게 층지붕'}),housed('board-shed','너와 헛간','board-shed',{search:'읍성 너와 헛간'}),housed('slate-shed','돌기와 광','slate-shed',{search:'읍성 돌기와 광 창고'}),housed('cloister-old','회랑 (묵은 지붕)','cloister')]));
  // The vent that rides on the ridge of the storehouse.
  {const n=halls.storehouse,E=n.base+n.sill+n.H+.1;rows['act3-storehouse'][4].push(boxHull(-2.3,2.3,-.62,.62,E+n.rise-.5,E+n.rise+.75));rows['act3-storehouse'][2][2]=6.4;}
  {const n=halls['step-shop'],X=n.w*1.5,Z=n.depth/2,E=n.base+n.sill+n.H+.1-.34;rows['act3-step-shop'][4].push(slab(-X-.6,X-.9,Z+1.9,E-.42,Z+.02,E+.06,.16));}
  straw('straw-house','초가 · 세 칸','straw-house',{lit:true,search:'읍성 초가 이엉'});straw('straw-house-old','초가 · 썩은 이엉','straw-house',{search:'읍성 초가 빈집'});straw('straw-house-b','초가 · 두 칸','straw-house-b',{lit:true,search:'읍성 초가 이엉'});
  const n=halls['bent-house'],main=hallHulls(n,tools),side=hallHulls(wing,tools).map(turnHull),W=r3(bent.W+bent.cx+1.55),D=r3(2.2+bent.Zend-.35),lit={...town,...yes};
  for(const [k,word,l] of [['',' · ㄱ자',{lit:true}],['-dark',' · ㄱ자 (불 꺼짐)',{}]])rows['act3-bent-house'+k]=['기와집'+word,'bent-house'+(k?'-old':''),[r3(9),r3(9),4.9],'wood',[...main,...side],{...lit,...l,search:'읍성 기와 ㄱ자 꺾인 집'}];void W;void D;
  const f=halls['fallen-house'],fx=f.w*1.5,fz=f.depth/2,F=f.base+f.sill,top=F+f.H,all=hallHulls(f,tools).slice(0,-2);rows['act3-fallen-house']=['무너진 기와집','fallen-house',[r3(fx*2+1.24),r3(f.depth+1.24),5],'wood',[...all,...[1,-1].map(s=>slab(-fx-.95,.35,s*(fz+.95),top+.1,0,top+1.4)),slab(.9,3.2,.6,F+.1,-1.35,F+1.5,.2)],{...town,...yes,search:'읍성 폐가 무너진 집'}];
  const l=leanSize;for(const [id,name] of [['lean-to','기댄 헛간 · 굴피'],['lean-to-b','기댄 헛간 · 암키와']])rows['act3-'+id]=[name,id,[r3(l.W*2),r3(l.D*2),2.7],'wood',[...[-1,1].map(s=>roundHull(s*(l.W-.28),l.D-.37,[[.08,-.05],[.07,l.eave-.1]],6)),slab(-l.W,l.W,l.D,l.eave,-l.D,l.top,.16)],{building:true,search:'읍성 부섭지붕 기댄 헛간',piers:[-1,1].map(s=>[s*(l.W-.28),l.D-.37,.2,.2])}];}
void covers;
{const low=archiveLow,W=low.w*3+1.24,D=low.depth+1.24,row=[ [r3(W),r3(D),9],'wood',[...hallHulls(low,tools),...raise(hallHulls(archiveHigh,tools).slice(1),archiveUp)]];
  rows['act3-archive']=['문서고','archive',...row,{...town,...yes,lit:true,landmark:true,search:'문서고 읍성'}];rows['act3-archive-dark']=['문서고 (불 꺼짐 · 묵은 지붕)','archive-old',...row,{...town,...yes,landmark:true,search:'문서고 읍성'}];}
rows['act3-workshop']=['불탄 공방','workshop',[9,5.6,5.3],'wood',[boxHull(-4.52,4.52,-2.82,2.82,-.12,.34),...[-3.9,-1.3,1.3,3.9].flatMap(x=>[2.2,-2.2].map(z=>roundHull(x,z,[[.13,.34],[.13,3.1]],6))),boxHull(-3.9,1.3,-2.3,-2.1,.34,3.1),boxHull(-4.0,-3.8,-2.2,2.2,.34,3.1),clean([[[-4.9,3.0,3.2],[0,3.0,3.2],[0,4.7,0],[-4.9,4.7,0]],[[-4.9,3.25,3.2],[0,3.25,3.2],[0,5.05,0],[-4.9,5.05,0]]]),clean([[[-4.9,3.0,-3.2],[0,3.0,-3.2],[0,4.7,0],[-4.9,4.7,0]],[[-4.9,3.25,-3.2],[0,3.25,-3.2],[0,5.05,0],[-4.9,5.05,0]]])],{...town,...yes,search:'공방 불탄 대장간'}];
const T=wallTop,merlons=[-1.5,1.5].map(c=>boxHull(c-1.16,c+1.16,1.10,1.60,T,T+1.28));
for(const id of ['town-wall','town-wall-b'])rows['act3-'+id]=[id==='town-wall'?'성벽':'성벽 · 다른 돌',id,[6,3.2,6],'stone',[boxHull(-3.02,3.02,-1.52,1.6,-.6,T),boxHull(-3,3,1.10,1.58,T,T+.42),...merlons],{...yes,landmark:true,search:'읍성 성벽 성가퀴'}];
rows['act3-town-wall-broken']=['무너진 성벽','town-wall-broken',[6,3.4,4.8],'stone',[boxHull(-3.02,-2.2,-1.5,1.6,-.6,T-.2),boxHull(-2.2,-1.3,-1.5,1.6,-.6,3.1),boxHull(-1.3,2.0,-1.5,1.6,-.6,1.45),boxHull(2.0,2.5,-1.5,1.6,-.6,2.6),boxHull(2.5,3,-1.5,1.6,-.6,T-.6)],{...yes,search:'읍성 성벽 무너진'}];
rows['act3-wall-stair']=['성벽 계단','wall-stair',[8.4,1.9,5],'stone',[boxHull(-4.2,-3.3,-.96,.96,-.4,T),clean([[[-3.3,-.4,-.96],[4.2,-.4,-.96],[4.2,-.4,.96],[-3.3,-.4,.96]],[[-3.3,T,-.96],[4.2,.06,-.96],[4.2,.06,.96],[-3.3,T,.96]]])],{...yes,search:'읍성 성벽 계단'}];
{const {half:A,wide:W,deep:D,deck:H,step}=arch,rail=(X,Z,F)=>[[-X,X,Z-.05,Z+.05],[-X,-1.4,-Z-.05,-Z+.05],[1.4,X,-Z-.05,-Z+.05]].map(b=>boxHull(...b,F,F+.85));
  rows['act3-town-gate']=['진서문','town-gate',[14.4,8.8,17],'stone',[...[-1,1].map(s=>boxHull(...(s<0?[-W,-A]:[A,W]),-D,D,-1.2,H)),...[-1,1].map(s=>boxHull(...(s<0?[-A,-1.35]:[1.35,A]),-D,D,3.75,H)),boxHull(-1.35,1.35,-D,D,4.62,H),
    ...[-1,1].map(s=>clean([[[W,-1.46,T-.1],[W+step,-1.46,T-.1],[W+step,.98,T-.1],[W,.98,T-.1]],[[W,-1.46,H],[W+step,-1.46,T+.02],[W+step,.98,T+.02],[W,.98,H]]].map(r=>s>0?r.map(([x,z,y])=>[x,y,z]):r.map(([x,z,y])=>[-x,y,z]).reverse()))),
    boxHull(-W,W,D-.46,D,H,H+1.32),boxHull(-W,W,-D,-D+.46,H,H+.76),...raise(hallHulls(gateLow,tools),H-.02),...raise(hallHulls(gateHigh,tools).slice(1),H-.02+gateUp),...rail(5.4,2.3,H+.14)],{...yes,landmark:true,building:true,lit:true,piers:[[-4.7,0,2.5,4.4],[4.7,0,2.5,4.4]],search:'읍성 성문 문루 홍예'}];
  const turnedBox=(a0,a1,r0,r1,y0,y1)=>{const P=(r,a)=>[r3(-Math.cos(a)*r),r3(ring.from+Math.sin(a)*r)],q=[P(r0,a0),P(r1,a0),P(r1,a1),P(r0,a1)].reverse();return [y0,y1].map(y=>q.map(([x,z])=>[x,y,z]));},n=5,Ro=ring.r+ring.thick/2,Ri=ring.r-ring.thick/2,at=i=>i/n*ring.to/180*Math.PI;
  rows['act3-barbican']=['옹성','barbican',[13,14,6],'stone',[...Array.from({length:n},(_,i)=>[turnedBox(at(i),at(i+1),Ri,Ro+.04,-ring.foot,T),turnedBox(at(i),at(i+1),Ro-.46,Ro+.02,T,T+1.25),turnedBox(at(i),at(i+1),Ri,Ri+.34,T,T+.6)]).flat(),turnedBox(at(n)-.045,at(n),Ri,Ro,T,T+1.25)],{...yes,landmark:true,piers:Array.from({length:6},(_,i)=>{const a=(i+.5)/6*ring.to/180*Math.PI;return [r3(-Math.cos(a)*ring.r),r3(ring.from+Math.sin(a)*ring.r),1.2,1.2];}),search:'읍성 옹성 성문'}];
  {const {half:X,from,to}=chi;rows['act3-bastion']=['치성','bastion',[6.3,5.6,6],'stone',[boxHull(-X,X,from,to,-1.7,T),boxHull(-X,X,to-.48,to-.02,T,T+1.25),...[-1,1].map(s=>boxHull(...(s<0?[-X,-X+.46]:[X-.46,X]),from,to,T,T+1.25))],{...yes,piers:[[0,4.2,3.1,2.7]],search:'읍성 치성 성벽'}];}
  {const {half:X,top}=donSize;rows['act3-hollow-tower']=['공심돈','hollow-tower',[5.4,5.4,12.6],'stone',[boxHull(-X-.08,X+.08,-X-.08,X+.08,-1.7,5.2),boxHull(-X+.1,X-.1,-X+.1,X-.1,5.2,top+.95),boxHull(-1.8,1.8,-1.6,1.6,top+.95,top+2.2),boxHull(-1.4,1.4,-1.0,1.0,top+2.2,top+3.5)],{building:true,landmark:true,search:'읍성 공심돈 망루'}];}
  rows['act3-town-wall-plain']=['성벽 · 성가퀴 없음','town-wall-plain',[6,3.2,4.8],'stone',[boxHull(-3.02,3.02,-1.52,1.6,-.6,T)],{...yes,search:'읍성 성벽'}];}
for(const [id,h,name] of [['revet',3.6,'석축'],['revet-low',1.9,'선창 석축']])rows['act3-'+id]=[name,id,[6,2,h],'stone',[boxHull(-3.02,3.02,-.9,.84,-.6,h)],{...yes,search:'석축 읍성'}];
// Walls of streets.mjs: body, cap; a stretch that fell can be stepped over, and shot over.
for(const [id,name] of [['yard-wall','기와 담장'],['yard-wall-b','암키와 토담 · 낮은 것'],['yard-wall-worn','기와 담장 · 기와 빠진 것'],['yard-wall-fallen','기와 담장 · 무너진 자리'],['mud-wall','이엉 토담'],['mud-wall-fallen','이엉 토담 · 무너진 자리'],['long-wall','긴 담장'],['long-wall-worn','긴 담장 · 기와 빠진 것'],['long-wall-mud','긴 이엉 토담'],['long-wall-fallen','긴 담장 · 무너진 자리']]){const {h,L=3,gap}=walls[id],X=L/2,cap=(a,b)=>clean([[[a,h,-.52],[b,h,-.52],[b,h,.52],[a,h,.52]],[[a,h+.42,-.10],[b,h+.42,-.10],[b,h+.42,.10],[a,h+.42,.10]]]),out=L>3?.05:.05,runs=gap?[[-X,gap[0]-gap[1]/2],[gap[0]+gap[1]/2,X]].filter(([a,b])=>b-a>.3):[[-X,X]];
  rows['act3-'+id]=[name,id,[L,1.1,r3(h+.6)],'stone',[...runs.flatMap(([a,b])=>[boxHull(a,b,-.24,.24,-.05,h),cap(a===-X?a-out:a,b===X?b+out:b)]),...(gap?[boxHull(gap[0]-gap[1]/2,gap[0]+gap[1]/2,-.24,.24,-.05,.42)]:[])],{search:'담장 읍성'+(/mud/.test(id)?' 토담 이엉':'')+(gap?' 무너진':'')}];}
for(const [k,name] of [['a','먼 집들 · 상인 동네'],['b','먼 집들 · 장인 동네'],['c','먼 집들 · 초가 동네'],['d','먼 집들 · 큰집']])rows['act3-quarter-'+k]=[name,'quarter-'+k,[31,25,5],null,null,{building:true,underfoot:true,lit:true,search:'먼 집 지붕 도심'}];
for(const [id,h,run,name] of [['flight',3.6,6.2,'월대 계단'],['flight-low',1.8,3.4,'낮은 돌계단']])rows['act3-'+id]=[name,id,[6.8,run,h],'stone',[clean([[[-3.1,-.6,-run/2],[3.1,-.6,-run/2],[3.1,-.6,run/2],[-3.1,-.6,run/2]],[[-3.1,h,-run/2],[3.1,h,-run/2],[3.1,.02,run/2],[-3.1,.02,run/2]]]),boxHull(-3.1,3.1,-run/2-1.4,-run/2,-.6,h)],{...yes,search:'계단 돌계단 읍성'}];
for(const [id,name] of [['paving','박석'],['paving-rise','박석 · 오르막']])rows['act3-'+id]=[name,id,[6,4,.1],null,null,{search:'박석 바닥',underfoot:true}];
rows['act3-tall-gate']=['솟을대문','tall-gate',[4.2,2.4,5.1],'wood',[boxHull(-1.60,-1.30,-.90,.90,0,3.4),boxHull(1.30,1.60,-.90,.90,0,3.4),boxHull(-1.6,1.6,-.75,.75,3.05,3.6),clean([[[-2.3,3.4,-1.6],[2.3,3.4,-1.6],[2.3,3.4,1.6],[-2.3,3.4,1.6]],[[-2.3,4.6,-.1],[2.3,4.6,-.1],[2.3,4.6,.1],[-2.3,4.6,.1]]])],{building:true,piers:[[-1.45,0,.2,.9],[1.45,0,.2,.9]],search:'대문 읍성'}];
const thing=(id,name,size,material,hulls,more={})=>{rows['act3-'+id]=[name,id,size,material,hulls,{search:'읍성 '+name,...more}];};
thing('load-cart','짐 실은 수레',[2,4.2,2],'wood',[boxHull(-.62,.62,-1.4,1.05,.60,1.80),boxHull(-.95,.95,-.80,.60,0,1.40)]);
thing('fallen-cart','엎어진 수레',[3.4,4.2,1.8],'wood',[boxHull(.10,.95,-1.4,1.05,0,1.45),boxHull(-1.45,-.40,-.95,1.1,0,.52)]);
thing('goods-a','짐더미',[2,1.4,1.6],'wood',[boxHull(-.85,1.05,-.58,.72,0,1.0,{top:[.25,.1]}),boxHull(-.35,.45,-.35,.4,1.0,1.5)],yes);thing('goods-b','짐 몇 덩이',[2,1.4,.6],'wood',[boxHull(-.9,1.05,-.6,.8,0,.52)],yes);
thing('tag-rack','명패 걸이',[2.3,.7,1.9],'wood',[boxHull(-1.1,1.1,-.06,.10,0,1.86)]);thing('spoons','숟가락 꾸러미',[1.7,.3,1.6],'wood',[boxHull(-.75,-.65,-.05,.05,0,1.5),boxHull(.65,.75,-.05,.05,0,1.5)]);
for(const [id,name] of [['bookshelf','책장'],['bookshelf-b','성긴 책장']])thing(id,name,[2,.55,2.15],'wood',[boxHull(-1,1,-.26,.28,0,2.15)]);thing('bookshelf-fallen','쓰러진 책장',[2.8,3,1.2],'wood',[clean([[[-1,0,-1.35],[1,0,-1.35],[1,0,.75],[-1,0,.75]],[[-1,1.2,-1.3],[1,1.2,-1.3],[1,.45,.72],[-1,.45,.72]]])]);
thing('airing-books','볕에 내놓은 책',[2.5,1.7,.1],null,null);thing('desk','서안과 등잔',[1.6,.6,.9],'wood',[boxHull(-.5,.5,-.18,.18,0,.40)],{practical:true});
thing('banner','봉문군의 옛 깃발',[1.4,.3,4.4],'wood',[roundHull(0,0,[[.06,-.1],[.04,4.2]],6)]);thing('banner-torn','찢긴 옛 깃발',[1.4,.3,4.4],'wood',[roundHull(0,0,[[.06,-.1],[.04,4.2]],6)]);
thing('barricade','거마',[2.9,1.5,1.4],'wood',[clean([[[-1.4,0,-.62],[1.4,0,-.62],[1.4,0,.62],[-1.4,0,.62]],[[-1.4,1.25,-.5],[1.4,1.25,-.5],[1.4,1.25,.5],[-1.4,1.25,.5]]])]);thing('brazier','화톳대',[.75,.75,1.5],'metal',[roundHull(0,0,[[.32,0],[.18,.5],[.36,1.0]],8)],{practical:true});thing('spear-rack','창 걸이',[2.5,.7,2.6],'wood',[boxHull(-.9,.9,-.08,.08,0,1.25)]);
thing('fallen-armour','빈 갑옷',[2,2.1,.4],null,null);thing('stone-man','문인석',[.8,.7,1.95],'stone',[roundHull(0,0,[[.35,0],[.33,1.35],[.20,1.9]],8)]);thing('tomb-table','상석',[1.6,.9,.55],'stone',[boxHull(-.78,.78,-.44,.44,0,.51)]);thing('tomb-post','망주석',[.55,.55,1.8],'stone',[roundHull(0,0,[[.26,0],[.15,.3],[.13,1.7]],8)]);
thing('stele','비석',[1.05,.7,1.95],'stone',[boxHull(-.52,.52,-.34,.34,0,.31),boxHull(-.31,.31,-.11,.11,.31,1.8)]);thing('stele-scratched','이름을 긁어낸 비석',[1.05,.7,1.95],'stone',[boxHull(-.52,.52,-.34,.34,0,.31),boxHull(-.31,.31,-.11,.11,.31,1.8)]);
thing('forge','화덕과 풀무',[3.4,1.3,1.8],'stone',[boxHull(-.9,.9,-.62,.6,0,.86),boxHull(-.78,.78,-.55,.12,.86,1.8),boxHull(1.0,2.05,-.38,.18,.1,.7)],{practical:true});thing('bell-mould','붓다 만 종틀',[2.9,2.9,2.1],'metal',[boxHull(-1.45,1.45,-1.45,1.45,-.1,.14),roundHull(0,0,[[1.05,.14],[.9,1.4],[.45,2.0]],10)],{landmark:true});
thing('sotdae-a','솟대',[.4,.8,4.7],'wood',[roundHull(0,0,[[.055,-.2],[.03,4.4]],6)]);thing('sotdae-b','솟대 · 낮은 것',[.4,.8,4.0],'wood',[roundHull(0,0,[[.055,-.2],[.03,3.7]],6)]);thing('sotdae-small','작은 솟대',[.3,.5,2.3],'wood',[roundHull(0,0,[[.04,-.2],[.02,2.1]],6)]);
thing('ferry','나루의 거룻배',[2.5,8.4,1.2],'wood',[boxHull(-1.0,1.0,-3.0,3.0,-.05,.17),boxHull(-1.25,-1.05,-3.1,3.1,0,.72),boxHull(1.05,1.25,-3.1,3.1,0,.72)],yes);
thing('crane','잠든 두루미',[.4,.9,1.45],null,null);thing('soban','한 사람의 밥상',[.5,.5,.3],null,null);thing('bowl-tree','그릇에서 자란 나무',[.6,.6,2.5],'wood',[roundHull(0,0,[[.27,0],[.05,.4],[.03,2.1]],6)]);thing('paper-lamp','종이 등롱',[.7,.4,2.1],'wood',[roundHull(0,0,[[.10,0],[.045,.2],[.04,2.0]],6)],{practical:true});
rows['act3-maple-red']=['늦가을 단풍','maple-red',...rows['act2-maple'].slice(2,5),{landmark:true,search:'단풍 가을'}];
rows['act3-plum-tree']=['뒤뜰의 백매','plum-tree',...rows['act2-cherry'].slice(2,5),{landmark:true,search:'매화 백매'}];
const hollow=new Set(['act2-hung-rock','act2-counterweight']);

{const {span:R,pier:P,rise:H,n,deep,thick}=vault,ring=(d,a)=>[Math.cos(a)*(R+d),P+Math.sin(a)*(H+d)];
  for(const broken of [false,true]){const hulls=[-1,1].map(s=>boxHull(s<0?-R-thick:R,s<0?-R:R+thick,-deep,deep,-.1,P));
    for(let i=0;i<n;i++){if(broken&&i>2&&i<9)continue;const a=i/n*Math.PI,b=(i+1)/n*Math.PI,f=[ring(0,a),ring(thick,a),ring(thick,b),ring(0,b)];hulls.push(clean([f.map(([x,y])=>[x,y,-deep]),f.map(([x,y])=>[x,y,deep])]));}
    rows['act3-ice-arch'+(broken?'-broken':'')]=[broken?'무너진 홍예':'석빙고 홍예','ice-arch'+(broken?'-broken':''),[2*(R+thick),deep*2,P+H+thick],'stone',hulls,{piers:[[-R-thick/2,0,1],[R+thick/2,0,1]],search:'석빙고 홍예 지하'}];}}
// What is under the town, and what is left after: rows of under.mjs.
thing('stake','박힌 진목',[.8,.8,1.85],'wood',[boxHull(-.18,.18,-.18,.18,0,1.84)]);
for(const [id,name,end] of [['flume','나무 홈통',3],['flume-broken','부러진 홈통',.5]])rows['act3-'+id]=[name,id,[6,1.9,3],'wood',[boxHull(-3,end,-.62,.62,-.08,.12),boxHull(-3,end,-.62,-.50,.12,.6),boxHull(-3,end,.50,.62,.12,.6),boxHull(-2.52,-2.28,-.9,.9,-2.4,-.08)],{support:true,search:'물받이 홈통 지하'}];
for(const [id,name,top] of [['pallet','매단 짐',.56],['pallet-bare','매단 빈 짐판',.05]])rows['act3-'+id]=[name,id,[3.2,2.8,9.5],'wood',[boxHull(-1.52,1.52,-1.36,1.36,-.2,.05),...(top>.1?[boxHull(-1.2,1.3,-1.05,-.3,.05,.6)]:[])],{support:true,search:'매단 짐 지하'}];
for(const [id,name] of [['burnt-house','탄 집'],['burnt-house-b','탄 집 · 다른 것']])rows['act3-'+id]=[name,id,[9.4,5,3],'wood',[boxHull(-4.0,-3.8,-1.95,-1.65,0,2.8),boxHull(1.25,1.45,-1.95,-1.65,0,2.8),boxHull(-3.95,1.4,-1.92,-1.68,2.6,2.85)],{search:'탄 집 폐허'}];
for(const [id,name] of [['tent','군막'],['tent-shut','닫힌 군막']])rows['act3-'+id]=[name,id,[4.4,5.4,2.7],'wood',[clean([[[-1.9,0,-2.5],[1.9,0,-2.5],[1.9,0,2.5],[-1.9,0,2.5]],[[-.12,2.45,-2.5],[.12,2.45,-2.5],[.12,2.45,2.5],[-.12,2.45,2.5]]])],{search:'군막 진영'}];
for(const [id,name,y] of [['deck-high','높이 매달린 하역판',3.3],['deck-down','내려앉은 하역판',0]])rows['act3-'+id]=[name,id,[10.6,3,18],'wood',[boxHull(-5.3,5.3,-1.5,1.5,y-.2,y+.04)],{support:true,search:'하역판 매단 다리 지하'}];
// 30장 · a bridge of boats, the red gate at its end, and a boat full of people.
{const {length:L,half:W,deck:H}=pontoon;thing('pontoon','배다리 배',[6.1,8.4,2.2],'wood',[boxHull(-L/2,L/2,-W,W,H-.2,H),boxHull(-1.2,1.2,-3.1,3.1,-.05,.72),...[-1,1].map(s=>boxHull(-L/2,L/2,s*(W-.05)-.05,s*(W-.05)+.05,H+.5,H+.78))],{support:true});}
thing('red-gate','홍살문',[4.8,.8,6.7],'wood',[...[-1,1].map(s=>roundHull(s*2.1,0,[[.2,-.3],[.14,5.6]],8)),boxHull(-2.34,2.34,-.08,.08,4.2,6.2)],{landmark:true});
thing('cleat','줄 말뚝',[1.7,.6,1.8],'wood',[boxHull(-.85,.85,-.16,.16,0,1.7)]);
// 29장 · the water gate with a hall on it, and the leaf that is a screen until it is a ramp.
{const {n,half:A,pitch:P,wide:W,deep:D,spring:R,top:T,deck:H,low}=sluice,at=range(n,i=>(i-(n-1)/2)*P),edges=[-W,...at.flatMap(x=>[x-A,x+A]),W];
  rows['act3-water-gate']=['화홍 수문','water-gate',[21.2,6.6,12],'stone',[boxHull(-W,W,-D,D+.9,-low,0),...range(edges.length/2,i=>boxHull(edges[i*2],edges[i*2+1],-D,D,0,H)),...at.flatMap(x=>[boxHull(x-A,x-A*.55,-D,D,R+(T-R)*.72,H),boxHull(x+A*.55,x+A,-D,D,R+(T-R)*.72,H),boxHull(x-A*.55,x+A*.55,-D,D,T,H)]),
    ...[-1,1].map(s=>boxHull(-W,W,s>0?D-.31:-D,s>0?D:-D+.31,H,H+.78)),...raise(hallHulls(sluiceHall,tools),H-.02)],{...yes,landmark:true,building:true,search:'읍성 수문 홍예 화홍문'}];}
{const {half:B,rise:h,run}=leaf;thing('leaf-up','세워 둔 수문짝',[4.6,.6,11],'wood',[boxHull(-B,B,-run/2-.12,-run/2+.2,h-.1,h+7.1)]);
  thing('leaf-down','내려앉은 수문짝',[4.6,6.2,3.8],'wood',[clean([[[-B,h-.4,-run/2],[B,h-.4,-run/2],[B,-.3,run/2],[-B,-.3,run/2]],[[-B,h,-run/2],[B,h,-run/2],[B,.03,run/2],[-B,.03,run/2]]]),boxHull(-B,B,-run/2-1.4,-run/2,h-.4,h)],{support:true});}
thing('mound','봉분',[3.4,3.4,1.5],'stone',[roundHull(0,0,[[1.7,0],[1.45,.75],[.6,1.42]],10)]);thing('mound-low','작은 봉분',[2.5,2.5,1.1],'stone',[roundHull(0,0,[[1.25,0],[1.05,.55],[.45,1.05]],10)]);

// 망해탑, hollow: rows of pagoda.mjs. The origin of a side is the middle of its storey, at the floor.
{const pg=(id,name,solid,hulls,o={},model='pg-'+id)=>rows['act4-pg-'+id]=[name,model,solid,'wood',hulls,{...yes,landmark:true,building:true,search:'망해탑 탑 안',...o}],{half:A,inner:I,H,wall:Y,eave:[E,Ey],top:[R,Ry],gaps,gate:[gw,gh]}=tier,
  quad=(z0,x0,y0,z1,x1,y1,t)=>clean([0,t].map(k=>[[-x0,y0-t+k,z0],[x0,y0-t+k,z0],[x1,y1-t+k,z1],[-x1,y1-t+k,z1]])),roof=quad(R,R,Ry,E,E,Ey+.2,.4),
  wall=(a,b,y0,y1)=>boxHull(a,b,A-.34,A+.34,y0,y1),floor=quad(I-.12,I+.02,0,A+.3,A+.34,0,.7),
  rail=(z,L,holes)=>{const out=[];let a=-L;for(const [u,v] of [...holes,[L,L]]){if(u-a>.6)out.push(boxHull(a,u,z-.08,z+.08,-.06,1.05));a=v;}return out;},posts=(lo,hi)=>range(11,i=>roundHull(-A+i*6,A,[[.5,lo],[.42,hi]],6)),size=[2*E,E,H];
  pg('side','탑 한 면 · 회랑',size,[floor,wall(-A,A,0,Y+.4),roof,...rail(I+.06,I,gaps)]);pg('wall','탑 한 면',size,[wall(-A,A,-.4,Y+.4),roof]);
  pg('gate','탑 한 면 · 큰 문',size,[wall(-A,-gw,-.4,Y+.4),wall(gw,A,-.4,Y+.4),wall(-gw,gw,gh,Y+.4),roof,...[-1,1].map(s=>boxHull(s*gw-.12,s*gw+.12,A-4.6,A,0,gh))]);
  pg('open','탑 한 면 · 트인 층',size,[floor,...posts(-.2,Y+.4),roof,...rail(I+.06,I,gaps),...rail(A-.1,A,[])]);
  pg('cap','탑 꼭대기 지붕',[56,56,26],[clean([[28,16.2],[1.6,25.2]].map(([r,y])=>[[-r,y,-r],[r,y,-r],[r,y,r],[-r,y,r]]))]);
  pg('post','심주',[5.2,5.2,H],[roundHull(0,0,[[heartPost.r*1.1,-.1],[heartPost.r*1.1,H+.02]],10)]);
  {const {half:w,run:l,rise:f}=stair,z=l/2;pg('stair','탑 안 계단',[4,l,f+1],[clean([[[-w,-.5,-z],[w,-.5,-z],[w,f-.5,z],[-w,f-.5,z]],[[-w,0,-z],[w,0,-z],[w,f,z],[-w,f,z]]])]);}
  pg('landing','탑 안 계단참',[4.4,4.4,.5],[boxHull(-landing.half,landing.half,-landing.half,landing.half,-.45,0)]);pg('boards','탑 안 마루',[10,10,.6],[boxHull(-boards.half,boards.half,-boards.half,boards.half,-.6,0)]);
  for(const [id,name,h] of [['stupa-a','부도',2.9],['stupa-b','작은 부도',2.4],['stupa-c','무너진 부도',1.5]])rows['act4-'+id]=[name,id,[1.7,1.7,h],'stone',[roundHull(0,0,[[.86,-.1],[.66,h*.75],[.3,h]],8)],{search:'부도 돌탑 망해탑'}];
  for(const [id,name,sz,solid,hulls] of [['wait-bed-a','깔린 이부자리',[2.4,2.2,.5],null,null],['wait-bed-b','붉은 이부자리',[2.4,2.2,.5],null,null],['wait-bed-c','개어 둔 이부자리',[2.4,2.2,.6],null,null],['wait-screen','가림막',[3.5,.5,1.9],'wood',[boxHull(-1.7,1.75,-.06,.36,0,1.85)]],['names-wall','이름 벽',[6,1.3,4.2],'wood',[boxHull(-2.85,2.85,-.14,.14,0,4.2)]],['names-wall-b','빈 데가 많은 이름 벽',[6,1.3,4.2],'wood',[boxHull(-2.85,2.85,-.14,.14,0,4.2)]],['slung-boat','매달린 배',[2.4,7,1.2],'wood',[boxHull(-1.1,1.1,-3.3,3.3,0,.8)]]])rows['act4-'+id]=[name,id,sz,solid,hulls,{search:name+' 망해탑'}];
  rows['act4-court-lamp']=['돌등','court-lamp',[1.6,1.6,4],'stone',[roundHull(0,0,[[.8,-.1],[.8,.4]],8),roundHull(0,0,[[.3,.4],[.3,2.2]],6),roundHull(0,0,[[.6,2.2],[.75,3.3],[.2,3.9]],8)],{search:'석등 돌등 망해탑'}];}

// 4막 · the coast: rows of strand.mjs.
{const four=(id,name,solid,material,hulls,o={},model=id)=>rows['act4-'+id]=[name,model,solid,material,hulls,{search:'바다 포구 갯가 '+name,...o}],{half:W,length:L}=wharf;
  const piles=[-2.5,0,2.5].flatMap(z=>[-1,1].map(s=>boxHull(s*(W-.12)-.12,s*(W-.12)+.12,z-.12,z+.12,-4.6,-.16)));
  {const {half:w,length:l,legs}=gangway,deck=[boxHull(-w,w,-l/2-.01,l/2+.01,-.35,0),...[-1,1].map(s=>boxHull(s*w-.06,s*w+.06,-l/2,l/2,0,.95))];four('gangway','구름다리',[2.8,6.3,2.6],'wood',deck,yes);
   four('gangway-legs','구름다리 · 버팀 다리',[6,6.3,18.4],'wood',[...deck,...[-1,1].flatMap(s=>[-1,1].map(t=>clean([[[s*2.75,-legs,t*2.2],[s*3.05,-legs,t*2.2],[s*3.05,-legs,t*2.5],[s*2.75,-legs,t*2.5]],[[s*1.05,-.4,t*.8],[s*1.35,-.4,t*.8],[s*1.35,-.4,t*1.1],[s*1.05,-.4,t*1.1]]])))],yes);}
  four('wharf','선창',[3.4,6.4,.9],'wood',[boxHull(-W,W,-L/2,L/2,-.2,0),...piles],yes);four('wharf-end','선창 끝',[3.4,6.4,1],'wood',[boxHull(-W,W,-L/2,L/2,-.2,0),...piles,...[-1,1].map(s=>boxHull(s*(W-.16)-.12,s*(W-.16)+.12,-2.62,-2.38,0,.95))],yes);
  for(const [id,name,h] of [['fisher','고깃배',1.4],['fisher-sail','돛 올린 고깃배',6.3]])four(id,name,[2.8,7.8,h],'wood',[boxHull(-1.0,1.0,-3.2,3.2,-.06,.24),boxHull(-1.32,-1.08,-3.3,3.3,.1,.98),boxHull(1.08,1.32,-3.3,3.3,.1,.98)],yes);
  {const {L:l,W:w,H:h,deck}=homeboat;four('homeboat','돌아가는 배',[4.8,13.4,8.6],'wood',[boxHull(-w+.35,w-.35,-5.4,5.4,-.05,deck),...[-1,1].map(s=>boxHull(s*(w-.12)-.12,s*(w-.12)+.12,-4.4,4.4,.3,h+.06)),roundHull(0,1.5,[[.14,deck],[.10,8.4]],6)],{...yes,landmark:true});}
  {const {L:l,W:w,H:h,deck}=wreckSize;four('wreck','난파선',[7.6,21,6.2],'wood',[boxHull(-w+.45,w-.45,-6.6,8.4,deck-.3,deck),boxHull(-w*.75,w*.75,-7.5,8.8,-.1,deck-.3),boxHull(-w-.05,-w+.3,-3.6,6.6,deck-.3,h+.05),roundHull(.35,1.7,[[.24,deck],[.2,5.9]],7)],{...yes,landmark:true});}
  four('bones','배의 갈비',[3.8,9.4,2.4],'wood',[boxHull(-.3,.3,-4.6,4.6,-.1,.3),...range(8,i=>{const z=(-.86+i*.19)*4.6;return [-1,1].map(s=>boxHull(s*1.62-.12,s*1.62+.12,z-.1,z+.1,.2,1.2));}).flat()],{});
  four('net-rack','그물 말리는 덕',[5.6,1.5,2.4],'wood',[-2.3,0,2.3].map(x=>boxHull(x-.1,x+.1,-.6,.6,0,2.3)));four('net-heap','쌓아 둔 그물',[2.8,2,.5],null,null);
  const house=(id,name,o={},w=portHouse.W,d=portHouse.D,e=portHouse.eave,r=portHouse.rise)=>four(id,name,[w*2,d*2,e+r],'stone',[boxHull(-w+.3,w-.3,-d+.26,d-.26,-.1,e+.1),clean([[[-w,e-.3,-d],[w,e-.3,-d],[w,e-.3,d],[-w,e-.3,d]],[[-w*.8,e+r,-d*.25],[w*.8,e+r,-d*.25],[w*.8,e+r,d*.25],[-w*.8,e+r,d*.25]]])],{building:true,...o});
  house('port-house','바닷가 집',{lit:true});house('port-house-b','바닷가 집 · 긴 집',{lit:true},4.3,2.5,2.05,1.6);house('moon-house','문 없는 집',{lit:true});
  rows['act4-port-house-dark']=[...rows['act4-port-house']];rows['act4-port-house-dark'][0]='바닷가 집 · 빈 집';rows['act4-port-house-dark'][1]='port-house-dark';rows['act4-port-house-dark'][5]={building:true,search:'바다 포구 빈 집'};
  rows['act4-port-house-b-dark']=[...rows['act4-port-house-b']];rows['act4-port-house-b-dark'][0]='긴 집 · 빈 집';rows['act4-port-house-b-dark'][1]='port-house-b-dark';rows['act4-port-house-b-dark'][5]={building:true,search:'바다 포구 빈 집'};
  rows['act4-moon-house-dark']=[...rows['act4-moon-house']];rows['act4-moon-house-dark'][0]='문 없는 집 · 빈 집';rows['act4-moon-house-dark'][1]='moon-house-dark';rows['act4-moon-house-dark'][5]={building:true,search:'저문골 빈 집'};
  {const w=5,d=3.6,e=2.6,r=2.1;four('boathouse','배 곳간',[10,7.2,4.7],'stone',[boxHull(-4.7,-4.2,-3.3,3.3,-.1,e),boxHull(4.2,4.7,-3.3,3.3,-.1,e),boxHull(-4.7,4.7,-3.35,-2.85,-.1,e),...[-1,1].map(s=>roundHull(s*4.45*.4,3.1,[[.13,0],[.11,e]],6)),clean([[[-w,e-.2,-d],[w,e-.2,-d],[w,e-.2,d],[-w,e-.2,d]],[[-w*.8,e+r,-d*.25],[w*.8,e+r,-d*.25],[w*.8,e+r,d*.25],[-w*.8,e+r,d*.25]]])],{building:true});}
  four('port-ruin','무너진 바닷가 집',[6.5,4.2,3.3],'stone',[boxHull(-3.2,-.55,1.55,2.05,-.1,1.3),boxHull(.55,3.2,1.55,2.05,-.1,1.3),boxHull(-3.2,3.2,-2.05,-1.55,-.1,1.4),boxHull(-3.2,-2.7,-1.8,1.8,-.1,1.4),boxHull(2.7,3.2,-1.8,1.8,-.1,1.4)],{});
  four('ironless','쇠 없는 문',[1.2,.2,1.8],'wood',[boxHull(-.56,.56,-.06,.08,0,1.8)]);four('ironless-down','넘어진 문짝',[1.2,1.8,.2],null,null);
  for(const [id,name,r] of [['bamboo-a','대',1.1],['bamboo-b','대 · 성긴',.85],['bamboo-c','대 · 배게 선',1.4]])four(id,name,[r*2,r*2,10],'wood',[roundHull(0,0,[[r*.86,-.1],[r*.8,4.6]],7)],{search:'대나무 대숲'});
  four('tablets','이름패 걸이',[3.3,.5,2.5],'wood',[boxHull(-1.5,1.5,-.12,.14,.2,2.4)]);four('tablets-low','작은 이름패 걸이',[2.5,.5,2.5],'wood',[boxHull(-1.1,1.1,-.12,.14,.6,2.4)]);
  four('sea-lamp','물가 등',[.8,.8,2.4],'wood',[roundHull(0,0,[[.38,0],[.12,.4],[.12,2.3]],6)],{lit:true});four('signal','신호 불',[2.1,2.1,1.7],'stone',[roundHull(0,0,[[1.05,0],[.9,.5]],8)],{lit:true,practical:true});
  four('anchor','나무 닻',[3,2,.7],'wood',[boxHull(-1.1,1.5,-.3,.3,0,.5)]);four('salt-pan','소금가마',[3,2.3,.8],'stone',[roundHull(0,0,[[1.45,0],[1.4,.7]],8,.75)]);
  {const arc=(a,b)=>{const at=t=>[(t-.5)*6.6,.55*(1-4*(t-.5)**2)-.275],[x0,z0]=at(a),[x1,z1]=at(b),q=(h,y)=>[[x0,y,z0-h],[x1,y,z1-h],[x1,y,z1+h],[x0,y,z0+h]];return clean([q(.80,-.1),q(.46,1.25)]);},cut=n=>range(n,i=>arc(i/n,(i+1)/n));
    four('tide-weir','독살',[6.6,2.2,1.3],'stone',cut(4),yes);four('tide-weir-gap','터진 독살',[6.6,2.2,1.3],'stone',[arc(0,.24),arc(.24,.48),arc(.78,1)],yes);four('knot-mark','매듭 표식',[1,.4,1.9],'wood',[roundHull(0,0,[[.07,0],[.06,1.8]],5)],{});}
  for(const id of ['oyster-rack','oyster-rack-b'])four(id,'굴 덕',[4.8,1.3,.9],'wood',[boxHull(-2.3,2.3,-.5,.5,0,.6)]);
  four('seawall','물막이 석축',[4.1,1.4,3],'stone',[boxHull(-2.05,2.05,-.5,.62,-3,.04)],yes);four('seawall-b','물막이 석축',[4.1,1.4,3],'stone',[boxHull(-2.05,2.05,-.5,.62,-3,.04)],yes);
  for(const [id,name] of [['a','바위문 · 갈라진 틈'],['b','바위문 · 낮은 문'],['c','바위문 · 둥근 문']]){const {W:w,H:h,T:t}=riftSize[id];four('rift-'+id,name,[2*(w+2*t),2*t,h+2*t],'stone',[...[-1,1].map(s=>boxHull(s*(w+t*.95)-t*.72,s*(w+t*.95)+t*.72,-t*.95,t*.95,-.2,h*.92)),boxHull(-(w+t*1.2),w+t*1.2,-t*.85,t*.85,h*.92,h+t*1.3)],{landmark:true,search:'바다 해식굴 바위문'});}
  four('net-knot','그물 매듭',[1.6,1.6,2.8],'wood',[roundHull(0,0,[[.55,-.1],[.55,1.9],[.3,2.6]],8)],{landmark:true,search:'바다 그물 매듭 돌아오는 물'});
  four('sea-cave','해식굴 어귀',[4.2,5.2,1.4],'stone',[boxHull(-3.7,-2.1,-2.4,1.0,-.2,3.2),boxHull(2.1,3.7,-2.4,1.0,-.2,3.2),boxHull(-3.0,3.0,-2.4,.8,3.35,4.7),boxHull(-2.4,2.4,-3.0,-1.5,-.2,3.6)],{landmark:true});
  for(const id of ['a','b'])four('step-'+id,'노둣돌',[2,1.7,.1],null,null);
  four('mast','망해탑 상륜',[2.4,2.4,12],'wood',[roundHull(0,0,[[1.1,0],[1.1,.9]],8),roundHull(0,0,[[1,2],[.4,9.4]],8),roundHull(0,0,[[.2,9.4],[.09,12]],6)],{...yes,landmark:true});
}
// Fieldstone for every act: banks that hold a terrace, the steps in them, the walls of a yard.
// Held ground is level with the head of its bank. A head that began flush with that ground would be a
// wall to the walker's foot, so its rim starts .12 under the ground and comes up inside it.
const rim=(x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],bankHull=h=>clean([[-.6,rim(-2,2,-.84,.5)],[h-.12,rim(-2,2,-.84,.5)],[h,rim(-1.6,1.6,-.4,.5)]].map(([y,ring])=>ring.map(([x,z])=>[x,y,z])));
for(const [id,h] of [['field-bank',2.4],['field-bank-b',2.4],['field-bank-low',1.2],['field-bank-low-b',1.2]])rows['land-'+id]=['막돌 석축',id,[4,1.2,h],'stone',[bankHull(h)],{support:true,search:'석축 막돌 축대 돌'}];
// The slope runs on under the yard and the head back into the ground it serves: a lip at the foot
// or a crack behind the top step, however small, stops a walker.
for(const [id,[h,run]] of Object.entries(stepRun)){const far=run/2+.5,toe=.02-(h-.02)*.5/run;rows['land-'+id]=['막돌 계단',id,[2.9,run,h],'stone',[clean([[[-1.4,-.6,-run/2],[1.4,-.6,-run/2],[1.4,-.6,far],[-1.4,-.6,far]],[[-1.4,h,-run/2],[1.4,h,-run/2],[1.4,toe,far],[-1.4,toe,far]]]),clean([[[-1.4,-.6,-run/2-.6],[1.4,-.6,-run/2-.6],[1.4,-.6,-run/2],[-1.4,-.6,-run/2]],[[-1.4,h-.12,-run/2-.6],[1.4,h-.12,-run/2-.6],[1.4,h,-run/2],[-1.4,h,-run/2]]])],{support:true,search:'계단 돌계단 막돌'}];}
for(const [id,h,name] of [['field-dyke',1.25,'막돌 담'],['field-dyke-b',1.05,'막돌 담 · 낮은 것']])rows['land-'+id]=[name,id,[4,.6,h],'stone',[boxHull(-2,2,-.25,.25,-.7,h)],{support:true,search:'돌담 담장 막돌'}];
for(const [id,name] of [['street-drain','돌 도랑'],['street-drain-rise','돌 도랑 · 오르막']])rows['land-'+id]=[name,id,[5.7,1.2,.15],null,null,{search:'도랑 배수로 길가 하수',underfoot:true}];
rows['land-field-stook']=['볏단 낟가리','field-stook',[1,1,1.15],'wood',[roundHull(0,0,[[.46,0],[.22,1.05]],7)],{search:'볏단 낟가리 밭'}];
rows['land-field-dyke-gap']=['무너진 막돌 담','field-dyke-gap',[4,2.2,1.2],'stone',[boxHull(-2,-.62,-.25,.25,-.7,1.18),boxHull(1.34,2,-.25,.25,-.7,1.1),boxHull(-.62,1.34,-.25,.25,-.7,.42)],{support:true,search:'돌담 담장 막돌 무너진'}];

// Where people lived and worked (dwell.mjs). A curved wall is a run of straight ones.
const arcWall=(R,a0,a1,n,thick,h)=>range(n,i=>{const p=k=>{const a=lerp(a0,a1,k/n);return [Math.cos(a)*R,Math.sin(a)*R];},[a,b]=[p(i),p(i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],v=[-u[1]*thick/2,u[0]*thick/2],e=.03,ring=[[a[0]-u[0]*e-v[0],a[1]-u[1]*e-v[1]],[b[0]+u[0]*e-v[0],b[1]+u[1]*e-v[1]],[b[0]+u[0]*e+v[0],b[1]+u[1]*e+v[1]],[a[0]-u[0]*e+v[0],a[1]-u[1]*e+v[1]]],top=typeof h==='function'?h((i+.5)/n):h;return clean([-.4,top].map(y=>ring.map(([x,z])=>[x,y,z])));});
{const {long:L,rise,rooms}=kiln;
  rows['land-kiln']=['오름가마','kiln',[3.8,9.8,3.2],'stone',[...range(rooms,i=>{const z0=L/2-i*L/rooms,z1=z0-L/rooms,t=(i+.5)/rooms,y=t*rise,w=lerp(1.05,1.55,t),h=lerp(1.15,1.45,t)*.96;return clean([[-.4,w+.28],[y+.24,w+.28],[y+.30,w],[y+.18+h*.72,w*.72],[y+.18+h,w*.26]].map(([a,b])=>[[-b,a,z1],[b,a,z1],[b,a,z0],[-b,a,z0]]));}),boxHull(-.86,.86,L/2-.3,L/2+.3,-.05,1.3),boxHull(-2.1,-1.2,L/2-.2,L/2+1,-.05,.36)],{search:'가마 옹기 도자기 불',landmark:true}];}
rows['land-hearth-ruin']=['구들 터','hearth-ruin',[6.2,4.2,.45],'stone',[boxHull(-3.08,3.08,-2.08,2.08,-.4,.36),boxHull(3.08,4.0,-1.25,.65,-.2,.44)],{support:true,search:'구들 고래 집터 불탄'}];
rows['land-chimney']=['굴뚝','chimney',[1.1,1,2.7],'stone',[boxHull(-.5,.5,-.48,.48,-.2,2.25,{top:[.12,.12]}),boxHull(-.56,.56,-.48,.48,2.25,2.68,{top:[0,.4]})],{search:'굴뚝 연기'}];
rows['land-grave-wall']=['곡장','grave-wall',[9.4,4.4,1.7],'stone',arcWall(4.3,Math.PI*1.06,Math.PI*1.94,11,.56,t=>1.22+.42*Math.sin(t*Math.PI)),{search:'곡장 무덤 담'}];
rows['land-three-poles']=['정낭 · 걸린 것','three-poles',[3.1,.4,1.2],'wood',[...[-1.32,1.32].map(x=>boxHull(x-.2,x+.2,-.17,.17,-.1,1.16)),...[.34,.66,.98].map(y=>boxHull(-1.5,1.5,-.05,.08,y-.05,y+.05))],{search:'정낭 대문 문'}];
rows['land-three-poles-down']=['정낭 · 내린 것','three-poles-down',[3.1,.9,1.2],'wood',[-1.32,1.32].map(x=>boxHull(x-.2,x+.2,-.17,.17,-.1,1.16)),{search:'정낭 대문 문'}];
rows['land-fire-ring']=['불턱','fire-ring',[4.7,4.7,1.1],'stone',arcWall(2.12,Math.PI/2+.40,Math.PI*2.5-.40,14,.44,.96),{search:'불턱 바람막이 화톳불'}];
rows['land-lamp-tower']=['도대불','lamp-tower',[4.5,4.2,4.2],'stone',[boxHull(-1.76,1.76,-1.76,1.76,-.4,2.40,{top:[.30,.30]}),
  clean([[[-2.68,-.6,-1.7],[-1.3,-.6,-1.7],[-1.3,-.6,2.85],[-2.68,-.6,2.85]],[[-2.68,2.40,-1.7],[-1.3,2.40,-1.7],[-1.3,-.28,2.85],[-2.68,-.28,2.85]]]),
  ...[[-.48,-.48],[.48,-.48],[.48,.48],[-.48,.48]].map(([x,z])=>roundHull(x,z,[[.07,2.35],[.06,3.75]],6)),clean([[3.76,.80],[4.18,.06]].map(([y,z])=>[[-.8,y,-z],[.8,y,-z],[.8,y,z],[-.8,y,z]]))],{support:true,landmark:true,search:'도대불 등대 등명대 포구'}];
rows['land-round-cairn']=['방사탑','round-cairn',[3.5,3.5,3.5],'stone',[roundHull(0,0,[[1.72,-.4],[1.42,1.2],[1.04,2.72]],12),roundHull(.05,0,[[.32,2.7],[.2,3.55]],6)],{landmark:true,search:'방사탑 돌탑 거욱대'}];
rows['land-millstone']=['연자방아','millstone',[4.5,3.5,2],'stone',[roundHull(0,0,[[1.74,-.4],[1.72,.62]],12),bar([.62,1.29,0],[1.76,1.29,0],1.3,1.3),roundHull(0,0,[[.12,.5],[.1,1.78]],6),bar([-.55,1.29,0],[2.75,1.29,0],.14,.14)],{search:'연자방아 연자매 맷돌'}];
rows['land-hives']=['통나무 벌통','hives',[3.9,1,1.15],'wood',range(5,i=>roundHull(-1.5+i*.76,0,[[.26,0],[.26,1.0]],7)),{search:'벌통 꿀'}];
rows['land-wood-rick']=['장작가리','wood-rick',[2.9,1,1.35],'wood',[box(2.8,.8,1.3)],{support:true,search:'장작 땔감'}];
rows['land-winter-persimmon']=['까치밥 감나무','winter-persimmon',[.6,.6,4.4],'wood',[limb([[0,-.1,0,.2],[.1,1,.03,.16],[.2,1.9,.1,.12]])],{search:'감나무 까치밥 겨울'}];
rows['land-water-mill']=['물레방아','water-mill',[4,3.6,3.7],'wood',[...[-1.7,.7].flatMap(x=>[-1.2,1.2].map(z=>roundHull(x,z,[[.13,-.05],[.12,2.3]],6))),boxHull(-1.74,.74,-1.27,-1.16,.25,2.2),boxHull(-1.76,-1.64,-1.2,1.2,.25,2.2),roundHull(-.6,.2,[[.64,-.05],[.6,.40]],10),...roof(-2.2,1.15,3.6,2.15,1.75,1.75,.3),boxHull(1.05,1.78,-1.5,1.5,-.4,2.75)],{piers:[[-1.7,-1.2,.2,.2],[.7,-1.2,.2,.2],[-1.7,1.2,.2,.2],[.7,1.2,.2,.2]],building:true,landmark:true,search:'물레방아 수차'}];
rows['land-wash-line']=['빨랫줄','wash-line',[4.4,.4,1.9],'wood',[-2.12,2.12].map(x=>roundHull(x,0,[[.07,-.05],[.05,1.85]],6)),{search:'빨랫줄 빨래'}];
rows['land-straw-hut']=['짚 움막','straw-hut',[3.6,2.6,2.1],'wood',[bar([0,.05,-1.4],[0,2.0,.12],3.5,.24),...[-1.5,1.5].map(x=>bar([x,-.05,.85],[x*.96,1.95,.1],.12,.12))],{search:'움막 초막 짚'}];
rows['land-dolmen']=['고인돌','dolmen',[4.4,3.6,2.4],'stone',[boxHull(-1.26,-.74,-1.1,1.2,-.2,1.6),boxHull(.8,1.3,-1.1,1.2,-.2,1.6),boxHull(-.75,.8,-1.18,-.84,-.2,1.2),boxHull(-2.05,2.1,-1.65,1.7,1.58,2.40,{top:[.2,.2]})],{landmark:true,search:'고인돌 지석묘'}];
rows['land-trough']=['돌확','trough',[1.5,.7,.52],'stone',[boxHull(-.75,.75,-.36,.36,-.1,.50)],{search:'돌확 수조 물 석조'}];
// 31장 · rows of act4-01.mjs.
{const {half:W,length:L}=marshWalk;rows['act4-marsh-walk']=['갈대밭 널길','marsh-walk',[1.6,L,.7],'wood',[boxHull(-W,W,-L/2,L/2,-.22,0),...[-2.5,.25,2.5].flatMap(z=>[-1,1].map(s=>roundHull(s*(W+.06),z,[[.08,-3.2],[.07,-.22]],5)))],{support:true,search:'갈대 널길 판자 물골'}];}
{const {H,floor:F}=marshBoat,z0=-4.35,z1=1.85;rows['act4-marsh-boat']=['배집','marsh-boat',[4.2,9.4,3.1],'wood',[clean([[[-1.05,-.1,-4.2],[1.05,-.1,-4.2],[1.2,-.1,3.4],[-1.2,-.1,3.4]],[[-1.2,F,-4.3],[1.2,F,-4.3],[1.4,F,2.9],[-1.4,F,2.9]]]),...[-1,1].map(s=>boxHull(s*1.52-.14,s*1.52+.14,-4.4,2.6,.1,H+.1)),boxHull(-1.5,1.5,-4.65,-4.35,.2,H+.1),boxHull(-1.42,1.42,-4.06,-3.9,.5,2.0),boxHull(-1.42,-.34,1.44,1.54,F,2.0),...[-1,1].map(s=>bar([s*1.02,2.26,z0],[s*1.02,2.26,z1],.1,.1)).slice(0,0),...[-1,1].map(s=>clean([[[s*2.0,1.24,z0],[s*2.0,1.24,z1],[s*2.0,1.40,z1],[s*2.0,1.40,z0]],[[0,2.82,z0],[0,2.82,z1],[0,3.04,z1],[0,3.04,z0]]]))],{building:true,search:'배집 배 움막 갈대'}];}
{const {cap:[a,h,b],y}=marshDolmen,oval=(k,at)=>range(10,i=>{const t=i/10*Math.PI*2;return [.05+Math.cos(t)*a*k,at+Math.cos(t)*a*k*-.06,Math.sin(t)*b*k];});rows['act4-marsh-dolmen']=['갯벌 고인돌','marsh-dolmen',[5,3.5,2.5],'stone',[boxHull(-1.36,-.74,-.98,1.05,-.2,1.5),boxHull(.84,1.40,-.98,1.05,-.2,1.5),boxHull(-.6,.84,-1.2,-.84,-.2,.9),clean([oval(.70,y-h*.80),oval(.95,y-.05),oval(.84,y+h*.5),oval(.5,y+h*.78)])],{landmark:true,search:'고인돌 지석묘 갯벌 갈대'}];}

// Bamboo bent, thrown down, dead of its flower (act4-05.mjs).
for(const id of ['bow-a','bow-b'])rows['act4-bamboo-'+id]=['휜 대','bamboo-'+id,[2.2,2.2,4.6],'wood',[roundHull(0,.1,[[.86,-.1],[.74,2.6]],7)],{search:'대나무 대숲 휜 대 굴'}];
rows['act4-bamboo-lodged']=['쓰러진 대','bamboo-lodged',[8,1.4,.7],'wood',[bar([-4.1,.22,0],[1.6,.22,.05],.8,.5)],{search:'대나무 대숲 쓰러진 대'}];
rows['act4-bamboo-flowered']=['꽃 피고 마른 대','bamboo-flowered',[2.1,2.1,9],'wood',[roundHull(0,0,[[.9,-.1],[.84,4.6]],7)],{search:'대나무 대숲 대꽃 마른 대'}];
rows['act4-bamboo-tall']=['대 · 키 큰 묵은 대','bamboo-tall',[2.2,2.2,12],'wood',[roundHull(0,0,[[.94,-.1],[.88,6]],7)],{search:'대나무 대숲 묵은 대'}];
rows['act4-bamboo-cut']=['대 그루터기','bamboo-cut',[2,2,.6],'wood',[roundHull(0,0,[[.92,-.1],[.86,.42]],7)],{search:'대나무 대숲 벤 대 그루터기'}];

// 36장 · act4-06.mjs.
rows["act4-smithy-bare"]=["쇠를 떼어 간 대장간","smithy-bare",[5.8,4,2.9],"stone",[boxHull(-2.7,2.7,-1.78,-1.30,-.3,2.4),bar([0,2.72,-1.9],[0,2.52,-.9],5.7,.24),boxHull(-2.47,-1.03,-1.22,-.2,-.1,1.3),boxHull(-2.55,-1.05,.24,.8,0,.6),roundHull(.45,.35,[[.40,-.1],[.38,.70]],8),roundHull(-2.58,1.33,[[.10,-.1],[.09,2.1]],6),roundHull(2.6,1.36,[[.10,-.1],[.08,.95]],6),roundHull(1.95,-.85,[[.2,0],[.28,.36],[.2,.6]])],{building:true,search:"대장간 모루 풀무 화덕 빈"}];
rows["act4-name-rock"]=["이름을 쪼은 바위","name-rock",[6.4,3.6,3.2],"rock",[clean([[-.3,2.75,1.12,-1.7],[1.2,2.6,.42,-1.75],[2.3,2.3,-.16,-1.6],[2.95,1.7,-.75,-1.35]].map(([y,w,f,b])=>[[-w,y,b],[w,y,b],[w,y,f],[-w,y,f]])),stone([-2.75,.35,-.1],[.95,.9,.95]),stone([2.85,.25,.15],[.9,.7,.8]),stone([1.9,-.05,1.35],[.5,.3,.4])],{landmark:true,search:"바위 이름 글씨 새긴"}];

// 21장 · act3-01.mjs.
{const {half:w,top:h}=postern;rows['act3-wall-postern']=['성벽 · 암문','wall-postern',[6,3.2,4.8],'stone',[boxHull(-3.02,-w,-1.52,1.6,-.6,T),boxHull(w,3.02,-1.52,1.6,-.6,T),boxHull(-w,w,-1.52,1.6,h,T)],{...yes,search:'읍성 성벽 암문 작은 문'}];}
{const {half:w,pier:p,sole:s,top:h}=culvert,e=p/2+2*w;rows['act3-wall-culvert']=['성벽 · 수구','wall-culvert',[6,3.2,4.8],'stone',[boxHull(-3.02,-e,-1.52,1.6,s,T),boxHull(e,3.02,-1.52,1.6,s,T),boxHull(-e,e,-1.52,1.6,h,T),boxHull(-p/2,p/2,-1.52,1.6,s,h),boxHull(p/2,e,1.05,1.15,s,h)],{...yes,search:'읍성 성벽 수구 물구멍 쇠살'}];}

// 22장 · act3-02.mjs.
rows['act3-paper-vat']=['종이 뜨는 통','paper-vat',[3.6,1.7,2.1],'wood',[boxHull(-1.22,1.22,-.72,.72,0,.80),boxHull(1.28,2.18,-.45,.45,0,.72)],{search:'읍성 한지 지통 종이 발 물통'}];
for(const [id,name] of [['paper-wall','종이 말리는 담'],['paper-wall-b','종이 떨어진 담']])rows['act3-'+id]=[name,id,[3.4,.9,2.2],'stone',[boxHull(-1.70,1.70,-.30,.30,0,2.12)],{search:'읍성 한지 건조 담 벽 종이'}];
rows['act3-block-rack']=['책판 시렁','block-rack',[2.55,.8,1.95],'wood',[boxHull(-1.26,1.26,-.36,.36,0,1.94)],{search:'읍성 책판 목판 시렁 선반'}];
// 23장 · act3-03.mjs.
rows['act3-sack-stack']=['볏섬 더미','sack-stack',[3.4,1.2,1.45],'wood',[boxHull(-1.64,1.64,-.52,.52,0,.56),boxHull(-1.38,1.38,-.52,.52,.56,.99),boxHull(-1.10,1.44,-.46,.60,.99,1.40)],{...yes,search:'읍성 볏섬 가마니 짐 더미'}];
rows['act3-sack-burst']=['터진 볏섬','sack-burst',[1.2,.8,.5],'wood',[boxHull(-.50,.46,-.34,.34,0,.42)],{search:'읍성 볏섬 가마니 터진 짐'}];
rows['act3-sack-bare']=['빈 짐자리','sack-bare',[3.4,1.3,.12],null,null,{search:'읍성 빈 짐자리 받침 볏짚'}];

// 28장 · act3-08.mjs.
rows['act3-ginkgo-burnt']=['반쯤 탄 은행나무','ginkgo-burnt',[2,2,10.6],'wood',[trunkOf(ginkgoLimbs[0].slice(0,4)),...ginkgoLimbs.slice(1).map(p=>limb(p.slice(0,5)))],{landmark:true,search:'은행나무 고목 탄 나무 불'}];
{const {half:H,deep:D,posts}=fallenBay;rows['act3-fallen-bay']=['내려앉은 행각 한 칸','fallen-bay',[4.8,3.6,1.6],'wood',[boxHull(-1.9,1.8,-1.55,1.75,-.05,1.0,{top:[.3,1.15]}),...posts.filter(p=>p[2]>.6).map(([a,b,h])=>roundHull(a*H,b*D,[[.24,-.05],[.15,h]],6))],{search:'관아 행각 무너진 지붕 탄 기와 불'}];}
{const {half:H,deep:D,way:W}=burntGate;rows['act3-gate-burnt']=['타다 남은 안문','gate-burnt',[9.4,3.8,3.8],'wood',[...[[-H,-1,2.2],[-W,1,3.3],[-W,-1,3.4],[W,1,3.5],[W,-1,3.5],[H,1,3.4],[H,-1,3.4]].map(([x,s,h])=>roundHull(x,s*D,[[.24,-.05],[.17,h]],6)),boxHull(-5.0,-2.1,-1.5,1.7,-.05,.62,{top:[.6,.5]}),bar([-1.8,3.1,.9],[-4.9,.3,-.2],.26,.3),...[-1,1].map(s=>boxHull(W-.2,H+.5,s*D-.12,s*D+.12,3.25,3.57)),boxHull(-W-.4,W+.2,-D-.12,-D+.12,3.18,3.52),boxHull(W+.1,H-.2,-D-.06,-D+.10,.05,2.2)],{landmark:true,search:'탄 문 안문 관아 불'}];}

// 30장 · act3-10.mjs.
rows['act3-ice-sheet']=['얼음장','ice-sheet',[9.3,7.7,.3],'stone',[iceHull(iceSheets.a,-.19,.06)],{support:true,search:'강 얼음 얼음장 겨울'}];
rows['act3-ice-floe']=['떠내려온 얼음장','ice-floe',[10.4,7.2,.3],'stone',floeHulls(),{support:true,search:'강 얼음 유빙 겨울'}];
rows['act3-ice-brash']=['잔 얼음 떼','ice-brash',[8.4,5.2,.3],'stone',brashHulls(),{support:true,search:'강 얼음 유빙 겨울'}];
rows['act3-ice-heap']=['물길에 밀려 포개진 얼음','ice-heap',[9.6,6.6,1.6],'stone',heapHulls(),{support:true,search:'강 얼음 유빙 겨울'}];
rows['act3-ice-field']=['갈라진 얼음판','ice-field',[32.4,15.4,.4],'stone',fieldHulls(),{support:true,search:'강 얼음 겨울 빙판'}];
rows['act3-ice-jam']=['밀려 쌓인 얼음','ice-jam',[9.4,6.2,1.5],'stone',jamHulls(),{support:true,search:'강 얼음 겨울 유빙'}];
rows['act3-ice-fall']=['언 폭포','ice-fall',[5.6,2.8,8.6],'stone',[boxHull(-iceFall.half,iceFall.half,-.9,.45,-.1,iceFall.tall-.2,{top:[.4,.3]}),boxHull(-2.1,2.5,.4,1.6,-.1,.55,{top:[.5,.35]})],{landmark:true,search:'빙폭 폭포 얼음 겨울'}];

// 17장 · act2-07.mjs.
{const {xs,z:Z,decks,tall}=flowScaffold;rows['act2-flow-scaffold']=['유석에 잠긴 비계','flow-scaffold',[5.6,3.4,5.6],'stone',[roundHull(1.05,-.1,[[2.3,-.1],[1.55,1.4],[1.2,2.8],[.55,5.2]],8,.8),roundHull(-.75,.2,[[.95,2.0],[.35,3.2]],7),boxHull(-2.8,1.2,-.2,1.6,decks[0]-.1,decks[0]+.14),boxHull(-2.8,-.6,-.2,.85,decks[1]-.1,decks[1]+.14),roundHull(xs[0],Z[1],[[.11,-.1],[.09,tall[0][1]]],6),roundHull(xs[0],Z[0],[[.11,-.1],[.09,tall[0][0]]],6),roundHull(xs[1],Z[1],[[.11,-.1],[.09,tall[1][1]]],6)],{landmark:true,search:'동굴 유석 비계 발판 옛'}];}
{const {half:X,tall:H,rear:B,front:F}=wedgeBlock;rows['act2-wedge-block']=['쪼개다 만 돌','wedge-block',[3.2,3.6,1.35],'rock',[boxHull(-X,X,-2*B-.04,2*F+.06,-.1,H-.02),boxHull(-1.45,1.0,1.36,2.42,-.05,.34)],{search:'채석 쐐기 정 돌 석공'}];}
{const {half:X,deep:D,course:C,back:S,gone:a}=cutFace;rows['act2-cut-face']=['쐐기로 떼어 낸 돌벽','cut-face',[2*X,2*D,3*C],'rock',[boxHull(-X,X,-D,0,-.1,C),boxHull(-X,X,-D,-S,C,2*C),boxHull(-X,a,-D,-2*S,2*C,3*C)],{support:true,search:'채석 채석장 돌벽 쐐기'}];}
rows['act2-cut-offcuts']=['버린 돌토막','cut-offcuts',[3,2.6,1.1],'rock',[roundHull(0,.05,[[1.35,-.1],[1.05,.45],[.45,1.05]],8,.85)],{search:'채석 버력 돌토막 석공'}];
{const {half:X,n,rise:h,run:d}=cutSteps,L=n*d/2,H=n*h;rows['act2-cut-steps']=['바위에 판 계단','cut-steps',[2*X,2*L,H],'stone',[clean([[[-X,-.5,-L-.35],[X,-.5,-L-.35],[X,-.5,L],[-X,-.5,L]],[[-X,H-.03,-L-.35],[X,H-.03,-L-.35],[X,.02,L],[-X,.02,L]]])],{support:true,search:'계단 채석 돌계단'}];}

// 16장 · act2-06.mjs. One can step into the empty niche; the finished ones are part of the rock.
{const {half:X,tall:H,seat:[sx,,w,h,d]}=nicheCliff;rows['act2-niche-cliff']=['감실 벼랑','niche-cliff',[2*X,2,H],'rock',[boxHull(-X+.1,sx-w,-1.4,-.02,-.2,4.9,{top:[.9,.25]}),boxHull(sx+w,X-.05,-1.4,-.02,-.2,3.6,{top:[.2,.2]}),boxHull(sx-w-.05,sx+w+.05,-1.4,-.10,h,3.9,{top:[.1,.2]}),boxHull(sx-w-.05,sx+w+.05,-1.5,-d+.02,-.2,h+.1)],{landmark:true,search:'감실 마애불 천불 벼랑 석불'}];}
{const {xs,z:Z,decks,tall}=carverStage;rows['act2-drowned-buddha']=['물에 잠긴 옛 부처','drowned-buddha',[7.8,3.6,7.9],'rock',[roundHull(0,.05,[[1.25,2.7],[1.72,4.0],[1.78,5.4],[1.35,6.8],[.75,7.5],[.4,7.85]],10),roundHull(0,-.05,[[3.6,-.4],[3.7,1.4],[2.6,2.5],[1.2,3.3]],10,.45)],{landmark:true,support:true,search:'석불 옛 부처 유석'}];
 rows['act2-carver-stage']=['정 자리 비계','carver-stage',[5.9,2.6,8.9],'wood',[boxHull(-2.9,2.4,-.75,1.0,decks[0]-.1,decks[0]+.12),boxHull(-2.8,.3,-.7,.75,decks[1]-.1,decks[1]+.12),boxHull(.3,2.4,-.75,-.1,decks[1]-.1,decks[1]+.12),...xs.flatMap((x,i)=>Z.map((z,j)=>roundHull(x+.02*tall[i][j]*.5,z,[[.12,-.1],[.08,tall[i][j]]],6)))],{landmark:true,search:'비계 발판 석공 정'}];}

// 13장 · act2-03.mjs.
{const {half:L,top:T}=pineLog;rows['act2-fallen-pine']=['산과 함께 내려앉은 소나무','fallen-pine',[13.8,4.2,3.2],'wood',[boxHull(-L-.95,-L+.1,-1.25,1.25,-.1,2.1,{top:[.15,.5]}),boxHull(-L,L-.2,-.5,.5,-.1,T,{top:[0,.02]})],{support:true,search:'쓰러진 소나무 통나무 뿌리 함몰지'}];}

// 20장 · act2-10.mjs. The roots stop a body where they are thick; the floor of the inn is a step up.
rows['act2-root-fall']=['바닥까지 내려온 뿌리','root-fall',[9,6.8,5.6],'wood',rootFalls.flatMap(f=>{const p=rootSpine(f);return [limb(p.slice(1,5).map(([x,y,z,r])=>[x,y,z,r*.9]),6)];}),{search:'나무뿌리 뿌리 천장 동굴'}];
rows['act2-root-run']=['땅 위로 뻗은 뿌리','root-run',[8,5.6,.5],'wood',null,{search:'나무뿌리 뿌리 고목'}];
{const {half:[X,Z],tall:T}=innFloor;rows['act2-inn-floor']=['주막 기단','inn-floor',[2*X+.4,2*Z+.4,2.2],'stone',[boxHull(-X-.2,X-.6,Z-.25,Z+.22,-.2,T-.04),boxHull(-X-.22,-X+.25,-Z,Z,-.2,T-.04),boxHull(X-.22,X+.22,-Z,Z*.4,-.2,T-.04),boxHull(-X,X,-Z-.22,-Z+.25,-.2,T-.04),boxHull(-X+.45,-1.9,-Z+.3,-Z+.75,T,T+1.5,{top:[.1,.03]}),boxHull(-X+.4,-X+.85,-Z+.7,-.6,T,T+1.2,{top:[.03,.1]})],{support:true,search:'주막 기단 섬돌 집터 주춧돌'}];}

// 1막 10장 · act1-10.mjs. Under the arch one walks; the other is waist high at most, and dips where one can step over.
rows['act1-root-arch']=['땅 위로 솟은 큰 뿌리','root-arch',[12.4,3.8,3.9],'wood',archLimbs.flatMap(p=>[limb(p.map(([x,y,z,r])=>[x,y,z,r*.9]),6)]),{search:'나무뿌리 뿌리 고목 아치'}];
rows['act1-ginkgo-child']=['뿌리에서 난 은행나무','ginkgo-child',[2.4,2.4,5.4],'wood',childStems.slice(0,2).map(p=>limb(p.slice(0,4).map(([x,y,z,r])=>[x,y,z,r*1.05]),6)),{search:'은행나무 어린나무 단풍 가을'}];
rows['act1-root-back']=['등을 드러낸 뿌리','root-back',[13,4.6,.9],'wood',backLimbs.map((p,i)=>limb((i?p.slice(0,3):p.slice(1,4)).map(([x,y,z,r])=>[x,y,z,r*.88]),6)),{search:'나무뿌리 뿌리 고목'}];

// 23장 · waterside.mjs. A floor that is drawn is a floor, a roof that is drawn is a roof.
{const names={'low-shop':'물길 가게 · 단층','low-row':'물길 행랑 · 단층','low-store':'하역채 · 단층','low-hut':'골목 광','low-hut-b':'골목 광 · 트인 헛간','low-hut-c':'골목 광 · 회벽','two-front-b':'이층 가게 · 흙벽','two-round-b':'이층 집 · 회벽 모퉁이','two-front':'이층 가게 · 앞 툇마루','two-round':'이층 집 · 모퉁이 툇마루','two-board':'이층 판벽집 · 양쪽 툇마루','inn':'객주 · 골목이 지나는 삼층집','tower':'물목 누각 · 사층','three-loft':'삼층 가게 · 트인 윗방','three-store':'삼층 곳집 · 도르래','three-corner':'삼층 모퉁이집','two-porter':'짐꾼 도가 · 이층','two-straw':'다락 초가','low-straw':'골목 초가'};
  for(const [id,name] of Object.entries(names)){const h=houses[id];rows['act3-'+id]=[name,id,housePlan(id),'wood',watersideHulls(id,tools),{...town,...yes,...(h.lit?{lit:true}:{}),...(h.landmark?{landmark:true}:{}),search:'읍성 기와 도심 물길 가게 층집 지붕'}];}
  for(const [id,rise] of Object.entries(ramparts))rows['act3-rampart-'+id]=['이어지는 성벽 · '+(rise?(rise>0?'오르막 ':'내리막 ')+Math.abs(rise)+' m':'평지'),'rampart-'+id,[6,3.2,6],'stone',rampartHulls(rise),{...yes,landmark:true,search:'읍성 성벽 성가퀴 이어지는'}];
  {const {rise:H,run:R,half:w}=galleryStair,x=R/2;rows['act3-gallery-stair']=['툇마루 나무 계단','gallery-stair',[R,1.3,H],'wood',[clean([[[-x,H-.32,-w],[x,-.30,-w],[x,-.30,w],[-x,H-.32,w]],[[-x,H,-w],[x,.03,-w],[x,.03,w],[-x,H,w]]]),...[-1,1].map(s=>clean([[[-x,H,s*w-.04],[x,.03,s*w-.04],[x,.03,s*w+.04],[-x,H,s*w+.04]],[[-x,H+.84,s*w-.04],[x,.86,s*w-.04],[x,.86,s*w+.04],[-x,H+.84,s*w+.04]]]))],{...yes,search:'계단 나무 툇마루 이층'}];}
  rows['act3-roof-plank']=['지붕 사이 널','roof-plank',[planks.long,1.1,.2],'wood',[boxHull(-planks.long/2,planks.long/2,-planks.half,planks.half,-.12,.01)],{...yes,search:'널 지붕 건널판'}];
  for(const [id,{rise,n,head,foot}] of Object.entries(steep))rows['act3-steep-'+id]=[`가파른 나무 계단 · ${rise} m`,'steep-'+id,[+(n*tread+(head?step:0)+(foot?step:0)).toFixed(3),1.0,rise],'wood',steepHulls(id,tools),{...yes,search:'계단 가파른 나무 바깥 계단'}];
  rows['act3-roof-staging']=['지붕 고치는 비계','roof-staging',[staging.w+.1,1.1,3.0],'wood',stagingHulls(tools),{...yes,search:'비계 지붕 수리 발판'}];
  rows['act3-sky-walk']=['지붕 얹은 구름다리','sky-walk',[skywalk.long+.36,(skywalk.half+skywalk.over)*2,2.8],'wood',skywalkHulls(),{...yes,lit:true,search:'구름다리 회랑 이층 다리'}];
  rows['act3-sky-pier']=['구름다리 다리발','sky-pier',[.4,1.8,.1],'wood',[-1,1].map(s=>roundHull(0,s*(skywalk.half+.05),[[.12,-6.5],[.11,-.3]],6)),{search:'구름다리 기둥'}];
  rows['act3-roof-perch']=['지붕 위 널마루','roof-perch',[perch.x*2,perch.z*2,2.0],'wood',perchHulls(tools),{...yes,search:'널마루 옥상 빨래 지붕'}];
  rows['act3-lane-awning']=['골목 차양','lane-awning',[3.3,2.6,2.8],'wood',[[-1.5,.95],[1.5,.95]].map(([a,b])=>roundHull(a,b,[[.06,-.1],[.06,2.35]],6)),{piers:[[-1.5,.95,.2,.2],[1.5,.95,.2,.2]],search:'차양 골목 가게 천'}];
  rows['act3-roof-mending']=['기와 손질하던 자리','roof-mending',[1.8,1.2,.5],'stone',null,{girth:.1,search:'기와 지붕 수리'}];
  {const {rise:H,run:R,half:w}=mooring,x=R/2;rows['act3-water-stair']=['물가 돌계단','water-stair',[R,2.5,H],'stone',[clean([[[-x,-1.2,-w],[x,-1.2,-w],[x,-1.2,w],[-x,-1.2,w]],[[-x,H,-w],[x,.04,-w],[x,.04,w],[-x,H,w]]])],{...yes,search:'계단 돌계단 물가 나루'}];}}

// streetlife.mjs
Object.assign(rows,streetlifeRows(yes));
// 1막 2장 · yeonmok.mjs. Roots and low bamboo stop nobody; an oak stops what a pine stops, and falls as one (hpx-scenery.mjs).
for(const [k,name] of [['a','참나무'],['b','굽은 참나무']])rows['act1-oak-'+k]=[name,'oak-'+k,[.66,.66,9],'wood',[trunkOf(oakTrunks[k].slice(1,8).map(([x,y,z,r],i)=>[x,i?y:-.1,z,r]))],{girth:.42,search:'참나무 신갈나무 나무 숲'}];
// broadleaf.mjs. A hull up to where the crown closes; the rest of a tree lets a shot through as a pine's does.
for(const [k,name,search] of [['fir','전나무','전나무 침엽수'],['fir-b','어린 전나무','전나무 침엽수'],['birch','사스래나무','사스래나무 자작나무'],['birch-b','굽은 사스래나무','사스래나무 자작나무'],['hornbeam','서어나무','서어나무'],['hornbeam-b','굽은 서어나무','서어나무'],['zelkova','느티나무','느티나무 마을'],['alder','오리나무','오리나무 물가']]){
  const line=stems[k],w=+(line[1][3]*2).toFixed(2);rows['act1-'+k]=[name,k,[w,w,+line.at(-1)[1].toFixed(1)],'wood',[trunkOf(line.slice(1,-1).map(([x,y,z,r],i)=>[x,i?y:-.1,z,r]))],{girth:+(line[1][3]*1.25).toFixed(2),search:search+' 나무 숲'}];}
for(const [k,w,d] of [['a',3.6,4],['b',3.6,4.4],['c',2.8,3.2]])rows['act1-pine-foot-'+k]=['소나무 밑동의 뿌리','pine-foot-'+k,[w,d,.4],'wood',null,{girth:.1,piers:[[0,0,.2,.2]],search:'나무뿌리 뿌리 소나무 비탈'}];
for(const [k,w,h] of [['a',1.7,.9],['b',1.2,.7]])rows['act1-sasa-'+k]=['조릿대','sasa-'+k,[w,w,h],'wood',null,{girth:.1,piers:[[0,0,.2,.2]],search:'조릿대 산죽 대 덤불'}];

// 25장 · act3-05.mjs.
{const {half:W,rise:h,n,run}=sunkStair,H=h*n,z=run/2;rows['act3-sunk-stair']=['물에 잠긴 돌계단','sunk-stair',[6.8,run,H],'stone',[clean([[[-W-.05,-.7,-z],[W+.05,-.7,-z],[W+.05,-.7,z],[-W-.05,-.7,z]],[[-W-.05,H,-z],[W+.05,H,-z],[W+.05,.02,z],[-W-.05,.02,z]]]),boxHull(-W-.5,W+.5,-z-.66,-z,H-.6,H)],{...yes,search:'계단 돌계단 물 잠긴 선창'}];}
for(const [id,{fall,legs}] of Object.entries(spans)){const {half:w,long:l,thick:t}=span,o=l+.05,ring=(a,b)=>[[-w,a,-o],[w,a,-o],[w,b,o],[-w,b,o]];rows['act3-'+id]=[fall?'널다리 한 칸 · 오르막':'널다리 한 칸',id,[2.9,2*l,fall+.4],'stone',[clean([ring(fall-t,-t),ring(fall,0)]),boxHull(-1.5,1.5,-l-.42,-l+.42,-legs,fall-t)],{...yes,search:'다리 널다리 돌다리 통돌 선창'}];}
{const {door:D,lintel:[a,b],deep:T}=shut,x=vault.span+.1,arc=[[-x,b],[-x*.8,b+.55],[-x*.5,5.35],[0,5.85],[x*.5,5.35],[x*.8,b+.55],[x,b]];rows['act3-end-wall']=['홍예 막음벽','end-wall',[2*x,1.0,5.9],'stone',[boxHull(-x,-D,-2*T,.04,-.1,b),boxHull(D,x,-2*T,.04,-.1,b),boxHull(-D,D,-2*T,.06,a,b),clean([-2*T,.02].map(z=>[[-x*.86,b,z],[x*.86,b,z],[x*.5,5.3,z],[0,5.8,z],[-x*.5,5.3,z]]))],{piers:[[-3.4,-.3,1.3,.5],[3.4,-.3,1.3,.5]],search:'석빙고 홍예 막음벽 석문 벽'}];}

export function row(id){
  const [name,model,solid,material,hulls,{support,piers,landmark,building,lit,practical,search,underfoot,girth}={}]=rows[id],[w,d,h]=solid;
  const land=id.startsWith('land-'),cave=id.startsWith('act2-')&&/hideaway|buddhas|table|sent-lamp|pins|bell-rack|house|granary|lantern|well|drying|jars|door|counter|hung|sluice|broken|axle|anvil|tools|prop|offerings|plate/.test(id);
  return {name,regionTags:land?['mountain','cave','village']:cave?['cave']:['mountain'],search,type:building?'building':landmark?'landmark':'ground',
    width:r3(w*40),height:r3(h*40),rx:r3(girth?girth*40:w*20),ry:r3(girth?girth*27.5:d*13.75),anchor:[.5,.84],movement:!!hulls,projectile:!!hulls,surfaces:['grass','dirt','path','rock'],
    act1Model:{library:'act2',model,axes:[1,1,1],solid},...(underfoot?{underfoot}:{}),...(lit||practical?{practicalLight:true}:{}),...(piers?{piers:piers.map(px)}:{}),
    ...(hulls?{physical:{material,height:Math.min(h,hollow.has(id)?1.8:h),...(support?{support:true}:{})},collisionRings:hulls}:{})};
}
// One line for each row at the end of the file, so that other hands' rows stay as
// they are. Read, changed and written in one breath.
export function writeCatalog(root){
  const file=root+'topview/editable/terrain/doodads.json',ids=Object.keys(rows),lines=ids.map(id=>`  ${JSON.stringify(id)}: ${JSON.stringify(row(id))}`);
  const mine=new RegExp('^  "('+ids.join('|')+')": \\{.*\\},?$'),kept=readFileSync(file,'utf8').trimEnd().split('\n').filter(line=>!mine.test(line));
  if(kept.pop()!=='}')throw Error('doodads.json: unexpected end');
  while(kept.at(-1)==='')kept.pop();kept[kept.length-1]=kept.at(-1).replace(/,?$/,',');
  const text=[...kept,lines.join(',\n'),'}',''].join('\n');JSON.parse(text);writeFileSync(file,text);
  console.log('doodads.json:',ids.length,'rows');
}
