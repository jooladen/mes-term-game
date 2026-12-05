import { REQUEUE_GAP } from "./constants";
import { randomInt, shuffle } from "./rng";
import type { Question, Rng } from "./types";

export function createDeck(questions: readonly Question[], rng: Rng): Question[] {
  return shuffle(questions, rng);
}

/** 맨 앞 문제를 꺼낸다. 비어 있으면 question = undefined */
export function draw(deck: readonly Question[]): { question: Question | undefined; rest: Question[] } {
  const [question, ...rest] = deck;
  return { question, rest };
}

/**
 * 틀린 문제를 REQUEUE_GAP 범위의 무작위 위치에 다시 넣는다.
 * 남은 문제가 최소 간격보다 적으면 맨 뒤에 넣는다.
 */
export function requeue(deck: readonly Question[], question: Question, rng: Rng): Question[] {
  if (deck.length < REQUEUE_GAP.min) return [...deck, question];
  const maxGap = Math.min(REQUEUE_GAP.max, deck.length);
  const position = randomInt(rng, REQUEUE_GAP.min, maxGap);
  return [...deck.slice(0, position), question, ...deck.slice(position)];
}
