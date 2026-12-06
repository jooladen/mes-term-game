# label-fit Gap Analysis (v0.8.2)

> **결과**: **일치율 100%** (5 / 5) · 2026-12-06 · 앨리 — 한국어 잘림 9 → 0, 영어 14 → 0

| 항목 | 확인 | 결과 |
|---|---|:---:|
| LF-01 그리기 | 게임 그리기 코드로 긴 보기 4개를 직접 그려 봄 — 390 폭(한국어 5줄 3칸 + 4줄 1칸), 480 폭(영어 5줄 + 오답 빨강·정답 초록). "…" 없음, 칸 번호와 안 겹침, 칸 테두리 안 | ✅ |
| LF-01 측정 | 게임과 같은 `fitText`·글꼴·폭으로 보기 148개 재측정: 한국어 잘림 9 → **0**, 영어 14 → **2**(준 대기) | ✅ |
| LF-02 | `dev-core` S4 착수 holds "WORK_ORDER RUNNING + 첫 설비 RUNNING" → "WORK_ORDER·첫 설비 RUNNING" (5줄 12px로 들어감, 뜻 같음) | ✅ |
| LF-03 | 영어 2개 후보 측정 → **준이 둘 다 A안 선택** → `dev-core-en` map.json 반영, 테스트의 대기 목록 지움 → 영어 잘림 0 | ✅ |
| LF-04 | `tests/label-fit.test.ts` 5개 — 지도 판(칸 11·사건 4, 난수 60) + 연습장(팩·판 전부, 난수 20), 한·영. **일부러 옛 규칙(3줄)으로 되돌리면 실패하는 것 확인** (한국어 7개·영어를 짚음 — 여유 3%라 브라우저보다 조금 엄격) | ✅ |
| 회귀 | 테스트 248개 · typecheck · validate · build 0 에러 | ✅ |

## 영어 2개 후보 (모두 5줄 안에 들어가는 것 측정 완료) — 준 선택: 둘 다 A
| 칸 | 이전 | 후보 A (**선택**) | 후보 B |
|---|---|---|---|
| S4 Chaksu → you get? | PROD_LOT + LOT_INPUT + line stock − + WORK_ORDER RUNNING + first equipment RUNNING | PROD_LOT + LOT_INPUT + line stock − + WORK_ORDER·equip RUNNING (한국어와 같은 모양, "first" 빠짐) | PROD_LOT + LOT_INPUT + line stock − + RUNNING (order · 1st equip) (WORK_ORDER 이름 빠짐) |
| S1 Master Data → next? | S3 Material Issue (BOM) · Equip Check · Assign Workers (ROUTING · WORKER) · S4 Chaksu (ROUTING) | S3 prep trio (BOM·ROUTING·WORKER) · S4 Chaksu (ROUTING) ("prep trio"는 영문판에 이미 있는 말) | Prep trio (BOM · ROUTING · WORKER) · S4 Chaksu (ROUTING) |

## 알아 둘 것
- 휴대폰(390 폭)에서 11px는 실제로 약 8.6px로 보인다 — 작지만 잘리지는 않음. 더 키우려면 게임판 크기 자체를 바꿔야 함(이번 범위 밖)
- 글꼴 서브셋이나 문구가 크게 바뀌면 `tests/fixtures/pretendard-600-widths.json`을 다시 잴 것 (방법은 테스트 머리 주석)
