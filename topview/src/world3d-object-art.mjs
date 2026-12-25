import {GLTFLoader,THREE} from '../characters/world-api.mjs';

const variants=new Map();

export function objectArt(search){
  const query=new URLSearchParams(search);
  const mode=query.get('art4');
  if(mode==='0')return null;
  const explicit=mode==='mesh'||mode==='hybrid';
  const sculpt=!explicit&&query.get('artq')!=='0'&&query.get('artqProps')!=='0';
  const q2=sculpt&&query.get('artq2')!=='0';
  return {pine:q2?'q2':sculpt?'q':mode==='mesh'?'mesh':'hybrid',rock:sculpt,finish:!explicit,
    q2,rockMaps:q2&&query.get('artq2RockPbr')!=='0'};
}

export function loadPropVariant(name,folder){
  if(!name)return null;
  if(!variants.has(name)&&name.includes('#')){
    // `file#node,node^2.5,node*.4`: some parts of one file, a part lifted by
    // metres or stretched along its own height.
    const [file,parts]=name.split('#');
    variants.set(name,loadPropVariant(file,folder).then(meshes=>parts.split(',').flatMap(part=>{
      const [,node]=/^([\w-]+)(([\^*])(-?[\d.]+))?$/.exec(part)??[],how=part[node?.length],k=+part.slice(node?.length+1);
      const own=meshes.filter(m=>{while(m.parent?.parent)m=m.parent;return m.name===node;});
      if(!own.length)throw Error('Missing prop part: '+name);
      return own.map(source=>{
        const model=new THREE.Mesh(source.geometry,source.material);
        model.name=source.name;
        source.matrixWorld.decompose(model.position,model.quaternion,model.scale);
        if(how==='^')model.position.y+=k;
        if(how==='*')model.scale.y*=k;
        model.updateMatrixWorld(true);
        return model;
      });
    })).catch(error=>{variants.delete(name);throw error;}));
  }
  if(!variants.has(name)){
    const file=new URL(name+'.glb',folder);
    variants.set(name,new GLTFLoader().loadAsync(file.href).then(({scene})=>{
      scene.updateMatrixWorld(true);
      const meshes=[];
      scene.traverse(model=>{if(model.isMesh)meshes.push(model);});
      if(!meshes.length)throw Error('Missing prop variant geometry: '+name);
      return meshes;
    }).catch(error=>{
      variants.delete(name);
      throw error;
    }));
  }
  return variants.get(name);
}

const finishColor={
  rock:`
    vec3 scan=texture2D(honroPropStone,vMapUv*.78+vec2(.13,.19)).rgb;
    vec3 pigment=diffuseColor.rgb;
    float ledge=smoothstep(.29,.90,vHonroProp.y)*top;
    float foot=1.0-smoothstep(.07,.31,vHonroProp.y);
    diffuseColor.rgb=mix(pigment,scan*vec3(.78,.85,.88),.10+.23*ledge);
    diffuseColor.rgb*=mix(vec3(.83,.90,.83),vec3(1.36,1.31,1.25),ledge);
    diffuseColor.rgb*=mix(vec3(1.0),vec3(.77,.82,.76),foot*.59);
  `,
  foundation:`
    float rain=1.0-smoothstep(.05,.25,vHonroProp.y);
    float stain=.5+.5*sin(vHonroProp.x*8.1+vHonroProp.z*4.6);
    vec3 coping=mix(vec3(1.16,1.15,1.11),vec3(1.42,1.36,1.25),top);
    diffuseColor.rgb*=mix(coping,vec3(.64,.78,.68),rain*(.64+.20*stain));
  `,
  wood:`
    float way=1.0-smoothstep(.32,.90,abs(vHonroProp.z));
    float board=smoothstep(-.13,-.02,vHonroProp.y)*(1.0-smoothstep(.13,.27,vHonroProp.y));
    float loss=.79+.21*sin(vHonroProp.x*1.29+sin(vHonroProp.z*3.));
    float wear=way*board*top*loss;
    float splash=1.0-smoothstep(-.53,-.09,vHonroProp.y);
    diffuseColor.rgb*=mix(vec3(1.0),vec3(1.36,1.29,1.17),wear);
    diffuseColor.rgb*=mix(vec3(1.0),vec3(.68,.77,.74),splash*.79);
  `,
  masonry:`
    float worn=top*(.73+.27*sin(vHonroProp.x*1.8+vHonroProp.z*2.7));
    float damp=1.0-smoothstep(-.48,-.04,vHonroProp.y);
    diffuseColor.rgb*=mix(vec3(1.0),vec3(1.28,1.25,1.17),worn);
    diffuseColor.rgb*=mix(vec3(1.0),vec3(.70,.80,.77),damp*.83);
  `,
  roof:`
    float flake=.84+.16*sin(vHonroProp.x*5.8+vHonroProp.z*8.3);
    diffuseColor.rgb*=mix(vec3(.78,.82,.88),vec3(1.24,1.28,1.39),top*flake);
  `,
  bark:`
    vec3 grain=diffuseColor.rgb;
    float value=dot(grain,vec3(.25,.66,.09));
    float relief=smoothstep(.027,.145,value);
    vec3 foot=mix(grain,vec3(value)*vec3(1.10,1.05,.97),.52);
    foot*=mix(vec3(.93,1.0,1.04),vec3(1.32,1.30,1.26),relief);
    vec3 branch=grain*vec3(1.13,1.05,.98);
    diffuseColor.rgb=mix(foot,branch,smoothstep(.24,1.55,vHonroProp.y)*.78);
  `,
  timber:`
    float rubbed=.5+.5*sin(vHonroProp.x*4.1+vHonroProp.y*.90);
    diffuseColor.rgb*=mix(vec3(.92,.92,.96),vec3(1.22,1.12,1.06),max(top,.44*rubbed));
  `,
};

export function objectFinish(model,kind,stone,q2=false){
  const name=model.name.toLowerCase();
  let role;
  if(kind==='rock'&&stone&&model.material.map)role='rock';
  if(q2&&kind==='pine'&&model.material.name==='weathered-red-pine-bark')role='bark';
  if(kind==='bridge_ne')role='wood';
  if(kind==='bridge_se')role='masonry';
  if(kind==='ruin_gate')role='timber';
  if(kind==='shrine'){
    if(name.includes('granite'))role='foundation';
    else if(name.includes('tiles')||name.includes('ridge'))role='roof';
    else if(/frame|door|rafters/.test(name))role='timber';
  }
  if(!role)return model.material;
  const result=model.material.clone();
  result.onBeforeCompile=shader=>{
    shader.vertexShader=`varying vec3 vHonroProp; varying float vHonroTop;\n`+
      shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvHonroProp=position; vHonroTop=normal.y;');
    shader.fragmentShader=`varying vec3 vHonroProp; varying float vHonroTop;\n`+shader.fragmentShader;
    if(role==='rock'){
      shader.uniforms.honroPropStone={value:stone};
      shader.fragmentShader='uniform sampler2D honroPropStone;\n'+shader.fragmentShader;
    }
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float top=smoothstep(.30,.92,vHonroTop);
      ${finishColor[role]}
    `);
  };
  result.customProgramCacheKey=()=>`honro-prop-${role}`;
  return result;
}

export function actorFinish(model,kind){
  if(kind!=='seolo'&&kind!=='boar')return;
  const seen=new Set();
  model.traverse(part=>{
    if(!part.isMesh)return;
    for(const material of [].concat(part.material)){
      if(!material.vertexColors||seen.has(material)||(kind==='seolo'&&!material.name.includes('cloth')))continue;
      seen.add(material);
      material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          float value=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
          float soft=smoothstep(.018,.046,value)*(1.0-smoothstep(.092,.20,value));
          diffuseColor.rgb+=soft*${kind==='boar'?'vec3(.031,.025,.018)':'vec3(.014,.022,.027)'};
        `);
      };
      material.customProgramCacheKey=()=>`honro-actor-value-${kind}`;
    }
  });
}
