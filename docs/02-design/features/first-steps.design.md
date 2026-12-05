# first-steps Design Document (v0.8.0 묶음 2)

> **Plan**: `first-steps.plan.md` · Approved

## 1. 구현 — `src/ui/map-legend.ts`
- `introSection(onTry)`: 제목 + 번호 3단계(`intro.step1~3`) + [`intro.try`] → `onTry` = `handlers.onNext`
- `legendBox(onClose, onTry?)`: onTry가 있으면 맨 위에 안내
- `legendToggle(slot, open, onTry?)`: 처음 `show(open, open)` — 자동으로 열 때만 안내, "?"로 다시 열면 안내 없음
- 상자 전체 `break-keep` (한글 낱말 단위 줄바꿈)
- 숫자: "1분"은 잰 적 없으므로 "문제 5~6개" (map-legend 실측과 같은 말)
