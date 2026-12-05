import { accuracy, gradeFor } from "./core/grade";
import type { GameState } from "./core/types";
import type { EndSummary } from "./ui/dom";

const PERCENT = 100;

/**
 * 끝난 판의 상태 + 저장된 최고 점수 → 결과 화면 데이터 (순수 함수).
 * 틀린 카드는 id → 표시 이름(용어 이름 또는 문제 문구)으로 바꾼다.
 */
export function createEndSummary(
  state: GameState,
  previousBest: number,
  labelOf: ReadonlyMap<string, string>,
): EndSummary {
  const cleared = state.status === "stageClear";
  const { correctCount, answeredCount, score } = state;
  return {
    grade: gradeFor(correctCount, answeredCount, cleared),
    accuracyPercent: Math.round(accuracy(correctCount, answeredCount) * PERCENT),
    cleared,
    score,
    best: Math.max(previousBest, score),
    newBest: score > previousBest,
    maxCombo: state.maxCombo,
    wrongCards: state.wrongCardIds.flatMap((id) => {
      const label = labelOf.get(id);
      return label === undefined ? [] : [{ id, label }];
    }),
  };
}
