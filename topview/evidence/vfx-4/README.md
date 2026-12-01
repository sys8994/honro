# VFX-4 인게임 검수

연목 허공터의 같은 조준·카메라·충돌 스텝에서 전후를 캡처했다. 1경지 비교에서는 카메라 충격을 끄고 불꽃 핵과 검끝을 대조했다. 영상은 두 편 모두 채택 표현으로 960×618, 24fps, 5.71초다. 화호·파산격·연폭호·천뢰호 순서로 실제 충격이 발생한다.

[카메라 충격 켬](camera-on.webm) · [카메라 충격 끔](camera-off.webm) · [판정·성능·등록부](measurements.json) · [프레임 원자료](frames.json.gz) · [SKILL-Q와 장비 검사](skill-q.json) · [XY 진단판](xy-diagnostic.json) · [작업 보고서](../../../game/docs/topview/WORLD_3D_VFX_WORKLOG.ko.md#vfx-4--기예-미리보기와-확정-타격-통합)

| 실제 시연 | VFX-3 | VFX-4 |
|---|---|---|
| 1경지 화호 | [섬광](art/ground-flash-before.jpg) · [불꽃 핵](art/ground-core-before.jpg) · [팽창](art/ground-expansion-before.jpg) | [섬광](art/ground-flash-after.jpg) · [불꽃 핵](art/ground-core-after.jpg) · [팽창](art/ground-expansion-after.jpg) |
| 1경지 횡참 | [피격 순간](art/wide-sword-cut-before.jpg) · [후속 프레임](art/wide-sword-before.jpg) | [피격 순간](art/wide-sword-cut-after.jpg) · [후속 프레임](art/wide-sword-after.jpg) |
| 1경지 회신참 | [검끝](art/spin-edge-before.jpg) · [후속 프레임](art/spin-before.jpg) | [검끝](art/spin-edge-after.jpg) · [후속 프레임](art/spin-after.jpg) |
| 절수 호리병 | [방호 발동](checks/equipment-cover-before.jpg) | [방호 대상의 입체 획](checks/equipment-cover-after.jpg) |

- 카메라 충격 대표 장면 [연폭호](checks/chain-burst.jpg) · [다대상 천뢰호](checks/sky-crowd.jpg) · [파산격](checks/sword-landing.jpg)
- 게임 기예 화면의 자동 시연 [화호](preview/M06.jpg) · [천뢰호](preview/M05.jpg) · [회신참](preview/S05.jpg) · [사면파](preview/M12.jpg) · [평사 부착](preview/A01.jpg) · [만혼귀결 8경지](preview/O16.jpg) · [명중 방호](preview/MP04.jpg)
- 캠페인 전장 [2장 야간 화호](checks/chapter-2-night.jpg) · [4장 주간 팔괘파](checks/chapter-4-noon.jpg) · [10장 동굴 횡참](checks/chapter-10-cave.jpg) · [소단의 혼령탄](checks/chapter-10-boss-flight.jpg)
- 가로 터치 에뮬레이션의 실제 월벽시 [충전](checks/touch-charge.png) · [발사](checks/touch-release.png)

재현은 저장소 표준 빌드 후 기존 허공터 캡처 도구와 집중 검사를 사용한다.

    npm run build
    node --test topview/tests/world3d-vfx-4.test.mjs
    python -m http.server 49878 --bind 127.0.0.1
    python topview/tests/world3d-impact.py --base http://127.0.0.1:49878/topview/world3d.html --vfx4 --bench --population 24 --zoom 1.25 --rotate 20 --out _local/vfx4 --cases ground,wideSword,spin,sword,burst,skyCrowd,bolt,convergence,tetra

같은 명령에 --baseline을 추가하면 기존 표현으로 비교한다. 채택 표현에서 충격만 끌 때는 --no-shake를 사용한다. 영상 캡처는 --video와 libvpx가 포함된 FFmpeg가 필요하다.
