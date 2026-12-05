(function (G) {


    class Scene {
        constructor(canvas) {
            this.canvas=canvas;this.ctx=canvas.getContext('2d');
            this.x=800;this.y=850;this.scale=.7;this.manual=false;this.time=0;
            this.focusId=null;this.focusUntil=0;
            this.speakerId=null;this.speakerUntil=0;this.storyTween=null;
            this.arcFx=new G.HONRO_CORE.Renderer(canvas);
        }
        _pixelRatio(){return Math.min(devicePixelRatio||1,1.7);}
        focusUnit(id,ms=900,speaker=false){if(G.HonroReinforcementCamera?.blocksFocus(this))return;this.focusId=id;this.focusUntil=performance.now()+ms;if(speaker){this.speakerId=id;this.speakerUntil=performance.now()+ms;}this.manual=false;}
        storyScale(){const {w,h}=this.size(),short=Math.min(w,h),base=Math.max(.55,Math.min(.82,.55+(short-390)*.00045));return h>w*1.1?base*.9:base;}
        storyFocus(id,duration=500,targetScale=null,close=false){this.storyTween={kind:'unit',id,start:performance.now(),duration,from:{x:this.x,y:this.y,scale:this.scale},targetScale:close?Math.max(.3,Math.min(1.15,targetScale||1.05)):Math.min(targetScale??Infinity,this.storyScale())};this.manual=false;this.speakerId=null;this.speakerUntil=0;}
        storyFocusPoint(x,y,duration=500,targetScale=null){const {h}=this.size(),scale=targetScale==null?this.storyScale():Math.max(.3,Math.min(1.15,targetScale));this.storyTween={kind:'static',start:performance.now(),duration,from:{x:this.x,y:this.y,scale:this.scale},to:{x,y:y-h*.10/scale,scale},manual:false};this.manual=false;this.speakerId=null;this.speakerUntil=0;}
        storyRelease(camera,duration=450){if(!camera||G.HonroAttackCamera&&!G.HonroAttackCamera.canRestore(this,camera))return;if(G.matchMedia?.('(prefers-reduced-motion: reduce)').matches)duration=1;this.storyTween={kind:'static',released:true,start:performance.now(),duration,from:{x:this.x,y:this.y,scale:this.scale},to:{x:camera.x,y:camera.y,scale:camera.scale},manual:camera.manual};}
        event(ev) { this.arcFx.event(ev); }
        size(b=this.battle) { const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height), d = this._pixelRatio(w,h,b); if (this.canvas.width !== Math.round(w * d) || this.canvas.height !== Math.round(h * d)) {
            this.canvas.width = Math.round(w * d);
            this.canvas.height = Math.round(h * d);
        } return { w, h, d }; }

    }
    G.HonroScene=Scene;
})(globalThis);
