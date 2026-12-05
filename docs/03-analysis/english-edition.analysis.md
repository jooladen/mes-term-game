# english-edition Gap Analysis (v0.6 ⑤)

> **대상**: Plan `english-edition.plan.md` + Design `english-edition.design.md` (4장 변경 포함) ↔ 구현
> **분석일**: 2026-12-05 · **분석자**: 앨리
> **결과**: **일치율 100%** (24 / 24)
> **남은 몫**: 원어민 감수 (Plan Deferred) — 일치율 계산에서 제외

## 1. 검증 요약

| 검사 | 결과 |
|---|---|
| typecheck | 에러 0건 (영어 사전에 키가 빠지면 typecheck가 잡음) |
| test | 159개 통과 (새로 10개: `tests/english-edition.test.ts`, 팩 개수 테스트 2개 갱신) |
| validate:content | 팩 4개 통과 — dev-core-en: 1~4판, 지도 11칸·사건 4, 실습장 대조 0건 / mes-basic-en: 관계 문제 경고 0건 |
| 번역 일관성 | mes-basic Input·Output 83개 문구가 한국어 ↔ 영어 1:1 (같은 한국어 = 같은 영어) |
| 글자 실측 | 실제 Pretendard 글꼴·게임의 `wrapText`로 **영어 610개 + 한국어 610개** 블록 문구·보기·지도 자동 문제 — 3줄 초과 0 |
| build | JS gzip 76.3KB (영문 팩 2개 포함) + CSS 6.6KB |
| 브라우저 (Playwright) | 영어 시작(브라우저 en) → 지도 → 한 판 → 결과("Stars earned") → 도감 → 연습장 → "한" 버튼 → 한국어 지도. 휴대폰 390·320 가로 넘침 0. 스크립트 오류 0 |

## 2. 요구사항 (Plan 3.1)

| ID | 내용 | 구현 | 검증 | 결과 |
|---|---|---|---|:---:|
| EN-01 | en.json, ko와 같은 키 | `content/i18n/en.json` 90키, `DICTIONARIES` 타입 | 테스트(키·변수 자리 같음) + typecheck | ✅ |
| EN-02 | HUD 버튼 → 저장 + 새로 고침, 기본 = 브라우저 언어 | `#lang-btn`, `switchLanguage`, `detectLanguage` | 테스트(5경우) + 브라우저(EN→한, `mtg.lang`=ko, `<html lang>`) | ✅ |
| EN-03 | `pack.lang`, 고른 언어 팩만, 없으면 전체 | `packSchema.lang`, `packsForLanguage`, `main.ts` | 테스트(ko 2·en 2·없으면 전체) | ✅ |
| EN-04 | 영문 팩 2개, 같은 구조·id | `dev-core-en`(문제 53·용어 20·지도), `mes-basic-en`(용어 30) | 테스트(판·분류·용어·문제·지도·사건 구조 동일, 화면 글자에 한글 없음) + validate | ✅ |
| EN-05 | 용어 결정표 + 근거, 애매하면 로마자 | Design 2장 (착수 → **Chaksu**, 나머지는 ISA-95·SAP 근거로 영어) | 문서 + 착수 카드 "⚠ Don't mix up" 줄 | ✅ |
| EN-06 | `map.previousPrefix` | 스키마·`node-questions`·`check-map`·`button-card` | 테스트("누가" 정답에 Prev button 이름) + 브라우저(카드 "← Prev button: S2 Release") | ✅ |
| EN-07 | 현장 별칭 로마자 | bulchul(불출)·jakji(작지)·chaksu·siljeok(실적)·ipgo(입고)·tuip(투입) 등 | 데이터 + 카드 "Shop-floor names" | ✅ |

**7 / 7**

## 3. Design 항목

| Design | 항목 | 결과 |
|---|---|:---:|
| 1장 | en.json | ✅ |
| 1장 | i18n `setLanguage`·`detectLanguage`·키 강제 타입 | ✅ |
| 1장 | `LANGUAGES`·`Language`·`Pack.lang`·`MapData.previousPrefix` | ✅ |
| 1장 | 스키마 `pack.lang`(enum)·`map.previousPrefix` | ✅ |
| 1장 | main.ts 언어 결정 → `<html lang>` → 팩 걸러내기 | ✅ |
| 1장 | `STORAGE_KEYS.lang` | ✅ |
| 1장 | HUD 언어 버튼 ("EN" / "한") | ✅ |
| 1장 | 저장 후 새로 고침 | ✅ |
| 1장 | 앞 버튼 접두어 3곳 | ✅ |
| 1장 | 영문 팩 폴더 2개 `lang: "en"` | ✅ |
| 1장 | 진행 저장 언어별 (`mtg.map.dev-core-en`) | ✅ (테스트) |
| 2장 | 용어 결정표 16줄 + 검색 출처 | ✅ |
| 2장 | 현장 별칭 로마자 | ✅ |
| 3장 | 블록 3줄 안 | ✅ (실측 1,220개) |
| 3장 | 노드 문구 (C2 반영) | ✅ |
| 3장 | 실습장 링크 "(Korean UI)" | ✅ |
| 4장 | C1~C6 구현 중 변경 | ✅ |

**17 / 17** · **계 24 / 24 = 100%**

## 4. 브라우저 확인 기록
- 영어(브라우저 en-US, 저장값 없음): HUD "Factory Map · Score · Best · Combo · 한", 지도 "S0 Create Order … S4 Chaksu … S7 Goods Receipt", 블록 "S0 Create Order → table?" + 배지 "CORE"
- 버튼 카드: "S2 Release ─▶ [📦 S3 Material Issue] ─▶ S4 Chaksu (LOT_INPUT) · send IF-MM-001 (BWART 261)", "← Prev button: S2 Release", 실습장 링크
- 결과: "Game over · Stars earned ☆☆☆ (only improves) · Back to map (Esc)" → 지도 도감 2/84 (영어 진행) → "한" → 한국어 지도 도감 0/84 (언어별 진행 따로)
- 한국어 블록 "S0 오더생성 → 테이블?" + 배지 "필수" — 그대로

## 5. 구현 중 찾아 고친 것
| 발견 | 고침 |
|---|---|
| 영어 문구 약 100곳이 블록·보기 3줄을 넘음 (실측) | 글자 크기 자동 맞춤(C1) + 노드 문구 짧게(C2) + 6곳 줄임(C5) → 0곳 |
| 지도 검사 8건 실패: "없는 버튼 ' S0 Create Order'" | 스키마가 접두어 끝 공백을 지움 → trim 안 함(C3). 검사기가 제 역할 |
| 휴대폰 HUD 판 제목이 31px·4px로 사라짐 | 640 미만 최고 숨김, 360 미만 연속 숨김(C4) |
| 영어 "1 stages" | "Stages: {count}" |
| 한국어 지도 "MOCK_SAP_ORDER (DELIVERED_YN = N)" 보기가 원래부터 …로 잘림 | "MOCK_SAP_ORDER (N인 행)" (뜻 같음, 카드의 holds·next에는 전체 표기 유지) |

## 6. 알려진 한계
| 항목 | 판단 |
|---|---|
| 번역은 앨리 초안 — 원어민·현업 감수 전 | 판매 전 감수 (Plan Deferred). 회사마다 다른 말은 카드에 표시 |
| "Chaksu"는 영어 사용자에게 낯섦 | 준의 규칙(검색으로도 애매하면 로마자)대로. 카드 주의 줄에 "start of production" 설명 |
| 실습장은 한국어 화면 | 링크에 "(Korean UI)" |
| "손에 쥐는 것·다음" 보기는 영어도 3줄 뒤 … (첫 낱말 테이블명이 달라 구별) | 한국어와 같은 기준 (factory-map 분석 6장) |
