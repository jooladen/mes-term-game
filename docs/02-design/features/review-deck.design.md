# review-deck Design Document (v0.7)

> **Plan**: `docs/01-plan/features/review-deck.plan.md` · **Date**: 2026-12-05 · **Status**: Approved (준 "3번 진행해")

## 0. WHY / WHAT
- **WHY**: "3일 뒤 재시험 정답률"(처음 성공 지표)을 채운다 — 틀린 카드를 간격 두고 다시
- **WHAT**: 복습 상자(순수 계산) + 지도 버튼 + 복습 판

## 1. 복습 상자 `src/review.ts` (순수, 시간은 인자로)
```
ReviewItem = { cardId, box: 1 | 2, due(ms) }
ReviewDeck = { items: ReviewItem[], recall: { asked, correct } }   // recall = 3일 뒤 재시험 누적
```
| 함수 | 동작 |
|---|---|
| `addMisses(deck, cardIds, now)` | 각 카드 → box 1, due = now + 1일 (이미 있으면 box 1로 되돌림) |
| `dueItems(deck, now)` | due ≤ now, 빠른 순 |
| `applyReview(deck, { asked, failed }, now)` | failed → box 1·+1일 / 맞힘: box 1 → box 2·+3일, box 2 → 졸업(빠짐). box 2였던 카드 수만큼 recall.asked, 그중 맞힌 수 recall.correct |
| `nextDue(deck, now)` | 오늘 이후 가장 빠른 날까지 남은 날 수 + 그날 장수 (안내용) |
| `parseReview` | 깨진 저장값 → 빈 상자 |

- 간격: `REVIEW_INTERVAL_DAYS = { 1: 1, 2: 3 }`, 하루 = 86 400 000ms
- 저장: `mtg.review.{지도 팩 id}`
- "맞힘" = 복습 판에서 힌트 없이 맞힘(= 판이 끝날 때 `wrongCardIds`에 없음). 판이 게임 오버면 답하지 않은 카드는 그대로(맞힘으로 치지 않음): 맞힌 카드 = 이번 판에서 힌트 없이 맞힌 카드 목록(`land` 이벤트)

## 2. 복습 판
- `RoundSpec { kind: "review" }`
- `MapMode.buildRound(review)`: 오늘 카드 최대 `REVIEW_MAX = 6`장 → 카드 종류별 문제 1개
  - 버튼 카드: `buildNodeQuestions` 4종 중 하나
  - 직접 쓴 문제: `buildAuthoredQuestion`
  - 용어: `buildQuestions(그 팩 용어 전체)` 중 그 용어 문제 하나
- 판 제목 "🔁 복습"

## 3. 기록 흐름
| 판 | 끝날 때 |
|---|---|
| 지도 칸·사건 | `wrongCardIds` → `addMisses` |
| 연습장 (지도 팩과 같은 팩일 때만) | 같음 |
| 복습 | `applyReview({ asked: 판의 카드, failed: wrongCardIds, passed: 힌트 없이 맞힌 카드 })` |

## 4. 화면
- 지도: 오늘 카드가 있으면 주 버튼 위에 "🔁 오늘 복습 {n}장" (노란 버튼). 없고 상자에 카드가 있으면 작은 글 "🔁 다음 복습: {when} {n}장" (when = 내일 / {d}일 뒤)
- 결과: 복습 판이면 "🔁 맞힘 {passed}장 → 다음 간격 · 다시 {failed}장 → 내일"
- 문구 한·영

## 5. 구현 중 변경 (분석 4장)
| # | 원문 | 구현 | 이유 |
|---|---|---|---|
| C1 | (없음) | 복습 결과의 "다시 하기" — 오늘 다시 볼 카드가 없으면 지도로 | 복습을 다 하면 카드가 내일·3일 뒤로 가서 다시 하기를 눌러도 아무 일이 없었음 (브라우저에서 발견) |
| C2 | RV-06 "기록" | 기록 + 도감 위 "🎯 3일 뒤 재시험 정답률 n% (m장)" | 처음 Plan의 성공 지표를 준이 직접 볼 수 있게 |
| C3 | 1장 "맞힘 = 판이 끝날 때 wrongCardIds에 없음" | 맞힘 = 복습 판에서 힌트 없이 맞힌 카드(`collectFrom`이 표시) − wrongCardIds | 게임 오버면 답 못 한 카드를 맞힘으로 치지 않기 위해 (1장 끝 문장과 같은 뜻으로 통일) |
| C4 | 영어 "{count} cards" | "Review today ({count})" | "1 cards" 문법 |
| C5 | (없음) | 연습장 키 처리 `titleCommand`를 `PackSession`으로 | app.ts 300줄 기준 (301 → 298) |
