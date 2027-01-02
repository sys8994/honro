import {grotto,moonsea} from './palettes.mjs';
import {polar} from '../act2/palettes.mjs';
import {createSea} from './sea.mjs';
import {createSkylight} from '../act2/skylight.mjs';
import {addLight} from '../water.mjs';
import {farTower,rigging} from './coast.mjs';
import {THREE} from '../../../characters/world-api.mjs';

// 38장. No fire of its own. The moon comes down three holes, each its own shape; between them the water keeps the
// least of lights where it touches stone, and here and there somebody has left a lamp.
let far,rig,glows,fall,drip;
const shores=[[50,102,.4],[42,84,.4],[90,72,.4],[92,49,.5],[104,48,.4],[108,64,.4],[98,66,.3],[93,99,.4],[66,103,.3],[106,90,.4]];

/** Small stones or shells lying on the ground: rows [x,y,spread], one mesh. */
function strewn(ctx,{shape,color,rows,count,size,flat=.55,keep=()=>true,salt=0}){
  const material=ctx.own(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.62})),mesh=new THREE.InstancedMesh(ctx.own(shape),material,count),m=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color(),V=THREE.Vector3;let n=0;
  for(let i=0;i<count*5&&n<count;i++){
    const [x0,y0,r]=rows[i%rows.length],a=ctx.rng(i,1,salt)*6.283,d=Math.sqrt(ctx.rng(i,2,salt))*r,x=x0+Math.cos(a)*d,y=y0+Math.sin(a)*d,z=ctx.land(x,y,6.2+(y<50?7:0));
    if(!keep(x,y,z,ctx.rng(i,8,salt)))continue;
    const s=size[0]+(size[1]-size[0])*ctx.rng(i,3,salt)**2.4;
    q.setFromEuler(new THREE.Euler((ctx.rng(i,4,salt)-.5)*.5,ctx.rng(i,5,salt)*6.28,(ctx.rng(i,6,salt)-.5)*.5));
    mesh.setMatrixAt(n,m.compose(new V(x,z+s*flat*.35,y),q,new V(s*(1+.5*ctx.rng(i,7,salt)),s*flat,s)));
    const t=.55+.75*ctx.rng(i,9,salt);mesh.setColorAt(n++,c.setRGB(...color).multiplyScalar(t));
  }
  mesh.count=n;mesh.castShadow=false;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.raycast=()=>{};ctx.still.add(mesh);return mesh;
}
/** Rain and seep that come down one hole: long drops, thick at the lip side, breaking on the floor. */
function chimneyRain(ctx,{at:[x,y],z,top,r,count=220,color=[.40,.52,.56]}){
  const g=new THREE.InstancedBufferGeometry(),seed=new Float32Array(count*4);for(let i=0;i<seed.length;i++)seed[i]=ctx.rng(i,31);
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,4));g.instanceCount=count;
  const u={t:{value:0},c:{value:new THREE.Color(...color)}},m=ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,...addLight,uniforms:u,
    vertexShader:`attribute vec4 seed;uniform float t;varying float k;void main(){float f=fract(seed.x+t*(.55+.25*seed.w)),h=${(top-z).toFixed(2)}*(1.-f*f),a=seed.y*6.2832,r=${r.toFixed(2)}*(seed.z<.45?.22:sqrt(seed.z));
      vec3 p=vec3(${x.toFixed(2)}+cos(a)*r,${z.toFixed(2)}+h,${y.toFixed(2)}+sin(a)*r);vec3 s=normalize(cross(vec3(0.,1.,0.),cameraPosition-p));float d=length(cameraPosition-p);
      p+=s*position.x*(.003+.0006*d)+vec3(0.,position.y*(.10+.5*f),0.);k=smoothstep(0.,.12,f)*(.30+.70*position.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:'uniform vec3 c;varying float k;void main(){gl_FragColor=vec4(c*k*.24,1.);}'})),mesh=new THREE.Mesh(ctx.own(g),m);
  mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.renderOrder=5;mesh.name='chimney rain';ctx.group.add(mesh);return {update(){u.t.value=ctx.time%900;}};
}

export default {
  profile:'act4-08',sight:300,palette:[{...grotto,direction:polar(-62,80),skySun:polar(-62,80),sun:[.66,.80,.96],strength:5.2,sky:[.27,.37,.41],ground:[.12,.135,.125],fogColor:[.013,.027,.032],fogGlow:[.045,.070,.072],middle:[.010,.019,.024],rim:[.026,.050,.058],saturation:1.0,exposure:2.05,contrast:1.24,shadowsTint:[-.003,.001,.005],outline:[1.6,1.9,1.9]},
    {...moonsea,sun:[.58,.74,1],strength:5.0,sky:[.17,.28,.37],shadowsTint:[-.004,.002,.004],cloudLit:[.30,.36,.42],cloudShape:[.78,.84,.38],exposure:1.5,saturation:.96,fogColor:[.024,.048,.066]}],
  blend(b,app,ctx){const at=ctx.anchor('exit');return at?ctx.near(ctx.eye(b,app),[at.x,at.y,13,12]):0;},
  traits:{village:true,underground:true,laid:true,rock:{from:'wet',mossColor:[.017,.024,.011],pale:[.205,.200,.180],deep:[.046,.047,.047],seam:[.175,.125,.080],stain:[.018,.021,.021],silt:[.118,.112,.096]},cover:false,
    day:{at:[98.6,55],radius:6.6,soft:3,rock:'granite',pale:[.23,.225,.20],deep:[.07,.072,.068],silt:[.12,.11,.085],turf:[.026,.034,.016]},green:[26,67,2.9,2],lamp:{power:1.5,reach:1.3}},
  dress(ctx){far=farTower(ctx,{at:[152,-50],size:.8,height:20,long:100,wide:46,yaw:.4,lamp:()=>1});
    createSea(ctx,{deep:[.0013,.0048,.0050],shallow:[.0040,.0130,.0115],foam:[.17,.24,.225],sun:[.03,.04,.045],swell:.06,chop:.05,clear:2.2,surf:.42,mud:0,sand:[.075,.072,.062],seconds:9,slate:{posts:true,beds:[.5,1.7,.6],shelf:1.1,pools:.55,moss:.5,face:[.092,.090,.082]}});
    for(const at of ['skylight','skylight-2'])createSkylight(ctx,{at,bounce:1.5,color:0xcfe0f0});
    const pit=createSkylight(ctx,{at:'skylight-3',bounce:1.8,color:0xcfe0f0,motes:0});
    fall=chimneyRain(ctx,{at:[26,67],z:ctx.land(26,67,6),top:pit?.top.y??22,r:1.7});
    glows=shores.map(([x,y,z])=>ctx.light({at:[x,y,z],color:0x6fb8a6,intensity:3,reach:11,halo:0}));
    strewn(ctx,{shape:new THREE.SphereGeometry(1,7,5),color:[.082,.083,.078],rows:[[20,104,10],[27,106,8],[14,102,7],[33,104,7],[143,45,9],[20,104,9]],count:3000,size:[.055,.27],keep:(x,y,z,r)=>z>-.3&&z<2.9&&(z<1.7||r<.5)});
    strewn(ctx,{shape:new THREE.ConeGeometry(1,.8,7,1,true),color:[.46,.43,.37],rows:[[33.6,33,3],[34.6,34,4.4],[33.6,33,3],[34.6,34,4.4],[33,32.6,2]],count:430,size:[.04,.11],flat:.8,salt:7});
    // Four shares, each let fall where somebody sat.
    strewn(ctx,{shape:new THREE.ConeGeometry(1,.8,7,1,true),color:[.12,.112,.095],rows:[[79.5,71.7,.5],[78.9,74.5,.42],[74.7,74.1,.55],[75.4,70.7,.4]],count:130,size:[.03,.075],flat:.7,salt:11});
    drip=chimneyRain(ctx,{at:[33.3,46.7],z:ctx.land(33.3,46.7,9)+.6,top:11.4,r:.12,count:9});
    rig=rigging(ctx,{ropes:[[[134,17,16],[141,14,7.4],1.2,.13],[[134,17,14],[143,18,6.4],1,.11],[[158,15,19],[151,14,8],1.6,.13],[[158,15,16],[150,18,6.6],1.2,.11],[[147,6,17],[146,13,9],.8,.12],[[134,17,16],[158,15,19],3.4,.10],[[134,17,15.4],[147,6,17],2,.09],[[147.2,55.9,14],[146,20,8.4],3.2,.09],[[147.2,55.9,11.4],[151.6,50,2.4],.8,.05],
        [[88.6,96.4,12.5],[89.6,97.2,4.6],.1,.03],[[96,97.4,12.5],[95.4,98.8,4.6],.1,.03]],
      nets:[{a:[136,16,12.6],b:[156,15.4,14],drop:10,sag:3},{a:[137,18,8],b:[153,19,8.4],drop:7,sag:1.6},{a:[140,12,8],b:[150,10,9],drop:6,sag:1},{a:[88.8,96.6,5.6],b:[96.2,97.6,5.6],drop:3,sag:.4,cell:.46,r:.018},{a:[88.8,98.4,5.6],b:[96.2,99.4,5.6],drop:3.4,sag:.5,cell:.46,r:.018}]});
  },
  update(ctx){far?.update();ctx.sea?.update();rig?.update();fall?.update();drip?.update();for(const [i,l] of (glows??[]).entries())if(l)l.intensity=2.6+1.1*Math.sin(ctx.time*.7+i*1.9);},
  dispose(){far=rig=glows=fall=drip=null;},
};
