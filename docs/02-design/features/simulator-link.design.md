# simulator-link Design Document (v0.6 ③④)

> **Plan**: `docs/01-plan/features/simulator-link.plan.md` · **Date**: 2026-12-05 · **Status**: Approved (준 "진행해")

## 0. WHY / WHAT
- **WHY**: 카드 이름이 시뮬레이터와 어긋나는 것을 사람 눈 대신 검사, 외운 것을 바로 눌러 보게
- **WHAT**: 대조 검사 + `/lab/` 실습장 + 버튼 카드 링크

## 1. 파일
| 파일 | 역할 |
|---|---|
| `scripts/sync-lab.ts` (새) | 원본(기본 `../../mes-plus2/index.html`, 인자로 바꿀 수 있음) → `public/lab/index.html`. `</body>` 앞에 연결 코드 1곳 추가 + 맨 위 주석 "사본 — 원본 수정 금지, pnpm sync:lab" |
| `src/content-loader/lab-schema.ts` (새, 순수) | `parseLabSchema(html)` → 테이블별 칼럼 · 앱의 대문자 낱말 / `checkLabNames(text, schema)` → 오류 목록 |
| `scripts/validate-content.ts` | `pack.lab`이 있으면 `public/` 아래 사본을 읽어 대조. 결과 줄 "✓ [dev-core] 실습장 대조: 테이블.칼럼 n개 · 이름 n개" |
| `schema.ts`·`types.ts` `Pack.lab?` | 시뮬레이터 주소 (`"lab/index.html"`) |
| `ui/button-card.ts` | 칸 이름의 S 번호 → 링크 `lab/index.html#S3` (새 탭, `rel="noopener"`) |
| `package.json` | `"sync:lab": "tsx scripts/sync-lab.ts"` |

## 2. 대조 규칙
| 대상 | 규칙 | 근거 |
|---|---|---|
| `TABLE.COLUMN` (예: `BOM.QTY_PER`) | 테이블이 `CREATE TABLE/VIEW`에 있고, 그 칼럼이 정의에 있어야 함 | 칼럼 = `이름 + 타입(VARCHAR·NUMBER·INTEGER·CHAR·TEXT·DATE)` |
| 밑줄 대문자 이름 (예: `IF_FLAG`, `OPS_DONE`) | 시뮬레이터 어딘가(스키마·코드·상태값)에 같은 낱말이 있어야 함 | 상태값(`OPS_DONE`)·코드 상수(`FG_ITEM`)도 앱의 이름 |
| 밑줄 없는 낱말 (MES, BOM …) | 검사 안 함 | 일반 낱말과 구별 불가 |
- 대상 파일: 그 팩의 `terms.json`·`questions.json`·`map.json`

## 3. 연결 코드 (사본에만)
- `location.hash`가 `#S0`~`#S7`이면 `.step[data-step="S3"]`로 `scrollIntoView({block:"center"})` + 2초 강조(테두리). `hashchange`에도 반응
- 원본 동작에 끼어들지 않음 (읽기·스크롤만)

## 3-1. 구현 중 변경 (분석 4장)
- C1 사본 안내 주석은 `<!DOCTYPE html>` 바로 뒤 (앞에 두면 호환 모드)
- C2 `labStepUrl`은 `core/lab-link.ts` (ui → core 의존 방향 유지)

## 4. 버튼 카드 링크
- 문구: "🧪 실습장에서 S3 직접 눌러 보기 ↗"
- 칸 이름에 S 번호가 없으면 링크 없음. 팩에 `lab`이 없어도 없음
- 플레이 중 카드(일시정지 상태)에서 눌러도 새 탭이므로 게임은 그대로 멈춰 있음
