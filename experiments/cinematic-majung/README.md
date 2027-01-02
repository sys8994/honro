# 〈마중〉

혼로의 기존 3D 자산·음악·효과음만으로 만든 1분 42초 단편 시네마틱. 게임과 빌드에는 연결되지 않으며, 이 폴더를 지워도 게임은 그대로다. 영상 생성 AI를 쓰지 않았다.

| 파일 | 하는 일 |
| --- | --- |
| `film.mjs` | 각본이자 촬영 대본. 한 컷이 시각 t의 함수다 |
| `timeline.json` | 컷 순서·길이, 자막 |
| `stage.mjs` `page.mjs` | 1장·10장 지도와 정식 배우를 열고 움직인다 |
| `lens-pass.mjs` | 심도, 카메라 움직임의 번짐, 인화 |
| `effects.mjs` | 화살, 넋불, 넋, 초롱, 은행잎 |
| `render.mjs` | 정지 화면과 프레임 출력 |
| `mix.py` `font.py` `edit.py` | 음향, 자막 글꼴, 편집과 인코딩 |

```sh
export NODE_PATH=$(npm root -g)
node render.mjs act1-01 --shots A1,A2,A3,A4,A5,A6,D5,E1,E2,E3 --size 1920x804 --out FRAMES
node render.mjs act1-10 --shots B1,B2,B3,B4,B5,B6,B7,B8,B9,B10,C1,C2,D1,D2,D3,D4 --size 1920x804 --out FRAMES
python3 font.py FONT      # fonttools, brotli
python3 mix.py mix.wav
python3 edit.py FRAMES mix.wav majung.mp4 FONT
```

있는 프레임은 건너뛰므로 끊겨도 이어서 돌리면 된다. 고칠 컷은 그 컷의 프레임 폴더를 지우고 다시 뽑는다. `render.mjs`는 `upper-yard.mjs`의 물결·줄 손잡이를 자기가 내주는 사본에만 붙인다.

## 출처

음악 〈넋전〉: [`assets/bgm`](../../assets/bgm/README.md). 인물·동작의 저작자 표시: [`CREDITS.md`](../../topview/assets/characters3d/CREDITS.md). 환경음: [`yeonmok/SOURCES.md`](../../topview/assets/sound/yeonmok/SOURCES.md). 그 밖의 효과음은 `shared/assets/sfx`의 각 기록을 따른다. 활이 맞는 소리에는 Will Leamon의 녹음(OGA-BY 3.0)이 들어 있다. 글꼴은 Noto Serif KR(OFL).
