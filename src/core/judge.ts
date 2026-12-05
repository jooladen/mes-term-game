import {
  COMBO_FOR_FLOOR_DOWN,
  MAX_SPEED_MULTIPLIER,
  POINTS_BASE,
  POINTS_PER_COMBO,
  SPEED_STEP_PER_CORRECT,
} from "./constants";

export type Progress = {
  score: number;
  combo: number;
  maxCombo: number;
  correctCount: number;
  answeredCount: number;
  floorRows: number;
  speedMultiplier: number;
};

export function speedFor(correctCount: number): number {
  return Math.min(MAX_SPEED_MULTIPLIER, 1 + correctCount * SPEED_STEP_PER_CORRECT);
}

/** 정답·오답 1회에 따른 진행 값 변화 (Design 5.3) */
export function applyAnswer(progress: Progress, correct: boolean): Progress {
  const answeredCount = progress.answeredCount + 1;
  if (!correct) {
    return { ...progress, answeredCount, combo: 0, floorRows: progress.floorRows + 1 };
  }

  const combo = progress.combo + 1;
  const correctCount = progress.correctCount + 1;
  const floorDown = combo % COMBO_FOR_FLOOR_DOWN === 0 && progress.floorRows > 0;
  return {
    score: progress.score + POINTS_BASE + progress.combo * POINTS_PER_COMBO,
    combo,
    maxCombo: Math.max(progress.maxCombo, combo),
    correctCount,
    answeredCount,
    floorRows: floorDown ? progress.floorRows - 1 : progress.floorRows,
    speedMultiplier: speedFor(correctCount),
  };
}
