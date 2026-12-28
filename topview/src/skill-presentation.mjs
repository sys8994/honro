// The camp and both 3D field entry points use the same skill text.
export function prepareSkillPresentation(G,product){
  const skills=G.HONRO_CORE.SKILLS;
  for(const [id,desc] of Object.entries({
    A11:'앞사람을 넘어 곡사한다. 엄폐물이나 조준한 거리에서 떨어진다. 오래 날수록 위력이 커진다.',
    A13:'열린 사선에서 가까운 적을 추적한다. 비행 시간이 길수록 피해가 커진다.',
    M02:'빙호는 엄폐물에 부딪히면 튕기고, 남은 비행 시간이 끝나면 터진다. 비행 중 다시 눌러 일찍 터뜨릴 수 있다. 얼음 파편이 적을 둔화시킨다.',
    M11:'반탄파는 중력을 따라 날아 지형에 반사한 뒤 지나온 곡선과 자신에게 돌아오는 직선을 함께 때린다.',
    M12:'발사점과 반사점에 찍힌 기운을 삼각형으로 잇는다. 탁 트인 곳에서는 조준한 끝에 짧은 삼각진을 맺는다.',
    A15:'화살 한 발이 비행 도중 일곱 갈래로 나뉘어, 열린 사선에 있는 적들을 나눠 쫓는다.',
    M05:'착탄 0.35초 뒤, 타격 범위의 적 머리 위로 천뢰가 떨어진다.',
    S04:'조준한 거리로 뛰어든다. 비행 중 다시 누르면 급강하한다. 도약 최고점과 착지점의 높이 차가 클수록 착지 피해가 커진다.',
    S13:'적을 뛰어넘어 착지한 자리에서 벤다. 이어서 평참이나 검술을 한 번 쓸 수 있다.',
    O03:'지형이나 캐릭터, 또는 조준한 거리에서 원혼비가 갈라져 주변을 내리친다.'
  }))skills[id].desc=desc;
  skills.A14.desc=skills.A14.desc.replace('수평거리','비행 거리');
  for(const s of Object.values(skills))if(s.cls==='archer'&&G.HONRO_CORE.PLAYER_RANGE_TUNING[s.id]){
    const factor=G.HONRO_CORE.precisionFactor(s);if(factor>1)s.desc+=` 목표 원 안에 직접 명중하면 피해가 ${factor}배가 된다.`;
  }
  const spatialDropDescription=skills.A11.desc.replace('엄폐물이나 조준한 거리에서 떨어진다.', '실제 지형에 닿으면 착점 주위를 때린다.');
  const CWave=G.HONRO_CORE.waveArcDimensions;
  const skillPresentation={
    A15:{name:skills.A15.name,desc:'화살은 실제 정점에서 일곱 갈래로 벌어집니다. 잠시 퍼진 뒤 열린 사선의 표적을 쫓으며, 같은 적에 최대 네 발이 맞습니다.',
      rows:()=>[['분열','중앙 1발 · 둘레 6발'],['분열 반각','45°'],['같은 적','최대 4발 · 100 / 70 / 50 / 35%']]},
    S12:{name:skills.S12.name,desc:'각 검기가 탄도의 진행축 둘레를 공전합니다. 지형에 닿은 검기는 사라지며, 각 검기는 적 하나를 최대 두 번 벱니다.',
      rows:r=>[['공전 검기',G.HONRO_CORE.ORBIT_BLADES[r-1]+'개'],['검기별 대상 명중','최대 2회'],['예고','중심 궤적 하나']]},
    O16:{name:skills.O16.name,desc:'혼령들이 공중으로 흩어진 뒤 대표 혼령의 실제 귀결점에 모입니다. 각각의 경로와 귀결점에 피해를 줍니다.',
      rows:r=>[['혼령 수',(10+Math.floor(r/2))+'기'],['발산 높이','고도각 20~90°'],['귀결','대표 혼령의 한 접촉점']]},
    A09:{name:'월벽시',desc:'고각으로 쏩니다. 화살이 처음 닿은 캐릭터를 직접 때리며, 지형에 닿으면 멈춥니다. 실제 낙차가 클수록 피해가 커집니다.',
      rows:()=>[['발사 고도각','기본 60° · −60~80°'],['발사 속력','6~17 m/s'],['맞히는 방식','첫 접촉 · 단일 대상']]},
    M03:{name:'원호파',desc:'충돌 방향을 중심으로 얇은 구면 파동이 펼쳐집니다. 접촉한 대상과 파동 외곽에 닿는 적을 때립니다.',
      rows:r=>[['수평 전체 각도',CWave(r).span+'°'],['수직 전체 각도',Math.round(35+20*(r-1)/7)+'°'],['파면 두께',(CWave(r).thickness/112.5).toFixed(2)+' m']]},
    M05:{name:'천뢰호',desc:'착탄 0.35초 뒤 착탄점부터 15m 위까지 범위 안의 적 머리 위에 각각 천뢰가 내립니다. 위쪽 지형도 천뢰를 막지 못합니다.',
      rows:()=>[['대기','0.35초'],['유효 높이','착탄점부터 15 m'],['낙뢰','범위 안 적마다 1회']]},
    M11:{name:'반탄파',desc:'고도각과 중력에 따라 날며 캐릭터를 통과합니다. 지형에 한 번 반사하면 실제 곡선 궤적과 담허에게 돌아오는 직선이 동시에 적을 때립니다.',
      rows:r=>[['최대 비행 거리','2~18 m'],['반사','기본 1회'],['기선 전체 폭',(.30+.20*(r-1)/7).toFixed(2)+' m'],['중첩','왕로와 귀로 각각 1회']]},
    M12:{name:'사면파',desc:'정점을 지나 세 갈래로 갈라집니다. 세 갈래가 모두 지형에 닿으면 공중 분열점과 착점이 이루는 사면체의 모서리와 면이 적을 때립니다.',
      rows:r=>[['발사 고도각','기본 45° · −30~55°'],['모서리',((.35+.20*(r-1)/7)*G.HONRO_CORE.FULL3D_AREA_SCALE).toFixed(2)+' m · 피해 100%'],['면',((.20+.15*(r-1)/7)*G.HONRO_CORE.FULL3D_AREA_SCALE).toFixed(2)+' m · 피해 45%'],['중복','대상당 가장 강한 피해 1회']]},
    M14:{name:'동심파',desc:'몸 주위의 정해진 반경에서 구면 띠를 일으킵니다. 반경은 축세로 조절하며, 띠 안쪽은 안전합니다.',
      rows:r=>[['반경','1.6~8 m'],['수직 각도','±15°'],['전체 두께',(G.HONRO_CORE.ringThickness(r)/112.5).toFixed(2)+' m'],['최소 위력','28%']]},
    M15:{name:'팔괘파',desc:'투사체가 적이나 지형에 닿으면 착탄점 위로 기벽이 솟습니다. 팔각형의 외곽과 여덟 기선, 중심 기둥에 닿아야 피해를 받습니다.',
      rows:r=>[['기벽 높이','5 m'],['외곽 반경',(G.HONRO_CORE.baguaRadius(r)/112.5).toFixed(2)+' m'],['기벽 중첩','최대 3선'],['중심 기둥','추가 피해']]},
    S05:{name:'회신참',desc:'한 바퀴 회전하며 검이 닿는 높이의 적을 한 번씩 벱니다. 축세로 사거리와 피해가 증가합니다.',
      rows:()=>[['기본 반경',(G.HONRO_CORE.SKILLS.S05.radius*G.HONRO_CORE.FULL3D_MELEE_AREA_SCALE*173/144/112.5).toFixed(2)+' m'],['전체 각도','360°'],['명중','검날 높이 · 대상당 1회']]}
  };
  product.maintenanceSkillPresentation=skillPresentation;
  return function presentFieldSkills(){
    skills.A11.desc=spatialDropDescription;
    product.skillPresentation=skillPresentation;
    for(const [id,row] of Object.entries(skillPresentation))Object.assign(skills[id],{name:row.name,desc:row.desc});
  };
}
