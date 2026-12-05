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

## 8. 구현 순서
1. 버튼 카드 초안 10개 (`map.json`) — mes-plus2 `07-fourteen-buttons-dissected.md` 원문 기준 → **준 확정**
2. `node-questions` + 검증 + 테스트
3. `map-progress` + 테스트
4. 지도 화면 + 칸 플레이 연결 (브라우저 확인)
5. 토큰·봉투·바퀴 연출
6. 사건 파일, 도감
7. 브라우저 전체 확인 → 분석 100%
