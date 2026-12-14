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

export const waterStrandsGlsl=waterNoiseGlsl+`
  vec3 waterStrands(float x,float travel){
    float group=waterNoise(vec2(x*4.3,travel*2.6));
    float wide=waterNoise(vec2(x*7.1+group*.57,travel*3.9));
    float narrow=waterNoise(vec2(x*26.3+wide*.64,travel*5.5+group));
    float torn=waterNoise(vec2(x*46.1+narrow*.36,travel*11.8));
    float density=smoothstep(.22,.82,group*.6+wide*.4);
    float strands=smoothstep(.35,.81,wide*.10+narrow*.57+torn*.33)*(.56+density*.44);
    return vec3(group,density,strands);
  }
`;
