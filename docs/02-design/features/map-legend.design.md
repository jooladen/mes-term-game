# map-legend Design Document (v0.7.5)

> **Plan**: `docs/01-plan/features/map-legend.plan.md` · **Date**: 2026-12-05 · **Status**: Approved

## 0. WHY / WHAT
- **WHY**: 지도 표시 뜻을 모름 + ★ 두 뜻
- **WHAT**: ✉️ 표시 · 범례 상자 · 첫 방문 자동 · 문구

## 1. ✉️ 표시 (A)
- `core/constants.ERP_SEND_MARK = "✉️"` — UI·Canvas가 같은 값을 쓴다
- 지도 칸(`map-screen.nodeCard`), 버튼 카드(`button-card`), 문제 카드(`question-card`): `title`/`aria-label` = `card.flowSend`("ERP로 보냄 (송신)")
- 떨어지는 블록(`render/block-marks`): `fillText(ERP_SEND_MARK)` — 색 지정 무의미(이모지), 크기는 기존 `STAR_FONT_PX`

## 2. 범례 상자 (B) — `src/ui/map-legend.ts` (새 파일, map-screen 300줄 기준)
- `legendButton(onToggle)`: 📖 도감 버튼 옆 "?" (aria `map.legend`)
- `legendBox(onClose)`: 머리줄과 지도 사이에 끼우는 상자(덮지 않음 — 휴대폰에서 겹칠 걱정 없음), 줄마다 표시 + 뜻
  | 줄 | ko |
  |---|---|
  | 🏢 ERP | SAP. 생산오더가 생기는 곳 |
  | 🔗 IS | 중계 서버. MES는 IS하고만 주고받는다 |
  | 🏭 MES | 현장 버튼 — 점선 밖 모든 칸 |
  | ✉️ | 결과를 IS 거쳐 ERP로 보내는 버튼 |
  | ★★★ | 받은 별 — 정답률 90%↑ ★★★ · 70%↑ ★★ · 클리어 ★ |
  | 🚚 AUFNR | 이 오더(오더번호)가 지금 있는 칸 |
  | 바탕 | 먼저 깔려 있어야 하는 기준정보(품목·BOM·공정·설비·작업자) |
  | 순서 없음 ＋ | 묶인 버튼은 아무 순서로 해도 된다 |
  | 칸 하나 | 문제 5~6개 한 판. 틀리면 그 문제가 다시 나온다 |
- 열기/닫기는 화면 안(DOM)에서만 — 앱 상태 없음. 맨 아래 "알겠어요" 버튼 + "?" 다시 누르면 닫힘

## 3. 첫 방문 (C)
- `STORAGE_KEYS.legendSeen = "mtg.legendSeen"` (팩과 무관, 한 번)
- `MapMode.legendFirst` (저장값 없음 → true), `MapMode.markLegendSeen()`
- `MapView.legendOpen`, `MapHandlers.onLegendShown` — 자동으로 열 때 곧바로 저장 (닫지 않고 Enter로 판을 시작해도 다음엔 안 뜸)

## 4. 문구 (D)
| 키 | ko | en |
|---|---|---|
| `map.next` | ▶ 시작: {label} | ▶ Play: {label} |
| `map.hint` | 칸 하나 = 문제 5~6개 한 판 · 모르면 블록을 눌러 카드 보기 | 1 button = 5–6 questions · Stuck? Tap the block |
| 실측 | 칸 5~6 (점검·배치 5), 사건 3~4 — `MAX_NODE_QUESTIONS = 6` | |
- 실측값은 테스트로 고정(문구와 어긋나면 실패)
