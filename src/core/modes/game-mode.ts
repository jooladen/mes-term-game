import type { BuildResult } from "../question-factory";
import type { AuthoredQuestion, Category, GameState, PromptTemplates, Rng, Term } from "../types";

export type RoundInput = {
  terms: readonly Term[];
  /** 직접 쓴 문제 (그 판의 것만). 없으면 빈 배열 */
  authored: readonly AuthoredQuestion[];
  categories: readonly Category[];
  templates: PromptTemplates;
  rng: Rng;
};

/** 판이 끝났을 때 다음으로 갈 상태. B 모드는 여기에 'quiz' 같은 단계를 추가한다 */
export type StageEndAction = "stageClear";

/**
 * 게임 모드 교체 지점 (Plan 2.4).
 * MVP는 classicFall(A 모드) 하나만 연결한다.
 */
export type GameMode = {
  id: string;
  buildRound: (input: RoundInput) => BuildResult;
  onStageEnd: (state: GameState) => StageEndAction;
};
