import { describe, expect, it } from "vitest";
import {
  COMBO_FOR_FLOOR_DOWN,
  MAX_SPEED_MULTIPLIER,
  POINTS_BASE,
  POINTS_PER_COMBO,
  REQUEUE_GAP,
} from "../../src/core/constants";
import { createDeck, draw, requeue } from "../../src/core/deck";
import { applyAnswer, speedFor, type Progress } from "../../src/core/judge";
import { createRng, pickDistinct, randomInt, shuffle } from "../../src/core/rng";
import { makeQuestion } from "../helpers";

describe("rng", () => {
  it("같은 시드는 같은 순서를 낸다", () => {
    const a = createRng(42);
    const b = createRng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("randomInt는 범위 안의 정수다", () => {
    const rng = createRng(1);
    for (let i = 0; i < 200; i++) {
      const value = randomInt(rng, 2, 5);
      expect(value).toBeGreaterThanOrEqual(2);
      expect(value).toBeLessThanOrEqual(5);
    }
  });

  it("shuffle은 원본을 바꾸지 않고 원소를 보존한다", () => {
    const items = [1, 2, 3, 4, 5];
    const result = shuffle(items, createRng(9));
    expect(items).toEqual([1, 2, 3, 4, 5]);
    expect([...result].sort()).toEqual(items);
  });

  it("pickDistinct는 후보가 부족하면 있는 만큼만 준다", () => {
    expect(pickDistinct(["a", "b"], 3, createRng(1))).toHaveLength(2);
  });
});

describe("deck", () => {
  const questions = Array.from({ length: 10 }, (_, index) => makeQuestion(`q${index}`));

  it("섞어도 문제 수가 보존된다", () => {
    expect(createDeck(questions, createRng(1))).toHaveLength(10);
  });

  it("draw는 맨 앞을 꺼내고 나머지를 돌려준다", () => {
    const { question, rest } = draw(questions);
    expect(question?.id).toBe("q0");
    expect(rest).toHaveLength(9);
    expect(draw([]).question).toBeUndefined();
  });

  it("재출제 위치는 REQUEUE_GAP 범위 안이다", () => {
    const wrong = makeQuestion("wrong");
    for (let seed = 1; seed <= 50; seed++) {
      const position = requeue(questions, wrong, createRng(seed)).indexOf(wrong);
      expect(position).toBeGreaterThanOrEqual(REQUEUE_GAP.min);
      expect(position).toBeLessThanOrEqual(REQUEUE_GAP.max);
    }
  });

  it("남은 문제가 최소 간격보다 적으면 맨 뒤에 넣는다", () => {
    const wrong = makeQuestion("wrong");
    expect(requeue([makeQuestion("only")], wrong, createRng(1))).toEqual([makeQuestion("only"), wrong]);
    expect(requeue([], wrong, createRng(1))).toEqual([wrong]);
  });
});

describe("judge", () => {
  const base: Progress = {
    score: 0,
    combo: 0,
    maxCombo: 0,
    correctCount: 0,
    answeredCount: 0,
    floorRows: 0,
    speedMultiplier: 1,
  };

  it("정답 점수는 기본 점수 + 직전 연속 × 보너스", () => {
    const first = applyAnswer(base, true);
    expect(first.score).toBe(POINTS_BASE);
    const second = applyAnswer(first, true);
    expect(second.score).toBe(POINTS_BASE * 2 + POINTS_PER_COMBO);
    expect(second.combo).toBe(2);
    expect(second.maxCombo).toBe(2);
  });

  it("오답은 연속을 끊고 바닥을 1칸 올린다", () => {
    const result = applyAnswer({ ...base, combo: 3, maxCombo: 3 }, false);
    expect(result.combo).toBe(0);
    expect(result.maxCombo).toBe(3);
    expect(result.floorRows).toBe(1);
    expect(result.answeredCount).toBe(1);
  });

  it("5연속마다 바닥이 1칸 내려가고, 바닥이 0이면 그대로다", () => {
    const withFloor = applyAnswer({ ...base, combo: COMBO_FOR_FLOOR_DOWN - 1, floorRows: 2 }, true);
    expect(withFloor.floorRows).toBe(1);
    const noFloor = applyAnswer({ ...base, combo: COMBO_FOR_FLOOR_DOWN - 1 }, true);
    expect(noFloor.floorRows).toBe(0);
  });

  it("속도 배율은 정답 수에 따라 오르고 상한에서 멈춘다", () => {
    expect(speedFor(0)).toBe(1);
    expect(speedFor(10)).toBeGreaterThan(1);
    expect(speedFor(1000)).toBe(MAX_SPEED_MULTIPLIER);
  });
});
