// What the sea leaves on the land it covers twice a day. Every rebuilt ground
// and rock shares these uniforms; without a sea they stay at nothing.
//   rbShore    x the high-water mark, y where the water stands now, z how much of it there is, w how muddy (0 sand, 1 mud)
//   rbSand     colour of the bed
//   rbDune     x how high above the high-water mark blown sand lies, y how much of it, z how pale it dries
//   rbSlate    a coast of bare stone: x how high the waves have planed a shelf, y how much of it holds pools, z moss left on the faces, w 1 bedded stone, 2 stone that stands in columns: its upright sides show joints, not beds
//   rbFace     colour of that stone
//   rbBeds     how plainly its beds show (0 massive rock, 1 banded), how thick they lie (1: about 60 cm), how far they lean and fold
//   rbSeaward  bearing of the open horizon (x, z), cosine of half its width, amount: no painted hills stand there
import {THREE} from '../../characters/world-api.mjs';
export const shore={rbShore:{value:new THREE.Vector4(0,0,0,0)},rbSand:{value:new THREE.Color()},rbDune:{value:new THREE.Vector4(1,0,0,0)},rbSlate:{value:new THREE.Vector4(0,0,0,0)},rbFace:{value:new THREE.Color()},rbBeds:{value:new THREE.Vector3(1,1,1)}};
export const seaward={rbSeaward:{value:new THREE.Vector4(0,1,2,0)}};
const rad=Math.PI/180;
export function setShore(row){
  shore.rbShore.value.set(row?.top??0,row?.level??0,row?1:0,row?.mud??0);
  shore.rbDune.value.set(...(row?.dune??[1,0,1]),0);
  const k=row?.slate;shore.rbSlate.value.set(k?.shelf??0,k?.pools??.5,k?.moss??.35,k?(k.posts?2:1):0);if(k){shore.rbFace.value.setRGB(...k.face);shore.rbBeds.value.set(...(k.beds??[1,1,1]));}
  if(row?.sand)shore.rbSand.value.setRGB(...row.sand);
  const [bearing,half]=row?.open??[90,0];
  seaward.rbSeaward.value.set(Math.cos(bearing*rad),Math.sin(bearing*rad),row?.open?Math.cos(half*rad):2,row?.open?1:0);
}
export const shoreGLSL=`
    uniform vec4 rbShore;uniform vec3 rbSand;uniform vec4 rbDune;uniform vec4 rbSlate;uniform vec3 rbFace;uniform vec3 rbBeds;
    // Under the high-water mark: rippled bed where it is flat, dark weed and white shells where it is steep.
    void rbTide(vec3 p,float up){
      if(rbShore.z<=0.)return;
      float broad=textureLod(rbLayers,vec3(p.xz*.021,4.),2.).a,mid=textureLod(rbLayers,vec3(p.zx*.093+.4,6.),2.5).a;
      if(rbSlate.w>0.){
        // Bedded stone: lighter and darker courses on the faces; the planed shelf jointed, scoured, full of small pools.
        float low=1.-smoothstep(rbSlate.x-.4,rbSlate.x+.8,p.y+(mid-.5)*1.1),lies=smoothstep(.84,.965,up+(mid-.5)*.08);
        if(lies<.99){
          // Thin beds of one tilt through the whole coast, each its own tone, some of them rusted; dark in the seams and under every lip.
          Patch side=rbSides(4.,.31,1.2),mass=rbSides(4.,.087,1.);
          float level=p.y+(p.z*.03-p.x*.05)*rbBeds.z+(broad-.5)*1.4*rbBeds.z+(side.c.a-.5)*.05,bed=level*1.55/rbBeds.y+sin(level*1.13)*.95+sin(level*.41+1.)*1.7,n=floor(bed),f=bed-n,h=fract(sin(n*12.9898)*43758.5453),h2=fract(sin(n*78.233)*24634.6345),wide=fwidth(bed);
          float upright=step(1.5,rbSlate.w)*(1.-smoothstep(.05,.16,abs(up))),plain=max(smoothstep(.35,1.4,wide),upright),tone=mix(1.,mix(mix(.66,1.34,h),1.,plain*.75),rbBeds.x),seam=(1.-smoothstep(.04,.16+wide,min(f,1.-f)*(1.3-h2*.6)))*(1.-plain)*rbBeds.x*mix(1.,smoothstep(.34,.60,mass.c.a*.6+broad*.4),.65);
          float run=textureLod(rbLayers,vec3((p.x-p.z)*.071,p.y*.009,6.),1.5).a,seep=smoothstep(.50,.72,run*.7+broad*.4);
          vec3 stone=rbFace*mix(.50,1.50,side.c.a)*mix(.62,1.42,mass.c.a)*tone;
          stone*=mix(vec3(1.),vec3(1.62,1.08,.62),smoothstep(.62,.95,h2)*.55*(1.-upright)*rbBeds.x+smoothstep(.52,.70,broad*.6+mass.c.a*.4)*.35);
          stone*=(1.-.55*seam)*(1.-.42*seep)*mix(.40,1.,smoothstep(-.75,.12,up));
          float green=smoothstep(.02,.09,rbStack.g-rbStack.b*1.25)*rbSlate.z*(1.-low)*smoothstep(-.1,.5,up);
          rbStack.rgb=mix(rbStack.rgb,stone,(1.-lies)*(1.-green));rbTilt=mix(rbTilt,side.n+mass.n*.8,(1.-lies)*(1.-green));rbRough=mix(rbRough,mix(.78,.50,max(low,seep*.6)),1.-lies);
        }
        if(low*lies>.01){
          Patch top=rbTop(4.,.23,1.1,.2),wide=rbTop(4.,.075,.8,.2);
          vec2 q=mat2(.94,.34,-.34,.94)*p.xz+vec2(mid,broad)*2.2;vec2 j=abs(fract(q/vec2(3.1,1.9)+vec2(floor(q.y/1.9)*.37,0.))-.5);
          float cut=(1.-smoothstep(.012,.055,min((.5-j.x)*1.6,.5-j.y))),lie=mid*.60+broad*.36-(top.c.a-.5)*.30+cut*.035+(rbSlate.y-.7)*.12;
          vec3 stone=rbFace*mix(.50,1.38,top.c.a)*mix(.72,1.28,wide.c.a)*(1.-.62*cut);
          stone=mix(stone,vec3(.052,.060,.022)*mix(.6,1.3,top.c.a),smoothstep(.40,.60,broad*.6+(1.-top.c.a)*.4)*.42);
          // Water stands only where the shelf is level; it gathers along the joints, and the stone round it stays damp.
          float level=smoothstep(.972,.996,up),pool=smoothstep(.606,.652,lie)*level*step(.01,rbSlate.y);
          float rim=smoothstep(.50,.62,lie)*mix(.45,1.,level)*(1.-pool);stone*=1.-rim*.40;
          stone=mix(stone,vec3(.010,.022,.022)+stone*.14,pool);
          float k=low*lies;rbStack=mix(rbStack,vec4(stone,top.c.a),k);rbTilt=mix(rbTilt,(top.n+wide.n*.7)*(1.-pool),k);rbRough=mix(rbRough,mix(mix(.62,.34,rim),.045,pool),k);
        }
      }
      float line=p.y-rbShore.x+(mid-.5)*.55+(broad-.5)*.35,under=1.-smoothstep(-.10,.30,line);
      if(rbDune.y>0.&&under<1.){
        // Blown sand: whole near the water, then in tongues between the grass, last in the wheel ruts.
        float tongue=mid*.52+broad*.62+(rbStack.a-.5)*.42-smoothstep(0.,rbDune.x,line)*.62;
        float lie=smoothstep(.30,.52,tongue)*rbDune.y*smoothstep(.72,.90,up);
        if(lie>.01){
          Patch dry=rbTop(6.,.37,.6,.2);vec2 q=p.xz+vec2(broad,mid)*6.;float r=sin(q.y*11.+sin(q.x*1.3)*1.1+mid*5.);
          rbStack=mix(rbStack,vec4(rbSand*rbDune.z*mix(.70,1.18,dry.c.a)*(1.+r*.05),dry.c.a),lie);rbTilt=mix(rbTilt,dry.n*.6+vec3(0.,0.,r*.10),lie);rbRough=mix(rbRough,.93,lie);
        }
      }
      if(under<=0.)return;
      float flat_=smoothstep(.80,.95,up+(rbStack.a-.5)*.12),wet=max(.30+.35*rbShore.w,1.-smoothstep(.04,.62,p.y-rbShore.y+(mid-.5)*.35));
      if(flat_>.01){
        Patch bed=rbTop(6.,.52,.9,.4),silt=rbTop(3.,.27,.5,.3);
        float grain=mix(bed.c.a,silt.c.a,.4+.6*rbShore.w),shell=smoothstep(.60,.76,mid*.6+broad*.4)*(1.-rbShore.w*.8);
        // Ripples the last water drew: they bend round every hollow.
        vec2 q=p.xz+vec2(broad,mid)*2.6;float r=sin(q.y*7.4+sin(q.x*.9)*1.3+mid*2.)*smoothstep(.30,.62,broad)*(1.-rbShore.w*.45);
        vec3 sand=rbSand*mix(.62,1.22,grain)*(1.+r*.10);
        sand=mix(sand,bed.c.rgb*vec3(1.25,1.18,1.05),shell*.75);
        rbStack=mix(rbStack,vec4(sand,grain),under*flat_);
        rbTilt=mix(rbTilt,mix(silt.n*.7,bed.n,shell)+vec3(0.,0.,r*.16),under*flat_);
        // Films of water stay in the troughs and hold the sky.
        float film=(1.-smoothstep(-.75,.10,r))*smoothstep(.42,.66,broad*.5+mid*.5+rbShore.w*.12)*(1.-shell)*(1.-rbShore.w*.9);
        rbRough=mix(rbRough,mix(mix(.72,.40,wet),.10,film*.85),under*flat_);rbTilt*=1.-film*under*flat_*.8;
        rbStack.rgb*=1.-film*.38*under*flat_;
      }
      float steep=under*(1.-flat_);
      if(steep>.01){
        Patch weed=rbSides(5.,.46,1.1);
        float hang=smoothstep(.36,.60,mid*.45+weed.c.a*.4+broad*.25-(1.-smoothstep(-1.7,-.3,line))*.05),crust=smoothstep(-.75,-.35,line)*(1.-smoothstep(-.15,.12,line))*smoothstep(.46,.66,weed.c.a*.62+mid*.38)*smoothstep(.36,.58,broad);
        vec3 stone=mix(rbStack.rgb*vec3(.50,.50,.52),rbSand*mix(.45,.95,weed.c.a),rbShore.w*.9);hang*=1.-rbShore.w*.6;crust*=1.-rbShore.w;
        stone=mix(stone,mix(vec3(.030,.036,.018),vec3(.085,.082,.030),weed.c.a),hang*.82*(1.-smoothstep(-.55,.0,line)));
        stone=mix(stone,mix(stone*1.5,vec3(.27,.255,.22),.6)*mix(.55,1.15,weed.c.a),crust*.6);
        rbStack.rgb=mix(rbStack.rgb,stone,steep);rbTilt+=weed.n*hang*steep*.5;
        rbRough=mix(rbRough,mix(.62,.26,wet),steep);
      }
      // The strand: what the last tide carried up and let lie.
      float strand=exp(-pow((line+.10)*5.2,2.))*smoothstep(.36,.58,mid*.6+rbStack.a*.4)*flat_;
      rbStack.rgb=mix(rbStack.rgb,vec3(.040,.034,.020),strand*.75);
      rbStack.rgb*=mix(1.,mix(.86,.58,1.-rbShore.w*.5),wet*under*flat_);
    }
`;
