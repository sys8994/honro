export const waterNoiseGlsl=`
  float waterHash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float waterNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(waterHash(i),waterHash(i+vec2(1.,0.)),f.x),
      mix(waterHash(i+vec2(0.,1.)),waterHash(i+1.),f.x),f.y);
  }
`;
