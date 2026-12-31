// 시네마틱의 골짜기. 막1-08 메밀 언덕의 남쪽 끝에서 땅이 안개 바닥으로 내려앉고, 양옆 산이 그것을 품는다.
// 게임 파일은 그대로 두고, render.mjs가 내주는 ground/forest 사본이 이 함수를 부른다.
const h=(i,j)=>{const v=Math.sin(i*127.1+j*311.7)*43758.5453;return v-Math.floor(v);},s=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const n=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b;};
const f=(x,y)=>n(x,y)*.5+n(x*2.1+7,y*2.1)*.27+n(x*4.3,y*4.3+3)*.15+n(x*8.9,y*8.9)*.08;
export const TREE=[62,268],BASIN=-7;
const MID=y=>60+22*Math.sin((y-94)*.0125);
// 골짜기 안쪽 0 → 산허리 1
export const wall=(x,y)=>s(62,150,Math.abs(x-MID(y))+(f(x*.02,y*.02)-.5)*46);
export function land(x,y,edge,d,game){
  const south=s(20,66,y);if(south<=0)return game;
  const w=wall(x,y),r=1-Math.abs(2*n(x*.017+4,y*.017)-1),peak=22+44*r*r+20*f(x*.04,y*.04)+(s(140,240,Math.abs(x-MID(y))))*26;
  const floor=BASIN+(f(x*.035,y*.035)-.5)*5+(f(x*.16,y*.16)-.5)*1.3;
  const isle=Math.hypot(x-TREE[0],y-TREE[1]),mound=5.5*(1-s(10,46,isle));
  const deep=floor*(1-w)+peak*w+mound;
  const own=edge+(deep-edge)*s(0,46,d)+(f(x*.16+7,y*.16)-.5)*1.2*s(0,8,d);
  return game+(own-game)*south;
}
// 숲이 비켜 설 자리
export const open=(x,y)=>y>58&&(wall(x,y)<.34+.3*f(x*.05,y*.05)||Math.hypot(x-TREE[0],y-TREE[1])<60);
globalThis.cineLand=land;globalThis.cineOpen=open;
