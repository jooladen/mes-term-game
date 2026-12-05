# mes-term-game Planning Document

> **Summary**: 떨어지는 MES 용어 블록을 문제마다 바뀌는 4칸 중 정답 칸에 넣는 웹 게임. 블록을 누르면 그 용어의 "인물 카드"가 나온다. (v0.1 MVP)
>
> **Project**: MES 용어 낙하 게임 (가칭)
> **Version**: 0.1.0 (MVP)
> **Author**: 준 + 앨리
> **Date**: 2026-12-05
> **Status**: Draft
> **Method**: Plan Plus (Brainstorming-Enhanced PDCA)
> **Related**: `ROADMAP.md`, `prompt/01.md`

---

## Executive Summary

| Perspective | Content |
|-------------|---------|
| **Problem** | MES 용어를 반복해서 보고 펜으로 써서 외우지만 지루해서 오래 못 간다. 회의에서 용어를 듣는 즉시 이해하고, 논리가 이상하면 질문할 수 있는 수준까지 가지 못한다. |
| **Solution** | 모든 문제를 "블록 문구 + 보기 4개 + 정답" 하나의 형태로 통일한 낙하 게임(방식 A). 용어 데이터만 쓰면 소속 분류 문제와 관계(Input·Output) 문제가 자동으로 만들어진다. |
| **Function/UX Effect** | 블록이 떨어지는 압박 속에서 용어가 "툭 튀어나오는" 반복 훈련을 한다. 틀리면 바닥이 올라오고 같은 판에 다시 나온다. 블록을 누르면 일시정지되고 Output / Input / 누가 / 왜 필요를 담은 카드로 이해를 보강한다. |
| **Core Value** | 준이 MES-plus2·3에서 익힌 학습법(Output → Input → 누가 만드나)을 게임 규칙과 카드 양식으로 옮긴다. 게임기는 하나, 용어 팩은 계속 늘리는 구조라 판매용 확장으로 그대로 이어진다. |

---

## 1. User Intent Discovery

### 1.1 Core Problem

MES 용어(드라마의 "주인공 이름")를 모르면 프로세스가 이해되지 않는다. 목표는 단순 암기가 아니라 다음 세 가지다.

1. 자다가도 툭 튀어나올 만큼 **즉시 떠오르기**
2. 업무 회의에서 누가 말했을 때 **100% 이해하기**
3. 논리가 이상할 때 **질문할 수 있는 수준**

이 과정을 "재미있게" 만드는 것이 꾸준히 하기 위한 필수 조건이다.

### 1.2 Target Users

| User Type | Usage Context | Key Need |
|-----------|---------------|----------|
| 준 본인 (v0.1 유일한 사용자) | PC 브라우저, 짧은 시간에 반복 플레이 | 용어의 소속과 관계가 즉시 떠오를 것 |
| SI 신입·주니어 PM (v1.0 이후 판매 대상) | itch.io, 기업 교육 | MES 프로젝트 투입 전 용어 습득 — **v0.1 범위 아님** |

### 1.3 Success Criteria

- [ ] 1판 용어 30개를 며칠 플레이한 뒤 **3일이 지나** 게임 없이 각 용어의 Output·Input·누가를 말로 설명한다. 준 자가 채점 **80% 이상**
- [ ] 준이 플레이 후 "또 하고 싶다"고 판정한다
- [ ] typecheck, lint, build, core 단위 테스트 에러 0건

### 1.4 Constraints

| Constraint | Details | Impact |
|------------|---------|--------|
| 서버 없음 | 정적 파일만 사용. 외부 요청 없음 | Medium |
| PC 전용 (v0.1) | 키보드·마우스 조작. 모바일 터치는 v1.0 | Low |
| 1인 개발 | 준 + 앨리. 용어 정확성과 재미 판정은 준만 할 수 있음 | High |
| 상표 | 특정 기존 게임의 이름·외형·화면 구성을 쓰지 않음. 블록 낙하라는 장르만 차용 | High |
| 용어 정확성 | 표준(ISA-95)과 회사별 현장 용어가 다름. 회사마다 쓰임새가 다르므로 표준 이름과 현장 별칭을 분리 저장 | High |
| 전역 규칙 | pnpm, TypeScript(`type` 선호, `as const`), Zod, Tailwind 다크모드 기본 + 토글 | Medium |

### 1.5 Premise Challenge

| # | Question | Answer | Evidence strength |
|---|----------|--------|:-----------------:|
| F1 | Demand — 없으면 누가 곤란한가? | 준 본인. 회의에서 즉시 이해하고 논리 오류를 짚는 수준이 필요 | Strong |
| F2 | Status quo — 지금은 어떻게 하나? | 반복해서 보고 펜으로 눌러 쓰며 이해·암기. 효과는 있지만 지루해 오래 못 감 | Strong |
| F3 | Wedge — 이번 주에 쓸 최소 버전은? | 1판 30개 용어, 문제 2종(분류 + 관계)이 섞여 떨어지는 게임 + 인물 카드 | Strong |
| F4 | Do nothing — 안 만들면? | Anki + 펜을 유지하면 비용은 0이지만, 지속성(재미)과 판매·포트폴리오를 잃음 | Weak |

**Confirmed premises**

1. 누가·왜: 준 본인. 회의에서 MES 용어를 듣는 즉시 이해하고, 논리가 이상하면 질문하는 수준이 목표. "재미"는 꾸준히 하기 위한 필수 조건
2. 현재 방식: 반복해서 보고 펜으로 눌러 쓰며 이해·암기. 효과는 있지만 지루해서 오래 못 감
3. 최소 버전: 1판 30개 용어. 문제 2종(소속 분류 + 관계 맞히기)이 섞여 떨어지는 게임 + 인물 카드
4. 역할 분담: 게임 = 즉시 떠오르게 하는 반복 / 카드 + 펜 = 깊은 이해. 게임이 펜을 대체하지 않음
5. 성공 기준: 3일 뒤 게임 없이 1판 용어의 Output·Input·누가를 설명. 자가 채점 80% 이상

### 1.6 플레이에서 발견한 핵심 학습 흐름 (2026-12-05, 준)

> 설계로 의도한 것은 아니지만, 준이 직접 플레이하며 "아주 좋다"고 판정해 **지켜야 할 핵심**으로 기록한다.

```
블록이 떨어짐 → 처음엔 전혀 모름 → 블록을 눌러 인물 카드를 봄 → 이해함 → 맞힘
                                        (힌트 사용: 점수 없이 나중에 다시 나옴 → 이번엔 스스로 맞힘)
```

- "작업지시의 Output은? → 작업지시서"처럼 **정답이 문제 안에 보이는 문제도 준은 좋다고 판정**했다. 쉬운 문제도 반복 노출로 이름이 머리에 남는다.
- 따라서 다음은 준 확인 없이 하지 않는다: 카드 접근을 어렵게 하기, 힌트 벌점 키우기, 답이 보이는 문제를 자동으로 걸러내기.
- 이 흐름은 FR-07(블록 클릭 → 카드)과 FR-19(힌트 사용 → 재출제)가 함께 만든다.

---

## 2. Alternatives Explored

### 2.1 Approach A: 칸이 바뀌는 낙하 게임 — Selected

| Aspect | Details |
|--------|---------|
| **Summary** | 블록에 문제가 적혀 떨어지고, 아래 4칸이 문제마다 바뀐다. 분류 문제면 4칸 = 생산/품질/설비보전/재고, 관계 문제면 4칸 = 보기 4개 |
| **Pros** | 모든 문제가 하나의 형태로 통일된다. 엔진이 하나뿐이고, MES 외 다른 팩도 같은 엔진으로 돌아간다 |
| **Cons** | 칸 글자가 매번 바뀌어 읽을 것이 많다 → 관계 문제는 낙하 속도를 낮춰야 한다 |
| **Effort** | Medium |
| **Best For** | 재미와 학습을 한 화면에서 해결하고, 콘텐츠 팩으로 확장할 때 |

### 2.2 Approach B: 분류 낙하 + 판 사이 관계 퀴즈

| Aspect | Details |
|--------|---------|
| **Summary** | 게임 중에는 분류만, 판이 끝나면 관계 퀴즈 5문제 |
| **Pros** | 각 부분이 단순하다 |
| **Cons** | 화면이 2종류로 늘고, 퀴즈가 시험처럼 느껴져 재미가 떨어진다 (전제 1과 충돌) |
| **Effort** | Medium |
| **Best For** | 집중 복습이 필요한 사용자 — **v0.2 이후 선택 모드로 추가 예정** |

### 2.3 Approach C: 만들지 않기 (Anki + 펜 유지)

| Aspect | Details |
|--------|---------|
| **Summary** | 기존 방식 유지 |
| **Pros** | 개발 비용 0, 효과 검증됨 |
| **Cons** | 지루해서 오래 못 가는 현재 문제가 그대로. 판매·포트폴리오 없음 |
| **Effort** | None |
| **Best For** | 재미가 필요 없는 경우 |

### 2.4 Decision Rationale

**Selected**: Approach A (+ B 모드를 나중에 붙일 교체 지점을 미리 설계)
**Reason**: 전제 1("재미는 필수")과 판매용 확장성을 모두 만족한다. 준의 요청에 따라 core에 `GameMode` 교체 지점을 두고, MVP에서는 A 모드 하나만 연결한다. B 모드 구현과 모드 선택 화면은 만들지 않는다.

---

## 3. YAGNI Review

**Scope mode**: Hold — 전제 단계에서 MVP 크기가 확정됐고, "MVP는 화려하지 않게"로 결정함

### 3.1 Included (v0.1 Must-Have)

- [ ] 블록 낙하 + 문제마다 바뀌는 4칸
- [ ] 문제 2종 자동 생성 (소속 분류, 관계 맞히기)
- [ ] 정답·오답 판정, 점수, 연속 정답, 바닥 상승·하강
- [ ] 정답·오답 피드백 (색 변화, 짧은 흔들림, 정답 칸 표시)
- [ ] 블록 클릭 → 일시정지 + 인물 카드
- [ ] 판 클리어 / 게임 오버 + 틀린 용어 목록
- [ ] 오답 재출제 (같은 판 안에서)
- [ ] 다크모드 기본 + 라이트 토글 (전역 규칙)
- [ ] `GameMode` 교체 지점 (A 모드만 연결)
- [ ] (보완) 칸 직접 선택 — 숫자키 1~4 / 칸 클릭으로 즉시 낙하
- [ ] (보완) 최고 점수 저장
- [ ] (보완) 판 안에서 낙하 속도 점진 증가
- [ ] (보완) 시작 화면 + 3·2·1 카운트다운

### 3.2 Deferred (v0.2+ Maybe)

| Feature | Reason for Deferral | Revisit When | 나중에 붙일 자리 |
|---------|---------------------|--------------|-----------------|
| 재시험 화면 (자가 채점) | MVP 판정은 종이 용어 목록으로 충분 | v0.2 | 인물 카드와 같은 용어 데이터 사용 → 화면만 추가 |
| 학습 기록 저장 | MVP 판정에 필요 없음 | v0.2 | `platform/storage` 교체 지점 |
| B 모드 + 모드 선택 화면 | A 모드 검증이 먼저 | v0.2 이후 | `core/modes`의 `GameMode` |
| 2~3판, 판 잠금 해제 | 1판으로 효과 검증이 먼저 | v0.2 | 판 구성은 팩 데이터 → 데이터만 추가 |
| 공정 순서 맞추기 | 새 문제 형태 필요 | v0.3 | `GameMode` 추가 |
| 모바일 터치 | PC로 먼저 검증 | v1.0 | 입력 → 명령 변환 층 (터치 어댑터만 추가) |
| 연출(애니메이션·사운드), 튜토리얼, 영어 | 판매 단계 일 | v1.0 | 화면 문구는 처음부터 i18n 파일로 분리 |
| 광고·결제·기업용 팩 업로드 | 판매 단계 일 | v1.x | `platform/` 교체 지점 |

### 3.3 Removed (Won't Do)

| Feature | Reason for Removal |
|---------|-------------------|
| 특정 기존 게임(테트리스)의 이름·모양·화면 재현 | 상표 위험 + 블록 모양 맞추기는 학습 목적과 무관 |
| 칸별로 회색 블록이 쌓이는 방식 | 칸이 문제마다 바뀌므로 맞지 않음 → "바닥 상승"으로 대체 |
| 게임 엔진(Phaser 등) | 이 규모에는 과함. 번들 크기와 구조 종속 증가 |

---

## 4. Scope

### 4.1 In Scope

- [ ] 3.1 Included 전 항목
- [ ] 1판 용어 30개 콘텐츠 (앨리 초안 → 준 확정)
- [ ] 콘텐츠 검증 명령 `pnpm validate:content`
- [ ] core 단위 테스트

### 4.2 Out of Scope

- 3.2 Deferred 전 항목 (YAGNI Review)
- 서버, 로그인, 랭킹
- 2판 이상의 용어 콘텐츠

---

## 5. Requirements

### 5.1 Functional Requirements

| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| FR-01 | 용어 팩(JSON)을 로딩하고 Zod로 검증한다. 실패하면 "용어 파일 오류: [항목 id] [필드]" 화면을 띄운다 | High | Pending |
| FR-02 | 용어 데이터로 문제를 자동 생성한다. 분류 문제는 소속(4개 영역)으로, 관계 문제는 Input·Output으로 만든다. 오답 보기는 다른 용어에서 뽑되, 해당 용어의 실제 Input·Output은 오답 후보에서 제외한다 | High | Pending |
| FR-03 | 문제를 섞어 출제하고, 틀린 문제는 같은 판 뒤쪽에 다시 넣는다 | High | Pending |
| FR-04 | 블록 낙하, 좌우 이동, 즉시 내리기. 관계 문제는 분류 문제보다 느리게 떨어진다 | High | Pending |
| FR-05 | 정답이면 점수와 연속 정답. 5연속 정답이면 바닥 1칸 하강. 오답·시간 초과면 바닥 1칸 상승 | High | Pending |
| FR-06 | 피드백: 정답·오답 색 변화, 오답 시 짧은 흔들림과 정답 칸 표시 | High | Pending |
| FR-07 | 블록 클릭 또는 단축키 → 일시정지 + 인물 카드 (표준 이름, 영문, 소속, 하는 일, Output, Input, 누가, 현장 별칭, 왜 필요) | High | Pending |
| FR-08 | 문제 소진 → 판 클리어 화면. 바닥이 꼭대기 도달 → 게임 오버 + 틀린 용어 목록 | High | Pending |
| FR-09 | 탭 전환·창 최소화 시 자동 일시정지, 돌아오면 "계속하기" | Medium | Pending |
| FR-10 | 다크모드 기본, 라이트 토글. 설정은 저장하되 저장 불가 시 기본값(다크) 사용 | Medium | Pending |
| FR-11 | 최소 창 크기 미만이면 "창을 키워주세요" 안내 | Low | Pending |
| FR-12 | core에 `GameMode` 교체 지점을 두고 A 모드만 연결한다 | Medium | Pending |
| FR-13 | `pnpm validate:content`: 형식 오류, 관계 문제 오답 보기 부족을 빌드 전에 보고한다. 런타임에는 그런 문제만 건너뛴다 | Medium | Pending |
| FR-14 | 화면 문구는 코드에 직접 쓰지 않고 i18n 파일(한국어)에서 읽는다 | Low | Pending |
| FR-15 | (보완) 숫자키 1~4 또는 칸 클릭으로 해당 칸에 즉시 떨어뜨린다 | High | Pending |
| FR-16 | (보완) 최고 점수를 저장하고 HUD·게임 종료 화면에 표시한다. 저장 불가 시 세션 동안만 유지 | Medium | Pending |
| FR-17 | (보완) 판 안에서 문제를 맞힐수록 낙하 속도가 점진적으로 빨라진다 (상한 있음) | Medium | Pending |
| FR-18 | (보완) 시작 화면(조작법 안내) → 3·2·1 카운트다운 후 시작 | Medium | Pending |
| FR-19 | (구현 중 발견) 플레이 중 카드를 연 문제는 "힌트 사용": 맞혀도 점수·연속 없음, 틀린 목록에 추가, 재출제. 카드에 안내 표시 | High | Pending |

### 5.2 Non-Functional Requirements

| Category | Criteria | Measurement Method |
|----------|----------|-------------------|
| Performance | PC Chrome에서 낙하 애니메이션 60fps 유지 | Chrome DevTools Performance |
| Privacy | 외부 네트워크 요청 0건 | DevTools Network 탭 |
| Size | 빌드 결과(gzip) 200KB 이하 | `vite build` 출력 |
| Accessibility | 키보드만으로 전체 플레이 가능 | 수동 테스트 |
| Maintainability | core는 브라우저 API에 의존하지 않음 | core 단위 테스트가 DOM 없이 실행됨 |

---

## 6. Success Criteria

### 6.1 Definition of Done

- [ ] FR-01 ~ FR-19 구현
- [ ] core 단위 테스트 작성 및 통과 (question-factory, deck, judge, game-state)
- [ ] 1판 용어 30개를 준이 확정
- [ ] 준 직접 플레이 테스트 완료
- [ ] 3일 뒤 재시험 자가 채점 80% 이상 (1.3)

### 6.2 Quality Criteria

- [ ] core 테스트 커버리지 80% 이상
- [ ] lint 에러 0건 (lint = TypeScript strict + `noUnusedLocals`/`noUnusedParameters`. 새 패키지 추가 대신 기존 도구로 해결)
- [ ] typecheck + build 성공
- [ ] `pnpm validate:content` 경고 0건

---

## 7. Risks and Mitigation

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| 자동 생성한 오답 보기가 사실상 정답 (여러 용어가 같은 Input을 공유) | High | Medium | 해당 용어의 Input·Output 전체를 오답 후보에서 제외. 준이 플레이 중 발견하면 용어 데이터 수정 |
| 용어 내용 오류, 회사별 용어 차이 | High | Medium | 앨리는 초안만 작성, 준이 확정. 표준 이름과 현장 별칭 분리, 용어마다 출처(ISA-95 / 준 실무) 기록 |
| 관계 문제의 읽을 거리 때문에 재미 저하 | Medium | Medium | 문제 종류별 낙하 속도 분리. 플레이 테스트로 조정 |
| 게임이 펜 학습을 대체한다는 착각 | Medium | Low | 역할 분담(전제 4)을 문서화. 카드는 이해, 게임은 반복 |
| 범위 팽창 (화려함, 기능 추가) | Medium | High | Scope mode Hold. 추가 요청은 ROADMAP의 다음 버전으로 |
| 상표 분쟁 | High | Low | 특정 게임의 이름·외형 미사용 |

---

## 8. Architecture Considerations

### 8.1 Project Level Selection

| Level | Characteristics | Recommended For | Selected |
|-------|-----------------|-----------------|:--------:|
| **Starter** | Simple structure (`components/`, `lib/`, `types/`) | Static sites, portfolios, landing pages | ✅ |
| **Dynamic** | Feature-based modules, BaaS integration (bkend.ai) | Web apps with backend, SaaS MVPs, fullstack apps | |
| **Enterprise** | Strict layer separation, DI, microservices | High-traffic systems, complex architectures | |

> 서버 없는 정적 웹 게임이므로 Starter. 단, 판매 확장을 위해 레이어(content / core / render / ui / platform)는 처음부터 분리한다.

### 8.2 Key Decisions

| Decision | Options | Selected | Rationale |
|----------|---------|----------|-----------|
| 언어 | JavaScript / TypeScript | TypeScript | 판매용 유지보수, 전역 규칙 |
| 빌드 | 없음 / Vite | Vite + pnpm | 정적 결과물 → itch.io 그대로 업로드 |
| 게임 화면 | Canvas 2D / Phaser / DOM | Canvas 2D | 블록 낙하 규모에 엔진은 과함 |
| 카드·메뉴 | Canvas / HTML / React | HTML + Tailwind | 글자 많은 화면은 HTML이 쉬움. React는 게임 루프와 갱신 방식이 충돌하고 이 규모에 불필요 |
| 데이터 검증 | 수동 / Zod | Zod | 잘못된 팩을 로딩 시점에 차단 (향후 기업 고객 업로드 포함) |
| 테스트 | Jest / Vitest | Vitest | Vite와 설정 공유 |
| 문제 작성 | 수동 / 자동 생성 | 자동 생성 | 준은 용어만 작성. 작업량 최소화 |
| 모드 확장 | 하드코딩 / 교체 지점 | `GameMode` 교체 지점 | 준 요청: 나중에 A/B 모드 선택 |
| 실패 표현 | 칸별 쌓기 / 바닥 상승 | 바닥 상승 | 칸이 문제마다 바뀌므로 |

### 8.3 Component Overview

```
content/
  packs/mes-basic/     용어 데이터, 판 구성, 분류 영역 정의 (준이 편집하는 유일한 곳)
  i18n/ko              화면 문구
src/
  core/                게임 규칙 — 순수 TypeScript, 브라우저 API 사용 안 함
    types              Term, Question, Category, GameState 등
    question-factory   용어 → 문제 자동 생성
    deck               섞기, 다음 문제, 오답 재출제
    judge              판정, 점수, 연속 정답, 바닥 높이
    game-state         대기 → 낙하 → 일시정지 → 판정 → 판 클리어 / 게임 오버
    modes              GameMode 교체 지점 (MVP: A 모드만)
  content-loader/      JSON 읽기 + Zod 검증 → core 타입으로 변환
  render/              Canvas: 블록, 4칸, 바닥, 피드백
  ui/                  HTML: 인물 카드, 판 클리어, 게임 오버, 테마 토글, 오류 화면
  platform/            교체 지점
    input              키보드·마우스 → 명령(왼쪽/오른쪽/내리기/카드/일시정지)
    storage            localStorage 래퍼 (MVP: 테마 설정만)
  main                 조립
scripts/
  validate-content     pnpm validate:content
```

**의존 방향**: ui · render · platform → core ← content-loader. core는 아무것도 import하지 않는다(타입 제외).

**용어 데이터 필드** (인물 카드 = 문제 생성 원천):
id, 표준 이름, 영문 이름, 소속(생산·품질·설비보전·재고 — ISA-95 Part 3의 4개 운영 영역), 하는 일, Output, Input 목록, 누가(작성·사용 주체), 현장 별칭 목록, 왜 필요, 출처, 판 번호

### 8.4 Data Flow

```
terms.json ─(Zod 검증)─▶ Term[] ─(question-factory)─▶ Question[] ─(deck: 섞기)─▶ 출제
   │                                                                     │
   └─ 실패: 오류 화면                                                     ▼
                                                        블록 낙하 (문제 종류별 속도)
                                                                     │
                              입력 명령(왼쪽/오른쪽/내리기) ─────────▶ 칸 결정
                                                                     │
                                                                  judge
                                       ┌─────────────────────────────┴───────────────┐
                                    정답: 점수·연속↑                         오답/시간 초과:
                                    5연속 → 바닥 1칸↓                        바닥 1칸↑, 정답 칸 표시,
                                                                            deck에 재출제
                                       └─────────────────────────────┬───────────────┘
                                                                     ▼
                                     deck 소진 → 판 클리어 (GameMode가 판 종료 처리)
                                     바닥이 꼭대기 → 게임 오버 + 틀린 용어 목록

블록 클릭 / 단축키 ─▶ 일시정지 ─▶ 인물 카드(Term) ─▶ 닫기 ─▶ 재개
탭 숨김 ─▶ 자동 일시정지 ─▶ 복귀 시 "계속하기"
```

### 8.5 Failure Map

| Entry point | What can go wrong | Handled? | What the user sees |
|-------------|-------------------|:--------:|--------------------|
| 앱 시작 (팩 로딩) | 용어 파일 형식 오류 | Yes | "용어 파일 오류: [항목 id] [필드]" 화면 |
| 문제 생성 | 관계 문제에 오답 보기 3개를 못 만듦 | Yes | 게임은 정상 진행 (해당 문제만 건너뜀). `pnpm validate:content`로 사전 경고 |
| 낙하 중 | 입력 없이 바닥 도달 | Yes | 오답 처리 + 정답 칸 표시 |
| 플레이 중 | 탭 전환·창 최소화 | Yes | 자동 일시정지, 복귀 시 "계속하기" |
| 테마 저장 | localStorage 차단 (시크릿 모드 등) | Yes | 기본값(다크). 테마 설정만 기억 안 됨 |
| 화면 | 창이 최소 크기 미만 | Yes | "창을 키워주세요" 안내 |

---

## 9. Convention Prerequisites

### 9.1 Applicable Conventions

- [ ] 전역 규칙 적용: pnpm, TypeScript `type` 선호, `as const` 열거, 불확실 타입은 `unknown`, Zod 외부 데이터 검증
- [ ] 다크모드 기본 + 라이트/다크 토글 (Tailwind `dark:`)
- [ ] 숫자 리터럴은 의미 있는 상수로 (낙하 속도, 연속 정답 기준 5, 바닥 상승 1칸 등)
- [ ] 파일 300줄 / 함수 50줄 초과 시 분리 검토
- [ ] 디버깅 로그 커밋 금지
- [ ] 폴더 구조는 8.3을 따름 — Design 단계에서 파일 단위로 확정
- [ ] 코드 작성 전 git init (되돌릴 지점 확보)

---

## 10. Next Steps

1. [ ] Design 문서 작성 (`/pdca design mes-term-game`) — 타입 정의, 화면 배치, 상수 값, 문제 생성 규칙 상세
2. [ ] 1판 용어 후보 30개 + 인물 카드 초안 (앨리) → 준 확정
3. [ ] 준 승인
4. [ ] 구현 시작 (`/pdca do mes-term-game`)

---

## Appendix: Brainstorming Log

| Phase | Question | Answer | Decision |
|-------|----------|--------|----------|
| Intent | MVP 첫 사용자 | 준 본인 | 판매 대상은 v1.0 이후 |
| Intent | 성공 판단 기준 | 3일 뒤 재시험 정답률 | 전제 검증 후 "Output·Input·누가 설명 80%"로 강화 |
| Premise | 지금은 어떻게 익히나 | 보고 또 보고, 펜으로 눌러 쓰며 이해. 회의 100% 이해 + 논리 오류 질문이 목표. 재미있게 | 분류만으로는 부족 → 관계 문제 추가, 게임과 펜의 역할 분담 |
| Premise | PREMISES 5개 | 전부 동의 | 확정 |
| Alternatives | A 칸이 바뀌는 낙하 / B 분류+퀴즈 / C 안 만들기 | A, 단 나중에 A·B 모드 선택 가능하게 | `GameMode` 교체 지점, MVP는 A만 |
| YAGNI | 오답 재출제 / 재시험 화면 / 기록 저장 / 모바일 터치 | "당장 필요한 것만, 나중에 다 추가할 수 있게 설계" | 오답 재출제만 포함. 나머지는 교체 지점만 두고 연기 |
| Design | 구조 / 모듈 / 흐름 / 실패 지도 | 4개 모두 승인 | 문서화 |

---

## Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 0.1 | 2026-12-05 | Initial draft (Plan Plus) | 준 + 앨리 |
| 0.2 | 2026-12-05 | 재미 보완 4개 추가 (FR-15~18), lint 정의 명시. 준 승인("진행해") | 앨리 |
| 0.3 | 2026-12-05 | 1.6 핵심 학습 흐름 기록 (준의 플레이 발견) | 앨리 |
