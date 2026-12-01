# VFX-3 · 인게임 비교

연목 허공터에서 조준, 카메라, 시드와 배우 배치를 맞춰 비교했다. 2장·4장에서도 같은 위치와 조준으로 별도 비교했다. 전후 영상은 같은 시전 순서와 120Hz 전투 스텝을 사용한 14.5초 분량의 24fps 무음 캡처다. 천뢰호 시차 초입 화면은 실제 타격이 확정된 뒤 여러 번개가 차례로 보이기 시작하는 순간이다.

[기존 영상](before.webm) · [VFX-3 영상](after.webm) · [작업 보고서](../../../game/docs/topview/WORLD_3D_VFX_WORKLOG.ko.md#vfx-3--공간-기예와-미술-보완) · [판정과 성능](measurements.json) · [프레임 원자료](frames.json.gz) · [SKILL-Q 집중 결과](skill-q.json)

| 비교 | 기존 VFX-2 | VFX-3 |
|---|---|---|
| 평사·강궁·곡사 | [평사](before/plain-model.jpg) · [강궁](before/heavy-model.jpg) · [곡사](before/arc-model.jpg) | [평사](after/plain-model.jpg) · [강궁](after/heavy-model.jpg) · [곡사](after/arc-model.jpg) |
| 호리병과 진목 | [호리병](before/gourd-model.jpg) · [먼 줌](checks/gourd-far-before.jpg) · [비행](before/stake-flight.jpg) · [설치](before/stake-installed.jpg) | [호리병](after/gourd-model.jpg) · [먼 줌](checks/gourd-far-after.jpg) · [비행](after/stake-flight.jpg) · [설치](after/stake-installed.jpg) |
| 화호 세 순간 | [섬광](before/ground-flash.jpg) · [팽창](before/ground-expansion.jpg) · [연기](before/ground-smoke.jpg) | [섬광](after/ground-flash.jpg) · [팽창](after/ground-expansion.jpg) · [연기](after/ground-smoke.jpg) |
| 공통 화염 | [벽](before/wall.jpg) · [공중 연폭](before/air.jpg) | [벽](after/wall.jpg) · [공중 연폭](after/air.jpg) · [밤](checks/fire-night.jpg) |
| 천뢰호 | [3대상](before/sky-three.jpg) · [9대상](before/sky-crowd.jpg) · [후기](before/sky-late.jpg) | [1대상](after/sky-single.jpg) · [시차 초입](after/sky-stagger.jpg) · [3대상](after/sky-three.jpg) · [9대상](after/sky-crowd.jpg) · [중기](after/sky-middle.jpg) · [후기](after/sky-late.jpg) · [야간 회전](checks/sky-night.jpg) |
| 검흔 | [횡참](before/wide-sword.jpg) · [회신참](before/spin.jpg) · [연참](before/combo-later.jpg) · [파산격](before/sword-landing.jpg) | [횡참](after/wide-sword.jpg) · [회신참](after/spin.jpg) · [연참](after/combo-later.jpg) · [파산격](after/sword-landing.jpg) · [월영참](after/crescent.jpg) · [회륜검기](after/orbit.jpg) |
| 담허의 실제 도형 | [반탄파](before/ricochet.jpg) · [사면파](before/tetra.jpg) · [팔괘파](before/bagua.jpg) | [반탄파](after/ricochet.jpg) · [사면파 자탄](after/tetra-partial.jpg) · [사면파](after/tetra.jpg) · [팔괘파](after/bagua.jpg) · [원호파](after/arc-wave.jpg) · [동심파](after/ring-wave.jpg) |
| 혼령 | [혼령탄](before/spirit-release.jpg) · [만혼귀결](before/convergence.jpg) | [혼령탄](after/spirit-release.jpg) · [만혼귀결](after/convergence.jpg) |
| 평사와 살흔 | [평사 종결](before/lodged.jpg) | [평사 종결](after/lodged.jpg) · [벽에 박힌 살](checks/arrow-in-shrine.jpg) · [배우 피격](checks/arrow-in-body.jpg) · [이동·회전](checks/arrow-follow-pose.jpg) · [살흔 발동](checks/salheun-echo.jpg) · [재개 상태](checks/salheun-resumed.jpg) |
| 2장 강 건너 상여길 | [화호](checks/chapter-2-before.jpg) | [화호](checks/chapter-2-after.jpg) |
| 4장 문 밖에 남은 사람들 | [팔괘파](checks/chapter-4-before.jpg) | [팔괘파](checks/chapter-4-after.jpg) |

```sh
npm run build
node --test topview/tests/world3d-vfx-3.test.mjs topview/tests/world3d-impact.test.mjs topview/tests/world3d-vfx-contract.test.mjs
python -m http.server 49877 --bind 127.0.0.1
python topview/tests/world3d-impact.py --base http://127.0.0.1:49877/topview/world3d.html --out _local/vfx3 --vfx3 --cases ground,wall,skyThree,skyCrowd,spin,tetra,bagua,lodged,convergence
```

위 명령에 `--baseline`을 추가하면 통합 VFX-2가 열린다. 동일 줌·카메라의 하드웨어 비교에는 `--bench --population 24 --zoom 1.25`를 붙인다. 영상은 `--video --encoder <FFmpeg>`와 libvpx를 사용한다. 야간 예시는 `--night --rotate 31 --zoom 1.14`에서 기록했다.
