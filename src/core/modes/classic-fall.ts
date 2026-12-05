import { buildQuestions } from "../question-factory";
import type { GameMode } from "./game-mode";

/** A 모드: 문제마다 4칸이 바뀌는 낙하 게임 */
export const classicFall: GameMode = {
  id: "classic-fall",
  buildRound: ({ terms, categories, templates, rng }) =>
    buildQuestions(terms, categories, templates, rng),
  onStageEnd: () => "stageClear",
};
