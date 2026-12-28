import {THREE} from '../characters/world-api.mjs';

// The near map is dense and follows the player. A surface past its edge used to
// lose its shade, and got it back when the lens turned. This second map of the
// still scenery stands behind it: wide, coarse, seldom drawn, and shared by every
// receiver and by the shafts of light. `place` leads from near to far map space.
export const farShadow={map:null,place:new THREE.Matrix4(),reach:0};
export const farShadowGLSL=`
struct HonroFarShadow { highp sampler2D map; mat4 place; float reach; };
uniform HonroFarShadow honroFar;
float honroFarOpen(ivec2 p,float z){
  return step(z,dot(texelFetch(honroFar.map,p,0),vec4(255./256.,255./65536.,255./16777216.,1./16777216.)));
}
// \`near\` is a point in the near map, \`open\` what stands past both maps.
float honroFarShade(vec3 near,float open){
  vec3 q=(honroFar.place*vec4(near,1.)).xyz;
  vec2 rim=abs(q.xy-.5)*2.;
  float inside=1.-smoothstep(.95,.995,max(rim.x,rim.y));
  if(inside<=0.||q.z>=1.)return open;
  // A texel is about 11 cm: weigh four of them, whatever the quality setting.
  vec2 at=q.xy*honroFar.reach-.5,f=fract(at);ivec2 p=ivec2(floor(at));
  vec4 lit=vec4(honroFarOpen(p,q.z),honroFarOpen(p+ivec2(1,0),q.z),honroFarOpen(p+ivec2(0,1),q.z),honroFarOpen(p+ivec2(1,1),q.z));
  return mix(open,mix(mix(lit.x,lit.y,f.x),mix(lit.z,lit.w,f.x),f.y),inside);
}
// 0 well inside the near map, 1 at its edge and past it.
float honroPastNear(vec3 near){
  vec2 rim=abs(near.xy-.5)*2.;
  return near.z>1.?1.:smoothstep(.90,.99,max(rim.x,rim.y));
}
`;

{
  const chunk=THREE.ShaderChunk,from=chunk.shadowmap_pars_fragment;
  const head='float getShadow(',start='float shadow = ',end='return mix( 1.0, shadow, shadowIntensity );';
  const at=from.indexOf(head),stop=from.indexOf(end,at);
  if(at<0||stop<0||from.indexOf(start,at)>stop)throw Error('far shadow: shadow filter not found');
  const line=from.indexOf(';',from.indexOf('shadowCoord.z += shadowBias',at))+1;
  chunk.shadowmap_pars_fragment=from.slice(0,at)+farShadowGLSL+from.slice(at,line)+
    '\n\t\tfloat honroPast = honroFar.reach > 0.0 ? honroPastNear( shadowCoord.xyz ) : 0.0, honroOpen = shadow;'+
    from.slice(line,stop)+
    'if ( honroPast > 0.0 ) shadow = mix( shadow, honroFarShade( shadowCoord.xyz, honroOpen ), honroPast );\n\t\t'+from.slice(stop);
  for(const shader of Object.values(THREE.ShaderLib))
    if(shader.fragmentShader.includes('<shadowmap_pars_fragment>'))shader.uniforms.honroFar={value:farShadow};
}

// A box that waits. It moves only when what it must show has left `hold`, and
// then by whole texels across the light, so the edges of a shadow stay put.
export class ShadowBox {
  constructor(size){this.size=size;this.center=new THREE.Vector3();this.extent=0;}
  follow(point,extent,hold,right,up,direction){
    const {center,size}=this,u=point.dot(right),v=point.dot(up),w=point.dot(direction);
    const turned=this.direction&&!this.direction.equals(direction);
    const far=extent!==this.extent||Math.abs(u-center.dot(right))>hold||Math.abs(v-center.dot(up))>hold||
      Math.abs(w-center.dot(direction))>extent*.5;
    if(!far&&!turned)return false;
    const texel=2*extent/size,at=far?point:center;
    const x=Math.round(at.dot(right)/texel)*texel,y=Math.round(at.dot(up)/texel)*texel,z=at.dot(direction);
    center.copy(right).multiplyScalar(x).addScaledVector(up,y).addScaledVector(direction,z);
    this.extent=extent;(this.direction??=new THREE.Vector3()).copy(direction);
    return true;
  }
}
