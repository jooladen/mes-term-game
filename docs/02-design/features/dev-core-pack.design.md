# dev-core-pack Design Document (v0.4)

> **Plan**: `docs/01-plan/features/dev-core-pack.plan.md` · **Date**: 2026-12-05 · **Status**: Draft (준 확인 대기)

## 0. WHY / WHAT
- **WHY**: 개발자 필수 지식(필수1·2·3)은 흐름이라 직접 쓴 문제가 필요하고, ERP·IS 같은 MES 바깥 시스템이 화면에서 구분돼야 회의에서 바로 쓸 수 있다.
- **WHAT**: 같은 엔진에 "개발자 필수" 팩(4판)을 추가. 직접 쓴 문제지, 팩 선반·판 버튼, 시스템 배지·★·흐름 그림.

## 1. 판 구성 (Plan 그대로)

| 판 | 출처 | 문제 방식 |
|---|---|---|
| 1판 필수1 | `07-1.필수1.md` | 직접 쓴 문제 |
| 2판 필수2 | `07-2.필수2.md` | 직접 쓴 문제 |
| 3판 필수3 | `07-3.필수3.md` | 직접 쓴 문제 |
| 4판 개발자 용어 | 1~3판에 나온 용어 | 용어 카드 → 자동 생성 (+ 필요 시 직접 쓴 문제) |

**콘텐츠 규칙**: "다음 버튼은?" 같은 순서 문제는 2판에서만, 10줄 실제 사슬 기준으로 낸다. (1판의 7줄은 외우기용으로 줄인 사슬이라 "S3 불출 다음"이 실제와 다름)

## 2. 직접 쓴 문제지 (`content/packs/{팩}/questions.json`, 선택 파일)

| 필드 | 필수 | 설명 |
|---|:---:|---|
| `id` | ✅ | 고유 id (영문 kebab) |
| `stage` | ✅ | 판 번호 |
| `prompt` | ✅ | 블록 문구 (짧게. 예: "S5 실적 → 테이블?") |
| `answer` | ✅ | 정답 |
| `distractors` | ✅ | 오답 정확히 3개 |
| `explain` | ✅ | 해설 카드 본문. **`answer` 글자를 반드시 포함** (카드에 정답 원칙) |
| `system` | 선택 | `ERP` · `IS` · `MES` — 블록·카드 배지 |
| `toErp` | 선택 | `true`면 ★ (ERP로 보냄) |
| `flow` | 선택 | `receive`(ERP → IS → MES) · `send`(MES ─★→ IS → ERP) — 카드 흐름 그림 |
| `source` | ✅ | 출처 (예: "필수1 ① 사슬") |

**검증 (load-pack 교차 검사)**: id 중복 금지 (용어 id와도), `stage`가 팩에 존재, 오답 3개 서로 다름, 정답이 오답에 없음, `explain`에 `answer` 포함.

## 3. 타입·생성기 변경

| 대상 | 변경 |
|---|---|
| `Question.termId` → **`cardId`** | 문제가 가리키는 카드(용어 카드 또는 문제 카드). `wrongTermIds` → `wrongCardIds`. 8개 파일 29곳 일괄 변경 |
| `QuestionKind` | `"authored"` 추가 → 블록 배지 문구 "필수" |
| `Question` 선택 필드 | `system?`, `toErp?`, `flow?` |
| `AuthoredQuestion` 타입 | 2장 필드 |
| `buildAuthoredQuestions(items, rng)` | 보기 4개를 섞고 정답 위치 계산 (순수 함수) |
| `classicFall.buildRound` | 입력에 `authored` 추가 → 자동 생성 + 직접 쓴 문제를 합쳐 반환 |
| `Term.output` / `Term.inputs` | **선택**으로 변경. 없으면 그 용어의 관계 문제를 만들지 않고 카드에서 그 줄을 숨김 (4판 용어 중 Input·Output이 어색한 것용, Plan DP-07). Output = 이름 금지 규칙은 Output이 있을 때만 |

## 4. 팩 묶음 (`content-loader/registry.ts`)
- `import.meta.glob`으로 `content/packs/*/pack.json`, `terms.json`, `questions.json`(없으면 빈 목록)을 모두 읽어 팩별 `loadPack` 실행
- 결과: `LoadedPack = { pack, terms, questions }[]`. 하나라도 실패하면 오류 화면 (팩 id 포함)
- `scripts/validate-content.ts`: 인자 없으면 **모든 팩** 검사

## 5. "개발자 필수" 팩 설정 (`content/packs/dev-core/pack.json`)

| 항목 | 값 |
|---|---|
| `id` / `title` | `dev-core` / 개발자 필수 |
| `brand` | 제목 TERM DROP, 부제 "개발자 필수 — 버튼·테이블·ERP 연계" |
| `categories` (4판 분류 4칸) | 🏢 ERP · 🔀 IS · 📥 MES 인터페이스 · 🏭 MES 현장 |
| `stages` | 1 필수1 · 2 필수2 · 3 필수3 · 4 개발자 용어 |
| `icon` (선반 표시용, 팩 단위 새 필드) | 🧑‍💻 (MES 기본 용어 팩은 🏭) |

## 6. 화면

### 6.1 타이틀: 팩 선반 + 판 버튼
```
            TERM DROP
 ┌─────────────────┐ ┌─────────────────┐
 │ 🏭 MES 기본 용어  │ │ 🧑‍💻 개발자 필수   │   ← 클릭 / ← → 키
 │ 1판             │ │ 4판             │
 └─────────────────┘ └─────────────────┘
  [1판 · A] [2판 · –] [3판 · –] [4판 · –]   ← 클릭 / 1~4 키, 모두 열림, 판별 최고 등급
              [ 시작 (Enter) ]
```
- 마지막으로 고른 팩·판 저장: `mtg.pack`, `mtg.stage.{팩}`
- 판별 최고 등급 저장: `mtg.grade.{팩}.{판}` (S > A > B > C, 더 좋을 때만 갱신)
- 부제·소개·대기 블록·칸 아이콘은 고른 팩 기준으로 바뀜

### 6.2 블록 배지·★
- 블록 왼쪽 위: 시스템 칩 `ERP`(주황 `#f59e0b`) · `IS`(보라 `#a78bfa`) · `MES`(하늘 `#38bdf8`)
- 블록 오른쪽 위: `toErp`면 ★ (노랑)
- 위쪽 가운데 종류 배지: 직접 쓴 문제는 "필수"

### 6.3 문제 카드 (직접 쓴 문제)
| 줄 | 내용 |
|---|---|
| 제목 | `prompt` + 시스템 칩 + ★ |
| 정답 | `answer` (강조) |
| 해설 | `explain` |
| 흐름 그림 | `flow`가 있으면: 칩 3개를 화살표로. 송신이면 MES 다음 화살표에 ★ |
| 출처 | `source` |

플레이 중이면 기존처럼 "힌트 사용" 안내가 맨 위에 붙는다.

## 7. 테스트 계획

| 대상 | 케이스 |
|---|---|
| `buildAuthoredQuestions` | 보기 4개·정답 위치·섞임, 선택 필드 전달 |
| 검증 | 오답 중복·정답이 오답에·explain에 정답 없음·없는 판 → 오류 |
| `Term` 선택 필드 | Output·Input 없으면 관계 문제 없음, 카드 줄 숨김, 검증 통과 |
| registry | 팩 2개 로딩, questions.json 없으면 빈 목록 |
| 실제 콘텐츠 | dev-core: 모든 문제 정답이 카드에 / 판 1~4 모두 문제 있음 / 글꼴 범위 |
| 선반·판 | 마지막 선택 기억, 등급 갱신 규칙 (순수 함수) |
| 회귀 | MES 기본 용어 팩 기존 테스트 전부 통과 |

## 7-1. 구현 중 변경 (브라우저 검증에서 발견)

| 내용 | 이유 |
|---|---|
| `import.meta.glob` 옵션을 **객체 리터럴로 직접** 작성 + 실제 glob을 부르는 테스트 추가 | 옵션을 변수로 빼면 Vite가 처리하지 못해 게임이 뜨지 않음. 빌드는 "성공"으로 나와서 빌드만으로는 못 잡음 |
| 팩 아이콘 🧑‍💻 → 💻 | 합성 이모지가 Windows에서 두 개로 갈라져 보임 |
| HUD 판 제목은 남는 폭만 쓰고 잘림, 점수 묶음은 줄바꿈 금지 | 긴 판 제목에서 점수가 두 줄로 밀림 |
| 긴 단어는 밑줄(_) 뒤에서 먼저 끊기 (`render/text.ts`) | 테이블 이름이 글자 중간에서 끊김 (IF_PROD_OR / DER) |
| 2판 "입고 때 같이 바뀌는 것?" → "입고 때 늘어나는 재고?" | 보기가 4줄로 넘침. 오답 "창고 재고(+)"는 완제품 창고와 혼동될 수 있어 "창고 재고(−)"로 |
| "다음 버튼은?" 순서 문제 대신 "착수가 열리려면?" | 불출·점검·배치는 순서가 아니라 동시에 열리는 3개 (필수2 ②) |
| `PackSession`(`pack-session.ts`), `play-content.ts`, `ui/title-screen.ts`, `ui/question-card.ts`, `render/block-marks.ts` 분리 | 파일 300줄 기준 |
| 문제 id `send-history` → `send-history-when` | 용어 id와 겹침 (검증이 잡음) |

## 8. 구현 순서
1. `termId` → `cardId` 이름 변경 (회귀 테스트로 확인)
2. 타입·스키마·생성기 (직접 쓴 문제, 선택 Output/Input)
3. 팩 묶음(registry) + validate 전체 팩
4. dev-core 팩 설정 + **문제 초안 (앨리) → 준 확정**
5. 선반·판 화면, 배지·★, 문제 카드·흐름 그림
6. 테스트 · 브라우저 검증 · 분석 100%
