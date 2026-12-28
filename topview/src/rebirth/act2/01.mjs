import {forestMorning,polar} from './palettes.mjs';
import {footprints} from './prints.mjs';
import {createFalls} from '../act1/falls.mjs';
import {THREE} from '../../../characters/world-api.mjs';
const c=(...v)=>v;
/** The stream over the plunge basin leaves its lip at speed and lands well out, so that there is a way behind it. */
function leap({x:[x0,x1],y,lip,foot,speed=3.6,half:[h0,h1]}){
  const line=[[x0,y-1.9,lip-.06,h0*.96],[x0,y-.8,lip+.05,h0]],fall=Math.sqrt((lip-foot)/4.905),steps=14;
  for(let i=0;i<=steps;i++){const t=fall*i/steps;line.push([x0+(x1-x0)*i/steps,y+speed*t,lip+.06-4.905*t*t,h0+(h1-h0)*i/steps]);}
  const curtain=[],uv=[];let v=0;
  for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],w=v+Math.hypot(b[1]-a[1],b[2]-a[2]),p=(q,s)=>[q[0]+s*q[3],q[2],q[1]],W=h0*2;
    curtain.push(...p(a,-1),...p(a,1),...p(b,-1),...p(a,1),...p(b,1),...p(b,-1));uv.push(0,v,W,v,0,w,W,v,W,w,0,w);v=w;}
  return {id:'leap',auto:true,curtain,uv,impacts:[{flow:[0,1],width:h1*2}]};
}

// 11장. 푸른 아침 숲. Low sun through wet pines, a cold stream below the path.
export default {
  profile:'act2-01',
  land:()=>import('./lands/01.mjs').then(m=>m.default),
  palette:[{...forestMorning,
    // One bank is still in the mountain's shade; the sun has only found the gaps.
    direction:polar(38,29),skySun:polar(38,29),sun:c(1,.80,.54),strength:7.4,shadow:1,
    sky:c(.27,.47,.62),ground:c(.13,.19,.16),fill:1.62,environment:1.30,
    zenith:c(.045,.120,.235),middle:c(.150,.275,.375),rim:c(.40,.52,.54),
    fogColor:c(.088,.178,.212),fogGlow:c(.62,.58,.40),fogShape:[.0078,.15,0,.0013],hollow:[-3,4,.026,3],
    exposure:1.22,saturation:1.06,contrast:1.34,vignette:.36,shaft:c(.46,.41,.26)}],
  traits:{rock:{from:'granite',moss:.55},ring:true,woods:true,cover:true,leaves:true,sun:true,water:{shallow:[.016,.030,.026],deep:[.004,.013,.014],open:.30}},
  // Above the falls many bare feet went up the mountain. None came back.
  dress(ctx){
    const water=ctx.own(createFalls([leap({x:[53.2,52.8],y:23.1,lip:18.02,foot:7.1,half:[1.55,2]})],ctx.look));
    water.light(new THREE.Color(1,.80,.54),7.4,new THREE.Vector3(...polar(38,29)));ctx.group.add(water.group);
    // They stood at the brink, left their shoes, and went up through the wet ground.
    footprints(ctx,[{from:[56.4,21],to:[58.2,9.4],bend:.35},{from:[55.7,20.6],to:[57,10],bend:-.3},{from:[57,20.2],to:[59.6,9.6],bend:.3,small:.72},
      {from:[56.1,19.6],to:[58.6,8.6],bend:.6},{from:[56.8,18.6],to:[56.4,9.4],bend:-.35},{from:[57.4,17.8],to:[58.9,8.4],bend:.2,small:.9}],{opacity:.8});
  },
};
