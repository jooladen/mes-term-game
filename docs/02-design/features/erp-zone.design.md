# erp-zone Design Document (v0.7.2)

> **Plan**: `docs/01-plan/features/erp-zone.plan.md` · **Date**: 2026-12-05 · **Status**: Approved

## 0. WHY / WHAT
- **WHY**: S0 오더생성은 ERP에서 하는 일인데 지도에서 ERP 표지와 떨어져 있어 거꾸로 읽힘
- **WHAT**: S0 둘레 ERP 구역 + 봉투 도착지 통일

## 1. 그림
```
바탕 [S1 기준정보]                (오른쪽 ERP 표지 없음)
┌──────────┐
│ S0 오더생성 │ ▶ [S2 수신] ▶ [S2 확정] ▶ [S3 불출★]
└─🏢 ERP──┘                                  ▼
```

## 2. 구현 — `src/ui/map-screen.ts`만
| 항목 | 내용 |
|---|---|
| `erpZone(row, col)` (v0.7.3 system-zones에서 `systemZone`으로 일반화, 바깥 여백 `-m-0.5 sm:-m-1`) | 사슬 격자에서 ERP 칸과 **같은 칸(grid cell)**에 겹쳐 놓는 장식. `pointer-events-none`, 주황 점선(`border-dashed border-amber-500`), 칸보다 4px 바깥(`-m-1`, 휴대폰 칸 사이 8px의 절반) |
| 이름표 | "🏢 ERP" — 구역 **아래 가운데**. 위 왼쪽은 🚚 AUFNR 토큰 자리라 피한다. 바탕은 패널색(`bg-white dark:bg-slate-900`)으로 점선을 끊어 읽히게 |
| 칸 위 | 칸 카드는 구역 뒤에 append → 카드가 구역 점선 위로 그려짐 |
| `data-erp` | 구역에 붙인다 → `animate`의 봉투 `placeAt(..., "[data-erp]")`는 그대로 |
| 대상 | 사슬 칸 중 `node.system === "ERP"` (지금은 S0 하나, 두 바퀴 모두 첫 칸) |
| `baseRow` | `erpMark()` 제거, 바탕 라벨 + 바탕 칸만 |
| 없을 때 | ERP 칸이 없는 지도면 `placeAt`이 대상 없음으로 돌아감 → 봉투는 제자리에서 사라짐 (오류 없음) |

## 3. 문서
- factory-map Design 7장 "바탕 줄 화면 / ★ 봉투" 줄에 "erp-zone에서 변경" 표시
