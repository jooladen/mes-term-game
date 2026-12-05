# mobile-fit Gap Analysis (v0.6 ②)

> **대상**: Plan `mobile-fit.plan.md` + Design `mobile-fit.design.md` ↔ 구현
> **분석일**: 2026-12-05 · **분석자**: 앨리
> **결과**: **일치율 100%** (18 / 18)

## 1. 검증 요약

| 검사 | 결과 |
|---|---|
| typecheck | 에러 0건 |
| test | 142개 통과 (화면 크기는 브라우저 실측으로 검증 — 아래) |
| build | JS gzip 62.5KB + CSS 6.4KB |
| 휴대폰 실측 | Playwright 모바일 흉내(터치·`pointer: coarse`): 폭 390×844, 320×568 |
| PC 실측 | Playwright 데스크톱 1280×800 (마우스) |

## 2. 요구사항 (Plan 3.1)

| ID | 내용 | 구현 | 검증 | 결과 |
|---|---|---|---|:---:|
| MF-01 | 게임판이 폭에 맞춰 축소, PC는 480 그대로 | canvas `w-full h-auto aspect-[3/4]`, main `max-w-[480px]` | 폭 390 → 374×498.7 (3:4) · PC → 480×640 | ✅ |
| MF-02 | 최소 화면 320×480 | `MIN_VIEWPORT` | 320×568에서 안내 없이 지도 표시 | ✅ |
| MF-03 | 보기 칸 탭 = 고르기, 블록 탭 = 카드, 두 번 탭 확대 없음 | 기존 `onCanvasClick`/`hitTest` + `touch-manipulation` | 탭으로 2번 칸 착지(빨강), 블록 탭 → 카드 열림, 30번 탭으로 판 끝까지 | ✅ |
| MF-04 | 터치 기기 전용 ⏸ | `#pause-btn` `touch:inline-flex`, `Hud.onTogglePause` | 터치: 보임·눌러서 "일시정지" 화면 / PC: `display:none` | ✅ |
| MF-05 | 좁은 화면 지도·카드·HUD 넘침 없음 | 여백·간격 `sm:` 분기, 칸 글자 11px, 360 미만 최고 점수 숨김 | 폭 390·320 모두 `scrollWidth` = 화면 폭 (지도·결과) | ✅ |

**5 / 5**

## 3. Design 항목

| Design | 항목 | 구현 | 결과 |
|---|---|---|:---:|
| 1장 | Canvas 내부 480×640 그대로, 그리기 코드 무변경 | `CANVAS`·`canvas-renderer` 손대지 않음 | ✅ |
| 1장 | 클릭 좌표는 기존 비율 변환으로 맞음 | 탭 착지 칸 = 누른 칸 (실측) | ✅ |
| 2장 | `main` 폭 | `w-full max-w-[480px] px-2 sm:px-0` | ✅ |
| 2장 | canvas 클래스 | `h-auto w-full aspect-[3/4] touch-manipulation` | ✅ |
| 2장 | HUD ⏸ + 좁은 화면 글자 | `text-xs sm:text-sm`, `gap-2 sm:gap-3` | ✅ |
| 2장 | `MIN_VIEWPORT` 320×480 | constants | ✅ |
| 2장 | PANEL `p-4 sm:p-6` | dom (PC 24px 실측) | ✅ |
| 2장 | overlay `p-2 sm:p-4` | index.html (PC 16px 실측) | ✅ |
| 2장 | 지도 격자 `gap-x-2 sm:gap-x-4`, 칸 글자 | map-screen (PC 16px 실측) | ✅ |
| 2장 | `ui/hud` `onTogglePause`, `HudView.playing` | 플레이 중이 아니면 흐리게·비활성 | ✅ |
| 2장 | `app.ts` 기존 `togglePause` 재사용 | `handleUi("togglePause")` | ✅ |
| 3장 | 손가락 조작 표 5줄 | 위 MF-03·04 | ✅ |
| 4장 | 확인 방법 (휴대폰 크기 한 판 · PC 그대로 · 글자 가독성) | 1장 표 + 스크린샷 | ✅ |

**13 / 13** · **계 18 / 18 = 100%**

## 4. 실측 중 찾아 고친 것

| 발견 | 고침 |
|---|---|
| 폭 320에서 HUD 판 제목이 "공…"으로 사라짐 | 360 미만에서 "최고" 점수 숨김 → 제목 67px 확보 |
| 결과 화면 가로 스크롤바가 잠깐 생김 (등급 도장이 3배 크기에서 내려앉는 동안) | PANEL `overflow-x-hidden` (PC에서도 무해) |

## 4-1. 후속 변경 (영문판 작업 중, english-edition 분석 C4)
- HUD에 언어 버튼(EN/한)이 생기며 휴대폰 판 제목이 좁아짐 → "최고"는 폭 640 미만에서 숨김(처음엔 360 미만), "연속"은 360 미만에서 숨김. PC(640 이상)는 그대로
- 실측: 390 영어 판 제목 74px · 320 영어 62px · 1280 그대로 (가로 넘침 0)

## 5. 알려진 한계

| 항목 | 판단 |
|---|---|
| 정답·오답 판정 연출 중(약 0.3초) ⏸를 누르면 무시됨 | 키보드 P와 같은 기존 엔진 규칙. 다음 블록이 떨어지면 바로 됨 |
| 버튼 문구의 키 안내 "(Esc)", "(Enter)", "(P)"가 휴대폰에서도 보임 | 동작엔 영향 없음. 영문판 때 문구 정리와 함께 볼 것 |
| 축소 배율 폭 390에서 약 0.78, 320에서 약 0.63 | 블록·보기 글자 실측 판독 가능 (스크린샷). 더 작은 화면은 범위 밖 |
| Chrome 확장(claude-in-chrome)이 세션 중 탭을 계속 닫아 PC 확인은 Playwright 데스크톱으로 대체 | 같은 dev 서버·같은 코드 |
