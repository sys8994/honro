(function (G) {
    const hero = { archer: { name: '설오', job: '궁수', color: '#b7c393', branch: ['절명', '곡사', '강궁', '궁도'], line: G.HONRO_NARRATIVE_CATALOGUE?.heroIntroductions?.archer||'' }, mage: { name: '담허', job: '도사', color: '#86bab6', branch: ['호리병술', '파문술', '진법', '도법'], line: G.HONRO_NARRATIVE_CATALOGUE?.heroIntroductions?.mage||'' }, knight: { name: '휘겸', job: '무사', color: '#b9b6ab', branch: ['검술', '돌격', '검기', '무예'], line: G.HONRO_NARRATIVE_CATALOGUE?.heroIntroductions?.knight||'' }, occultist: { name: '소단', job: '영매', color: '#ba9abf', branch: ['혼행', '주박', '초혼', '영매술'], line: G.HONRO_NARRATIVE_CATALOGUE?.heroIntroductions?.occultist||'' } };
    const stages = (G.HONRO_STAGE_CONTRACTS||[]).slice(0,10).map(st=>G.HonroNarrativeCatalogue.stage(st));
    const hubs=[{id:'camp',name:'불씨터',x:1290,y:1080},{id:'training',name:'허공터',x:760,y:1080}];
    G.HONRO_CONTENT={title:'혼로',version:'1.0.0-rc.20',hero,stages,hubs,act:'첫째 막 · 연목의 매듭'};
})(globalThis);
