import { shuffle } from "./rng";
import type { AuthoredQuestion, Question, Rng } from "./types";

/**
 * 직접 쓴 문제지 → 게임 문제 (Design dev-core-pack 3장).
 * 정답과 오답 3개를 섞고 정답 위치를 기록한다. 카드 id는 문제 id 그대로.
 */
export function buildAuthoredQuestion(item: AuthoredQuestion, rng: Rng): Question {
  const choices = shuffle([item.answer, ...item.distractors], rng);
  return {
    id: `${item.id}:authored`,
    kind: "authored",
    cardId: item.id,
    prompt: item.prompt,
    choices,
    answerIndex: choices.indexOf(item.answer),
    system: item.system,
    toErp: item.toErp,
    flow: item.flow,
  };
}

export function buildAuthoredQuestions(items: readonly AuthoredQuestion[], rng: Rng): Question[] {
  return items.map((item) => buildAuthoredQuestion(item, rng));
}

/** 판에 속한 문제만 */
export function authoredForStage(items: readonly AuthoredQuestion[], stage: number): AuthoredQuestion[] {
  return items.filter((item) => item.stage === stage);
}
