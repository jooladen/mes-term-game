import { buildAuthoredQuestions } from "../authored";
import { buildQuestions } from "../question-factory";
import type { GameMode } from "./game-mode";

/** A 모드: 문제마다 4칸이 바뀌는 낙하 게임. 용어 자동 생성 문제 + 직접 쓴 문제를 합쳐 출제 */
export const classicFall: GameMode = {
  id: "classic-fall",
  buildRound: ({ terms, authored, categories, templates, rng }) => {
    const generated = buildQuestions(terms, categories, templates, rng);
    return {
      questions: [...generated.questions, ...buildAuthoredQuestions(authored, rng)],
      issues: generated.issues,
    };
  },
  onStageEnd: () => "stageClear",
};
