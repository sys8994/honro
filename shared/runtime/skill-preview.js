(function(G){'use strict';
const C=G.HONRO_CORE;
// Every active has a scenario contract; common shots share the same small fixture.
const scenarios={};const define=(ids,kind,options={})=>ids.split(' ').forEach(id=>scenarios[id]={kind,...options});
define('A01 M01 S09 O01','single');define('A14','distance',{positions:[1500]});define('A99','execution',{positions:[1680],hp:500,maxHp:2400});
define('A02 S11','line',{positions:[720,790,860,930,1000]});define('A06','recovery',{focus:120,maxFocus:400});define('A10','prepare');
define('A11','apex',{positions:[1050]});define('A15','apex',{positions:[820,1000,1190]});define('A13','offset',{positions:[1000],heights:[180]});define('A12','return',{positions:[430]});define('A09','turn-once',{positions:[1080],heights:[0],turnLift:0});
define('A05','push',{positions:[790,875,1010],movable:true});define('A04','spread',{positions:[1050,1050,1050],heights:[80,130,180],flying:[0,1,2],targetHeight:42,targetRadius:18});define('A07','break');define('A03','ground-chain',{positions:[760,840,920]});define('A08','fragments');
define('M06 M13','delayed-burst',{positions:[820,930,1020]});define('M02','bounce-ice');define('M04','lightning',{positions:[760,870,1000]});define('M05','sky');define('M03','arc');define('M11 M12','reflection');define('M14','ring',{positions:[660,80,440]});define('M15','bagua',{positions:[840,920,1000]});
define('M07','trap',{positions:[980],movable:true,enemy:true});define('M08','lure',{positions:[1040],movable:true,enemy:true});define('M10','healing-stake');define('M09','gate');define('M99','prison',{positions:[980],movable:true,enemy:true});
define('S00 S03','melee',{positions:[455,510]});define('S05','turn',{positions:[465,260]});define('S07','combo',{positions:[455,520,585],hp:25});define('S08','counter',{positions:[555],enemy:true});define('S02','life');
define('S01 S04 S13','rush');define('S06','sweep',{positions:[500,560,620]});define('S15','ground-air',{positions:[700,760],heights:[0,80],flying:[1],movable:true});define('S10','pull',{positions:[830],movable:true});define('S14','burst-blade',{positions:[840,865,890]});define('S12','orbit');
define('O02 O04','phase-wall');define('O03','reverse-rain',{positions:[1000,1130,1260]});define('O05','reverse-path',{positions:[840,970]});define('O06','weakness',{positions:[800,970],enemy:true});define('O07','betrayal',{positions:[800,975],enemy:true});define('O08','manifest',{positions:[830,955]});define('O09','enthrall',{positions:[800,1060],enemy:true});define('O10','earthbound',{positions:[840]});define('O11 O12','summon');define('O13','warden');define('O14','eater',{positions:[830,970]});define('O15','echo');define('O16','converge',{positions:[760,790]});
// A passive is shown through its real trigger, with an identical unlearned control.
const passiveScenarios={
 AP01:{cast:'A01',kind:'passive-volley',label:'한 발 뒤 이어지는 후속 사격',metric:'followups'},
 AP02:{cast:'A14',kind:'passive-critical',label:'급소 확률·배율을 높인 정밀 사격',metric:'critical'},
 AP03:{cast:'A01',kind:'passive-retreat',label:'사격을 마친 뒤 이탈보로 후퇴',metric:'retreat',turns:true},
 AP04:{cast:'A14',kind:'passive-trajectory',label:'먼 표적의 거리 보너스 비교',metric:'damage',positions:[1400]},
 AP05:{cast:'A01',kind:'passive-history',label:'다음 내 턴에 같은 적의 살흔을 재현',metric:'damage',sequence:['A01','A01'],turns:true},
 MP01:{cast:'M06',kind:'passive-secondary',label:'폭발 뒤 불꽃 파편의 위력 비교',metric:'damage'},
 MP02:{cast:'M01',kind:'passive-mana',label:'기력 최대량과 턴 회복 비교',metric:'mana',turns:true},
 MP03:{cast:'M06',kind:'passive-refund',label:'적을 빗나간 도술의 기력 환급',metric:'focus',positions:[1600],miss:true},
 MP04:{cast:'M01',kind:'passive-ward',label:'명중 뒤 가까운 동행에게 방호',metric:'shield',ally:true},
 MP05:{cast:'M06',kind:'passive-circulation',label:'기력을 쌓아 주천을 완성하고 다음 도술 강화',metric:'jucheon',sequence:['M06','M06','M06','M06','M06','M06','M06','M06'],turns:true},
 SP01:{cast:'S03',kind:'passive-sword',label:'힘을 모은 검술의 사거리·피해 비교',metric:'damage'},
 SP02:{cast:'S00',kind:'passive-durability',label:'같은 적 공격에 대한 체력·방어 비교',metric:'durability',incoming:true,positions:[660]},
 SP03:{cast:'S00',kind:'passive-mobility',label:'실제 도약 높이·소모 이동력 비교',metric:'jump'},
 SP04:{cast:'S03',kind:'passive-harmony',label:'검술 → 돌격 → 검기 → 합세 강화',metric:'harmony',sequence:['S03','S01','S09','S03'],turns:true,positions:[470,700,920]},
 SP05:{cast:'S00',kind:'passive-last-stand',label:'치명적인 한 발을 불굴로 버티기',metric:'lastStand',incoming:true,positions:[660],lowHealth:true},
 OP01:{cast:'O06',kind:'passive-trap',label:'빗나간 부적을 밟은 적에게 잔부 발동',metric:'trap',positions:[980],movable:true,miss:true,enemy:true},
 OP02:{cast:'O06',kind:'passive-mark-priority',label:'주박한 적을 배회령이 우선 추적',metric:'marked',sequence:['O06','O11'],turns:true,positions:[1000,500],goal:650},
 OP03:{cast:'O13',goal:600,kind:'passive-share',label:'소환령을 부른 뒤 적 공격의 피해 분담',metric:'share',incomingAfter:true,enemy:true,positions:[920]},
 OP04:{cast:'O11',kind:'passive-expiry',label:'턴을 보내 자연 소멸한 소환령의 기력 회수',metric:'expiry',turns:true},
 OP05:{cast:'O10',survivorHp:2400,kind:'passive-remnants',label:'적 셋의 잔혼을 모아 다음 혼행 강화',metric:'remnants',sequence:['O10','O01'],turns:true,positions:[780,810,840,1100],hp:25}
};
function passiveResolved(p){const m=p.metrics;switch(p.passive.metric){case 'followups':return m.followups.size>0;case 'retreat':return m.retreat>100;case 'jucheon':return m.effectBoost>0;case 'harmony':return m.harmony&&m.casts.filter(v=>v.side===0).length>=4;case 'lastStand':return m.lastStand;case 'expiry':return m.expiry>0;case 'remnants':return m.soulBoost;case 'trap':return m.traps>0&&m.curse>0;case 'marked':return m.summons>0&&m.hits.some(v=>String(v.source).startsWith('summon'));case 'share':return m.sharedDamage>0;case 'shield':return m.shield>0;case 'focus':return p.b.phase!=='flight';case 'jump':return m.jump>0&&p.e.grounded(p.hero);case 'mana':return p.b.round>=2;case 'durability':return p.hero.hp<p.initial.hero.hp;default:return m.damage>0;}}
function describe(p){const m=p.metrics,q=p.control,number=x=>Math.round(x*100)/100,compare=(a,b)=>`${number(a)} → ${number(b)}`;
 if(q){const c=q.metrics;switch(p.passive.metric){
 case 'critical':return `치명 확률 ${compare(q.hero.critChance*100,p.hero.critChance*100)}% · 배율 ${compare(q.hero.critMultiplier,p.hero.critMultiplier)}`;
 case 'mana':return `최대 기력 ${compare(q.hero.maxFocus,p.hero.maxFocus)} · 현재 기력 ${compare(q.hero.focus,p.hero.focus)}`;
 case 'durability':return `최대 체력 ${compare(q.hero.maxHp,p.hero.maxHp)} · 남은 체력 ${compare(q.hero.hp,p.hero.hp)}`;
 case 'lastStand':return `미적용 체력 ${number(q.hero.hp)} · 적용 체력 ${number(p.hero.hp)}${m.lastStand?' · 불굴 발동':''}`;
 case 'jump':return `도약 높이 ${compare(c.jump,m.jump)}m · 소비 이동력 ${compare(q.jumpCost||0,p.jumpCost||0)}`;
 case 'focus':return `남은 기력 ${compare(q.hero.focus,p.hero.focus)}`;
 case 'shield':return `부여한 방호 ${compare(c.shield,m.shield)}`;
 case 'followups':return `후속 화살 ${compare(c.followups.size,m.followups.size)}발`;
 case 'retreat':return `사격 후 후퇴 ${compare(c.retreat,m.retreat)}`;
 case 'jucheon':return `소비 기력 누적 ${number(m.jucheon)}${m.jucheonReady?' · 주천 완성':''}${m.effectBoost?' · 강화 도술 발사':''}`;
 case 'harmony':return `${m.harmony?'합세 완성':'검술·돌격·검기를 준비'} · 누적 피해 ${compare(c.damage,m.damage)}`;
 case 'trap':return `잔부 ${m.traps?'생성':'준비'} · 주박 ${m.curse}턴 · 피해 ${compare(c.damage,m.damage)}`;
 case 'expiry':return `소멸 회수 기력 +${number(m.expiryRecovered)} · 다음 초혼 비용 ${m.expiry?Math.round(m.expiry*100)+'% 감소':'대기'}`;
 case 'share':return `남은 체력 ${compare(q.hero.hp,p.hero.hp)} · 소환령 분담 ${number(m.sharedDamage)}`;
 case 'remnants':return `모은 잔혼 ${m.remnants}/3${m.soulBoost?' · 다음 혼행 강화':''} · 피해 ${compare(c.damage,m.damage)}`;
 default:return `누적 피해 ${compare(c.damage,m.damage)}`;}}
 return '';
}
G.HonroSkillPreview={scenarios,passiveScenarios,describe,passiveResolved};
})(globalThis);
