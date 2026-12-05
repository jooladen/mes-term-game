# round-feedback Design Document (v0.7.1)

> **Plan**: `docs/01-plan/features/round-feedback.plan.md` · **Date**: 2026-12-05 · **Status**: Approved (준 "1~3 진행해")

## 0. WHY / WHAT
- **WHY**: 끝을 모르는 판 → "화면이 죽는 느낌"
- **WHAT**: 남은 수 · 끝 한 박자 · 결과 제목

## 1. 남은 문제 수 — `core/progress.remainingQuestions(state)` (순수)
- `deck.length + (current가 있고 status가 resolving이 아니면 1)`
- resolving 중에는 현재 블록이 이미 처리됨: 맞힘 → 빠짐, 틀림·힌트 → 덱 뒤로 들어감 (game-state `land`)
- HUD `#hud-left` "남은 {n}" (en "Left {n}") — `HudView.playing`일 때만 보임
- 늘었으면(이전 값보다 큼) 0.6초 `text-red-400` (Hud 안에서 이전 값 비교)

## 2. 끝 한 박자 — `src/end-beat.ts`
- `EndBeat.start(text, now)` · `active` · `done(now)` (1초 `END_BEAT_MS = 1000`) · `clear()`
- app `frame`: 상태가 stageClear·gameOver가 되면 → 한 박자 시작 → 1초 뒤 `finishGame`
- 화면: 오버레이 view `beat` — 패널 없이 가운데 큰 글 (`panel-pop` 등장), 뒤 Canvas(꽃가루)는 그대로 보임
- 문구: 클리어 "🎉 {title} 클리어!" / 게임 오버 "💥 바닥이 찼어요" (en "🎉 {title} clear!" / "💥 The floor filled up")
- title = 판 이름: 칸 이름 · 사건 제목 · "🔁 복습" · 연습장 판 제목

## 3. 결과 창 제목
- `EndSummary.title?` → 클리어면 `end.clearNamed` "{title} 클리어!", 없으면 기존 "판 클리어!"

## 5. 구현 중 변경 (분석 5장)
| # | 원문 | 구현 | 이유 |
|---|---|---|---|
| C1 | HUD `#hud-left` | 게임판 왼쪽 위 배지 `#round-left` | HUD는 휴대폰에서 이미 꽉 참(판 제목이 31px까지 줄었던 문제) — 배지는 폭과 무관 |
| C2 | "늘었으면 빨갛게" | **틀림·힌트 순간** 빨갛게 (판정 중 `feedback`이 틀림이거나 힌트) | 이 게임에서는 틀린 카드가 덱 뒤로 다시 들어가 숫자가 **늘지 않고 그대로**임 — "늘면"으로는 영영 안 켜짐 (브라우저에서 발견) |
| C3 | 1장 계산 | 지금 블록은 countdown·falling·paused일 때만 셈 + 끝나면 배지 숨김 | 게임 오버 순간 지금 블록이 다시 세어져 숫자가 1 늘며 빨갛게 켜짐 (브라우저에서 발견) |
| C4 | (없음) | `app-config.ts` — 설정 타입·상수·대기 상태 분리 | app.ts 300줄 기준 (296 유지) |

## 4. app.ts 정리 — `src/app-input.ts`
- `uiIntent(action, ctx) → UiIntent | null` (순수): 화면(map·start·playing·ended)·열린 것(복습 카드·도감·도감 카드)·일시정지·카드 일시정지로 할 일을 고른다
- app은 `intents: Record<UiIntent, () => void>`로 실행만
