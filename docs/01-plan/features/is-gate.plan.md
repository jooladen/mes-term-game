# is-gate Planning Document (v0.7.4)

> **Summary**: IS를 "버튼"이 아니라 ERP와 MES 사이 **관문**으로 고쳐 그리고, ★ 봉투가 MES → IS → ERP로 가게 한다
> **Date**: 2026-12-05 · **Status**: Approved (준 "1~3 진행해, 같은 조건으로")
> **Why now**: "수신이 IS이고 IF_PROD_ORDER은 이상한데.....확인해줘 / MES는 IS하고만 통신하는데?" (준, 2026-12-05)

## 1. 의도 (WHY)
- v0.7.3이 S2 수신을 IS 구역에 넣어 "IF_PROD_ORDER가 IS에 있다"로 읽힘 — **틀림**
- 근거 (실습장 mes-plus2 원본):
  - "MES는 SAP를 직접 보지 못하고, IS(인터페이스 서버)를 거쳐서만 받습니다"
  - IF 모니터 `MES ↔ 가짜 IS ↔ 가짜 SAP`
  - `IF-PP-001 생산오더 수신 RCV GET` → MES가 IS에 GET, 결과를 **MES DB**의 `IF_PROD_ORDER`에 넣음
  - ★ 송신 `IF-MM-001`·`IF-PP-002`·`IF-PP-003`은 MES가 IS에 POST
- 원인: 앨리가 원본 대조 없이 게임 데이터의 `system: "IS"`만 보고 구역을 그림

## 2. 산출물 (WHAT)
- S2 수신 = MES 칸 (하늘색 윗줄, 카드·블록 칩 MES)
- S0 ▶ S2 사이 화살표 자리에 보라색 "🔗 IS ▶" 관문 (버튼 아님)
- ★ 봉투: ★ 칸 → 🔗 IS 관문 → 🏢 ERP 구역 (두 번 비행)

## 3. 범위

### 3.1 Included
- [x] IG-01 IS 구역 제거 (ERP 구역·MES 이름표는 그대로)
- [x] IG-02 ERP 칸 다음 화살표를 🔗 IS 관문으로 (가로 화살표일 때)
- [x] IG-03 `btn-receive.system` IS → MES (dev-core, dev-core-en `map.json`)
- [x] IG-04 ★ 봉투 두 번 비행 (관문 없으면 ERP로 바로)
- [x] IG-05 PC·390·320·라이트·영문·2바퀴 겹침 없음 (🚚 토큰·ERP 이름표와 안 겹침)

### 3.2 Excluded
| 항목 | 이유 |
|---|---|
| 문제 10개의 "IS" 칩 (수신 누락·500·트랜잭션 밖 등) | 문제 **주제가 IS 연계**라는 뜻 — 맞음 |
| 카드에 "IS DB" 서술 | 회사마다 다름 — 준 결정 전 (실습장엔 `MOCK_IS_LOG`만) |
| S1 기준정보 소속 | 준 결정 전 |

## 4. 성공 기준
- [x] 지도에서 S2 수신이 MES(하늘색), S0과 S2 사이에 🔗 IS 관문
- [x] 봉투가 관문을 거쳐 ERP 구역에 도착 (브라우저 측정)
- [x] typecheck·test·validate·build 0 에러, 분석 100%
