// ENV-A2 R2: authored silhouettes and shared PBR material source. Pure authoring code; no editor/runtime dependency.
export function createCaveR2(){
  // Authored silhouettes and seams; deterministic variation is restricted to surface marks and natural formations.
  const pal={
    damp_dark_wood:{rgb:[66,48,35],rough:.76,metal:0,kind:"wood"},
    smoked_old_wood:{rgb:[43,35,29],rough:.91,metal:0,kind:"wood"},
    patched_aged_wood:{rgb:[89,68,47],rough:.83,metal:0,kind:"wood"},
    wet_cave_stone:{rgb:[64,72,72],rough:.57,metal:0,kind:"stone"},
    weathered_carved_stone:{rgb:[91,91,80],rough:.84,metal:0,kind:"stone"},
    soot_stained_stone:{rgb:[49,52,50],rough:.90,metal:0,kind:"stone"},
    faded_cloth:{rgb:[99,81,59],rough:.96,metal:0,kind:"cloth"},
    oxidized_metal:{rgb:[69,75,68],rough:.78,metal:.65,kind:"metal"},
    dirty_ceramic:{rgb:[79,54,39],rough:.64,metal:0,kind:"ceramic"},
    cave_moss_surface:{rgb:[47,65,36],rough:.97,metal:0,kind:"moss"},
    flame:{rgb:[255,153,40],rough:.7,metal:0,kind:"flame"},
  };
  const D="damp_dark_wood",S="smoked_old_wood",P="patched_aged_wood",R="wet_cave_stone",K="weathered_carved_stone",B="soot_stained_stone",C="faded_cloth",I="oxidized_metal",J="dirty_ceramic",M="cave_moss_surface",F="flame";
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1));
  const mix=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t), frac=x=>x-Math.floor(x);
  function hash(x,y,k){return frac(Math.sin(x*127.1+y*311.7+k*73.91)*43758.5453123)}
  function noise(u,v,k){const x=Math.floor(u),y=Math.floor(v),a=smooth(frac(u)),b=smooth(frac(v));return mix(mix(hash(x,y,k),hash(x+1,y,k),a),mix(hash(x,y+1,k),hash(x+1,y+1,k),a),b)}
  function materialPixel(m,u,v){
    const p=pal[m],n=noise(u*5,v*5,2),f=noise(u*24,v*24,7),g=noise(u*65,v*65,11), stain=noise(u*3,v*7,17);
    let a=1,rough=p.rough,h=0,tint=[1,1,1];
    if(p.kind==="wood"){
      const warp=.13*noise(u*4,v*2,4)+.018*Math.sin(v*12+u*3);
      const grain=noise((u+warp)*44,v*2.8,8);
      const split=Math.pow(Math.max(0,Math.sin((u+warp)*Math.PI*41)),18);
      a=.72+.40*grain+.18*n-.20*split-.19*Math.pow(stain,3)-.20*Math.pow(1-v,3);h=.6*grain-.32*split+.10*f;rough+=.12*stain-.16*n;
      if(m===P)tint=[1.07,1.01,.90];if(m===S)a*=.83;
    }else if(p.kind==="stone"){
      const run=noise(u*22,v*1.7,9), band=.5+.5*Math.sin(v*19+noise(u*4,v*4,3)*3);
      const mineral=Math.pow(run,5)*(.5+.5*band), wet=Math.pow(noise(u*5,v*2,12),2);
      a=.68+.34*n+.17*f+.07*g+.32*mineral-.22*wet;h=.38*n+.35*f+.16*g+.24*mineral;rough+=.12*f-.25*wet;
      tint=[1+.11*mineral,1+.06*mineral,1-.12*mineral];
      if(m===B)a*=.87; if(m===K)a+=.12*band;
    }else if(p.kind==="cloth"){
      const weave=.5+.25*Math.sin(u*260)+.25*Math.sin(v*240);
      a=.72+.24*n+.13*weave-.30*Math.pow(stain,3);h=.20*weave+.15*f;rough=.92+.07*f;
    }else if(p.kind==="metal"){
      const oxide=Math.pow(n,1.5);a=.62+.48*f+.28*oxide; tint=[1-.23*oxide,1+.14*oxide,1+.01*oxide];h=.2*f+.13*g;rough+=.12*n-.15*f;
    }else if(p.kind==="ceramic"){
      const throwing=.5+.5*Math.sin(v*123+noise(u*3,v*4,6)*2);
      a=.74+.23*n+.09*throwing-.25*Math.pow(stain,3)-.15*Math.pow(1-v,4);h=.16*throwing+.24*f;rough+=.16*stain-.20*n;
    }else if(p.kind==="moss"){
      a=.60+.44*n+.27*f+.11*g;h=.5*f+.3*g;tint=[1+.1*f,1,1-.17*f];
    }
    return {rgb:p.rgb.map((v,i)=>Math.round(clamp(v*a*tint[i],0,255))),rough:clamp(rough,.25,1),h};
  }
  // No third-party encoder: standard PNG RGB, zlib stored blocks, CRC32.
  const ascii=s=>Uint8Array.from(Array.from(s,c=>c.charCodeAt(0)));
  const join=parts=>{const bytes=new Uint8Array(parts.reduce((s,a)=>s+a.length,0));let k=0;for(const a of parts){bytes.set(a,k);k+=a.length}return bytes};
  const be=n=>Uint8Array.of(n>>>24,n>>>16&255,n>>>8&255,n&255);
  function crc(bytes){let c=0xffffffff;for(const x of bytes){c^=x;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
  function png(w,h,bytes){
    const raw=new Uint8Array(h*(1+w*3));for(let y=0;y<h;y++)raw.set(bytes.subarray(y*w*3,(y+1)*w*3),y*(1+w*3)+1);
    let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521}
    const blocks=[Uint8Array.of(0x78,0x01)];for(let p=0;p<raw.length;){const l=Math.min(65535,raw.length-p),end=p+l===raw.length;blocks.push(Uint8Array.of(end?1:0,l&255,l>>>8,(~l)&255,((~l)>>>8)&255),raw.subarray(p,p+l));p+=l}blocks.push(be((b<<16)|a));
    const chunk=(name,data)=>{const n=ascii(name);return join([be(data.length),n,data,be(crc(join([n,data])))])};
    return join([Uint8Array.of(137,80,78,71,13,10,26,10),chunk("IHDR",join([be(w),be(h),Uint8Array.of(8,2,0,0,0)])),chunk("IDAT",join(blocks)),chunk("IEND",new Uint8Array())]);
  }
  const maps={};
  function materialMaps(name){
    if(maps[name])return maps[name];
    const size=96, color=new Uint8Array(size*size*3),mr=new Uint8Array(color.length),normal=new Uint8Array(color.length);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=x/(size-1),v=y/(size-1),p=materialPixel(name,u,v),i=(y*size+x)*3;
      color.set(p.rgb,i);mr.set([255,Math.round(p.rough*255),Math.round(pal[name].metal*255)],i);
      const dx=materialPixel(name,u+.01,v).h-materialPixel(name,u-.01,v).h,dy=materialPixel(name,u,v+.01).h-materialPixel(name,u,v-.01).h;
      normal.set(norm([-dx*2,-dy*2,1]).map(z=>Math.round((z*.5+.5)*255)),i);
    }
    return maps[name]={color:png(size,size,color),mr:png(size,size,mr),normal:png(size,size,normal)};
  }
  const models={};
  function asset(id,size,author){
    let faces=[],piece=0;
    function tri(a,b,c,m,uv=null,smoothNormals=null,tone=1){
      const n=norm(cross(sub(b,a),sub(c,a)));if(Math.hypot(...n)<.5)return;
      const ps=[a,b,c];
      if(!uv){let axis=Math.abs(n[1])>.72?1:Math.abs(n[0])>Math.abs(n[2])?0:2;
        uv=ps.map(p=>axis===1?[p[0]*.6+.5,p[2]*.6+.5]:axis===0?[p[2]*.8+.5,p[1]*.65]:[p[0]*.8+.5,p[1]*.65]);}
      faces.push({p:ps,n:smoothNormals||[n,n,n],uv,m,tone});
    }
    function quad(a,b,c,d,m,uv=[[0,0],[1,0],[1,1],[0,1]],tone=1){
      tri(a,b,c,m,[uv[0],uv[1],uv[2]],null,tone);tri(a,c,d,m,[uv[0],uv[2],uv[3]],null,tone);
    }
    function loft(rows,m,{smoothSurface=false,caps=true,tone=1}={}){
      const last=rows.length-1,N=rows[0].length;
      const normal=(j,i)=>{
        const tangent=sub(rows[j][(i+1)%N],rows[j][(i+N-1)%N]),vertical=sub(rows[Math.min(last,j+1)][i],rows[Math.max(0,j-1)][i]);return norm(cross(vertical,tangent));
      };
      for(let j=0;j<last;j++)for(let i=0;i<N;i++){
        const k=(i+1)%N,a=rows[j][i],b=rows[j+1][i],c=rows[j+1][k],d=rows[j][k],uv=[[i/N,j/last],[i/N,(j+1)/last],[(i+1)/N,(j+1)/last],[(i+1)/N,j/last]];
        const ns=smoothSurface?[normal(j,i),normal(j+1,i),normal(j+1,k),normal(j,k)]:null;
        tri(a,b,c,m,[uv[0],uv[1],uv[2]],ns?[ns[0],ns[1],ns[2]]:null,tone);tri(a,c,d,m,[uv[0],uv[2],uv[3]],ns?[ns[0],ns[2],ns[3]]:null,tone);
      }
      if(caps)for(let i=1;i<N-1;i++){tri(rows[0][0],rows[0][i],rows[0][i+1],m,null,null,tone);tri(rows[last][0],rows[last][i+1],rows[last][i],m,null,null,tone)}
    }
    const rect=(x,y,z,w,d,skew=0)=>[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2+skew,y,z+d/2],[x-w/2+skew,y,z+d/2]];
    const ring=(x,y,z,rx,rz,n=16,fac=null)=>Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n,f=fac?fac[i%fac.length]:1;return [x+rx*Math.cos(a)*f,y,z+rz*Math.sin(a)*f]});
    function timber(a,b,w,d,m=D,tone=1){
      const dir=norm(sub(b,a)),ref=Math.abs(dir[1])>.92?[0,0,1]:[0,1,0],u=norm(cross(dir,ref)),v=norm(cross(u,dir));
      const row=(p,ww,dd,k)=>[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([i,j])=>add(p,add(mul(u,i*ww),mul(v,j*dd))));
      // Per-piece visible end wear: three cross-sections with slightly offset shoulders.
      loft([row(a,w*.87,d*.89),row(add(a,mul(sub(b,a),.12)),w,d),row(add(a,mul(sub(b,a),.83)),w*.96,d*.94),row(b,w*.83,d*.88)],m,{tone});
    }
    function block(x,y,z,w,h,d,m=K,tone=1,skew=.10){
      const outline=[[-.48,-.34],[-.31,-.50],[.34,-.49],[.50,-.22],[.45,.38],[.23,.50],[-.37,.47],[-.5,.22]];
      const row=(yy,k,shift)=>outline.map(([a,b])=>[x+a*w*k+shift,yy,z+b*d*k]);
      loft([row(y,.82,-skew*w*.2),row(y+h*.17,1,0),row(y+h*.78,.97,skew*w*.5),row(y+h,.80,skew*w)],m,{tone});
    }
    function pot(x,z,profile,m=J,tone=1){loft(profile.map(([y,r,rz=r,cx=0])=>ring(x+cx,y,z,r,rz,24)),m,{smoothSurface:true,tone})}
    function tube(points,radii,m,tone=1){
      const rows=points.map((p,i)=>{const dir=norm(sub(points[Math.min(points.length-1,i+1)],points[Math.max(0,i-1)])),ref=Math.abs(dir[0])>.92?[0,0,1]:[1,0,0],u=norm(cross(dir,ref)),v=norm(cross(u,dir));return Array.from({length:9},(_,j)=>{let a=j*2*Math.PI/9;return add(p,add(mul(u,radii[i]*Math.cos(a)),mul(v,radii[i]*.76*Math.sin(a))))})});
      loft(rows,m,{smoothSurface:true,tone});
    }
    function planks(x0,y0,z0,widths,tops,m=D,depth=.08){
      let x=x0;
      widths.forEach((w,i)=>{const t=tops[i],offset=[0,.016,-.012,.023,-.008][i%5],bt=[0,.018,.035,.007][i%4],xx=x+w/2;
        const base=[xx+offset,y0+bt,z0],end=[xx+offset+[.015,-.012,.008,-.017][i%4],t,z0+[.019,-.014,.009][i%3]];
        timber(base,end,w-.013,depth,i%7===3?P:i%4===1?S:m,[.94,1.06,.85,1,.91][i%5]);x+=w;});
    }
    function roof(rows,m=S){
      for(let j=0;j<rows.length-1;j++)for(let i=0;i<rows[j].length-1;i++){
        const a=rows[j][i],b=rows[j+1][i],c=rows[j+1][i+1],d=rows[j][i+1];quad(a,b,c,d,m,[[i*.6,j*.5],[i*.6,(j+1)*.5],[(i+1)*.6,(j+1)*.5],[(i+1)*.6,j*.5]]);
        quad(add(d,[0,-.023,0]),add(c,[0,-.023,0]),add(b,[0,-.023,0]),add(a,[0,-.023,0]),m);
      }
    }
    author({tri,quad,loft,ring,rect,timber,block,pot,tube,planks,roof});
    const vertices=faces.flatMap(f=>f.p),max=[0,1,2].map(k=>Math.max(...vertices.map(v=>Math.abs(v[k]))));
    const scales=id==='cave-work-lamp'?[1,1,1]:[size[0]/(2*max[0]),id==='cave-moss'?1:size[2]/max[1],size[1]/(2*max[2])];
    // Maintain the existing origin and outer contract (Y up; mounted models grow along +Y).
    faces=faces.map(f=>({...f,p:f.p.map(p=>p.map((v,i)=>v*scales[i])),n:f.n.map(n=>norm(n.map((v,i)=>v/scales[i])))}));
    models[id]={id,size,faces};
  }
  // Authored wall sections, low asymmetrical eaves and repairs. Rear dark section is a closed visual shell, not a passage.
  asset("cave-lean-house",[2.95,2.10,2.31],({timber,block,planks,roof,quad,rect,loft})=>{
    const posts=[[-1.20,.13,.70,-1.16,1.78,.76],[1.18,.17,.65,1.12,1.64,.77],[-1.22,.16,-.71,-1.28,2.05,-.71],[1.15,.13,-.71,1.23,2.20,-.77]];
    for(const [x,y,z,a,b,c] of posts){block(x,0,z,.38,y+.06,.40,R,.88);timber([x,y,z],[a,b,c],.18,.20,S)}
    // stepped sill, mismatched foundation stones, deep shadowed front wall
    for(const [x,y,z,w,h,d,t] of [[-1.04,0,.68,.68,.23,.53,.9],[-.38,0,.72,.57,.14,.48,.8],[.35,0,.70,.76,.19,.47,1.1],[1.01,0,.66,.51,.27,.46,.95],[-1.09,0,-.44,.41,.24,1.42,.9],[1.08,0,-.40,.44,.29,1.45,.8]])block(x,y,z,w,h,d,K,t);
    loft([rect(0,.16,-.05,2.22,1.42),rect(-.03,1.61,-.08,2.19,1.31),rect(.05,1.89,-.49,2.30,.51)],B,{tone:.77});
    planks(-1.15,.22,.76,[.24,.18,.27,.24,.19,.27,.20,.24,.27,.25],[1.76,1.71,1.75,1.69,1.70,1.63,1.61,1.60,1.62,1.59],D,.085);
    // Door visibly differentiated by lintel, jambs, peg and brace.
    planks(-.83,.17,.865,[.18,.21,.17,.20],[1.41,1.43,1.41,1.39],S,.065);
    timber([-.92,.16,.87],[-.92,1.52,.84],.11,.13,P);timber([-.01,.16,.85],[.02,1.49,.84],.11,.13,D);
    timber([-.99,1.45,.85],[.09,1.48,.84],.15,.15,S);timber([-.80,.44,.92],[-.10,.54,.91],.10,.055,P);
    timber([-.74,1.30,.91],[-.14,.67,.92],.10,.045,S);
    // Small recessed shutter: no glowing white panel.
    quad([.40,.92,.863],[.99,.92,.863],[.98,1.31,.863],[.39,1.32,.863],B);
    for(const x of [.42,.68,.96])timber([x,.92,.90],[x+.015,1.33,.90],.055,.055,P);
    timber([.37,.90,.94],[1.03,.91,.94],.075,.075,S);timber([.37,1.33,.94],[1.03,1.32,.94],.075,.075,S);
    // Side boards, crooked brace; roof made of a sloped sheet, overlapping individual split boards.
    for(const side of [-1,1]){for(let i=0;i<6;i++){let z=-.69+i*.27;timber([side*1.15,.22,z],[side*(1.18-.04*(i/5)),2.07-.42*i/5,z+.02],.095,.25,i===2?P:D)}timber([side*1.27,.25,.64],[side*1.23,1.78,-.52],.12,.13,S);}
    const xs=[-1.47,-.96,-.48,.03,.52,.98,1.45];
    const ridge=xs.map((x,i)=>[x,[2.10,2.18,2.24,2.22,2.27,2.29,2.17][i],-1.0]);
    const mid=xs.map((x,i)=>[x,[1.98,2.01,1.97,1.95,1.98,1.96,1.91][i],-.06]);
    const edge=xs.map((x,i)=>[x,[1.80,1.77,1.73,1.69,1.75,1.70,1.66][i],1.04]);
    roof([ridge,mid,edge],S);
    for(let i=0;i<xs.length-1;i++){let l=xs[i]+.012,r=xs[i+1]-.008;const x=(l+r)/2;
      const a=[x,(ridge[i][1]+ridge[i+1][1])/2+.022,-.98],b=[x+.03,(mid[i][1]+mid[i+1][1])/2+.017,-.07],c=[x-.015,(edge[i][1]+edge[i+1][1])/2+.02,1.02];
      timber(a,b,r-l,.045,i===4?P:D);timber(b,c,r-l,.046,i===2?P:S);
    }
    timber(edge[0],edge[3],.11,.10,S);timber(edge[3],edge[6],.11,.10,S);
    timber([-.96,.19,1.00],[-.72,.16,1.00],.25,.10,P);
    block(-1.17,0,-.70,.52,.68,.68,R,.83,-.15);block(-1.20,.57,-.77,.45,.47,.57,B,.92,-.12);block(1.19,0,-.67,.48,.55,.67,R,.93,.10);
  });
  asset("cave-stone-house",[3.32,2.47,2.38],({timber,block,planks,roof,rect,loft,quad})=>{
    loft([rect(0,.08,0,2.88,1.89),rect(-.06,1.65,-.06,2.76,1.86)],B);
    const rows=[
      [[-1.27,.54],[-.71,.55],[-.16,.44],[.40,.65],[1.02,.57],[1.36,.19]],
      [[-1.36,.40],[-.92,.54],[.57,.58],[1.19,.54]],
      [[-1.27,.55],[-.71,.47],[.56,.61],[1.14,.54]],
      [[-1.33,.43],[-.82,.57],[.48,.45],[1.01,.58],[1.37,.20]],
      [[-1.22,.61],[-.58,.59],[.04,.58],[.63,.57],[1.21,.50]]
    ];
    const y=[0,.28,.58,.90,1.27],h=[.35,.35,.37,.40,.38];
    for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){let [x,w]=rows[j][i];block(x,y[j]+[0,.025,-.016,.035][i%4],.96+[.02,-.04,.04,-.025][i%4],w,h[j]+[.025,-.015,.06][i%3],.34,j===0?R:(i+j)%3===0?B:K,[.83,1.05,.92,1.13][(i+j)%4],(i%2?1:-1)*.10)}
    for(const side of [-1,1])for(let j=0;j<5;j++)for(let i=0;i<4;i++){let z=-.83+i*.53+(j%2?.07:0);block(side*(1.32-.04*j),y[j],z,.37,h[j],.50,(i+j)%3===0?R:K,[.88,.97,1.1][(i+j)%3],side*.09)}
    planks(-.41,.13,1.10,[.20,.23,.19,.22],[1.28,1.28,1.27,1.29],S,.072);
    timber([-.49,.12,1.11],[-.46,1.43,1.08],.14,.13,S);timber([.45,.10,1.10],[.41,1.42,1.08],.14,.13,D);timber([-.55,1.36,1.09],[.50,1.40,1.10],.16,.15,P);
    timber([-.39,.46,1.17],[.38,.50,1.17],.095,.045,D);
    block(-.01,0,1.10,.94,.13,.27,K);
    const xs=[-1.66,-1.06,-.51,.02,.55,1.09,1.61],front=xs.map((x,i)=>[x,[1.69,1.73,1.68,1.75,1.72,1.70,1.63][i],1.23]),ridge=xs.map((x,i)=>[x,[2.23,2.31,2.36,2.38,2.34,2.27,2.20][i],-.20]),back=xs.map((x,i)=>[x,1.74+[0,.07,.10,.06,.04,0,-.03][i],-1.21]);
    roof([back,ridge,front],S);
    // Flat split stone slates in overlapping bands, not a monolithic roof prism.
    for(let side of [-1,1]){let edge=side===1?front:back;
      for(let row=0;row<3;row++)for(let i=0;i<xs.length-1;i++){
        const t0=row/3,t1=(row+1)/3+.035;
        const at=(j,t)=>add(mul(edge[j],1-t),mul(ridge[j],t));
        const a=add(at(i,t0),[.014,.032,0]),b=add(at(i,t1),[.009,.036,0]),c=add(at(i+1,t1),[-.010,.043,0]),d=add(at(i+1,t0),[-.012,.026,0]);const tone=[.87,.96,1.02,.93,.90][(i+2*row)%5];if(side===1)quad(d,c,b,a,R,undefined,tone);else quad(a,b,c,d,R,undefined,tone);
      }
    }
    for(let i=0;i<front.length-1;i++)timber(front[i],front[i+1],.11,.14,S);
    block(-1.45,0,-.55,.42,.37,.66,R,.83,-.15);block(-1.40,.32,-.67,.44,.51,.67,B,.87,-.14);
    timber([-1.10,1.57,1.12],[-1.26,1.72,1.18],.11,.12,P);timber([1.08,1.55,1.12],[1.20,1.71,1.18],.11,.12,S);
  });
  asset("cave-market",[2.90,1.89,2.17],({timber,block,roof,quad,planks,pot})=>{
    const posts=[[-1.16,0,.69,-1.31,1.80,.73],[1.12,0,.71,1.22,1.64,.72],[-1.24,0,-.75,-1.17,2.12,-.76],[1.20,0,-.71,1.14,2.17,-.77]];
    for(const [x,y,z,a,b,c] of posts){block(x,0,z,.29,.13,.30,R);timber([x,.08,z],[a,b,c],.12,.15,D)}
    timber([-1.31,1.80,.73],[1.22,1.64,.72],.10,.11,S);timber([-1.17,2.12,-.76],[1.14,2.17,-.77],.10,.12,P);
    timber([-1.20,.17,-.71],[-1.28,1.78,.70],.10,.10,S);timber([1.12,.25,.71],[1.15,2.05,-.69],.10,.09,D);
    const xs=[-1.45,-.97,-.48,0,.48,.98,1.43];
    const rear=xs.map((x,i)=>[x,2.12+[0,.025,-.016,-.02,.016,.05,.02][i],-.94]);
    const center=xs.map((x,i)=>[x,[1.93,1.84,1.77,1.76,1.81,1.85,1.95][i],-.15]);
    const edge=xs.map((x,i)=>[x,[1.80,1.75,1.68,1.63,1.65,1.63,1.70][i],.94]);
    roof([rear,center,edge],C);
    // Stitched repairs and weighted hanging edge.
    const patch=(row0,row1,i,x0,x1,z0,z1,tone)=>{
      const pt=(x,z)=>add(add(mul(add(mul(row0[i],1-x),mul(row0[i+1],x)),1-z),mul(add(mul(row1[i],1-x),mul(row1[i+1],x)),z)),[0,.027,0]);
      quad(pt(x0,z0),pt(x0,z1),pt(x1,z1),pt(x1,z0),C,undefined,tone);
    };
    patch(rear,center,1,.08,.93,.12,.80,.78);patch(center,edge,4,.06,.91,.11,.80,.82);
    for(let i=0;i<edge.length-1;i++){const a=edge[i],b=edge[i+1],d=add(a,[.025,-.08-(i%3)*.017,.01]),c=add(b,[-.025,-.065-(i%2)*.025,.01]);quad(a,b,c,d,C)}
    for(const x of [-.88,.91])for(const z of [-.10,.46])timber([x,0,z],[x-.025,.72,z+.03],.13,.13,S);
    for(let i=0;i<4;i++){let z=-.16+i*.19;timber([-1.06,.73,z],[1.06,.71,z+.024],.18,.09,i===2?P:D)}
    pot(-.64,.12,[[.79,.065],[.82,.13],[.95,.14],[1.04,.09],[1.07,.10]],J);
    pot(.65,.18,[[.78,.07],[.84,.16],[.98,.18],[1.08,.12],[1.10,.12]],J,.87);
    block(.11,.79,.18,.43,.11,.26,K);
  });
  asset("cave-storage-door",[1.63,.35,1.86],({timber,block,planks,quad})=>{
    block(-.72,0,0,.17,.27,.33,R);block(.70,0,0,.21,.21,.35,K);
    timber([-.72,.12,0],[-.67,1.75,-.012],.17,.28,S);
    timber([.72,.09,-.012],[.66,1.71,0],.19,.28,D);
    timber([-.73,1.73,0],[.73,1.78,.016],.17,.30,S);
    planks(-.63,0,.01,[.18,.22,.19,.23,.21,.23],[1.62,1.66,1.61,1.68,1.64,1.60],D,.15);
    timber([-.59,.30,.11],[.56,.35,.12],.12,.08,P);timber([-.56,1.19,.11],[.56,1.16,.11],.11,.08,S);
    timber([-.55,.41,.115],[.56,1.10,.12],.10,.055,S);
    for(const y of [.32,1.18]){timber([-.58,y-.06,.145],[-.42,y+.07,.145],.10,.04,I);}
    timber([.34,.85,.15],[.43,.89,.15],.07,.05,I);
  });
  asset("cave-timber-gateway",[3.31,.63,3.17],({timber,block})=>{
    block(-1.37,0,0,.56,.28,.63,R);block(1.34,0,0,.60,.32,.61,K);
    timber([-1.36,.20,0],[-1.20,2.84,-.02],.34,.43,D);timber([1.34,.25,0],[1.17,2.72,.02],.38,.40,S);
    timber([-1.56,2.78,0],[-.12,2.88,.01],.32,.44,S);timber([-.15,2.88,.01],[1.54,2.71,.01],.36,.44,D);
    timber([-1.31,2.05,.04],[-.57,2.81,.04],.19,.22,P);timber([1.29,1.97,.02],[.57,2.76,.04],.19,.22,D);
    timber([-1.31,2.82,.05],[1.42,3.04,0],.19,.29,S);
  });
  asset("cave-jar",[.92,.8969,1.015],({pot,loft,ring})=>{
    const profiles=[[0,.21,.20],[.06,.27,.26],[.18,.36,.35],[.36,.445,.43],[.56,.46,.44],[.72,.40,.39],[.83,.32,.31],[.90,.25,.24],[.94,.252,.24],[.96,.275,.265],[.985,.275,.265],[.99,.235,.225],[.95,.225,.215],[.90,.225,.215]];
    loft(profiles.map(([y,r,rz])=>ring(.012*Math.sin(y*4),y,0,r,rz,28)),J,{smoothSurface:true,caps:false});
    // Dark interior disc below rim, separate worn lid shifted slightly to reveal the lip.
    pot(0,0,[[.88,.22],[.89,.223]],S,.70);
    pot(-.025,-.02,[[.95,.18],[.97,.22],[.99,.20],[1.015,.07]],J,.80);
  });
  asset("cave-workbench",[1.72,.83,1.03],({timber,block})=>{
    for(const [x,z,a,b] of [[-.67,-.30,-.62,-.27],[.67,-.30,.62,-.27],[-.67,.30,-.64,.25],[.67,.30,.61,.26]]){timber([x,0,z],[a,.77,b],.17,.18,S)}
    timber([-.67,.27,0],[.67,.29,0],.11,.14,D);
    timber([-.67,.13,.30],[-.59,.68,-.25],.10,.09,P);timber([.68,.15,-.29],[.61,.70,.26],.10,.10,D);
    for(let i=0;i<4;i++){let z=-.31+i*.205;timber([-.86,.79,z],[.84,.77+[0,.02,-.012,.01][i],z+.025],.20,.15,i===1?P:D)}
    block(-.38,.86,.04,.42,.15,.30,K);timber([.28,.87,-.14],[.48,.88,.11],.063,.055,I);timber([.42,.88,-.12],[.64,.88,-.15],.09,.08,P);
  });
  asset("cave-oil-lamp",[.30,.30,.39],({pot})=>{
    pot(0,0,[[0,.095],[.027,.122],[.065,.15],[.105,.13],[.14,.082],[.17,.073],[.20,.103],[.225,.09],[.23,.075]],J);
    pot(0,0,[[.20,.077],[.225,.085],[.232,.065]],I);
    pot(0,0,[[.23,.008],[.267,.027],[.315,.020],[.355,.011],[.39,.002]],F);
  });
  asset("cave-candle",[.28,.2663,.38],({pot})=>{
    pot(0,0,[[0,.11],[.02,.14],[.043,.123],[.063,.09]],B);
    pot(0,0,[[.05,.061],[.09,.052],[.17,.049],[.23,.054],[.25,.041]],C,1.3);
    pot(.016,.008,[[.067,.011],[.13,.014],[.22,.019]],C,1.25);
    pot(0,0,[[.25,.005],[.30,.020],[.35,.010],[.38,.001]],F);
  });
  asset("cave-work-lamp",[.25,.72,.47],({timber,pot,loft,ring})=>{
    timber([0,.038,-.34],[0,.038,.34],.14,.065,S);
    timber([0,.06,.11],[0,.29,-.13],.067,.073,I);
    timber([0,.02,-.14],[0,.31,-.14],.062,.070,I);
    const profile=[[-.17,.049],[-.145,.073],[-.105,.091],[-.06,.112],[-.024,.125],[0,.116],[.007,.093],[-.025,.078]];
    const mounted=(rows,center)=>rows.map(([y,r])=>ring(0,y,0,r,r,20).map(([x,y,z])=>[x,center+z,-.19-y]));
    loft(mounted(profile,.303),I,{smoothSurface:true,caps:false});
    loft(mounted([[-.029,.078],[-.025,.075]],.303),S,{smoothSurface:true});
    loft(mounted([[.007,.007],[.042,.027],[.10,.017],[.17,.001]],.303),F,{smoothSurface:true});
    timber([0,.305,-.15],[0,.46,-.15],.043,.034,I);
  });
  // Distinct geological silhouettes, manually specified profiles (not cone randomization).
  const fl=[1,.92,1.07,.87,1.03,.95,1.12,.86,1.03,.94,1.08,.91,1.02,.89,1.09,.93];
  function formation(loft,ring,profiles,m=R,fac=fl){loft(profiles.map(([x,y,z,rx,rz])=>ring(x,y,z,rx,rz,16,fac)),m,{smoothSurface:true})}
  asset("cave-stalagmite",[1.1773,.9037,1.88],({loft,ring})=>{
    formation(loft,ring,[[0,0,0,.54,.42],[-.05,.12,.02,.55,.42],[-.04,.27,.03,.40,.34],[.03,.43,.02,.43,.31],[.03,.68,.05,.30,.24],[.01,.92,.01,.24,.21],[-.05,1.10,-.01,.20,.16],[-.09,1.32,-.035,.17,.12],[-.06,1.48,-.02,.16,.12],[-.03,1.67,-.02,.09,.075],[.01,1.81,-.025,.057,.051],[.025,1.88,-.025,.023,.025]]);
    formation(loft,ring,[[.25,0,.17,.20,.17],[.27,.18,.18,.18,.14],[.30,.36,.15,.13,.10],[.28,.63,.15,.04,.04]],K);
  });
  asset("cave-stalactite",[.9917,.5576,1.55],({loft,ring})=>{
    formation(loft,ring,[[-.04,0,.02,.29,.23],[-.04,.13,.02,.26,.23],[-.02,.35,.02,.21,.18],[.02,.46,.0,.22,.15],[.03,.71,-.03,.13,.12],[-.03,.96,-.02,.095,.07],[-.08,1.16,.015,.09,.065],[-.06,1.37,.04,.043,.043],[-.10,1.55,.045,.011,.012]],R);
    formation(loft,ring,[[-.32,0,-.07,.15,.13],[-.34,.22,-.04,.14,.12],[-.32,.40,-.015,.10,.09],[-.29,.72,.01,.045,.05],[-.33,.91,.01,.009,.011]],K);
    formation(loft,ring,[[.33,0,.10,.18,.13],[.31,.20,.09,.15,.11],[.28,.42,.09,.10,.09],[.29,.70,.03,.06,.045],[.32,1.05,.02,.009,.009]],R);
  });
  asset("cave-stone-column",[1.7268,1.2708,3.65],({loft,ring})=>{
    formation(loft,ring,[[0,0,0,.80,.58],[-.05,.18,.01,.76,.57],[-.02,.42,.03,.61,.48],[.04,.66,.035,.58,.42],[.06,.89,.02,.49,.39],[.02,1.22,-.025,.41,.35],[-.06,1.54,-.04,.37,.31],[-.09,1.76,-.04,.44,.33],[-.07,2.0,-.03,.40,.33],[.01,2.23,.01,.43,.34],[.06,2.47,.04,.50,.42],[.10,2.69,.025,.56,.45],[.08,2.94,-.015,.61,.50],[.05,3.18,-.02,.77,.55],[.02,3.42,.0,.74,.57],[0,3.65,.02,.83,.60]],R);
    formation(loft,ring,[[-.47,.04,.28,.29,.26],[-.39,.26,.25,.28,.25],[-.36,.55,.25,.18,.18],[-.35,.90,.28,.14,.15],[-.31,1.25,.29,.04,.04]],K);
  });
  asset("cave-flowstone",[1.0791,1.4755,.28],({quad})=>{
    // Layered curtain; +Y projects outward from mounting plane.
    const xs=[-.54,-.40,-.27,-.13,.0,.13,.27,.41,.54],zs=[-.73,-.49,-.23,.02,.27,.52,.74];
    const depth=[[.01,.025,.025,.02,.02,.015,.01,.01,.01],[.02,.075,.03,.095,.04,.08,.03,.08,.02],[.02,.15,.06,.21,.08,.17,.05,.14,.03],[.01,.21,.08,.28,.12,.24,.10,.18,.02],[.015,.17,.065,.24,.10,.20,.07,.15,.02],[.01,.10,.035,.15,.05,.12,.035,.095,.01],[.005,.03,.01,.055,.02,.04,.01,.025,.005]];
    for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){
      let a=[xs[i],depth[j][i],zs[j]],b=[xs[i],depth[j+1][i],zs[j+1]],c=[xs[i+1],depth[j+1][i+1],zs[j+1]],d=[xs[i+1],depth[j][i+1],zs[j]];
      quad(a,b,c,d,i%3===1?K:R,[[i/8,j/6],[i/8,(j+1)/6],[(i+1)/8,(j+1)/6],[(i+1)/8,j/6]]);
    }
  });
  asset("cave-moss",[.7485,.6172,.08],({loft,ring})=>{
    const patches=[[-.025,.02,.30,.23,.043],[-.24,-.11,.10,.095,.021],[.23,-.09,.13,.09,.024],[.12,.20,.11,.095,.024],[-.02,-.24,.10,.072,.016],[-.28,.13,.07,.056,.015],[.34,.09,.035,.028,.008]];
    for(const [x,z,rx,rz,h] of patches)loft([ring(x,0,z,rx,rz,12,fl),ring(x+.006,h*.55,z,rx*.82,rz*.82,12,fl),ring(x-.014,h,z+.008,rx*.53,rz*.55,12,fl)],M,{smoothSurface:true});
  });
  asset("cave-root",[.6959,.54,1.35],({tube})=>{
    tube([[-.08,0,.03],[-.02,.22,.07],[-.14,.43,.0],[-.17,.65,-.07],[-.08,.91,-.02],[-.10,1.16,.02],[-.23,1.35,.04]],[.079,.067,.061,.044,.028,.015,.003],S);
    tube([[.15,0,-.10],[.11,.19,-.16],[.18,.38,-.12],[.27,.61,-.06],[.22,.83,-.02],[.29,1.06,.035]],[.069,.06,.047,.028,.015,.004],D);
    tube([[-.14,.43,0],[-.23,.55,.09],[-.32,.80,.12],[-.29,.95,.09]],[.035,.025,.014,.004],D);
    tube([[-.17,.65,-.07],[-.04,.78,-.18],[.04,1.01,-.23],[.02,1.13,-.20]],[.024,.017,.009,.003],D);
    tube([[.18,.38,-.12],[.04,.55,.02],[.01,.73,.17],[.08,.90,.20]],[.031,.020,.010,.003],S);
    tube([[-.03,0,.12],[.10,.28,.19],[.03,.51,.24],[-.07,.72,.21]],[.051,.035,.020,.004],D);
  });
  asset("cave-vine",[.8085,1.2806,.092],({tube,tri})=>{
    const paths=[[[-.22,.022,-.62],[-.15,.041,-.43],[-.23,.04,-.20],[-.11,.045,.04],[-.20,.045,.29],[-.12,.045,.63]],[[.18,.02,-.57],[.25,.035,-.30],[.11,.04,-.04],[.20,.045,.18],[.12,.04,.41]],[[.30,.02,-.42],[.34,.033,-.15],[.29,.035,.12],[.36,.035,.37]]];
    for(let k=0;k<paths.length;k++){
      const p=paths[k];tube(p,p.map((_,i)=>.024*(1-i/(p.length+.2))),D);
      for(let i=1;i<p.length;i++){const [x,y,z]=p[i],s=(i+k)%2?1:-1,base=[x,y,z],mid=[x+s*.07,y+.015,z+.02],tip=[x+s*.13,y+.005,z+.095],l=[x+s*.045,y+.007,z+.096],r=[x+s*.11,y+.012,z-.026];tri(base,mid,l,M);tri(l,mid,tip,M);tri(base,r,mid,M);tri(mid,r,tip,M);tri(l,mid,base,M);tri(tip,mid,l,M);tri(mid,r,base,M);tri(tip,r,mid,M)}
    }
  });
  function encode(model){
    const bufferViews=[],accessors=[],chunks=[],primitives=[],materials=[],images=[],textures=[];let length=0;
    function view(raw,target){const bytes=raw instanceof Uint8Array?raw:new Uint8Array(raw.buffer);const v=bufferViews.push({buffer:0,byteOffset:length,byteLength:bytes.length,...(target?{target}:{})})-1;chunks.push(bytes);length+=bytes.length;const pad=(4-length%4)%4;if(pad){chunks.push(new Uint8Array(pad));length+=pad}return v}
    function attr(a,n,pos=false){let v=view(new Float32Array(a),34962);const row={bufferView:v,componentType:5126,count:a.length/n,type:n===2?"VEC2":"VEC3"};if(pos){row.min=Array(n).fill(Infinity);row.max=Array(n).fill(-Infinity);for(let i=0;i<a.length;i++){const k=i%n;row.min[k]=Math.min(row.min[k],a[i]);row.max[k]=Math.max(row.max[k],a[i])}}return accessors.push(row)-1}
    function tex(bytes){const im=images.push({bufferView:view(bytes),mimeType:"image/png"})-1;return textures.push({source:im,sampler:0})-1}
    for(const m of new Set(model.faces.map(f=>f.m))){
      const p=pal[m],faces=model.faces.filter(f=>f.m===m);
      let mat={name:m,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:1,roughnessFactor:1},doubleSided:m===C||m===M};
      if(m===F){mat.pbrMetallicRoughness={baseColorFactor:[1,.40,.06,1],metallicFactor:0,roughnessFactor:.7};mat.emissiveFactor=[1,.40,.06]}
      else {const a=materialMaps(m);mat.pbrMetallicRoughness.baseColorTexture={index:tex(a.color)};mat.pbrMetallicRoughness.metallicRoughnessTexture={index:tex(a.mr)};mat.normalTexture={index:tex(a.normal),scale:p.kind==="stone"?.60:p.kind==="wood"?.45:.24}}
      const mi=materials.push(mat)-1;
      primitives.push({material:mi,attributes:{POSITION:attr(faces.flatMap(f=>f.p.flat()),3,true),NORMAL:attr(faces.flatMap(f=>f.n.flat()),3),TEXCOORD_0:attr(faces.flatMap(f=>f.uv.flat()),2),COLOR_0:attr(faces.flatMap(f=>Array(9).fill(clamp(f.tone*.84,0,1))),3)},mode:4});
    }
    const data=ascii(JSON.stringify({asset:{version:"2.0",generator:"HONRO ENV-A2 R2 authored candidates"},scene:0,scenes:[{nodes:[0]}],nodes:[{name:model.id,mesh:0}],meshes:[{primitives}],materials,images,textures,samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}],buffers:[{byteLength:length}],bufferViews,accessors}));
    const padded=(data.length+3)&~3,head=new Uint8Array(20),dv=new DataView(head.buffer);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,28+padded+length,true);dv.setUint32(12,padded,true);dv.setUint32(16,0x4e4f534a,true);const tail=new Uint8Array(8),tv=new DataView(tail.buffer);tv.setUint32(0,length,true);tv.setUint32(4,0x004e4942,true);return join([head,data,new Uint8Array(padded-data.length).fill(32),tail,...chunks])
  }
  // Actual geometry/UV raster preview, not a concept drawing; approximate one-light shading, not game rendering.
  function render(model,w=256,h=256,angle=.63){
    const project=([x,y,z])=>[Math.cos(angle)*x-Math.sin(angle)*z,-y*.92+z*.35+x*.24,z*Math.cos(angle)+x*Math.sin(angle)+y*.42];
    const ps=model.faces.flatMap(f=>f.p.map(project)),bounds=[0,1].map(k=>[Math.min(...ps.map(p=>p[k])),Math.max(...ps.map(p=>p[k]))]),scale=.86*Math.min(w/(bounds[0][1]-bounds[0][0]||1),h/(bounds[1][1]-bounds[1][0]||1));
    const rgb=new Uint8Array(w*h*3),depth=new Float32Array(w*h).fill(-Infinity), light=norm([-.35,.8,.52]);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=(y*w+x)*3,k=1-.34*Math.hypot(x/w-.5,y/h-.4);rgb.set([Math.round(38*k),Math.round(43*k),Math.round(43*k)],q)}
    const pp=p=>{let q=project(p);return [(q[0]-(bounds[0][0]+bounds[0][1])/2)*scale+w/2,(q[1]-(bounds[1][0]+bounds[1][1])/2)*scale+h/2,q[2]]};
    for(const f of model.faces){const [a,b,c]=f.p.map(pp),den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-6)continue;
      for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));y<=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));x<=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])));x++){
        const u=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/den,v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/den,t=1-u-v;if(Math.min(u,v,t)<0)continue;
        const z=u*a[2]+v*b[2]+t*c[2],i=y*w+x;if(z<=depth[i])continue;depth[i]=z;
        const uv=[0,1].map(k=>frac(u*f.uv[0][k]+v*f.uv[1][k]+t*f.uv[2][k])),n=norm([0,1,2].map(k=>u*f.n[0][k]+v*f.n[1][k]+t*f.n[2][k])),p=materialPixel(f.m,...uv),l=f.m===F?1.4:.47+.68*Math.max(0,dot(n,light));
        rgb.set(p.rgb.map(c=>Math.round(clamp(c*l*f.tone,0,255))),i*3);
      }
    }
    return {rgb,png:png(w,h,rgb)};
  }
  const b64=bytes=>{const chars="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let s="";for(let i=0;i<bytes.length;i+=3){const a=bytes[i],b=bytes[i+1]||0,c=bytes[i+2]||0;s+=chars[a>>2]+chars[(a&3)<<4|b>>4]+(i+1<bytes.length?chars[(b&15)<<2|c>>6]:"=")+(i+2<bytes.length?chars[c&63]:"=")}return s};
  function sheet(ids,w=240,h=240,cols=4){const rows=Math.ceil(ids.length/cols),pixels=new Uint8Array(w*h*cols*rows*3);for(let k=0;k<ids.length;k++){const a=render(models[ids[k]],w,h).rgb,xx=k%cols*w,yy=Math.floor(k/cols)*h;for(let j=0;j<h;j++)pixels.set(a.subarray(j*w*3,(j+1)*w*3),((yy+j)*cols*w+xx)*3)}return png(w*cols,h*rows,pixels)}
  function mountedPreview(model){
    const transform=['cave-stalactite','cave-root'].includes(model.id)?([x,y,z])=>[x,-y,-z]:['cave-flowstone','cave-vine','cave-work-lamp'].includes(model.id)?([x,y,z])=>[x,-z,y]:p=>p;
    return {...model,faces:model.faces.map(f=>({...f,p:f.p.map(transform),n:f.n.map(transform)}))};
  }
  function thumbnail(model){
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><image width="128" height="128" href="data:image/png;base64,'+b64(render(mountedPreview(model),128,128).png)+'"/></svg>';
  }
  return {models,materialMaps,pal,encode,render,sheet,b64,mountedPreview,thumbnail};
}
