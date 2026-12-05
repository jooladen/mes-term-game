# english-edition Design Document (v0.6 ⑤)

> **Plan**: `docs/01-plan/features/english-edition.plan.md` · **Date**: 2026-12-05 · **Status**: Approved (준 "진행해")

## 0. WHY / WHAT
- **WHY**: 판매 시장 확대. 팩 추가로 새 언어
- **WHAT**: en.json + 언어 전환 + 영문 팩 2개 + 용어 결정표

## 1. 구조
| 파일 | 변경 |
|---|---|
| `content/i18n/en.json` (새) | ko.json과 같은 키 |
| `ui/i18n.ts` | 사전 2개, `setLanguage`, `detectLanguage(saved, browser)`, en 사전 타입 = `Record<MessageKey, string>` (빠진 키는 typecheck 오류) |
| `core/types.ts` | `LANGUAGES = ["ko","en"]`, `Language`, `Pack.lang?`, `MapData.previousPrefix?` |
| `content-loader/schema.ts` | `pack.lang` (enum, 선택) · `map.previousPrefix` (선택) |
| `main.ts` | 언어 결정 → `setLanguage` → `<html lang>` → 그 언어 팩만 (없으면 전체) |
| `platform/storage` | `STORAGE_KEYS.lang = "mtg.lang"` |
| `index.html` + `ui/hud.ts` | `#lang-btn` ("EN" / "한") → `onToggleLanguage` |
| `app.ts` | 저장 후 `location.reload()` (모든 화면을 한 번에 새 언어로) |
| `core/node-questions.ts`, `content-loader/check-map.ts`, `ui/button-card.ts` | "앞 버튼: " 대신 `map.previousPrefix ?? "앞 버튼: "` |
| `content/packs/dev-core-en/` · `mes-basic-en/` (새) | 같은 id·같은 구조, `lang: "en"` |

진행 저장은 팩 id가 다르므로(`mtg.map.dev-core-en`) 언어별로 따로.

## 2. 용어 결정표 (EN-05)

규칙: ① ISA-95(IEC 62264)·SAP 표준 말 → ② 없으면 웹 검색 → ③ 그래도 애매하면 한국 현장 말 로마자

| 한국어 | 영어 | 근거 |
|---|---|---|
| 기준정보 | Master Data | ISA-95 활동 "Definition Management" — mes-plus2 시뮬레이터 표기 |
| 작업지시 | Work Order | ISA-95(2013 이전 판)·SAP·MES 공통. ISA-95 Part 3 2013판은 "Job Order"로 바꿈 → 카드에 표시 |
| 생산오더 | Production Order | SAP PP |
| 수신 / 송신 | Receive / Send | 이 앱 버튼 의미 그대로 |
| 확정 | Release | 이 앱 상태값 `RELEASED` |
| 불출 | Material Issue | SAP goods issue to order (BWART 261) · Infor MES 문서 "material issue" — 검색으로 확정, 로마자 불필요 |
| 점검 | Equipment Check | 테이블 `EQUIP_CHECK` |
| 배치 | Worker Assignment | 테이블 `WORKER_ASSIGN` |
| **착수** | **Chaksu** (start of production) | ISA-95·SAP에 1:1 표준 말을 검색으로 못 찾음 → 규칙 ③ 로마자 |
| 실적 | Confirmation | SAP production order confirmation (CO11N: yield·scrap) · ISA-95 "production response/performance" |
| 검사 | Inspection | 테이블 `INSPECTION` |
| 입고 (S7) | Goods Receipt | SAP goods receipt for order (BWART 101) |
| 신호등 | status light | 이 앱의 비유 (작업지시 상태 5칸) |
| 묶음 | bundle | 이 앱의 비유 (한 트랜잭션으로 함께 바뀌는 것) |
| 수신 누락 / P 고착 | missed receive / stuck at P | 이 앱의 진단 말 |
| 기준정보 담당 · IF 담당 · 현장 | Master data owner · Interface owner · Shop floor | 지도 "누가" 표준 이름 |
| 기준정보 (ERP에서 받음) | Master data (from ERP) | v0.7.7에서 "기준정보 담당"을 대체 (master-data-source) |

검색 출처: SAP Help "Goods Receipt for the Production Order" · "Material Consumption for the Process Order"(261), SAP Community CO11N yield/scrap, Infor MES docs, ISA-95 Part 3 2013 preview (Job Order 개명)

**현장 별칭(로마자)**: 한국 공장에서 쓰는 말을 카드 "현장 별칭"에 — 작지(jakji), 불출(bulchul), 착수(chaksu), 실적(siljeok), 입고(ipgo) 등

## 3. 화면 문구 원칙
- 블록 3줄 안: 물음은 짧게 ("S3 Material Issue → table?")
- 노드 문제: holds "{label} → you get?" · needs "{label} ← needs?" · giver "{item} ← who?" · next "{label} → next?" (위 배지 YOU GET·NEEDS·WHO·NEXT가 뜻을 보탬 — 아래 C2)
- 실습장 링크: "🧪 Try {step} in the simulator (Korean UI) ↗"

## 4. 구현 중 변경 (분석 5장)
| # | 원문 | 구현 | 이유 |
|---|---|---|---|
| C1 | (없음) | **글자 크기 자동 맞춤** `render/text.fitText`: 블록 15→13→12px, 보기 14→12→11px. 3줄에 들어가는 가장 큰 크기 | 영어는 같은 뜻이 한국어보다 넓어 100곳 가까이 3줄을 넘음(실측). 한국어는 기본 크기에 들어가 화면이 그대로 (전에 …로 잘리던 2곳만 작아짐) |
| C2 | 노드 문구 "← needs directly?" · "← who provides?" · "Who uses {label}'s result?" | "← needs?" · "← who?" · "{label} → next?" | 3줄 안. 블록 위 배지가 뜻을 보탬 |
| C3 | (없음) | `map.previousPrefix`는 trim하지 않음 | 스키마 `trim()`이 "Prev button: "의 끝 공백을 지워 지도 검사 8건 실패 — 검사가 잡음 |
| C4 | (없음) | HUD: 폭 640 미만 "최고" 숨김, 360 미만 "연속"도 숨김 | 언어 버튼이 생기며 휴대폰에서 판 제목이 31px(390)·4px(320)로 줄어듦 |
| C5 | (없음) | 6곳 문구 줄임 (예: Routing output "Op sequence · work centers · std times", 한국어 지도 "MOCK_SAP_ORDER (N인 행)") | 가장 작은 글자로도 3줄을 넘던 곳 (한국어 1곳 포함 — 원래 …로 잘리던 곳) |
| C6 | `app.ts` 언어 버튼 처리 | `platform/language.switchLanguage` · `ui/i18n.badgeLabels`로 분리 | app.ts 300줄 기준 |
