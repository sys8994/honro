(function (G) {
    const H = G.HONRO_CONTENT;
    const pal = { forest: ['#121f25', '#233b39', '#556259'], temple: ['#151e26', '#29383d', '#646f6b'], gate: ['#181d24', '#343c3e', '#7b7e6b'], river: ['#10232a', '#28434b', '#7a9692'], valley: ['#141f27', '#344347', '#758779'], bridge: ['#101f28', '#304249', '#859490'], tree: ['#111d20', '#2d4035', '#747c56'], shrine: ['#1b1725', '#343444', '#837989'] };
    function P(c, pts, fill, stroke, width = 1) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); if (fill) {
        c.fillStyle = fill;
        c.fill();
    } if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = width;
        c.stroke();
    } }
    function L(c, x, y, xx, yy, color, w = 1) { c.beginPath(); c.moveTo(x, y); c.lineTo(xx, yy); c.strokeStyle = color; c.lineWidth = w; c.stroke(); }
    function E(c, x, y, rx, ry, color) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = color; c.fill(); }
    function glyph(c, x, y, r, color, angle = 0) { c.save(); c.translate(x, y); c.rotate(angle); c.strokeStyle = color; c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.stroke(); P(c, [[0, -r * .7], [r * .6, 0], [0, r * .7], [-r * .6, 0]], null, color); L(c, -r * .25, -r * .35, r * .25, r * .35, color); L(c, r * .25, -r * .35, -r * .25, r * .35, color); c.restore(); }
    function glow(c, x, y, r, col, a = .4) { c.save(); c.globalAlpha = a; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
    function building(c, x, y, w, h, kind = 'temple') { c.save(); c.translate(x, y); c.fillStyle = '#263739'; c.fillRect(-w * .43, -h * .76, w * .86, h * .76); for (let i = 0; i < 5; i++)
        L(c, -w * .34 + i * w * .17, -h * .71, -w * .34 + i * w * .17, -4, '#576154', Math.max(2, w * .026)); c.fillStyle = '#19272d'; c.fillRect(-w * .13, -h * .43, w * .26, h * .43); P(c, [[-w * .63, -h * .69], [-w * .5, -h * .72], [-w * .32, -h * .92], [0, -h * 1.08], [w * .32, -h * .92], [w * .5, -h * .72], [w * .63, -h * .69], [w * .43, -h * .82], [-w * .43, -h * .82]], '#1c2b32', '#879080', 1.8); for (let i = -6; i <= 6; i++)
        L(c, i * w * .068, -h * .81, (i * .071) * w, -h * .94 + Math.abs(i) * h * .025, '#727b7377', 1.1); P(c, [[-w * .5, 0], [w * .5, 0], [w * .58, 8], [-w * .58, 8]], '#4a5855'); if (kind === 'gate') {
        P(c, [[-w * .44, -h * .58], [w * .44, -h * .58], [w * .53, -h * .51], [-w * .53, -h * .51]], '#b4946b');
    } c.restore(); }
    function tree(c, x, y, h, spirit = false) { c.save(); c.translate(x, y); c.lineCap = 'round'; let col = spirit ? '#39463d' : '#203b33'; L(c, 0, 0, -h * .035, -h * .78, col, h * .095); L(c, -h * .025, -h * .42, -h * .29, -h * .69, col, h * .043); L(c, -h * .035, -h * .57, h * .28, -h * .80, col, h * .037); L(c, -h * .22, -h * .66, -h * .32, -h * .87, col, h * .02); L(c, h * .18, -h * .75, h * .30, -h * .92, col, h * .016); if (!spirit) {
        for (let i = 0; i < 9; i++) {
            const a = i * 2.4;
            E(c, Math.cos(a) * h * .23, -h * .82 + Math.sin(a) * h * .1, h * .22, h * .10, '#304c3d');
        }
    }
    else {
        L(c, -h * .02, -h * .65, -h * .1, -h * .95, '#536147', h * .02);
        for (let i = 0; i < 9; i++) {
            const xx = Math.sin(i * 5) * h * .24;
            L(c, xx, -h * .62, xx + 3, -h * .48, '#93695677', 1);
        }
    } c.restore(); }

    class Scene {
        constructor(canvas) {
            this.canvas=canvas;this.ctx=canvas.getContext('2d');
            this.x=800;this.y=850;this.scale=.7;this.manual=false;this.time=0;
            this.effects=[];this.focusId=null;this.focusUntil=0;
            this.speakerId=null;this.speakerUntil=0;this.storyTween=null;
            this.arcFx=new G.HONRO_CORE.Renderer(canvas);
        }
        _pixelRatio(){return Math.min(devicePixelRatio||1,1.7);}
        focusUnit(id,ms=900,speaker=false){if(G.HonroReinforcementCamera?.blocksFocus(this))return;this.focusId=id;this.focusUntil=performance.now()+ms;if(speaker){this.speakerId=id;this.speakerUntil=performance.now()+ms;}this.manual=false;}
        storyScale(){const {w,h}=this.size(),short=Math.min(w,h),base=Math.max(.55,Math.min(.82,.55+(short-390)*.00045));return h>w*1.1?base*.9:base;}
        storyFocus(id,duration=500,targetScale=null,close=false){this.storyTween={kind:'unit',id,start:performance.now(),duration,from:{x:this.x,y:this.y,scale:this.scale},targetScale:close?Math.max(.3,Math.min(1.15,targetScale||1.05)):Math.min(targetScale??Infinity,this.storyScale())};this.manual=false;this.speakerId=null;this.speakerUntil=0;}
        storyFocusPoint(x,y,duration=500,targetScale=null){const {h}=this.size(),scale=targetScale==null?this.storyScale():Math.max(.3,Math.min(1.15,targetScale));this.storyTween={kind:'static',start:performance.now(),duration,from:{x:this.x,y:this.y,scale:this.scale},to:{x,y:y-h*.10/scale,scale},manual:false};this.manual=false;this.speakerId=null;this.speakerUntil=0;}
        storyRelease(camera,duration=450){if(!camera||G.HonroAttackCamera&&!G.HonroAttackCamera.canRestore(this,camera))return;if(G.matchMedia?.('(prefers-reduced-motion: reduce)').matches)duration=1;this.storyTween={kind:'static',released:true,start:performance.now(),duration,from:{x:this.x,y:this.y,scale:this.scale},to:{x:camera.x,y:camera.y,scale:camera.scale},manual:camera.manual};}
        event(ev) { if (this.arcFx) { this.arcFx.event(ev); return; } if (ev.type === 'fx') this.effects.push({ ...ev, life: 0 }); }
        size(b=this.battle) { const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height), d = this._pixelRatio(w,h,b); if (this.canvas.width !== Math.round(w * d) || this.canvas.height !== Math.round(h * d)) {
            this.canvas.width = Math.round(w * d);
            this.canvas.height = Math.round(h * d);
        } return { w, h, d }; }
        cameraAxis(center,span,min,max){return G.HonroCamera.axis(center,span,min,max);}
    }
    G.HonroScene=Scene;
    G.honroDraw={P,L,E,glyph,glow,building,tree};
})(globalThis);
