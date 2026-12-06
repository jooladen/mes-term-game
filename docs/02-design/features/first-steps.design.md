# first-steps Design Document (v0.8.0 묶음 2)

> **Plan**: `first-steps.plan.md` · Approved

## 1. 구현 — `src/ui/map-legend.ts`
- `introSection(onTry, onSkip)`: 제목 + 번호 3단계(`intro.step1~3`) + [`intro.try`] → `onTry` = `handlers.onNext` + 제목 오른쪽 위 [`intro.skip`] → `onSkip` = 상자 닫기 (FS-04, 휴대폰에서 아래 "▶ 시작" 띠에 안 가리는 자리)
- `legendBox(onClose, onTry?)`: onTry가 있으면 맨 위에 안내 (건너뛰기 = onClose)
- `legendToggle(slot, open, onTry?)`: 처음 방문이면 열린 채로 시작, 열 때는 언제나 안내 포함 — "?"로 다시 열어도 안내가 맨 위에 (FS-05)
- 상자 전체 `break-keep` (한글 낱말 단위 줄바꿈)
- 숫자: "1분"은 잰 적 없으므로 "문제 5~6개" (map-legend 실측과 같은 말)
