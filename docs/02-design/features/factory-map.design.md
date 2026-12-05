# factory-map Design Document (v0.5)

> **Plan**: `docs/01-plan/features/factory-map.plan.md` · **Date**: 2026-12-05 · **Status**: Approved (준 "좋아", 2026-12-05)

## 0. WHY / WHAT
- **WHY**: 사슬(손에 쥐는 것 → 필요한 것 → 누가 → 다음 독자)을 반복해 회의 수준 이해를 만든다. 첫 화면에서 "다 해봐야겠다"가 나와야 한다.
- **WHAT**: 공장 지도 화면 + 버튼 카드 데이터 + 칸 플레이 + 바퀴 3개 + 토큰·사건·도감.

## 1. 첫 화면 (지도)

```
┌──────────── TERM DROP · 공장 지도 ─────── 📖 12/50  ⚙ ┐
│  1바퀴 · 필수1                                         │
│  🏢ERP ─▶ 📥수신 ─▶ 📋확정 ─▶ 📦불출★                  │
│     ▲                              │                   │
│     ★  📤입고 ◀── ⚙️실적★ ◀── 🔥착수 ◀┘                 │
│  ⭐⭐⭐  ⭐⭐☆  ⭐☆☆   ☆☆☆                               │
│                [ ▶ 다음 칸: 착수 ]                     │
│                                         용어 연습장 ›  │
└────────────────────────────────────────────────────────┘
```

- HTML 오버레이 한 장 (Canvas 위). 배경 Canvas는 대기 화면 연출 그대로
- 칸 = 둥근 카드(아이콘·이름·별 3칸·시스템 칩 색 테두리). ★ 칸은 노란 별 배지
- 배치: 뱀(ㄹ자) 2줄. 2바퀴(10칸)는 3줄. 카드 크기는 480px 폭에 4칸이 들어가게 (약 100px)
- 오더 토큰(🚚 + AUFNR)이 "현재 칸" 위에 놓임
- "▶ 다음 칸": 이 바퀴에서 별이 0개인 첫 칸. 다 밝혔으면 "▶ 다음 바퀴"
- 칸은 모두 클릭 가능 (v0.4 "모두 열림" 유지). 2·3바퀴는 1·2바퀴를 다 밝히면 나타남

## 2. 데이터: `content/packs/dev-core/map.json` (선택 파일)

| 필드 | 설명 |
|---|---|
| `laps[]` | `{ lap, title, nodeIds[] }` — 1바퀴 7칸, 2바퀴 10칸, 3바퀴 = 사건 |
| `nodes[]` | 버튼 카드 (아래) |
| `incidents[]` | 사건 파일 (5장) |

**버튼 카드 (`nodes[]`)**
| 필드 | 예시 (S3 불출) |
|---|---|
| `id`, `label`, `icon`, `system` | `s3-issue`, "불출", 📦, MES |
| `toErp` | `true` (★) |
| `holds` | "MAT_ISSUE + 창고 재고(−)·라인 재고(+)" |
| `needs[]` | `{ item: "WORK_ORDER (RELEASED)", giver: "앞 버튼: S2 확정" }`, `{ item: "BOM.QTY_PER", giver: "기준정보 담당" }`, `{ item: "창고 자재 Lot", giver: "ERP 구매입고" }` |
| `next` | "S4 착수 (LOT_INPUT) · IF 송신 (IF-MM-001)" |
| `can` | "WORK_ORDER가 RELEASED이고 아직 불출 안 함" |
| `source` | "mes-plus2 07-fourteen-buttons ⑤" |
| `questionIds[]` | 이 칸에 함께 나올 기존 문제 id (예: `s3-issue`, `mat-issue-button`, `rule-flag-born`) |

**누가(giver) 표준 이름 5가지**: `앞 버튼: …` · `기준정보 담당` · `ERP` · `IF 담당` · `현장` — 보기는 이 중에서 뽑는다.
> v0.7.7 master-data-source: `기준정보 담당` → `기준정보 (ERP에서 받음)` (이 앱에서는 ERP에서 받아 온다고 봄 — 회사마다 다름). "ERP"와 함께 보기로 내지 않음
(구현 중 변경: 처음엔 "IS 담당"이었으나 원문 07-fourteen-buttons가 IF 메타를 만드는 사람을 **"IF 담당자"**로 부르므로 "IF 담당"으로. 회사마다 다른 출처는 `needs[].note`에 표시)

## 3. 칸 플레이

- 칸을 누르면 바로 카운트다운 → 낙하 (기존 엔진 그대로)
- 문제 = 버튼 카드 자동 생성 4종 + `questionIds`의 기존 문제, **최대 6개**
  | 종류 | 블록 문구 | 정답 | 오답 출처 |
  |---|---|---|---|
  | holds | "불출 → 손에 쥐는 것?" | `holds` | 다른 칸의 `holds` |
  | needs | "불출에 필요한 것?" | `needs` 중 하나의 `item` | 다른 칸의 `needs.item` (이 칸 것 제외) |
  | giver | "BOM.QTY_PER는 누가?" | 그 `giver` | giver 표준 이름 중 나머지 |
  | next | "MAT_ISSUE를 다음에 받는 건?" | `next` | 다른 칸의 `next` |
- 카드 = 버튼 카드 (다섯 줄 표 + 사슬 그림: `앞 칸 ─(받은 것)→ [이 칸] ─(넘기는 것)→ 다음 칸`)
- 별: 정답률 90% 이상 ⭐⭐⭐ · 70% ⭐⭐ · 그 외 클리어 ⭐ · 게임 오버 0개. 더 좋을 때만 저장
- 칸이 끝나면 결과 화면 대신 **지도로 돌아가 토큰 이동 연출** → 결과는 지도 위 작은 토스트

## 4. 재미 연출
| 연출 | 내용 |
|---|---|
| 오더 토큰 | 칸 클리어 → 다음 칸으로 0.6초 이동 (CSS transform) + 효과음 `spawn` |
| ★ 봉투 | ★ 칸 클리어 → ✉️가 ERP 칸으로 포물선 비행 + 효과음 `comboMilestone` |
| 바퀴 완성 | 지도 전체 반짝임 + 꽃가루 + "2바퀴: 새 버튼 3개가 공장에 들어왔습니다!" |

## 5. 사건 파일 (3바퀴)
| 사건 | 깜빡이는 칸 | 문제 (기존 3판 문제 재사용) |
|---|---|---|
| "ERP엔 있는데 MES엔 없어요" | 수신 | `recv-missing-*`, `diag-erp-only` |
| "MES에선 했는데 ERP에 없어요" | 실적(★) | `diag-mes-only`, `send-500`, `send-retry-count` |
| "ERP에 두 번 들어갔어요" | 입고(★) | `diag-twice`, `send-p-reset-risk`, `send-p-first` |
| "버튼이 안 눌려요" | 착수 | `light-why-disabled`, `light-released-open` |

## 6. 용어 도감
- 대상: 버튼 카드 + 4판 용어 카드 + 직접 쓴 문제 카드
- 수집 조건: 그 카드의 문제를 **힌트 없이** 한 번 맞힘
- 저장: `mtg.dex.{팩}` = 모은 카드 id 목록
- 화면: 지도 위 "📖 12/50" → 카드 목록 (모은 것은 진하게, 아직은 실루엣 "???")

## 7. 구조 변경
| 파일 | 변경 |
|---|---|
| `core/node-questions.ts` (새) | 버튼 카드 → 4종 문제 생성 (순수) |
| `core/types.ts` | `ButtonCard`, `MapData`, `QuestionKind`에 `holds`·`needs`·`giver`·`next` |
| `content-loader/schema.ts`·`load-pack.ts` | `map.json` 검증: 칸 id 중복, `questionIds` 존재, giver 표준 이름, 정답이 카드에 |
| `map-progress.ts` (새) | 별·바퀴 해금·다음 칸·도감 계산 (순수) |
| `ui/map-screen.ts` (새) | 지도 화면 |
| `app.ts` | phase에 `map` 추가: 지도 → 칸 플레이 → 지도. 기존 타이틀은 "용어 연습장"으로 |
| `PackSession` | 칸별 별·도감 저장 |

## 7-1. 구현 중 변경 (2026-12-05, 분석에서 대조)

| # | Design 원문 | 구현 | 이유 |
|---|---|---|---|
| C1 | 3장 "결과 화면 대신 지도로 돌아가 토큰 이동 → 결과는 지도 위 토스트" | **결과 화면 유지**(틀린 카드 복습 때문). 대신 버튼이 "공장 지도로 (Esc)", 최고 점수 줄 자리에 **"받은 별 ★★☆"**(사건은 "해결/미해결"). 지도로 돌아가면 토큰 이동 | 틀린 카드를 눌러 다시 보는 흐름(카드 학습 루프)을 잃지 않기 위해. 지도에는 최고 점수가 없어 "신기록"이 매번 뜨는 문제도 막음 |
| C2 | 1장 "다 밝혔으면 ▶ 다음 바퀴" | 바퀴를 다 밝히는 순간 다음 바퀴가 지도에 나타나고, 버튼은 그 바퀴의 **새 칸**("▶ 다음 칸: S3 점검")을 가리킴. 마지막엔 "▶ 다음 사건: …", 완주하면 "🏆 공장 완주!" | 버튼이 늘 "다음에 할 칸 하나"를 말해 주는 편이 단순 |
| C3 | 3장 needs 문구 "불출에 필요한 것?", 오답 = 다른 칸 needs | 문구 "S3 불출 ← 직접 필요한 것?". 오답 1순위 = **이 버튼이나 뒤 버튼이 만드는 것**(아직 없으므로 확실한 오답), 모자라면 다른 칸 재료 | 다른 칸 재료를 아무거나 오답으로 쓰면 "간접적으로는 그것도 필요한데?" 반론이 생김 |
| C4 | 3장 next 오답 = 다른 칸 next | 정답과 **같은 단계(S4 등)로 시작하는** 다른 칸 next는 오답에서 뺌 | 점검·배치·불출의 다음이 모두 "S4 착수…"라 헷갈림 |
| C5 | 3장 giver 문구 "BOM.QTY_PER는 누가?" | "BOM.QTY_PER ← 누가?" + 끝 괄호 설명은 블록에서 뺌("INSPECTION.PASS_QTY (합격 수량)" → "INSPECTION.PASS_QTY") | 블록은 3줄까지 — 괄호까지 넣으면 "← 누가?"가 잘림. 전체는 카드에 있음 |
| C6 | 5장 사건 문제 | `inc-recv-missing`: diag-erp-only · recv-missing-flag · recv-missing-retry · recv-missing-fix / `inc-mes-only`: diag-mes-only · send-500 · send-retry-count / `inc-twice`: diag-twice · **send-p-stuck** · send-p-reset-risk · send-p-first / `inc-disabled`: light-why-disabled · light-released-open · **light-one-order** | 굵은 2개 추가: P 고착(두 번 들어가는 원인), 한 번에 1개 진행(버튼이 안 눌리는 원인). 2장 "(5장)"은 5장 표의 4건이 맞음 |
| C7 | 6장 저장 `mtg.dex.{팩}` · 7장 `PackSession`에 저장 | 별·사건·도감을 한 기록 `mtg.map.{팩}`에 저장, 담당은 새 `MapMode`(`src/map-mode.ts`) | 진행 세 가지가 함께 바뀌므로 한 번에 저장. PackSession은 연습장(팩·판) 전용으로 둠 |
| C8 | 7장 구조 | 추가 파일: `content-loader/check-map.ts`(지도 교차 검사), `ui/button-card.ts`, `ui/dex-screen.ts`, `app-overlay.ts`(오버레이 연결 — app.ts 300줄 기준) | 파일 크기 기준 |
| C9 | 2장 예시 id `s3-issue` | 칸 id는 `btn-issue` 형식 | `s3-issue`는 이미 직접 쓴 문제 id — 중복 검사에 걸림 |
| C10 | (없음) | 지도 판에서는 보기 칸의 분류 아이콘을 끔 | 보기가 분류가 아니라서 "ERP" 칸에만 🏢가 붙는 착시 |

## 7-2. v0.6 추가 — S1 기준정보 칸 · S0 "SO 아님" (Plan FM-09·10)

**WHY**: 카드 여러 장이 "← 기준정보 담당"(BOM·ROUTING·WORKER)을 가리키는데 그 출처 칸이 지도에 없었다. S0이 SO(판매오더)로 읽히는 혼동도 막는다.

| 항목 | 내용 |
|---|---|
| 칸 `btn-master` | label "S1 기준정보", 📚, MES. 1바퀴·2바퀴 모두 S0 바로 다음 (1바퀴 8칸 = 4×2, 2바퀴 11칸 = 4×3) |
| holds | "ITEM·BOM·ROUTING·EQUIPMENT·WORKER (시작할 때 DB에 이미 있음)" |
| needs | 품목·BOM·공정(ROUTING) ← 기준정보 담당 / 설비(EQUIPMENT)·작업자(WORKER) 명부 ← 기준정보 담당 (note: 이 앱은 시드, 실무 담당은 회사마다 다름) |
| next | "S3 불출(BOM) · 점검·배치(ROUTING·WORKER) · S4 착수(ROUTING)" |
| can | "버튼 없음 — 표 펼치기만 (게이트 아님)" |
| 근거 | mes-plus2 `index.html` S1 카드 · `07-fourteen-buttons` ① 초기화 |
| 새 문제 (stage 1) | `s1-no-button` S1에 버튼? / `s1-master-tables` BOM은 누가 읽나 / `s0-not-so` S0 = SO? |
| `ButtonCard.caution?` (새 필드) | 카드 맨 위 "⚠ 헷갈림 주의" 줄. S0: "S0(숫자 0) — 판매오더(SO) 아님, 생산오더(AUFNR)" |
| next 오답 규칙 보강 | 정답과 **같은 버튼 이름(불출·확정 등)이나 같은 S 번호를 하나라도 언급**하는 다른 칸 next는 오답에서 뺌 (S1의 "불출·점검·배치"와 확정의 "준비 3종: 불출·점검·배치"가 서로 오답이 되는 것을 막음 — C4 확장) |

## 7-3. v0.6.1 지도 논리 바로잡기 (Plan FM-11~14)

**WHY**: 지도 그림이 "오더가 기준정보를 지나간다"·"불출 다음에 점검"·"봉투가 오더생성으로 간다"로 읽혀 틀린 사슬을 가르침. 도감은 다른 팩 카드를 잘못 모음

| 항목 | 설계 |
|---|---|
| `map.baseIds?` (새) | 사슬 밖 바탕 칸 id (`["btn-master"]`). `laps.nodeIds`에서는 뺌 |
| 바퀴 밝히기 | `lapLit` = 바탕 칸 + 그 바퀴 칸이 모두 별 1개 이상 |
| "▶ 다음" | 바탕 칸 중 별 0개 → 바퀴 칸 중 별 0개 → 사건 → 완주 |
| 🚚 토큰 | 사슬 칸에만: 바퀴에서 별 0개인 첫 칸 (다음 목표가 바탕이어도 토큰은 사슬 첫 빈 칸에서 대기). 바탕 칸을 깨도 토큰은 움직이지 않음 |
| `map.groups?` (새) | 순서 없는 묶음 `[["btn-issue","btn-check","btn-assign"]]`. 지도에서 같은 묶음끼리 이어진 칸 사이는 "＋", 묶음 칸에 "순서 없음" 꼬리표 |
| 바탕 줄 화면 | 사슬 격자 위: 왼쪽 "바탕" 라벨 + 바탕 칸 (오른쪽 "🏢 ERP" 표지는 v0.7.2 erp-zone에서 S0 둘레 ERP 구역으로 옮김) |
| ★ 봉투 | ★ 칸 → `data-erp` (v0.7.2부터 S0 둘레 ERP 구역) |
| 도감 | `MapMode.collect(cardId, packId)` — 지도 팩 id일 때만 모음. 앱은 지금 판의 팩 id를 넘김 (지도 판 = 지도 팩, 연습장 = 고른 팩) |
| 검사 | `checkMap`: baseIds·groups의 id가 칸에 있어야 함, 바탕 칸이 바퀴에 또 있으면 오류 |
| 문구 | ko "바탕"·"순서 없음" / en "Base"·"Any order" |

**7-3 구현 중 변경 (실측으로 찾음, 분석 6-2)**
- "＋"는 작은 글자로는 안 보여 초록 동그라미로. ▼ 연결은 칸 아래 **오른쪽 끝**으로 (가운데 위에 서는 토큰과 겹침)
- 🚚 토큰은 칸 **왼쪽 위**에 (폭 390에서 "＋"와 겹침), 폭 360 미만은 "AUFNR" 이름표 숨김 (폭 320에서 겹침)
- "▶ 다음" 주 버튼은 패널 아래에 붙음(sticky) — 바탕 줄이 생기며 휴대폰에서 버튼이 화면 밖으로 밀림
- `MapMode.collectFrom(round, 연습장 팩 id, 카드 id)` — 팩 id 판단을 MapMode로 (app.ts 300줄)

## 8. 구현 순서
1. 버튼 카드 초안 10개 (`map.json`) — mes-plus2 `07-fourteen-buttons-dissected.md` 원문 기준 → **준 확정**
2. `node-questions` + 검증 + 테스트
3. `map-progress` + 테스트
4. 지도 화면 + 칸 플레이 연결 (브라우저 확인)
5. 토큰·봉투·바퀴 연출
6. 사건 파일, 도감
7. 브라우저 전체 확인 → 분석 100%
