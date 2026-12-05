import { describe, expect, it } from "vitest";
import { BGM_BASE_BPM, BGM_MAX_TEMPO_SCALE, BEATS_PER_BAR, barNotes, bgmBpm, secondsPerBar } from "../src/audio/bgm";
import { comboPitch, notesFor, semitone } from "../src/audio/sfx";
import { COMBO_FOR_FLOOR_DOWN, COUNTDOWN_MS, FEEDBACK_MS } from "../src/core/constants";
import { deriveEvents, type GameEvent } from "../src/core/events";
import { applyCommand, createGame, tick, type GameContext } from "../src/core/game-state";
import { accuracy, gradeFor } from "../src/core/grade";
import { classicFall } from "../src/core/modes/classic-fall";
import { createRng } from "../src/core/rng";
import type { GameState } from "../src/core/types";
import {
  BIG_BURST_COUNT,
  BURST_COUNT,
  CONFETTI_COUNT,
  MAX_PARTICLES,
  PARTICLE_LIFE_MS,
  POPUP_LIFE_MS,
  REDUCED_MOTION_SCALE,
  applyEvent,
  burst,
  createEffects,
  updateEffects,
} from "../src/render/effects";
import { createEndSummary } from "../src/end-summary";
import { makeQuestion, makeTerm } from "./helpers";

const ctx: GameContext = { rng: createRng(3), mode: classicFall };
const types = (events: GameEvent[]): string[] => events.map((event) => event.type);

function fallingGame(answerIndex = 0): GameState {
  return tick(createGame([makeQuestion("a", answerIndex), makeQuestion("b", answerIndex)], createRng(1)), COUNTDOWN_MS, ctx);
}

describe("deriveEvents", () => {
  it("변화가 없으면 이벤트도 없다", () => {
    const state = fallingGame();
    expect(deriveEvents(state, state)).toEqual([]);
  });

  it("카운트다운: 시작 3 → 2 → 1 → 시작 신호 0 + 블록 출현", () => {
    const game = createGame([makeQuestion("a")], createRng(1));
    const idle = { ...game, status: "stageClear" as const };
    expect(deriveEvents(idle, game)).toContainEqual({ type: "countdownTick", seconds: 3 });
    const two = tick(game, 1000, ctx);
    expect(deriveEvents(game, two)).toEqual([{ type: "countdownTick", seconds: 2 }]);
    const falling = tick(two, 2000, ctx);
    expect(types(deriveEvents(two, falling))).toEqual(["countdownTick", "spawn"]);
    expect(deriveEvents(two, falling)[0]).toEqual({ type: "countdownTick", seconds: 0 });
  });

  it("칸 이동은 move 이벤트", () => {
    const state = fallingGame();
    const moved = applyCommand(state, { type: "left" }, ctx);
    expect(deriveEvents(state, moved)).toEqual([{ type: "move", lane: 1 }]);
  });

  it("정답 착지는 land(점수 포함)", () => {
    const state = fallingGame(0);
    const landed = applyCommand(state, { type: "choose", lane: 0 }, ctx);
    const [land] = deriveEvents(state, landed);
    expect(land).toMatchObject({ type: "land", correct: true, hinted: false, combo: 1, chosenLane: 0, answerIndex: 0 });
    expect(land && "scoreGained" in land && land.scoreGained).toBeGreaterThan(0);
  });

  it("오답 착지는 land + floorUp (choose는 바로 착지라 move 소리와 겹치지 않음)", () => {
    const state = fallingGame(0);
    const landed = applyCommand(state, { type: "choose", lane: 2 }, ctx);
    expect(types(deriveEvents(state, landed))).toEqual(["land", "floorUp"]);
  });

  it("연속 정답이 5의 배수가 되면 comboMilestone", () => {
    const state = { ...fallingGame(0), combo: COMBO_FOR_FLOOR_DOWN - 1, floorRows: 1 };
    const landed = applyCommand(state, { type: "choose", lane: 0 }, ctx);
    const events = types(deriveEvents(state, landed));
    expect(events).toContain("comboMilestone");
    expect(events).toContain("floorDown");
  });

  it("카드·일시정지·재개·클리어·게임 오버", () => {
    const state = fallingGame();
    const card = applyCommand(state, { type: "openCard" }, ctx);
    expect(types(deriveEvents(state, card))).toEqual(["cardOpen"]);
    const paused = applyCommand(state, { type: "pause", reason: "user" }, ctx);
    expect(types(deriveEvents(state, paused))).toEqual(["pause"]);
    expect(types(deriveEvents(paused, applyCommand(paused, { type: "resume" }, ctx)))).toEqual(["resume"]);
    const resolving = applyCommand(fallingGame(0), { type: "choose", lane: 0 }, ctx);
    const lastOne = { ...resolving, deck: [] };
    expect(types(deriveEvents(lastOne, tick(lastOne, FEEDBACK_MS.wrong, ctx)))).toEqual(["stageClear"]);
    const over = { ...resolving, floorRows: 99 };
    expect(types(deriveEvents(over, tick(over, FEEDBACK_MS.wrong, ctx)))).toEqual(["gameOver"]);
  });

  it("일시정지에서 카운트다운으로 돌아올 때는 카운트다운 소리를 다시 내지 않는다", () => {
    const game = createGame([makeQuestion("a")], createRng(1));
    const paused = applyCommand(game, { type: "pause", reason: "hidden" }, ctx);
    expect(types(deriveEvents(paused, applyCommand(paused, { type: "resume" }, ctx)))).toEqual(["resume"]);
  });
});

describe("grade", () => {
  it("정답률 경계값", () => {
    expect(gradeFor(95, 100, true)).toBe("S");
    expect(gradeFor(95, 100, false)).toBe("A");
    expect(gradeFor(85, 100, true)).toBe("A");
    expect(gradeFor(70, 100, true)).toBe("B");
    expect(gradeFor(69, 100, true)).toBe("C");
  });

  it("답한 수가 0이면 C, 정답률 0", () => {
    expect(gradeFor(0, 0, true)).toBe("C");
    expect(accuracy(0, 0)).toBe(0);
    expect(accuracy(1, 4)).toBe(0.25);
  });
});

describe("createEndSummary", () => {
  it("등급·정답률·신기록·틀린 용어를 계산한다", () => {
    const term = { ...makeTerm("x"), name: "엑스" };
    const ended: GameState = {
      ...createGame([], createRng(1)),
      status: "stageClear",
      score: 500,
      correctCount: 19,
      answeredCount: 20,
      maxCombo: 9,
      wrongTermIds: ["x", "unknown"],
    };
    const summary = createEndSummary(ended, 300, new Map([["x", term]]));
    expect(summary).toMatchObject({ grade: "S", accuracyPercent: 95, cleared: true, best: 500, newBest: true, maxCombo: 9 });
    expect(summary.wrongTerms.map((item) => item.name)).toEqual(["엑스"]);
    const notBest = createEndSummary({ ...ended, status: "gameOver" }, 900, new Map());
    expect(notBest).toMatchObject({ grade: "A", cleared: false, best: 900, newBest: false, wrongTerms: [] });
  });
});

describe("sfx", () => {
  it("소리가 있어야 하는 이벤트는 모두 음표가 있다", () => {
    const audible: GameEvent[] = [
      { type: "move", lane: 0 },
      { type: "land", correct: true, hinted: false, combo: 1, scoreGained: 100, chosenLane: 0, answerIndex: 0 },
      { type: "land", correct: true, hinted: true, combo: 0, scoreGained: 0, chosenLane: 0, answerIndex: 0 },
      { type: "land", correct: false, hinted: false, combo: 0, scoreGained: 0, chosenLane: 1, answerIndex: 0 },
      { type: "comboMilestone", combo: 5 },
      { type: "countdownTick", seconds: 2 },
      { type: "spawn" },
      { type: "cardOpen" },
      { type: "floorUp", floorRows: 1 },
      { type: "stageClear" },
      { type: "gameOver" },
    ];
    for (const event of audible) expect(notesFor(event).length).toBeGreaterThan(0);
    expect(notesFor({ type: "resume" })).toEqual([]);
  });

  it("연속 정답이 쌓일수록 정답음이 높아지고 2옥타브에서 멈춘다", () => {
    expect(comboPitch(2)).toBeGreaterThan(comboPitch(1));
    expect(comboPitch(6)).toBeGreaterThan(comboPitch(5));
    expect(comboPitch(10)).toBe(comboPitch(50));
    expect(comboPitch(50) / comboPitch(1)).toBeLessThanOrEqual(4.01);
  });

  it("카운트다운 시작 신호는 한 옥타브 이상 높다", () => {
    const tickNote = notesFor({ type: "countdownTick", seconds: 1 })[0]!;
    const goNote = notesFor({ type: "countdownTick", seconds: 0 })[0]!;
    expect(goNote.freq).toBeGreaterThanOrEqual(tickNote.freq * 2 - 0.01);
  });

  it("semitone은 12반음마다 두 배", () => {
    expect(semitone(12)).toBeCloseTo(880);
  });
});

describe("bgm", () => {
  it("템포는 속도 배율을 따르되 상한이 있다", () => {
    expect(bgmBpm(1)).toBe(BGM_BASE_BPM);
    expect(bgmBpm(0.5)).toBe(BGM_BASE_BPM);
    expect(bgmBpm(1.2)).toBeCloseTo(BGM_BASE_BPM * 1.2);
    expect(bgmBpm(9)).toBe(BGM_BASE_BPM * BGM_MAX_TEMPO_SCALE);
  });

  it("한 마디 = 베이스 4 + 아르페지오 8, 모든 음이 마디 안에서 시작", () => {
    const notes = barNotes(5, BGM_BASE_BPM);
    expect(notes).toHaveLength(BEATS_PER_BAR + 8);
    const bar = secondsPerBar(BGM_BASE_BPM);
    notes.forEach((note) => expect(note.start).toBeLessThan(bar));
  });
});

describe("effects", () => {
  const rng = createRng(4);
  const landed = applyCommand(fallingGame(0), { type: "choose", lane: 0 }, ctx);
  const land = (correct: boolean, combo: number, hinted = false): GameEvent => ({
    type: "land",
    correct,
    hinted,
    combo,
    scoreGained: 120,
    chosenLane: 0,
    answerIndex: 0,
  });

  it("정답이면 파편 + 점수 팝업, 연속 5 이상이면 더 크게", () => {
    const small = applyEvent(createEffects(), land(true, 1), landed, 1, rng);
    expect(small.particles).toHaveLength(BURST_COUNT);
    expect(small.popups[0]?.text).toBe("+120");
    const big = applyEvent(createEffects(), land(true, 5), landed, 1, rng);
    expect(big.particles).toHaveLength(BIG_BURST_COUNT);
  });

  it("오답이면 번쩍임, 힌트 정답이면 찌그러짐만", () => {
    const wrong = applyEvent(createEffects(), land(false, 0), landed, 1, rng);
    expect(wrong.flashMs).toBeGreaterThan(0);
    expect(wrong.particles).toHaveLength(0);
    const hinted = applyEvent(createEffects(), land(true, 0, true), landed, 1, rng);
    expect(hinted.squashMs).toBeGreaterThan(0);
    expect(hinted.particles).toHaveLength(0);
  });

  it("연속 글자와 클리어 꽃가루", () => {
    const combo = applyEvent(createEffects(), { type: "comboMilestone", combo: 10 }, landed, 1, rng);
    expect(combo.popups[0]).toMatchObject({ text: "10 COMBO!", kind: "combo" });
    const clear = applyEvent(createEffects(), { type: "stageClear" }, landed, 1, rng);
    expect(clear.particles).toHaveLength(CONFETTI_COUNT);
    expect(applyEvent(createEffects(), { type: "spawn" }, landed, 1, rng)).toEqual(createEffects());
  });

  it("움직임 줄이기면 파편 수가 줄어든다", () => {
    const reduced = applyEvent(createEffects(), land(true, 1), landed, REDUCED_MOTION_SCALE, rng);
    expect(reduced.particles.length).toBe(Math.round(BURST_COUNT * REDUCED_MOTION_SCALE));
  });

  it("파편 수에는 상한이 있다", () => {
    let effects = createEffects();
    for (let i = 0; i < 20; i++) effects = burst(effects, 0, 0, BIG_BURST_COUNT, rng);
    expect(effects.particles).toHaveLength(MAX_PARTICLES);
  });

  it("시간이 지나면 파편·팝업·번쩍임이 사라진다", () => {
    const effects = applyEvent(applyEvent(createEffects(), land(true, 1), landed, 1, rng), land(false, 0), landed, 1, rng);
    const later = updateEffects(effects, Math.max(PARTICLE_LIFE_MS, POPUP_LIFE_MS) + 1);
    expect(later).toEqual(createEffects());
  });

  it("블록이 없어도 화면 가운데에서 연출한다", () => {
    const idle = createGame([], createRng(1));
    const effects = applyEvent(createEffects(), land(true, 1), idle, 1, rng);
    expect(effects.particles[0]?.x).toBe(240);
  });
});
