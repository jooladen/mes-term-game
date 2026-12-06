# nav-touch Design Document (v0.8.1)

> **Plan**: `nav-touch.plan.md` · Approved

## 1. NT-01 연습장 → 지도
- `TitleHandlers.onToMap?` — 있을 때만 `startScreen` 맨 위 왼쪽에 [`start.toMap`] 버튼
- `overlayDeps`: `mapMode`가 있으면 `onToMap = actions.toMap` (= `goHome("map")`, Esc의 `toMap` 의도와 같은 동작), 없으면 `undefined`
- 문구: `start.toMap` = "‹ 공장 지도로" / "‹ Back to map" (Esc는 PC 안내 줄에 이미 있음)

## 2. NT-02 지도 아래 링크 누르는 자리
- 두 링크가 같은 모양 상수 `FOOT_LINK`를 쓴다 (`map-about.ts`에서 내보내고 `map-screen.ts`가 가져다 씀)
- `min-h-8`(32px) + 좌우 패딩 + `inline-flex items-center` — 글자 크기는 그대로(text-xs), 누르는 자리만 키움
- 두 링크 사이 `gap-1` → 높이가 커져 자연히 떨어짐 (겹침 0)

## 3. NT-03 상자가 화면 밖에 열림
- `aboutToggle`의 여는 쪽: 상자를 끼운 뒤 `box.scrollIntoView({ block: "nearest" })` — 이미 보이면 안 움직이고, 가려져 있으면 최소한만 굴림
- 아래 "▶ 시작" 띠(sticky)는 상자보다 DOM 앞이라 끝까지 굴리면 제자리로 올라가 상자를 가리지 않음 (화면 확인)
