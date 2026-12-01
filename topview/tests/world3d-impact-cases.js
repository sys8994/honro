() => {

const impactCases={
  ground:{skill:'M06',cast:[5,28.5,0,.48,.9],targets:[[13.9,29.3]],focus:[11.7,28.5,0],stills:[['ground-flash',4],['ground-expansion',21],['ground-smoke',69]],linger:140},
  wall:{skill:'M06',cast:[12,26,0,.46,.6],targets:[],focus:[15.9,25.8,0],stills:[['wall',19]],linger:75},
  air:{skill:'M13',cast:[5,28.5,0,.57,1],targets:[],focus:[13.4,28.5,0],stills:[['air',58]],linger:110},
  ice:{skill:'M02',cast:[3.45,28.5,0,.53,.7],targets:[[13.65,29.1]],focus:[12.75,28.5,0],stills:[['ice-bounce',9],['ice-burst',41],['ice-mist',72]],linger:108},
  bolt:{skill:'M04',cast:[5,28.5,0,.48,.7],targets:[[13.8,29.5],[12.2,29.8],[14.8,28.9]],focus:[13,28.9,0],stills:[['lightning-link',7]],linger:62},
  sky:{skill:'M05',cast:[5,28.5,0,.48,.8],targets:[[13.5,29.6],[15,29.1],[14,28.1],[12,30.4],[16.5,30.4]],focus:[13.5,28.7,0],stills:[['sky-landing',5],['sky-strike',50]],linger:98},
  burst:{skill:'M13',cast:[5,28.5,0,.57,1],targets:[[14,29.8],[14.7,29.4]],focus:[13.4,28.5,0],stills:[['chain-burst',69]],linger:185},
  spirit:{skill:'O01',cast:[7,28.5,0,.94,.9],targets:[[17,28.5,'hound',.15]],focus:[16.3,28.6,0],stills:[['spirit-flight',-11],['spirit-release',19]],linger:110},
  qi:{skill:'M01',cast:[5,28.5,0,.51,.7],targets:[[12,28.5]],focus:[11.7,28.5,0],stills:[['qi-impact',14]],linger:55},
  arrow:{skill:'A01',cast:[8,28.5,0,.47,.3],targets:[[14,28.5]],focus:[12.5,28.5,0],stills:[['arrow-hit',7]],linger:52},
  melee:{skill:'S00',cast:[8,28.5,0,.57,.4],targets:[[9.5,28.5]],focus:[9.3,28.5,0],stills:[['sword-hit',6]],linger:45},
  spread:{skill:'A15',cast:[5,28.5,0,.62,.9],targets:[],focus:[11.3,28.6,0],stills:[['spread-flight',-19]],linger:50},
  iron:{skill:'A08',cast:[8,28.5,0,.52,.5],targets:[[15,28.7]],focus:[14,28.8,0],stills:[['iron-fragments',27]],linger:114},
  sword:{skill:'S04',cast:[8,28.5,0,.44,.7],targets:[[10.8,28.7]],focus:[9.6,28.5,0],stills:[['sword-landing',12]],linger:65},
  stake:{skill:'M07',cast:[8,28.5,0,.39,1.3],targets:[],focus:[14.6,28.5,0],stills:[['stake-ground',11]],linger:55}
};
window.stageImpact=(key,population,rotate,zoom)=>{
  const plan=impactCases[key];
  const bounds=vfxStage(plan.skill,{...plan,population,rotate,zoom,manualIce:key==='ice',watch:true});
  if(plan.focus)vfxTrial.aimAt({x:plan.focus[0],y:plan.focus[1],z:plan.focus[2]});
  return {...bounds,...plan};
};
window.impactReceipt=()=>({shot:vfxTrial.receipt(),fx:vfxTrial.impactEvents,hits:vfxTrial.contactDetails});


}
