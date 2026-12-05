import { accuracy, gradeFor } from "./core/grade";
import type { GameState, Term } from "./core/types";
import type { EndSummary } from "./ui/dom";

const PERCENT = 100;

/** 끝난 판의 상태 + 저장된 최고 점수 → 결과 화면 데이터 (순수 함수) */
export function createEndSummary(
  state: GameState,
  previousBest: number,
  termById: ReadonlyMap<string, Term>,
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
    wrongTerms: state.wrongTermIds.flatMap((id) => termById.get(id) ?? []),
  };
}
