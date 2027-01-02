// 사람의 손놀림을 프레임마다 입력으로 바꾼다. 결과는 모두 게임이 정한다.
export function hands(page,r){
  const ev=(f,...a)=>page.evaluate(f,...a),ease=t=>t*t*(3-2*t),wrap=a=>((a+540)%360+360)%360-180;
  const h={
    // 조준: 목표를 조금 지나쳤다 되돌아오고, 손떨림이 남는다.
    async aim(angle,elev,sec=1,{over=.05,each}={}){const s=await ev(()=>__h.aim());const da=wrap(angle-s.angle),de=(elev??s.elev)-s.elev,n=Math.max(1,Math.round(sec*r.fps));let pa=0,pe=0;
      for(let i=1;i<=n;i++){const t=i/n,k=ease(Math.min(1,t/.86)),o=Math.sin(Math.PI*Math.max(0,(t-.6)/.4))*over;const a=da*(k+o),e=de*(k+o*.6);
        await ev(([x,y])=>__h.look(x,y),[-(a-pa)/.27,-(e-pe)/.27]);pa=a;pe=e;await r.frame();if(each)await each(i);}
      const q=await ev(()=>__h.aim());const fa=wrap(angle-q.angle),fe=(elev??q.elev)-q.elev;if(Math.abs(fa)+Math.abs(fe)>.01)await ev(([x,y])=>__h.look(x,y),[-fa/.27,-fe/.27]);},
    async charge(power,each){await ev(()=>__h.down());for(let i=0;i<r.fps*6;i++){await r.frame();if(each)await each(i);const p=await ev(()=>HonroApp.spatialCharge?.power??-1);if(p<0)return false;if(p>=power)break;}return true;},
    async release(){const p=await ev(()=>{const q=HonroApp.spatialCharge?.power;__h.up();return [q,HonroApp.engine.b.phase];});return p;},
    async walk(codes,sec,{turn=0,each}={}){for(const c of codes)await ev(c=>__h.key(c,true),c);const n=Math.round(sec*r.fps);for(let i=0;i<n;i++){if(turn)await ev(d=>__h.look(d,0),turn/n/.27);await r.frame();if(each)await each(i);}for(const c of codes)await ev(c=>__h.key(c,false),c);},
    async until(f,max=12,tail=0){let i=0;for(;i<max*r.fps;i++){await r.frame();if(await ev(f))break;}await r.run(tail);return i/r.fps;},
  };return h;
}
