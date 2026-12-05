# mobile-fit Design Document (v0.6 ②)

> **Plan**: `docs/01-plan/features/mobile-fit.plan.md` · **Date**: 2026-12-05 · **Status**: Approved (준 "진행해")

## 0. WHY / WHAT
- **WHY**: 휴대폰에서 "창을 키워 주세요"로 멈춤
- **WHAT**: PC는 그대로, 휴대폰은 게임판을 폭에 맞춰 축소 + 손가락 조작

## 1. 원칙: 그림은 그대로, 보여 주는 크기만 바꾼다
- Canvas 내부 좌표는 480×640 그대로 (`CANVAS`). 게임 규칙·그리기 코드는 손대지 않음
- 보여 주는 크기만 CSS로: `w-full max-w-[480px] aspect-[3/4]` → 폭 480 이상이면 지금과 같음
- 클릭 좌표는 이미 `hitTest`가 `getBoundingClientRect` 비율로 바꾸므로 줄어든 화면에서도 맞음

## 2. 바꿀 곳
| 파일 | 변경 | PC 영향 |
|---|---|---|
| `index.html` `main` | `w-[480px]` → `w-full max-w-[480px] px-2 sm:px-0` | 없음 (폭 ≥ 480) |
| `index.html` canvas | `w-[480px] h-[640px]` → `w-full h-auto aspect-[3/4] touch-manipulation` | 없음 |
| `index.html` HUD | 터치 기기 전용 ⏸ 버튼 `#pause-btn` (`hidden pointer-coarse:inline-flex`) · 좁은 화면 글자 `text-xs sm:text-sm` | 없음 (마우스 기기에선 숨김, ≥640은 sm) |
| `core/constants` `MIN_VIEWPORT` | 560×640 → 320×480 | 없음 |
| `ui/dom` PANEL | `p-6` → `p-4 sm:p-6` | 없음 |
| `index.html` overlay | `p-4` → `p-2 sm:p-4` | 없음 |
| `ui/map-screen` 격자 | `gap-x-4` → `gap-x-2 sm:gap-x-4`, 칸 글자 좁은 화면에서 `text-[11px]` | 없음 |
| `ui/hud` | ⏸ 버튼 → `onPause` (플레이 중 일시정지/계속) | 없음 |
| `app.ts` | `onPause` = 기존 `togglePause` 처리 재사용 | 없음 |

## 3. 손가락 조작
| 동작 | 처리 |
|---|---|
| 보기 칸 탭 | 브라우저가 click으로 바꿈 → 기존 `onCanvasClick` (칸 글자 영역) |
| 블록 탭 | 기존 `hitTest` 블록 판정 (+12px 여유) → 카드 |
| 두 번 탭 확대·300ms 지연 | `touch-action: manipulation` |
| 일시정지 | ⏸ 버튼 (터치 기기만) |
| 카드 닫기·다시 하기·지도로 | 기존 HTML 버튼 그대로 |

## 4. 확인 방법
- 브라우저 창을 휴대폰 크기(폭 375 등)로 줄여 지도 → 한 판 → 결과 → 지도. 가로 스크롤 없음
- PC 크기에서 캔버스 480×640 그대로인지 `getBoundingClientRect`로 확인
- 축소된 블록 글자 가독성 확인 (안 되면 여기에 변경 기록)
