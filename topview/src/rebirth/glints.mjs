import {THREE} from '../../characters/world-api.mjs';
import {lamplit} from './foliage.mjs';

const V=THREE.Vector3,{smoothstep}=THREE.MathUtils,UP=new V(0,1,0);
const most=16,reach=15;
/** What water.mjs reads: where a lit window or a lamp stands, how strong it is, which way it looks. */
export const glints={rbGlint:{value:Array.from({length:most},()=>new THREE.Vector4())},rbGlintWay:{value:Array.from({length:most},()=>new THREE.Vector4())},rbGlints:{value:0}};
export const glintGLSL={
  head:`uniform vec4 rbGlint[${most}],rbGlintWay[${most}];uniform int rbGlints;`,
  // A flame over moving water stands in it as a broken upright thread. `up`: how
  // far the water would have to lean for the eye to meet the light; `side`: how far off its bearing that is.
  light:`
          {
            vec3 eye=vRbAt-cameraPosition;float far=length(eye.xz)+1e-3;vec2 way=eye.xz/far;
            float sees=-eye.y/far,choppy=.10+.05*smoothstep(.02,.25,rbSpeed),broken=(h0-.5)*.6+(waterNoise(vec2(place.x*1.9+rbT*.15,place.y*10.-rbT*.8))*.62+waterNoise(vec2(place.x*4.7-rbT*.2,place.y*25.+rbT*1.1))*.38-.5)*1.8,glance=.10+.90*pow(1.-clamp(-eye.y/length(eye),0.,1.),3.5);
            vec3 warm=vec3(0.);
            for(int i=0;i<rbGlints;i++){
              vec3 to=rbGlint[i].xyz-vRbAt;float run=length(to.xz)+.05;vec2 dir=to.xz/run;
              if(to.y<.1||dot(way,dir)<.55)continue;
              float faces=rbGlintWay[i].w>.5?1.:smoothstep(.02,.35,-dot(rbGlintWay[i].xy,dir));
              float side=(way.x*dir.y-way.y*dir.x+rbTilt.x*.10)*run/(rbGlintWay[i].z+run*(.017+choppy*.50*min(1.,sees)));
              float up=(to.y/run-sees)*.5/(choppy+rbGlintWay[i].z*.35/run);
              warm+=rbGlint[i].w*faces*exp(-side*side-up*up)/(1.+run*.045)*mix(vec3(1.,.50,.17),vec3(1.,.64,.32),rbGlintWay[i].w>.5?0.:1.);
            }
            reflectedLight.indirectSpecular+=warm*smoothstep(-.06,.34,broken)*glance*(1.-rbFoam)*(1.-rbSteep)*2.5;
          }`,
};

// Lit paper of one shape, gathered pane by pane: {at, way, size}.
function panes(tier){
  const found=new Map(),a=new V(),b=new V(),c=new V(),n=new V();
  for(const {model,material} of tier){
    if(material.name!=='A2_paper'&&material.name!=='A2_paper_beacon')continue;
    const {index,attributes:{position:p}}=model.geometry,count=index?index.count:p.count,at=i=>index?index.getX(i):i;
    for(let i=0;i<count;i+=3){
      a.fromBufferAttribute(p,at(i));b.fromBufferAttribute(p,at(i+1));c.fromBufferAttribute(p,at(i+2));
      n.copy(b).sub(a).cross(c.clone().sub(a));const area=n.length()/2;if(area<1e-6)continue;n.normalize();
      a.add(b).add(c).divideScalar(3).applyMatrix4(model.matrix);
      const key=[Math.round(a.x/1.5),Math.round(a.y/1.5),Math.round(a.z/1.5)].join();
      const row=found.get(key)??{at:new V(),way:new V(),area:0};found.set(key,row);row.at.addScaledVector(a,area);row.way.addScaledVector(n,area);row.area+=area;
    }
  }
  return [...found.values()].filter(r=>r.area>.04).map(r=>({at:r.at.divideScalar(r.area),way:r.way,area:r.area}));
}

/** Every light of the map that has water under it. Costs nothing where there is none. */
export async function createGlints(packet,shelf){
  const water=packet.surfaces?.water??[],cells=new Map(),key=(x,y)=>Math.floor(x/4)+','+Math.floor(y/4);
  for(let i=0;i<water.length;i+=9){const k=key(water[i],water[i+2]);if(!cells.has(k))cells.set(k,[water[i],water[i+1],water[i+2]]);}
  if(!cells.size)return null;
  const nearest=(at,within=reach)=>{const n=Math.ceil(within/4);let best=null,d=within;for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const c=cells.get(key(at.x+i*4,at.z+j*4));if(!c||c[1]>at.y)continue;const e=Math.hypot(c[0]-at.x,c[2]-at.z);if(e<d){d=e;best=c;}}return best;};
  const things=(packet.placements??[]).filter(p=>p.visual?.act1Model?.library==='act2');
  const houses=things.filter(p=>p.visual.act1Model.solid?.[2]>2.4&&p.visual.act1Model.solid[1]>2);
  // Does another house stand between the light and the water it would lie on?
  const hidden=(own,at,to)=>houses.some(h=>{
    if(h===own||Math.hypot(h.x-at.x,h.y-at.z)>reach+6)return false;
    const [w,d,t]=h.visual.act1Model.solid,s=h.scale??1,c=Math.cos(-(h.rotation??0)),v=Math.sin(-(h.rotation??0));
    for(let k=1;k<8;k++){const u=k/8,x=at.x+(to[0]-at.x)*u-h.x,y=at.z+(to[2]-at.z)*u-h.y,z=at.y+(to[1]-at.y)*u;if(z<h.z+t*s&&Math.abs(x*c+y*-v)<w*s/2&&Math.abs(x*v+y*c)<d*s/2)return true;}
    return false;
  });
  const shapes=new Map(),lights=[],q=new THREE.Quaternion();
  for(const p of things){
    const {model,axes=[1,1,1],scale=1}=p.visual.act1Model;
    if(!nearest(new V(p.x,p.z+12,p.y)))continue;
    if(!shapes.has(model))shapes.set(model,shelf().tiers(model).then(t=>panes(t[0]),()=>[]));
    const size=(p.scale??1)*scale,lamp=/lamp|lantern/.test(model);q.setFromAxisAngle(UP,p.rotation??0);
    for(const pane of await shapes.get(model)){
      const at=pane.at.clone().multiply(new V(...axes)).multiplyScalar(size).applyQuaternion(q).add(new V(p.x,p.z,p.y)),way=pane.way.clone().applyQuaternion(q);way.y=0;
      const round=lamp||way.length()<pane.area*.5;way.normalize();
      const to=nearest(at);if(!to||!round&&(to[0]-at.x)*way.x+(to[2]-at.z)*way.z<0||hidden(p,at,to))continue;
      lights.push({at,way,round,size:Math.min(.7,Math.sqrt(pane.area)*.4),power:lamp?1:.62*Math.min(1,pane.area)});
    }
  }
  const fires=new Set(),ahead=new V();
  return {
    update(camera,flames){
      const eye=camera.position;
      for(const flame of flames??[])if(!fires.has(flame)){const near=flame.far||!!nearest(flame.at,28);fires.add(flame);if(near)lights.push({at:flame.at,way:new V(),round:true,size:.5*flame.size,flame});}
      // The ones that tell most in this view: strong, near, and not behind the lens.
      camera.getWorldDirection(ahead);const flat=Math.hypot(ahead.x,ahead.z);
      for(const l of lights){
        const x=l.at.x-eye.x,z=l.at.z-eye.z,d=Math.hypot(x,l.at.y-eye.y,z),power=(l.flame?l.flame.power*1.5:l.power)*lamplit.rbLamp.value;
        const before=flat<.3?1:smoothstep((x*ahead.x+z*ahead.z)/flat/Math.max(.1,Math.hypot(x,z)),-.35,.15);
        l.now=power*before*(1-(l.flame?.far?smoothstep(d,110,150):smoothstep(d,65,90)));l.worth=l.now*(l.flame?2+l.size:1)/(5+d);
      }
      lights.sort((a,b)=>b.worth-a.worth);
      // The last of them has faded before another takes its place.
      const least=lights[most]?.worth??0;let n=0;
      for(const l of lights){
        if(n>=most)break;
        const power=l.now*(least?smoothstep(l.worth,least,least*1.35):1);if(power<.004)continue;
        glints.rbGlint.value[n].set(l.at.x,l.at.y,l.at.z,power);glints.rbGlintWay.value[n].set(l.way.x,l.way.z,l.size,l.round?1:0);n++;
      }
      glints.rbGlints.value=n;
    },
    dispose(){glints.rbGlints.value=0;},
  };
}
