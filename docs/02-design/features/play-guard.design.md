# play-guard Design Document (v0.8.2)

> **Plan**: `play-guard.plan.md` · Approved

## 1. 키 입력 — `src/platform/input.ts` (PG-01 · PG-04)
- `isTyping(target)`: 입력칸(INPUT·TEXTAREA·SELECT)이나 글 편집 칸이면 true → `app.ts` `onKeyDown`이 아무것도 안 하고 브라우저에 맡김 (`preventDefault` 안 함)
- `keyOf(key, code)`: key가 `"Process"`이거나 영문이 아닌 한 글자("ㅊ")면 자판 위치(code)로 되찾음 — `KeyC` → `c`, `Digit1` → `1`, `Space` → `" "`, 그 밖엔 code 그대로(Enter·Escape·Arrow…는 key 이름과 같음)
- 둘 다 순수 함수 → 단위 테스트

## 2. 게임 규칙 — `src/core/game-state.ts` (PG-06 · PG-09)
- 일시정지 가능 상태: `falling` · `countdown` · **`resolving`**(답 표시 중) — `Pause.resumeTo`에 `resolving` 추가
- `resume`: 이유가 카드가 아니고 돌아갈 곳이 `falling`이면 **카운트다운(`COUNTDOWN_MS`)으로**. 카운트다운이 끝날 때 블록이 있으면 새로 뽑지 않고 그 블록으로 `falling`
- `events.ts`: 카운트다운 → 떨어짐에서 `spawn`(새 블록 소리)은 **블록이 바뀔 때만** (같은 블록 객체면 소리 없음)
- (화면 확인 중 추가) `canvas-renderer.ts` `drawCountdown`: 블록이 떠 있으면 숫자를 **블록 반대쪽 절반**(게임판 높이의 28% 또는 72%)에 — 가운데에 그리면 숫자 "3"이 블록 문구를 덮어 읽을 수 없었음

## 3. 페이지 떠남 — `src/app.ts` · `src/audio/sound-engine.ts` (PG-05 · PG-08)
- 탭 숨김·창 포커스 잃음(`blur`) → `leavePage()` = 일시정지(`hidden`) + 배경음악 멈춤(`stopBgm`, 공개로)
- 숨긴 탭은 그리기(rAF)가 멈춰 음악이 스스로 안 꺼지던 것이 원인
- `app.ts` 300줄 유지: 소리 켜기/끄기 + 저장을 `SoundEngine.toggle(kind)`로 옮김

## 4. 일시정지 화면 — `src/ui/dom.ts` · `overlay-views.ts` · `app-overlay.ts` (PG-03)
- `pauseScreen(onResume, onQuit)` — [계속하기] 아래 [그만하고 나가기](회색)
- `onQuit` = 결과 창의 나가기와 같은 `actions.leaveEnd` (지도 판 → 지도, 연습장 → 판 고르기). 결과 기록·복습 상자 반영 없음 (끝까지 안 한 판)
- 문구 `pause.quit` = "그만하고 나가기" / "Quit this round"

## 5. 화면 크기 — `index.html` · i18n (PG-02 · PG-07)
- `<main>` 폭 = `min(480px, (화면 높이 − 3.5rem) × 3/4)` — 게임판 3:4와 머리줄(≈44px)이 화면 높이 안에. 폭이 줄면 게임판·오버레이가 함께 줄어듦 (좌표는 480×640 그대로)
- 휴대폰 가로: 터치 기기 문구 장치(`…Touch`)에 `tooSmall.messageTouch` = "휴대폰을 세로로 돌려 주세요" / "Please turn your phone upright". 게임판이 높이에 맞춰 줄어 문구가 화면 가운데에 옴
