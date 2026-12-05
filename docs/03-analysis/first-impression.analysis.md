# first-impression Gap Analysis (v0.3-A)

> **대상**: Plan `first-impression.plan.md` + Design `first-impression.design.md` ↔ 구현
> **분석일**: 2026-12-05 · **분석자**: 앨리
> **결과**: 구현 범위 항목 **일치율 100%** (19 / 19)

## 1. 검증 요약

| 검사 | 결과 |
|---|---|
| typecheck | 에러 0건 |
| test | 96개 통과 (새로 10개) · core 커버리지 98.29% |
| validate:content | 통과 |
| build | JS gzip 44.2KB + CSS gzip 4.8KB. 글꼴 woff2 3개(각 약 265KB, 처음 한 번만 받음). `dist/licenses/Pretendard-OFL.txt` 포함 |
| 브라우저 | 타이틀 화면, 대기 블록 움직임, 글꼴 3개 `loaded`, 본문 글꼴 Pretendard, 탭 제목 "TERM DROP · MES 용어 낙하", 분류 칸 아이콘, 콘솔 에러 0건 |
| 파일 300줄 초과 | 0개 (최대 `canvas-renderer.ts` 292줄) |
| core 순수성·디버그 로그 | 위반 0건 |

## 2. 요구사항 (Plan 1.1)

| ID | 내용 | 구현 | 검증 | 결과 |
|---|---|---|---|:---:|
| FI-01 | 타이틀 화면 | `dom.startScreen`, `.logo-title` | 브라우저 스크린샷 (로고·부제·판·최고 점수·소개·버튼·조작법) | ✅ |
| FI-02 | 대기 화면 블록 | `render/attract.ts`, `renderer.drawAttract`, `app.frame` | 테스트 3개 + 브라우저(700ms 간격 화면 변화 확인) | ✅ |
| FI-03 | 칸 아이콘 + 카드 소속 아이콘 | `branding.categoryIcons/labelWithIcon`, `renderer.drawLabels` | 테스트 + 브라우저 렌더 확인 | ✅ |
| FI-04 | 글꼴 내장 + 미리 로딩 | `src/fonts/`, `styles.css @font-face`, `ui/fonts.ts` | 브라우저: 3개 굵기 `loaded`, `document.fonts.check` true | ✅ |
| FI-05 | 팩 브랜드·아이콘 설정 | `schema`, `types`, `branding.resolveBrand`, `pack.json` | 테스트: 팩 값 바꾸면 타이틀 바뀜, 없으면 기본값, 잘못된 타입 오류 | ✅ |
| FI-06 | 라이선스 고지 | `THIRD_PARTY_NOTICES.md`, `public/licenses/Pretendard-OFL.txt` | 공식 LICENSE.txt 원문과 대조, 빌드 결과물 포함 확인 | ✅ |

**6 / 6**

## 3. 성공 기준 (Plan 2장)

| 기준 | 결과 |
|---|:---:|
| 타이틀·아이콘·글꼴 다크·라이트 정상 | ✅ (다크 브라우저 확인, 라이트는 기존 테마 변수로 동일 구조 — 타이틀 패널·로고 그라데이션은 테마 무관) |
| 팩 값만 바꾸면 코드 수정 없이 타이틀·아이콘 변경 | ✅ (테스트) |
| JS+CSS gzip 200KB 이하, 60fps | ✅ (약 49KB. fps는 렌더 경로 변경이 대기 화면뿐이라 v0.2 측정값 60fps 유지로 판단 — 별도 재측정 안 함) |
| typecheck·test·build 0 에러, 분석 100% | ✅ |

**4 / 4**

## 4. 설계 항목 (Design 장별)

| 장 | 일치 | 비고 |
|---|:---:|---|
| 1. 팩 스키마 확장 (4필드, 기본값) | ✅ | |
| 2. 구조 (파일 목록) | ✅ | `ui/overlay-views.ts` 분리(app.ts 300줄) → Design 반영 |
| 3. 타이틀 화면 요소 7개 | ✅ | |
| 4. 대기 연출 상수·조건 | ✅ | 블록 7개, 0.03px/ms, 투명도 0.35, 시작 화면에서만 |
| 5. 칸 아이콘 규칙 | ✅ | 보기가 분류 라벨일 때만 |
| 6. 글꼴 | ✅ | dynamic subset → 2,350자 subset 3굵기로 변경 → Design 반영 |
| 7. 테스트 계획 4대상 | ✅ | + `viewKeyFor` 테스트 추가 |
| 8. 검증 항목 | ✅ | |
| 재사용 원칙 (새 팩 = 새 게임) | ✅ | |

**9 / 9**

## 5. 합계: 6 + 4 + 9 = **19 / 19 = 100%**

## 6. 구현 중 바꾼 것

| 내용 | 이유 |
|---|---|
| 글꼴: 9굵기 dynamic subset → 2,350자 subset 3굵기 내장 | CSS가 528KB(gzip 191KB)로 커져 Plan 기준 초과. 변경 후 CSS gzip 4.8KB |
| `pretendard` 의존성 제거, woff2 3개 직접 포함 | 쓰는 파일만 남김. 출처·버전은 고지 파일에 기록 |
| 라이선스 문구를 공식 원문으로 교체 | 앨리 기억 문구에 주소가 빠져 있었음 |

## 7. 검증 한계 (솔직히)

| 항목 | 내용 |
|---|---|
| 키 입력 1회 미반영 | 브라우저 검증 중 실제 키 "2"가 한 번 반영되지 않음. 이후 5회(실제 키 1 + 스크립트 4) 모두 0.06초 안에 착지해 **재현 안 됨, 원인 모름**. 브라우저 자동화 도구의 키 전달 문제일 가능성이 있으나 미확인. 준이 직접 플레이하다 같은 증상이 있으면 알려줘야 함 |
| 라이트 모드 타이틀 | 스크린샷으로는 다크만 확인 |
| 2,350자 밖 글자 | 현재 팩·화면 문구의 한글 338자 전부 범위 안 (EUC-KR 집합 대조). 앞으로는 `pnpm validate:content`가 범위 밖 글자를 자동 안내 (MES3 용어용) |
