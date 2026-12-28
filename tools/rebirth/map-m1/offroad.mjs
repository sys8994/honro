// Three small places off the road, touched into the finished hill: a dry gully
// that leads down the west slope, a granite brow over the unlit valley with its
// block stream, and the trodden line from the crest to the spring. Everything
// here comes after sculpt() and plant(), so the road, the inn and all planting
// but what `moved` names stay where they were.
import {GRID} from './plan.mjs';
import {clamp,lerp,smooth,fbm,noise,hash,nearest,curve} from './sculpt.mjs';

const {cell,width:w,height:h,origin:[ox,oy]}=GRID,nx=w+1,ny=h+1;
// [x,y,depth,half width of the bed]
const GULLY=curve([[-35.2,17.6,.05,.4],[-33.6,20.2,.7,.5],[-31.4,22.8,1.7,.6],[-30.9,25.8,1.9,.6],[-29.0,28.2,1.7,.8],[-28.2,31.0,1.0,1.0],[-26.8,33.8,.05,1.2]],.6);
// The brow: a back that runs level out of the slope and breaks off to the east.
const BROW={at:[-32.6,38.6],top:7.25};
const SPRING=curve([[7.4,-37.7,24.75],[4.4,-38.6,24.25],[1.6,-40.2,24.0],[-.8,-42.0,23.55],[-3.0,-43.6,22.45],[-5.3,-44.6,21.5],[-7.2,-44.7,20.95],[-9.3,-43.6,20.65]],.6);
const OFFER=[-9.7,-42.3],PINE=[-33.9,26.9];

// Metres inside (+) or outside (-) the back's outline, bluntly broken like jointed rock.
const back=(x,y)=>{const a=.32,c=Math.cos(a),s=Math.sin(a),dx=x-BROW.at[0],dy=y-BROW.at[1],u=dx*c+dy*s,v=-dx*s+dy*c;
  const n=(fbm(x*.55,y*.55,2,211)-.5)*1.5;return Math.min(2.7-u,2.5-Math.abs(v)*.92,u+4.4)+n;};
export function shape(land){
  const {z}=land,X=i=>ox+i*cell,Y=j=>oy+j*cell,seen=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=X(i),y=Y(j),k=j*nx+i,was=z[k];
    if(x<-24&&y>15&&y<48){
      const g=nearest(GULLY,x,y),[,,deep,half]=g.row;
      if(g.d<half+3){
        // Cut steeper on the uphill side, where the bank still breaks.
        const out=clamp((g.d-half)/(g.side<0?1.5:3.1));
        z[k]-=deep*(1-smooth(out,0,1))*(1+.25*(noise(x*.9,y*.9,217)-.5));
      }
      const p=Math.hypot(x-PINE[0],y-PINE[1]);if(p<2.4)z[k]=lerp(7.3,z[k],smooth(p,1.1,2.4));
      const b=back(x,y);
      if(b>-1.6){
        // Three sheets, each stepping down a hand's breadth, then the broken face.
        const lie=BROW.top+.05*(BROW.at[0]-x)-.16*smooth(b,1.5,1.1)-.30*smooth(b,.75,.45),rise=smooth(b,-1.3,.2);
        if(lie>z[k])z[k]=lerp(z[k],lie,rise);else if(z[k]-lie<.55)z[k]=lerp(z[k],lie,.75*smooth(b,.2,1));
      }
    }
    if(x<9&&x>-12&&y<-36&&y>-46){
      const q=nearest(SPRING,x,y),pool=20.26;
      if(q.d<2.2&&was>pool)z[k]=Math.max(pool,lerp(q.row[2],z[k],smooth(q.d,.55,2.1)));
      const d=Math.hypot(x-OFFER[0],y-OFFER[1]);if(was>pool&&d<2.8)z[k]=lerp(20.55,z[k],smooth(d,1.5,2.8));
    }
    if(z[k]!==was)seen.push(k);
  }
  return seen;
}
export function paint(materials,land){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=ox+(i+.5)*cell,y=oy+(j+.5)*cell,k=j*w+i;
    if(x<-24&&y>15&&y<48){
      const g=nearest(GULLY,x,y);if(g.row[2]>.5&&(g.d<g.row[3]*.7||g.side<0&&g.d<g.row[3]+1.1)&&noise(x*1.3,y*1.3,223)>.3)materials[k]='rock';
      const b=back(x,y);if(b<.35&&b>-1.2&&x>-32.5)materials[k]='rock';
      if(Math.hypot(x+30.9,y-38.7)<.7+.7*noise(x,y,229))materials[k]='dirt';
    }
    if(x<7&&x>-12&&y<-36&&y>-46&&materials[k]==='grass'&&(nearest(SPRING,x,y).d<0.8+.4*noise(x*1.1,y*1.1,227)||Math.hypot(x-OFFER[0],y-OFFER[1])<1))materials[k]='dirt';
  }
}
// The face under the brow is the same broken granite as the crags by the road.
const FACE={id:'west-brow',center:[-30.1,37.7,5.4],half:[2.0,2.7,1.75],yaw:14,seed:771203,step:.5};
export function bodies(){
  const {id,center,half,yaw,seed,step}=FACE,pad=[half[0]*.42+1.1,half[1]*.42+1.1,half[2]*.24+1.1];
  return [{version:1,id:'crag-'+id,step,embed:true,ops:[],domain:[-1,1].map(s=>center.map((v,i)=>+(v+s*(half[i]+pad[i]+.017)).toFixed(3))),
    base:{shape:'island',center,half,seed,variation:.85,outcrop:{kind:'shelf',lean:0}},surfaceProfile:{version:2,kind:'granite-fractured',seed},transform:{offset:[0,0,0],scale:1,yawDeg:yaw}}];
}
// Loose stone, [kind,x,y,scale]: few and low in the gully's bed; under the brow what it has let go, one block far the largest.
const LOOSE=[
  ['rock_small',-32.6,21.6,.8],['schist',-31.2,23.6,.8],['rock_small',-30.9,25.3,1.1],['rock_small',-30.3,26.9,.6],['schist',-29.2,28.4,.95],['rock_small',-28.4,30.0,.9],['rock_small',-27.7,31.7,1.2],
  ['rock_large',-27.2,41.6,1.4],['schist',-29.2,41.2,.9],['rock_small',-26.3,39.6,1.1],['rock_small',-28.9,43.0,1.2],['schist',-29.6,44.5,.9],['rock_small',-28.4,44.6,1.0],['rock_small',-30.8,45.0,.7],['rock_small',-30.6,43.2,.8],['rock_small',-27.6,46.0,.6],
  // By the line to the spring, where it leaves the crest and where it turns down.
  ['washstones',2.6,-41.2,.75],['washstones',-2.2,-42.0,.9],
];
// Two pines south of the pool hung over it in the field's lens.
export const moved={'under-m1-98':null,'pine-m1-41':null,'pine-m1-40':[-10.6,-28.6]};
export const things=[
  ...LOOSE.map(([asset,x,y,scale],i)=>({asset,id:'off-stone-'+i,kind:'doodad',x,y,rotation:+(hash(i,3,233)*6.283).toFixed(3),scale,surfaceId:'ground',slopeAdapt:true,zOffset:-.12*scale})),
  {asset:'stone-offering-altar',id:'off-spring-stone',kind:'doodad',x:OFFER[0],y:OFFER[1],rotation:1.9,surfaceId:'ground'},
  {asset:'deadfall',id:'off-gully-pine',kind:'doodad',x:PINE[0],y:PINE[1],rotation:1.05,scale:1.6,surfaceId:'ground'},
];
