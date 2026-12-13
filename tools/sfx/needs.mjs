// Review criteria only. Scope, affected IDs, current sound and evidence come
// from the matrix. These work packages never participate in game playback.
export const needs={
  OBS:['P1','연결 검증','일치하는 단발·지속음','사건 연결 검사','등록된 원천','조건을 강제해 발행→해석→재생 또는 비해당 근거 확보. 남은 죽은 규칙 제거'],
  BOW:['P2','설오 개별 동작','활결을 유지하고 궤도·압력 변화 분간','Recipe 변주','bow_release, bow_hit, arrow.air','같은 경지·충전의 인접 기예를 공격 순간 또는 고유 위상에서 구별'],
  AIR:['P1','공중·경로 변화','가벼운 마찰과 방향 변화, 무거운 투척의 회전','발행 연결·기존 가공','arrow.air, split, gourd_throw','실제 방향·속도·분열마다 한 번. 자탄 군집 하나로 제한하고 정지·소멸·재개 때 잔류 0'],
  QI:['P1','담허 파문·진목','지팡이·목침의 타격과 반사 압력, 설치 후 발동','기존 가공·Recipe 분리','qi_launch, qi_hit, qiRebound, stake_trigger','반사·피격·범위 발생이 분리되고 같은 접촉의 몸통 중복 0'],
  JAR:['P1','호리병','도자기 파열 위에 속성별 짧은 흔적','기존 가공·Recipe 변주','ceramic, gourd_throw, fire_hit','M06/M13을 음량 외 특성으로 구별. M13 +4dB와 천뢰 한 번 유지'],
  STEEL:['P1','휘겸 검·돌격·검기','강철 접촉, 공기 가름, 무게 이동','가공·Recipe·이벤트','sword_swing, sword_hit, blade_launch','검격 ordinal과 실제 착지 일치. 검기와 근접 피격을 구별'],
  SPIRIT:['P1','소단 부적·소환·혼','한지 떨림, 공명과 소멸의 구별','기존 가공·필요시 원천','spirit_hit, curse_attach, summon_appear','방울 1회 고정. 상태 시작·해제와 소환 행동을 구별'],
  CHARGE:['P2','충전 정체성','형·기·혼 지지음과 억제된 취소','Recipe 변주','qi_charge, qi_charge_loop','승인 접점·20ms 해제와 방울 보존. 대기 중 중복·음량 누적 0'],
  PASS:['P1','패시브 신호','발동·준비·방어의 짧은 악센트','사건 연결·Recipe','qiRebound, heal, sword_parry, bow_hit','실제 조건 성립·미성립 쌍으로 검사. scope 억제와 중복 모두 0'],
  GEAR:['P2','장비 반응','기본 동작에 얹는 짧은 물성 변화','효과별 사건 확인·변주','actor/skill, heal, ricochet','해당 장비 유무 대조. 수치 보정에는 별도 소리 없음'],
  TARGET:['P1','피격·막힘·관통','공격과 대상의 살·뼈·목재·혼·강철','Recipe·필요시 원천','enemy_hit, bow_hit, arrow_block, sword_parry','같은 공격에 대상 재질 차이, 동일 물성의 진영 교체에 차이 없음. 다중 피격 상한 준수'],
  BODY:['P1','HPX 몸체 접촉','무게·표면별 낙하와 둔한 측면 충돌','사건 연결·변주','body.land, body.wall, body.wood','정지·보정 무음. 두 몸체 한 충돌과 후속 낙하를 구별'],
  STEP:['P2','보행·미끄러짐','젖은 바닥·판재·암반·풀과 체급별 발 디딤','원천 보완·Recipe','step-1~5, step_jump','발 접지와 일치. slip은 별도 마찰로 제한. 순간이동·정지 무음'],
  MOVE:['P2','생물 이동','발굽·발톱·날갯짓·옷과 성긴 부유음','원천·사건 연결','enemy_wing, step-1~5','체급·지상/공중 구별. 거리에 따라 다수 합산 억제'],
  FOE:['P1','적·동맹 공격','준비 경고와 발동의 종별 재질·위험 신호','실제 공격 경로 연결·가공','enemy_impact, enemy_clatter, enemy_wing','공격 전조와 발동/취소를 분간. 비접촉 준비와 실제 타격을 분리'],
  LIFE:['P1','생물 반응·사망','인간·짐승·비행·혼령별 짧은 반응과 소멸','원천·사건 연결','down, spirit_depart, enemy_hit','반응 우선순위와 사망 1회, 시체 덧충돌·소환 해제 중복 0'],
  BED:['P2','지역음·날씨','장별 여백, 시간·날씨 따라 변하는 바탕과 드문 자연음','환경 저작·필요시 원천','canopy, evening, gust, synth:rain','01 경계 유지. 각 장 전환·정지·재개 시 bed 누수와 누락된 정적 0'],
  WATER:['P2','수계·공간','낙수·유속·동굴/외부 원근','환경 저작·가공','river, waterfall','실제 수계 군집 단위로 제한. 시점·경계 통과 연속, 의식창 이중음 0'],
  LOCAL:['P2','국소 환경','불·문·다리의 근접 물성','CTE 환경 저작·원천','fire, wood, step-1~5','표식과 실제 사건 확인. 닫힌 문·땔감·모든 셀 일괄 발음 금지'],
  STORY:['P2','장면·복선','대사 틈의 짧은 사건 또는 승인된 정적','서사 cue 저작','dialogue, sodanBell, branch','최초 진입과 스킵·회고·재개 대조. 대사 가림과 재타종 0'],
  UI:['P2','의미 있는 UI','장착·보상·경고를 한지와 목재로 분리','UI 사건 연결·가공','dialogue, turn, win','실제 성공·거부·재열기 대조. 일반 클릭 무음 및 공간 처리 배제'],
  LEGACY:['P2','구형·동적 호출','유효한 호출만 명시적 사건으로 연결','경로 추적·정리','일반 합성/녹음 bank','실제 호출 조건·대체음·폐기 여부 기록 후 무음/중복 대조'],
  FUTURE:['P3','후속 지역','지역별 정적·재질과 의식','후속 막 편입 시 환경·서사 저작','기존 지역음, 승인 묵종 전용 경로','막별 실재 필드와 사건 확정 후 행 분리. 묵종 억제·duck·대사 회귀 통과']
};
