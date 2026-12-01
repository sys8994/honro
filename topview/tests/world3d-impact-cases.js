() => {

const impactCases={
  rankExecute:{skill:'A99',cast:[5,28.5,0,.76,.6],targets:[[16.7,28.5]],focus:[13.5,28.5,0],startAt:50,stills:[['execute',0]],linger:53},
  rankDrop:{skill:'A11',cast:[8,28.5,0,.56,.8],targets:[],focus:[12.7,28.5,0],startAt:113,stills:[['drop',0]],linger:58},
  rankSeek:{skill:'A15',cast:[5,27.5,0,.68,.9],targets:[[14,28],[15,27.0],[16,28.3]],focus:[13.1,27.9,0],startAt:195,stills:[['seek',0]],linger:73},
  rankPhase:{skill:'O02',cast:[8,28.5,0,.93,.8],targets:[],focus:[13.7,28.5,0],startAt:66,stills:[['phase',0]],linger:56},
  rankCharm:{skill:'O06',cast:[8,28.5,0,.53,.9],targets:[[14.3,28.5]],focus:[12,28.5,0],startAt:27,stills:[['charm',0]],linger:59},
  rankLantern:{skill:'O12',cast:[5,28.5,0,.46,.9],targets:[],focus:[11.7,28.5,0],startAt:119,stills:[['lantern',0]],linger:56},
  rankBasicSpirit:{skill:'O01',cast:[5,28.5,0,.94,.9],targets:[],focus:[13.7,28.5,0],startAt:68,stills:[['basic-spirit',0]],linger:52},
  rankHitMix:{skill:'M05',cast:[5,28.5,0,.48,.9],targets:[[13.5,29.6,'hound'],[15,29.1,'boar'],[14,28.1,'ghost'],[13.5,27.6,'crow']],focus:[13.7,28.8,0],anchor:'lightningBolt',stills:[['hit-mix',13]],linger:89},
  plainModel:{skill:'A01',cast:[8,28.5,0,.47,.3],targets:[[14,28.5]],focus:[10.6,28.5,0],stills:[['plain-model',-19]],linger:48},
  heavyModel:{skill:'A05',cast:[8,28.5,0,.44,.7],targets:[[14,28.5]],focus:[10.6,28.5,0],stills:[['heavy-model',-18]],linger:51},
  arcModel:{skill:'A11',cast:[8,28.5,0,.44,.8],targets:[[14,28.5]],focus:[11.1,28.5,0],stills:[['arc-model',-67]],linger:58},
  gourdModel:{skill:'M06',cast:[8,28.5,0,.48,.9],targets:[],focus:[10.2,28.5,0],stills:[['gourd-model',-106]],linger:65},
  stakeModel:{skill:'M07',cast:[8,28.5,0,.39,1.3],targets:[],focus:[11.9,28.5,0],stills:[['stake-flight',-82],['stake-installed',38]],linger:67},
  ground:{skill:'M06',cast:[5,28.5,0,.48,.9],targets:[[13.9,29.3]],focus:[11.7,28.5,0],stills:[['ground-flash',4],['ground-core',12],['ground-expansion',21],['ground-smoke',69]],linger:140},
  wall:{skill:'M06',cast:[12,26,0,.46,.6],targets:[],focus:[15.9,25.8,0],stills:[['wall',19]],linger:75},
  air:{skill:'M13',cast:[5,28.5,0,.57,1],targets:[],focus:[13.4,28.5,0],stills:[['air',58]],linger:110},
  ice:{skill:'M02',cast:[3.45,28.5,0,.53,.7],targets:[[13.65,29.1]],focus:[12.75,28.5,0],stills:[['ice-bounce',9],['ice-burst',41],['ice-mist',72]],linger:108},
  bolt:{skill:'M04',cast:[5,28.5,0,.48,.7],targets:[[13.8,29.5],[12.2,29.8],[14.8,28.9]],focus:[13,28.9,0],stills:[['lightning-link',7]],linger:62},
  skySingle:{skill:'M05',cast:[5,28.5,0,.48,.8],targets:[[13.5,29.6]],cappedPopulation:2,focus:[12.4,28.7,0],stills:[['sky-single',56]],linger:136},
  skyThree:{skill:'M05',cast:[5,28.5,0,.48,.8],targets:[[13.5,29.6],[15,29.1],[14,28.1]],cappedPopulation:4,focus:[13.5,28.7,0],stills:[['sky-stagger',45],['sky-three',57]],linger:148},
  skyCrowd:{skill:'M05',cast:[5,28.5,0,.48,.8],targets:[[12.4,27.2],[13.1,27.45],[14.1,27.5],[12.1,28.2],[13.8,28.1],[14.6,28.5],[12.2,29.3],[13.0,29.7],[14.1,29.3]],focus:[13.5,28.7,0],stills:[['sky-crowd',55]],linger:153},
  sky:{skill:'M05',cast:[5,28.5,0,.48,.8],targets:[[13.5,29.6],[15,29.1],[14,28.1],[12,30.4],[16.5,30.4]],focus:[13.5,28.7,0],stills:[['sky-landing',5],['sky-strike',50],['sky-middle',76],['sky-late',118]],linger:151},
  burst:{skill:'M13',cast:[5,28.5,0,.57,1],targets:[[14,29.8],[14.7,29.4]],focus:[13.4,28.5,0],stills:[['chain-burst',69]],linger:185},
  spirit:{skill:'O01',cast:[7,28.5,0,.94,.9],targets:[[17,28.5,'hound',.15]],focus:[16.3,28.6,0],stills:[['spirit-flight',-11],['spirit-release',19]],linger:110},
  ricochet:{skill:'M11',cast:[8,17,110,1,.8],targets:[],focus:[11.0,16.5,0],cameraZoom:1.13,anchor:'worldSkillShape',stills:[['ricochet',12]],linger:65},
  tetra:{skill:'M12',cast:[5,27.7,0,.66,1.6],targets:[],focus:[16,27.4,0],cameraZoom:1.06,anchor:'worldSkillShape',stills:[['tetra-partial',-24],['tetra',8]],linger:63},
  bagua:{skill:'M15',cast:[5,27.2,0,.50,.8],targets:[],focus:[13.5,27.8,0],cameraZoom:1.07,anchor:'worldSkillShape',stills:[['bagua',11]],linger:68},
  arcWave:{skill:'M03',cast:[8,28,0,.63,.8],targets:[[14,28]],focus:[13.3,28,0],anchor:'worldSkillShape',stills:[['arc-wave',11]],linger:68},
  ringWave:{skill:'M14',cast:[11,28,0,.64,.8],targets:[],focus:[11,28,0],anchor:'worldSkillShape',stills:[['ring-wave',11]],linger:68},
  spin:{skill:'S05',cast:[10,28.5,0,.74,.5],targets:[[8.85,28.5],[11.3,28.8],[10.3,27.1]],focus:[10.3,28.5,0],anchor:'worldSkillShape',stills:[['spin-edge',4],['spin',11],['spin-fade',34]],linger:62},
  wideSword:{skill:'S03',cast:[8,28.5,0,.64,.5],targets:[[9.6,28.5]],focus:[9.3,28.5,0],anchor:'swordCut',stills:[['wide-sword-cut',3],['wide-sword',10],['wide-sword-fade',29]],linger:60},
  combo:{skill:'S07',cast:[8,28.5,0,.70,.5],rank:6,targets:[[9.5,28.5]],focus:[9.3,28.5,0],anchor:'swordCut',stills:[['combo-early',9],['combo-later',27]],linger:65},
  crescent:{skill:'S09',cast:[8,28.5,0,.64,.34],targets:[[13.7,28.5]],focus:[12.5,28.5,0],stills:[['crescent',-11]],linger:62},
  orbit:{skill:'S12',cast:[8,28.5,0,.74,.40],targets:[[13.7,28.5]],focus:[12.5,28.5,0],startAt:49,stills:[['orbit',-6]],linger:64},
  lodged:{skill:'A01',cast:[8,28.5,0,.47,.3],targets:[[14,28.5]],passives:{AP05:4},focus:[12.5,28.5,0],stills:[['lodged',15]],linger:52},
  qi:{skill:'M01',cast:[5,28.5,0,.51,.7],targets:[[12,28.5]],focus:[11.7,28.5,0],stills:[['qi-impact',14]],linger:55},
  convergence:{skill:'O16',cast:[8,23,0,.70,2.10],targets:[],rank:8,focus:[11.4,23,0],startAt:267,stills:[['convergence',-23]],linger:52},
  arrow:{skill:'A01',cast:[8,28.5,0,.47,.3],targets:[[14,28.5]],focus:[12.5,28.5,0],stills:[['arrow-hit',7]],linger:52},
  melee:{skill:'S00',cast:[8,28.5,0,.57,.4],targets:[[9.5,28.5]],focus:[9.3,28.5,0],stills:[['sword-hit',6]],linger:45},
  spread:{skill:'A15',cast:[5,28.5,0,.62,.9],targets:[],focus:[11.3,28.6,0],stills:[['spread-flight',-19]],linger:50},
  iron:{skill:'A08',cast:[8,28.5,0,.52,.5],targets:[[15,28.7]],focus:[14,28.8,0],stills:[['iron-fragments',27]],linger:114},
  sword:{skill:'S04',cast:[8,28.5,0,.44,.7],targets:[[10.8,28.7]],focus:[9.6,28.5,0],stills:[['sword-landing',12]],linger:65},
  stake:{skill:'M07',cast:[8,28.5,0,.39,1.3],targets:[],focus:[14.6,28.5,0],stills:[['stake-ground',11]],linger:55}
};
window.stageImpact=(key,population,rotate,zoom,rank)=>{
  const plan=impactCases[key];
  const bounds=vfxStage(plan.skill,{...plan,rank:rank??plan.rank,population:plan.cappedPopulation??population,rotate,zoom,manualIce:key==='ice',watch:true});
  if(plan.focus)vfxTrial.aimAt({x:plan.focus[0],y:plan.focus[1],z:plan.focus[2]},plan.cameraZoom??zoom);
  return {...bounds,...plan};
};
window.impactReceipt=()=>({shot:vfxTrial.receipt(),fx:vfxTrial.impactEvents,hits:vfxTrial.contactDetails});


}
