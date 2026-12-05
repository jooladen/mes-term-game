# first-impression Design Document (v0.3-A)

> **Plan**: `docs/01-plan/features/first-impression.plan.md` · **Date**: 2026-12-05 · **Status**: Approved

## 0. WHY / WHAT
- **WHY**: 판매 페이지 스크린샷과 처음 5초가 구매·플레이 여부를 정한다. 같은 게임을 다른 용어로 찍어 내려면 겉모습도 팩에서 와야 한다.
- **WHAT**: 타이틀 화면 + 대기 연출 + 칸 아이콘 + 내장 글꼴, 그리고 이를 팩 설정에서 읽는 구조.

## 1. 팩 스키마 확장 (`pack.json`)

| 필드 | 필수 | 설명 | 기본값 (없을 때) |
|---|:---:|---|---|
| `brand.title` | 선택 | 로고로 크게 표시할 게임 이름 | i18n `gameTitle` |
| `brand.subtitle` | 선택 | 로고 아래 부제 | 팩 `title` |
| `brand.tagline` | 선택 | 한 줄 소개 | i18n `start.lead` |
| `categories[].icon` | 선택 | 분류 아이콘 (이모지 1개) | 아이콘 없이 글자만 |

mes-basic 값: 제목 "TERM DROP", 부제 "MES 용어 낙하", 아이콘 ⚙️ 생산 · 🔍 품질 · 🔧 설비보전 · 📦 재고. (게임 이름은 가칭 — 준이 정하면 이 파일만 수정)

## 2. 구조

```
content-loader/schema.ts   brand, icon 선택 필드 추가 (Zod optional)
core/types.ts              Pack.brand?, Category.icon? 타입
ui/branding.ts             팩 → 화면에 쓸 브랜드 값 (기본값 채우기, 순수 함수)
ui/dom.ts                  startScreen을 타이틀 화면으로 (로고, 부제, 소개, 최고 점수, 버튼, 조작법)
render/attract.ts          대기 화면 블록: 생성·갱신 순수 함수 + 그리기
render/canvas-renderer.ts  idle 상태에서 attract 그리기, 칸 라벨에 아이콘 (보기 문구 = 분류 라벨일 때)
ui/fonts.ts                내장 굵기별 document.fonts.load 미리 호출
ui/overlay-views.ts        오버레이 선택(viewKeyFor, 순수) + 화면 조립 — app.ts 300줄 기준으로 분리
styles.css                 Pretendard @font-face 3개 + 기본 글꼴, 로고 애니메이션
src/fonts/                 Pretendard subset woff2 3개 (내장)
THIRD_PARTY_NOTICES.md     Pretendard OFL-1.1 고지
```

## 3. 타이틀 화면 (`startScreen`)

| 요소 | 내용 |
|---|---|
| 로고 | `brand.title`, 아주 굵게 + 하늘색→청록 그라데이션 글자 + 살짝 떠오르는 애니메이션 |
| 부제 | `brand.subtitle` |
| 판 | 판 제목 |
| 소개 | `brand.tagline` |
| 최고 점수 | 저장된 최고 점수 (0이면 숨김) |
| 버튼 | 시작 (Enter) |
| 조작법 | 작은 글씨 |

## 4. 대기 연출 (`render/attract.ts`)

| 항목 | 값 |
|---|---|
| 블록 수 | `ATTRACT_BLOCK_COUNT` 7 |
| 문구 | 팩의 용어 이름에서 무작위 |
| 움직임 | 위→아래로 천천히(`ATTRACT_SPEED` 0.03px/ms), 칸 중앙 정렬, 화면 아래로 나가면 위에서 다시 시작 |
| 모양 | 게임 블록과 같은 스타일, 투명도 `ATTRACT_ALPHA` 0.35 (오버레이 뒤 배경) |
| 조건 | 시작 화면일 때만 (플레이·종료 화면에서는 그리지 않음) |

갱신 `updateAttract(blocks, dt, rng, labels)`는 순수 함수 (테스트 대상).

## 5. 칸 아이콘

- 렌더러에 `라벨 → 아이콘` 맵을 넘긴다. 보기 문구가 분류 라벨과 같으면 라벨 위에 아이콘(18px)을 그린다 → 분류 문제에서만 표시
- 카드의 소속 줄: `🔍 품질`
- 아이콘이 없는 팩은 지금과 같은 모습

## 6. 글꼴

- **(구현 중 변경)** 처음에는 `pretendard-dynamic-subset.css`(9개 굵기, 글자 조각 단위)를 썼으나 CSS만 528KB(gzip 191KB)가 되어 Plan 기준(JS+CSS gzip 200KB) 초과. → **한글 2,350자 subset woff2 3개(400·700·900)를 `src/fonts/`에 내장**하고 `@font-face` 직접 선언. CSS gzip 4.8KB, 글꼴은 굵기당 약 265KB(처음 한 번, 이후 캐시). `pretendard` 의존성 제거
- 600·800 요청은 브라우저 글꼴 매칭 규칙에 따라 가까운 700·900을 사용
- Tailwind 기본 글꼴(`--font-sans`)을 Pretendard 우선으로, Canvas 글꼴 문자열도 `'Pretendard'` 우선
- `preloadFonts(text)`: 내장 굵기(400·700·900)별 `document.fonts.load` 호출. 실패해도 게임 진행 (대체 글꼴)
- 라이선스: `THIRD_PARTY_NOTICES.md` + `public/licenses/Pretendard-OFL.txt` (빌드 결과물에 포함)

## 7. 테스트 계획

| 대상 | 케이스 |
|---|---|
| `schema`·`load-pack` | brand·icon 있어도/없어도 통과, 잘못된 타입이면 오류 |
| `branding` | 기본값 채우기, 팩 값 우선 |
| `attract` | 블록 수, 아래로 이동, 화면 밖이면 위로 재배치, 라벨이 팩에서 옴 |
| 실제 팩 | mes-basic 4개 분류 모두 아이콘 있음 |

## 8. 검증
typecheck · test · build · 브라우저(타이틀 화면 다크·라이트, 대기 블록 움직임, 분류 칸 아이콘, 글꼴이 Pretendard로 적용됐는지 `document.fonts.check`), 팩 값을 바꿔 타이틀이 바뀌는지
