# fun-pack Design Document (v0.8.0 묶음 5)

> **Plan**: `fun-pack.plan.md` · Approved

## 1. 오늘의 칸 — `src/daily.ts`
- 순수: `dateKey`(기기 날짜) · `dailyPick`(날짜 글자 해시 → 후보 중 하나) · `nextDaily`(오늘=그대로, 어제=+1, 아니면 1, best 유지) · `liveStreak` · `parseDaily`(깨지면 초기값)
- `DailyTracker`: 팩별 저장, `view(ids, labelOf)`, `onCleared(nodeId, ids)` — 오늘의 칸일 때만 기록
- `MapMode.record`: 칸을 깼으면 `daily.onCleared`. `MapView.daily`

## 2. 업적 — `src/map-skill.ts`
- `BADGE_IDS` 10개, `skillStats(…, bestStreak)`가 `badges` 계산 (1바퀴 = `lapLit`)
- 화면: `map-skill-bar` 🎓 상자 안 2열 격자, 얻은 것 노랑 / 아직 흐림

## 3. 보스 판
- `app.startRound`: `body.dataset.round = spec.kind`, `goHome`에서 지움
- `styles.css`: `body[data-round=incident] #game` 맥박 그림자, `#hud-stage::before` 🚨, reduced-motion이면 정지
