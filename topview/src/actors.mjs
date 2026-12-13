// Image row order is clockwise from screen south towards the west.
export const directions=['S','SW','W','NW','N','NE','E','SE'];
export const partyKinds=['seolo','damheo','hwigyeom','sodan'];
export const animals=['hound','boar','stag','crow','bat','ghost'];
export const bearingKinds=['possessed','shade','mourner','medium','warden','ferry_warden','pier_warden','empty_bier','funeral_bier','litter'];
const carriers=new Set(['empty_bier','funeral_bier','litter']);
const walkers=new Set(['possessed','shade','mourner','medium']);
export const actionNames=['idle','walk','prepare','attack','recover','hurt','dead'];
const frame=(image,col,row,width,height)=>({image,col,row,width,height,flip:false});
export function angleRow(x,y){return (8-Math.round(Math.atan2(x,y)/(Math.PI/4)))%8;}
export function poseOf(u,charging,active,physics){
  if(u.dead)return 'dead';
  if(!physics&&u.hurt>.3)return 'hurt';
  if(u.beastAction){const t=u.beastAction.elapsed;return t<.42?'prepare':t<.64?'attack':'recover';}
  const action=physics?.action;
  if(action&&u.meleeAction?.shot===action.shot)return action.phase==='prepare'?'prepare':'attack';
  if(active&&charging||u.aiAim)return 'prepare';
  if(u.anim>.72)return 'attack';
  if(u.anim>.13)return 'recover';
  return (physics?physics.locomoting&&!!physics.ground:u.moving>0)?'walk':'idle';
}
export function spriteFrame(kind,pose,row,stride){
  if(partyKinds.includes(kind)){
    const state=pose==='walk'?1+Math.floor(stride/75)%2:
      {idle:0,prepare:3,attack:4,recover:7,hurt:5,dead:6}[pose]??0;
    return frame('party-'+kind,row,state,256,256);
  }
  if(bearingKinds.includes(kind)){
    const step=walkers.has(kind)&&((pose==='walk'&&Math.floor(stride/42)%2)||['attack','hurt','prepare'].includes(pose));
    const action=pose==='dead'&&kind!=='funeral_bier'&&kind!=='litter'?(walkers.has(kind)?2:1):Number(step);
    return {...frame('bearing-'+kind,Math.min(row,8-row),action,192,196),flip:row>0&&row<4};
  }
  if(kind.startsWith('support-')){
    const second=pose==='walk'?Math.floor(stride/70)%2:Number(['prepare','attack','hurt'].includes(pose));
    return {...frame(kind,Math.min(row,8-row),pose==='dead'?2:second,144,160),flip:row>0&&row<4};
  }
  const direction=row>4?8-row:row;
  const col=pose==='walk'?1+Math.floor(stride/42)%2:{idle:0,prepare:3,attack:4,recover:3,hurt:5,dead:6}[pose];
  return {...frame('turns-'+kind,col,direction,216,192),flip:row>4};
}
function idleBody(c,im,f,kind,x,y,width,size,t){
  const bird=kind==='crow'||kind==='bat',speed=kind==='ghost'?1.85:kind==='hound'?2.9:kind==='boar'?2.4:1.95;
  const breath=Math.sin(t*speed),tilt=Math.sin(t*.89+.6),sx=f.col*f.width,sy=f.row*f.height;
  if(bird){
    // The tips flex about the breast; the body keeps its place over its shadow.
    const flap=Math.sin(t*(kind==='bat'?8:5.3)),n=10;
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n,dy=v=>Math.pow(Math.abs(2*v-1),1.6)*size*.12*flap;
      const left=dy(a),right=dy(b);
      c.save();c.translate(x-width*.5+a*width,y+left);c.transform(1,(right-left)/(width/n),0,1,0,0);
      c.drawImage(im,sx+a*f.width,sy,f.width/n,f.height,0,-size,width/n+.08,size);c.restore();
    }return;
  }
  const bend=kind==='ghost'?.032:kind==='woodcutter'?.017:.014;
  const levels=[0,.28,.53,.76,1],dx=[tilt*size*bend,breath*size*.009,0,0,0],dy=[-breath*size*.023,-breath*size*.028,-breath*size*.012,0,0];
  for(let i=0;i<4;i++){
    const a=levels[i],h=(levels[i+1]-a)*size;
    c.save();c.translate(x+dx[i],y-size+a*size+dy[i]);
    c.transform(1,0,(dx[i+1]-dx[i])/h,1+(dy[i+1]-dy[i])/h,0,0);
    c.drawImage(im,sx,sy+a*f.height,f.width,h/size*f.height,-width/2,0,width,h+.08);c.restore();
  }
}
export function paintSprite(c,images,kind,pose,row,stride,x,y,size,time=0){
  const party=partyKinds.includes(kind),support=kind.startsWith('support-');
  const bearing=bearingKinds.includes(kind);
  if(party||support||bearing){
    const f=spriteFrame(kind,pose,row,stride),im=images.get(f.image);
    const sourceHeight=party?160:carriers.has(kind)?104:bearing?158:kind==='support-npc-woodcutter'?110:136;
    const scale=(size*150/160)/sourceHeight;
    const anchor=party?[128,223]:bearing?[96,182]:[72,152];
    const dx=support&&pose==='walk'?Math.sin(stride/45)*.7:0;
    const breath=pose==='idle'?Math.sin(time*1.8)*.004:0;
    c.save();c.translate(x+dx,y);if(f.flip)c.scale(-1,1);
    c.scale(scale*(1+breath*.3),scale*(1-breath));
    c.drawImage(im,f.col*f.width,f.row*f.height,f.width,f.height,-anchor[0],-anchor[1],f.width,f.height);
    c.restore();return;
  }
  const npc=!animals.includes(kind),imNpc=npc&&images.get(kind);
  const f=npc?frame(kind,0,0,imNpc.width,imNpc.height):spriteFrame(kind,pose,row,stride),im=images.get(f.image);
  const width=size*f.width/f.height;
  if(npc&&kind!=='woodcutter'){
    const faces=['porter','villager','villager_woman','possessed','medium','mourner','shade'],animate=faces.includes(kind);
    c.save();c.translate(x,y);
    if(animate&&row>0&&row<5)c.scale(-1,1);
    if(animate&&pose==='dead'){c.rotate(.95);c.globalAlpha*=.72;}
    else if(animate&&pose==='walk')c.rotate(.018*Math.sin(stride/24));
    const breath=animate&&pose==='idle'?.55*Math.sin(time*1.6):0;
    c.drawImage(im,-width/2,-size+breath,width,size-breath);c.restore();return;
  }
  c.save();c.translate(x,y);if(f.flip)c.scale(-1,1);
  if(kind==='hound'||kind==='boar'||kind==='stag')c.translate(0,6*size/192);
  if(pose==='idle')idleBody(c,im,f,kind,0,0,width,size,time);
  else c.drawImage(im,f.col*f.width,f.row*f.height,f.width,f.height,-width/2,-size,width,size);
  c.restore();
}
