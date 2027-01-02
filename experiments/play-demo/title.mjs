// 게임의 실제 첫 화면과 제목 글자를 찍는다.  node title.mjs OUT [sec]
import fs from 'node:fs';import {open,Reel} from './cap.mjs';const [out,sec=6]=process.argv.slice(2);
const g=await open({w:1920,h:1080,seconds:20,log:false});await g.page.addStyleTag({content:'#bgm-now-playing,.title-tagline,.title-actions,.honro-title .top,.title-status,.title-foot,.honro-title footer{opacity:0!important}'});
await g.page.waitForTimeout(9000);const r=new Reel(g.page,`${out}/title.mp4`,{fps:30,sub:1});await r.start();await r.run(+sec);await r.end();
await g.page.evaluate(()=>{const w=document.querySelector('.honro-logo-wrap');document.body.style.background='transparent';document.documentElement.style.background='transparent';for(let e=w;e&&e!==document.documentElement;e=e.parentElement){e.style.background='transparent';for(const s of e.parentElement.children)if(s!==e&&s.tagName!=='STYLE')s.style.visibility='hidden';}});
await g.page.screenshot({path:`${out}/logo.png`,omitBackground:true});await g.close();process.exit(0);
