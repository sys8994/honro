# 1장 연목 및 동행 발소리

런타임에는 아래 CC0 녹음의 가공본만 사용한다. 원본 세션과 다운로드 파일은 배포 경로에 포함하지 않는다. 외부 사이트 요청 없이 같은 경로에서 모노 MP3를 읽는다. `step-1`~`step-5`는 동행 공통이다. 연목 환경음 프로필은 1장에서 켠다. 1막 나루 타이틀은 수관과 물소리만 사용한다. 05장의 CTE 낙수 대표 지점도 같은 river 가공본을 공유한다.

| 가공 파일 | 녹음자와 출처 | 편집 |
| --- | --- | --- |
| `evening.mp3` | [Vrymaa, Freesound 734642](https://freesound.org/people/Vrymaa/sounds/734642/) | 약 30.7초, 저역 감쇠와 반복 접점 크로스페이드 |
| `canopy.mp3`, `gust.mp3` | [Anya_Media, Freesound 523389](https://freesound.org/people/Anya_Media/sounds/523389/) | 약 45.5초 수관 반복과 약 2.4초 돌풍, 레벨과 반복 접점 조정 |
| `sparse-cricket.mp3` | [Borgory, Freesound 751467](https://freesound.org/people/Borgory/sounds/751467/) | 약 1.6초, 한 번의 울음과 짧은 잔향 |
| `branch.mp3` | [jackmichaelking, Freesound 527838](https://freesound.org/people/jackmichaelking/sounds/527838/) | 약 0.87초, 가지 소리의 앞뒤 공백 정리 |
| `far-animal.mp3` | [Garuda1982, Freesound 425241](https://freesound.org/people/Garuda1982/sounds/425241/) | 약 1.43초 야생 멧돼지 소리, 고역을 덜어 원거리로 배치 |
| `fire.mp3` | [RCSound99, Freesound 654043](https://freesound.org/people/RCSound99/sounds/654043/) | 약 11.1초 불타는 장작, 반복 접점 크로스페이드 |
| `step-1.mp3`~`step-5.mp3` | [PotatokingXII, Freesound 352870](https://freesound.org/people/PotatokingXII/sounds/352870/) | 흙·자갈 실제 접촉 다섯 번, 각 약 0.33초, 개별 페이드 |
| `bell-walk-1.mp3`, `bell-walk-2.mp3`, `bell-walk-3.mp3`, `bell-tug-1.mp3`, `bell-tug-2.mp3`, `bell-tug-3.mp3`, `bell-shake-1.mp3`, `bell-shake-2.mp3` | [venaportae, horse's bell.wav, Freesound 163454, CC0 1.0](https://freesound.org/people/venaportae/sounds/163454/) | 짐말 방울. 걷는 울림 3, 당기는 울림 3, 흔드는 울림 2. 620 Hz 저역·9.4 kHz 고역 감쇠, peak .76, 모노 24 kHz, 64 kbps. `node tools/sfx/pack-bell.mjs <원본.wav>` |
| `far-toll.mp3` | [tec_studio, Freesound 668646, CC0 1.0](https://freesound.org/people/tec_studio/sounds/668646/) | 묵종 원음(`shared/assets/sfx/mukjong-b.mp3`)을 음높이 그대로 고역만 덜고 골짜기 메아리 세 번을 붙인 먼 한 번의 울림, 48 kbps |
| `river.mp3` | [Siddharth Patil (Ksd5), Swale.ogg, CC0 1.0](https://commons.wikimedia.org/wiki/File:Swale.ogg) | 26.5초, 모노, 저역·고역 감쇠와 1.5초 반복 접점 크로스페이드 |

## SFX 1.0 추가 환경음

두 원천의 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 상업 배포·변형 허용을 확인했다. 모노 24 kHz, 저역 65 Hz 감쇠, peak .76 기준, MP3 64 kbps.

- `songbird.mp3`는 [syncopika](https://opengameart.org/content/bird-chirping-sounds)의 birdchirping071414_0.mp3 중 0.19~2.79초, 속도 93%, 7.9 kHz 감쇠와 양 끝 페이드.
- `cascade.mp3`는 [rubberduck](https://opengameart.org/content/100-cc0-sfx-2)의 sfx100v2_loop_water_01.ogg 중 0~6.36초, 6.1 kHz 감쇠와 410ms 반복 접점 교차 페이드.
