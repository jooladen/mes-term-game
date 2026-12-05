# master-data-source Design Document (v0.7.7)

> **Plan**: `docs/01-plan/features/master-data-source.plan.md` · **Date**: 2026-12-05 · **Status**: Approved

## 0. WHY / WHAT
- **WHY**: 게임이 "BOM은 ERP가 아니라 기준정보 담당"이라고 가르침 — 공식(ERP가 원본)과 반대
- **WHAT**: 표준 이름 교체 + 헷갈리는 오답 제외

## 1. 데이터 — `content/packs/dev-core(-en)/map.json`
| 칸 | 항목 | 누가 (전 → 후) | 메모 |
|---|---|---|---|
| S0 | 품목 (FG_ITEM) | 기준정보 담당 → 기준정보 (ERP에서 받음) | 규칙 메모 |
| S1 | ITEM·BOM·ROUTING | 〃 | 규칙 메모 |
| S1 | EQUIPMENT·WORKER | 〃 | 규칙 메모 (옛 "시드로 넣음" 대체) |
| S3 불출 | BOM.QTY_PER | 〃 | 규칙 메모 |
| S3 점검 | ROUTING.EQUIP_CD | 〃 | 규칙 메모 |
| S3 배치 | ROUTING·WORKER | 〃 | 규칙 메모 |
| S4 착수 | 첫 공정 설비 (ROUTING) | 〃 | 규칙 메모 |
| S4 착수 | PBT·비가동·PRI | 기준정보 담당 → **현장** | "이 앱은 착수 화면에서 입력 — 회사마다 다름" |
- 규칙 메모 ko "이 앱에서는 ERP에서 받아 온다고 봄 — 회사마다 다름" / en "Treated as received from ERP in this app — varies by company"
- `givers` 첫 값 교체 (4개 유지)

## 2. "누가" 오답 — `src/core/node-questions.ts`
- `confusable(a, b)`: 두 이름의 핵심(소문자, `앞 버튼: `·`S3 ` 같은 머리 떼기)이 서로를 포함하면 true
  - `ERP` ⊂ `기준정보 (ERP에서 받음)` → 헷갈림 / `앞 버튼: S1 기준정보`의 핵심 `기준정보` ⊂ 정답 → 헷갈림
- `giverDistractors(answer, givers, others, prefix, rng)`: 1순위 = 표준 이름 중 헷갈리지 않는 것, 2순위 = 다른 칸 `prefix + label` 중 헷갈리지 않는 것 → 3개
- 다른 문제 종류(holds·needs·next)는 기존 `pickDistractors` 그대로

## 3. 화면 문구
- `legend.base` ko "MES에 깔린 기준정보 (품목·BOM·공정·설비·작업자). 이 앱에서는 ERP에서 받아 온다고 봄 — 회사마다 다름", en 대응
- `button-card.ts` 주석 예시 갱신

## 3-1. "어떻게" 문구 (v0.7.8)
- `legend.base` 한·영 + S1(`btn-master`) needs 메모 2개 한·영 = 같은 문장 (범례와 카드가 같은 말)
- 근거: SAP 변경 포인터 + 주기 job `RBDMIDOC`(예시 "자재는 하루 1번"), IS 경유는 실습장 구조(MES는 IS하고만 통신)
- 다른 칸(S0·S3·S4)의 메모는 짧은 문장 그대로 — 카드가 길어지지 않게

## 3-2. 기준정보 칸 위치 (v0.7.10, A안)
- `baseRow`: `[흐름 글 map.masterFlow]  ……  [🏭 MES / S1 기준정보 칸]` (세로 가운데 맞춤). 기준정보 칸이 없으면 흐름 글도 없음
- 고른 이유: 일반적 그림은 기준정보를 맨 아래 바닥층으로 깔지만(B안), 이 게임은 S1이 첫 판이라 위쪽이 맞음. 사슬 첫 칸으로 넣는 안(C)은 기준정보가 오더 흐름의 단계가 아니라 틀림
- 범례 표시 칸의 "기준정보"(`map.base`)는 그대로

## 4. 확인
- 보기 글자: 실제 글꼴로 블록 아래 보기 칸 폭(휴대폰 320·390, PC)에 맞는지 재기 — 넘치면 영문을 줄인다
