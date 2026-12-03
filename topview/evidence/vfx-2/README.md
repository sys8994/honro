# 연목 허공터 VFX-2

실제 Full 3D 런타임과 기존 HUD에서 기록했다. 비교 시연의 배우 배치와 조준은 검수용이고, 발사부터 접촉·피해·시각 이벤트까지 게임의 엔진을 사용했다. 같은 구도의 전후에서는 표시 경로만 전환했다.

[실제 착탄 영상 9.3초](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/impact.webm) · [판정·성능 데이터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/measurements.json) · [프레임 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/frames.json.gz) · [작업 보고서](../../../game/docs/topview/WORLD_3D_VFX_WORKLOG.ko.md#vfx-2--확정-착탄과-공통-폭발)

| 기예와 순간 | 실제 인게임 화면 |
|---|---|
| 화호 | [기존 ART-Q](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/ground-before.jpg) · [섬광](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/ground-flash.jpg) · [팽창](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/ground-expansion.jpg) · [불씨와 연기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/ground-smoke.jpg) · [야간](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/fire-night.jpg) |
| 같은 구형 폭발 | [사당 벽 화호](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/wall.jpg) · [공중 연폭호 소폭발](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/air.jpg) · [연폭](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/chain-burst.jpg) |
| 빙호 | [지면 반사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/ice-bounce.jpg) · [기폭](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/ice-burst.jpg) · [서리 안개](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/ice-mist.jpg) |
| 뇌호·천뢰호 | [뇌호 연결](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/lightning-link.jpg) · [천뢰호 착탄](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/sky-landing.jpg) · [42스텝 뒤 낙뢰](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/sky-strike.jpg) |
| 소단 | [혼령탄 비행](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/spirit-flight.jpg) · [명중 후 잔상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/spirit-release.jpg) |
| 설오·휘겸 | [평사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/arrow-hit.jpg) · [철화](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/iron-fragments.jpg) · [칠성추혼](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/spread-flight.jpg) · [평참](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/sword-hit.jpg) · [파산격](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/sword-landing.jpg) |
| 담허 | [기파](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/qi-impact.jpg) · [진목 설치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/vfx-2/stake-ground.jpg) |

영상은 화호 지면과 벽, 빙호, 뇌호, 천뢰호, 연폭호, 혼령탄, 파산격 순서다. 120Hz 중 5개 스텝마다 기존 게임 장면을 그린 960×618, 24fps 무음 영상이다.

```sh
npm run build
node --test topview/tests/world3d-impact.test.mjs topview/tests/world3d-vfx-contract.test.mjs
python -m http.server 49876 --bind 127.0.0.1
python topview/tests/world3d-impact.py --base http://127.0.0.1:49876/topview/world3d.html --out _local/vfx2
python topview/tests/world3d-impact.py --base http://127.0.0.1:49876/topview/world3d.html --out _local/vfx2-before --baseline
```

영상은 `--video --encoder <FFmpeg>`와 libvpx를 사용한다. 계측은 `--bench --cases ground,bolt,sky,burst --population 24 --zoom 1.25`를 두 실행에 동일하게 붙인다. `--night --rotate 27 --zoom 1.16`으로 먼 줌의 야간 구도를 재현할 수 있다.
