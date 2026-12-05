# factory-map Gap Analysis (v0.5)

> **대상**: Plan `factory-map.plan.md` + Design `factory-map.design.md` (7-1장 변경 포함) ↔ 구현
> **분석일**: 2026-12-05 · **분석자**: 앨리
> **결과**: 구현 범위 항목 **일치율 100%** (36 / 36)
> **남은 준 몫**: 첫 화면을 보고 "다 해봐야겠다"가 나오는지 판정 (Plan 4장) — 일치율 계산에서 제외

## 1. 검증 요약

| 검사 | 결과 |
|---|---|
| typecheck | 에러 0건 |
| test | 140개 통과 (새로 20개: `tests/factory-map.test.ts` 19 + viewKeyFor 지도 1) · core 커버리지 문장 98.64% · 분기 94.41% · 함수 100% |
| validate:content | 팩 2개 통과 + "공장 지도: 칸 10개, 바퀴 2개 + 사건 4건" + 화면 문구(i18n)까지 글꼴 범위 안 |
| build | JS gzip 61.6KB + CSS 6.2KB |
| 브라우저 | 아래 2장 "브라우저" 열 · 다크/라이트 둘 다 |
| 코드 규칙 | 파일 300줄 초과 0 (최대 app.ts 293), 함수 50줄 초과 0, 디버그 로그 0, core 순수성 유지(`node-questions`는 core 밖 import 없음) |

## 2. 요구사항 (Plan 3.1)

| ID | 내용 | 구현 | 검증 | 결과 |
|---|---|---|---|:---:|
| FM-01 | 지도 첫 화면 + "▶ 다음 칸" + 칸별 별 | `ui/map-screen.mapScreen`, `MapMode.mapView`, `Phase "map"` | 브라우저(첫 화면이 지도, Enter = 다음 칸, ☆☆☆→★★☆) + viewKeyFor 테스트 | ✅ |
| FM-02 | 버튼 카드 데이터 `map.json` | `content/packs/dev-core/map.json` 10칸, `schema.mapSchema`, `check-map.checkMap` | 테스트(정상 0건·5종 오류 검출) + validate | ✅ |
| FM-03 | 칸 플레이 = 자동 4종 + 연결 문제 | `core/node-questions.buildNodeQuestions`, `MapMode.buildRound` (최대 6) | 테스트(10칸 × 시드 20: 정답 = 카드 값, 보기 4개 서로 다름) + 브라우저(S0·S7 한 판씩 끝까지) | ✅ |
| FM-04 | 바퀴 1 → 2 → 3(사건) | `map-progress.visibleLap/incidentsUnlocked/nextTarget/newlyOpenedLap` | 테스트(7칸 중 6칸 → 그대로, 7칸 → 2바퀴, 10칸 → 사건) + 브라우저(2바퀴 10칸 ㄹ자, 3바퀴 사건 목록) | ✅ |
| FM-05 | AUFNR 토큰 이동 + ★ 봉투 | `map-screen.animate`, `MapMode.record → pendingMove` | 테스트(move 한 번만) + 브라우저(🚚 AUFNR S0→수신, 입고→점검, ✉️ 입고→S0) | ✅ |
| FM-06 | 사건 4건, 칸 빨간 깜빡임, 짧은 판 | `map.incidents`, `nodeCard(alert)`, `buildRound(incident)` | 테스트(사건 판 = 연결 문제 수) + 브라우저(빨간 테두리 3칸, 해결 ✅, 사건 판·게임 오버 "미해결") | ✅ |
| FM-07 | 용어 도감 | `map-progress.collect`, `MapMode.collect/dexGroups`, `ui/dex-screen`, `GameApp.react`(힌트 없이 정답) | 테스트(팩 밖 카드 무시, 배지 숫자) + 브라우저(📖 3/80, 목록 ???, 모은 카드 열기, Esc 2번 → 지도) | ✅ |
| FM-08 | "용어 연습장" 작은 버튼 | `mapHandlers.onPractice → goHome("start")`, 연습장 Esc → 지도 | 브라우저(연습장 열기·돌아오기) | ✅ |

**8 / 8**

## 3. Design 항목

| Design | 항목 | 구현 | 결과 |
|---|---|---|:---:|
| 1장 | HTML 오버레이 한 장, 배경 Canvas 대기 연출 유지 | `buildOverlay("map")`, `frame`의 idle에 map 포함 | ✅ |
| 1장 | 칸 = 아이콘·이름·별 3칸·시스템 색 테두리, ★ 배지 | `nodeCard`, `SYSTEM_BORDER` | ✅ |
| 1장 | 뱀(ㄹ자), 2바퀴 3줄, 4칸 폭 | `snakePosition`, `arrowTo` (테스트) | ✅ |
| 1장 | 토큰(🚚 + AUFNR)이 현재 칸 위 | `tokenAt`, `placeAt` | ✅ |
| 1장 | "▶ 다음 칸" = 별 0개 첫 칸 (C2) | `nextTarget`, `MapMode.nextLabel` | ✅ |
| 1장 | 칸 모두 클릭 가능, 다음 바퀴는 앞 바퀴를 다 밝히면 | `onNode`, `visibleLap` | ✅ |
| 2장 | `laps` · `nodes` · `incidents` | `MapData`, `mapSchema` | ✅ |
| 2장 | 버튼 카드 필드 (id·label·icon·system·toErp·holds·needs·next·can·source·questionIds) | `ButtonCard`, `buttonCardSchema` | ✅ |
| 2장 | 누가 표준 이름 + "앞 버튼: …" | `map.givers`, `checkMap`(표준·없는 버튼 검사) | ✅ |
| 3장 | 칸 누르면 카운트다운 → 낙하 (엔진 그대로) | `startRound` → `createGame` | ✅ |
| 3장 | 자동 4종 + 연결 문제, 최대 6 | `MAX_NODE_QUESTIONS` | ✅ |
| 3장 | holds·needs·giver·next 문구·정답·오답 (C3·C4·C5) | `buildNodeQuestions`, `needDistractorPools`, `nextDistractors`, `shortItem` | ✅ |
| 3장 | 버튼 카드 = 다섯 줄 + 사슬 그림 | `ui/button-card.buttonCardScreen`, `chainLine` | ✅ |
| 3장 | 별 기준 90/70/클리어/0, 더 좋을 때만 저장 | `starsFor`, `recordNode` (테스트) | ✅ |
| 3장 | 칸이 끝나면 지도 복귀 + 토큰 이동 (C1) | 결과 화면 → "공장 지도로 (Esc)" → 토큰 이동, "받은 별" 문장 | ✅ |
| 4장 | 토큰 0.6초 + `spawn` 소리 | `TOKEN_MOVE_MS = 600`, `onAnimate("token")` | ✅ |
| 4장 | ★ 봉투 포물선 + `comboMilestone` 소리 | `ENVELOPE_MS`, cubic-bezier 위로 솟는 곡선, `onAnimate("envelope")` | ✅ |
| 4장 | 바퀴 완성: 지도 반짝임 + 꽃가루 + 배너 | `.map-shine`, `goHome` confetti + `stageClear` 소리, `map.lapNew` | ✅ |
| 5장 | 사건 4건 · 깜빡이는 칸 · 기존 3판 문제 (C6) | `map.json incidents`, `alert` | ✅ |
| 6장 | 도감 대상 = 버튼 + 4판 용어 + 직접 쓴 문제 | `dexGroups` 3묶음 | ✅ |
| 6장 | 수집 = 힌트 없이 맞힘 | `react`: `land && correct && !hinted` | ✅ |
| 6장 | 저장 (C7) | `mtg.map.{팩}` 의 `dex` | ✅ |
| 6장 | "📖 n/전체" → 목록(진하게 / ???) | `map.dex`, `dexScreen` | ✅ |
| 7장 | `core/node-questions.ts` 순수 | core 밖 import 없음 | ✅ |
| 7장 | `types.ts` ButtonCard·MapData·QuestionKind 4종 | `QUESTION_KINDS` + 배지 문구 4종 | ✅ |
| 7장 | `map.json` 검증: id 중복·questionIds·giver·정답이 카드에 | `checkMap` + 정답은 구조상 카드 값(테스트로 확인) | ✅ |
| 7장 | `map-progress.ts` 순수 계산 | 저장소·화면 import 없음 | ✅ |
| 7장 | `app.ts` phase `map`, 기존 타이틀 = 연습장 | `Phase`, `goHome`, `RoundSpec` | ✅ |

**28 / 28**

## 4. 성공 기준 (Plan 4장)

| 기준 | 결과 |
|---|:---:|
| 첫 화면 조작 요소 = "▶ 다음 칸" + 구석(도감·연습장·설정) | ✅ |
| 칸 하나 블록 5개 안팎 (칸 5~6 · 사건 3~4) | ✅ |
| 모든 칸 4가지 질문, 정답이 카드에 (자동 테스트) | ✅ |
| 준 판정 "도망가고 싶지 않다" | ⏳ 준 몫 (제외) |

**계: 요구사항 8 + Design 28 = 36 / 36 = 100%**

## 5. 브라우저에서 찾아 고친 것

| 발견 | 고침 |
|---|---|
| 지도 판 보기 "ERP"에만 🏢 아이콘 (연습장 팩 분류 아이콘이 따라옴) | 지도 판은 칸 아이콘 끔 (C10) |
| 결과 화면에 매번 "신기록!" (지도엔 최고 점수가 없음) | "받은 별 ★★☆" / 사건 해결 여부로 바꿈 (C1) |
| "INSPECTION.PASS_QTY (합격 수량) ← 누가?"가 3줄에서 잘려 물음이 안 보임 | 블록에서 끝 괄호 설명 제거 (C5) + 테스트 |
| 안내 문구가 두 줄로 꺾임 | 짧게: "칸 하나 = 1분 판 · 모르면 블록을 눌러 카드 보기" |
| 코드 검토: 연습장에서 ←/→ 때 팩 선택이 한 번 더 호출되는 줄 | 삭제 (원래 동작 복원) |

## 6. 알려진 한계 (고치지 않음, 이유 있음)

| 항목 | 판단 |
|---|---|
| "손에 쥐는 것" 보기가 길어 보기 칸에서 3줄 뒤 "…"로 잘림 | 칸마다 첫 낱말(테이블명)이 모두 달라 구별됨 — **테스트로 고정**. 전체 문장은 카드에. 보기 문구를 따로 짧게 쓰려면 `map.json`에 칸을 하나 더 둬야 해 보류 |
| 개발 서버에서 코드 수정 후 HMR로 앱이 두 번 뜨면 키가 두 번 먹음 | 새로 고침하면 사라짐. 배포본과 무관 |
| "필요한 것" 2순위 오답(다른 칸 재료)은 사람에 따라 "간접적으로 필요"하다고 볼 여지 | 1순위(뒤 버튼이 만드는 것)를 먼저 써서 줄임. 문구에 "직접"을 넣음 |

## 6-1. v0.6 추가 분석 — S1 기준정보 칸 · S0 "SO 아님" (Plan FM-09·10, Design 7-2)

> 분석일 2026-12-05 · **결과: 9 / 9 = 100%** (전체 누계 45 / 45)

| 항목 | 구현 | 검증 | 결과 |
|---|---|---|:---:|
| FM-09 S1 칸, 두 바퀴 모두 S0 다음 (8칸 · 11칸) | `map.json` `btn-master`, `laps` | 테스트(칸 11 · [8, 11] · 앞 두 칸) + 브라우저(1바퀴 4×2 꽉 참) | ✅ |
| FM-09 holds·needs·next·can·근거 = Design 7-2 표 | `btn-master` | 테스트(holds 첫 낱말, "버튼 없음") + 브라우저(카드) | ✅ |
| FM-09 새 문제 `s1-no-button` · `s1-master-tables` (1판) | `questions.json`, `questionIds` | validate(해설에 정답) + 브라우저(문제 카드) | ✅ |
| FM-10 `ButtonCard.caution` + "⚠ 헷갈림 주의" 줄 | `types`, `schema`, `button-card`, `card.caution` | 테스트 + 브라우저(S0 카드 빨간 줄) | ✅ |
| FM-10 새 문제 `s0-not-so` | `questions.json`, S0 `questionIds` | validate + 테스트 | ✅ |
| next 오답 규칙 보강 (같은 버튼 이름·S 번호 언급 제외) | `node-questions.stepsIn/nextDistractors` | 테스트(S1 ↔ 확정 서로 오답 아님, 시드 10) + 11칸 모두 4종 생성 | ✅ |
| 블록 줄바꿈: 가운뎃점(·) 뒤에서도 끊음 | `render/text.splitLongWord` | 브라우저("EQUIPMENT· / WORKER 명부 / ← 누가?") | ✅ |
| 카드 긴 이름 가로 넘침 방지 | `cardRow` dd `min-w-0 break-words` | 브라우저(S1 카드 가로 스크롤 사라짐) | ✅ |
| S1 "누가?" 문구도 끝 괄호 제거 가능하게 항목명 정리 | needs `ITEM·BOM·ROUTING (품목·부품·공정)` 형태 | 테스트(모든 칸 giver 문구에 괄호 없음) | ✅ |

검사: typecheck 0 · test 142 통과 · validate 통과(칸 11 · 문제 53) · build JS gzip 62.4KB

## 6-2. v0.6.1 지도 논리 바로잡기 (Plan FM-11~14, Design 7-3)

> 분석일 2026-12-05 · **결과: 13 / 13 = 100%** (전체 누계 58 / 58)

| 항목 | 구현 | 검증 | 결과 |
|---|---|---|:---:|
| FM-11 `map.baseIds` — 기준정보는 바퀴 칸에서 빠짐 (1바퀴 7·2바퀴 10 + 바탕 1) | `map.json` 한·영, 스키마, `MapData.baseIds` | 테스트(구조) + validate 4팩 | ✅ |
| FM-11 바퀴 밝힘 = 바탕 + 바퀴 칸 | `lapLit(map, lap, progress)` | 테스트(사슬만 다 밝혀도 2바퀴 안 열림) | ✅ |
| FM-11 "▶ 다음" 바탕 먼저 | `nextTarget` | 테스트 + 브라우저("▶ 다음 칸: S1 기준정보") | ✅ |
| FM-11 토큰은 사슬만, 바탕을 깨도 안 움직임 | `tokenNode`, `MapMode.tokenSpot`, `record` | 테스트(기준정보 깸 → move 없음, S0 깸 → S0→수신) + 브라우저(토큰이 S0 위) | ✅ |
| FM-11 바탕 줄 화면 | `map-screen.baseRow` | 브라우저(PC·390·320, 한·영 "바탕"/"Base") | ✅ |
| FM-12 `map.groups`, 같은 묶음 사이 "＋", "순서 없음" 꼬리표 (1바퀴는 표시 없음) | `MapMode.mapView` joinNext·anyOrder, `chainCard` | 테스트(불출·점검 ＋, 배치 꼬리표만, 확정 없음) + 브라우저 | ✅ |
| FM-13 🏢 ERP 표지 + ★ 봉투가 그리로 | `erpMark` `data-erp`, `animate` | 브라우저 실측: 봉투 끝 위치가 ERP 표지 가운데에서 9px 안, 투명해짐 | ✅ |
| FM-14 `collect(cardId, packId)` — 다른 팩 같은 id 무시 | `MapMode.collect/collectFrom`, `app.react` | 테스트(MES 기본 `work-order` → 안 모임, dev-core 연습장 → 모임, 지도 판 → 지도 팩) | ✅ |
| 검사: 바탕을 사슬에 또 넣음·없는 바탕/묶음 칸 | `checkMap` | 테스트 3종 | ✅ |
| 실측 변경: "＋" 동그라미, ▼ 오른쪽, 토큰 왼쪽 위, 360 미만 이름표 숨김 | map-screen | 브라우저: 토큰 ↔ 연결 표시 겹침 0 (320·390·1280 × 1·2바퀴) | ✅ |
| 실측 변경: 주 버튼 sticky | map-screen | 브라우저: 9가지(3 폭 × 1바퀴·2바퀴·사건)에서 버튼이 화면 안 | ✅ |
| 영어판 같은 구조 | `dev-core-en/map.json` | english-edition 테스트(바퀴·칸 구조 같음) + 브라우저("Base"·"Any order ＋") | ✅ |
| 파일 기준 | app.ts 300 · map-mode 231 · map-screen 230 | wc | ✅ |

검사: typecheck 0 · test 162 통과 · validate 4팩 통과 · build JS gzip 77.0KB · 스크립트 오류 0

## 7. 데이터 결정 (준 "확정")

- `DELIVERED_YN` 분류 IS → **ERP**: ERP 오더 테이블(MOCK_SAP_ORDER)의 칸이고, 값은 수신 tx A가 N → Y로 바꿈 (HANDOFF 남은 일 2번 해결)
- 오더 수량·창고 Lot = ERP, PBT·비가동·PRI = 기준정보 담당 (회사마다 다름 — 카드 `note`에 표시)
