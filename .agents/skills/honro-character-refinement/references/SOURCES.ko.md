# 공개 제작 자료와 실제 적용

- Scenario Labs의 `3c4d18cd` Blender 스킬을 읽었다. Sculpting의 큰 면과 턱 모서리 확인, Hair의 큰 방향과 중심부 부피, Animation의 키포즈와 접지 확인, Rigging의 웨이트·관절·장비 대응, Lighting의 고정 조명 접촉 시트, Export의 내보낸 자산 재검사를 적용했다. 저장소는 MIT다. 최신 도구의 Blender 5.2 테스트 범위를 확인했다. 이번 Blender 4.3에서는 기존 혼로의 카메라, HM08, IK, Blender Python으로 같은 검사를 실행했다. [Scenario Labs Blender Skills](https://github.com/scenario-labs/skills/tree/3c4d18cd0be2e5280a5accebfeef9ddc98b9a15b/skills/dcc/blender)
- 디아블로 II 원작을 띄운 D2DX의 야영지 정지 캡처를 직접 열었다. 화면 중앙 세 인물은 어깨·가슴·다리의 밝은 부위가 작아도 분리되고, 든 무기가 배경에서 끊기지 않을 때 역할이 즉시 읽힌다. 인물, 게임 UI, 시각 자산은 혼로에 가져오지 않았다. 정지 캡처는 동작 속도의 근거로 쓰지 않는다. [Diablo II 원작 렌더 캡처](https://raw.githubusercontent.com/bolrog/d2dx/main/screenshots/d2dx2.png)
- Blender Studio Character Workflow와 Valve Character Art Guide 본문은 현재 네트워크에서 403이었다. 큰 형태, 표면을 쉬게 하는 넓은 면, 화면 크기의 실루엣은 접근 가능한 Scenario 스킬의 직접 설명 및 기존 혼로 아트 바이블에서 확인했다. [Blender Studio](https://studio.blender.org/training/stylized-character-workflow/) · [Valve Character Art Guide](https://help.steampowered.com/en/faqs/view/0688-7692-4D5A-1935)
- Self-Refine과 MT-Bench / LLM-as-a-Judge의 저자 구현 문서를 읽었다. 먼저 보이는 결함과 구체적인 수정 힌트를 받고 다음 결과에 반영한다. 평가에는 익명 순서, 동률과 절대 기준, 동일 이미지 대조를 쓴다. 논문 본문 호스트는 403이었다. 코드나 서비스 의존성, 유료 평가 API를 들여오지 않았다. [Self-Refine 저자 자료](https://github.com/madaan/self-refine) · [MT-Bench 저자 자료](https://github.com/lm-sys/FastChat/tree/main/fastchat/llm_judge)

## 동작 관찰

| 참고 | 열어 본 구간 | 이번 작업에 적용한 관찰 |
|---|---|---|
| Three.js Soldier | `Run` 0–6/6, `Walk` 0–6/6, `Idle` 샘플 | 1·4의 교대 접촉, 2·5의 뒤쪽 다리 회수, 0·3에서 상체가 다음 지지발 바로 위로 회복된다. 걷기에 비해 팔과 몸통의 회전이 조금 더 또렷하고 발을 앞으로 길게 뻗은 채 멈추지 않는다. 모델과 모션은 열람용이다. |
| RobotExpressive | `Punch`, `Death`, `Jump` 0–6/6 | `Punch` 1–3의 예비 자세에서 발이 먼저 몸을 받치고 4–6에서 힘이 빠진다. `Death`는 1–3의 높이 상실과 이후 정지, `Jump`는 1의 모으기 및 5의 무릎 받침을 시간적으로 구분한다. 과장된 조형과 분리되는 부위는 사용하지 않는다. 모델은 CC0 1.0이며 열람에만 썼다. |
| 혼로 승인 전신 시트 | 설오 3단 활 자세, 담허 손 펼침·진목 낮은 자세, 휘겸 발도·전진·마무리, 소단 방울 높임·부적 손·낮은 의식 | 각 인물의 장비·하중·실행 지점을 확인했다. 그림에서 보이는 자세를 기준으로 삼고 재생 타이밍은 시계열과 실제 엔진 사건으로 확인한다. |
| 혼로 설오 필드 원본 | 검수된 `Aim_Draw`, `Release`, `Field start`, 12개 `Field stop` 및 8방향 입력 증거 | 이미 검증된 활의 왼손, 시위 손 접점과 왼발·오른발 지지 흐름을 사용한다. `Draw`·`Hold`·`Release`·`Recover`의 연결에서 사건을 따로 확인한다. |

[Soldier 예제](https://github.com/mrdoob/three.js/blob/r179/examples/webgl_animation_skinning_blending.html) · [RobotExpressive 모델과 라이선스](https://github.com/mrdoob/three.js/tree/r179/examples/models/gltf/RobotExpressive) · [설오 기준 모션·게임 결과](../../../../game/docs/topview/WORLD_3D_MOTION_R5_PLAN.ko.md)
