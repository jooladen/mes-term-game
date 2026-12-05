# lab-entry Design Document (v0.7.6)

> **Plan**: `docs/01-plan/features/lab-entry.plan.md` · **Date**: 2026-12-05 · **Status**: Approved

## 0. WHY / WHAT
- **WHY**: 지도에서 실습장을 모름 + 영문판에 한국어 실습장 안내 없음
- **WHAT**: 🧪 버튼 · 범례 줄 · 영문 주소 · 영어 안내 띠

## 1. 주소 — `src/core/lab-link.ts` (순수)
- `labEntry(lab, lang)`: 영문 팩이면 `"lab/index.html?lang=en"`, 아니면 그대로, 실습장 없으면 `null`
- 칸 카드의 `labStepUrl`은 이 주소 뒤에 `#S3`를 붙임 → `lab/index.html?lang=en#S3`
- 팩 파일의 `lab`은 파일 경로 그대로 둔다 (`validate:content`의 실습장 대조가 이 경로로 파일을 읽음)
- `app-overlay`가 `labEntry(pack.lab, pack.lang)`를 카드·지도에 넘긴다

## 2. 🧪 버튼 — `src/ui/map-legend.ts`
- `labButton(url)`: `<a target="_blank" rel="noopener">🧪</a>`, "?"와 같은 크기 (h-8 w-8), 툴팁 `map.lab`
  - ko "실습장 — 실제 MES 화면에서 버튼을 직접 눌러 보기 (새 탭)"
  - en "Lab — press the buttons on a real MES screen (new tab · Korean UI)"
- `MapView.labUrl: string | null` (`MapMode`가 채움), 없으면 버튼 없음
- 범례 줄: 🧪 / `legend.lab`

## 3. 영어 안내 띠 — `scripts/sync-lab.ts`의 BRIDGE
- 조건: `new URLSearchParams(location.search).get("lang") === "en"` 일 때만 — 한국어판은 지금과 같다
- 띠: 화면 위 고정, 영어 문구 + "Got it" 닫기
  - "This lab is in Korean — use your browser's Translate (Chrome: right-click → Translate to English). Table/column names stay as they are." (휴대폰에서 5줄이라 줄임 — 분석 5장)
  - 띠 자체는 `translate="no"` (번역되면 안내가 바뀌므로)
- 번역 금지: 한글이 하나도 없는 글만 있는 요소(테이블·칼럼·SQL·숫자·Y/N)와 `pre`·`code`에 `translate="no"`
  - 실습장이 화면을 다시 그려도 붙도록 `MutationObserver` (한 프레임에 한 번으로 묶음)
- 원본은 그대로, `pnpm sync:lab`으로 다시 만듦 (사본 = 원본 + 머리 주석 + 브리지, 지금 사본이 원본과 같음을 확인함)

## 3-1. 단계 이동 보정 (구현 중 추가)
- 휴대폰에서 `#S3`가 덜 스크롤되던 기존 문제 — 실습장이 load 뒤 화면을 더 그림. 연결 코드가 `SETTLE_MS` 700ms 뒤 한 번 더 `scrollIntoView`

## 4. 확인할 수 없는 것
- 실제 브라우저 번역을 켠 뒤의 화면 — Playwright 크롬에는 번역 기능이 없다. 준의 크롬에서 확인 필요 (분석 문서에 "미확인"으로 남김)
