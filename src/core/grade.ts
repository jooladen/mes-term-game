export const GRADES = ["S", "A", "B", "C"] as const;
export type Grade = (typeof GRADES)[number];

/** 등급 기준 정답률 (Design game-polish 3장) */
export const GRADE_THRESHOLDS = { S: 0.95, A: 0.85, B: 0.7 } as const;

export function accuracy(correctCount: number, answeredCount: number): number {
  return answeredCount === 0 ? 0 : correctCount / answeredCount;
}

/** S는 판을 끝까지 클리어해야만 받을 수 있다 */
export function gradeFor(correctCount: number, answeredCount: number, cleared: boolean): Grade {
  const rate = accuracy(correctCount, answeredCount);
  if (answeredCount === 0) return "C";
  if (cleared && rate >= GRADE_THRESHOLDS.S) return "S";
  if (rate >= GRADE_THRESHOLDS.A) return "A";
  if (rate >= GRADE_THRESHOLDS.B) return "B";
  return "C";
}
