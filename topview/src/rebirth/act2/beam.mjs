import {THREE} from '../../../characters/world-api.mjs';

// One round hole high above, its day falling along the key light. Where the
// shadow map does not reach, this alone says what the light lies on, so a far
// face stays lit while the map looks at the floor. Read when a draw needs it:
// the box of the map moves with the lens.
export const beam={light:null,at:new THREE.Vector3(),radius:0,value:{
  get x(){return beamAt().x;},get y(){return beamAt().y;},
  get z(){const c=beam.light?.shadow.camera;return beam.radius&&c?beam.radius/(c.right-c.left):0;},
  get w(){const s=beam.light;return s?1/Math.max(.1,(s.position.y-s.target.position.y)/s.position.distanceTo(s.target.position)):1;}}};
const beamPoint=new THREE.Vector3(),beamAt=()=>beam.light&&beam.radius?beamPoint.copy(beam.at).applyMatrix4(beam.light.shadow.matrix):beamPoint.set(0,0,0);
export const beamGLSL=`uniform vec4 rbBeam;
float rbBeamAt(vec2 at){return rbBeam.z>0.?1.-smoothstep(.94,1.02,length((at-rbBeam.xy)*vec2(1.,rbBeam.w))/rbBeam.z):0.;}
`;
