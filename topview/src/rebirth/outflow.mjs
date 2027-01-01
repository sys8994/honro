import {THREE} from '../../characters/world-api.mjs';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,smoothstep=(v,a,b)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const EDGE=2;               // points that lie inside the map
// A river that leaves the map runs on between the outer hills until the haze
// has it: the same bed, the same width, the same water.
// `rivers`: lines of [east, south, half width, pace], as the land remembers them.
export function createOutflow(water,rivers,[x0,y0,x1,y1]){
  const beyond=(x,y)=>Math.max(x0-x,x-x1,y0-y,y-y1),runs=[];
  const wetAt=(x,y,level)=>{for(let i=0;i<water.length;i+=3)if(Math.abs(water[i+1]-level)<.3&&(water[i]-x)**2+(water[i+2]-y)**2<2)return true;return false;};
  if(water)for(const line of rivers??[])for(const list of [line,[...line].reverse()]){
    const last=list.at(-1);if(beyond(last[0],last[1])<=0||last[2]<1)continue;
    let k=list.length-1;while(k>0&&beyond(list[k-1][0],list[k-1][1])>0)k--;
    if(!k)continue;
    const a=list[k-1],b=list[k],da=-beyond(a[0],a[1]),db=beyond(b[0],b[1]),t=da/(da+db||1),mouth=a.map((v,i)=>lerp(v,b[i],t));
    // How high the water stands where it goes out.
    let level=null,near=(mouth[2]+3)**2;
    for(let i=0;i<water.length;i+=3){const d=(water[i]-mouth[0])**2+(water[i+2]-mouth[1])**2;if(d<near){near=d;level=water[i+1];}}
    // A stream that has sunk into its gravel before the edge does not rise again beyond it.
    if(level===null||!wetAt(mouth[0],mouth[1],level))continue;
    // Out over the edge squarely, then as it likes.
    const out=[mouth[0]-clamp(mouth[0],x0+.5,x1-.5),mouth[1]-clamp(mouth[1],y0+.5,y1-.5)],square=Math.atan2(out[1],out[0]);
    const own=Math.atan2(b[1]-a[1],b[0]-a[0]),turn=Math.atan2(Math.sin(own-square),Math.cos(own-square))*.6,seed=mouth[0]*.7+mouth[1];
    const points=[];let [x,y,half,pace]=mouth;x-=Math.cos(square)*3;y-=Math.sin(square)*3;
    for(let s=-3;s<=74;s+=1.5){
      points.push([x,y,half*(1+.16*Math.sin(s*.21+seed)*smoothstep(s,0,8)),pace]);
      const angle=square+(turn+.62*Math.sin(s*.045+seed)-.62*Math.sin(seed))*smoothstep(s,1,16);x+=Math.cos(angle)*1.5;y+=Math.sin(angle)*1.5;
    }
    // Upstream the list runs against the water.
    runs.push({points,level,back:list!==line});
  }
  const nearest=(run,x,y)=>{
    let best=Infinity,at=0;const p=run.points;
    for(let i=1;i<p.length;i++){const [ax,ay]=p[i-1],dx=p[i][0]-ax,dy=p[i][1]-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1),d=(x-ax-dx*t)**2+(y-ay-dy*t)**2;if(d<best){best=d;at=i-1+t;}}
    const i=Math.min(p.length-2,at|0);return [Math.sqrt(best),lerp(p[i][2],p[i+1][2],at-i),at/(p.length-1)];
  };
  return {
    runs,
    // The hills open for it. `d`: distance from the map, whose own edge stays as cut.
    // `edge`: how high that is where it is nearest.
    carve(x,y,h,d,edge){
      for(const run of runs){
        const [off,half,along]=nearest(run,x,y);if(off>half+20)continue;
        const shore=lerp(Math.max(h,run.level+.7),h,smoothstep(off,half+7,half+20)),bed=run.level-1.7*(1-(off/(half+1))**2*.6);
        const cut=lerp(bed,shore,smoothstep(off,half*.72,half+2.2+Math.min(5,Math.max(0,h-run.level)*.55)));
        h=lerp(h,cut,smoothstep(d,0,1.5)*(1-smoothstep(along,.88,1)));
        // Where the river brushes the side of the map before it leaves, the
        // land lies down to it there; `mesh` brings the water that far.
        const downstream=along*77-3;
        h=Math.min(h,run.level+(d-1.8-.45*Math.sin(x*.5+y*.7))*.3+12*(smoothstep(edge,run.level-.25,run.level+1.2)+smoothstep(downstream,0,4)));
      }
      return h;
    },
    // The map's own water takes its last cells for a lip it falls from, and
    // foamed there in a line. Here it is the same river before and after.
    join(water){
      const {position,waterShore,waterImpact,terrainField,waterRibbon,waterVelocity,waterCurrent}=water?.geometry.attributes??{};if(!runs.length||!waterShore)return;
      const touched=new Set();
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),y=position.getZ(i);if(beyond(x,y)<-7)continue;
        for(const run of runs){
          const [off,half]=nearest(run,x,y),mouth=run.points[0],reach=Math.hypot(x-mouth[0],y-mouth[1]);if(off>half+.5&&reach>half+4)continue;
          if(beyond(x,y)>=-5){
            // The cells' own steps give way to the line of the banks outside.
            const k=off/(half+1),own=Math.max(waterShore.getX(i),off<half+.5&&!(terrainField?.getW(i)<.2)?smoothstep(half+1-off,0,1.2):0);
            const near=smoothstep(beyond(x,y),-5,-1),past=1-smoothstep(k,1.05,1.25);
            waterShore.setX(i,lerp(own,clamp(1.25-k,0,1)*past,near));touched.add(waterShore);
            if(terrainField){terrainField.setW(i,terrainField.getW(i)*lerp(1,past,near));touched.add(terrainField);}
          }
          // Its second current is how broken the surface is.
          if(waterCurrent?.getY(i)>0){waterCurrent.setXY(i,Math.abs(mouth[3]),0);touched.add(waterCurrent);}
          if(waterImpact?.getX(i)>0){waterImpact.setX(i,waterImpact.getX(i)*smoothstep(-beyond(x,y),0,6));touched.add(waterImpact);}
          if(waterRibbon&&waterRibbon.getY(i)>-9){
            const a=run.points[0],b=run.points[2],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,pace=mouth[3]*(run.back?-1:1);
            waterRibbon.setXYZ(i,0,-10,0);terrainField?.setZ(i,0);waterVelocity?.setXY(i,(b[0]-a[0])/l*pace,(b[1]-a[1])/l*pace);
            for(const v of [waterRibbon,terrainField,waterVelocity])if(v)touched.add(v);
          }
          // Along the banks it slows as it does outside.
          if(waterVelocity&&waterCurrent&&beyond(x,y)>=-5){
            const k=Math.min(1.25,off/(half+1)),vx=waterVelocity.getX(i),vy=waterVelocity.getY(i),speed=Math.hypot(vx,vy),want=Math.abs(mouth[3])*Math.max(.12,1-k*k*.8);
            if(speed>.001){
              const to=lerp(1,want/speed,smoothstep(beyond(x,y),-5,0));
              waterVelocity.setXY(i,vx*to,vy*to);waterCurrent.setX(i,waterCurrent.getX(i)*to);touched.add(waterVelocity).add(waterCurrent);
            }
          }
        }
      }
      for(const attribute of touched)attribute.needsUpdate=true;
    },
    mesh(ground,material){
      if(!runs.length||!material)return null;
      const pos=[],field=[],shore=[],current=[],velocity=[],index=[],across=[-1.25,-1,-.72,-.36,0,.36,.72,1,1.25];
      for(const {points,level,back} of runs){
        const first=pos.length/3;
        // From the very edge on: two sheets over one another foam twice.
        points.forEach(([x,y,half,pace],i)=>{
          if(i<EDGE)return;
          const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l;
          for(const k of across){
            const px=x-dy*(half+1)*k,py=y+dx*(half+1)*k,depth=Math.max(0,level-ground.height(px,py)),speed=pace*Math.max(.12,1-k*k*.8)*(back?-1:1);
            pos.push(px,level-.012,py);field.push(3,0,0,depth);shore.push(clamp(1.25-Math.abs(k),0,1)*smoothstep(depth,0,.35));current.push(Math.abs(speed),0);velocity.push(dx*speed,dy*speed);
          }
        });
        const n=across.length;for(let i=0;i<points.length-1-EDGE;i++)for(let j=0;j<n-1;j++){const a=first+i*n+j,b=a+n;index.push(a,a+1,b,b,a+1,b+1);}
        // The water beside the map, up to the bank `carve` lays there.
        const run={points},[px0,py0,w,pace]=points[0],beside=[0,1,2,3.4];
        for(const [ax,ay,bx,by,ox,oy] of [[x0,y0,x0,y1,-1,0],[x1,y0,x1,y1,1,0],[x0,y0,x1,y0,0,-1],[x0,y1,x1,y1,0,1]]){
          const steps=Math.ceil(Math.hypot(bx-ax,by-ay)),rows=[],own=Math.abs(ox?points[EDGE][0]-ax:points[EDGE][1]-ay)<.6;
          for(let i=0;i<=steps;i++){
            const x=lerp(ax,bx,i/steps),y=lerp(ay,by,i/steps),[off,half]=Math.hypot(x-px0,y-py0)>w+24?[Infinity,0]:nearest(run,x,y);
            rows.push(off===Infinity||own&&off<(half+1)*1.25-.5||!wetAt(x,y,level)?null:pos.length/3);
            if(rows[i]===null)continue;
            for(const k of beside){
              const px=x+ox*k,py=y+oy*k,depth=Math.max(0,level-ground.height(px,py));
              pos.push(px,level-.012,py);field.push(3,0,0,depth);shore.push(smoothstep(depth,0,.35));current.push(Math.abs(pace)*.12,0);velocity.push(0,0);
            }
          }
          const m=beside.length;
          for(let i=0;i<steps;i++)if(rows[i]!==null&&rows[i+1]!==null)for(let j=0;j<m-1;j++){
            const a=rows[i]+j,b=rows[i+1]+j;
            // Whichever way round looks up.
            if((ay===by?1:-1)*(ox+oy)>0)index.push(a,a+1,b,b,a+1,b+1);else index.push(a,b,a+1,b,b+1,a+1);
          }
        }
      }
      const g=new THREE.BufferGeometry(),set=(name,list,size)=>g.setAttribute(name,new THREE.Float32BufferAttribute(list,size)),count=pos.length/3;
      set('position',pos,3);set('normal',Array.from({length:count*3},(_,i)=>i%3===1?1:0),3);set('uv',new Array(count*2).fill(0),2);set('terrainField',field,4);
      set('waterShore',shore,1);set('waterImpact',new Array(count).fill(0),1);set('waterCurrent',current,2);set('waterVelocity',velocity,2);set('waterRibbon',new Array(count*3).fill(0),3);g.setIndex(index);
      const mesh=new THREE.Mesh(g,material);mesh.name='REBIRTH outflow';mesh.raycast=()=>{};mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;return mesh;
    },
  };
}
