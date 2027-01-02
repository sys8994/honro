// One chapter map from one readable script. See README.ko.md.
// World metres: x east, y south, z up. Angles are degrees, clockwise from
// above for `yaw` of rock, model front towards `face` for things.
import {withGimmicks} from '../../../tools/gimmick-list.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import * as form from './form.mjs';
import {sculpt} from './land.mjs';
import {guardOf,roofOf,galleryOf,tunnelOf,cragOf,outcropsOf,ease} from './rock.mjs';
import {fencePath} from '../../../src/cte/boundaries.mjs';
import {erode,dome,columns,corestones,arch,shelter} from '../landform/relief.mjs';
import {cliffsOf,reefsOf,skin} from './cliff.mjs';
import {planter,sizeOf} from './plant.mjs';
import {inspect} from './check.mjs';
import {encounterOf,readEncounter} from './encounter.mjs';
import {buildCtePacket,serializeCteMap,resolveCteHydrology,cteTerrainTopology,protectedGround,previewCteFlood} from '../../../src/cte/map.mjs';
import {paintTerrainCell,CAVE_MATERIALS} from '../../../src/cte/environment-catalog.mjs';
import {buildWorldCollision} from '../../../src/world3d-collision.mjs';

export * as form from './form.mjs';
const root=fileURLToPath(new URL('../../../../',import.meta.url));
const {round,lerp,smooth,hash,seedOf,fbm,nearest,curve}=form;
const bridgeWidth={timber:2.8,seop:2.2,granite:3.1,'cave-timber':3.1,'cave-stone':3,'cave-slab':1.9,'cave-platform':2.2};
export const bodyRadius={hound:.2844,stag:.3378,boar:.3644,crow:.2933};

export function chapter({stage,title,size:[sx,sy],cell=.8,origin=[0,0],play,seed=20261225+stage,cave=false,environment={},mapId,out,campaign:extra={}}){
  const act=Math.ceil(stage/10),name=`act${act}-`+String(stage-(act-1)*10).padStart(2,'0');
  mapId??=name+'-g'+act;out??=path.join(root,'topview/editable/cte',name,'final.hmap.json');
  const grid={width:Math.round(sx/cell),height:Math.round(sy/cell),cellMeters:cell,origin};
  play??=[origin[0]+10,origin[1]+10,origin[0]+sx-10,origin[1]+sy-10];
  const doodads=JSON.parse(fs.readFileSync(path.join(root,'topview/editable/terrain/doodads.json')));
  const plan={stage,seed,play,grid:{...grid,cell},masses:[],trails:[],shelves:[],forms:[],caves:[],chasms:[],streams:[],pools:[],ponds:[],
    galleries:[],tunnels:[],bridges:[],pads:[],mounds:[],touches:[],calm:[],grain:cave?{relief:0,broken:1,swell:.9,rib:1.5,bed:.8,layer:2.4,dip:[.05,.03]}:{relief:8,swell:3.2,rib:1.25,bed:.62,layer:3.1,dip:[.03,.02]}};
  const crags=[],autoCrags=[],walls=[],reefs=[],raw=[],props=[],wild=[],hangs=[],locations=[],routes=[],painters=[],structures=[],missing=[],stood=[],fences=[],late=[],lays=[],domes=[];
  const story={anchors:{},actorSites:{},spawnSites:{},placements:{},triggerRadii:{},veils:[],bends:[],rest:null};
  let land;
  const dirty=()=>{if(land)throw Error('높이를 읽은 뒤에는 지형을 바꿀 수 없습니다. ground()를 뒤로 옮기세요.');};
  // Whoever stands on the broken floor of a cave stands level.
  const level=at=>{if(!land&&cave&&Array.isArray(at))plan.calm.push([at[0],at[1],.8]);};
  const settleLand=()=>land??=sculpt(plan);
  const k={plan,doodads,seed,
    mass(rows){dirty();plan.masses.push(...rows);return k;},
    grain(o){dirty();Object.assign(plan.grain,o);return k;},
    form(shape){dirty();plan.forms.push({kind:'form',shape});return k;},
    /** The whole height field at once, after weather and before the ways are trodden: (z,{nx,ny,cell,X,Y,way,seed}) changes z. */
    field(f){dirty();(plan.fields??=[]).push(f);return k;},
    /** Gullies, spurs and, in bedded rock, risers and benches. Options of landform/relief.mjs `erode`, and where(x,y): 0..1, clear: metres kept beside a way. */
    erode({where=()=>1,clear=1.2,...o}={}){return k.field((z,g)=>erode(z,g,{seed:g.seed,...o,keep:(q,x,y)=>where(x,y)*smooth(g.way[q],clear*.3,clear+4)}));},
    /** A back of bare granite (landform/relief.mjs `dome`), held off by where(x,y): 0..1. k.bare(x,y) then tells how bare the rock is there. */
    dome({where=()=>1,...o}){const d=dome({seed:seed+domes.length*7,...o});domes.push((x,y)=>d.bare(x,y)*where(x,y));return k.field((z,{nx,ny,X,Y,way})=>{for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){const x=X(i),y=Y(j),w=where(x,y);if(w>0)z[q]=lerp(z[q],d(x,y,z[q],{way:way[q]}),w);}});},
    bare:(x,y)=>domes.reduce((n,f)=>Math.max(n,f(x,y)),0),
    bluff(line,o={}){dirty();plan.forms.push({kind:'bluff',line,lift:5,soft:1.4,reach:7,taper:3.2,wander:2.2,uneven:.5,...o});return k;},
    ridge(line,o={}){dirty();plan.forms.push({kind:'ridge',line,half:3,foot:10,broken:.5,...o});return k;},
    trail(id,points,o={}){dirty();plan.trails.push({id,points,half:1.7,shoulder:2.6,...o});return k;},
    shelf(id,at,o=4){dirty();o=typeof o==='number'?{r:o}:o;if(typeof o.half==='number')o={...o,half:[o.half,o.half]};plan.shelves.push({id,at,lip:2.4,...o});return k;},
    stream(id,points){dirty();plan.streams.push({id,points});return k;},
    /** A mountain stream by its water: [x,y,level,half,bank]. Rows of one level
     * are a pool; where the level drops, the water falls between two rows. */
    beck(id,rows,{depth=.55,flow=.26}={}){dirty();
      // Water starts somewhere: a short pool at the head feeds all the rest.
      const [a,b]=rows;if(Math.abs(a[2]-b[2])>.02){const l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=Math.min(.6,3.6/l);rows=[a,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,...a.slice(2)],...rows.slice(1)];}
      const pts=rows.map(([x,y,level,half=2,bank=4.5,deep=depth])=>[x,y,level-deep,half,bank]);
      plan.streams.push({id,points:pts});
      for(let i=0,n=1;i<rows.length;){
        let j=i;while(j+1<rows.length&&Math.abs(rows[j+1][2]-rows[i][2])<.02)j++;
        if(j>i){const [a,b]=[rows[j-1],rows[j]],m=(i+j)>>1,l=(Math.hypot(b[0]-a[0],b[1]-a[1])||1)*Math.max(1,(rows[m][3]??2)/2)**1.6,at=j-i>1?rows[m]:[(a[0]+b[0])/2,(a[1]+b[1])/2];
          k.pool(id+'-'+n++,{stream:id,level:rows[i][2],at:[round(at[0],2),round(at[1],2)],sill:b.slice(0,2),flow:[round((b[0]-a[0])/l*flow,2),round((b[1]-a[1])/l*flow,2)]});}
        i=j+1;
      }
      return k;},
    pool(id,o){dirty();plan.pools.push({id,flow:[0,.2],...o});return k;},
    pond(id,o){dirty();plan.ponds.push({id,depth:1.1,shore:2.4,flow:[0,.02],...o});return k;},
    chasm(id,o){dirty();plan.chasms.push({id,fall:36,run:6.5,rough:1.5,soft:5,open:true,...o});return k;},
    cave(id,{roof={},...o}){dirty();plan.caves.push({id,floor:0,wall:20,run:4.6,rough:2.4,ledge:3.6,lens:11,niches:3,soft:7,margin:3.4,...o,
      roof:roof&&{neck:4.6,hall:8.6,apron:9.4,curtain:.8,thick:4,arc:7,cell:1.3,rim:6.5,ribs:1.5,teeth:26,pillars:4,columns:[],skylights:[],keep:()=>false,material:'limestone-dry',...roof}});
      for(const [x,y,r=1.5] of roof?.columns??[])plan.mounds.push([x,y,r,r*1.05]);return k;},
    gallery(id,o){dirty();plan.galleries.push({id,thick:1.7,cell:.6,...(cave&&{material:'limestone-dry',zone:'cave'}),...o});return k;},
    tunnel(id,points,o={}){dirty();const t={id,points,half:2,height:4.4,thick:2.8,cell:.8,...(cave&&{material:'limestone-dry',zone:'cave'}),...o};
      plan.tunnels.push(t);plan.trails.push({id:id+'-floor',points:points.map(p=>p.slice(0,3)),half:t.half,shoulder:1,free:true,lid:t});return k;},
    bridge(id,start,end,{width,style=cave?'cave-timber':'timber',z,...o}={}){dirty();
      const za=start[2]??(Array.isArray(z)?z[0]:z),zb=end[2]??(Array.isArray(z)?z[1]:z);if(![za,zb].every(Number.isFinite))throw Error(id+': 다리 두 끝의 높이를 적으세요.');
      width??=bridgeWidth[style];plan.bridges.push({id,start:start.slice(0,2),end:end.slice(0,2),z:[za,zb],width});
      structures.push({id,kind:'bridge',style,start:start.slice(0,2),end:end.slice(0,2),width,deckLift:.025,...(style==='timber'&&{strength:.7}),...o});return k;},
    /** A wall along the ground: 'drystone' (1.24 m), 'fieldstone' (knee high), 'brush'. gaps: metres along it left open. Shots break it. */
    wall(id,points,{style='drystone',curve=true,gaps=[]}={}){dirty();(plan.berms??=[]).push(form.curve(points,.5));fences.push({id,style,curve,points,gaps,surfaceId:'ground'});return k;},
    crag(id,at,half,o={}){crags.push({id,at,half,...o});return k;},
    /** Real rock in front of every steep wall found at these heights. See cliff.mjs. */
    cliffs(id,o){walls.push({id,...o});return k;},
    /** Low scarps of bedrock through flat ground: {strike, gap, size, where, keep}. See cliff.mjs. */
    reefs(id,o={}){reefs.push({id,...o});return k;},
    outcrops(o={}){autoCrags.push(o);return k;},
    /** Things that must know the finished ground (`pad:false` only): laid when every landform is in, wherever this is called. */
    lay(f){lays.push(f);return k;},
    /** Rock that is made last, when it is known where people walk: (height,{clear(x,y,r),guard(x,y)}) -> bodies. */
    rock(f){late.push(f);return k;},
    /** landform/relief.mjs as rock of this chapter: posts of basalt, cores of granite, a hole through rock, a brow over a ledge. Ways, water and set places keep free of them. */
    columns(id,o){return k.rock((h,c)=>columns(id,h,{...o,clear:(x,y)=>c.clear(x,y,(o.size??1.5)*.6)&&(o.clear?.(x,y)??true)}));},
    corestones(id,o){return k.rock((h,c)=>corestones(id,h,{...o,clear:(x,y,r)=>c.clear(x,y,r*1.5)&&(o.clear?.(x,y,r)??true)}));},
    arch(id,o){return k.rock((h,c)=>arch(id,h,{...o,guard:c.guard}));},
    shelter(id,o){return k.rock((h,c)=>shelter(id,h,{...o,guard:c.guard}));},
    body(b){raw.push(b);return k;},
    /** Last word on every height: (x,y,z,{way,wet,deep}) -> z. */
    touch(f){dirty();plan.touches.push(f);return k;},
    /** Lets a drop run out over a few cells. A bank or brow that falls within one cell shows its edge in teeth. where(x,y,z,{way,wet,deep}) -> 0..1. */
    ease(where,passes=4){dirty();const {cell,width}=plan.grid,nx=width+1,row=[],at=(x,y)=>Math.round(y/cell)*nx+Math.round(x/cell);
      const near=[[0,4],[1,2],[-1,2],[nx,2],[-nx,2],[nx+1,1],[nx-1,1],[1-nx,1],[-nx-1,1]];
      for(let i=0;i<passes;i++)plan.touches.push((x,y,z)=>row[at(x,y)]=z,(x,y,z,q)=>{const w=where(x,y,z,q);if(!(w>0))return z;
        const n=at(x,y);let sum=0;for(const [d,by] of near)sum+=by*(row[n+d]??z);return z+(sum/16-z)*w;});
      return k;},
    paint(f){painters.push(f);return k;},
    prop(id,asset,at,{yaw=0,face,scale=1,axes,tint,on='ground',pad=true,state,...o}={}){
      if(typeof asset!=='string')throw Error(`${id}: ${JSON.stringify(asset)} is no name of an asset`);
      if(!doodads[asset]){missing.push(`${asset} (${id})`);return k;}
      const {r,mount}=sizeOf(asset,doodads);if(mount)throw Error(id+': 벽과 천장에 다는 것은 mount()로 놓으세요.');
      const rotation=round(face?Math.atan2(face[0]-at[0],face[1]-at[1]):yaw*Math.PI/180);
      const wide=typeof pad==='number'?pad:r*scale*Math.max(1,...(axes?[axes[0],axes[1]]:[1]))+.15;
      if(pad&&on==='ground'&&wide>.45){dirty();if(!plan.pads.some(p=>Math.hypot(p.at[0]-at[0],p.at[1]-at[1])<.01))plan.pads.push({at,r:wide});}
      props.push({id,kind:'doodad',asset,x:round(at[0]),y:round(at[1]),rotation,scale,surfaceId:on,...(Number.isFinite(at[2])&&{ceiling:at[2]+1.2}),
        ...(axes&&{modelAxes:axes}),...(tint!==undefined&&{modelTint:tint}),...(state&&{state}),...o,reach:wide});return k;},
    /** A thing in two states at one place: before the flag, and after it. */
    twin(id,[before,after],at,{flag=id,...o}={}){k.prop(id,before,at,{...o,state:{flag,is:false}});return k.prop(id+'-after',after,at,{...o,state:{flag,is:true}});},
    /** One great work in parts, all on the same origin at height z: {name:[asset,{flag,is}?]}. The first part carries the id. `stand`: its tops are floors for sites that give a z. */
    work(id,at,z,parts,{stand,floor,calm=3.4,...o}={}){if(!land)plan.calm.push([at[0],at[1],calm]);if(stand||floor)stood.push(...Object.keys(parts).map((name,i)=>(i?name:id)+'/solid/'));Object.entries(parts).forEach(([name,[asset,state,more]],i)=>k.prop(i?name:id,asset,at,{...o,...more,pad:false,airborne:true,z:round(z+.01+(more?.lift??0)),part:o.part??id,...(floor&&{floor:true}),...(state&&{state})}));return k;},
    /** One thing on the wall or ceiling face nearest to [x,y,z]. */
    mount(id,asset,at,o={}){if(!doodads[asset]){missing.push(`${asset} (${id})`);return k;}hangs.push({id,asset,at,reach:4,...o});return k;},
    /** Many: {of, count, scale, on:bodyId, where(x,y,z)->0..1}. */
    hang(o){hangs.push({many:true,of:{'cave-stalactite':3,'cave-root':1},count:18,scale:[1.15,1.6],...o});return k;},
    scatter(o){wild.push(p=>p.scatter(o));return k;},
    anchor(id,at,o){level(at);story.anchors[id]=typeof at==='string'?at:{at,...o};return k;},
    anchors(rows){for(const [id,at] of Object.entries(rows))k.anchor(id,at);return k;},
    place(id,anchor=id){story.placements[id]=anchor;return k;},
    actor(id,at,{on,...o}={}){level(at);story.actorSites[id]={at,on,...o};return k;},
    spawn(id,at,{on,...o}={}){level(at);story.spawnSites[id]={at,on,...o};return k;},
    /** Water falling along a line: what is shot through it is pulled down, until `until` is set. */
    /** A place that draws shots toward it. `vanish:{skill,r,z}` takes the first such shot, once, and pays it back. */
    bend(id,at,{r=12,z=[0,12],pull=40,vanish}={}){story.bends.push({id,at,r,z,pull});if(vanish)story.vanish={at,z,...vanish};return k;},
    veil(id,a,b,{z,half=1.6,pull=60,until,drift}={}){story.veils.push({id,a,b,z,half,pull,...(drift&&{drift}),...(until&&{until})});return k;},
    /** A web of tidal creeks cut into low ground: see creeks() in form.mjs. `bank`: how far the mud slopes, `levee`: how much higher the ground lies along them. */
    creeks(id,mains,{bank=2.6,levee=.35,keep=.3,...o}={}){dirty();const web=form.creeks(mains,{seed:seed+seedOf(id)%997,...o});plan.touches.push((x,y,z,q)=>{
      const n=web(x,y);if(n.d>bank+3||z>4)return z;const off=smooth(q.way,keep*.4,keep+1.1),b=bank*(.35+.4*Math.min(1.6,n.size))+(fbm(x*.33,y*.33,2,seed+401)-.5)*.9;
      const lip=levee*smooth(n.d,b*.5,b)*(1-smooth(n.d,b,b+3))*Math.min(1,n.size*.5);
      const cut=n.d<0?n.bed+.18*(1+n.d/Math.max(.3,n.size)):lerp(n.bed+.18,Math.max(z,n.bed+.18),smooth(n.d/b,0,1)**.8);
      return lerp(z,Math.min(z+lip,n.d<b?cut:z+lip),off);});return k;},
    /** The sea: named levels of its tide (`levels`), the one it starts with, hollows it cannot reach (`dry`:[[x,y,r]]).
     * `open`: bearing of the horizon in degrees (0 east, 90 south) and half its width; land beyond the map sinks there. */
    sea({levels,start=Object.keys(levels)[0],dry,open=[90,90]}){dirty();plan.sea=story.sea={levels,start,...(dry&&{dry})};plan.seaOpen=open;return k;},
    /** Reeds, rice, buckwheat, stubble standing over a piece of ground. They open round whoever walks through.
     * A row is a polygon, or {poly,between:[low,high],patch}: only at those heights, with that much left open. */
    // Ground that people keep bare by walking over it: painted only, the land is not cut.
    walked(...lines){dirty();(plan.walked??=[]).push(...lines);return k;},
    sow(kind,...polys){dirty();(plan.crops??=[]).push(...polys.map(row=>({kind,...(Array.isArray(row)?{poly:row}:row)})));return k;},
    trigger(id,radius){story.triggerRadii[id]=radius;return k;},
    location(id,label,[x,y],[w,h]=[4,4]){locations.push({id,name:label,note:'',rect:{x:round(x-w/2),y:round(y-h/2),width:w,height:h}});return k;},
    /** The broken floor of a cave is left alone within r of a place. */
    calm(...rows){dirty();plan.calm.push(...rows);return k;},
    /** A dry, level camp outside the play bounds. */
    rest([x,y,z],{size:pad=8,name:label='야영터',heading,...o}={}){dirty();
      const [w,h]=Array.isArray(pad)?pad:[pad,pad],id='rest-'+name;
      plan.shelves.push({id,at:[x,y,z],half:[w/2+.9,h/2+.9],lip:2.6,exact:true});k.location(id,label,[x,y],[w,h]);
      story.rest={locationId:id,center:[x,y],z,...(heading&&{heading}),...o};return k;},
    /** Places that must be joined on foot, in order. */
    walk(...ids){routes.push(ids);return k;},
    ground:(x,y)=>settleLand().at(x,y),
    get land(){return settleLand();},
    build,
  };
  for(const mix of ['woods','brush','scree','bank','cover','cavern','fungi'])k[mix]=(o={})=>{wild.push(p=>p.mixes[mix](o));return k;};

  const point=at=>typeof at==='string'?point(story.anchors[at]??story.actorSites[at]??story.spawnSites[at]):!at||Array.isArray(at)?at:point(at.at);
  function materials(){
    const {w,h,ox,oy}=land,terrain={surfaceId:'ground',surfaceSeed:seed%2**31,heights:Array.from(land.z),materials:Array(w*h).fill('grass'),voidMask:land.voids,cliffEdges:[],splitVertices:[]};
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=ox+(i+.5)*cell,y=oy+(j+.5)*cell,slope=land.slopeAt(x,y),way=land.sample(land.way,x,y),wet=land.sample(land.wet,x,y),n=fbm(x*.2,y*.2,3,seed+77)-.5;
      let core=99,half=1.7,paved=false;for(const t of land.trails){const q=nearest(t.line,x,y);if(q.d<core){core=q.d;half=q.row[3];paved=!!t.paved;}}
      const inside=land.cave&&land.sample(land.room,x,y)<4,joint=plan.galleries.some(g=>g.edge(x,y)<1.2);
      let m;
      // Underground the stone shows where the form asks for it: on faces, on backs that stand proud, and over whole stretches the water
      // has swept. What it carried lies in the hollows. Never in spots.
      if(inside||cave&&!plan.open){const d=2.2,back=land.at(x,y)-(land.at(x+d,y)+land.at(x-d,y)+land.at(x,y+d)+land.at(x,y-d))/4,swept=fbm(x*.036+9,y*.036,2,seed+79)-.5;
        m=slope+n*5>31||back+swept*.5+n*.06>.13&&slope>4||way>6+n*4&&back>-.1?'limestone-dry':'cave-sediment';}
      else m=slope+n*10>42||wet<1.1&&wet<way+3?'rock':way<n*2.4-.1?'dirt':'grass';
      if(inside&&wet<1.2)m='rock-wet';
      if(core<(paved?half*.7:.62)&&wet>.5&&!joint&&(paved||!inside))m=inside?'slate-weathered':'path';
      else if(!inside&&m!=='rock'&&core<half*.62)m='dirt';
      for(const f of painters)m=f(x,y,{slope,way,wet,core,half,inside:!!inside,deep:land.sample(land.deep,x,y),z:land.at(x,y),noise:n},m)??m;
      if(joint&&(m==='path'||m==='slate-weathered'))m=inside?'cave-sediment':'dirt';
      paintTerrainCell(terrain,j*w+i,m);
    }
    return terrain;
  }

  async function build({log=console.log,check=true}={}){
    const args=process.argv.slice(2),option=n=>{const i=args.indexOf('--'+n);return i<0?undefined:args[i+1]&&!args[i+1].startsWith('--')?args[i+1]:true;};
    const t0=performance.now(),lap=text=>log(`${((performance.now()-t0)/1000).toFixed(1)}s ${text}`);
    settleLand();for(const f of lays)f(k);for(const t of land.notes)log('! '+t);
    if(missing.length)log('! 아직 없는 자산이라 빼고 짓습니다:',missing.join(', '));
    // Rest pads outrank the way that leads to them.
    const environmentRow={title,climate:cave?'cave':'pass',tileset:'yeonmok',...(cave&&{look:'cave'}),cameraBounds:[play[0]-6,play[1]-6,play[2]+6,play[3]+6],...(plan.chasms.length&&{valleyDepth:60}),airReach:1.5,...environment};
    const fixed=props.map(({reach,roof,...e})=>({...e}));
    const start=point(story.placements['p-archer']??'start');
    if(start)fixed.unshift({id:'p-archer',kind:'unit',asset:'seolo',team:'player',x:round(start[0]),y:round(start[1]),surfaceId:'ground',radius:.1867,rotation:0});
    // A wall stops where the ground will not carry it, and where a way goes through.
    const lanes=plan.trails.map(t=>({half:t.half??1.4,line:form.curve(t.points,.6)}));
    for(const f of fences){const {points:pts,sums,length}=fencePath({...f,gaps:[]}),bad=[];
      for(let m=0;m<=length;m+=.2){let i=1;while(i<pts.length-1&&sums[i]<m)i++;const t=(m-sums[i-1])/(sums[i]-sums[i-1]),a=pts[i-1],b=pts[i],x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l,dy=(b[1]-a[1])/l,z=land.at(x,y),side=[-.34,.34].map(k=>Math.abs(land.at(x-dy*k,y+dx*k)-z)),on=[-.3,.3].map(k=>Math.abs(land.at(x+dx*k,y+dy*k)-z));
        if(Math.max(...side)>.22||Math.max(...on)>.27||Math.hypot(Math.max(...side)/.34,Math.max(...on)/.3)>1.1||land.sample(land.wet,x,y)<.4||lanes.some(t=>form.nearest(t.line,x,y).d<t.half+.15))bad.push([Math.max(0,m-.45),Math.min(length,m+.45)]);}
      const all=[...(f.gaps??[]),...bad].sort((a,b)=>a[0]-b[0]),out=[];for(const g of all){const e=out.at(-1);if(e&&g[0]<=e[1]+.9)e[1]=Math.max(e[1],g[1]);else out.push([...g]);}
      f.gaps=out.map(g=>g.map(round)).map(([a,b])=>[a<.9?0:a,b>length-.9?Math.floor(length*1000)/1000:b]);const lost=out.reduce((n,g)=>n+g[1]-g[0],0);if(lost>length*.6)log(`담 ${f.id}: ${length.toFixed(1)} m 가운데 ${(length-lost).toFixed(1)} m만 섰습니다`);if(lost>length-1)f.drop=true;}
    fences.splice(0,Infinity,...fences.filter(f=>!f.drop));
    let map={schemaVersion:1,mapId,grid,playBounds:play,environment:environmentRow,waterPolicy:'depth',
      hydrology:{mode:'auto',autoBasins:false,flowVersion:2,limitFlowHead:true},
      terrain:materials(),terrainBodies:[],water:[],structures,...(fences.length&&{fences}),entities:fixed,locations,campaign:{stage,mode:'campaign'}};
    for(const p of plan.pools)map.water.push({id:p.id,level:p.level,flow:p.flow,seed:{x:p.at[0],y:p.at[1]},cells:land.pools[p.id]});
    for(const p of plan.ponds){
      // The flood starts from the deepest place under the pond.
      let [x,y]=p.at??[],low=Infinity;
      if(!p.at)for(let q=0;q<land.z.length;q++){const a=land.X(q%land.nx),b=land.Y((q/land.nx)|0);if(land.z[q]<low&&p.edge(a,b)<-.8){low=land.z[q];x=a+.05;y=b+.03;}}
      if(!(land.at(x,y)<p.level)){log(`! 물 ${p.id}: 수위 ${p.level} m보다 낮은 땅이 없습니다.`);continue;}
      map.water.push({id:p.id,level:p.level,flow:p.flow,seed:{x,y},cells:previewCteFlood(map,{x,y},p.level).cells});
    }
    const flow=resolveCteHydrology(map);
    for(const d of flow.diagnostics??[]){const p=plan.pools.find(p=>p.id===d.id);log('! 물',d.id,d.code,d.message??'',p?`(바닥 ${land.at(...p.at).toFixed(2)}, 수위 ${p.level})`:'');}
    if(flow.outlets?.length)log('물길',flow.outlets.map(o=>o.from+'>'+(o.to??'밖')).join(' '));
    lap('땅');
    const rows=[...crags,...autoCrags.flatMap(o=>outcropsOf(o,land,seed))].map(c=>({material:cave?'limestone-dry':undefined,...c}));
    const locked=protectedGround(map,cteTerrainTopology(map),flow,doodads),held=Uint8Array.from(locked,Number),soft=Uint8Array.from(held);
    for(let j=0;j<land.h;j++)for(let i=0;i<land.w;i++)if(land.sample(land.way,land.X(i+.5),land.Y(j+.5))<.35)soft[j*land.w+i]=1;
    for(const f of fences)for(const [x,y] of form.curve(f.points,.4))for(const [a,b] of [[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]]){const q=land.w*Math.floor((y+b-land.oy)/land.cell)+Math.floor((x+a-land.ox)/land.cell);if(q>=0&&q<held.length)held[q]=soft[q]=1;}
    // Lowest height rock may hang to over ground that must stay clear, and over every way.
    const guard=guardOf(soft,held,land);
    // The ceiling lifts over what was built under it. `roof:false` on a prop lets the rock close on it.
    plan.tall=props.filter(p=>p.roof!==false).map(p=>({p,s:sizeOf(p.asset,doodads)})).filter(({p,s})=>s.tall*(p.scale??1)>2.2).map(({p,s})=>[p.x,p.y,s.r*(p.scale??1),(p.z??land.at(p.x,p.y))+s.tall*(p.scale??1)+.7]);
    const shells=[...plan.caves.filter(c=>c.roof).flatMap(c=>roofOf(c,land,seed,plan,guard)),...plan.galleries.map(g=>galleryOf(g,land,seed)),...plan.tunnels.map(t=>tunnelOf(t,land,seed,guard))];
    const made=walls.map(o=>cliffsOf(o,land,soft,held,seed,log));plan.fallen=made.flatMap(m=>m.rocks);plan.feet=made.flatMap(m=>m.feet);
    // Set places stay open too: whoever stands or is put there needs the ground.
    const open=Uint8Array.from(soft),stay=[...Object.values(story.anchors),...Object.values(story.actorSites),...Object.values(story.spawnSites)].map(point).filter(Boolean).map(p=>[p[0],p[1],.9]).concat(props.filter(p=>p.reach<9).map(p=>[p.x,p.y,p.reach]));
    for(const [x,y,r] of stay)for(let j=Math.floor((y-r-land.oy)/land.cell);j<=(y+r-land.oy)/land.cell;j++)for(let i=Math.floor((x-r-land.ox)/land.cell);i<=(x+r-land.ox)/land.cell;i++)if(i>=0&&j>=0&&i<land.w&&j<land.h)open[j*land.w+i]=1;
    const clear=(x,y,r=0)=>{for(let j=Math.floor((y-r-land.oy)/land.cell);j<=(y+r-land.oy)/land.cell;j++)for(let i=Math.floor((x-r-land.ox)/land.cell);i<=(x+r-land.ox)/land.cell;i++)if(i<1||j<1||i>=land.w-1||j>=land.h-1||open[j*land.w+i])return false;return true;};
    raw.push(...late.flatMap(f=>f(land.at,{clear,guard,land})));
    const solid=ease(shells.concat(raw,made.flatMap(m=>m.bodies),reefs.flatMap(o=>{const parts=reefsOf(o,land,held,seed);if(!parts.length)log(`! ${o.id}: 드러날 바닥이 없습니다.`);return parts.length?[skin(o.id,parts,{})]:[];})),held,land,log),loose=ease(rows.map(c=>cragOf(c,land)),soft,land,log);
    map.terrainBodies=[...solid.bodies,...loose.bodies];
    if(map.terrainBodies.length>32)throw Error(`바위 몸체 ${map.terrainBodies.length}개. 32개까지입니다.`);
    const onRock=(x,y,r)=>solid.onRock(x,y,r)||loose.onRock(x,y,r);
    lap(`바위 ${map.terrainBodies.length}`);
    const field=planter({plan,land,doodads,onRock,rects:locations.map(l=>l.rect)});
    for(const p of props)field.taken.push([p.x,p.y,p.reach]);
    for(const at of [...Object.keys(story.anchors),...[...Object.values(story.actorSites),...Object.values(story.spawnSites)].map(a=>a.at)].map(point))if(at)field.taken.push([at[0],at[1],1.15]);
    for(const t of plan.trails)for(const p of curve(t.points,1))field.taken.push([p[0],p[1],.9]);
    for(const run of wild)run(field);
    map.entities=[...fixed,...field.out];
    const authored=new Set(fixed.map(e=>e.id));let packet,dropped=0;const reasons={};
    for(let pass=0;pass<5;pass++){
      packet=buildCtePacket(map,doodads,{draft:true});
      for(const d of packet.diagnostics??[])if(!authored.has(d.id)&&d.kind!=='hydrology'){const why=String(d.message).replace(d.id+': ','').replace(/[\d.(),-]+/g,'').slice(0,70);reasons[why]=(reasons[why]??0)+1;}
      const bad=new Set((packet.diagnostics??[]).map(d=>d.id)),next=map.entities.filter(e=>authored.has(e.id)||!bad.has(e.id));
      if(next.length===map.entities.length)break;dropped+=map.entities.length-next.length;map.entities=next;
    }
    const wrong=(packet.diagnostics??[]).filter(d=>d.kind!=='hydrology');
    for(const d of wrong)log('!',d.id,d.message);
    lap(`심은 것 ${map.entities.length-fixed.length} (뺀 것 ${dropped}${dropped?' '+Object.entries(reasons).map(([a,b])=>a.trim()+' '+b).join(', '):''})`);
    // What one shot lets go (editable/cte/gimmicks.json).
    if(path.basename(out)==='final.hmap.json'){map.entities=withGimmicks(map.entities,name,e=>!authored.has(e.id));packet=buildCtePacket(map,doodads,{draft:true});}
    // Hung things last: they hold on to the final triangles.
    if(hangs.length)map.entities.push(...mounts(packet,log));
    if(wrong.length){log('배치를 고친 뒤 다시 실행하세요.');process.exitCode=1;}
    else packet=buildCtePacket(map,doodads);
    const manifest=write(packet,map,log);
    lap('묶음');
    let report;
    if(check)report=inspect({map,packet,manifest,routes,doodads,log});
    if(!option('dry')){
      fs.mkdirSync(path.dirname(out),{recursive:true});
      fs.writeFileSync(out,serializeCteMap(map));
      fs.writeFileSync(out.replace(/final\.hmap\.json$|\.hmap\.json$/,m=>m.startsWith('final')?'campaign.json':'.campaign.json'),JSON.stringify(manifest,null,1).replace(/\[\s+([^\[\]{}]*?)\s+\]/g,(_,s)=>'['+s.replace(/\s+/g,' ')+']')+'\n');
    }
    // Under the open sky the walked lines are worn into the soil, feet first.
    if(!cave&&!option('dry')&&path.basename(out)==='final.hmap.json'){
      const file=new URL(`../../../src/rebirth/act${act}/lands/${name.slice(-2)}.mjs`,import.meta.url),ways=land.trails.map(t=>t.line.filter((_,i)=>i%3===0||i===t.line.length-1).map(q=>[+q[0].toFixed(2),+q[1].toFixed(2)]));
      fs.mkdirSync(new URL('.',file),{recursive:true});
      fs.writeFileSync(file,`// Written by topview/editable/cte/act2-kit. World metres: x east, y south.\nexport default ${JSON.stringify({ways:[...ways,...plan.walked??[]],carts:land.trails.flatMap((t,i)=>t.cart?[i]:[]),...(plan.crops&&{crops:plan.crops}),...(plan.sea&&{sea:{level:plan.sea.levels[plan.sea.start],top:Math.max(...Object.values(plan.sea.levels)),open:plan.seaOpen}})})};\n`);
    }
    const tmp=option('into')??path.join(process.env.TMPDIR??'/tmp','act2-maps',path.basename(out).startsWith('final')?name:path.basename(out).split('.')[0]);
    if(!option('no-preview')){
      const {preview}=await import('./preview.mjs');fs.mkdirSync(tmp,{recursive:true});
      const file=path.join(tmp,'form.png');await preview(packet,manifest,file,{routes:report?.lines,title});lap(file);
    }
    const shots=option('shots');
    if(shots){
      const {photograph}=await import('./view.mjs');
      await photograph(packet,manifest,String(shots).split(',').map(s=>{const [at,mode='tactical',yaw=0]=s.split(':');return {out:path.join(tmp,`${at}-${mode}.png`),at,mode,yaw:+yaw};}),{look:option('look')||undefined,flags:Object.fromEntries(String(option('flags')??'').split(',').filter(Boolean).map(f=>[f,true])),log});
      lap('실제 화면');
    }
    return {map,packet,manifest,land,report};
  }

  function mounts(packet,log){
    const faces=[],rows=[];
    for(const s of packet.collision.surfaces)if(['terrainBody','ground','cliff'].includes(s.kind))for(let i=0;i<s.points.length;i+=9){
      const p=s.points,u=[p[i+3]-p[i],p[i+4]-p[i+1],p[i+5]-p[i+2]],v=[p[i+6]-p[i],p[i+7]-p[i+1],p[i+8]-p[i+2]];
      const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
      if(l<.12)continue;
      faces.push({id:s.triangleIds[i/9],body:s.id,on:s.surfaceId,c:[0,1,2].map(q=>(p[i+q]+p[i+3+q]+p[i+6+q])/3),n:n.map(q=>q/l),area:l/2});}
    const fits=(asset,f)=>{const kind=doodads[asset].surfaceMount;return kind==='ceiling'?f.n[2]<-(/stalactite/.test(asset)?.88:.6):kind==='wall'?Math.abs(f.n[2])<.5:true;};
    const seen=f=>{ // only faces with air in front of them
      const c=f.c.map((v,q)=>v+f.n[q]*.35);return !collision.solidAt({x:c[0],y:c[1],z:c[2]},s=>['terrainBody','ground'].includes(s.kind));};
    const collision=buildWorldCollision(packet,0,{prepareSweeps:false}),used=[];
    const add=(id,asset,f,{scale=1,yaw=0,axes,state,tint})=>rows.push({id,kind:'doodad',asset,x:round(f.c[0],5),y:round(f.c[1],5),z:round(f.c[2],5),surfaceId:f.on,rotation:round(yaw*Math.PI/180),scale:round(scale),
      terrainMount:{triangleId:f.id},...(axes&&{modelAxes:axes}),...(state&&{state}),...(tint!==undefined&&{modelTint:tint})});
    for(const h of hangs){
      if(!h.many){
        const near=faces.filter(f=>fits(h.asset,f)).map(f=>[f,Math.hypot(...f.c.map((v,q)=>v-h.at[q]))]).filter(([,d])=>d<h.reach).sort((a,b)=>a[1]-b[1]).find(([f])=>seen(f));
        if(near)add(h.id,h.asset,near[0],h);else log(`! ${h.id}: ${h.reach} m 안에 붙일 면이 없습니다.`);
        continue;
      }
      const s0=(seed+seedOf(h.id??'hang'+hangs.indexOf(h)))%99991,kinds=Object.entries(h.of).filter(([a])=>doodads[a]),sum=kinds.reduce((a,[,b])=>a+b,0);let count=0;
      const pool=faces.filter(f=>(!h.on||f.body===h.on||f.body.startsWith(h.on+'-'))&&f.c[0]>play[0]-6&&f.c[0]<play[2]+6&&f.c[1]>play[1]-10&&f.c[1]<play[3]+4);
      // Nothing hangs in the face of whoever walks below, or before the lens that follows them.
      const clear=([x,y,z])=>{const over=z-land.at(x,y),trod=Math.min(...[0,2.5,5].map(d=>land.sample(land.way,x,y-d)));return over>(trod<1?8:trod<3?5.5:3);};
      for(let i=0;i<h.count*30&&count<h.count&&pool.length;i++){
        const f=pool[Math.floor(hash(i,1,s0)*pool.length)];let pick=hash(i,2,s0)*sum,asset=kinds[0][0];for(const [n,w] of kinds){pick-=w;if(pick<=0){asset=n;break;}}
        if(!fits(asset,f)||land.cave&&f.body.endsWith('-roof')&&!clear(f.c)||h.where&&hash(i,3,s0)>h.where(...f.c)||used.some(c=>Math.hypot(...c.map((v,q)=>v-f.c[q]))<(h.apart??1.6))||!seen(f))continue;
        used.push(f.c);add(`${h.id??'hang'+hangs.indexOf(h)}-${++count}`,asset,f,{scale:lerp(...h.scale,hash(i,4,s0)),yaw:hash(i,5,s0)*360,axes:h.axes});
      }
    }
    return rows;
  }

  /** campaign.json: our rows, and whatever else someone wrote into the file. */
  function write(packet,map,log){
    const file=out.replace(/final\.hmap\.json$|\.hmap\.json$/,m=>m.startsWith('final')?'campaign.json':'.campaign.json');
    const old=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{};
    const collision=buildWorldCollision(packet,0,{prepareSweeps:false});
    // The light of a chapter looks for `skylight` under the hole of its roof.
    let hole=0;for(const c of plan.caves)for(const {at:[x,y]} of c.roof?.skylights??[]){const id='skylight'+(hole++?'-'+hole:'');
      if(!(id in story.anchors)&&x>play[0]&&x<play[2]&&y>play[1]&&y<play[3]&&collision.support(x,y,Infinity,f=>f.landable&&f.surfaceId==='ground'))story.anchors[id]={at:[x,y]};}
    // The floor of a place: the ground, or the gallery that lies on it there.
    const floors=new Set(['ground',...plan.galleries.map(g=>g.id),...plan.bridges.map(b=>b.id)]);
    const bind=(at,on)=>{
      if(typeof at==='string')return at;
      const s=collision.support(at[0],at[1],Number.isFinite(at[2])?at[2]+1.2:Infinity,f=>f.landable&&(on?f.surfaceId===on:floors.has(f.surfaceId)||Number.isFinite(at[2])&&stood.some(id=>f.surfaceId.startsWith(id))));
      if(!s){log(`! (${at.join(', ')}) ${on??''}: 디딜 면이 없습니다. 그 자리의 땅은 ${land.at(...at).toFixed(1)} m`);process.exitCode=1;}
      const z=s?.z??at[2]??0;
      return {xy:[round(at[0],2),round(at[1],2)],surfaceId:s?.surfaceId??'ground',heightRange:[round(z-.4,2),round(z+.4,2)]};
    };
    const sites=rows=>Object.fromEntries(Object.entries(rows).map(([id,{at,on,...o}])=>[id,{...o,site:bind(at,on)}]));
    const {rest}=story,z=rest&&round(collision.support(rest.center[0],rest.center[1],rest.z+1.2,f=>f.landable&&f.surfaceId==='ground')?.z??rest.z);
    const manifest={...old,...extra,schemaVersion:1,stage,mapId,
      anchors:Object.fromEntries(Object.entries(story.anchors).map(([id,row])=>{if(typeof row==='string')return [id,row];const {at,on,...o}=row;return [id,{...o,...bind(at,on)}];})),
      placements:{'p-archer':'start',...extra.placements,...story.placements},actorSites:sites(story.actorSites),spawnSites:sites(story.spawnSites),
      waveSites:{...old.waveSites,...extra.waveSites},triggerRadii:story.triggerRadii,...(story.sea&&{sea:story.sea}),...(story.veils.length&&{veils:story.veils}),...(story.bends.length&&{bends:story.bends}),...(story.vanish&&{vanish:story.vanish}),...(rest&&{rest:{...old.rest,...rest,z}})};
    // Who stands on the finished land: encounter.json beside the chapter.
    const encounter=readEncounter(pathToFileURL(path.dirname(file)+'/'));
    if(!encounter)return manifest;
    const laid=encounterOf(manifest,encounter,{packet,collision,log});if(laid.problems.length)process.exitCode=1;
    return laid.manifest;
  }
  return k;
}
