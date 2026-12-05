# simulator-link Gap Analysis (v0.6 ③④)

> **대상**: Plan `simulator-link.plan.md` + Design `simulator-link.design.md` ↔ 구현
> **분석일**: 2026-12-05 · **분석자**: 앨리
> **결과**: **일치율 100%** (19 / 19)

## 1. 검증 요약

| 검사 | 결과 |
|---|---|
| typecheck | 에러 0건 |
| test | 149개 통과 (새로 7개: `tests/simulator-link.test.ts`) |
| validate:content | "✓ [dev-core] 실습장 대조: 테이블.칼럼 5개 · 이름 27개, 없는 이름 0건" |
| build | JS gzip 62.8KB, `dist/lab/index.html` 포함 (연결 코드 1곳) |
| 브라우저 (Playwright) | `/lab/index.html#S3` → 불출 카드로 스크롤(scrollY 388, 화면 안), 스크립트 오류 0 / 게임 S3 버튼 카드에 "🧪 실습장에서 S3 직접 눌러 보기 ↗" (`lab/index.html#S3`, 새 탭) |

## 2. 요구사항 (Plan 3.1)

| ID | 내용 | 구현 | 검증 | 결과 |
|---|---|---|---|:---:|
| SL-01 | 사본 + `pnpm sync:lab`, 원본 무수정, 연결 코드 자동 추가 | `scripts/sync-lab.ts`, `public/lab/index.html` | 테스트(DOCTYPE 맨 앞·연결 코드 위치) + 실행 로그 | ✅ |
| SL-02 | 대조 규칙 (TABLE.COLUMN 엄격 / 밑줄 이름은 앱 어딘가) | `content-loader/lab-schema.parseLabSchema/checkLabNames` | 테스트(맞는 이름 통과, 없는 테이블·칼럼·이름 3종 검출, 실제 사본 0건) | ✅ |
| SL-03 | `pack.json` `lab`, 있는 팩만 | `packSchema.lab`, `Pack.lab`, dev-core `"lab/index.html"` | validate: dev-core만 대조 줄, mes-basic 없음 | ✅ |
| SL-04 | 버튼 카드 링크 (새 탭, S 번호) | `button-card.labLink`, `core/lab-link.labStepUrl`, `OverlayDeps.lab` | 테스트(주소·없을 때 null) + 브라우저 | ✅ |
| SL-05 | `#S3` → 스크롤 + 강조, hashchange | 사본 연결 코드 | 브라우저(스크롤 확인. 강조는 2초 뒤 사라지는 설계라 2.5초 측정 시점엔 해제) | ✅ |

**5 / 5**

## 3. Design 항목

| Design | 항목 | 결과 |
|---|---|:---:|
| 1장 | `sync-lab.ts` 기본 경로 `../../mes-plus2/index.html` + 인자 | ✅ |
| 1장 | 사본 맨 위 안내 주석 (DOCTYPE 바로 뒤 — 아래 C1) | ✅ |
| 1장 | `lab-schema.ts` 순수 함수 2개 | ✅ |
| 1장 | `validate-content` 대조 줄 + 실패 시 exit 1 | ✅ |
| 1장 | `Pack.lab` 스키마·타입 | ✅ |
| 1장 | 버튼 카드 링크 `rel="noopener"` | ✅ |
| 1장 | `package.json` `sync:lab` | ✅ |
| 2장 | TABLE.COLUMN = CREATE TABLE/VIEW + 칼럼(이름+타입) | ✅ |
| 2장 | 한 줄 여러 칼럼도 잡음 (`INSP_QTY …, PASS_QTY …`) | ✅ |
| 2장 | 밑줄 이름은 앱 낱말 집합 (상태값 `OPS_DONE`·상수 `FG_ITEM` 포함) | ✅ |
| 2장 | 밑줄 없는 낱말 제외 | ✅ |
| 2장 | 대상 = terms·questions·map | ✅ |
| 3장 | `#S0`~`#S7`만 반응, 읽기·스크롤만 | ✅ |
| 4장 | 문구·S 번호 없으면 링크 없음·새 탭이라 게임은 멈춘 채 | ✅ |

**14 / 14** · **계 19 / 19 = 100%**

## 4. 구현 중 변경 (Design에 반영할 것)

| # | Design 원문 | 구현 | 이유 |
|---|---|---|---|
| C1 | 사본 "맨 위" 주석 | `<!DOCTYPE html>` **바로 뒤**에 주석 | DOCTYPE 앞에 주석이 오면 브라우저가 호환(quirks) 모드로 그림 |
| C2 | `labStepUrl`을 `lab-schema.ts`에 | `core/lab-link.ts`로 분리 | ui가 content-loader를 import하면 의존 방향(ui → core) 위반 |

## 5. 발견 (대조 검사를 만들며)

- 처음 시험 때 `INSPECTION.PASS_QTY`·`GOOD_QTY`가 "없음"으로 나왔으나, 원인은 **검사기 쪽** — 한 줄에 칼럼 여러 개(`INSP_QTY NUMBER NOT NULL, PASS_QTY …`)를 못 읽음. 고친 뒤 **콘텐츠 오류 0건** (지금 카드 이름은 전부 시뮬레이터에 있음)
- 시뮬레이터에 ISA-95 활동 모델 8개(`Definition Management` 등)·ISO 22400 KPI 영문 표기가 있음 → ⑤ 영문판 용어 근거로 사용

## 6. 알려진 한계

| 항목 | 판단 |
|---|---|
| 원본이 바뀌어도 사본은 자동으로 안 바뀜 | `pnpm sync:lab` 후 validate가 차이를 잡음. HANDOFF에 명령 기록 |
| 시뮬레이터는 휴대폰 화면에 맞춰져 있지 않음 | 원본 앱의 범위 (Plan Deferred) |
