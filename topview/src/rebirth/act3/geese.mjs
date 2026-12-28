import {THREE} from '../../../characters/world-api.mjs';
import {curve,Model,noise,round,sweep} from '../m1/hero-mesh.mjs';

// 기러기. They winter on the sand of the river. Some feed, some sleep, one or two always look. Whoever comes nearer than
// `shy` metres puts all of them up at once; they draw out into a line and go down the river to the west.
const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const BROWN=[.215,.175,.130],PALE=[.46,.43,.38],DARK=[.085,.070,.058],BILL=[.40,.19,.05],tone=(c,v)=>c.map(k=>k*v),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const M='goose',coat=(t,j)=>t<.12?tone(PALE,1.5):mix(tone(BROWN,.72+.5*noise(t*16,j*.9,3)),PALE,smooth(Math.abs(j-4.5),2.6,.6)*.45);
function hull(m,y,flat=1){sweep(m,M,curve([[0,y+.05,-.40],[0,y+.02,-.26],[0,y-.02,-.04],[0,y+.01,.16],[0,y+.06,.27]],.04),{ring:round(9),size:t=>[.018+.125*Math.pow(Math.sin(Math.min(1,t*.86+.07)*Math.PI),.75),.014+.115*flat*Math.pow(Math.sin(Math.min(1,t*.86+.07)*Math.PI),.8)],tint:coat});return m;}
function neck(m,line,to){sweep(m,M,curve(line,.035),{ring:round(7),size:t=>.052-.024*t,tint:t=>mix(tone(BROWN,1.05),DARK,t*.8)});const [x,y,z]=line.at(-1);
  sweep(m,M,[[x-to[0]*.045,y-to[1]*.045,z-to[2]*.045],[x,y,z],[x+to[0]*.05,y+to[1]*.05,z+to[2]*.05]],{ring:round(7),size:t=>.018+.022*Math.sin(t*3.1),tint:()=>tone(DARK,1.1)});sweep(m,M,[[x+to[0]*.04,y+to[1]*.04,z+to[2]*.04],[x+to[0]*.12,y+to[1]*.12-.006,z+to[2]*.12]],{ring:round(5),size:t=>.020*(1-.6*t),tint:()=>BILL});return m;}
const legs=m=>{for(const s of [-1,1])sweep(m,M,[[s*.05,.24,-.02],[s*.055,.10,.01],[s*.06,-.03,.02]],{ring:round(4),size:()=>.012,tint:()=>BILL});return m;};
const poses=[()=>neck(legs(hull(new Model(),.34)),[[0,.40,.22],[0,.50,.30],[0,.62,.29],[0,.72,.30]],[0,-.05,1]),()=>neck(legs(hull(new Model(),.34)),[[0,.40,.22],[0,.36,.36],[0,.20,.44],[0,.09,.49]],[0,-.75,.66]),()=>neck(hull(new Model(),.12,1.05),[[0,.17,.20],[0,.27,.25],[0,.31,.16],[0,.27,.02]],[.3,-.3,-.9])];
const aloft=()=>neck(hull(new Model(),0,.85),[[0,.06,.24],[0,.10,.36],[0,.10,.50],[0,.09,.60]],[0,-.03,1]);
function wing(outer){const m=new Model(),n=7,rows=3,grid=[];for(let i=0;i<=n;i++){const u=i/n,x=u*(outer?.46:.36),front=outer?.03-.17*u*u:.03+.02*u,chord=outer?.23*(1-.7*u*u)+.015:.25+.02*u;grid.push(Array.from({length:rows+1},(_,j)=>{const v=j/rows;return m.vertex(M,[x,.020*Math.sin(v*3.1),front-chord*v],[0,1,0],[0,0],outer||v>.6?tone(DARK,.8+.4*noise(i,j,3)):tone(BROWN,1.1+.5*noise(i,j,6)));}));}
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++)m.face(M,grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j]);return m;}

/** rows: [x,y,pose 0 looking 1 feeding 2 asleep, yaw]. shy: metres. away: [x,y] the way they go. */
export function createGeese(rows,ground,{shy=8,away=[-.96,-.28]}={}){
  const group=new THREE.Group(),made=[],material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0,side:THREE.DoubleSide});group.name='REBIRTH geese';material.name='HR_goose';material.userData.rbDressed=true;
  const many=(model,count)=>{const p=model.parts.get(M),g=new THREE.BufferGeometry();made.push(g);for(const [slot,size] of [['position',3],['normal',3],['uv',2],['color',3]])g.setAttribute(slot,new THREE.Float32BufferAttribute(p[slot],size));g.setIndex(p.index);const o=new THREE.InstancedMesh(g,material,Math.max(1,count));o.count=count;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.raycast=()=>{};group.add(o);return o;};
  const birds=rows.map(([x,y,pose=0,yaw=0],i)=>({x,y,z:ground.height(x,y),pose,yaw,i,late:.05+((i*.618)%1)*.9,size:.94+.14*((i*.37)%1)})),still=poses.map((f,p)=>many(f(),birds.filter(b=>b.pose===p).length));
  poses.forEach((_,p)=>birds.filter(b=>b.pose===p).forEach((b,n)=>{b.slot=n;}));
  const air=many(aloft(),birds.length),inner=many(wing(false),birds.length*2),outer=many(wing(true),birds.length*2),flying=[air,inner,outer];
  const root=new THREE.Matrix4(),a=new THREE.Matrix4(),b4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),s=new THREE.Vector3(),none=new THREE.Matrix4().makeScale(0,0,0);
  const put=(m,x,y,z,rx,ry,rz,k=1,kx=k)=>m.compose(v.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz,'YXZ')),s.set(kx,k,k));
  let time=-1;const head=Math.atan2(away[0],away[1]);
  const sit=()=>{time=-1;for(const b of birds)still[b.pose].setMatrixAt(b.slot,put(root,b.x,b.z,b.y,0,b.yaw,0,b.size));for(const o of still){o.instanceMatrix.needsUpdate=true;o.visible=o.count>0;}for(const o of flying)o.visible=false;};sit();
  return {group,settle:sit,get flown(){return time>=0;},
    update(dt,near){
      if(time<0){if(!near.some(p=>birds.some(b=>Math.hypot(p.x-b.x,p.y-b.y)<shy)))return;time=0;for(const o of flying)o.visible=true;}
      if(time>16){if(air.visible)for(const o of flying)o.visible=false;return;}
      time+=dt;
      for(const b of birds){const t=time-b.late;still[b.pose].setMatrixAt(b.slot,t<0?put(root,b.x,b.z,b.y,t>-.25?-.14:0,b.yaw,0,b.size):none);
        if(t<0){for(const [o,n] of [[air,b.i],[inner,b.i*2],[inner,b.i*2+1],[outer,b.i*2],[outer,b.i*2+1]])o.setMatrixAt(n,none);continue;}
        // Up into the wind, then each to its place in the line.
        const f=smooth(t,0,1.2),d=1.6*t+.62*t*t*Math.min(1,t/3)*.62,rank=(b.i+1>>1)*(b.i%2?1:-1),line=smooth(t,2,8),beat=t*7.6+b.i,turn=b.yaw+Math.atan2(Math.sin(head-b.yaw),Math.cos(head-b.yaw))*f,mx=birds[0].x,my=birds[0].y;
        const hx=b.x+(mx-away[1]*rank*1.35-away[0]*Math.abs(rank)*1.5-b.x)*line,hy=b.y+(my+away[0]*rank*1.35-away[1]*Math.abs(rank)*1.5-b.y)*line;
        put(root,hx+away[0]*d,b.z+.35+1.05*t+.05*t*t-.03*Math.cos(beat),hy+away[1]*d,-.28*(1-smooth(t,.6,3)),turn,0,b.size*1.06);air.setMatrixAt(b.i,root);
        for(const k of [0,1]){const side=k?-1:1;a.multiplyMatrices(root,put(b4,side*.07,.05,.10,0,0,side*(.10+.58*Math.sin(beat)),1,side));inner.setMatrixAt(b.i*2+k,a);a.multiply(put(b4,.36,0,0,0,0,.06+.42*Math.sin(beat-.9)));outer.setMatrixAt(b.i*2+k,a);}
      }
      for(const o of [...still,...flying])o.instanceMatrix.needsUpdate=true;
    },
    dispose(){group.removeFromParent();for(const o of [...still,...flying])o.dispose();for(const g of made)g.dispose();material.dispose();},
  };
}
