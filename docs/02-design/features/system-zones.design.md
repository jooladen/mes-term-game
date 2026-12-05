# system-zones Design Document (v0.7.3)

> **Plan**: `docs/01-plan/features/system-zones.plan.md` · **Date**: 2026-12-05 · **Status**: Approved

## 0. WHY / WHAT
- **WHY**: 시스템 경계(ERP → IS → MES)를 지도에서 바로 읽게
- **WHAT**: IS 구역 + MES 이름표

## 1. 그림
```
바탕 [S1 기준정보]                         🏭 MES
┌┄┄┄┄┄┄┐ ┌┄┄┄┄┄┄┐
┊S0 오더생성┊▶┊ S2 수신 ┊▶ [S2 확정] ▶ [S3 불출★]
└┄🏢 ERP┄┘ └┄🔗 IS┄┘                      ▼
```

## 2. 구현 — `src/ui/map-screen.ts`만
| 항목 | 내용 |
|---|---|
| `ZONES: Partial<Record<SystemTag, {border, text, label}>>` | ERP `border-amber-500`·"🏢 ERP", IS `border-violet-400`·"🔗 IS". MES는 구역 없음(이름표) |
| `systemZone(system, row, col)` | erp-zone의 `erpZone`을 시스템별로 일반화. `data-zone=<system>`, ERP만 `data-erp`(봉투 도착지 그대로) |
| 간격 | `-m-0.5 sm:-m-1` — 휴대폰 칸 사이 8px에서 두 점선 사이 4px (erp-zone의 `-m-1`은 ERP 하나일 때 값) |
| MES 이름표 | `baseRow` 오른쪽 끝, 하늘색 글 "🏭 MES" (`text-sky-600 dark:text-sky-300`), `data-mes`. 사슬에 MES 칸이 하나라도 있을 때만 |
| 이름표 글 | 시스템 이름이라 한·영 같음 → i18n 키 없이 상수 |

## 2-1. 정정 (v0.7.4 is-gate)
- **IS 구역은 틀렸다** — S2 수신은 MES 버튼(MES가 IS에 GET → MES DB의 `IF_PROD_ORDER`). IS는 칸이 아니라 S0 ▶ S2 사이 **관문**으로 바뀜 (`docs/02-design/features/is-gate.design.md`)
- `ZONES`는 ERP만 남음. MES 이름표·간격(`-m-0.5 sm:-m-1`)은 그대로

## 3. 문서
- erp-zone Design 2장 `erpZone` → 이 문서 2장 `systemZone`으로 대체 표시
