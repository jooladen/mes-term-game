# gap-c Design Document (v0.8.2)

> **Plan**: `gap-c.plan.md` · Approved

## 1. 날짜 (GC-01 · GC-02)
- `review.ts` `dayStartAfter(now, days)`: 내 기기 날짜로 n일 뒤 0시. `dueAfter` = 이것 (1칸 1일, 2칸 3일). `nextDue`의 "n일 뒤" 계산은 그대로(0시 기준이면 자연히 맞음). 이미 저장된 옛 시각 값은 그대로 동작
- `map-mode.ts` `viewKey` = 저장 횟수 + **오늘 날짜**(`dateKey`) → 날이 바뀌면 지도를 새로 그림 (오늘의 칸·복습 장수·🔥)

## 2. 터치 판정 (GC-03) — `render/layout.ts` `hitTest`
- 답 칸 영역(`py ≥ FIELD_HEIGHT`)을 **먼저** 본다 → 언제나 그 칸. 블록(여유 12px 포함)은 낙하 영역 안에서만
- 블록은 낙하 영역 안에만 있으므로(착지 행 ≤ 마지막 행) 잃는 것 없음

## 3. 오프라인 첫 방문 (GC-04) — `platform/pwa.ts` · `public/sw.js`
- 첫 방문의 파일은 도우미(서비스 워커)가 생기기 전에 받아서 캐시에 없다 → 도우미가 준비되면(`ready`) **페이지가 지금 쓰는 같은 주소 파일**(지금 주소 + `./` + 받은 자원 목록)을 같은 캐시(`term-drop-v1`)에 담는다
- 하나 실패해도 나머지는 담음(`add` 하나씩). 캐시 이름은 `sw.js`와 같아야 함 → 테스트로 묶음
- (확인 중 발견) `sw.js`가 캐시를 찾을 때 `ignoreVary: true` — 페이지가 담은 사본(Origin 없음)과 게임의 `crossorigin` JS·CSS 요청(Origin 있음)이 서버의 `Vary: Origin` 때문에 다른 요청으로 판정돼 오프라인에서 JS·CSS를 못 꺼냈음

## 4. 작은 것 (GC-05~08)
- GC-05 `app.ts` `checkViewport`(창 크기 변경)에서 `renderer.resize()` — 확대 배율이 바뀌면 그림판 해상도 다시
- GC-06 `onKeyDown`: 화면 키(Enter·Esc·P)는 `event.repeat`면 무시
- GC-07 `canvas-renderer` 배경 격자: `motionScale < 1`이면 멈춤 / `app.ts` 떠다니는 블록 갱신도 멈춤(그리기는 그대로)
- GC-08 `pack-session.ts` `readBest`: 팩·판별로 기억, `recordResult`·팩/판 바꿀 때 새로
