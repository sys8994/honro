// 돌아오는 빈 상여. A red cord runs along the back of the hill from post to post and
// the bier hangs in it like a ferry; from either post it goes on, over the hollow
// behind the hill, to whoever holds it. Whoever carries the bier leaves only
// footprints. Beyond the turned posts of that hollow nothing stirs at all.
import {THREE} from '../../../../characters/world-api.mjs';
import {createPackBell} from '../../m1/pack-bell.mjs';
import {treadCrops} from '../crops.mjs';
import {createGlow} from '../glow.mjs';
import {watchPost} from '../snapped.mjs';
import {createTether} from '../threads.mjs';

const {smoothstep:smooth,lerp,clamp}=THREE.MathUtils,POSTS=['bier-knot-0','bier-knot-1'];
// Where both cords leave the hollow, and the line of posts one step short of it.
const NORTH=[58.6,-14],LINE=6.4,STEP=1.32,CORD=112;
// The cards, by their rows: until when it goes alone, and the last talk.
const ALONE='08-1',COMPANY=9,FREE='08-M',LAST='08-2',ROWS={down:0,carry:4,shut:7,over:11};
const STORE={id:'bier-store',door:[1.545,.24,1.27],open:1.95};
const LAMPS={'east-lantern':'supply-lamp-east','west-lantern':'supply-lamp-west','yard-lantern':'supply-lamp-yard'};

// A cord drawn tight over whatever stands in its way: the upper hull of the
// ground between its ends. Rows are [run, east, south, floor].
function drawn(rows,from,to,sag){
  const last=rows.length-1,z=i=>i===0?from:i===last?to:rows[i][3],hull=[];
  for(let i=0;i<=last;i++){
    while(hull.length>1){const [a,b]=hull.slice(-2);if((z(b)-z(a))*(rows[i][0]-rows[a][0])>(z(i)-z(a))*(rows[b][0]-rows[a][0]))break;hull.pop();}
    hull.push(i);
  }
  const out=[];
  for(let h=1;h<hull.length;h++){
    const a=hull[h-1],b=hull[h],long=rows[b][0]-rows[a][0]||1;
    for(let i=a;i<b;i++){const t=(rows[i][0]-rows[a][0])/long;out.push(Math.max(i?rows[i][3]:-1e9,lerp(z(a),z(b),t)-sag*long*4*t*(1-t)));}
  }
  out.push(to);return out;
}

export function createScene({packet,kit,ground}){
  const manifest=packet.campaign?.manifest??{},anchors=manifest.anchors??{},spot=id=>anchors[id],group=new THREE.Group();group.name='REBIRTH 빈 상여';
  const ridge=Object.keys(anchors).filter(k=>/^ridge-\d$/.test(k)).sort().map(spot),hidden=Object.keys(manifest.beats?.boss?.company??{});
  const bell=createPackBell(),glow=createGlow({size:[1.05,1.35],color:[.46,.60,.82],core:.05,power:.34,intensity:5});
  const along=[createTether(CORD),createTether(CORD)],away=[createTether(64),createTether(64)],line=[];
  const posts=POSTS.map((id,i)=>watchPost(kit,'binding_post',id,{height:.62,length:1.36,toward:[i?-.35:.35,-1]}));
  const own=kit?.unit('village_bier'),doors=[1,-1].map(()=>kit?.body('store_door')).filter(Boolean),store=packet.placements.find(p=>p.id===STORE.id);
  const gone=[-1,-1],at=new THREE.Vector3(),last=new THREE.Vector3(NaN),lamp={},feet=[];
  let built=false,length=0,renderer=null,clock=0,row=-1,since=0,wait=0,walked=0,alive=1,still=1,shut=0,went=null;

  const top=i=>{const [x,y]=spot(POSTS[i]);return [x,y,ground.height(x,y)+1.06];};
  function build(){
    built=true;
    for(let i=1,run=0;i<ridge.length;i++){
      const [a,b]=[ridge[i-1],ridge[i]],long=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(long/.7);
      for(let k=i>1?1:0;k<=n;k++){const x=lerp(a[0],b[0],k/n),y=lerp(a[1],b[1],k/n);line.push([run+long*k/n,x,y,ground.height(x,y)+.05]);}
      run+=long;length=run;
    }
    away.forEach((cord,i)=>{
      const [x,y,z]=top(i),n=60,rows=Array.from({length:n+1},(_,k)=>{const t=k/n,u=lerp(NORTH[0],x,t),v=lerp(NORTH[1],y,t);return [t*Math.hypot(x-NORTH[0],y-NORTH[1]),u,v,ground.height(u,v)+.25];}),h=drawn(rows,rows[0][3]+.3,z,.004);
      cord.lay(rows.map((r,k)=>[r[1],r[2],h[k]]));group.add(cord.mesh);
    });
    for(const cord of along)group.add(cord.mesh);
    group.add(glow.mesh);for(const p of posts)if(p)group.add(p.group);
    if(own){own.visible=false;own.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});group.add(own);}
    if(store)doors.forEach((door,i)=>{
      const side=i?-1:1,s=store.scale??1,c=Math.cos(store.rotation),k=Math.sin(store.rotation),x=-STORE.door[0]*side*s,z=STORE.door[2]*s;
      door.position.set(store.x+x*c+z*k,store.z+STORE.door[1]*s,store.y-x*k+z*c);door.scale.setScalar(s);door.userData.side=side;group.add(door);
    });
  }
  const swing=open=>{for(const door of doors)door.rotation.y=store.rotation+(door.userData.side>0?-open:Math.PI+open);};
  // How far along the hill it is, and how far beside the line.
  function run(x,y){
    let best=1e9,s=0;
    for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],ux=b[1]-a[1],uy=b[2]-a[2],t=clamp(((x-a[1])*ux+(y-a[2])*uy)/(ux*ux+uy*uy||1),0,1),d=Math.hypot(x-a[1]-ux*t,y-a[2]-uy*t);if(d<best){best=d;s=lerp(a[0],b[0],t);}}
    return s;
  }
  function lay(i,end,loose){
    const [x,y,z]=top(i),far=i?length:0,s=run(end[0],end[1]),rows=line.filter(r=>i?r[0]>s+.4:r[0]<s-.4),drift=posts[i]?.broken?posts[i].drift(1.0):null;
    if(i)rows.reverse();
    const post=[far,x+(drift?.x??0),y+(drift?.z??0),0],hold=[s,end[0],end[1],0],near=rows.at(-1);
    const all=[post,...rows.slice(1),hold].map(r=>[Math.abs(r[0]-far),r[1],r[2],r[3]]);
    // Beside the middle of the hill the bier may stand a step off: the cord follows it there.
    if(near)for(const r of all.slice(1,-1)){const k=smooth(1-Math.abs(r[0]-all.at(-1)[0])/6,0,1);r[1]+=(end[0]-near[1])*k*.6;r[2]+=(end[1]-near[2])*k*.6;}
    const h=drawn(all,z+(drift?.y??0),end[2],.0035);
    along[i].lay(all.map((r,k)=>[r[1],r[2],k&&k<all.length-1?lerp(h[k],r[3]-.02,loose):lerp(h[k],Math.min(h[k],ground.height(r[1],r[2])+.04),loose)]));
  }
  return {
    mount(world,by){renderer=by;if(!built)build();world.add(group);},
    update(battle,dt,camera,app,paused){
      const actors=app?.scene?.actors3d?.entries,cut=app?.scene?.cutscene,card=cut?.card.id,index=card?cut.index:-1;
      if(!battle||!built)return;
      const step=paused?0:dt;clock+=step;bell.prepare(app);
      const key=card+':'+index;if(key!==row){row=key;since=0;}since+=step;
      const unit=battle.units?.find(u=>u.id==='boss'),entry=actors?.get('boss'),dead=!unit||!(unit.hp>0),closing=card===LAST;
      if(card===ALONE&&index<COMPANY)for(const id of hidden){const e=actors?.get(id);if(e)e.root.visible=false;}
      // Lamps nobody has come up to light; once lit they are left burning.
      for(const [id,marker] of Object.entries(LAMPS)){const lit=!!battle.honroMarkers?.find(m=>m.id===marker)?.collected||closing&&index>=ROWS.shut&&id==='yard-lantern';lamp[id]=clamp((lamp[id]??(lit?1:0))+(lit?step/1.4:-1),0,1);}
      for(const [i,p] of posts.entries()){
        p?.update(app,battle,step);
        const over=!(battle.units?.find(u=>u.id===POSTS[i])?.hp>0);
        if(!over)gone[i]=-1;else if(gone[i]<0){gone[i]=step>0&&went===battle?0:99;if(!gone[i]){const [x,y,z]=top(i);bell.ring(app,'tug',{x:lerp(x,NORTH[0],.6),y:z,z:lerp(y,NORTH[1],.6)},camera.position,camera,1.2);}}
        else gone[i]+=step;
      }
      went=battle;
      alive=clamp(alive+(dead?-step/1.3:1),0,1);
      const pixels=renderer?.domElement.height??720;
      feet.length=0;
      if(entry){
        const root=entry.root,yaw=root.rotation.y,ahead=[Math.sin(yaw),Math.cos(yaw)],lift=(entry.borne?.load?.position.y??0)+.14;
        at.copy(root.position);
        const moved=Number.isFinite(last.x)?Math.hypot(at.x-last.x,at.z-last.z):0;last.copy(at);
        const place=(x,z,y=0)=>[at.x+x*ahead[1]+z*ahead[0],at.z-x*ahead[0]+z*ahead[1],at.y+y];
        // The hand bell keeps its time, as it did when somebody walked in front of it.
        wait=Math.max(0,wait-step);walked=step>0&&moved<2&&moved/step>.12?walked+step:0;
        if(!dead&&walked>.15&&wait<=0){bell.ring(app,'bier',{x:at.x,y:at.y+1.3,z:at.z},camera.position,camera,1);wait=STEP;}
        if(!dead)for(const x of [-.98,.98])for(const [k,z] of [-1.45,-.1,1.25].entries()){const [u,v]=place(x,z+.22*Math.sin((entry.borne?.phase??0)+k*2+x));feet.push([u,v,.50]);}
        glow.show(place(0,-.1,lift+.95+.03*Math.sin(clock*.9)),(closing?0:alive)*(.80+.20*Math.sin(clock*1.7)*Math.sin(clock*.61)));
        // The last cord is let go before one's eyes: it stays, slack, until somebody looks.
        const waits=gone[0]>=0&&gone[1]>=0&&(card===FREE?!index:!battle.honroState?.flags?.['event:let-go']);
        for(const i of [0,1]){
          const loose=gone[i]<0?0:smooth(gone[i],0,.45),left=gone[i]<0?1:1-smooth(gone[i],.7,2.6),north=gone[i]<0?1:1-smooth(waits?card===FREE&&!index?.6+since:0:gone[i],waits?.6:2.2,waits?3.2:5.6);
          along[i].mesh.visible=left>.004&&!(dead&&gone[i]<0&&closing);away[i].mesh.visible=north>.004;
          if(along[i].mesh.visible){
            const [px,py]=spot(POSTS[i]),end=[1,-1].map(s=>place(.46,1.72*s,lift+.30)).sort((a,b)=>Math.hypot(a[0]-px,a[1]-py)-Math.hypot(b[0]-px,b[1]-py))[0];
            lay(i,end,loose);
          }
          const pull=gone[i]<0?.0025+.010*Math.min(1,walked):.002;
          along[i].pull({shiver:pull,length:left});away[i].pull({shiver:pull*.8,slack:.8*loose,length:north});
          along[i].update(camera,pixels);away[i].update(camera,pixels);
        }
        if(closing)root.visible=false;
      }else glow.show(null);
      treadCrops(app?.engine,camera,feet);
      // The last talk: it is set down, carried, and shut in.
      if(own){
        own.visible=closing;
        if(closing&&store){
          const long=store.rotation+Math.PI/2,s=store.scale??1;
          if(index>=ROWS.carry&&index<ROWS.shut){
            const a=actors?.get('p-knight')?.root.position,b=actors?.get('p-archer')?.root.position;
            if(a&&b){own.position.lerpVectors(a,b,.5);own.position.y+=.42+.012*Math.sin(clock*5.2);own.rotation.set(Math.atan2(b.y-a.y,Math.hypot(a.x-b.x,a.z-b.z)),Math.atan2(a.x-b.x,a.z-b.z),.012*Math.sin(clock*2.6),'YXZ');}
          }else if(index>=ROWS.shut){
            own.position.set(store.x-.10*Math.sin(store.rotation),store.z+.285,store.y-.10*Math.cos(store.rotation));own.rotation.set(0,long,0);
          }else{
            const [x,y]=spot('courtyard'),fall=index>ROWS.down?1:smooth(since,.7,1.7);
            own.position.set(x-.4,ground.height(x-.4,y+.2)+.01+.50*(1-fall*fall),y+.2);own.rotation.set(0,long+.12,0);
            glow.show([x-.4,y+.2,own.position.y+1.36],index>ROWS.down?0:1-smooth(since,.4,2.6));
          }
        }
      }
      shut=closing&&index>ROWS.shut?1:closing&&index===ROWS.shut?smooth(since,1.3,4.0):0;
      if(store)swing(lerp(STORE.open,.0,shut)+(shut?0:.02*Math.sin(clock*.7)));
      // One step past the turned posts, and there is no wind and no cricket.
      const who=closing?'p-archer':app?.engine?.active?.side===0?app.engine.active.id:'p-archer',p=actors?.get(who)?.root.position;
      const quiet=!!p&&p.z<LINE&&Math.abs(p.x-58)<13&&p.y<9;
      still=clamp(still+(quiet?-step/.35:step/.9),0,1);
    },
    stir:()=>still,
    level:id=>id in LAMPS?lamp[id]??0:undefined,
    air:()=>glow.air(),
    hush(){bell.still();},
    dispose(){bell.dispose();glow.dispose();for(const c of [...along,...away])c.dispose();for(const p of posts)p?.dispose();group.removeFromParent();},
  };
}
