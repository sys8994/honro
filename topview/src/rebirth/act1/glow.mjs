import {THREE} from '../../../characters/world-api.mjs';

// A small fire seen from afar, or a room lit from inside: light that is only
// looked at. A real lamp would make every material of the field compile anew.
// The look's lit air takes the same spots through `air()`.
const vertexShader=`uniform vec2 size;varying vec2 vAt;
  void main(){vAt=position.xy*2.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*size;gl_Position=projectionMatrix*p;}`;
const fragmentShader=`uniform vec3 color;uniform float core,power;varying vec2 vAt;
  void main(){float r=length(vAt);if(r>=1.)discard;float soft=pow(1.-r,2.4),heart=(1.-smoothstep(core*.35,core,r));gl_FragColor=vec4(color*(soft*.55+heart*3.2)*power,0.);}`;
export function createGlow({size=[.7,.7],color=[1,.50,.18],core=.12,power=1,intensity=20}={}){
  const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,fog:false,
    blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,
    uniforms:{size:{value:new THREE.Vector2(...size)},color:{value:new THREE.Color(...color)},core:{value:core},power:{value:power}}});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),material),lit={at:mesh.position,light:{intensity,color:material.uniforms.color.value}};
  mesh.name='REBIRTH glow';mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.visible=false;mesh.renderOrder=905;
  return {
    mesh,air:()=>mesh.visible?[lit]:[],
    // Metres of the map: east, south, height.
    show(at,strength=1){mesh.visible=!!at&&strength>0;if(at){mesh.position.set(at[0],at[2],at[1]);material.uniforms.power.value=power*strength;lit.light.intensity=intensity*strength;}},
    dispose(){mesh.removeFromParent();mesh.geometry.dispose();material.dispose();},
  };
}
// A flame is never still.
export const flicker=(t,k=0)=>.90+.07*Math.sin(t*11.3+k)+.05*Math.sin(t*23.7+k*3.1)+.03*Math.sin(t*5.1+k*7);
