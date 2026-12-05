# clarity-pass Design Document (v0.6.2)

> **Plan**: `docs/01-plan/features/clarity-pass.plan.md` · **Date**: 2026-12-05 · **Status**: Approved (준 "2번 진행해")

## 0. WHY / WHAT
- **WHY**: 멈칫하게 만드는 4곳 제거
- **WHAT**: 아래 4가지

## 1. CP-01 도감 안내
- `DexGroup.noteKey?` — 그룹 제목 아래 작은 안내. 용어 카드 줄: `dex.termsNote` ko "용어 연습장 › 4판에서 모입니다" / en "Collected in Term practice › Stage 4"

## 2. CP-02 "입고" 두 뜻
| 곳 | 변경 |
|---|---|
| `mes-basic` `receiving` | name "입고" → "자재입고", aliases에 "입고" 추가 (현장에서 그냥 "입고"라고도 함) |
| `dev-core` `btn-receipt` | `caution` "완제품 입고(생산입고) — 협력사 자재가 들어오는 자재입고와 다름" (원본 앱 S7 제목이 "⑥ 생산입고") |
| `dev-core-en` `btn-receipt` | `caution` "Finished goods into the FG warehouse — not material receiving from suppliers" |
| 영어 `mes-basic-en` `receiving` | 이미 "Receiving" / S7 "Goods Receipt"로 구별 — 변경 없음 |

## 3. CP-03 터치 기기 문구
- `ui/i18n.setTouch(bool)` — main.ts에서 `matchMedia("(pointer: coarse)")`로 정함
- 터치일 때 `t(key)`:
  1. `key + "Touch"` 키가 사전에 있으면 그것 (`start.controlsTouch`, `start.titleControlsTouch`)
  2. 아니면 문구 끝의 키 안내 `" (Esc)" · " (Enter)" · " (P)"`를 뺌
- 터치 안내: ko "블록 탭 = 카드 · 아래 칸 탭 = 고르기 · ⏸ 일시정지" / "팩·판을 눌러 고르기" — en 같은 뜻
- PC(마우스)는 그대로

## 4. CP-04 플레이 중 언어 버튼
- `Hud.update`에서 `playing`이면 언어 버튼 `disabled` + 흐리게 (⏸ 버튼의 반대: ⏸는 플레이 중에만 켜짐)
