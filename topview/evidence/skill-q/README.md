# SKILL-Q 인게임 검수

연목 Full 3D의 기존 지형과 캐릭터를 사용한 검수용 전투다. 발사·피해·저장·화면은 브라우저의 게임 런타임을 실행해 기록했다. 표적의 배치와 기술 장착을 검사에 맞췄다. 화면은 1180×760 Chromium SwiftShader 캡처다.

| 항목 | 실제 화면 | 확인한 결과 |
|---|---|---|
| 반탄파 | [약 충전 예고](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/M11-weak-aim.jpg) · [강 충전 예고](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/M11-strong-aim.jpg) · [강 충전 발동](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/M11-strong-cast.jpg) | 같은 전장·배치·방위에서 약 충전 2m는 근거리 적에 2회, 강 충전 18m는 근거리·왕로 전용·귀로 전용 적에 각 1회. 첫 나무 반사 3.986m. 상층·선 안쪽 빈 공간 표적 및 거리 소진 전 피해 0 |
| 사면파 | [일부 착탄](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/M12-partial.jpg) · [최종 발동](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/M12-cast.jpg) · [회전·원거리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/M12-rotated.jpg) | 상판·지붕·지면 Z 0.025·2.971·0.000m. 고정 기본 피해에서 모서리 100, 면 45, 내부·외부 0. 자탄 하나가 착탄한 저장을 새로고침 후 이어하기로 열어 같은 좌표와 피해를 얻음 |
| 월벽시·회신참 | [월벽시 비행](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/A09-arc.jpg) · [회신참 회전·검흔](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/S05-cast.jpg) | 월벽시가 나무 뒤 Z 5.164m 공중 표적에 직접 적중. 같은 입력의 급락시는 해당 표적에 미적중. 회신참은 네 방위에 각 1회, 높은 표적과 나무 뒤 표적에 0회 |
| 만혼귀결 | [최고 경지 14기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/O16-cast.jpg) | 8개 경지에서 10·11·11·12·12·13·13·14기. 각 기가 다른 고도층을 선택하며 같은 시드와 저장 재생 결과 일치 |
| 파산격 | [절벽에서 급강하](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/S04-high-cast.jpg) · [낮은 낙차](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/S04-low-cast.jpg) | 수평 1.469m·낙차 2.284m에서 151 HP, 수평 2.049m·낙차 0.738m에서 134 HP. 수문 검집끈은 Major 1→0의 실제 착지에서 34 중 5.1 기력 반환 |
| 견인참 | [견인 후 후속 베기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/S10-cast.jpg) | 박쥐의 바닥 기준 Z 1.213→0.150m. 원격 타격과 후속 베기 각 1회. 다음 행동에서 새 지지면 위 Z 1.300m로 복귀 |
| 원호파·동심파 | [원호파와 전복된 수레](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/M03-cast.jpg) · [동심파와 바위](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/M14-cast.jpg) | 기존 피격체가 파면 근처에 있어도 전개 기점과 파면 사이가 가려지면 피해 0 |

[판정·좌표·새로고침 검수 JSON](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q/measurements.json)에 고정 기본 피해·난수 조건의 수치와 파일별 캡처 조건을 기록했다. 캡처의 HUD 피해는 실제 기예 계수와 표적의 형기혼을 포함한 HP 변화다.

```sh
npm run build
python -m http.server 49873 --bind 127.0.0.1
python topview/tests/world3d-skill-redesign.py --base http://127.0.0.1:49873/topview/world3d.html --out _local/reports/skill-q --q-evidence --waves --equipment --expansion
```

[검수 작업 기록](../../../game/docs/topview/WORLD_3D_SKILL_WORKLOG.ko.md)
