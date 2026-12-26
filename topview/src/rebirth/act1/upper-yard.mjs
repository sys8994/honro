import {THREE} from '../../../characters/world-api.mjs';
import {createTree} from '../m1/hero-tree.mjs';
import {createGlow,flicker} from './glow.mjs';
import {createKeepsake} from './keepsakes.mjs';
import {createMere} from './mere.mjs';
import {createSeal} from './seals.mjs';
import {Model,raise} from './spans.mjs';
import {createThreads,ties} from './threads.mjs';

// 윗마당, as both nights find it: the one tree and its other half in the water,
// every cord there is running up into its limbs, and between the roots on the
// side nobody sees from the road the place where somebody has been sleeping.
const {lerp,clamp,smoothstep:smooth}=THREE.MathUtils,ID='great-tree';
export const GROUP={shrine:0,west:1,east:2,south:3,stones:4,hill:5,hands:6,bells:7};
const SEALS={'receiver-west':{seed:5,turn:1.32,cords:GROUP.west},'receiver-east':{seed:8,turn:-1.42,cords:GROUP.east}};
// From the middle of the trunk: between which two roots the bed is.
const BED={mat:[1.82,-3.30],turn:1.99,bowls:[[1.73,-4.13],[1.48,-4.30],[1.95,-4.33]],sock:[1.42,-3.42]};
// What the other side of the water does not show: 1 never, 2 not to a lens that looks down into it.
const kinds=new WeakMap();
function kindOf(o){
  let k=kinds.get(o);
  if(k===undefined){
    const n=o.name??'';
    k=/· shadow|cover$|eulalia|fern|grassclump|REBIRTH cloth cover/.test(n)||/water/.test(o.material?.name??'')?1:/pine_|outer hills|bodyRock|dry stone|cut_log|well|jar_stand|ruin_gate|jangseung/.test(n)?2:0;
    kinds.set(o,k);
  }
  return k;
}

// 자리: a rush mat with its corners worn through, and a quilt nobody has folded.
function bedding(folded){
  const m=new Model(),slab=(name,W,L,at,turn,rise,tone,nu=9,nv=14,lift=()=>0)=>{
    const c=Math.cos(turn),s=Math.sin(turn),grid=[];
    for(const back of [0,1])for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const u=i/nu*2-1,v=j/nv*2-1,x=u*W/2,z=v*L/2,y=at[2]+(back?0:rise)+lift(u,v)-(Math.max(Math.abs(u),Math.abs(v))>.99?rise*.5*(back?-1:1):0),k=.80+.20*Math.sin(v*31+u*3)*Math.sin(u*13);
      grid.push(m.vertex(name,[at[0]+x*c+z*s,y,at[1]-x*s+z*c],[0,back?-1:1,0],[x*1.5,z*1.5],tone.map(t=>t*k)));
    }
    const row=nu+1,one=row*(nv+1);
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*row+i;m.face(name,grid[a],grid[a+row],grid[a+row+1],grid[a+1]);m.face(name,grid[one+a],grid[one+a+1],grid[one+a+row+1],grid[one+a+row]);}
  };
  slab('HR_weave',.86,1.66,[0,0,.012],.06,.016,[.74,.64,.44]);
  // The second night it has been put away.
  if(folded){for(let k=0;k<3;k++)slab('HR_hemp',.62-.02*k,.44-.02*k,[.02,.52,.030+.052*k],.05+.03*k,.050,[.17,.21,.31],9,8,(u,v)=>.012*Math.sin(u*3+k*2)*(1-v*v));}
  else slab('HR_hemp',.80,.94,[.03,.36,.040],.16,.052,[.17,.21,.31],14,16,(u,v)=>.050*Math.max(0,Math.sin(u*4.1+v*2.2))*(1-u*u*.6)+.035*Math.sin(v*6+u*2)**2);
  slab('HR_hemp',.76,.20,[.0,-.10,.078],.13,.040,[.62,.58,.50],12,4,(u,v)=>.030*Math.sin(u*5+1)**2);
  return m;
}

// `night` 9 or 10: what differs between the two is the scene's own affair; here only the places are the same.
export function createYard({packet,props,look,ground,land,kit},wood,{hands=null,folded=false}={}){
  const {local,eave}=ties(packet),anchors=packet.campaign?.manifest?.anchors??{},site=id=>{let v=anchors[id];while(typeof v==='string')v=anchors[v];return v;};
  const group=new THREE.Group(),binder=kit?.binder,mere=createMere(land.mere),spot=packet.placements.find(p=>p.id===ID);group.name='REBIRTH 윗마당';
  const lamp=createGlow({size:[.62,.62],core:.09,power:.42,intensity:5}),souls=Object.keys(SEALS).map(()=>[0,1,2].map(()=>createGlow({size:[.46,.60],color:[.56,.62,.52],core:.05,power:.26,intensity:1.6})));
  const seals={},lit={},cordEnds={},feet=new Map(),owned=[lamp,...souls.flat()],focus=new THREE.Vector3();
  let tree=null,cords=null,renderer=null,world=null,clock=0,hollow=null,parted=0;
  if(wood)props.hidden.add(ID);

  function build(){
    tree=createTree(wood,{binder,look,ground,at:[spot.x,spot.y],yaw:spot.rotation??0,scale:spot.scale??1,litter:false,tone:[.76,.65,.52]});
    group.add(tree.group);
    const foot=tree.group.position.y,limbs=new Map(wood.limbs.map(l=>[l.name,l.at])),h=(x,y)=>ground.height(x,y);
    // Under limb `name`, at its n-th mark, `aside` round it.
    const limb=(name,n,aside=0)=>{const [x,y,z,r]=limbs.get(name)[n];return [spot.x+x+aside,spot.y+z,foot+y-r*.55];};
    const cairn=(id,up=1.02)=>local(id,0,up,0),rows=[],row=(a,b,group,more)=>rows.push({a,b,group,...more});
    const near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),sag=(a,b,k=.022)=>near(a,b)*k;
    const run=(a,b,group,{knots=[.3,.62],bells=[],k}={})=>row(a,b,group,{sag:sag(a,b,k),knots,bells});
    // To the house she keeps, and to and fro across its door.
    [['low-nw',5,-1.1],['low-nw',4,-.55],['low-w',5,-.1],['low-w',4,.45],['low-nw',3,1.0]].forEach(([n,i,u],k)=>run(limb(n,i,.12*k),local('shrine',-u,2.02,-1.12),GROUP.shrine,{bells:k%2?[.93]:[.90,.96]}));
    for(const [a,b,c,d] of [[-.86,.56,.86,1.50],[-.86,1.22,.86,.80],[-.86,1.72,.86,1.08],[-.86,.92,.86,1.82],[-.86,1.48,.86,.52]])row(local('shrine',a,b,-1.02),local('shrine',c,d,-1.02),GROUP.shrine,{sag:.03,knots:[.48],bells:[.52]});
    // To what is left standing on either side of the yard.
    for(const [n,i,id,k] of [['low-w',5,'west-cairn-a',0],['low-sw',5,'west-cairn-a',1],['low-w',3,'west-cairn-b',0]])run(limb(n,i),cairn(id,1.0-.1*k),GROUP.west,{bells:[.2,.8]});
    run(limb('low-sw',4),local('west-lantern',0,1.52,0),GROUP.west);
    for(const [n,i,id,k] of [['low-e',5,'east-cairn',0],['low-ne',5,'east-cairn',1],['low-e',4,'east-lantern',0]])run(limb(n,i),id==='east-lantern'?local(id,0,1.52,0):cairn(id,1.0-.1*k),GROUP.east,{bells:[.2,.8]});
    // Down over the rim, to every roof in the village below it.
    run(limb('low-s',5),cairn('rim-cairn-a'),GROUP.south,{bells:[.12,.9]});run(limb('low-s',4),cairn('rim-cairn-b'),GROUP.south,{bells:[.9]});
    run(limb('low-se',5),cairn('rim-cairn-b',.9),GROUP.south);run(limb('low-sw',5,.1),local('south-lantern-a',0,1.6,0),GROUP.south);run(limb('low-se',4),local('south-lantern-b',0,1.6,0),GROUP.south);
    run(cairn('rim-cairn-a'),local('yard-well',0,1.9,0),GROUP.south,{bells:[.5]});
    run(local('yard-well',0,1.9,0),[17.2,86.0,h(17.2,86.0)+1.9],GROUP.south,{k:.03});run(cairn('rim-cairn-b'),[64.4,75.6,h(64.4,75.6)+2.2],GROUP.south);
    // To the stones in the water, and out through the pass.
    for(const [n,i,x,y,z] of [['low-sw',3,43.2,49.4,1.05],['low-se',3,71.6,49.2,1.2],['low-ne',3,67.6,30.4,1.3],['low-ne',2,67.6,30.4,.9]])run(limb(n,i),[x,y,land.mere.level+z],GROUP.stones,{knots:[.5]});
    run(cairn('east-cairn'),local('pass-post-a',0,1.7,0),GROUP.stones,{bells:[.3,.7]});
    // The one that came along the back of the hill from the turned posts.
    run(cairn('west-cairn-a'),[17.4,61.4,h(17.4,61.4)+2.4],GROUP.hill,{k:.03});run(cairn('west-cairn-b'),[16.6,22.0,h(16.6,22.0)+2.4],GROUP.hill,{k:.03});
    // Little bells by the head of the bed. A thief, or a wind, would ring them.
    for(const [n,i,x,down] of [['low-n',0,-.5,4.2],['low-n',1,.15,4.5],['low-n',1,.5,3.9],['low-nw',1,.3,4.6],['low-ne',1,-.4,3.6]]){const a=limb(n,i,x);row(a,[a[0]+.02,a[1]+.02,a[2]-down],GROUP.bells,{sag:0,knots:[.7],bells:[.72,.86,.985]});}
    if(hands)hands({row,run,limb,foot});
    cords=createThreads(rows);group.add(cords.mesh);
    for(const [id,{seed,turn,cords:c}] of Object.entries(SEALS)){
      const at=site(id);if(!at)continue;
      seals[id]=createSeal({kind:'soul',at:[at[0],at[1],h(...at)],turn,seed},ground);group.add(seals[id].mesh);
      cordEnds[id]=rows.filter(r=>r.group===c).slice(0,3).map(r=>({a:r.a,b:r.b,sag:r.sag}));
    }
    sleep(h);
    for(const g of [lamp,...souls.flat()])group.add(g.mesh);
  }
  // Between the roots, with the trunk at its back and the open water at its feet.
  function sleep(h){
    hollow=new THREE.Group();hollow.name='REBIRTH bed between roots';hollow.position.set(spot.x,0,spot.y);group.add(hollow);
    const put=(o,[x,y],turn=0)=>{o.position.set(x,h(spot.x+x,spot.y+y),y);o.rotation.y=turn;o.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true;});hollow.add(o);};
    if(binder){const bed=raise(bedding(folded),binder,'bed');owned.push(bed);put(bed.group,BED.mat,BED.turn);}
    // Three days of it, brought up by somebody and not touched. And the other one of a pair.
    for(const [i,at] of BED.bowls.entries()){const bowl=createKeepsake('bowl',{at:[0,0,0]});owned.push(bowl);put(bowl.mesh,at,i*1.9);}
    const sock=createKeepsake('sock',{at:[0,0,0]});owned.push(sock);put(sock.mesh,BED.sock,.7);
  }
  const mid=(e,t)=>[lerp(e.a[0],e.b[0],t),lerp(e.a[1],e.b[1],t),lerp(e.a[2],e.b[2],t)-4*t*(1-t)*e.sag];
  return {
    group,mere,glass:mere.glass,seals,lit,
    get tree(){return tree;},get cords(){return cords;},
    mount(into,by){renderer=by;world=into;if(!tree)build();into.add(group);},
    // `installed(id)`: is that 받이진 laid.
    update(b,step,camera,app,{installed=()=>false}={}){
      clock+=step;
      for(const [i,id] of Object.keys(SEALS).entries()){
        const on=installed(id);lit[id]=lit[id]===undefined?(on?1:0):clamp(lit[id]+(on?step/2.6:-1),0,1);
        const v=lit[id],fill=smooth(v,.35,1);seals[id]?.drawn(smooth(v,0,.6));seals[id]?.lit(fill*(.82+.10*Math.sin(clock*1.1+i)),clock);
        cords?.pull(SEALS[id].cords,{slack:.75*smooth(v,.4,1),shiver:lerp(.0055,.0012,v)});
        // What hung on those cords comes down along them, one after the other, into the ring.
        souls[i].forEach((g,k)=>{
          const t=(clock*.055+k/3+i*.17)%1,e=cordEnds[id]?.[k%(cordEnds[id]?.length||1)];
          if(!e||fill<=0){g.show(null);return;}
          const to=site(id),p=t<.78?mid(e,t/.78):null,q=mid(e,1),u=(t-.78)/.22,at=p??[lerp(q[0],to[0],u),lerp(q[1],to[1],u),lerp(q[2],seals[id].mesh.position.y+.08,u)];
          g.show([at[0],at[1],at[2]+.03*Math.sin(clock*2+k)],fill*smooth(t,0,.08)*(1-smooth(t,.93,1))*(.75+.25*Math.sin(clock*1.7+k*2)));
        });
      }
      cords?.update(camera,renderer?.domElement.height??720);
      // Whoever wades leaves rings behind; nothing else moves the water.
      for(const [id,e] of app?.scene?.actors3d?.entries??[]){
        const p=e.root?.position;if(!p||!e.root.visible)continue;
        const last=feet.get(id);if(!last){feet.set(id,{x:p.x,z:p.z,side:1});continue;}
        const d=Math.hypot(p.x-last.x,p.z-last.z);
        if(d>.62){if(d<4&&p.y<mere.level&&mere.wet(p.x,p.z)){last.side*=-1;mere.stir(p.x+.08*last.side,p.z,clamp(.55+d*.4,0,1));}last.x=p.x;last.z=p.z;}
      }
      mere.update(step);
    },
    light(strength){const at=hollow&&packet.placements.find(p=>p.id==='hollow-light');if(at&&strength>0)lamp.show([at.x,at.y,at.z+.12],strength*flicker(clock,2));else lamp.show(null);},
    view(time,camera,above){
      if(!tree)return;
      // Behind the trunk it is the trunk itself that stands before the lens.
      const back=above&&above.z<spot.y-1.2&&Math.hypot(above.x-spot.x-1.4,above.z-spot.y+4)<4.6?1:0;
      parted=clamp(parted+clamp(back-parted,-.05,.05),0,1);tree.part(parted);
      tree.update(time,camera,above);
      const w=tree.uniforms.crownFocus.value,held=w.w;
      mere.draw(renderer,world,camera,{time,hide:(o,steep)=>{const k=kindOf(o);return k===1||k===2&&steep;},before(){w.w=0;},after(){w.w=held;}});
    },
    dispose(){group.removeFromParent();for(const o of owned)o.dispose?.();for(const s of Object.values(seals))s.dispose();cords?.dispose();tree?.dispose();mere.dispose();},
  };
}
