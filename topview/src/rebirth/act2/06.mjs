import {THREE} from '../../../characters/world-api.mjs';
import {addLight} from '../water.mjs';
import {createSkylight,endBeam} from './skylight.mjs';
import {polar,shaftlit} from './palettes.mjs';
const c=(...v)=>v;

// 16장. 심연에 면한 마애석불. The hall has no colour but one slant of day, and the
// day lies on a face. Everything people did here is small and warm at its feet.
// The two eyes were cut to hold a lamp: lit, each looks at one place on the floor.
const face=[50,28,26.5],eyes={west:[47.95,28.2,26.58],east:[50.32,28.5,26.64]};
let gaze;
function createGaze(ctx,side){
  const [x,y,z]=eyes[side],spot=ctx.anchor('gaze-'+side);if(!spot)return null;
  const from=new THREE.Vector3(x,z,y),to=new THREE.Vector3(spot.x,spot.z??ctx.land(spot.x,spot.y),spot.y),long=from.distanceTo(to);
  const light={value:0},group=new THREE.Group();group.name='gaze '+side;ctx.group.add(group);
  // The look itself: a cone that is only light, thin at the eye and a mat wide below.
  const cone=new THREE.CylinderGeometry(.16,1.9,long,28,1,true).translate(0,-long/2,0);
  const air=ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,...addLight,uniforms:{light,span:{value:long}},
    vertexShader:'varying vec3 vN,vV;varying float vD;uniform float span;void main(){vec4 v=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-v.xyz);vD=-position.y/span;gl_Position=projectionMatrix*v;}',
    fragmentShader:'varying vec3 vN,vV;varying float vD;uniform float light;void main(){float rim=pow(abs(dot(normalize(vN),normalize(vV))),2.8);float a=rim*light*(.010+.045*pow(1.-vD,2.2))*(1.-smoothstep(.9,1.,vD));gl_FragColor=vec4(vec3(1.,.72,.38)*a,1.);}'}));
  const beam=ctx.mesh(cone,air,{role:'none',parent:group});beam.position.copy(from);beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),to.clone().sub(from).normalize());beam.renderOrder=5;beam.frustumCulled=false;
  const flame=ctx.mesh(new THREE.SphereGeometry(.17,14,8).scale(3.6,.55,.8),ctx.own(new THREE.MeshBasicMaterial({color:0xffc06a})),{role:'none',parent:group});flame.position.copy(from);
  const brow=ctx.light({at:from.clone().add(new THREE.Vector3(0,-.1,1.1)),color:0xffa654,intensity:0,reach:9,halo:0}),floor=ctx.light({at:to.clone().add(new THREE.Vector3(0,2.2,0)),color:0xffb765,intensity:0,reach:7,halo:0});
  return ()=>{const on=ctx.follow('gaze-'+side,ctx.flag('eye-'+side),2.6);light.value=on;flame.visible=beam.visible=on>.01;flame.scale.set(1,.3+.7*on,1);
    for(const [l,v] of [[brow,26],[floor,22]])if(l)l.intensity=v*on;};
}
export default {
  profile:'act2-06',
  palette:[{...shaftlit,
    sun:c(1,.955,.86),strength:9.6,direction:polar(112,47),skySun:polar(112,47),
    sky:c(.24,.33,.45),ground:c(.20,.16,.13),fill:2.15,environment:1.6,
    zenith:c(.002,.003,.005),middle:c(.005,.008,.012),rim:c(.006,.009,.014),glow:c(.010,.014,.020),
    fogColor:c(.007,.012,.019),fogGlow:c(.050,.055,.058),fogShape:[.0075,.075,-2,.0017],hollow:[-3,8,.05,2],
    shaft:c(.34,.33,.29),exposure:1.86}],
  traits:{underground:true,laid:true,rock:'granite',sun:true,lamp:{power:2.1,reach:1.7}},
  dress(ctx){createSkylight(ctx,{aim:face,radius:9.5,height:62,lid:150,fringe:0,bounce:.5,motes:90});
    // Seen from under the hole: only the white of a day nobody can reach.
    const day=ctx.mesh(new THREE.CircleGeometry(16,48).rotateX(Math.PI/2),ctx.own(new THREE.MeshBasicMaterial({color:new THREE.Color(.62,.72,.80),fog:false})),{role:'none'});day.position.set(45.6,41.5,39);day.castShadow=false;gaze=[createGaze(ctx,'west'),createGaze(ctx,'east')].filter(Boolean);},
  update(){for(const f of gaze??[])f();},
  dispose(){gaze=null;endBeam();},
};
