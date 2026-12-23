(function (G) {
    'use strict';
    const C = G.HONRO_CORE, H = G.HONRO_CONTENT, $ = id => document.getElementById(id), clone = x => JSON.parse(JSON.stringify(x)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const ROSTER = ['archer', 'mage', 'knight', 'occultist'], BASE = C.STAGES.map(clone);
    const S = C.SKILLS, FA = G.HonroFA;
    // Display values own their DOM writes; unchanged values keep existing nodes.
    const setText=(node,value)=>{if(node.textContent!==String(value))node.textContent=value;};
    const setStyle=(node,name,value,priority='')=>{value=String(value);if(node.style.getPropertyValue(name)!==value||node.style.getPropertyPriority(name)!==priority)node.style.setProperty(name,value,priority);};
    const fa=(name,size=18,cls='')=>FA?.icon?.(name,cls,size)||'';
    // Use the original ARCFALL skill icons, the final 0.6.4+ behavior.
    for (const cls of ROSTER) {
        Object.assign(C.CLASSES[cls], { name: H.hero[cls].job, person: H.hero[cls].name, color: H.hero[cls].color, desc: H.hero[cls].line });
        if (C.BRANCHES?.[cls])
            C.BRANCHES[cls].forEach((b, i) => b.name = H.hero[cls].branch[i]);
    }
    for (const [id, s] of Object.entries(S)) {
        s.name = H.skillNames[id] || s.name;
        s.desc = (s.desc || '').replace(/마법사/g, '도사').replace(/검사/g, '무사').replace(/심령술사/g, '영매').replace(/용병/g, '동행').replace(/스킬/g, '기예').replace(/레벨/g, '경지');
    }
    for (const t of C.TALENTS || [])
        if (S[t.id]) {
            t.name = S[t.id].name;
            t.desc = S[t.id].desc;
        }
    for (const st of H.stages) {
        const b = BASE[(st.id - 1) % BASE.length] || BASE[0];
        C.STAGES[st.id - 1] = { ...b, id: st.id, name: st.name, subtitle: st.goal, region: 0, local: st.id - 1, objective: (st.objective === 'escort'||st.objective==='overwatch') ? 'escort' : st.objective === 'defend' ? 'banner' : st.objective === 'boss' ? 'boss' : 'clear', boss: st.objective === 'boss', intro: '', outro: st.outro.map(x => x[1]).join(' ') };
    }
    C.STAGES.length = H.stages.length;
    const fresh = () => G.HonroProfileStore.fresh();
    // The first debug visit copies preparation choices into a new journey.
    // Later visits use the separate persisted profile.
    function debugProfile(normal) {
        const seed=fresh();
        for(const key of ['heroes','loadouts','tuning','playerTurnOrder','recruited','settings','equipment']){
            if(normal[key]!==undefined)seed[key]=clone(normal[key]);
        }
        seed.party=[...seed.recruited];
        return G.HonroEquipment.debug(seed);
    }
    function terrain(id, x, y, w, h, mat = 'rock', extra = {}) { return { id, x, y, w, h, mat, hp: mat === 'wood' ? 330 : 99999, maxHp: mat === 'wood' ? 330 : 99999, route: true, ...extra }; }
    function initializeTrainingBattle(st, p, _training, cls = 'archer', skill) {
        const b = C.createBattle(1, clone(p), 'practice', { party: [cls], distance: 900 });
        b.stage = st.id;
        b.stageId = st.id;
        b.honroStage = st.id;
        b.mode = 'practice';
        b.width = 2400;
        b.height = 1380;
        b.vertical = false;
        b.terrain = [];
        b.units = [];
        b.projectiles = [];
        b.fields = [];
        b.drafts = [];
        b.waters = [];
        b.zones = [];
        b.decor = [];
        b.events = [];
        b.queue = [];
        b.round = 1;
        b.side = 0;
        b.phase = 'aim';
        b.turnAge = 0;
        b.resolveAge = 0;
        b.reviewLeft = 0;
        b.reviewDamage = {};
        b.heroes = clone(p.heroes);
        b.startXP = Object.fromEntries(ROSTER.map(c => [c, b.heroes[c].xp]));
        b.wind = 7;
        b.sceneVersion = (b.sceneVersion || 0) + 10;
        b.heroDamage = 0;
        b.damageDone = 0;
        b.shots = 0;
        b.kills = 0;
        b.winnerReason = '';
        b.session = 'honro-' + Date.now();
        b.lastShots = {};
        b.honroState = { flags: {}, collected: [], hold: 0, lastRound: 1, rescued: false };
        b.honroMarkers = [];
        const add = (...args) => b.terrain.push(terrain(...args));
        add('trainingfloor', 0, 1010, b.width, 400);
        add('trainingstep', 1360, 850, 240, 23, 'wood', { oneWay: true });
        const topAt = (x, limit = Infinity) => { let y = b.height - 180; for (const t of b.terrain) {
            if (t.broken || x < t.x || x > t.x + t.w)
                continue;
            const yy = t.y + (t.slope || 0) * (x - t.x) / t.w;
            if (yy <= limit)
                y = Math.min(y, yy);
        } return y; };
        const party = [cls];
        party.forEach(c => { const x = 280, y = topAt(x); const u = C.makeUnit(c, 0, x, y, { id: 'p-' + c, name: H.hero[c].name, loadout: [...p.loadouts[c]], tune: p.tuning[c] ?? .5 }); C.applyHero(u, b.heroes[c], true); u.acted = false; u.cooldowns = {}; u.spawnX = x; u.spawnY = y; b.units.push(u); });
        const u = b.units[0];
        u.focus = u.maxFocus = 9999;
        u.ranks = { ...u.ranks };
        if (skill) {
            u.loadout = [skill];
            u.ranks[skill] = S[skill]?.ultimate || S[skill]?.basic ? 1 : p.heroes[cls].ranks[skill] || 1;
            b.heroes[cls].ranks = { ...u.ranks };
        }
        for (let i = 0; i < 5; i++) {
            const x = 920 + i * 180, y = topAt(x);
            const t = C.makeUnit(i % 2 ? 'knight' : 'archer', 1, x, y, { id: 'practice-' + i, name: '허상', role: 'dummy', fixed: true, hp: 9000, maxHp: 9000, loadout: ['A01'], awake: true });
            t.honroType = ['ghost', 'beast', 'shade', 'human', 'crow'][i];
            b.units.push(t);
        }
        b.active = b.units.find(u => u.side === 0).id;
        b.sceneVersion++;
        return b;
    }
    function makeWorld(st,p,training=false,cls='archer',skill){return G.HonroWorld.build(st,p,training,cls,skill,initializeTrainingBattle);}
    class App {
        constructor() { this.root = $('app'); this.modal = $('modal'); this.profileStore = G.HonroProfileStore.create(); this.normalProfile = this.profileStore.initial; this.debugMode = !!this.normalProfile.settings.debugMode && !G.HONRO_EMBEDDED; this.profile = this.debugMode ? this.loadDebugProfile() : this.normalProfile; this.engine = null; this.scene = null; this.screen = 'title'; this.stageId = this.profile.lastStage || 1; this.cls = this.profile.recruited[0]; this.profileImportSequence = 0; this.branch = 0; this.selectedByUnit = {}; this.selected = 'A01'; this.charging = false; this.power = .58; this.keys = new Set(); this.audio = C.AudioEngine ? new G.HonroAudio() : null; this.audio?.configure(this.profile.settings); this.prev = performance.now(); this.acc = 0; this.uiAge = 0;  this.dialogue = null; this.trainingClass = 'archer'; this.trainingSkill = 'A01'; this.trainingPassives = {}; this.trainingRanks = {}; this.eventText = ''; this.eventUntil = 0; this.bind(); }
        loadDebugProfile() {
            this.debugProfileStore=G.HonroProfileStore.create({debug:true,seed:()=>debugProfile(this.normalProfile)});
            return this.debugProfileStore.initial;
        }
        activeProfileStore(){return this.debugMode?this.debugProfileStore:this.profileStore;}
        // The live journey (including story receipts) is speculative until the next
        // player group or the final result. Never expose it through menu saves.
        beginCampaign(resume=false){
            this.checkpoint=clone(this.profile);
            this.openRound=resume?this.profile.honroBattle.round:null;
            if(!resume){
                delete this.profile.honroLamp;
                this.profile.honroBattle=null;
                delete this.profile.honroActEnding;
                delete this.profile.honroMapStory;
                if(this.profile.honroJourney)delete this.profile.honroJourney.story;
            }
        }
        // How far up the pass the lamps are lit, once every beast in sight is down.
        lampRank(){
            const b=this.engine?.b;
            if(!b||this.training||!this.engine.exploring?.())return 0;
            const lit=(b.honroMarkers||[]).filter(m=>m.type==='rest'&&m.collected&&/^lamp-/.test(m.id)).length;
            return lit&&lit+(b.honroState?.flags?.['event:witness']?.5:0);
        }
        // The turn kept at the last lamp belongs to one battle and travels in its save.
        lampTurn(){
            const lamp=this.profile?.honroLamp,b=this.engine?.b;
            return lamp&&b&&!this.training&&!this.customMap&&lamp.battle.session===b.session?lamp:null;
        }
        retryFromLamp(){
            const lamp=this.lampTurn();if(!lamp)return;
            this.stopBattle();
            const p=this.profile;
            p.honroLamp=lamp;p.honroBattle=clone(lamp.battle);
            // What was trained at camp since then stays; experience follows the battle.
            for(const cls of p.recruited)G.HonroProgression.markCampAllocation(p,cls);
            this.writeProfile(p);this.continue();
        }
        openPlayerTurn(){
            const e=this.engine,b=e.b,rank=this.lampRank(),lamp=rank>(this.lampTurn()?.rank??0);
            if(!this.checkpoint||this.openRound===b.round&&!lamp||!this.inputReady()||
                this.scene.storyFrozen||b.enemyTurn||b.allyTurn||b.summonTurn||
                e.actionMotionPending()||b.honroStory||b.honroState?.deferredStory?.some(row=>row.round<=b.round))return;
            // Mission processing can queue a mandatory scene on the last simulation step.
            if(G.HonroStory.drain(this)||this.dialogue)return;
            this.captureTurnView?.();
            this.profile.honroBattle=clone({...b,turnSchema:1});
            this.profile.party=[...this.profile.recruited];
            if(lamp)this.profile.honroLamp={rank,battle:clone(this.profile.honroBattle)};
            this.checkpoint=clone(this.profile);
            this.openRound=b.round;
            this.writeProfile(this.checkpoint);
        }
        discardBattle(){
            this.checkpoint=null;
            this.profile=this.activeProfileStore().discard();
            if(!this.debugMode)this.normalProfile=this.profile;
            this.showTitle();
        }
        persist() {
            if(G.HONRO_EMBEDDED||G.HonroTopview?.cteEditorTest||this.customMap||this.practiceProfile||this.checkpoint)return false;
            this.profile.party=[...this.profile.recruited];
            if(!this.debugMode)this.normalProfile=this.profile;
            return this.writeProfile(this.profile);
        }
        writeProfile(profile){
            if(G.HonroTopview?.cteEditorTest)return false;
            const store=this.activeProfileStore(),saved=store.save(profile);
            if(saved){
                this.equipmentSaveFailed=false;
                this.storageWarned=false;
                document.getElementById('outcome-save-warning')?.remove();
            }else{
                if(!this.storageWarned)this.notify(store.saveFailureMessage());
                this.storageWarned=true;
                if(this.done&&!this.debugMode)this.outcomeSaveWarning();
            }
            return saved;
        }
        outcomeSaveWarning() {
            if(document.getElementById('outcome-save-warning'))return;
            const node=document.createElement('aside');node.id='outcome-save-warning';node.className='outcome-save-warning';node.setAttribute('role','alert');
            const help=esc(this.profileStore.saveFailureMessage?.()||'저장 공간을 확인한 뒤 다시 저장하거나 설정에서 현재 기록을 내보내세요.');
            node.innerHTML='<div><strong>결과를 저장하지 못했습니다.</strong><p>새로고침하면 완료와 경험치가 사라질 수 있습니다. '+help+'</p></div><button type="button">다시 저장</button>';
            node.querySelector('button').addEventListener('click',()=>{if(this.persist()===true)this.notify('기록을 저장했습니다.');});document.body.append(node);
        }
        replaceProfile(result){
            if(!result.ok){this.notify(G.HonroMenuUI.profileFailure(result.reason));return false;}
            ++this.profileImportSequence;this.stopBattle();
            this.normalProfile=result.profile;this.debugMode=!!result.profile.settings.debugMode&&!G.HONRO_EMBEDDED;
            this.profile=this.debugMode?this.loadDebugProfile():this.normalProfile;
            this.stageId=this.profile.lastStage||1;this.cls=this.profile.recruited[0];this.debugRestStage=null;
            this.journeySelection=null;this.journeyAct=null;this.storageWarned=false;
            this.audio?.configure(this.profile.settings);this.showTitle();
            if(!result.saved)this.notify(this.profileStore.saveFailureMessage());
            return true;
        }
        downloadProfile(text,prefix='혼로_기록_'){const blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=prefix+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
        notify(text) { let n = $('notice'); n.textContent = text; n.hidden = false; clearTimeout(this.noti); this.noti = setTimeout(() => n.hidden = true, 3200); }
        top(title, back = 'title') { return `<header class="top">${this.screenControls(title,back)}</header>`; }
        screenControls(title,back='title') {return `<button class="icon ghost" data-action="${back}" aria-label="뒤로">${fa('chevronUp',17,'back-icon')}</button>${title!==null?`<h2>${esc(title)}</h2>`:''}${this.debugMode?'<span class="debug-badge">디버그</span>':''}<span class="grow"></span><button class="icon ghost" data-action="settings" aria-label="설정">${fa('gear',18)}</button>`; }
        portrait(cls, size = 1) { return G.HonroPortraits.markup(cls,'icon'); }
        drawPortraits(root=document) { for(const host of root.querySelectorAll('[data-portrait-host]')){const cls=host.dataset.portraitHost;G.HonroPortraits.mount(host,null,cls,{identity:H.hero[cls]?.name,surface:'hud',framing:host.dataset.portraitFraming||'icon',slot:host.dataset.portraitSlot});}for(const cv of root.querySelectorAll('canvas[data-portrait]'))G.HonroPortraits.draw(cv,null,cv.dataset.portrait,{identity:H.hero[cv.dataset.portrait]?.name,surface:'hud',framing:'icon'}); }
        showTitle() {
            this.stopBattle(); this.close(); this.screen = 'title';
            const dss=!!G.HonroTopview?.cteCampaign;
            const progress=dss?G.HonroTitleMarkup.progress(this.profile,G.HonroActEndings?.pending(this)):undefined;
            G.HonroTitleMarkup.mount(this.root,{scene:G.HONRO_TITLE_SCENE,logo:G.HONRO_TITLE_LOGO,hanja:G.HONRO_TITLE_HANJA,
                profile:this.profile,debugMode:this.debugMode,splitLocked:G.HonroSplitCampaign.locked(this.profile),
                settingsIcon:fa('gear',19),dss,progress});
            if(dss)G.HonroTopview.showTitleScenery?.(this);
        }
        commitTitleRoute(kind,commit) {
            if(!G.HonroTopview?.commitTitleRoute?.(this,kind,commit))return commit();
        }
        stopBattle() { this.sceneEntry?.cancel();this.audio?.skills?.stopAll();this.cancelOptionalWork();G.HonroCampaignEntry?.cancel(this); G.HonroAct3Void?.abort(this); G.HonroRestJourney?.stopMotion(this);
          if(this.checkpoint){
              this.checkpoint.settings=this.profile.settings;
              this.profile=this.checkpoint;
              if(!this.debugMode)this.normalProfile=this.profile;
              this.checkpoint=null;
          }
          this.engine = null; this.scene = null; this.keys.clear(); this.releaseStick(); this.charging = false; this.spatialCharge=null; this.dialogue = null; this.turnNotice=null;this.lastTurnNotice=null;this.storyCamera=null;document.body.classList.remove('story-lock');
          if(this.customMap){this.profile=this.customMap.returnProfile;this.stageId=this.customMap.returnStageId;this.customMap=null;}
          if(this.practiceProfile){this.profile=this.practiceProfile;this.practiceProfile=null;this.stageId=this.profile.lastStage||1;this.training=false;this.audio?.configure(this.profile.settings);this.applyOrientation();}
        }
        isOpen(st) { return this.debugMode || st.requires.every(id => this.profile.cleared[id]); }
        showRest(){const out=G.HonroRestJourney.showRest(this);if(!G.HonroTopview?.restReady||G.HonroTopview.restReady(this))G.HonroEquipmentUI.tick(this);return out;}
        showMap(){return G.HonroRestJourney.showBook(this);}

        prepareDebugCamp(){
            if(!this.debugMode||this.customMap||G.HONRO_EMBEDDED)return;
            this.profile.recruited=[...ROSTER];
            for(const cls of ROSTER){
                const h=this.profile.heroes[cls];
                if(!h.honroDebugSkills)for(const t of C.TALENTS.filter(t=>t.cls===cls))h.ranks[t.id]=Math.max(1,h.ranks[t.id]||0);
                h.honroDebugSkills=true;
                G.HonroProgression.markCampAllocation(this.profile,cls);
            }
        }

        showCamp(cls=this.cls){this.audio?.skills?.prepareUI?.();if(G.HonroSplitCampaign?.locked(this.profile)&&this.screen!=='rest'&&this.screen!=='camp')return G.HonroRestJourney.requestRest(this);if(G.HonroMaintenance&&!this.customMap&&!G.HONRO_EMBEDDED)return G.HonroMaintenance.render(this,cls);const y=G.HonroEquipmentUI.prepareCamp(this,cls),details=this.root.querySelector('[data-camp-details="training"]')?.open;this.stopBattle();this.close();const restoreFocus=G.HonroCampRenderer.captureFocus(this.root);this.screen='camp';this.prepareDebugCamp();if(!this.profile.recruited.includes(cls))cls=this.profile.recruited[0];this.cls=cls;let html=G.HonroUI.camp(this.profile,cls,this.top('모닥불','rest'),this.branch).replace('id="camp-scroll"','id="armory"');html=G.HonroEquipmentUI.campLayout(this,html);G.HonroCampRenderer.patch(this.root,html);this.drawPortraits();const training=this.root.querySelector('[data-camp-details="training"]');if(training)training.open=!!details;G.HonroPlayerTurnOrder?.camp(this);$('armory').scrollTop=y;restoreFocus();}


        debugLevelMarkup(cls){const level=C.levelOf(this.profile.heroes[cls]);return `<div class="camp-resume-note debug-level-control"><label for="debug-hero-level">디버그 · ${esc(H.hero[cls].name)} 경지</label> <select id="debug-hero-level" data-debug-level="${cls}">${Array.from({length:C.levelOf(Number.MAX_SAFE_INTEGER)},(_,i)=>`<option value="${i+1}" ${level===i+1?'selected':''}>경지 ${i+1}</option>`).join('')}</select><p>기예는 자유롭게 선택합니다. 경지를 낮추면 능력치 수련을 해당 경지의 수련점 한도로 맞춥니다. 준비는 새 진입·다시 걷기에 적용됩니다.</p></div>`;}
        setDebugLevel(cls,value){
            if(!this.debugMode||this.customMap||G.HONRO_EMBEDDED||!ROSTER.includes(cls))return;
            const level=Number(value),max=C.levelOf(Number.MAX_SAFE_INTEGER);if(!Number.isInteger(level)||level<1||level>max)return;
            this.prepareDebugCamp();const h=this.profile.heroes[cls];h.xp=C.xpAtLevel(level);h.statTraining=Math.min(C.statTrainingRank(h),3+(level-1)*2);delete h.statRanks;
            this.saveCampAllocation(cls);this.showCamp(cls);
        }

        saveCampAllocation(cls=this.cls){
            G.HonroProgression.markCampAllocation(this.profile,cls);
            const saved=this.persist();
            if(G.HonroMaintenance?.active(this))this.maintenance.saveFailed=saved===false;
            return saved;
        }

        sig(id){return C.icon('skill:'+id,'',28);}

        open(html, kind = '') { const acquired=document.getElementById('equipment-acquired');if(acquired)acquired.hidden=true;G.HonroTooltips?.hide(true); G.HonroUnitInfo?.portraitClosed?.(this);this.cancelOptionalWork();G.HonroCampaignEntry?.cancel(this);this.modalKind=kind;this.cancelInput(); if(!this.modal.classList.contains('open')){const active=document.activeElement;this.modalReturnFocus=active?.matches?.('button,input,select,textarea,a[href],[tabindex]')?active:this.root?.querySelector('button');} const close=`<button class="close" data-action="close" aria-label="닫기">${fa('xmark',18)}</button>`;this.modal.innerHTML = `<section class="dialog ${kind}" role="dialog" aria-modal="true"${kind==='clear-report'?' aria-labelledby="clear-report-title"':html.includes('class="menu-fixed"')?' aria-labelledby="menu-title"':''}>${html.includes('class="skill-modal-title"')?html.replace('<div class="skill-modal-title">','<div class="skill-modal-title">'+close):html.includes('class="menu-fixed"')||html.includes('class="report-shell"')?html:close+html}</section>`; this.modal.classList.add('open'); this.drawPortraits(this.modal); this.updateAudio(); this.modal.querySelector('[data-action="close"]')?.focus({preventScroll:true}); }
        close() { G.HonroTooltips?.hide(true); G.HonroUnitInfo?.portraitClosed?.(this);this.cancelOptionalWork();G.HonroCampaignEntry?.cancel(this);this.modalKind='';this.pendingJourneyLaunch=null;const wasOpen=this.modal.classList.contains('open'),previous=this.modalReturnFocus;this.modal.classList.remove('open'); this.modal.innerHTML = ''; this.last = performance.now();this.modalReturnFocus=null;if(wasOpen)(previous?.isConnected?previous:this.root?.querySelector('[data-action="pause"],button'))?.focus?.({preventScroll:true}); if(this.engine)this.updateAudio(); }
        dismissModal(){if(this.modalKind==='clear-report'){G.HonroClearReportUI.close(this);return;}if(this.modalKind==='journey-confirm'&&this.pendingJourneyLaunch){const returnMenu=this.pendingJourneyLaunch.returnMenu;this.pendingJourneyLaunch=null;if(returnMenu==='pause')this.pause();else this.close();return;}if(['settings-dialog','settings-help','pause-retry','menu-confirm'].includes(this.modalKind)){G.HonroMenuUI.back(this);return;}if(this.modalKind==='result')this.resultContinue();else if(this.equipReturn){const context=this.equipReturn;this.equipReturn=null;this.restoreTalent(context);}else this.close();}
        resultContinue(){if(this.resultDismissed||!this.modal.classList.contains('open'))return;this.resultDismissed=true;this.close();if(this.customMap)this.showRest();else G.HonroRestJourney.resultContinue(this);}
        talentContext(id){const dialog=this.modal.querySelector('.skill-modal-body')||this.modal.querySelector('.dialog');return {id,scroll:dialog?.scrollTop||0,armory:$('armory')?.scrollTop||0,action:document.activeElement?.dataset?.action};}
        restoreTalent(context){this.talent(context.id);const dialog=this.modal.querySelector('.skill-modal-body')||this.modal.querySelector('.dialog');if(dialog)dialog.scrollTop=context.scroll;if($('armory'))$('armory').scrollTop=context.armory;if(context.action)this.modal.querySelector(`[data-action="${context.action}"]`)?.focus({preventScroll:true});}
        cancelOptionalWork(){this.trainingRequest?.node.remove();this.trainingRequest=null;}
        deferTraining(run){
            if(G.HonroTraining)return false;
            const prior=this.trainingRequest;
            if(prior?.running){prior.run=run;return true;}
            prior?.node.remove();
            const node=document.createElement('aside');node.className='campaign-loading';node.setAttribute('role','status');node.dataset.trainingLoad='';
            const request={node,run,profile:this.profile,screen:this.screen,root:this.root.firstElementChild,modal:this.modal.firstElementChild,running:false};this.trainingRequest=request;
            (this.modal.querySelector('.dialog')||document.body).append(node);
            const owns=()=>this.trainingRequest===request&&this.profile===request.profile&&this.screen===request.screen&&this.root.firstElementChild===request.root&&this.modal.firstElementChild===request.modal;
            const cancel=()=>{if(this.trainingRequest===request)this.trainingRequest=null;node.remove();};
            const start=()=>{if(!owns()){cancel();return;}request.running=true;node.replaceChildren(document.createTextNode('허공터를 준비하고 있습니다… '));const back=document.createElement('button');back.textContent='취소';back.onclick=cancel;node.append(back);
                G.HonroOptionalRuntime.load('training').then(()=>{if(!owns()){cancel();return;}cancel();request.run();},()=>{
                    if(!owns()){cancel();return;}request.running=false;node.replaceChildren(document.createTextNode('허공터를 불러오지 못했습니다. '));const retry=document.createElement('button');retry.textContent='다시 시도';retry.onclick=start;node.append(retry,back);
                });
            };start();return true;
        }
        startTraining(cls='archer',id=C.baseSkill(cls)){
            if(G.HonroRestJourney?.canPractice(this)===false||!G.HonroSplitCampaign.allowLaunch(this,1,true))return;
            if(this.deferTraining(()=>this.startTraining(cls,id)))return;
            this.practiceHub=G.HonroRestJourney?.hubEnabled()&&['rest','camp'].includes(this.screen)?
                {cls:this.cls,zoom:this.ui2Rest?.renderer?.zoomLevel}:null;
            const skill=S[id];
            if(!skill||skill.cls!==cls||skill.enemyOnly)return;
            this.trainingClass=cls;
            this.trainingSkill=skill.passive?C.baseSkill(cls):id;
            if(skill.passive)this.trainingPassives[id]=true;
            this.launch(1,true,this.trainingSkill);
            if(this.training&&this.engine&&!this.sceneEntry?.failed)G.HonroTraining.open(this,id);
        }
        talent(id){
            const sk=S[id];if(!sk)return;
            this.cls=sk.cls;
            const roster=this.training&&this.engine?{...this.profile,heroes:this.engine.b.heroes}:this.profile;
            this.open(G.HonroUI.talent(roster,id,this.screen==='battle'),'detail '+(sk.ultimate?'ultimate-dialog':'talent-dialog'));
            this.detailSkill=id;
        }
        canEquip(id){const s=S[id];return this.screen!=='battle'&&!!s&&s.cls===this.cls&&!s.passive&&!s.basic&&!s.enemyOnly&&C.knownSkills(this.profile.heroes[this.cls],this.cls).includes(id);}
        equip(id,slot){if(!this.canEquip(id))return;if(!this.equipReturn)this.equipReturn=this.modal.querySelector('.talent-dialog,.ultimate-dialog')?this.talentContext(id):null;this.equipIncoming=id;this.slotIndex=Number.isInteger(slot)&&slot>0&&slot<4?slot:Math.max(1,this.profile.loadouts[this.cls].indexOf(id));this.open(G.HonroUI.equipChoice(this.profile,this.cls,id,this.slotIndex),'equip-dialog');}
        chooseSlot(i,selected=''){if(!Number.isInteger(i)||i<0||i>3)return;if(i===0){this.talent(C.baseSkill(this.cls));return;}this.slotIndex=i;this.open(G.HonroUI.slotLibrary(this.profile,this.cls,i,selected),'equip-dialog');}
        unequip(i){if(this.screen==='battle'||!Number.isInteger(i)||i<1||i>3||!this.profile.loadouts[this.cls][i])return;const id=this.profile.loadouts[this.cls][i],context=this.equipReturn||(this.modal.querySelector('.talent-dialog,.ultimate-dialog')?this.talentContext(id):null);this.profile.loadouts[this.cls][i]='';C.sanitizeLoadout(this.profile,this.cls);this.saveCampAllocation();this.equipReturn=null;this.showCamp();if(context)this.restoreTalent(context);}
        changeRank(id, delta, detail) { if(this.screen==='battle'||!S[id])return;let h = this.profile.heroes[S[id].cls]; if (delta > 0) {
            if (!C.train(h, id))
                return;
        }
        else if (!C.untrain?.(h, id))
            return; C.sanitizeLoadout(this.profile, S[id].cls); this.saveCampAllocation(S[id].cls); if (detail) {
            const context=this.talentContext(id);this.cls = S[id].cls;
            this.showCamp(this.cls);
            this.restoreTalent(context);
        }
        else {
            let y = $('armory')?.scrollTop || 0;
            this.showCamp(this.cls);
            $('armory').scrollTop = y;
        }  }
        settings(page='root') { G.HonroMenuUI.settings(this,page); }
        setViewPreference(key,value) {
            this.profile.settings[key]=value;
            this.persist();
        }
        setDebugDisplay(key,enabled) {
            if(!this.debugMode&&!this.practiceProfile)return;
            this.setViewPreference(key,!!enabled);
            if(this.scene){this.scene.viewOptions??={};this.scene.viewOptions[key]=!!enabled;
                if(this.engine)this.scene.render(this.engine,0,this.selected,this.power,this.charging,0,true);}
        }
        setDebugTerrainOutline(enabled) { this.setDebugDisplay('debugTerrainOutline',enabled); }
        setMinimapVisible(visible) {
            visible=!!visible;
            this.profile.settings.minimapVisible=this.minimapVisible=visible;
            const dock=$('minimap-dock');if(dock)dock.hidden=!visible;
            if(visible&&this.engine)this.updateHUD(true);
            this.persist();
        }
        setDebugMode(enabled) {

            if(G.HONRO_EMBEDDED||enabled===this.debugMode)return;
            this.stopBattle();
            ++this.profileImportSequence;
            const next=enabled?this.loadDebugProfile():this.normalProfile;
            const settings={...this.normalProfile.settings,debugMode:enabled};
            const normal={...this.normalProfile,settings};
            const saved=this.profileStore.save(normal);
            this.normalProfile=normal;
            this.debugMode=enabled;
            this.profile=enabled?next:normal;
            this.storageWarned=false;
            this.stageId=this.profile.lastStage||1;
            this.debugRestStage=null;
            this.journeySelection=null;
            this.journeyAct=null;
            this.audio?.configure(this.profile.settings);this.applyOrientation();
            this.showTitle();
            this.notify(!saved?this.profileStore.saveFailureMessage():enabled?'디버그 여정을 엽니다.':'일반 여정으로 돌아왔습니다.');
        }
        battleTitleMarkup() {
            if(this.training)return '<b>허공터</b>';
            const map=this.customMap?.project.stages.find(s=>s.id===this.customMap.stageId);
            const st=H.stages[this.stageId-1], campaign=!this.customMap||map?.metadata.campaign;
            const label=campaign&&st?`<small class="battle-chapter">${esc(st.act||1)}막 ${esc(st.actStage||st.id)}장</small>`:'';
            return `<span class="battle-stage-heading" data-tooltip="${esc(this.stage.name)}">${label}<b>${esc(this.stage.name)}</b></span>`;
        }
        journal() { G.HonroStory.journal(this); }
        recruit(st) { G.HonroProgression.recruit(this.profile,st,this.engine?.b); }
        launch(id = this.stageId, training = false, skill = null) {

            if(!G.HonroSplitCampaign.allowLaunch(this,id,training))return;
            if(training&&this.deferTraining(()=>this.launch(id,training,skill)))return;
            // Changing a training loadout rebuilds combat, but stays in the same musical session.
            const trainingMusic=training&&this.training&&this.engine&&this.screen==='battle'?(this.trainingMusicSession||this.engine.b.session):null;
            const st = G.HonroSplitCampaign.content(this.profile,id)||H.stages[id - 1];
            if(!st||!training&&!G.HONRO_PROJECT.stages.some(m=>m.metadata?.stageId===st.id)){this.notify('아직 준비되지 않은 길입니다.');return;}
            if(!training&&G.HonroCampaignEntry?.defer(this,id,()=>this.launch(id,training,skill)))return;
            if (this.engine || this.customMap)
                this.stopBattle();
            this.close();
            if (!training && !this.isOpen(st)) {
                this.notify('아직 이어지지 않은 길이야.');
                return;
            }
            if(training&&G.HonroTopview?.world3d&&!this.practiceProfile){
                this.practiceProfile=this.profile;
                this.profile=clone(this.profile);
            }
            if(!training&&!this.customMap&&!G.HONRO_EMBEDDED)this.beginCampaign();
            G.HonroSplitCampaign.prepareLaunch(this,id,training);
            this.stageId = st.id;
            this.training = training;
            this.stage = st;
            if(!training){if(!this.customMap)G.HonroProgression.recruitAtEntry(this.profile,st.id);if(st.act===2)G.HonroAct2.recruit(this.profile);G.HonroProgression.repairRecruits(this.profile);G.HonroEquipment.observe(this,{initial:true});}
            const p = clone(this.profile);
            if(!training&&this.honroRouteRetry){p._honroRouteRetry=clone(this.honroRouteRetry);this.honroRouteRetry=null;}
            if (training) {
                p.recruited = ROSTER.slice();
                for (const c of ROSTER) {
                    p.heroes[c].xp = C.xpAtLevel(25);
                    p.heroes[c].ranks = {[C.baseSkill(c)]: 1};
                    for (const t of C.TALENTS.filter(t => t.cls === c)) {
                        if (!t.passive || this.trainingPassives[t.id])
                            p.heroes[c].ranks[t.id] = this.trainingRanks[t.id] || 1;
                        else
                            delete p.heroes[c].ranks[t.id];
                    }
                }
                p.loadouts[this.trainingClass] = [skill || this.trainingSkill];
            }
            if (!training) p.recruited = G.HonroSplitCampaign.legacy(this.profile,st.id)?G.HonroSplitCampaign.roster(st.id,1):G.HonroStageRules.stageParty(st.id);
            const journey=G.HonroRestJourney?.hubEnabled()&&!training?G.HonroRestJourney.state(this.profile):null;
            const replayHub=journey&&this.screen==='rest'?journey.replayOriginStageId??G.HonroRestJourney.restNext(this)?.stageId:null;
            const battle=makeWorld(st, p, training, this.trainingClass, skill || this.trainingSkill);
            if(!training&&battle.honroEntryVariant)delete this.profile.honroRouteHandoff;
            if(!training)battle.honroJourneyReplay=!!this.profile.cleared[st.id];
            if(journey&&battle.honroJourneyReplay&&replayHub)battle.honroJourneyReplayHub=replayHub;
            if(!training){delete this.profile.honroCampPending;}
            this.trainingMusicSession=training?(trainingMusic||battle.session):null;
            // 0.6.8 settles the campaign spawn once at creation and again at mount.
            // Preserve both passes: stage 5 contains overlapping terrain supports.
            if(!training)G.HonroStageRules.sanitizeStageBattle(battle);
            if(this.mount(battle,{freshReport:true,reportScope:training?'practice':this.debugMode?'debug':'campaign'})===false)return;
            if(!training&&battle.honroSplit?.mode==='replay')this.notify('분할 재플레이 · 지난 분기 기록 없이 현재 성장과 입장 준비값으로 시작합니다.');
            if (!training) {
                if(journey){
                    if(st.id===1)journey.chapterOneEntered=true;
                    delete journey.restStageId;delete journey.replayOriginStageId;
                }
                this.profile.lastStage = st.id;
    if(!G.HonroAct23V4?.active(battle)){
    const text = st.story.map(x => x.slice(0,2).join(' · ')).join('\n');
    const last = this.profile.record[this.profile.record.length - 1];
    if(!last || last.place !== st.name || last.text !== text){ this.profile.record.push({ place: st.name, text }); }
    }
    if(G.HonroRestJourney)G.HonroRestJourney.startEntry(this,st.name);else G.HonroStory.start(this,G.HonroObjectives.entry(this),{title:st.name,after:'entry'});
            }
        }
        mount(b,{freshReport=false,reportScope}={}) { C.initializePlayerTurnOrder(b,this.profile,false); G.HonroAct3Void?.recover(b); if(!this.training)this.stage=G.HonroObjectiveRevision?.contentFor(b,this.stage)||this.stage; G.HonroAct1ReviewRepairs?.restorePassage(b); G.HonroStageRules.sanitizeStageBattle(b); G.HonroEncounters.configure(b);G.HonroProgression.initialize(b,this.profile);G.HonroClearReport.begin(b,{fresh:freshReport,scope:reportScope||G.HonroClearReport.scopeOf(this)});G.HonroStage19Farewell?.prepare(b);this.screen = 'battle'; this.acc = 0; this.engine = new (G.HonroTopview?.Engine || C.Engine)(b, ev => { if(this.engine?.b===b&&(ev.type==='change'||ev.type==='save'))G.HonroMukjongAudio?.observe(this);if(this.scene?._pausedBattleFrame)this.scene._pausedBattleFrame=null;this.scene?.event(ev); if(ev.type==='monsterPattern')G.HonroMonsterReworkStory?.observe(this,b,ev); if (ev.type === 'sound')
            {if(ev.fieldAudio)this.audio?.skills?.field(ev.fieldAudio);else if(ev.contactAudio)this.audio?.skills?.contact(ev.contactAudio);else if(ev.skillAudio)this.audio?.skills?.event(ev.skillAudio);else if(ev.name==='mukjongKeeper')G.HonroMukjongAudio?.keeper(this);else this.audio?.play(ev.name);} }, false); const e = this.engine; G.HonroMukjongAudio?.attach(this,b,{fresh:freshReport}); G.HonroAllies.attach(this,e); G.HonroEncounters.attach(this,e); G.HonroAct2.attach(this,e); G.HonroAct3.attach(this,e); G.HonroSplitCampaign.attach(this,e); G.HonroStakeCrossing.attach(this,e); if (!this.training) {
            e.checkEnd = (settleExpired) => this.checkMission(e,settleExpired);
            const orig = e.hurt.bind(e);
            e.hurt = (u, amount, ...args) => {
                if(args[0]&&!e.projectileDamage(args[2])){const src=e.unit(args[0]);if(src?.honroAlly&&(u.side===0||u.side===2))return;if(u.honroAlly&&src?.side===0)return;}
                if (u.id === 'boss' && G.HonroQuestTargets.records(e.b).some(t => t.honroSeal && !t.broken)) amount *= .20;
                if(e.b.honroStage===10&&u.id==='boss'&&!e.b.honroState?.sodanCoop){const floor=Math.ceil(u.maxHp*.36);amount=Math.min(amount,Math.max(0,u.hp-floor));}
                const before=u.hp,out=orig(u,amount,...args);if(e.b.honroStage===10&&u.id==='boss'&&!e.b.honroState?.sodanCoop&&u.hp<=0){u.hp=1;u.dead=false;}
                if(u.hp<before&&!u.eaterCapturedBy&&e.automatedGroup?.solo!==false)this.scene?.focusUnit?.(u.id,720,false); return out;
            };
        } G.HonroNarrativeRevision?.attach(this,e); G.HonroAct3Void?.attach(this,e); G.HonroAct5?.attach(e); this.selected = e.active&&G.HonroStakeCrossing.skills(b,e.active).includes(this.selectedByUnit[e.active.id]) ? this.selectedByUnit[e.active.id] : e.active?.loadout?.find(id => !S[id]?.passive) || 'A01'; if(e.active)this.selectedByUnit[e.active.id]=this.selected; this.power = e.active?.lastPower || .58; this.done = false; this.minimapVisible=this.profile.settings.minimapVisible!==false; this.root.innerHTML = `<main class="battle battle-screen" data-vertical="${b.height>b.width*1.08}"><div class="battle-view"><canvas id="battlecanvas"></canvas></div><header class="battle-head"><button class="icon" data-action="pause" aria-label="잠시 멈춤">${fa('pause',18)}</button><div class="battle-info"><div class="battle-title-row">${this.battleTitleMarkup()}${this.debugMode?'<span class="debug-badge">디버그</span>':''}</div><div class="battle-objective-row"><span id="turn-text"></span><button type="button" id="objective-text" class="mission-help" data-action="battle-help" aria-haspopup="dialog" data-tooltip="눌러서 목표·조작 안내">${this.training ? '적은 반격합니다 · 아군은 쓰러지지 않습니다' : this.stage.goal}</button></div><span id="objective-end-text" class="mission-end"></span></div></header><div class="minimap-dock" id="minimap-dock" ${this.minimapVisible?'':'hidden'}><canvas class="mini" id="minimap" aria-label="전장 미니맵"></canvas></div><div class="allied-roster" id="allied-roster" aria-label="동맹"></div><div class="banter" id="banter" hidden></div>${this.training ? G.HonroTraining.toolbar(this) : ''}${G.HonroUI.bottom()}<div id="dialogue-root"></div></main>`; this.scene = new (G.HonroTopview?.Scene || G.HonroScene)($('battlecanvas')); const u = e.active; this.scene.x = u?.x || 400; this.scene.y = (u?.y || 1000) - 170; this.scene.scale = innerWidth < 600 ? .82 : .94; if(b.height>b.width*1.08)this.scene.scale=Math.min(this.scene.scale,innerWidth<760?.68:.82); this.scene.initializeFieldCamera?.(u); G.HonroAct3Void?.restoreRecoveredCamera(this); G.HonroReinforcementCamera?.prime(this.scene,b); G.HonroAttackCamera?.attach(this,e); this.inputs();this.audio?.skills?.prepareParty(b.units); G.HonroInteractions?.mount(this); this.updateAudio(); this.updateHUD(true); }
        routeContinue() {
            const target=G.HonroRouteBranches?.handoff(this.engine?.b)?.toStage;
            if(!this.done||!target)return;
            if(G.HonroRouteBranches?.continueFrom(this,{replay:true})){const next=this.engine.b.honroRouteSpec.toStage;this.engine=null;this.profile.honroBattle=null;G.HonroRestJourney.enterRest(this,next);}
        }
        retry() {
            if(!this.training&&G.HonroAct23V4Reviewed?.provider?.(this.stageId)?.retry?.(this))return;
            if(!this.training)G.HonroRouteBranches?.retry(this);
            // Practice owns no campaign snapshot; restarting it keeps the suspended journey.
            if(!this.training&&!this.customMap)return G.HonroRestJourney.enterRest(this,this.stageId);
            this.engine=null;
            this.launch(this.stageId,this.training,this.trainingSkill);
        }
        continue() {

            if(G.HonroActEndings?.show(this))return;
            const saved=this.profile.honroBattle;
            if(!saved)return this.showRest();
            if(!G.HonroProfileStore.validTurn(saved))return this.discardBattle();
            if(G.HonroCampaignEntry?.defer(this,saved.honroStage,()=>this.continue(),saved))return;
            this.close();
            const b=clone(saved);
            this.beginCampaign(true);
            this.stageId=b.honroStage;
            this.stage=G.HonroSplitCampaign.content(this.profile,this.stageId)||H.stages[this.stageId-1];
            this.training=false;this.mount(b);
        }
        checkMission(e,settleExpired=false) {
            if(G.HonroAct3Void?.blocked(this)||G.HonroBellAnomaly?.blocked(this))return false;
            const b = e.b;
            if (['won', 'lost'].includes(b.phase))
                return true;
            if(!settleExpired&&e.outcomeMotionPending?.())return false;
            if(G.HonroStakeCrossing.recoverFailure(this))return false;
            const heroes = G.HonroAct3.active(b)?G.HonroAct3.heroes(b):b.units.filter(u => u.side === 0 && !u.summoned && !u.dead && u.hp > 0);
            const protectedLost=G.HonroObjectives.protectedActors(b,this.stage).some(row=>row.lost);
            const act2Failure=G.HonroSodanWithdrawal.failure(b)||G.HonroStakeCrossing.failure(b)||G.HonroSplitCampaign.failure(b)||G.HonroAct2.failure(b)||G.HonroAct3.failure(b)||G.HonroObjectives.failure(b,this.stage);
            if (!heroes.length || protectedLost || act2Failure) {
                b.phase = 'lost';delete b.allyTurn;e.cancelEnemyTurn();e.finishMonsterPatterns();
                C.cleanupPassiveHistory(e);
                b.winnerReason = (act2Failure==='act23v4.14.danger-boundary'?'길찬이 종에 이끌려 위험 경계를 넘었습니다. 소단으로 길찬에게 다가가 혼을 분리해야 합니다.':act2Failure) || (protectedLost ? '지켜야 할 이를 잃었다.' : '동행이 모두 쓰러졌다.');

                return true;
            }
            const st=this.stage,objectives=G.HonroObjectives,progress=G.HonroTopview?.hasQuestPlan?.(b)?objectives.progressState:objectives.state;
            const state=progress(b,st,{ruleOnly:true});
            objectives.updateSettlement(b,st,state.objectiveReady);
            const win=progress(b,st,{ruleOnly:true}).complete;
            if (win) {
                b.phase = 'won';delete b.allyTurn;e.cancelEnemyTurn();e.finishMonsterPatterns();this.cancelInput();b.projectiles=[];b.volley=undefined;for(const u of b.units)delete u.meleeAction;
                C.cleanupPassiveHistory(e);
                b.winnerReason = G.HonroNarrativeCatalogue.summary(b,st) || '길을 확보했다.';

                return true;
            }
            return false;
        }
        missionTick(dt){if(G.HonroAct3Void?.blocked(this)||G.HonroBellAnomaly?.blocked(this))return;G.HonroStakeCrossing.tick(this);if(G.HonroLayouts.upgrade(this.engine.b)){this.scene.manual=false;this.updateHUD(true);}G.HonroAllies.missionTick(this,dt);}


        // Tactical messages retain their last text for encounter deduplication,
        // but never create a toast/ack queue. Narration keeps the Story route.
        event(text,options={}) { if(!text)return;if(options.kind==='narration'&&this.engine&&!this.training){G.HonroStory.event(this,text,options);return;}this.eventText=text;this.eventUntil=0; }
        speakerUnits(who){return[...(this.engine?.b.units||[]),...(this.engine?.b.honroConvoyActors||[])].filter(v=>(v.side===0||v.honroAlly||v.honroCivilian)&&(v.name===who||v.side===0&&H.hero[v.cls]?.name===who));}
        canSpeak(who){if(!this.engine)return true;const units=this.speakerUnits(who),known=units.length||Object.values(H.hero).some(h=>h.name===who);return !known||units.some(u=>!u.dead&&u.hp>0);}

        say(who,text){if(this.canSpeak(who))G.HonroStory.queue(this,[[who,text]]);}
        sayLines(lines=[]){G.HonroStory.queue(this,lines);}
        startQueuedStory(){return G.HonroStory.drain(this);}



        outcome(afterStory=false) {
            // Guard before outro: completed saves must never reopen or resave.
            if(this.done||!this.engine||!afterStory&&this.dialogue)return;
            if(!afterStory&&G.HonroAct23V4Reviewed?.failure(this))return;
            if(this.engine.b.phase==='won'&&!this.engine.b.honroReport?.final)G.HonroClearReport.finish(this);
            if(!afterStory&&this.engine?.b.phase==='won'&&!this.dialogue){G.HonroSodanWithdrawal.prepareWorldOutro(this);G.HonroActEndings?.preload(this,this.stage.id);G.HonroTopview?.prefetchNextField?.(this);this.cancelInput();if(G.HonroStory.start(this,G.HonroSodanWithdrawal.outro(this.engine.b,(G.HonroObjectiveRevision?.contentFor(this.engine.b,this.stage)||this.stage).outro),{title:this.stage.name,after:'outcome'}))return;}
            if (this.done || !this.engine)
                return;
            this.done = true;this.resultDismissed=false;
            this.cancelInput();
            const b = this.engine.b, won = b.phase === 'won', st = G.HonroObjectiveRevision?.contentFor(b,this.stage)||this.stage;this.resultJoined=[];
            // The immutable report settled XP before the outro; presentation never settles again.
            if(won&&!b.honroReport?.final)G.HonroProgression.complete(b,this.engine);
            if(won&&!b.honroJourneyReplay){const handoff=G.HonroRouteBranches?.handoff(b);if(handoff)this.profile.honroRouteHandoff=handoff;}
            G.HonroProgression.syncRoster(this.profile,b);
            delete this.profile.honroCampPending;
            G.HonroAct23V4?.recordOutcome(this,won);
            G.HonroAct5?.recordOutcome(this,won);
            this.profile.honroBattle = null;
            if (won) {
                delete this.profile.honroLamp;
                const first = !this.profile.cleared[st.id];
                G.HonroActEndings?.prepare(this,b,first);
                this.profile.cleared[st.id] = { visits: (this.profile.cleared[st.id]?.visits || 0) + 1, rounds: b.honroReport?.final?.rounds ?? b.round, ...(G.HonroRouteBranches?.handoff(b)?{route:G.HonroRouteBranches.handoff(b)}:{}) };
                if (first) {
                    this.profile.record.push({ place: st.name, text: (G.HonroObjectiveRevision?.contentFor(b,st)||st).outro.filter(x=>G.HonroStory.allowed(this,x[0])).map(x => x.slice(0,2).join(' · ')).join('\n') });
                }
                const previousRecruits=new Set(this.profile.recruited);this.recruit(st);this.resultJoined=this.profile.recruited.filter(cls=>!previousRecruits.has(cls)).map(cls=>({cls,level:C.levelOf(this.profile.heroes[cls])}));
                this.profile.honroFlags['cleared-' + st.id] = true;
            }
            G.HonroSplitCampaign.outcome(this,won);
            G.HonroRestJourney?.recordOutcome(this,won);
            G.HonroProgression.persist(this);
            G.HonroEquipment.capture(this,{won});
            G.HonroEquipment.observe(this,{won,battle:b});
            this.checkpoint=null;
            this.persist();
            if(won&&G.HonroActEndings?.show(this)){this.audio?.play('win');return;}
            this.open(`<header class="result-fixed"><div class="result-title">${won ? '길이 열렸다' : '길에서 물러났다'}</div>${won&&G.HonroTopview?.hasQuestPlan?.(b)?'<span class="quest-result-seal">목표 완료</span>':''}</header><div class="result-body"><p>${won ? esc(b.winnerReason || st.storySummary || '길을 확보했다.') : esc(b.winnerReason || '얻은 경험은 남는다.')}</p>${won?G.HonroClearReportUI.summary(b.honroReport?.final,this.resultJoined):`<div class="result-team">${this.profile.recruited.map(c => `<div><strong>${H.hero[c].name}</strong><small>경지 ${C.levelOf(this.profile.heroes[c])}</small></div>`).join('')}</div>`}${won && st.id === 10 ? '<p>첫째 막 끝 · 북쪽 산길에서 둘째 막이 이어집니다.</p>' : won && st.id===20&&!G.HonroAct23V4?.active(b) ? '<p>둘째 막 끝 · 다음 목적지는 저문골·무명사 기록을 찾을 읍성 문서고입니다. 셋째 막으로 이어집니다.</p>' : won && st.id===30&&!G.HonroAct23V4?.active(b) ? '<p>셋째 막 끝 · 끊긴 옛 운송로와 장례길을 따라 무명사로 향합니다. 넷째 막은 준비 중입니다.</p>' : !won && st.act>=2 ? '<p>이 장을 다시 시작할 수 있습니다. 획득한 경험은 유지됩니다.</p>' : ''}</div><div class="actions result-actions">${!won&&this.lampTurn()?'':'<button data-action="retry">다시 걷기</button>'}${won?'<button data-action="clear-report">상세 보고서</button>':''}${won&&b.honroJourneyReplay&&G.HonroRouteBranches?.handoff(b)?'<button data-action="route-continue">선택한 길로 다음 장</button>':''}<button class="${!won&&this.lampTurn()?'':'primary'}" data-action="result-continue">${G.HonroRestJourney?.resultLabel(this)||'다음 쉼터로'}</button>${!won&&this.lampTurn()?'<button class="primary" data-action="retry-lamp">마지막 등에서 다시</button>':''}</div>`, 'result');
            this.audio?.play(won ? 'win' : 'lose');
        }
        battleHelp(fromSettings=false) {
            if(!this.engine||this.screen!=='battle'||this.dialogue)return;
            const help=G.HonroObjectives.help(this),hold=G.HonroAct2.active(this.engine.b)&&G.HonroAct2Art?.holdGuide(this.engine.b,G.HonroAct2.current(this.engine.b)),holdView=hold?'<button data-action="view-hold-zone">수비 범위 보기</button>':'';
            const controls=this.engine.b.honroTopview?G.HonroTopview.helpControls:`<section><h3>화면 둘러보기</h3><p>빈 전장을 드래그해 화면을 옮깁니다. 마우스 휠 또는 두 손가락 오므리기·벌리기로 축소·확대합니다. 미니맵을 누르거나 드래그하면 그 위치를 봅니다. 행동 가능한 동행 초상을 누르면 다시 따라갑니다.</p></section><section><h3>키보드</h3><p>← → / A D 이동 · ↑ ↓ 조준 각도 · 이동 중 Space 점프 · Alt 아래로 내려가기<br>조준 중 Space를 누른 채 충전, 떼어 발사 · F 방어<br>Tab 행동 가능한 동행 전환 · 1–4 기예 선택 · E 상호작용</p></section><section><h3>발판과 사격</h3><p>투사체와 폭발은 동행·동맹·보호 대상에게도 피해를 줍니다. 유도탄은 적을 추적하지만 앞을 가로막은 아군에게 맞을 수 있습니다. 회복·부적의 특수 효과는 기존 대상에게만 적용됩니다.</p><p>아래 화살표는 통과 가능한 발판 위에서만 사용할 수 있습니다. 잠깐 몸을 낮춘 뒤 아래층으로 내려갑니다. 단단한 땅에서는 사용할 수 없습니다.</p><p>발판은 아래·옆으로 쏜 탄을 통과시키고, 위에서 내려오는 탄을 막습니다. 진목·소환탄도 윗면에 닿으면 놓입니다. 벽과 동굴 천장은 모든 방향의 탄을 막으며, 반사 기예는 막힌 면에서 튕깁니다.</p></section><section><h3>터치</h3><p>왼쪽 조이스틱을 처음 위·아래 중심 ±20°로 밀면 제자리에서 조준합니다. 그 범위를 벗어나면 이동하며, 다시 들어오면 제자리에서 조준합니다. 크게 좌우로 밀면 바라보는 방향도 바뀝니다. 다른 방향으로 시작하면 계속 이동하며 조준합니다. 발사 버튼을 누른 채 충전하고 떼면 발사합니다. 도약·아래로 내려가기·방어·동행·기예·상호작용은 화면의 해당 버튼을 누릅니다.</p></section>`;
            const q=help.quest;
            const questDetails=q&&`<section class="battle-help-goal"><h3>${esc(q.title)}</h3>
                ${q.progress?`<p>${esc(G.HonroObjectives.questProgress(q.progress))}</p>`:''}
                ${q.conditions.filter(c=>c.id===q.id).map(c=>`<p>${esc(c.text)}</p>`).join('')}
                ${q.interaction?.prompt?`<p>${esc(q.interaction.prompt)}</p>`:''}
                ${q.detail&&q.detail!==q.interaction?.prompt&&!q.conditions.some(c=>c.id===q.id&&c.text===q.detail)?`<p>${esc(q.detail)}</p>`:''}
                ${!fromSettings&&q.id&&G.HonroTopview?.canRecallQuest?.(this)?'<button type="button" data-action="quest-recall">목표 확인</button>':''}</section>
                ${q.choices.length>1?`<section><h3>추적할 목표</h3><div class="quest-choices">${q.choices.map(c=>`<button type="button" data-action="quest-select" data-id="${esc(c.id)}" aria-pressed="${c.id===q.id}">${esc(c.title)}</button>`).join('')}</div></section>`:''}
                ${q.past.length?`<section><h3>지나온 목표</h3><ol class="mission-checklist">${q.past.map(c=>`<li class="complete">${esc(c.text)}</li>`).join('')}</ol></section>`:''}
                ${q.failure?.length?`<section><h3>공통 실패 조건</h3><p>${esc(q.failure.join(' · '))}</p></section>`:''}
                ${q.stepFailure?.length?`<section><h3>현재 단계 실패 조건</h3><p>${esc(q.stepFailure.join(' · '))}</p></section>`:''}`;
            const html=q?`<h2>목표·조작 안내</h2>${questDetails}${controls}<div class="actions"><button data-action="pause">일시정지 메뉴</button><button class="primary" data-action="close">돌아가기</button></div>`:`<h2>목표·조작 안내</h2><section class="battle-help-goal">${holdView}<h3>${esc(this.training?'허공터':this.stage.name)}</h3><p class="battle-help-current">${esc(help.summary)}</p>${help.guide&&help.guide!==help.summary?`<p>${esc(help.guide)}</p>`:''}</section>${G.HonroAct23V4FieldTalk?.render(this)||''}${help.checklist?.length?`<section><h3>지금까지의 목표</h3><ol class="mission-checklist">${help.checklist.map(q=>`<li${q.done?' class="complete"':''}>${q.done?'✓ ':q.current?'현재 · ':''}${esc(q.text)}</li>`).join('')}</ol></section>`:''}${help.failureText?`<section><h3>실패 조건</h3><p>${esc(help.failureText)}</p></section>`:''}${controls}<div class="actions"><button data-action="pause">일시정지 메뉴</button><button class="primary" data-action="close">돌아가기</button></div>`;
            if(fromSettings)G.HonroMenuUI.shell(this,'목표·조작 안내',html.replace('<h2>목표·조작 안내</h2>','').replace(/<div class="actions">[\s\S]*$/, ''),{back:'settings-back',kind:'settings-help'});else this.open(html,'battle-help-dialog');
        }
        pause() { if(G.HonroAct3Void?.pause(this))return; this.audio?.music?.clearDucking?.();this.cancelInput(); G.HonroMenuUI.pause(this); }
        // PACE 수색: the engine decides and enforces; the HUD only reports.
        search() { const e=this.engine; if(!e||e.noncombatWalk()||!this.canInput())return false; if(e.active?.search){this.notify('이미 수색 중입니다 · 이번 차례는 이동만 가능합니다.');return false;} const reason=e.beginSearch(); if(reason){this.notify(reason);return false;} this.cancelInput(); this.notify('수색 · 이번 차례 공격과 기예를 포기하고 이동력 1.6배'); this.updateHUD(true); return true; }
        defend() { if(!this.canDefend())return; this.cancelInput(); if(this.engine.active.retreat||this.engine.active.search){this.engine.finishAction(true);this.updateHUD(true);return;} const u=this.engine.active,hpBefore=u.hp,shieldBefore=u.shield; u.shield=Math.max(u.shield,Math.round(u.maxHp*.12));u.shieldUntil=this.engine.b.teamEnds[1]+1;this.engine.defendEquipment(u);u.hp=Math.min(u.maxHp,u.hp+Math.round(u.maxHp*.04));G.HonroClearReport.heal(this.engine.b,u,u.id,u.hp-hpBefore,'action:defend');G.HonroProgression.recordHeal(this.engine.b,u,u.id,u.hp-hpBefore);G.HonroProgression.shieldAdded(this.engine.b,u,u.id,shieldBefore);u.focus=Math.min(u.maxFocus,u.focus+Math.max(u.regen,Math.round(u.maxFocus*.12)));this.engine.fx('ring',u.x,u.y-u.h*.5,'#b8c999',60);this.engine.fx('text',u.x,u.y-u.h-16,'#d8d0a8',14,'방어');this.engine.message(`${u.name} · 숨을 고르며 방어`);this.engine.finishAction();this.updateHUD(true); }
        displayAngle(u) { return u.facing >= 0 ? u.angle : 180 - u.angle; }
        adjustAngle(u, v) { if(this.engine?.noncombatWalk())return; if (u.facing >= 0)
            u.angle = clamp(u.angle + v, C.AIM_MIN || -85, 90);
        else
            u.angle = 180 - clamp(this.displayAngle(u) + v, C.AIM_MIN || -85, 90); }
        canInput(){return this.inputReady()&&(!this.checkpoint||this.openRound===this.engine.b.round);}
        inputReady() { return !this.sceneEntry && !G.HonroAct3Void?.blocked(this) && !G.HonroBellAnomaly?.blocked(this) && this.engine && this.engine.canAct() && !this.modal.classList.contains('open') && !this.dialogue && !G.HonroStory.turnPaused(this) && !this.done; }
        fieldInputMode() { return this.engine?.usesHybridAim?(this.scene?.inputMode?.()??(this.scene?.aimMode?.()?'aim':'move')):'aim'; }
        chargeInputValid(shot=this.spatialCharge) {
            const e=this.engine,u=e?.active;
            return this.canInput()&&this.fieldInputMode()==='aim'&&(!e?.usesWorldCombat||!!shot&&shot.engine===e&&shot.actor===u?.id&&shot.skill===this.selected&&
                shot.round===e.b.round&&shot.side===e.b.side&&shot.shot===e.b.shot);
        }
        beginSpaceAction() {
            if(this.spacePress)return;
            this.scene?.syncAim3d?.();
            const e=this.engine,u=e?.active,mode=this.fieldInputMode();
            const press=this.spacePress={engine:e,actor:u?.id,round:e?.b.round,side:e?.b.side,shot:e?.b.shot,skill:this.selected,mode,charge:false};
            if(this.spaceJumps())this.jump();
            else press.charge=this.beginCharge()===true;
        }
        endSpaceAction() {
            const press=this.spacePress;
            this.spacePress=null;
            if(!press?.charge)return;
            const e=this.engine;
            if(press.mode==='aim'&&press.engine===e&&press.actor===e?.active?.id&&press.round===e.b.round&&
                press.side===e.b.side&&press.shot===e.b.shot&&press.skill===this.selected&&this.chargeInputValid())this.releaseCharge();
            else this.cancelInput({keepPan:true});
        }
        nextHero() {
            if(!this.canInput())return;
            const e=this.engine,units=e.b.units,start=units.indexOf(e.active);
            for(let i=1;i<units.length;i++){
                const u=units[(start+i)%units.length];
                if(u.side===0&&e.canSelect(u.id))return u;
            }
        }
        combatSkills(u) {
            if(u.meleeFollow!=='ready'||u.loadout.includes('S00'))return u.loadout;
            // Keep all four physical slots reachable during the sword follow-up.
            const slots=u.loadout.slice(),i=slots.findIndex(id=>!id||!this.engine.skillAllowed(S[id],u));
            slots[i<0?slots.length:i]='S00';
            return slots;
        }
        canPickSkill(u,sk,ready=this.canInput()) {
            return u===this.engine.active&&ready&&this.engine.selectableSkill(u,sk);
        }
        pickSkill(id) {
            const u=this.engine.active;
            if(!u||!this.canPickSkill(u,S[id]))return;
            this.cancelInput({keepFpsLock:true});
            this.selected=id;
            this.audio?.skills?.prepareSkill(id);
            this.selectedByUnit[u.id]=id;
            this.updateHUD(true);
        }
        flightAction(interact=false) {
            const e=this.engine;
            if(!interact){
                if(this.charging||e.active?.retreat||e.noncombatWalk()||this.scene?.chargeBlocked?.())return;
                if(e.iceGourdReady())return '폭발';
            }
            if(e.canDive())return '급강하';
            if(e.canTurnArrow())return '선회';
        }
        canDefend() {
            const drop=this.engine?.active?.platformDrop;
            return this.canInput()&&!this.engine.noncombatWalk()&&(!drop||drop.phase==='land');
        }
        jumpReady() {
            return !this.charging&&(!this.engine?.usesHybridAim||this.scene?.directView?.()||this.fieldInputMode()==='move')&&this.canInput();
        }
        canJump() {
            const e=this.engine,u=e.active;
            return this.jumpReady()&&!e.noncombatWalk()&&(e.worldBodies?e.worldBodies.canJump(u):
                u.meleeFollow!=='ready'&&e.grounded(u)&&u.moveLeft>=e.jumpCost(u));
        }
        spaceJumps() {return this.fieldInputMode()==='move'||this.scene?.directView?.();}
        chargeReady(power=0) {
            const e=this.engine;
            return this.fieldInputMode()==='aim'&&this.canInput()&&!this.scene?.chargeBlocked?.()&&
                e.canFireSkill(e.active,S[this.selected],power);
        }
        beginCharge() { if(this.engine?.noncombatWalk())return false; if(this.charging||this.engine?.active?.retreat)return false; if(!this.modal.classList.contains('open')&&!this.dialogue&&(this.engine?.detonateIceGourd()||this.engine?.manualDive()||this.engine?.turnArrow(this.scene?.turnTarget))){this.updateHUD(true);return false;} if(!this.chargeReady())return false;
            const u=this.engine.active, sk=S[this.selected];
            this.charging = true; this.uiAge=1; this.chargeAt = performance.now(); this.power = 0;
            this.spatialCharge = this.engine.usesWorldCombat
                ? {engine:this.engine,actor:u.id,skill:sk.id,round:this.engine.b.round,side:this.engine.b.side,shot:this.engine.b.shot,angle:u.angle,elevation:this.engine.aimElevation?.(u,sk)?.angle,
                    displayAngle:this.displayAngle(u),power:0,rendered:false,stanceCast:this.engine.stance?.snapshot(this.engine.b,u,sk)}
                : null;
            this.audio?.skills?.startCharge(u,this.selected); return true; }
        chargePower(now=performance.now()) {
            const rate=(this.engine.usesWorldCombat?.78:1)*(this.engine.b.honroTopview?(this.profile.settings.chargeRateScale??1):1);
            return this.engine.chargePower(this.engine.active,S[this.selected],Math.max(0,now-this.chargeAt)*rate/1000);
        }
        playbackSpeed() { return clamp(Number(this.engine.b.side===1?this.profile.settings.speed:this.profile.settings.playerSpeed)||1,1,4); }
        releaseCharge() { this.audio?.skills?.stopCharge();if(this.engine?.noncombatWalk()){this.charging=false;this.spatialCharge=null;return;} if (!this.charging)
            return; const shot=this.spatialCharge;
            if(!this.chargeInputValid(shot)){this.cancelInput({keepPan:true});return;}
            if(shot&&!shot.rendered&&this.canInput()){
                // A tap can release before the next animation frame. Paint its
                // zero-charge trajectory and gauge before using that snapshot.
                this.power=shot.power;this.updateChargeDisplay();
                this.renderBattleFrame(this.engine,0,0,false);
            }
            this.spatialCharge=null;this.charging = false;this.updateChargeDisplay();this.uiAge=1; if (this.canInput()) {
            const u = this.engine.active;
            if(this.engine.usesWorldCombat&&(shot?.engine!==this.engine||shot.actor!==u.id||shot.skill!==this.selected))return;
            const angle=shot?shot.angle:u.angle;
            this.power = shot?shot.power:this.chargePower();
            if(!this.engine.usesWorldCombat)u.lastPower = this.power;
            this.scene.turnTarget=undefined;
            this.engine.fire(this.selected,angle,this.power,false,undefined,shot?.elevation,shot?.stanceCast,shot?.presentedLaunch);
        } }
        jump() { if(this.jumpReady()){
            if(this.engine.jump()){this.scene?.jumped?.();G.HonroAttackCamera?.resume(this.scene);}
        } }
        cancelInput() { this.uiAge=1;this.spacePress=null; this.audio?.skills?.stopCharge();this.restMotion?.scene?._restCamera?.cancel(); this.keys.clear();
            if(this.charging){this.charging=false;this.updateChargeDisplay();}
            this.spatialCharge=null; this.releaseStick(); this.firePointer = null; const k = $('stick-knob'); if (k)
            k.style.transform = 'translate(0,0)'; }
        inputs() {
            const fire = $('fire'), jump = $('jump');
            fire.onpointerdown = e => { if(e.button!==0||fire.disabled)return; e.preventDefault(); if (this.beginCharge()) {
                this.firePointer = e.pointerId;
                fire.setPointerCapture(e.pointerId);
            } };
            fire.onpointerup = e => { if (e.pointerId === this.firePointer) {
                e.preventDefault();
                this.firePointer = null;
                this.releaseCharge();
            } };
            const cancelFire = e => { if(this.firePointer===e.pointerId){this.audio?.skills?.stopCharge();this.charging=false;this.spatialCharge=null;this.firePointer=null;this.updateChargeDisplay();} };
            fire.onpointercancel = fire.onlostpointercapture = cancelFire;
            if(jump)jump.onpointerdown = e => { if(e.button!==0||jump.disabled)return; e.preventDefault(); this.jump(); };
            G.HonroUnitInfo.bind(this);
            const minimap=$('minimap');let mapPointer=null;
            const panMap=e=>{if(this.dialogue||this.modal.classList.contains('open'))return;G.HonroReinforcementCamera?.cancel(this.scene,true);const r=minimap.getBoundingClientRect();this.scene.x=clamp((e.clientX-r.left)/r.width,0,1)*this.engine.b.width;this.scene.y=clamp((e.clientY-r.top)/r.height,0,1)*this.engine.b.height;this.scene.manual=true;};
            minimap.onpointerdown=e=>{if(e.button!==0||mapPointer!==null||this.dialogue)return;e.preventDefault();mapPointer=e.pointerId;minimap.setPointerCapture(mapPointer);panMap(e);};
            minimap.onpointermove=e=>{if(e.pointerId===mapPointer){e.preventDefault();panMap(e);}};
            const endMap=e=>{if(e.pointerId!==mapPointer)return;mapPointer=null;G.HonroAttackCamera?.endGesture(this.scene);if(minimap.hasPointerCapture(e.pointerId))minimap.releasePointerCapture(e.pointerId);};
            minimap.onpointerup=minimap.onpointercancel=minimap.onlostpointercapture=endMap;
        }
        releaseStick() {
            const el=$('joystick'),knob=$('stick-knob');
            if(knob)knob.style.transform='translate(0,0)';
            const label=el?.querySelector('.stick-mode');if(label)label.textContent='이동 · 조준';
        }
        updateChargeDisplay(){
            const e=this.engine,u=(e?.active?.side===0&&!e.active.summoned?e.active:null)||e?.b.units.find(v=>v.side===0&&!v.summoned&&!v.dead),button=$('fire');if(!u||!button)return;
            const shown=this.charging?this.spatialCharge:null;
            const previous=e.b.lastShots?.[u.id]?.power||0,power=shown?.power??(this.charging?this.power:0);
            if(shown&&!this.ui1?.hud&&$('read-aim')){
                setText($('read-aim'),`${Math.round(shown.displayAngle)}° · ${Math.round(power*100)}%`);
                setStyle(button,'--power',Math.round(power*100)+'%');
            }
            setStyle(button,'--charge',power*100);setStyle(button,'--previous',previous*100);setStyle(button,'--charge-color',H.hero[u.cls]?.color||'#c8b17c');
            if(button.dataset.character!==u.id)button.dataset.character=u.id;if(button.dataset.previous!==String(previous))button.dataset.previous=previous;button.classList.toggle('charging',this.charging);
            button.toggleAttribute('data-full',power>=1);
            const label=button.querySelector('.fire-label');
            if(label)setText(label,this.charging?Math.round(power*100)+'%':this.flightAction()||'발사');
        }
        renderBattleFrame(e,dt,effectDt,paused){
            const scene=this.scene,canvas=scene.canvas,now=performance.now();
            if(this.charging&&!this.chargeInputValid())this.cancelInput({keepPan:true,keepFpsLock:true});
            // Only the ordinary pause menu owns a motionless base battlefield.
            // Dialogue/camera staging, training and loading keep rendering.
            const stablePause=this.modalKind==='pause-dialog'&&this.modal.classList.contains('open')&&!this.dialogue&&!this.training&&!this.customMap&&!this.done&&
                !G.HonroReinforcementCamera?.active(scene)&&!scene.storyFrame&&!scene.storyTween&&!scene.storyFrozen&&!scene.goalFocus&&!scene.editorView&&
                !(scene.focusUntil>now)&&!(scene.speakerUntil>now)&&dt===0&&effectDt===0&&paused&&
                G.HonroAuthoredFarArt?.ready(e.b.honroStage,e.b.honroPreviewFar,e.b)&&document.fonts?.status==='loaded'&&!scene.ctx.isContextLost?.();
            const paint=()=>{
                const shown=scene.render(e,dt,this.selected,this.power,this.charging,effectDt,paused);
                const shot=this.spatialCharge,u=e.active;
                if(shown?.charging&&shot?.engine===e&&shot.actor===u?.id&&shot.skill===shown.skill?.id&&!paused){
                    // A release between frames uses the same input as the guide and HUD on screen.
                    Object.assign(shot,{angle:shown.angle,elevation:shown.elevation,
                        displayAngle:this.displayAngle(u),power:shown.power,presentedLaunch:shown.presentedLaunch,rendered:true});
                }
            };
            if(!stablePause){scene._pausedBattleFrame=null;return paint();}
            if(!scene._pauseContextListener){scene._pauseContextListener=true;for(const name of ['contextlost','contextrestored'])canvas.addEventListener(name,()=>{scene._pausedBattleFrame=null;});}
            const key=()=>{const r=canvas.getBoundingClientRect(),hud=$('battle-bottom')?.getBoundingClientRect(),mini=$('minimap')?.getBoundingClientRect();return [r.left,r.top,r.width,r.height,canvas.width,canvas.height,devicePixelRatio,innerWidth,innerHeight,hud?.top,mini?.left,mini?.top,mini?.bottom,scene.x,scene.y,scene.scale,scene.manual,scene.time,scene.walkTime,scene.hoverUnitId,scene.inspectUnitId,JSON.stringify(scene.missionTargets),
                e.b.active,e.b.phase,e.b.sceneVersion,scene._worldCacheKey(e.b,r.width),G.HonroVisualStyle?.key(),scene.viewOptions?.debugTerrainOutline,this.selected,this.power,this.charging].join('|');};
            const signature=key(),old=scene._pausedBattleFrame;
            if(old?.engine===e&&old.battle===e.b&&old.modal===this.modal.firstElementChild&&old.key===signature&&old.stable)return;
            paint();
            // Give normal raster/feedback preparation two matching paints before
            // retaining the existing canvas. No extra image/canvas is allocated.
            const next=key();scene._pausedBattleFrame={engine:e,battle:e.b,modal:this.modal.firstElementChild,key:next,stable:old?.engine===e&&old.battle===e.b&&old.modal===this.modal.firstElementChild&&old.key===signature&&signature===next};
        }
        hudSkillPower(u,skillId){
            if(!this.engine.usesHybridAim)return undefined;
            const shot=this.charging&&this.spatialCharge;
            return shot?.rendered&&shot.actor===u.id&&shot.skill===skillId?shot.power:0;
        }
        updateSkillButtons(u,ids){
            const root=$('combat-skills'),e=this.engine,ready=this.canInput();
            ids=Array.from({length:4},(_,i)=>ids[i]);
            const states=ids.map((id,i)=>{const s=S[id];if(!s)return [id];
                const allowed=this.canPickSkill(u,s,ready);
                const power=this.hudSkillPower(u,id);
                const cost=Math.round(e.manaCost(s,u,power)*10)/10;
                return [id,s.name,s.color,e.cooldownLeft(u,id),cost,allowed,!e.canAfford(s,u,power),id===this.selected,allowed?'':e.monsterSkillReason(s,u),allowed?String(i+1):''];
            });
            const signature=JSON.stringify(states);if(root._skillSignature===signature&&root.children.length===4)return;root._skillSignature=signature;
            const unused=new Set(root.children);
            ids.forEach((id,i)=>{const s=S[id],key=s?.id||'empty-'+i;let button=[...root.children].find(n=>n.dataset.skillKey===key);
                if(!button){button=document.createElement('button');button.dataset.skillKey=key;button.className='skill-button';if(s)button.innerHTML='<span class="key"></span><span class="mana-cost"></span>'+this.sig(id)+'<span class="skill-name"></span>';else button.textContent='—';}
                unused.delete(button);if(root.children[i]!==button)root.insertBefore(button,root.children[i]||null);
                if(!s){button.className='skill-button empty';button.disabled=true;return;}
                const [,,,r,cost,allowed,poor,selected,restriction]=states[i];
                button.classList.toggle('selected',selected);button.classList.toggle('unaffordable',!!(poor||r));
                const attr=(name,value)=>{if(button.getAttribute(name)!==value)button.setAttribute(name,value);};
                attr('data-action','combat-skill');attr('data-skill',id);attr('aria-label',s.name);attr('aria-pressed',String(selected));
                if(button.disabled===allowed)button.disabled=!allowed;
                const reason=!allowed?restriction||(u.meleeFollow==='ready'?'파진연격 · 검술만 가능':''):r?'재사용 대기 '+r+'회':poor?'기력 부족':'';
                attr('data-reason',reason);
                attr('data-limited',!allowed?'blocked':r?'cooldown':poor?'focus':'');
                attr('data-tooltip',[s.name,cost?'기력 '+Number(cost.toFixed(1)):'',reason].filter(Boolean).join(' · '));
                if(button.style.getPropertyValue('--skill')!==s.color)button.style.setProperty('--skill',s.color);
                for(const [selector,value] of [['.key',states[i][9]],['.mana-cost',String(r?r+'회':Number(cost.toFixed(1))||'')],['.skill-name',s.name]]){const node=button.querySelector(selector);if(node.textContent!==value)node.textContent=value;}
            });for(const button of unused)button.remove();
        }
        updateHUD(force = false) {
            const active=this.engine?.active;
            if(active){const remembered=this.selectedByUnit[active.id];if(remembered&&G.HonroStakeCrossing.skills(this.engine.b,active).includes(remembered))this.selected=remembered;if(!this.selectedByUnit[active.id])this.selectedByUnit[active.id]=this.selected||active.loadout.find(id=>!S[id]?.passive);}
            if (!this.engine || this.screen !== 'battle') return;
            const e=this.engine,b=e.b;this.root.querySelector('.battle')?.classList.toggle('noncombat-walk',e.noncombatWalk());const u=(e.active?.side===0&&!e.active.summoned?e.active:null)||b.units.find(v=>v.side===0&&!v.summoned&&!v.dead)||b.units[0];
            if(!u)return;
            const combatSkills=this.combatSkills(u);
            const id=combatSkills.includes(this.selected)?this.selected:u.loadout.find(id=>!S[id]?.passive);if(!this.charging)this.selected=id||this.selected;
            if(u.meleeFollow==='ready'&&!e.skillAllowed(S[this.selected],u))this.selected='S00';

            const players=b.units.filter(v=>v.side===0&&!v.summoned),sig=players.map(v=>[v.id,Math.round(v.hp),Math.round(v.focus),v.acted,v.dead].join(':')).join('|')+'|'+u.id+'|'+this.selected+'|'+b.round+'|'+u.meleeFollow+'|'+u.jucheonReady+'|'+u.harmony;
            if(force||sig!==this.hudSig){
                this.hudSig=sig;
                const heroSig=players.map(v=>[v.id,v.cls].join(':')).join('|');if(this.heroSig!==heroSig||!$('hero-switches').children.length){this.heroSig=heroSig;$('hero-switches').innerHTML=players.map(v=>`<button class="ally-chip player-chip ${v.id===b.active?'active':''} ${v.acted||v.dead?'acted':''}" data-action="select-hero" data-id="${v.id}" aria-label="${H.hero[v.cls].name}${v.dead?' · 전투불능':''} · 선택">${this.portrait(v.cls)}<span><strong>${H.hero[v.cls].name}</strong><small>${Math.round(Math.max(0,v.hp)/v.maxHp*100)}%</small></span></button>`).join('');
                this.drawPortraits($('hero-switches'));}
                for(const chip of $('hero-switches').children){
                    const ally=e.unit(chip.dataset.id);
                    chip.classList.toggle('active',ally.id===b.active);
                    chip.classList.toggle('acted',!!(ally.acted||ally.dead));
                }
            }
            this.updateSkillButtons(u,combatSkills);
            setStyle($('hp-fill'),'width',(Math.max(0,u.hp)/u.maxHp*100)+'%');setText($('hp-label'),Math.round(Math.max(0,u.hp))+' / '+u.maxHp);
            setStyle($('mp-fill'),'width',(u.focus/u.maxFocus*100)+'%');setText($('mp-label'),Math.round(u.focus)+' / '+u.maxFocus);
            const moveFill=$('move-fill'),debt=!!u.stanceMoveDebt?.active;
            moveFill?.parentElement?.classList.toggle('stance-move-debt',debt);
            setStyle(moveFill,'width',(u.maxMove>0?clamp(u.moveLeft/(u.search?e.movementCapacity(u):u.maxMove)*100,0,100):0)+'%');const movePoints=this.engine.b.honroTopview?G.HonroTopview.movePoints:Math.round;setText($('move-label'),movePoints(Math.max(0,u.moveLeft))+' / '+movePoints(u.search?e.movementCapacity(u):u.maxMove)+(debt?' · −25%':'')+(u.search?' · 수색':''));moveFill?.parentElement?.classList.toggle('search-move',!!u.search);
            const allies=b.units.filter(v=>v.honroAlly&&!v.dead),alSig=allies.map(v=>v.id+':'+Math.round(v.hp)+':'+Math.round(v.maxHp)).join('|');
            const allyRoot=$('allied-roster');if(allyRoot._allySignature!==alSig){allyRoot._allySignature=alSig;allyRoot.innerHTML=allies.map(v=>`<span class="allied-chip" data-tooltip="${v.name} · 동맹"><i></i><span>${v.name}</span><b style="--ally-hp:${Math.max(0,v.hp)/v.maxHp*100}%"></b><small>${Math.round(Math.max(0,v.hp))}</small></span>`).join('');}
            if(!this.ui1?.hud&&$('read-aim'))setText($('read-aim'),`${Math.round(this.displayAngle(u))}° · ${Math.round(this.power*100)}%`);
            const turnLabel=e.noncombatWalk()?'이동 · 대화':b.phase==='summon'?'소환 행동':G.HonroStory.turnLabel(b);setText($('turn-text'),e.noncombatWalk()?turnLabel:b.round+'턴'+(turnLabel?' · '+turnLabel:''));{const side=e.noncombatWalk()?'walk':b.phase==='ally'||b.phase==='summon'?'support':b.side===0?'ally':'enemy',el=$('turn-text');if(el&&el.dataset.side!==side)el.dataset.side=side;}
            if(G.HonroTopview?.windDial)G.HonroTopview.windDial(this,u);
            else {
            const wind=Math.max(-30,Math.min(30,b.wind)),fraction=Math.abs(wind)/30*50;
            setStyle($('wind-left'),'width',(wind<0?fraction:0)+'%');setStyle($('wind-right'),'width',(wind>0?fraction:0)+'%');setText($('wind-value'),`바람 ${Math.abs(Math.round(b.wind))}`);$('joystick').querySelector('.wind-gauge').setAttribute('aria-valuenow',String(b.wind));
            }
            const fire=$('fire');
            if(fire){
                const blocked=!this.flightAction()&&!this.chargeReady();
                if(fire.disabled!==blocked)fire.disabled=blocked;
                if(!this.ui1?.hud)setStyle(fire,'--power',Math.round(this.power*100)+'%');
                this.updateChargeDisplay();
                const available=this.canInput(),jump=$('jump'),defend=document.querySelector('[data-action=defend]');
                const disable=(node,value)=>{if(node.disabled!==value)node.disabled=value;};
                if(jump)disable(jump,!this.canJump());
                const stick=$('joystick');
                if(stick)setStyle(stick,'opacity',available?'1':'.4');
                if(defend){
                    disable(defend,!this.canDefend());
                    const finishing=!!(u.search||u.retreat),label=finishing?'차례 마치기':'방어하며 기력 회복 후 턴 종료';
                    if(defend.getAttribute('aria-label')!==label){
                        defend.setAttribute('aria-label',label);
                        defend.dataset.tooltip=finishing?'이번 차례를 마칩니다. 수색·이탈보 중에는 방어 효과가 없습니다.':'방어하며 기력을 회복하고 행동을 마칩니다.';
                    }
                    setText(defend.querySelector('span'),finishing?'종료':'수비');
                }
                const searchButton=document.querySelector('[data-action=search]');
                if(searchButton){
                    const reason=u.search?'':e.searchReason(u),pressed=String(!!u.search);
                    disable(searchButton,!!(u.search||reason||!available));
                    if(searchButton.getAttribute('aria-pressed')!==pressed)searchButton.setAttribute('aria-pressed',pressed);
                    const tip=u.search?'수색 중 · 이번 차례는 이동·도약·상호작용만 가능합니다.':reason&&available?'수색 불가 · '+reason:'이번 차례 공격·기예·소모품을 포기하고 이동력 1.6배로 이동합니다. 선택 후에는 되돌릴 수 없습니다.';
                    if(searchButton.dataset.tooltip!==tip)searchButton.dataset.tooltip=tip;
                }
                if(stick&&e.noncombatWalk()){setText($('move-left'),'이동');const mode=$('joystick').querySelector('.stick-mode');if(mode)setText(mode,'이동');$('joystick').setAttribute('aria-label','이동');}
            }
            const candidates=G.HonroTopview?.hasQuestPlan?.(b)?G.HonroInteractions.candidates(this):undefined;
            G.HonroObjectives.refresh(this,candidates);
            G.HonroInteractions?.refresh(this,candidates);
            G.HonroCombatStatus.refresh(this,u);G.HonroCombatStatus.passives(this,u);
            if(b.honroTopview&&G.HonroTopview){G.HonroTopview.minimap(this);return;}
            // RC12: minimap draws the exact authored polygon geometry at the world aspect ratio.
            if(!this.minimapVisible)return;
            const mc=$('minimap'),ratio=b.width/b.height,mobile=innerWidth<620,maxW=mobile?118:152,maxH=innerHeight<550?86:(mobile?108:132);let cssW,cssH;
            if(ratio>=1){cssW=maxW;cssH=maxW/ratio;}else{cssH=maxH;cssW=maxH*ratio;}
            setStyle(mc,'width',Math.round(cssW)+'px','important');setStyle(mc,'height',Math.round(cssH)+'px','important');setStyle(mc,'aspect-ratio',String(b.width)+' / '+String(b.height));const mw=mc.clientWidth||cssW,mh=mc.clientHeight||cssH,dpr=2;
            if(mc.width!==Math.round(mw*dpr)||mc.height!==Math.round(mh*dpr)){mc.width=Math.round(mw*dpr);mc.height=Math.round(mh*dpr);}
            const ctx=mc.getContext('2d'),cave=!!b.honroCaveEnvelope;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,mw,mh);ctx.fillStyle=cave?'#08090b':'#091b25d8';ctx.fillRect(0,0,mw,mh);
            const sx=mw/b.width,sy=mh/b.height;ctx.fillStyle=cave?'#4a4b50':'#435e58';
            for(const t of b.terrain){if(t.broken||t.mat==='barrel'||t.mat==='support')continue;const pts=t.vertices?.length?t.vertices:[{x:t.x,y:t.y},{x:t.x+t.w,y:t.y+(t.slope||0)},{x:t.x+t.w,y:t.y+t.h},{x:t.x,y:t.y+t.h}];ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x*sx,p.y*sy):ctx.moveTo(p.x*sx,p.y*sy));ctx.closePath();ctx.fill();}
            for(const v of b.units)if(!v.dead&&!v.eaterCapturedBy&&(!G.HonroAct2||G.HonroAct2.visible(b,v))){const side=this.engine.allegiance(v),player=side===0&&!v.summoned&&!v.enthrall&&!v.honroAlly&&v.side===0,ally=side===0||side===2,col=G.HonroNarrativeRevision?.bodyBound(b,v)?'#dac08d':player?'#66cf8a':ally?'#e2bd5d':'#e15d57',rad=v.boss?3.8:v.elite?3.1:player?2.5:1.7;ctx.save();if(v.elite||v.boss){ctx.shadowColor=col;ctx.shadowBlur=v.boss?8:5;}ctx.fillStyle=col;ctx.beginPath();ctx.arc(v.x*sx,(v.y-v.h*.45)*sy,rad,0,Math.PI*2);ctx.fill();ctx.restore();}
            G.HonroObjectives.minimap(this,ctx,sx,sy);
            if(this.scene){const rect=$('battlecanvas').getBoundingClientRect(),viewW=rect.width/this.scene.scale,viewH=rect.height/this.scene.scale,x=(this.scene.x-viewW/2)*sx,y=(this.scene.y-viewH/2)*sy,w=viewW*sx,h=viewH*sy;ctx.strokeStyle='#ead39acc';ctx.lineWidth=1;ctx.strokeRect(x,y,Math.max(5,w),Math.max(5,h));}
        }
        refreshFullscreen() {
            const label=this.modal.querySelector('[data-fullscreen-label]');
            if(!label)return;
            const active=!!document.fullscreenElement,button=label.closest('button');
            const available=active||!!(document.fullscreenEnabled&&document.documentElement.requestFullscreen);
            button.disabled=!available;
            button.setAttribute('aria-pressed',String(active));
            label.textContent=active?'나가기':available?'켜기':'지원 안 됨';
        }
        async fullscreen() { const status=this.modal.querySelector('[data-fullscreen-status]');try {
            if (!document.fullscreenElement) {
                if(!document.documentElement.requestFullscreen)throw Error('unsupported');
                await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
            } else await G.HonroFullscreenInput.exit();
            if(status)status.textContent='';
            await this.applyOrientation();
        } catch { if(status)status.textContent='이 브라우저에서는 전체화면 전환이 제한됩니다.';else this.notify('이 브라우저에서는 전체화면 전환이 제한됩니다.'); }
            this.refreshFullscreen();
        }
        async applyOrientation() { let pref = this.profile.settings.orientation; try {
            if (pref === 'auto')
                screen.orientation?.unlock?.();
            else
                await screen.orientation?.lock?.(pref);
        }
        catch { /* Unsupported orientation lock must not block gameplay or cover the settings. */ } }
        updateAudio(){
            // The battlefield owns its theme until we actually leave it, including
            // outro/result screens and ESC. Combat phase is not a navigation state.
            const b=this.engine?.b,inBattle=this.screen==='battle'&&!!b;
            const session=inBattle?(this.training?(this.trainingMusicSession||b.session):b.session):undefined;
            const stage=Number(b?.honroStage||this.stageId),story=b?.honroState;
            const binding=story?.sodanBinding,flags=story?.flags;
            const event=stage===10
                ? story?.sodanCoop||binding?.remaining===0||(binding?.phase&&binding.phase!=='bound')
                // The pass has its own theme from the stag's entry until its pack is down;
                // the lamps and the river are looked at under the road's opening song again.
                : stage===1 ? !!b?.units&&!!story?.reinforcementEvents?.ridge?.some(id=>b.units.some(u=>u.id===id&&!u.dead&&u.hp>0))
                : stage===58&&flags?.localBossManifested&&!(flags.localDaedosaDefeated&&b.honroDaedosa?.nodeDead);
            const tavernOpening=this.tavernOpeningMusic===true&&this.screen==='rest';
            if(inBattle||this.screen!=='rest')this.tavernOpeningMusic=false;
            this.audio?.update(inBattle||tavernOpening?'battle':'main',document.hidden||!!G.HonroAct3Void?.blocked(this),session,
                tavernOpening?1:stage,!!event);
            this.updateMusicLabel();
        }
        updateMusicLabel(cinematicAudio){
            const label=this.musicLabel||(this.musicLabel=$('bgm-now-playing')),music=this.audio?.music;
            if(!label)return;
            // Report the audible stream, including the old track while the next one loads.
            const streams=cinematicAudio?[cinematicAudio]:music?.enabled&&!music.paused&&music.volume>0?[music.current,music.outgoing]:[];
            const audio=streams.find(a=>a&&!a.paused&&!a.ended&&!a.muted&&!a.error&&a.readyState>=2&&a.volume>0);
            if(!audio){if(!label.hidden)label.hidden=true;return;}
            const source=audio.currentSrc||audio.src;
            if(source!==this.musicLabelSource){
                label.textContent='배경음 - '+G.HonroMusicTitles.titleFor(source);
                this.musicLabelSource=source;
                // In battle the credit sits over the HUD; show it briefly on each new track.
                label.classList.add('fresh');clearTimeout(this.musicLabelTimer);
                this.musicLabelTimer=setTimeout(()=>label.classList.remove('fresh'),5000);
            }
            if(label.hidden)label.hidden=false;
        }
        bind() {
            document.addEventListener('fullscreenchange',()=>this.refreshFullscreen());
            document.addEventListener('input',e=>{const k=e.target.dataset?.setting;const hud=k==='desktopHud'||k==='touchHud';if(hud)G.HonroTopview.applyHudScale(this,k,+e.target.value);if(hud||k==='volume'||k==='musicVolume'){const output=this.modal.querySelector(`[data-volume-for="${k}"]`);if(output)output.textContent=Math.round(Number(e.target.value)*100)+'%';}});
            window.addEventListener('resize',()=>{if(this.screen==='rest')G.HonroRestJourney?.layoutRest();});
            document.addEventListener('visibilitychange',()=>{this.reportClock=null;if(document.hidden)this.cancelInput();this.updateAudio();});
            window.addEventListener('pagehide',()=>{this.cancelInput();});
            // Game text is UI, not a document. Cancel selection, dragging and long-press menus throughout the app.
            for(const type of ['selectstart','dragstart','contextmenu'])document.addEventListener(type,e=>{if(e.target?.closest?.('#app,#modal'))e.preventDefault();},{capture:true,passive:false});
            document.addEventListener('selectionchange',()=>{const selection=window.getSelection();if(selection&&!selection.isCollapsed&&(this.root.contains(selection.anchorNode)||this.modal.contains(selection.anchorNode)))selection.removeAllRanges();});
            // Touch/pen activate media on release, not pointerdown. Keep mouse startup
            // early and retry on click for keyboard/assistive and older touch paths.
            const wakeAudio=()=>{this.audio?.configure(this.profile.settings);void this.audio?.wake?.(true);void G.HonroMukjongAudio?.warm(this);};
            document.addEventListener('pointerdown', e => {if(e.pointerType==='mouse')wakeAudio();}, {capture:true});
            document.addEventListener('pointerup', e => {if(e.pointerType!=='mouse')wakeAudio();}, {capture:true});
            document.addEventListener('touchend', wakeAudio, {capture:true,passive:true});
            document.addEventListener('click', wakeAudio, {capture:true});
            document.addEventListener('keydown', e => { if(G.HonroTopview?.titleInputLocked?.(this)){if(e.code!=='Tab')e.preventDefault();return;} if(G.HonroMaintenance?.key(this,e)||G.HonroEquipmentUI.key(this,e))return;if(this.modal.querySelector('.training-dialog'))return; if(G.HonroAct3Void?.key(this,e))return; void this.audio?.wake?.(true); if(this.dialogue){G.HonroStory.key(this,e);return;} if(this.screen==='title'&&!this.modal.classList.contains('open')&&(e.code==='ArrowDown'||e.code==='ArrowUp')){const buttons=[...this.root.querySelectorAll('.title-actions button:not([disabled])')],index=buttons.indexOf(document.activeElement);if(buttons.length){e.preventDefault();const next=index<0?(e.code==='ArrowDown'?0:buttons.length-1):(index+(e.code==='ArrowDown'?1:-1)+buttons.length)%buttons.length;buttons[next].focus({preventScroll:true});}return;} if (this.screen !== 'battle'&&!this.modal.classList.contains('open'))
                return; if (e.code === 'Escape') {
                e.preventDefault();
                if(this.scene?.inspectUnitId){G.HonroUnitInfo.close(this);return;}
                this.modal.classList.contains('open') ? this.dismissModal() : this.pause();
                return;
            } if(this.modal.classList.contains('open')){
                // Let focused dialog controls receive Space/Enter and scrolling
                // keys. Only wrap Tab at the dialog edges; do not run combat.
                if(e.code==='Tab'){
                    const items=[...this.modal.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')].filter(node=>!node.hidden&&node.getClientRects().length),i=items.indexOf(document.activeElement);
                    if(items.length&&(i<0||e.shiftKey&&i===0||!e.shiftKey&&i===items.length-1)){e.preventDefault();items[e.shiftKey?items.length-1:0].focus({preventScroll:true});}
                }
                return;
            } if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.target.isContentEditable||e.isComposing)return;
            if(e.altKey||e.metaKey)return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyE', 'ControlLeft', 'ControlRight', 'Space', 'Tab'].includes(e.code))e.preventDefault();
            if (this.dialogue) {
                if (e.code === 'Space' && !e.repeat)
                    this.nextDialogue();
                return;
            }
            if(e.code==='KeyG'&&G.HonroTopview?.recallQuest&&!e.ctrlKey&&!e.shiftKey){
                e.preventDefault();
                if(!e.repeat)G.HonroTopview.recallQuest(this);
                return;
            }
            if(e.code==='KeyR'&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey&&!e.isComposing){
                e.preventDefault();
                if(!e.repeat&&this.canInput())this.search();
                return;
            }
            if(e.code==='KeyF'){
                if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target.isContentEditable)return;
                e.preventDefault();
                if(!e.repeat)this.defend();
                return;
            }
            if(e.code==='KeyE'&&G.HonroInteractions?.key(this,e))return; this.keys.add(e.code); if (!e.repeat && e.code === 'Space')
                {if(!e.ctrlKey&&!e.altKey&&!e.metaKey)this.beginSpaceAction();} if (!e.repeat && e.code === 'Tab') {
                const next=this.nextHero();
                if(next)this.selectHero(next.id);
            } if (/^Digit[1-4]$/.test(e.code)) {
                const u=this.engine.active;
                if(u&&!e.repeat&&!e.ctrlKey)this.pickSkill(this.combatSkills(u)[+e.code.slice(-1)-1]);
            } });
            document.addEventListener('keyup', e => { this.keys.delete(e.code); if (e.code === 'Space' && this.firePointer == null)
                this.endSpaceAction(); });
            document.addEventListener('visibilitychange', () => { this.cancelInput(); if (document.hidden && this.engine && !this.done && !this.dialogue && !this.endingGallery?.debug) {
                this.pause();
            } });
            window.addEventListener('blur', () => { this.cancelInput(); });
            document.addEventListener('click', e => { if(G.HonroTopview?.titleInputLocked?.(this))return;G.HonroEquipmentUI.outside(this,e);if(e.target===this.modal)return; let el = e.target.closest('[data-action]'); if (!el || el.disabled)
                return; if(this.dialogue&&!['dialogue-prev','dialogue-next','dialogue-skip'].includes(el.dataset.action))return; const a = el.dataset.action, id = el.dataset.id, sk = el.dataset.skill; if(e.isTrusted&&((e.detail>0&&performance.now()<(this.journeyInputAfter||0))||(e.detail>1&&['journey-book','journey-travel','journey-enter','journey-replay','rest','confirm-journey-launch'].includes(a))))return; if(G.HonroPlayerTurnOrder?.handle(this,el,e))return;if(G.HonroMaintenance?.handle(this,el)||G.HonroEquipmentUI.handle(this,el))return; switch (a) {
                case 'title':
                    this.showTitle();
                    break;

                case 'rest':
                    this.commitTitleRoute('rest',()=>G.HonroRestJourney.requestRest(this));
                    break;
                case 'title-resume-choice':
                    if(this.screen==='title')G.HonroMenuUI.shell(this,'이어하기',
                        '<button class="menu-row" data-action="rest">휴식터에서 이어가기</button><button class="menu-row" data-action="continue">바로 전투 재개</button>',{kind:'title-resume'});
                    break;
                case 'debug-opening':
                    if(!this.debugMode||this.screen!=='title')break;
                    if(this.profile.honroBattle)this.open('<h2>1장 처음부터</h2><p>저장된 디버그 전투 진행을 종료하고 1장 오프닝부터 시작합니다.</p><button class="primary" data-action="debug-opening-confirm">오프닝 시작</button>','debug-opening');
                    else this.commitTitleRoute('debug-opening',()=>G.HonroRestJourney.debugOpening(this));
                    break;
                case 'debug-opening-confirm':
                    if(this.modalKind==='debug-opening')this.commitTitleRoute('debug-opening',()=>G.HonroRestJourney.debugOpening(this));
                    break;
                case 'act-ending-replay':
                    G.HonroActEndings?.replay(this,Number(id));
                    break;
                case 'debug-act-ending-preview':
                    G.HonroActEndings?.previewDebug(this,Number(id));
                    break;
                case 'debug-journal-ending-preview':
                    G.HonroActEndings?.previewJournal(this,Number(id));
                    break;
                case 'journey-book':
                    G.HonroRestJourney.showBook(this);
                    break;
                case 'journey-select':
                    G.HonroRestJourney.selectBook(this,id);
                    break;
                case 'journey-act':
                    if(G.HonroRestJourney.actOpen(this.profile,+id,this.debugMode))G.HonroRestJourney.showBook(this,null,null,+id);
                    break;
                case 'journey-travel':
                    G.HonroRestJourney.travel(this,id);
                    break;
                case 'rest-departure':
                    G.HonroRestJourney.openDeparture(this);
                    break;
                case 'rest-talk':
                    G.HonroRestJourney.talk(this,el.dataset.class);
                    break;
                case 'journey-enter':
                    G.HonroRestJourney.requestLaunch(this,+id,'next');
                    break;
                case 'journey-replay':
                    G.HonroRestJourney.requestLaunch(this,+id,'replay');
                    break;
                case 'confirm-journey-launch':
                    G.HonroRestJourney.confirmLaunch(this);
                    break;
                case 'cancel-journey-launch':
                    {const returnMenu=this.pendingJourneyLaunch?.returnMenu;this.pendingJourneyLaunch=null;if(returnMenu==='pause')this.pause();else this.close();}
                    break;
                case 'clear-report':
                    G.HonroClearReportUI.open(this,id);
                    break;
                case 'result-continue':
                    this.resultContinue();
                    break;
                case 'map':
                    this.showMap();
                    break;
                case 'continue':
                    this.commitTitleRoute('continue',()=>this.continue());
                    break;
                case 'camp':
                    this.showCamp();
                    break;
                case 'practice-return':
                    G.HonroRestJourney.returnFromPractice(this);
                    break;
                case 'practice-skill':
                    if(this.screen==='camp'&&sk===this.detailSkill)this.startTraining(S[sk].cls,sk);
                    break;
                case 'training':
                    this.startTraining();
                    break;
                case 'launch':
                    this.launch();
                    break;
                case 'hero':
                    this.showCamp(el.dataset.class);
                    break;
                case 'branch':
                    this.branch = +id;
                    this.showCamp();
                    break;
                case 'talent':
                    this.talent(sk);
                    break;
                case 'rank-plus':
                    this.changeRank(sk, 1, false);
                    break;
                case 'rank-minus':
                    this.changeRank(sk, -1, false);
                    break;
                case 'invest-stat':
                case 'refund-stat': {
                    const scroll=$('armory')?.scrollTop||0;
                    if(C.investStat(this.profile.heroes[this.cls],this.cls,a==='invest-stat'?1:-1)){
                        this.saveCampAllocation();this.showCamp(this.cls);if($('armory'))$('armory').scrollTop=scroll;
                    }
                    break;
                }
                case 'train':
                case 'rank-plus-detail':
                    this.changeRank(sk, 1, true);
                    break;
                case 'rank-minus-detail':
                    this.changeRank(sk, -1, true);
                    break;
                case 'autotrain':
                    C.autoTrain(this.profile.heroes[this.cls], this.cls);
                    C.sanitizeLoadout(this.profile, this.cls);
                    this.saveCampAllocation();
                    this.showCamp();
                    break;
                case 'reset-talents':
                    C.resetTalents(this.profile.heroes[this.cls], this.cls);
                    C.sanitizeLoadout(this.profile, this.cls);
                    this.saveCampAllocation();
                    this.showCamp();
                    break;
                case 'slot':
                    this.equipReturn=null;this.chooseSlot(+el.dataset.slot);
                    break;
                case 'slot-choose':
                case 'equip-select-skill':
                    this.chooseSlot(+(el.dataset.slot??this.slotIndex),sk);
                    break;
                case 'equip':
                    this.equip(sk);
                    break;
                case 'equip-select-slot':
                    this.equip(sk,+el.dataset.slot);
                    break;
                case 'equip-apply':
                    if(this.canEquip(sk)){this.equipIncoming=sk;this.equipConfirm(+el.dataset.slot);}
                    break;
                case 'equip-confirm':
                    this.equipConfirm(+el.dataset.slot);
                    break;
                case 'unequip-slot':
                    this.unequip(+el.dataset.slot);
                    break;
                case 'unequip-skill':
                    this.unequip(this.profile.loadouts[this.cls].indexOf(sk));
                    break;
                case 'close':
                    if(this.modalKind==='settings-dialog'||this.modalKind==='settings-help'){G.HonroMenuUI.closeSettings(this);break;}
                    if(this.modalKind==='pause-retry'){this.pause();break;}
                    if(this.modalKind==='menu-confirm'){G.HonroMenuUI.cancel(this);break;}
                    this.dismissModal();
                    break;
                case 'view-hold-zone':
                    this.close();G.HonroAct2Art.focusHold(this);break;
                case 'quest-select':
                    G.HonroTopview?.selectQuest(this.engine.b,el.dataset.id);
                    this.updateHUD(true);
                    this.battleHelp(this.modalKind==='settings-help');
                    break;
                case 'quest-recall':this.close();G.HonroTopview?.recallQuest?.(this);break;
                case 'battle-help':
                    this.battleHelp();
                    break;
                case 'void-skip':
                    G.HonroAct3Void?.skip(this);
                    break;
                case 'void-leave':
                    G.HonroAct3Void?.abort(this);this.showTitle();
                    break;
                case 'pause':
                    this.pause();
                    break;
                case 'defend':
                    this.defend();
                    break;
                case 'search':
                    this.search();
                    break;
                case 'wait':
                    this.close();
                    this.defend();
                    break;
                case 'stake-retry':
                    G.HonroStakeCrossing.retry(this,'출발 상태로 다시 준비합니다.');break;
                case 'retry':
                    this.retry();
                    break;
                case 'retry-lamp':this.retryFromLamp();break;
                case 'route-continue':
                    this.routeContinue();
                    break;
                case 'result-map':
                    this.engine = null;
                    this.profile.honroBattle = null;
                    this.showMap();
                    break;
                case 'journal':
                    this.journal();
                    break;
                case 'settings-page':this.settings(id);break;
                case 'settings-back':G.HonroMenuUI.back(this);break;
                case 'settings-help':this.battleHelp(true);break;
                case 'settings-control-reset':
                    for(const key of ['aimTurnScale','chargeRateScale'])this.setViewPreference(key,1);
                    this.settings('controls');break;
                case 'retry-menu':G.HonroMenuUI.retry(this);break;
                case 'retry-confirm':G.HonroMenuUI.confirm(this,id);break;
                case 'menu-cancel':G.HonroMenuUI.cancel(this);break;
                case 'menu-confirm': {
                    const {type,from}=this.menuConfirmation??{};this.menuConfirmation=null;
                    if(type==='import'){this.settings('records');$('file-import').click();}
                    else if(type==='newgame'){
                        const fromTitle=type==='newgame'&&from==='title'&&this.screen==='title';
                        const commit=()=>{
                            const result=this.profileStore.newJourney();
                            if(this.replaceProfile(result)){if(fromTitle)G.HonroRestJourney.requestRest(this);}
                            else this.settings('records');
                        };
                        if(fromTitle)this.commitTitleRoute('new',commit);else commit();
                    }
                    else if(type==='segment')G.HonroStakeCrossing.retry(this,'출발 상태로 다시 준비합니다.');
                    else if(type==='battle')this.retry();
                    break;
                }
                case 'settings':
                    this.settings();
                    break;
                case 'sound-test':
                    this.audio?.configure(this.profile.settings); this.audio?.wake?.(); this.audio?.play('boom');
                    break;
                case 'fullscreen':
                    this.fullscreen();
                    break;
                case 'export':
                    this.export();
                    break;
                case 'import':
                    if(this.debugMode)break;
                    G.HonroMenuUI.confirm(this,'import');
                    break;
                case 'import-map':
                    $('map-import').click();
                    break;
                case 'newgame':
                    if(this.debugMode)break;
                    G.HonroMenuUI.confirm(this,'newgame',el.closest('.title-actions')?'title':undefined);
                    break;
                case 'confirm-newgame':
                    // Legacy action must still pass through the visible confirmation.
                    if(!this.debugMode)G.HonroMenuUI.confirm(this,'newgame');
                    break;
                case 'select-hero':
                    G.HonroUnitInfo.close(this);
                    this.selectHero(id);
                    break;
                case 'inspect-hero':
                    this.cancelInput();
                    G.HonroUnitInfo.show(this,this.engine?.unit(id));
                    break;
                case 'combat-skill':
                    this.pickSkill(sk);
                    break;
                case 'training-info':
                    this.talent(this.selected);
                    break;
                case 'training-reset':
                    this.launch(1, true, this.trainingSkill);
                    break;
                case 'dialogue-prev':
                    G.HonroStory.previous(this);
                    break;
                case 'dialogue-next':
                    this.nextDialogue();
                    break;
                case 'dialogue-skip':
                    G.HonroStory.finish(this);
                    break;

                case 'tuning': {
                    const detail={
                        archer:['화살 속도','빠른 화살','느린 화살'],
                        mage:['기초 술법 범위와 위력','넓은 범위','높은 위력'],
                        knight:['방패와 돌격','방패 보강','돌격 위력']
                    }[this.cls];
                    if(!detail)break;
                    const [title,low,high]=detail,value=this.profile.tuning[this.cls]??.5;
                    this.open(`<h2>${title}</h2><p>다음 전투의 ${H.hero[this.cls].name}에게 적용됩니다.</p><div class="tuning-spectrum"><label for="tune">${low}</label><input type="range" min="0" max="1" step="0.05" id="tune" value="${value}" aria-label="${title}"><span>${high}</span></div><div class="actions"><button data-action="close">닫기</button></div>`,'tuning-dialog');
                    break;
                }
            } });
            document.addEventListener('change', async (e) => { let el = e.target; if(el.dataset.debugLevel){this.setDebugLevel(el.dataset.debugLevel,el.value);} else if(el.id==='tune'){this.profile.tuning[this.cls]=+el.value;this.persist();} else if (el.dataset.setting) {
                let k = el.dataset.setting, v = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value;
                if(k==='debugMode'){this.setDebugMode(v);return;}
                if(k==='minimapVisible'){this.setMinimapVisible(v);return;}
                if(k==='debugTerrainOutline'){this.setDebugTerrainOutline(v);return;}
                if(['debugWorldHitboxes','debugWorldCollision','debugWorldImpact'].includes(k)){this.setDebugDisplay(k,v);return;}
                if(Object.hasOwn(G.HonroProfileStore.controlRanges,k)){
                    const value=G.HonroProfileStore.controlScale(k,v);
                    const output=this.modal.querySelector(`[data-volume-for="${k}"]`);
                    if(output)output.textContent=Math.round(value*100)+'%';
                    if(k==='desktopHud'||k==='touchHud'){
                        G.HonroTopview.applyHudScale(this,k,value);
                        // Persist just this preference on the last committed player turn.
                        if(this.checkpoint&&!this.customMap&&!this.practiceProfile){
                            this.profile.settings[k]=this.checkpoint.settings[k]=value;
                            this.writeProfile(this.checkpoint);return;
                        }
                    }
                    this.setViewPreference(k,value);return;
                }
                if (k === 'speed' || k === 'playerSpeed')
                    v = +v;
                this.profile.settings[k] = v;
                this.audio?.configure(this.profile.settings);
                if ((k === 'sound'||k === 'music') && v)
                    this.audio?.wake?.();
                if (k === 'difficulty' && this.engine && C.setDifficulty)
                    C.setDifficulty(this.engine.b, v);
                if (k === 'orientation')
                    this.applyOrientation();
                const output=this.modal.querySelector(`[data-volume-for="${k}"]`);if(output)output.textContent=Math.round(v*100)+'%';
                this.persist();
            }
            else if (el.id === 'file-import' && el.files[0]) {
                try {
                    if(this.debugMode)throw Error('디버그 모드를 끈 뒤 기록을 가져오세요.');
                    const request=++this.profileImportSequence,text=await el.files[0].text();
                    if(request!==this.profileImportSequence||this.debugMode)return;
                    const result=this.profileStore.importText(text);
                    if(this.replaceProfile(result)&&result.saved)this.notify('기록을 불러왔어.');
                }
                catch (err) {
                    this.notify(this.debugMode?'디버그 모드를 끈 뒤 기록을 가져오세요.':'기록 파일을 읽지 못했습니다. 현재 기록은 유지됩니다.');
                }
                el.value = '';
            } });
        }
        selectHero(id) { const candidate=this.engine?.unit(id);if(candidate?.acted&&!candidate.dead){const status=G.HonroCombatStatus.effects(this.engine.b,candidate).join(' / ');this.notify(candidate.name+' · '+(candidate.stunnedRound===this.engine.b.round?status:'행동 완료 · '+(status||'다음 아군 턴에 행동할 수 있습니다')));return;} if (this.canInput() && this.engine.select(id)) {
            this.cancelInput();
            const u = this.engine.active;
            this.selected = G.HonroStakeCrossing.skills(this.engine.b,u).includes(this.selectedByUnit[u.id]) ? this.selectedByUnit[u.id] : u.loadout.find(id => !S[id].passive); this.selectedByUnit[u.id]=this.selected;
            this.power = u.lastPower || .58;
            G.HonroAttackCamera?.resume(this.scene);
            this.updateHUD(true);
        } }
        equipConfirm(i) {const id=this.equipIncoming;if(!Number.isInteger(i)||i<1||i>3||!this.canEquip(id))return;const l=this.profile.loadouts[this.cls],j=l.indexOf(id),old=l[i];if(j===i)return;l[i]=id;if(j>0)l[j]=old||'';C.sanitizeLoadout(this.profile,this.cls);const saved=this.saveCampAllocation();if(this.profile.loadouts[this.cls][i]===id)this.audio?.skills?.ui?.(saved===false?'warning':'equip');const context=this.equipReturn;this.equipReturn=null;this.showCamp();if(context)this.restoreTalent(context);}
        nextDialogue(){G.HonroStory.next(this);}
        export(){
            const profile=this.debugMode?this.normalProfile:this.checkpoint??this.profile;
            this.downloadProfile(G.HonroProfileStore.encode(profile));
        }
        frame(now) {
            if(G.HonroTopview?.suspendFrame?.(this))return;
            this.updateAudio();
            if(this.endingGallery?.debug){this.prev=now;requestAnimationFrame(t=>this.frame(t));return;}
            try {
                const dt = Math.min(.06, Math.max(0, (now - this.prev) / 1000));
                this.prev = now;
            this.engine?.observeEnemyDecisionWall?.(now, this.screen==='battle' && !!this.scene && !document.hidden &&
                !this.modal.classList.contains('open') && !this.dialogue && !this.scene.storyFrozen && !this.done &&
                !G.HonroStory.turnPaused(this,now) && !G.HonroAct3Void?.blocked(this));G.HonroClearReport.time(this,now);
                if(G.HonroAct3Void?.blocked(this)){this.acc=0;G.HonroAct3Void.frame(this,dt);requestAnimationFrame(t=>this.frame(t));return;}
                if(G.HonroSodanWithdrawal.frame(this,dt)){requestAnimationFrame(t=>this.frame(t));return;}
                G.HonroStory.tick(this,now);
                G.HonroMukjongAudio?.update(this);
                G.HonroMukjongPitchDialogue?.tick(this);
                G.HonroRestJourney?.frame(this,dt);G.HonroEquipmentUI.tick(this);
                if (this.engine && this.scene && this.screen === 'battle') {
                    const e = this.engine;let simulated=0;
                    // A launch owns this frame's single submission. Present
                    // the initial projectile before even a point-blank hit,
                    // then run the ordinary fixed steps on the same clock.
                    const launch=this.scene.pendingLaunch;
                    const launching=launch&&launch===this.scene.artilleryAttack&&launch.shot===e.b.shot&&!document.hidden;
                    if(launching){
                        this.scene.pendingLaunch=null;
                        this.renderBattleFrame(e,0,0,false);
                    }
                    if(!this.modal.classList.contains('open')&&!this.dialogue&&['aim','enemy','ally','summon'].includes(e.b.phase))G.HonroStory.turn(this);
                    if (!document.hidden && !this.modal.classList.contains('open') && !this.dialogue && !this.scene.storyFrozen && !G.HonroStory.turnPaused(this,now) && !this.done) {
                        if (e.canAct()) {
                            if (this.charging)
                                {this.power = this.chargePower(now);this.audio?.skills?.updateCharge(this.engine.active,this.selected,(now-this.chargeAt)/1000,this.canInput(),e.usesHybridAim?this.power:undefined);}
                        }
                        G.HonroTopview?.frameAim3d?.(this,dt);
                        this.acc += dt * this.playbackSpeed();
                        const step=e.simulationStep??C.STEP;
                        const catchUp=Math.round((32*C.STEP)/step);
                        e.planningBudget(4);
                        try{
                        for (let k = 0; k < catchUp && this.acc >= step; k++) {
                            e.tick(step);
                            simulated+=step;
                            if(!this.dialogue&&!G.HonroAct3Void?.blocked(this))this.missionTick(step);
                            this.acc -= step;
                            if(!G.HonroAct3Void?.blocked(this)&&['aim','enemy','ally','summon'].includes(e.b.phase))G.HonroStory.turn(this);
                            if (G.HonroAct3Void?.blocked(this)||this.dialogue||G.HonroStory.turnPaused(this)||['won', 'lost'].includes(e.b.phase)){this.acc=0;break;}
                        }
                        }finally{e.planningBudget();}
                        if (['won', 'lost'].includes(e.b.phase) && !this.training&&!this.dialogue)
                            this.outcome();
                    }
                    else
                        this.acc = 0;
                    if(!document.hidden&&this.engine===e)this.openPlayerTurn();
                    const frozen=this.dialogue||G.HonroStory.turnPaused(this,now)||this.modal.classList.contains('open');
                    this.scene.viewOptions??={};this.scene.viewOptions.debugTerrainOutline=!!this.debugMode&&this.profile.settings.debugTerrainOutline===true;
                    if(this.scene.world3d){
                        const showWorldDiagnostics=this.debugMode||this.practiceProfile;
                        this.scene.viewOptions.debugWorldHitboxes=!!showWorldDiagnostics&&this.profile.settings.debugWorldHitboxes===true;
                        this.scene.viewOptions.debugWorldCollision=!!showWorldDiagnostics&&this.profile.settings.debugWorldCollision===true;
                        this.scene.viewOptions.debugWorldImpact=!!showWorldDiagnostics&&this.profile.settings.debugWorldImpact===true;
                    }
                    // A pause keeps the last submitted HPX fraction on this tick.
                    // Only the terminal battle view spends the remainder.
                    this.scene.motionAlpha=this.done?1:Math.min(1,this.acc/(e.simulationStep??C.STEP));
                    // Behind the result panel the finished battle only idles. Hold its last
                    // frame while CPU assets for the next rest are prepared.
                    if(this.done&&this.modal.classList.contains('open')&&G.HonroTopview?.restPrewarming?.(this)){requestAnimationFrame(t=>this.frame(t));return;}
                    if(!launching)this.renderBattleFrame(e,this.dialogue||this.modal.classList.contains('open')?0:dt,frozen?0:this.charging?dt:simulated,!!frozen||!!this.done);
                    G.HonroUnitInfo.tick(this);
                    this.uiAge += dt;
                    if (this.uiAge > .11) {
                        this.updateHUD();
                        this.uiAge = 0;
                    }else if(this.charging||!this.ui1?.desktop)this.updateChargeDisplay();
                }
            }
            catch (err) {
                this.lastError = String(err.stack || err);
                console.error(err);
                if (!this.crashShown) {
                    this.crashShown = true;
                    this.notify('진행을 멈췄어. 오류 기록과 함께 새로고침해줘.');
                }
            }
            requestAnimationFrame(t => this.frame(t));
        }
    }
    G.HonroTopview?.configure(App);
    const app=new App(),loader=G.HonroCampaignLoader,target=loader?.destination(app.profile);
    const finish=()=>{app.showTitle();G.HonroApp=app;requestAnimationFrame(t=>app.frame(t));if(!G.HonroTopview)loader?.prewarmNext(target);};
    // Only non-topview clients require an eagerly loaded first stage.
    G.HONRO_APP_READY=!G.HonroTopview&&loader&&!loader.has(target)?loader.ensureStage(target).then(finish):Promise.resolve(finish());
    G.HONRO_TOOLS = { makeWorld, fresh, content: H, core: C };
})(globalThis);
