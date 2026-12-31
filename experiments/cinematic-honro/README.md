# 혼로 공식 시네마틱 「되돌아오는 길」

3분 19초, 1080p(화면비 2.39:1), 24fps. 무엇을 왜 찍었는지는 [TREATMENT.ko.md](TREATMENT.ko.md).

게임 소스는 바꾸지 않는다. `render.mjs`가 정식 자산과 렌더러를 헤드리스 Chromium에서 띄우면서, 시네마틱에만 필요한 지형·빛을 내려보낼 때 덧댄다.

## 다시 만들기

```sh
export NODE_PATH=$(npm root -g)          # playwright
# 1. 프레임. 이미 있는 프레임은 건너뛴다. 고친 컷은 그 폴더만 지우고 다시 돌린다.
node render.mjs act1-08 --film ./film.mjs --shots s01,s02 --size 1920x804 --fps 24 --out FRAMES
# 한 장만 볼 때
node render.mjs act1-08 --film ./film.mjs --shots s34 --still .5 --size 960x402 --out PREVIEW
# 2. 소리 (ffmpeg, numpy)
python3 mix.py MIX.wav
# 3. 제목 글자 → 편집
python3 font.py FONT_DIR                 # fonttools, brotli 필요
python3 edit.py FRAMES MIX.wav OUT.mp4 FONT_DIR 24
```

GPU 없는 4코어에서 프레임당 8~10초, 세 갈래로 나눠 약 네 시간.

## 파일

| 파일 | 맡은 일 |
|---|---|
| `film.mjs` | 영상 전체. 모든 컷이 하나의 시계를 읽는다. 사건 시각은 맨 위 상수 |
| `land.mjs` `tree.mjs` | 골짜기 지형, 신수와 점화 |
| `host.mjs` `crowd.mjs` | 넋의 군세: 종에 맞춘 걸음, 원경까지의 단계별 표현 |
| `threads.mjs` | 실: 처짐·당김·끊김·풀림 |
| `fx.mjs` `effects.mjs` | 연기, 무너지는 바위, 방울, 화살, 등불 |
| `act.mjs` `poses.mjs` | 연기: 역기구학, 시선, 표정, 자세 |
| `lens-pass.mjs` | 초점·움직임 번짐·필름 |
| `mix.py` `edit.py` `font.py` | 소리, 편집, 제목 |
