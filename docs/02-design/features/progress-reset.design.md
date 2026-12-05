# progress-reset Design Document (v0.7.11)

> **Plan**: `docs/01-plan/features/progress-reset.plan.md` · **Date**: 2026-12-05 · **Status**: Approved

## 0. WHY / WHAT
- **WHY**: 처음부터 다시 할 방법이 없음
- **WHAT**: ↺ 버튼 + 지도 안 확인 + 별·사건 초기화

## 1. 데이터 — `MapMode.resetProgress()`
- `save({ ...progress, stars: {}, solved: [] })` — `dex`는 그대로. `pendingMove`·`pendingBanner`는 비움
- `save`가 `version`을 올리므로 지도 화면이 다시 그려진다 (기존 `viewKey`)
- 복습 상자(`mtg.review.*`)·최고 점수·`mtg.legendSeen`은 건드리지 않음

## 2. 화면 — `src/ui/map-legend.ts`
- `resetControl(slot, onConfirm)`: 머리줄 버튼 ↺(`HEAD_BUTTON`, 툴팁 `map.reset`) + 확인 상자를 `slot`에 넣고 빼기
  - 상자: `reset.ask` 문장 + [`reset.yes`(빨강)] [`reset.no`] — 초기화를 누르면 `onConfirm()` 후 상자 닫힘
- `map-screen`: 머리줄 `[🧪] [?] [↺] [📖]`, 범례 자리 아래 확인 자리(`resetSlot`)
- `MapHandlers.onReset` → `app-overlay` → `mapMode.resetProgress()`
- 머리줄 버튼 묶음은 좁으면 줄바꿈(`flex-wrap justify-end`) — 320에서 넘치지 않게

## 3. 문구
| 키 | ko | en |
|---|---|---|
| `map.reset` | 지도 진행 초기화 | Reset map progress |
| `reset.ask` | 지도의 별과 사건을 처음으로 되돌릴까요? 도감·복습 기록은 남습니다. | Reset the map's stars and incidents? Your dex and review records stay. |
| `reset.yes` | 초기화 | Reset |
| `reset.no` | 취소 | Cancel |
