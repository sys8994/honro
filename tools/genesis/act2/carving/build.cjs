// The letters under the bell, as they are cut in the seat stone.
// node tools/genesis/act2/carving/build.cjs  (run from the repository root, playwright on NODE_PATH)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../../../..'),out=path.join(root,'topview/assets/rebirth/act2/carving/seat.webp');
const css=fs.readFileSync(path.join(root,'game/src/fonts.css'),'utf8');
(async()=>{
  const http=require('http').createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));
    if(q.url==='/'){r.setHeader('content-type','text/html');return r.end('<meta charset=utf-8>');}
    fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end();}r.end(d);});}).listen(0,'127.0.0.1');
  await new Promise(r=>http.once('listening',r));
  const browser=await chromium.launch(),page=await browser.newPage();await page.goto(`http://127.0.0.1:${http.address().port}/`);
  await page.addStyleTag({content:css.replace(/url\((['"]?)([^'")]+)\1\)/g,(_,q,u)=>`url(/${u.replace(/^(\.\.\/|\.\/|\/)*/,'')})`)});
  const family=css.match(/font-family:\s*["']?([^;"']+)/)[1];
  const png=await page.evaluate(async family=>{
    const W=1536,H=512,text='무명사에서잠운사로저문골';
    await Promise.all([700,900,400].map(w=>document.fonts.load(`${w} 200px "${family}"`,text)));
    const mask=document.createElement('canvas');mask.width=W;mask.height=H;const c=mask.getContext('2d');
    // One hand, in a hurry, with a chisel too wide for the small strokes.
    let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    const put=(s,x,y,size,step)=>{for(const ch of s){if(ch===' '){x+=step*.55;continue;}c.save();c.translate(x+step/2,y+(rnd()-.5)*9);c.rotate((rnd()-.5)*.05);c.scale(1+(rnd()-.5)*.05,1+(rnd()-.5)*.07);
      c.font=`700 ${size}px "${family}"`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(ch,0,0);c.restore();x+=step;}};
    put('무명사에서 잠운사로',60,150,150,146);
    put('저문골',96,378,136,140);
    // A seal, pressed square, worn past reading.
    c.strokeStyle='#fff';c.lineWidth=11;c.strokeRect(1210,296,150,150);c.lineWidth=9;
    for(const [a,b,d,e] of [[1238,326,1332,326],[1285,326,1285,418],[1238,372,1332,372],[1238,418,1332,418],[1238,326,1238,350],[1332,392,1332,418]]){c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke();}
    // The name somebody began to take off: slanting cuts that stop half way.
    const cut=document.createElement('canvas');cut.width=W;cut.height=H;const k=cut.getContext('2d');k.lineCap='butt';k.strokeStyle='#fff';
    for(let i=0;i<15;i++){const x=300+i*17+rnd()*10,y=300+rnd()*40;k.lineWidth=5+rnd()*8;k.beginPath();k.moveTo(x,y);k.lineTo(x-58-rnd()*30,y+128+rnd()*28);k.stroke();}
    const at=d=>d.getContext('2d').getImageData(0,0,W,H).data,m=at(mask),q=at(cut);
    const noise=(x,y)=>{const h=(i,j)=>{const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s);};const f=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b;};return f(x,y)*.55+f(x*2.3,y*2.3)*.3+f(x*5.1,y*5.1)*.15;};
    // Depth of the cut: soft at the edges, chipped by age.
    const deep=new Float32Array(W*H);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,wear=noise(x/26,y/26),name=q[i*4+3]/255;
      deep[i]=Math.max(m[i*4+3]/255*(wear>.30?1:Math.max(0,(wear-.18)/.12))*(1-.62*name*(x>270?1:.5)),name*.42*(wear>.36?1:.4));}
    const blur=r=>{const a=new Float32Array(W*H),b=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0,n=0;for(let d=-r;d<=r;d++){const u=x+d;if(u>=0&&u<W){s+=deep[y*W+u];n++;}}a[y*W+x]=s/n;}for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0,n=0;for(let d=-r;d<=r;d++){const v=y+d;if(v>=0&&v<H){s+=a[v*W+x];n++;}}b[y*W+x]=s/n;}return b;};
    const soft=blur(2),pic=new ImageData(W,H);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,g=(x0,y0)=>soft[Math.min(H-1,Math.max(0,y0))*W+Math.min(W-1,Math.max(0,x0))];
      const lit=(g(x,y-3)-g(x,y+3))*1.3+(g(x-2,y)-g(x+2,y))*.3,d=soft[i],edge=Math.max(0,lit),o=i*4;
      // Shade inside the cut, pale dust along its lower lip.
      const a=Math.min(1,d*.9+edge*.8),t=edge*.8/(edge*.8+d*.9+1e-4);
      pic.data[o]=16+t*170;pic.data[o+1]=14+t*158;pic.data[o+2]=12+t*132;pic.data[o+3]=a*255;}
    c.putImageData(pic,0,0);return mask.toDataURL('image/webp',.88);
  },family);
  fs.writeFileSync(out,Buffer.from(png.split(',')[1],'base64'));await browser.close();http.close();console.log(out,fs.statSync(out).size);
})();
