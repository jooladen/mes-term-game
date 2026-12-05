# mes-term-game Design Document

> **Summary**: v0.1 MVP 설계 — 파일 구조, 타입, 상수, 게임 규칙, 화면, 검증 방법
>
> **Plan**: `docs/01-plan/features/mes-term-game.plan.md` (v0.2)
> **Author**: 앨리 (준 승인: 2026-12-05 "진행해")
> **Date**: 2026-12-05
> **Status**: Approved

---

## 0. 목적과 산출물 (WHY / WHAT)

- **WHY**: 준이 MES 용어의 소속과 관계(Input·Output)를 "툭 튀어나오게" 외우도록, 재미있는 반복 장치를 만든다.
- **WHAT**: `pnpm dev`로 실행되고 `pnpm build` 결과(정적 파일)를 그대로 itch.io에 올릴 수 있는 1판짜리 웹 게임.

---

## 1. 기술 구성

| 항목 | 선택 |
|---|---|
| 런타임 | 브라우저 (PC Chrome 기준) |
| 언어 | TypeScript strict (`noUnusedLocals`, `noUnusedParameters`) — 이것이 lint |
| 빌드 / 개발 서버 | Vite, pnpm |
| 스타일 | Tailwind v4 (`@tailwindcss/vite`), `@custom-variant dark` — `<html class="dark">` 기본 |
| 검증 | Zod (content-loader에서만 사용) |
| 테스트 | Vitest (node 환경) + `@vitest/coverage-v8` |
| 스크립트 실행 | tsx (`pnpm validate:content`) |

### 1.1 pnpm 스크립트

| 명령 | 동작 |
|---|---|
| `pnpm dev` | 개발 서버 |
| `pnpm build` | typecheck 후 정적 빌드 (`dist/`) |
| `pnpm typecheck` | `tsc --noEmit` (lint 겸용) |
| `pnpm test` | Vitest 1회 실행 |
| `pnpm coverage` | core 커버리지 측정 |
| `pnpm validate:content` | 팩 검증 + 관계 문제 생성 가능성 검사. 오류·경고가 있으면 exit 1 |

---

## 2. 파일 구조

```
index.html
content/
  packs/mes-basic/pack.json     팩 정보, 분류 영역 4개, 판 목록
  packs/mes-basic/terms.json    용어 30개 (1판)
  i18n/ko.json                  화면 문구
src/
  core/                         브라우저 API 사용 금지
    types.ts                    Term, Pack, Question, GameState, Command 등
    constants.ts                게임 상수 (3장)
    rng.ts                      시드 가능한 난수 (테스트 재현용)
    question-factory.ts         용어 → 문제 생성, 관계 문제 생성 가능성 검사
    deck.ts                     섞기, 뽑기, 오답 재출제
    judge.ts                    판정 결과 계산 (점수, 연속, 바닥, 속도)
    game-state.ts               상태 생성, tick, 명령 처리
    modes/game-mode.ts          GameMode 타입 (교체 지점)
    modes/classic-fall.ts       A 모드 구현
  content-loader/
    schema.ts                   Zod 스키마
    load-pack.ts                검증 + 교차 검사 → 결과 또는 오류 목록
  platform/
    storage.ts                  StoragePort + localStorage 구현(실패 시 메모리)
    input.ts                    키보드 → Command 변환
  render/
    layout.ts                   화면 좌표 계산, 클릭 판정 (순수 함수)
    canvas-renderer.ts          Canvas 그리기
  ui/
    i18n.ts                     문구 조회 + 변수 치환
    dom.ts                      오버레이 화면 빌더 (시작, 카드, 일시정지, 종료, 오류, 창 크기)
    hud.ts                      상단 HUD (점수, 최고, 연속, 테마 버튼)
    theme.ts                    다크/라이트 토글 + 저장
  app.ts                        GameApp — 화면 흐름(시작 → 플레이 → 종료), 게임 루프, 이벤트 연결
  main.ts                       팩 로딩 → 성공 시 GameApp 실행 / 실패 시 오류 화면
  styles.css                    Tailwind 진입점
scripts/
  validate-content.ts
tests/                          core·content-loader·layout·platform 단위 테스트
```

**의존 방향**: `ui`, `render`, `platform`, `content-loader` → `core`. `core`는 다른 레이어를 import하지 않는다. `app.ts`·`main.ts`만 모든 레이어를 안다. render와 ui가 함께 쓰는 `Theme` 타입은 레이어 간 가로 의존을 막기 위해 `core/types`에 둔다.

**i18n 범위**: 플레이어가 보는 화면 문구는 모두 `content/i18n/ko.json`에서 읽는다. 팩 검증 오류 메시지(팩 작성자용 진단, `validate:content`와 오류 화면 공용)와 Zod 기본 메시지는 i18n 대상에서 제외한다.

---

## 3. 상수 (`core/constants.ts`)

| 이름 | 값 | 의미 |
|---|---|---|
| `LANE_COUNT` | 4 | 칸 수 (팩의 분류 영역 수와 일치해야 함) |
| `FIELD_ROWS` | 12 | 낙하 영역 높이(행) |
| `FLOOR_LIMIT` | 8 | 바닥이 이 행 수에 도달하면 게임 오버 |
| `COMBO_FOR_FLOOR_DOWN` | 5 | 연속 정답 이 수마다 바닥 1칸 하강 |
| `BASE_SPEED.classify` | 1.0 행/초 | 분류 문제 기본 낙하 속도 |
| `BASE_SPEED.relation` | 0.6 행/초 | 관계 문제 기본 낙하 속도 (읽을 거리 많음) |
| `SPEED_STEP_PER_CORRECT` | 0.03 | 정답 1개당 속도 배율 증가 |
| `MAX_SPEED_MULTIPLIER` | 1.8 | 속도 배율 상한 |
| `POINTS_BASE` | 100 | 정답 기본 점수 |
| `POINTS_PER_COMBO` | 10 | 연속 정답 1당 추가 점수 |
| `FEEDBACK_MS.correct` | 400 | 정답 피드백 시간 |
| `FEEDBACK_MS.wrong` | 1200 | 오답 피드백 시간 (정답 칸 보여주기) |
| `REQUEUE_GAP.min` / `.max` | 2 / 5 | 오답 재출제 위치 (지금부터 몇 문제 뒤) |
| `COUNTDOWN_MS` | 3000 | 3·2·1 카운트다운 |
| `MIN_VIEWPORT` | 560 × 640 | 이보다 작으면 "창을 키워주세요" |

---

## 4. 데이터 모델

### 4.1 Pack (`pack.json`)
| 필드 | 설명 |
|---|---|
| `id`, `title`, `version` | 팩 식별 |
| `categories[]` | `{ id, label }` 정확히 `LANE_COUNT`개. 칸 순서 = 배열 순서 |
| `stages[]` | `{ stage, title }` |

### 4.2 Term (`terms.json`)
| 필드 | 설명 |
|---|---|
| `id` | 고유 id (영문 kebab) |
| `name`, `nameEn` | 표준 이름, 영문 |
| `category` | `pack.categories[].id` 중 하나 |
| `does` | 하는 일 (한 문장) |
| `output` | 이 용어가 만들어 내는 것 |
| `inputs[]` | 필요한 것 (1개 이상) |
| `owner` | 누가 만들고 쓰나 |
| `aliases[]` | 현장 별칭 (회사마다 다름) |
| `why` | 왜 필요 (없으면 무엇이 깨지나) |
| `source` | 근거 (예: "ISA-95 분류 + 일반 MES 관행 — 준 확정 필요") |
| `stage` | 판 번호 |

교차 검사 (load-pack): id 중복 금지, `category`가 팩에 존재, `stage`가 팩에 존재, `categories` 길이 = `LANE_COUNT`, `output`이 `name`과 같으면 오류 (2026-12-05 전수 검사 `docs/03-analysis/terms-audit.md`에서 추가).

**카드 원칙**: 모든 문제의 정답은 그 용어 카드(소속 / Input / Output)에 반드시 그대로 있어야 한다. 실제 팩으로 자동 테스트한다. 답이 문제에 보이는 쉬운 문제는 허용한다 (Plan 1.6).

### 4.3 Question
`{ id, kind: 'classify' | 'input' | 'output', termId, prompt, choices: 4개, answerIndex }`

### 4.4 GameState (요약)
| 필드 | 설명 |
|---|---|
| `status` | `countdown` → `falling` ⇄ `paused` → `resolving` → `falling` … → `stageClear` / `gameOver` |
| `countdownMs` | 남은 카운트다운 |
| `deck` | 남은 문제 |
| `current` | `{ question, lane: number \| null, y, hinted }` — `lane = null`은 "아직 칸 선택 안 함", `hinted`는 카드를 열었는지 |
| `floorRows`, `score`, `combo`, `maxCombo`, `correctCount`, `answeredCount` | 진행 값 |
| `speedMultiplier` | `min(MAX, 1 + correctCount × STEP)` |
| `wrongTermIds[]` | 틀린 용어 (중복 없음, 게임 오버·클리어 화면용) |
| `feedback` | `{ correct, chosenLane, answerIndex, remainingMs }` |
| `pause` | `{ reason: 'card' \| 'hidden' \| 'user', termId? }` |

---

## 5. 게임 규칙 (core)

### 5.1 문제 생성 (`question-factory`)
- 용어 1개당 **분류 문제 1개 + 관계 문제 1개**.
- 분류: prompt = 용어 이름, choices = 팩 분류 라벨(고정 순서), answer = 소속 칸.
- 관계: Input / Output 중 하나를 난수로 고름. 고른 쪽이 불가능하면 다른 쪽 시도. 둘 다 불가능하면 issue 기록 후 건너뜀.
  - Input 문제: 정답 = 이 용어의 inputs 중 하나. 오답 후보 = 모든 용어의 inputs + output 합집합 − (이 용어의 inputs ∪ output).
  - Output 문제: 정답 = output. 오답 후보 = 다른 용어들의 output − (이 용어의 inputs ∪ output).
  - 오답 3개를 무작위로 뽑고, 4개 보기를 섞는다.
- `checkRelationFeasibility(terms)`: 모든 용어에 대해 Input·Output 문제가 **둘 다** 만들어지는지 검사 → issue 목록 (`validate:content`가 사용).
- prompt 문구는 core가 직접 쓰지 않고 템플릿(`{name}`)을 인자로 받는다 (i18n).

### 5.2 덱 (`deck`)
- 생성 시 전체 섞기.
- 오답 재출제: 현재 위치에서 `REQUEUE_GAP` 범위의 무작위 위치에 다시 넣음 (남은 문제가 적으면 맨 뒤).

### 5.3 진행 (`game-state`)
| 상황 | 결과 |
|---|---|
| `countdown` 종료 | 첫 문제 출현 → `falling` |
| `falling` 중 tick | `y += 속도 × 배율 × dt` |
| 블록이 착지 위치 도달 (`y ≥ FIELD_ROWS − floorRows − 1`) | `lane`이 있으면 그 칸으로 판정, `null`이면 오답(시간 초과) |
| `left` / `right` | `lane = null`이면 각각 1 / 2번 칸(가운데 두 칸)으로, 아니면 한 칸 이동 (끝에서 멈춤) |
| `drop` | 현재 칸으로 즉시 착지. `lane = null`이면 무시 |
| `choose(n)` | n번 칸으로 옮기고 즉시 착지 |
| 정답 | 점수 `POINTS_BASE + combo × POINTS_PER_COMBO`, combo+1, correctCount+1, combo가 5의 배수이고 바닥 > 0이면 바닥 −1 |
| 오답 / 시간 초과 | combo=0, 바닥 +1, 덱에 재출제, wrongTermIds 추가 |
| `resolving` 종료 | 바닥 ≥ `FLOOR_LIMIT` → `gameOver` / 덱이 비었음 → GameMode의 판 종료 처리 → `stageClear` / 그 외 다음 문제 |
| `openCard` | `falling`일 때만: `paused(card, 현재 용어)` + 현재 블록 `hinted = true` |
| 힌트 사용 문제를 맞힘 | 점수·연속·속도 변화 없음, 답한 수만 +1, 틀린 용어 목록에 추가, 덱에 재출제 (카드에 정답이 보이므로 공정성 유지. 구현 중 브라우저 검증에서 발견해 추가) |
| `pause(reason)` | `falling` 또는 `countdown`일 때만 `paused` |
| `closeCard` / `resume` | `paused` → 이전 상태(`falling`/`countdown`) |

### 5.4 GameMode (교체 지점)
- `GameMode = { id, buildRound(입력) → { questions, issues }, onStageEnd(state) → 'stageClear' }`
- MVP: `classicFall` 하나. B 모드는 `onStageEnd`에서 퀴즈 단계를 반환하는 구현으로 추가한다.

---

## 6. 화면

### 6.1 레이아웃
- 상단 HUD(HTML): 판 제목, 점수, 최고 점수, 연속 정답, 테마 토글
- 가운데 Canvas (논리 크기 480 × 640): 낙하 영역 12행 + 하단 칸 라벨 영역 96px
- 칸 라벨: 보기 문구, 번호(1~4) 표시, 긴 문구는 줄바꿈 (최대 3줄)
- 블록: 칸 폭 − 여백, 1.4행 높이, 문구 최대 3줄 ("설비 모니터링의 Input은?"이 3줄). `lane = null`이면 영역 가운데
- 줄바꿈: 띄어쓰기 단위. 한 단어가 칸보다 넓을 때만 글자 단위로 자름. 최대 줄 수 초과 시 마지막 줄 끝을 …로

### 6.2 클릭 판정 (`layout.hitTest`)
- 블록 사각형 + 여유 범위 12px(`BLOCK_HIT_SLOP`) 안 → `card`
- 하단 라벨 영역의 칸 → `{ lane }`
- 그 외 낙하 영역, 영역 밖 → `null`
- (구현 중 변경) 처음에는 낙하 영역 어디를 눌러도 칸 선택이었으나, 브라우저 검증에서 움직이는 블록을 누르려던 클릭이 빗나가 오답이 되는 문제가 확인되어 라벨 영역으로 한정함

### 6.3 피드백
- 정답: 고른 칸 초록 강조
- 오답: 고른 칸 빨강 + 정답 칸 초록 + 화면 흔들림 (남은 피드백 시간에 비례)
- 바닥: 회색 줄무늬 행

### 6.4 오버레이 (HTML)
| 화면 | 내용 |
|---|---|
| 시작 | 게임 제목, 판 제목, 조작법, "시작" 버튼 (Enter) |
| 카운트다운 | Canvas 가운데 3·2·1 |
| 인물 카드 | 플레이 중이면 상단에 "힌트 사용" 안내. 표준 이름, 영문, 소속, 하는 일, Output, Input, 누가, 현장 별칭, 왜 필요, 근거. 닫기 (Esc / Enter / 버튼) |
| 일시정지 | "계속하기" 버튼 (탭 복귀·P키) |
| 판 클리어 | 점수, 최고 점수(신기록 표시), 최대 연속, 틀린 용어 목록, "다시 하기" |
| 게임 오버 | 위와 같음 + "게임 오버" |
| 오류 | "용어 파일 오류" + `[항목 id] 필드: 메시지` 목록 |
| 창 크기 | "창을 키워주세요" |

### 6.5 조작
| 입력 | 명령 |
|---|---|
| ← / → | left / right |
| ↓ / Space | drop |
| 1 ~ 4 | choose |
| C | openCard |
| Esc | 카드 닫기, 일시정지 중이면 계속, 낙하 중이면 일시정지 |
| P | 일시정지 / 계속 |
| Enter | 시작 / 카드 닫기 / 다시 하기 |
| 클릭 | hitTest 결과에 따라 card 또는 choose |

---

## 7. 플랫폼

- `StoragePort = { get(key) → string | null, set(key, value) }`. localStorage 접근이 예외를 던지면 메모리 저장으로 대체 (세션 동안 유지).
- 키: `mtg.theme`, `mtg.best.{packId}.{stage}`
- 탭 숨김(`visibilitychange`) → `pause('hidden')`
- 창 크기 감시(`resize`) → `MIN_VIEWPORT` 미만이면 안내 오버레이, 게임은 `pause('user')`

---

## 8. 실패 처리 (Plan 8.5 구현 매핑)

| Plan 실패 지도 | 구현 위치 |
|---|---|
| 용어 파일 형식 오류 | `load-pack` → `main`이 오류 오버레이 표시 |
| 관계 문제 오답 보기 부족 | `question-factory` issue → 건너뜀 / `validate:content` exit 1 |
| 입력 없이 착지 | `game-state` 착지 처리 (`lane = null` → 오답) |
| 탭 전환 | `main` visibilitychange → `pause('hidden')` |
| localStorage 차단 | `platform/storage` 메모리 대체 |
| 창이 작음 | `main` resize 검사 → 안내 오버레이 |

---

## 9. 테스트 계획

| 대상 | 핵심 케이스 |
|---|---|
| `question-factory` | 분류 정답 칸 = 소속 / 관계 오답 보기에 실제 Input·Output이 섞이지 않음 / 후보 부족 시 issue |
| `deck` | 섞기 후 개수 보존 / 재출제 위치가 범위 안 / 남은 문제가 적으면 맨 뒤 |
| `judge` | 점수·연속 계산 / 5연속마다 바닥 하강(바닥 0이면 유지) / 속도 상한 |
| `game-state` | 카운트다운 → 낙하 / 시간 초과 = 오답 / choose 정답 / 재출제 / 판 클리어 / 게임 오버 / 카드·일시정지 상태 전이 |
| `layout` | 블록 클릭 = card / 칸 클릭 = lane / 영역 밖 = null |
| `load-pack` | 실제 팩 통과 / 형식 오류 시 `[항목 id] 필드` 메시지 / 교차 검사 |
| `storage` | localStorage 예외 시 메모리 대체 |
| 실제 콘텐츠 | 30개, 관계 문제 생성 issue 0건 |

**커버리지 목표**: `src/core` 80% 이상.

---

## 10. 구현 순서

1. 설정 파일 (package.json, tsconfig, vite.config, index.html, styles)
2. core (types → constants → rng → question-factory → deck → judge → game-state → modes)
3. content (pack, terms, i18n) + content-loader
4. platform, render, ui, main
5. scripts/validate-content
6. tests → typecheck → test → coverage → validate:content → build
7. 개발 서버에서 브라우저 직접 검증

---

## Version History

| Version | Date | Changes | Author |
|---|---|---|---|
| 0.1 | 2026-12-05 | 최초 작성 | 앨리 |
