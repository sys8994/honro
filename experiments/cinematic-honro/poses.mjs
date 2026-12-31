// 자세 사전. 몸 좌표: [왼쪽, 위, 앞].
const S={
  // 실을 가만히 쥔 저녁
  tend:{hips:[0,-.02,0],bow:.10,head:{pitch:.18,yaw:-.12},handL:[.13,1.03,.27],handR:[-.10,1.10,.30],poleL:[.6,-.6,-.2],poleR:[-.6,-.6,-.2],fingersL:[-.7,.25,.65],fingersR:[.7,.2,.65],palmL:[-.4,-.2,-.6],palmR:[.4,-.2,-.6],gripL:.35,gripR:.35,face:{mood:'warm'}},
  // 무언가 이상하다: 어깨가 서고 숨이 멎는다
  sense:{hips:[0,.0,-.03],bow:-.03,head:{pitch:-.04,yaw:.1},shrugL:.10,shrugR:.10,handL:[.12,1.08,.24],handR:[-.12,1.13,.26],poleL:[.6,-.6,-.2],poleR:[-.6,-.6,-.2],fingersL:[-.7,.3,.6],fingersR:[.7,.3,.6],gripL:.6,gripR:.6,breath:.2,face:{mood:'alert'}},
  // 실이 손을 잡아챈다
  yank:{hips:[0,-.16,.20],bow:.42,head:{pitch:-.35},footL:[.13,.34,.1],footR:[-.14,-.32,-.3],heelR:.07,handL:[.10,1.05,.62],handR:[-.08,.98,.66],poleL:[.5,-.8,0],poleR:[-.5,-.8,0],gripL:.8,gripR:.8,shake:.5,face:{mood:'fear'}},
  // 방울을 땅에 꽂고 두 팔을 연다
  gather:{hips:[0,-.30,-.02],bow:.55,head:{pitch:-.15},footL:[.17,.26,.25],footR:[-.17,-.22,-.35],heelR:.05,handL:[.10,.62,.34],handR:[-.12,.60,.36],poleL:[.9,.2,-.4],poleR:[-.9,.2,-.4],fingersL:[-.2,-.9,.3],fingersR:[.2,-.9,.3],gripL:.3,gripR:.3,shake:.2,face:{mood:'strain'}},
  cast:{hips:[0,-.13,.05],bow:-.22,head:{pitch:-.12},footL:[.20,.26,.3],footR:[-.20,-.24,-.4],handL:[.60,1.42,.28],handR:[-.60,1.46,.26],poleL:[.3,-1,-.2],poleR:[-.3,-1,-.2],fingersL:[.55,.6,.55],fingersR:[-.55,.6,.55],palmL:[-.1,-.2,1],palmR:[.1,-.2,1],gripL:-.15,gripR:-.15,shake:.15,face:{mood:'shout'}},
  // 온몸으로 버틴다: 엉덩이는 뒤로, 팔은 앞으로 끌려간다
  hold:{hips:[0,-.24,-.24],bow:.16,head:{pitch:.10,roll:.06},footL:[.16,.38,.15],footR:[-.18,-.06,-.5],handL:[.17,1.02,.46],handR:[-.15,1.10,.42],poleL:[.8,-.6,-.1],poleR:[-.8,-.6,-.1],fingersL:[-.35,.1,.9],fingersR:[.35,.1,.9],gripL:.95,gripR:.95,shrugL:.12,shrugR:.12,shake:.8,face:{mood:'strain'}},
  failing:{hips:[0,-.40,-.02],bow:.52,head:{pitch:.32,roll:-.12},footL:[.18,.34,.1],footR:[-.16,-.44,-.2],heelR:.12,handL:[.12,.92,.62],handR:[-.10,.86,.60],poleL:[.6,-.8,0],poleR:[-.6,-.8,0],gripL:.95,gripR:.95,shake:1,face:{mood:'pain'}},
  knee:{hips:[0,-.50,-.02],bow:.34,head:{pitch:.05},footL:[.16,.24,.1],footR:[-.14,-.48,0],heelR:.13,handL:[.10,.66,.42],handR:[-.10,.72,.40],poleL:[.7,-.7,0],poleR:[-.7,-.7,0],gripL:.8,gripR:.8,shake:.6,face:{mood:'grief'}},
  // 놓는다
  let:{hips:[0,-.05,.02],bow:-.06,head:{pitch:-.10},footL:[.11,.10,.15],footR:[-.12,-.10,-.2],handL:[.30,1.05,.42],handR:[-.30,1.05,.42],poleL:[.5,-.9,-.2],poleR:[-.5,-.9,-.2],fingersL:[.25,.15,.95],fingersR:[-.25,.15,.95],palmL:[0,1,0],palmR:[0,1,0],gripL:-.25,gripR:-.25,shake:.12,face:{mood:'sad'}},
  after:{hips:[.02,-.03,0],bow:.06,head:{pitch:-.18},handL:[.20,.82,.12],handR:[-.10,1.12,.20],poleL:[.6,-.7,-.4],poleR:[-.6,-.7,-.3],fingersR:[.8,.5,.2],palmR:[.2,0,-1],gripL:.2,gripR:.3,face:{mood:'sad'}},
};
const A={
  rest:{face:{mood:'calm'}},
  turn:{hips:[0,-.02,0],twist:.25,head:{yaw:.6,pitch:-.05},face:{mood:'alert'}},
  // 소단 뒤에서 함께 실을 잡는다
  haul:{hips:[0,-.26,-.26],bow:.10,head:{pitch:.05},footL:[.18,.40,.1],footR:[-.2,-.14,-.5],handL:[.14,1.12,.52],handR:[-.12,1.18,.48],poleL:[.8,-.6,0],poleR:[-.8,-.6,0],fingersL:[-.35,.1,.9],fingersR:[.35,.1,.9],gripL:.95,gripR:.95,shake:.7,face:{mood:'strain'}},
  wrap:{hips:[0,-.05,0],bow:.16,head:{pitch:.30},handL:[.12,1.14,.36],handR:[-.10,1.18,.34],poleL:[.7,-.6,0],poleR:[-.7,-.6,0],gripL:.5,gripR:.5,shake:.15,face:{mood:'focus'}},
};
export const POSES={sodan:S,seolo:A,
  damheo:{plant:{base:['Plant',.5]},brace:{base:['Brace',.4]},wave:{base:['WaveCast',.6]},lean:{base:['Plant',.62],hips:[0,-.12,.10],bow:.22,head:{pitch:-.2},shake:.4,face:{mood:'strain'}}},
  hwigyeom:{guard:{base:['Guard',.5]},slash:{base:['Slash',.4]},slash2:{base:['Slash',.6]},brace:{base:['Brace',.5]}}};
