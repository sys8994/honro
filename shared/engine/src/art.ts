import {drawSwordCut,drawCirculation} from './warriorVisuals';
import {drawInkGeometry,drawInkImpact,drawLightningBolt,drawQiBurst,drawFireBloom,SKILL_FX_SECONDS} from './skillVisuals';
import type {FX,Event} from './types';
import {rng} from './math';
type C = CanvasRenderingContext2D;
export function drawImpactGuide(c:C,pr:{x:number;y:number},r:number,guideColor:string,zoom:number,summon=false) {
    c.save();c.globalAlpha=.65;
    c.globalAlpha=.62;c.setLineDash([4/zoom,7/zoom]);c.lineWidth=1.35/zoom;
    if(r){c.strokeStyle=guideColor;c.beginPath();c.arc(pr.x,pr.y,r,0,Math.PI*2);c.stroke();c.globalAlpha=.16;circle(c,pr.x,pr.y,r,guideColor);}
    c.setLineDash([]);c.globalAlpha=.72;line(c,pr.x-8,pr.y,pr.x+8,pr.y,guideColor,1.2);line(c,pr.x,pr.y-8,pr.x,pr.y+8,guideColor,1.2);
    if(summon){
        c.globalAlpha=.7;c.setLineDash([4/zoom,7/zoom]);c.lineWidth=1.35/zoom;c.strokeStyle=guideColor;c.beginPath();c.arc(pr.x,pr.y,14/zoom,0,Math.PI*2);c.stroke();c.setLineDash([]);
    }
    c.restore();
}
function line(c: C, x1: number, y1: number, x2: number, y2: number, color: string, w = 1) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = color; c.lineWidth = w; c.stroke(); }
function circle(c: C, x: number, y: number, r: number, fill: string, stroke?: string, w = 1) { if (r <= 0)
    return; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.stroke();
} }
function txt(c: C, text: string, x: number, y: number, color: string, size = 14, align: CanvasTextAlign = 'center', weight = '500') { c.font = `${weight} ${size}px "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(text, x, y); }
// The native 3D overlay still consumes the shared effect event clock and painter.
export class Renderer {
    fxs: FX[] = [];
    shake = 0;
    private R = rng(99231);
    event(e: Event) {
        if (e.type !== 'fx')
            return;
        const x = e.x || 0, y = e.y || 0, color = e.color || '#ffd5a3', size = e.size || 40, kind = e.name || 'burst';
        if (kind === 'burst' || kind === 'spark') {
            const count = kind === 'spark' ? 9 : Math.min(34, Math.round(size * .28));
            for (let i = 0; i < count; i++) {
                const a = this.R() * Math.PI * 2, v = 30 + this.R() * size * 2;
                this.fxs.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, age: 0, life: .4 + this.R() * .65, color, size: 1.2 + this.R() * 3.5 });
            }
            if (size > 65)
                this.shake = Math.max(this.shake, Math.min(size / 35, 4));
        }
        if (kind === 'swordCut' || kind === 'circulation' || kind === 'qiBurst' || kind === 'fireBloom' || kind === 'lightningBolt' || kind === 'inkImpact' || kind === 'inkLine' || kind === 'skillGeometry' || kind === 'ring' || kind === 'rune' || kind === 'meteor' || kind === 'slash' || kind === 'text' || kind === 'line')
            this.fxs.push({ kind: kind as FX['kind'], x, y, vx: 0, vy: kind === 'text' ? -32 : 0, age: 0, life: SKILL_FX_SECONDS[kind as keyof typeof SKILL_FX_SECONDS] ?? (kind === 'text' ? 1.35 : kind === 'meteor' ? 1.4 : .6), color, size, text: e.text, critical:e.critical, lightningSeed:e.lightningSeed, x2: e.x2, y2: e.y2 });
        if (this.fxs.length > 370) {
            // Target lightning is a complete hit snapshot, never a particle budget.
            // Keep every live ray; only decorative effects use the existing cap.
            let excess=this.fxs.length-370;
            this.fxs=this.fxs.filter(f=>f.kind==='lightningBolt'||excess--<=0);
        }
    }
    worldFx(ctx: C, dt: number, paused = false, visualDt=dt, project?:(source:FX)=>{ctx:C;fx:FX;transform?:[number,number,number,number,number,number]}) {
        for (const source of this.fxs) {
            if (!paused) {
                source.age += source.kind in SKILL_FX_SECONDS ? visualDt : dt; source.x += source.vx * dt; source.y += source.vy * dt;
                if (source.kind === 'spark') source.vy += 260 * dt;
            }
            const paint=project?.(source),f=paint?.fx??source,c=paint?.ctx??ctx;
            const t=f.age/f.life, alpha=Math.max(0,1-t); c.save();if(paint?.transform)c.transform(...paint.transform);c.globalAlpha=alpha;
            if(f.kind==='swordCut')drawSwordCut(c,f.x,f.y,f.size,t,f.x2,f.y2,f.color,f.text);
            else if(f.kind==='circulation')drawCirculation(c,f.x,f.y,f.size,t);
            else if(f.kind==='qiBurst')drawQiBurst(c,f.x,f.y,f.size,t);
            else if(f.kind==='fireBloom')drawFireBloom(c,f.x,f.y,f.size,t);
            else if(f.kind==='lightningBolt')drawLightningBolt(c,f.x,f.y,f.x2??f.x,f.y2??f.y,f.size,t,f.lightningSeed);
            if(f.kind==='inkLine')line(c,f.x,f.y,f.x2??f.x,f.y2??f.y,f.color,f.size);
            if(f.kind==='skillGeometry'&&f.text)drawInkGeometry(c,JSON.parse(f.text),t);
            if(f.kind==='inkImpact')drawInkImpact(c,f.x,f.y,f.size,t);
            if(f.kind==='spark') line(c,f.x,f.y,f.x-f.vx*.028,f.y-f.vy*.028,f.color,f.size);
            if(f.kind==='ring'){c.strokeStyle=f.color;c.lineWidth=2.5*(1-t)+.5;c.beginPath();c.arc(f.x,f.y,Math.max(1,f.size*(.25+.75*t)),0,Math.PI*2);c.stroke();if(t<.3)circle(c,f.x,f.y,f.size*(.2+t),f.color+'19');}
            if(f.kind==='rune') this.rune(c,f.x,f.y,f.size*(.6+.4*t),f.color,t*.4);
            if(f.kind==='text'){if(f.critical){c.font=`900 ${f.size}px "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif`;c.textAlign='center';c.textBaseline='middle';c.strokeStyle='#62241d';c.lineWidth=3;c.strokeText(f.text||'',f.x,f.y);c.shadowColor='#ef6e39';c.shadowBlur=8;}txt(c,f.text||'',f.x,f.y,f.color,f.size,'center',f.critical?'900':'700');}
            if(f.kind==='meteor'){line(c,f.x,f.y-500,f.x,f.y,'rgba(253,207,141,.32)',2);this.rune(c,f.x,f.y,55,f.color,t);}
            if(f.kind==='slash'){c.save();c.translate(f.x,f.y);c.rotate(-.35+t*.8);c.strokeStyle=f.color;c.lineWidth=8*(1-t);c.beginPath();c.arc(0,0,Math.max(10,f.size*.7),Math.PI*.85,Math.PI*1.85);c.stroke();c.restore();}
            if(f.kind==='line'&&f.x2!==undefined)this.lightning(c,f.x,f.y,f.x2,f.y2??f.y,f.color,f.size||2,f.age*4);
            else if(f.kind==='line'){c.strokeStyle=f.color;c.lineWidth=2;c.beginPath();c.moveTo(f.x,f.y);for(let i=1;i<7;i++)c.lineTo(f.x+Math.sin(i*13+t)*14,f.y-i*13);c.stroke();}
            c.restore();
        }
        this.fxs=this.fxs.filter(f=>f.age<f.life);
    }
    rune(c: C, x: number, y: number, r: number, color: string, rot = 0) { c.save(); c.translate(x, y); c.rotate(rot); c.strokeStyle = color; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke(); c.beginPath(); for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        c.moveTo(Math.cos(a) * r * .62, Math.sin(a) * r * .62);
        c.lineTo(Math.cos(a) * r * 1.16, Math.sin(a) * r * 1.16);
    } c.stroke(); c.rotate(Math.PI / 4); c.strokeRect(-r * .52, -r * .52, r * 1.04, r * 1.04); c.restore(); }
    lightning(c: C, x: number, y: number, x2: number, y2: number, color: string, width = 2, phase = 0) {
        const dx = x2 - x, dy = y2 - y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, points: number[][] = [];
        for (let i = 0; i <= 9; i++) {
            const f = i / 9, j = i === 0 || i === 9 ? 0 : Math.sin(i * 31.7 + Math.floor(phase * 4) * .3) * Math.min(13, len * .085);
            points.push([x + dx * f + nx * j, y + dy * f + ny * j]);
        }
        c.save();
        c.lineJoin = 'round';
        for (const [w, a] of [[width * 4, .15], [width * 1.5, .5], [Math.max(.7, width * .55), 1]]) {
            c.globalAlpha = a;
            c.strokeStyle = color;
            c.lineWidth = w;
            c.beginPath();
            points.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py));
            c.stroke();
        }
        c.restore();
    }
}
