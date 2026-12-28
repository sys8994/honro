import {THREE} from '../../../characters/world-api.mjs';
import {cavern,polar} from './palettes.mjs';
const c=(...v)=>v;

// The frame's drum, its hauling wheel, and two ropes that leave by the wall:
// what they hold is on the other side.
const axle=14.55;
let turn;
function createDrum(ctx){
  const root=ctx.moving('frame-axle'),at=ctx.placement('frame-axle');if(!root)return null;
  const pivot=new THREE.Group();pivot.position.y=axle;while(root.children.length){const m=root.children[0];m.position.y-=axle;pivot.add(m);}root.add(pivot);
  const hemp=pivot.children.find(m=>/rope/i.test(m.material.name))?.material,top=at.z+axle;
  if(hemp)for(const x of [-1.75,1.75]){
    const curve=new THREE.CatmullRomCurve3([[at.x+x,top+1,at.y-.35],[at.x+x*.93,top+1.6,at.y-7],[at.x+x*.8,top+3.4,at.y-19]].map(p=>new THREE.Vector3(...p)));
    const geometry=new THREE.TubeGeometry(curve,20,.115,7);geometry.attributes.uv.array.forEach((v,i,a)=>{a[i]=i%2?v:v*30;});
    geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count*3).fill(.42),3));
    ctx.mesh(geometry,hemp,{role:'surface',parent:ctx.still});
  }
  let speed=0;
  return dt=>{speed=ctx.follow('drum',ctx.flag('turning'),4);pivot.rotation.x-=dt*.42*speed;};
}

// Charcoal on a flat stone, breathing as if someone had just left the bellows.
const hearth={x:79,y:28.8};
function createHearth(ctx){
  const z=ctx.land(hearth.x,hearth.y),heat={value:1},group=new THREE.Group();group.position.copy(ctx.at(hearth.x,hearth.y,z));ctx.group.add(group);
  const coal=ctx.own(new THREE.MeshStandardMaterial({color:0x0b0908,roughness:.95,emissive:0xff4a10,emissiveIntensity:2.2}));
  coal.onBeforeCompile=s=>{s.uniforms.uHeat=heat;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCoal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvCoal=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uHeat;varying vec3 vCoal;').replace('#include <emissivemap_fragment>','float deep=smoothstep(.10,-.06,vCoal.y-floor(vCoal.y)*0.-'+z.toFixed(3)+'-.12);float vein=.5+.5*sin(vCoal.x*9.+sin(vCoal.z*7.+uHeat)*2.)*sin(vCoal.z*11.-uHeat*.7);totalEmissiveRadiance*=deep*(.25+.95*vein*vein);');};
  const lump=ctx.own(new THREE.IcosahedronGeometry(.16,0));
  for(let i=0;i<54;i++){const a=ctx.rng(i,1)*Math.PI*2,r=Math.sqrt(ctx.rng(i,2))*.95,m=new THREE.Mesh(lump,coal);
    m.position.set(Math.cos(a)*r*1.1,.04+(1-r)*.24*ctx.rng(i,3)+.03,Math.sin(a)*r*.72);m.rotation.set(ctx.rng(i,4)*6,ctx.rng(i,5)*6,0);m.scale.setScalar(.6+ctx.rng(i,6)*.8);m.scale.y*=.7;group.add(m);}
  const glow=ctx.light({at:ctx.at(hearth.x,hearth.y+1.9,z+2.5),color:0xff9048,intensity:46,reach:8.5,flicker:.35,halo:.5});
  return dt=>{heat.value+=dt;glow.intensity=42+8*Math.sin(heat.value*.9);};
}

// 17장. 심연과 불티. Forge light from below on smoked stone.
export default {
  profile:'act2-07',
  palette:[{...cavern,
    sun:c(.55,.66,.92),strength:1.5,direction:polar(-118,60),skySun:polar(-118,60),
    sky:c(.24,.28,.38),ground:c(.25,.17,.12),fill:2.1,environment:2,
    zenith:c(.003,.003,.005),middle:c(.006,.006,.009),rim:c(.014,.010,.010),glow:c(.016,.012,.012),ember:c(.20,.062,.018),earth:c(.050,.025,.016),
    fogColor:c(.013,.012,.016),fogGlow:c(.10,.045,.022),fogShape:[.0075,.07,0,.0030],hollow:[-6,10,.045,3],
    halo:1.5,exposure:1.72,lightsTint:c(.018,.003,-.012),outline:c(1.7,1.5,1.4)}],
  traits:{underground:true,laid:true,rock:{from:'soot',sheen:.05,mass:.42,// The stone splits level: that is why they cut here.
    bed:[1.5,.015,-.02,.15],joint:[.05,5.2],streak:.55,pale:[.182,.166,.150],deep:[.092,.084,.077],seam:[.158,.134,.112],silt:[.176,.157,.137],mossColor:[.30,.27,.215]},
    // Lime the spring has laid: the one pale place down here.
    day:{at:[102,39.6],radius:7,soft:7,pale:[.44,.40,.33],deep:[.13,.105,.078],silt:[.30,.25,.19]},lamp:{power:2.6,reach:1.9},moving:['frame-axle']},
  dress(ctx){const parts=[createDrum(ctx),createHearth(ctx)].filter(Boolean);turn=dt=>{for(const p of parts)p(dt);};},
  update(ctx,b,dt){turn?.(dt);},
  dispose(){turn=null;},
};
