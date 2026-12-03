# VFX-1 연목 인게임 검수

연목의 실제 Full 3D 런타임과 HUD로 찍었다. 기술 장착과 표적 배치는 검수용이다. 전후 이미지는 같은 전장, 조준, 충전, 조명과 카메라에서 `?vfx=0` 여부만 바꿨다.

- [실제 비행 영상 8.6초](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/flight.webm) · [프레임·판정 검수 JSON](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/measurements.json)
- [공용 3D 모델 GLB](../../assets/projectiles/vfx1/projectiles.glb) · [모델 기준 치수](../../assets/projectiles/vfx1/models.json) · [편집 가능한 저작 원본](../../tools/model-projectiles.mjs)
- [VFX-1 작업 기록과 성능 비교](../../../game/docs/topview/WORLD_3D_VFX_WORKLOG.ko.md)

| 표현군 | 실제 게임 화면 |
|---|---|
| 혼령탄의 천과 꼬리 | [기존](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/O01-before.jpg) · [신규](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/O01.jpg) · [야간](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/O01-night.jpg) |
| 만혼귀결 14기의 개별 궤적 | [주간](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/O16.jpg) · [야간](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/O16-night.jpg) |
| 화호·빙호·뇌호 | [화호 기존](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/M06-before.jpg) · [화호](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/M06.jpg) · [빙호](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/M02.jpg) · [뇌호](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/M04.jpg) |
| 화살 방향과 독립 자탄 | [평사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/A01.jpg) · [칠성추혼 기존](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/A15-before.jpg) · [칠성추혼](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/A15.jpg) |
| 겹파면·반사·사면파 자탄 | [기파](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/M01.jpg) · [반탄파](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/M11.jpg) · [사면파](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/M12.jpg) |
| 비행과 설치, 도약과 검압 | [진목](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/M07.jpg) · [파산격](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/S04.jpg) · [월영참](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/S09.jpg) · [회륜검기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-1/S12.jpg) |

영상은 혼령탄, 화호, 빙호, 뇌호, 칠성추혼, 파산격, 회륜검기, 만혼귀결 순서다. 실제 120 Hz 전투 스텝을 5개마다 그린 960×618, 24 fps 무음 캡처다.

```sh
npm run build
node --test topview/tests/world3d-vfx-contract.test.mjs
python -m http.server 49875 --bind 127.0.0.1
python topview/tests/world3d-vfx.py --base http://127.0.0.1:49875/topview/world3d.html --out _local/vfx-1 --gpu --damage --temporal --rotate 32 --zoom 1.20
python topview/tests/world3d-vfx.py --base http://127.0.0.1:49875/topview/world3d.html --out _local/vfx-1-before --gpu --damage --view baseline --rotate 32 --zoom 1.20
```

영상 재현은 `--video`와 FFmpeg의 libvpx 인코더를 사용한다. `--bench --population 7`, `24`, `48`로 대표 부하를 지정할 수 있다.
