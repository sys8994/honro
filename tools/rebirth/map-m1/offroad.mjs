// Three small places off the road, touched into the finished hill: a dry gully
// that leads down the west slope, a granite brow over the unlit valley with its
// block stream, and the trodden line from the crest to the spring. Everything
// here comes after sculpt() and plant(), so the road, the inn and every tree
// that was already standing stay where they were.
import {corestones} from '../../../topview/editable/cte/landform/relief.mjs';
import {GRID} from './plan.mjs';
import {clamp,lerp,smooth,fbm,noise,hash,nearest,curve} from './sculpt.mjs';

const {cell,width:w,height:h,origin:[ox,oy]}=GRID,nx=w+1,ny=h+1;
// [x,y,depth,half width of the bed]
export const GULLY=curve([[-35.2,18.6,.05,.5],[-33.2,21.2,.6,.6],[-31.4,23.6,1.0,.7],[-30.6,26.6,1.15,.8],[-28.8,29.0,1.0,.9],[-27.6,31.6,.55,1.1],[-26.6,34.2,.05,1.3]],.6);
// The brow: a back that runs level out of the slope and breaks off to the east.
export const BROW={at:[-32.6,38.6],top:7.25};
export const SPRING=curve([[7.4,-37.7,24.75],[4.4,-38.6,24.25],[1.6,-40.2,24.0],[-.8,-42.0,23.55],[-3.0,-43.6,22.45],[-5.2,-43.9,21.35],[-6.9,-43.0,20.75]],.6);
const OFFER=[-4.7,-41.5];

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
        const out=clamp((g.d-half)/(g.side<0?1.5:2.6));
        z[k]-=deep*(1-smooth(out,0,1))*(1+.25*(noise(x*.9,y*.9,217)-.5));
      }
      const b=back(x,y);
      if(b>-1.6){
        // Three sheets, each stepping down a hand's breadth, then the broken face.
        const lie=BROW.top+.05*(BROW.at[0]-x)-.16*smooth(b,1.5,1.1)-.30*smooth(b,.75,.45),rise=smooth(b,-1.3,.2);
        if(lie>z[k])z[k]=lerp(z[k],lie,rise);else if(z[k]-lie<.55)z[k]=lerp(z[k],lie,.75*smooth(b,.2,1));
      }
    }
    if(x<9&&x>-9&&y<-36&&y>-46){
      const q=nearest(SPRING,x,y),pool=20.26;
      if(q.d<2.2&&was>pool)z[k]=Math.max(pool,lerp(q.row[2],z[k],smooth(q.d,.55,2.1)*(x>4?1:1)));
      const d=Math.hypot(x-OFFER[0],y-OFFER[1]);if(was>pool&&d<1.9)z[k]=lerp(20.75,z[k],smooth(d,.8,1.9));
    }
    if(z[k]!==was)seen.push(k);
  }
  return seen;
}
export function paint(materials,land){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=ox+(i+.5)*cell,y=oy+(j+.5)*cell,k=j*w+i;
    if(x<-24&&y>15&&y<48){
      const g=nearest(GULLY,x,y);if(g.row[2]>.35&&g.d<g.row[3]*.8+.5*noise(x,y,223)-.2)materials[k]='rock';
      if(back(x,y)>-1.3&&back(x,y)<(x<-33.4?-.2:9))materials[k]='rock';
      if(x>=-33.4&&back(x,y)>-1.2)materials[k]='rock';
    }
    if(x<7&&x>-8&&y<-36&&y>-46&&materials[k]==='grass'&&(nearest(SPRING,x,y).d<.45+.35*noise(x*1.1,y*1.1,227)||Math.hypot(x-OFFER[0],y-OFFER[1])<1))materials[k]='dirt';
  }
}
export function stones(land){
  const at=(x,y)=>land.at(x,y);
  return [...corestones('crag-west-stones',at,{rows:[
    // In the gully's bed, few and low.
    [-32.2,22.6,.42,{tall:.55}],[-31.3,24.4,.62,{tall:.6,long:1.4,yaw:70}],[-30.9,26.0,.36],[-29.7,28.0,.55,{tall:.6}],[-28.7,29.3,.40],[-28.2,30.6,.7,{tall:.55,long:1.5,yaw:50}],[-27.4,31.5,.36],
    // What the brow has let go: one stone three times the rest.
    [-28.9,38.3,.75,{tall:.8,yaw:20}],[-28.4,40.2,1.65,{tall:.72,long:1.25,yaw:60}],[-27.0,39.0,.55],[-29.7,41.0,.6],[-29.3,42.5,.85,{tall:.7,yaw:100}],[-27.6,42.3,.7],[-28.5,43.6,.55,{tall:.6}],
    [-29.9,43.9,.5],[-27.3,43.9,.62,{split:true,yaw:40}],[-28.9,45.0,.7,{tall:.6}],[-27.9,45.4,.45],[-28.1,46.6,.5]]})];
}
// Two pines south of the pool hung over it in the field's lens.
export const moved={'pine-m1-41':null,'pine-m1-40':[-10.6,-28.6]};
export const things=[
  {asset:'stone-offering-altar',id:'off-spring-stone',kind:'doodad',x:OFFER[0],y:OFFER[1],rotation:.5,surfaceId:'ground',slopeAdapt:true},
  {asset:'deadfall',id:'off-gully-pine',kind:'doodad',x:-32.9,y:25.6,rotation:1.05,scale:2.1,surfaceId:'ground',slopeAdapt:true},
];
