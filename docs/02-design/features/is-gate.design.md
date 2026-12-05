# is-gate Design Document (v0.7.4)

> **Plan**: `docs/01-plan/features/is-gate.plan.md` · **Date**: 2026-12-05 · **Status**: Approved

## 0. WHY / WHAT
- **WHY**: MES는 IS하고만 통신하고, IS는 버튼이 아니라 중계 지점 — 지도가 이걸 거꾸로 그렸음
- **WHAT**: IS 관문 + S2 수신 MES + 봉투 IS 경유

## 1. 그림
```
┌┄┄┄┄┄┄┐  ┌🔗┐                                 🏭 MES
┊S0 오더생성┊ │IS│ [S2 수신] ▶ [S2 확정] ▶ [S3 불출★]
└┄🏢 ERP┄┘  └▶┘
✉️ ★ 칸 → 🔗 IS 관문 → 🏢 ERP 구역
```

## 2. 관문 — `src/ui/map-screen.ts`
| 항목 | 내용 |
|---|---|
| 자리 | ERP 칸 카드의 화살표 자리(`ARROW_PLACE`의 ▶/◀)에 화살표 대신 붙임. ▼(줄바꿈)이면 그냥 화살표 |
| 모양 | 세로 알약 `🔗` / `IS` / 화살표 — 폭 약 18px(휴대폰 칸 사이 8px → 양쪽 칸에 5px씩만 걸침), 보라(`bg-violet-500` 흰 글), `z-30` |
| 왜 세로·가운데 | 위 왼쪽 = 🚚 토큰 자리(S2가 목표일 때 S2 왼쪽 위), 아래 가운데 = ERP 이름표 자리 — 둘 다 피함 |
| 표시 | `data-is` (봉투 경유지), `aria-hidden` 없음 — 장식이지만 글("IS")로 읽혀도 됨, `pointer-events-none` |
| 구역 | `ZONES`에서 IS 제거 → ERP만 |

## 3. 봉투 두 번 비행
- `flyEnvelope(container, fromId)`로 분리 (animate 50줄 기준)
- 1단: ★ 칸 → `[data-is]` (`ENVELOPE_MS` 900)
- 2단: `[data-is]` → `[data-erp]` (`ENVELOPE_HOP_MS` 500) 후 투명
- 관문이 없으면 1단 목표 = `[data-erp]`, 2단 없음
- 효과음은 처음 한 번 (기존 `onAnimate("envelope")`)

## 4. 데이터
- `content/packs/dev-core/map.json`, `dev-core-en/map.json`: `btn-receive.system` `"IS"` → `"MES"`
- 영향: 칸 윗줄 색(보라 → 하늘), 칸 카드·지도 판 블록의 시스템 칩(`node-questions`가 `node.system` 사용)

## 5. 문서
- system-zones Design 2장: IS 구역 → is-gate에서 관문으로 대체 표시
