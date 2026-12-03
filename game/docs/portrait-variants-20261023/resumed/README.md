# 재개 검증 중간 보존 · 역사 기록

최종 결과는 [상위 최종 검수](../README.md)를 따른다. 아래는 c4e7a804 시점의 중간 기록이다.

복구 WIP ce951a8에서 이어갔다. build 순서 수정 후 공통 build 통과. 옛 커서0/1 실패는 profileThrough(1)에 미합류 담허를 넣어 저장 전에 허용 규칙이 한 줄로 거른 fixture 문제다. WIP/0570 모두 저장 전1행·커서0임을 별도 비교했다. 두 설오 행과 저장 전 커서 assertion으로 수정한 계약 검사는 통과하며 제품 커서/큐 코드는 변경하지 않았다.

[커서 원인](cursor-cause.json), [계약/동적4분기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/portrait-variants-20261023/resumed/contracts-resumed.txt), [동적 실제 생성 기록](dynamic.json), [공통 build](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/portrait-variants-20261023/resumed/build-reopen.txt), [4주인공 base12 RGBA exact](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/portrait-variants-20261023/resumed/hero-base.txt), [태그 감사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/portrait-variants-20261023/resumed/audit-final.txt).

새 캐시의 가로→세로 예산 축소에 resize 정리를 추가했다. 또한 release 이후 loading primary/fallback waiter와 현재 dialogue 보호를 재등록하고, 축출된 base fallback 재요청을 보완했다. [지연 Image·retained owner 전후 검사](reopen.json), [결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/portrait-variants-20261023/resumed/reopen.txt). ce951의 늦은 onload는 loading에 남고 수정본은 별도 draw polling 없이 ready였다. 명시적 release→같은 owner의 mount를 사용하는 실제 App 내 컴포넌트 수명 fixture이며 전체 캠페인 플레이 검사가 아니다.

공개0570 Pages39911463947/2026-10-23T06:28:52Z 사실을 보호 manifest에 등록했다. training CSS 정적 파일/해시도 확인했다. 부모의 최초 공개 CSS 일시 실패를 로컬에서 재현하거나 원인을 확정한 것은 아니다.

12개 변형의 최종 실제 UI·실패/지연·캐시·휴식터/허공터 검수는 아직 진행 중이다. 소단9장 출현 전 화자 조건 때문에 사용할 수 없는 display fixture는 원문과 태그를 바꾸지 않고 실제 살아 있는10장 소단 행을 선택해 확인한다. 이 중간 보존을 최종 배포 완료로 표현하지 않는다.
