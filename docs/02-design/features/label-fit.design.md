# label-fit Design Document (v0.8.2)

> **Plan**: `label-fit.plan.md` · Approved

## 1. 그리기 — `src/render/text.ts` · `canvas-renderer.ts` (LF-01)
- `fitText`의 `maxLines`가 숫자 또는 **글자 크기별 함수**를 받는다 — 블록·배경 블록은 그대로 숫자 3
- 답 칸: `LABEL_FITS` = 14px 3줄 · 12px 4줄 · 11px 5줄 (큰 크기부터, 들어가는 첫 크기)
- 칸 안 글자 자리: 칸 번호 아래(위에서 19px) ~ 칸 아래 2px 위 = 높이 63px
  - 3줄 이하: 지금 위치·줄 간격 4 그대로 (화면 변화 없음)
  - 4줄: 줄 간격 3, 5줄: 줄 간격 2, 가운데를 글자 자리 가운데로 내림
  - 5줄 × 11px + 간격 2×4 = 63px → 딱 맞음
- `drawCenteredLines`에 줄 간격 인자(기본 4)

## 2. 문구 (LF-02 · LF-03)
- 한국어 `dev-core` `btn-start` holds: "… + WORK_ORDER RUNNING + 첫 설비 RUNNING" → "… + WORK_ORDER·첫 설비 RUNNING" (둘 다 RUNNING이 된다는 뜻 그대로)
- 영어 2개는 후보를 준에게 보이고 고른 것으로 (`dev-core-en` `btn-start` holds, `btn-master` next)

## 3. 테스트 — `tests/label-fit.test.ts` (LF-04)
- 테스트(node)에는 글자 폭을 재는 canvas가 없다 → 브라우저에서 Pretendard 600(답 칸)·800(블록)의 글자별 폭을 100px 기준으로 재서 `tests/fixtures/pretendard-widths.json`에 저장
- 가짜 ctx: 글자 폭 합 × 크기/100 × **1.03**(커닝·반올림 여유). 표에 없는 글자는 한글 한 칸 폭으로(크게 = 안전 쪽)
- 대상: 지도 판(칸 11 · 사건 4, 난수 60번) + 연습장 판(팩·판 전부, 난수 20번) 보기, 한·영
- 글꼴 서브셋이 바뀌어 표에 없는 글자가 많아지면 → 표를 다시 재는 방법을 테스트 머리 주석에
