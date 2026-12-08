# 소단 Vita donor V2 — WIP / 미승인

실험용 파일이며 master 인게임 자산을 변경하지 않음. 기존 인게임 GLB(`1f3b72df5047ddfdcdea56ecf59f4dcbeca01c30`)의 얼굴·안구·눈썹 컴포넌트 5개를 삭제하고, VRoid 공식 Vita CC0 샘플에서 실제 얼굴/눈/입/눈썹/두상 뒤편/목·상부 피부를 가져와 맞췄다. 기존 머리카락·댕기·의상·손·리그·52개 애니메이션 채널 유지. 원래 소단 얼굴 정점은 인덱스에서 제거했으며 기존 압축 BIN에는 미사용 원형 데이터가 남아 있다. 외부 텍스처는 Vita 원본. 

**현재 WIP: vita-m9.png(목/후두부 피부 텍스처) 보완 및 neck cap/시각 검수 전에는 배포 금지.** 피부 경계 검사에서 목 하단에 열린 경계와 weld 문제를 발견했다. 자세한 수치는 graft-report.json.

원천: https://github.com/madjin/vrm-samples/blob/e16eb187100149a315ad92c3c9968f1d5baa6c7d/vroid/beta/Vita.vrm (Git blob 1d0e68333e7cee8f3df13b036aa55dc00a63282a), 모델별 공식 CC0 조건 https://vroid.pixiv.help/hc/en-us/articles/360014900113. 원본의 CC0 및 commercial allow 확인. 얼굴을 조립하는 방식으로 실제 메시를 가져왔고 HCE 변형은 적용하지 않았다. 장르·미형 최종 평가는 보류.
