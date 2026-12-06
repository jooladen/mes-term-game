import { describe, expect, it } from "vitest";
import {
  COUNTDOWN_MS,
  FEEDBACK_MS,
  FIELD_ROWS,
  FLOOR_LIMIT,
  LANE_COUNT,
  POINTS_BASE,
} from "../../src/core/constants";
import {
  applyCommand,
  createGame,
  fallSpeed,
  landingRow,
  tick,
  type GameContext,
} from "../../src/core/game-state";
import { classicFall } from "../../src/core/modes/classic-fall";
import type { GameMode } from "../../src/core/modes/game-mode";
import { createRng } from "../../src/core/rng";
import type { GameState, Question } from "../../src/core/types";
import { CATEGORIES, TEMPLATES, makeQuestion, makeTerms } from "../helpers";

const ctx: GameContext = { rng: createRng(5), mode: classicFall };

/** 카운트다운을 끝내 첫 블록이 떨어지는 상태로 만든다 */
function started(questions: Question[]): GameState {
  return tick(createGame(questions, createRng(1)), COUNTDOWN_MS, ctx);
}

function finishFeedback(state: GameState): GameState {
  return tick(state, FEEDBACK_MS.wrong, ctx);
}

describe("시작", () => {
  it("카운트다운으로 시작해서 끝나면 첫 블록이 떨어진다", () => {
    const game = createGame([makeQuestion("a")], createRng(1));
    expect(game.status).toBe("countdown");
    const half = tick(game, COUNTDOWN_MS / 2, ctx);
    expect(half.status).toBe("countdown");
    const falling = tick(half, COUNTDOWN_MS / 2, ctx);
    expect(falling.status).toBe("falling");
    expect(falling.current).toMatchObject({ lane: null, y: 0 });
  });

  it("문제가 하나도 없으면 바로 판 클리어", () => {
    expect(started([]).status).toBe("stageClear");
  });
});

describe("낙하와 착지", () => {
  it("관계 문제는 분류 문제보다 느리게 떨어진다", () => {
    const classify = started([makeQuestion("c", 0, "classify")]);
    const relation = started([makeQuestion("r", 0, "input")]);
    expect(fallSpeed(relation)).toBeLessThan(fallSpeed(classify));
  });

  it("칸을 고르지 않고 바닥에 닿으면 오답(시간 초과)", () => {
    const state = started([makeQuestion("a", 0)]);
    const landed = tick(state, 60_000, ctx);
    expect(landed.status).toBe("resolving");
    expect(landed.feedback).toMatchObject({ correct: false, chosenLane: null });
    expect(landed.floorRows).toBe(1);
    expect(landed.wrongCardIds).toEqual(["term-a"]);
  });

  it("고른 칸이 정답이면 자연 착지도 정답", () => {
    let state = started([makeQuestion("a", 1)]);
    state = applyCommand(state, { type: "left" }, ctx); // 미선택 → 가운데 왼쪽(1번 칸)
    expect(state.current?.lane).toBe(1);
    state = tick(state, 60_000, ctx);
    expect(state.feedback?.correct).toBe(true);
    expect(state.score).toBe(POINTS_BASE);
  });

  it("choose는 해당 칸으로 즉시 착지한다", () => {
    const state = applyCommand(started([makeQuestion("a", 3)]), { type: "choose", lane: 3 }, ctx);
    expect(state.status).toBe("resolving");
    expect(state.feedback?.correct).toBe(true);
    expect(state.current?.y).toBe(landingRow(state));
  });

  it("범위 밖 choose와 칸 미선택 drop은 무시한다", () => {
    const state = started([makeQuestion("a")]);
    expect(applyCommand(state, { type: "choose", lane: LANE_COUNT }, ctx)).toBe(state);
    expect(applyCommand(state, { type: "drop" }, ctx)).toBe(state);
  });

  it("칸 이동은 끝에서 멈추고, drop은 현재 칸으로 착지한다", () => {
    let state = started([makeQuestion("a", LANE_COUNT - 1)]);
    for (let i = 0; i < 6; i++) state = applyCommand(state, { type: "right" }, ctx);
    expect(state.current?.lane).toBe(LANE_COUNT - 1);
    for (let i = 0; i < 6; i++) state = applyCommand(state, { type: "left" }, ctx);
    expect(state.current?.lane).toBe(0);
    state = applyCommand(state, { type: "right" }, ctx);
    state = applyCommand(state, { type: "drop" }, ctx);
    expect(state.feedback).toMatchObject({ correct: false, chosenLane: 1 });
  });

  it("바닥이 올라올수록 착지 행이 위로 온다", () => {
    const state = started([makeQuestion("a")]);
    expect(landingRow(state)).toBe(FIELD_ROWS - 1);
    expect(landingRow({ ...state, floorRows: 3 })).toBe(FIELD_ROWS - 4);
  });
});

describe("판정 이후 진행", () => {
  it("오답 문제는 덱에 다시 들어가 다시 나온다", () => {
    let state = started([makeQuestion("a", 0)]);
    state = applyCommand(state, { type: "choose", lane: 2 }, ctx);
    expect(state.deck.map((question) => question.id)).toEqual(["a"]);
    state = finishFeedback(state);
    expect(state.status).toBe("falling");
    expect(state.current?.question.id).toBe("a");
  });

  it("피드백 시간이 남아 있으면 resolving을 유지한다", () => {
    const state = applyCommand(started([makeQuestion("a", 0)]), { type: "choose", lane: 0 }, ctx);
    const midway = tick(state, FEEDBACK_MS.correct / 2, ctx);
    expect(midway.status).toBe("resolving");
    expect(midway.feedback?.remainingMs).toBe(FEEDBACK_MS.correct / 2);
  });

  it("마지막 문제를 맞히면 판 클리어", () => {
    let state = applyCommand(started([makeQuestion("a", 0)]), { type: "choose", lane: 0 }, ctx);
    state = finishFeedback(state);
    expect(state.status).toBe("stageClear");
  });

  it("바닥이 한계에 닿으면 게임 오버", () => {
    let state = started([makeQuestion("a", 0), makeQuestion("b", 0)]);
    state = { ...state, floorRows: FLOOR_LIMIT - 1 };
    state = applyCommand(state, { type: "choose", lane: 1 }, ctx);
    expect(state.floorRows).toBe(FLOOR_LIMIT);
    state = finishFeedback(state);
    expect(state.status).toBe("gameOver");
  });

  it("같은 용어를 여러 번 틀려도 틀린 목록에는 한 번만", () => {
    let state = started([makeQuestion("a", 0)]);
    state = finishFeedback(applyCommand(state, { type: "choose", lane: 1 }, ctx));
    state = applyCommand(state, { type: "choose", lane: 1 }, ctx);
    expect(state.wrongCardIds).toEqual(["term-a"]);
  });

  it("판 종료 후 상태는 GameMode가 정한다", () => {
    const spyMode: GameMode = { ...classicFall, onStageEnd: () => "stageClear" };
    const spyCtx: GameContext = { rng: createRng(1), mode: spyMode };
    let state = tick(createGame([makeQuestion("a", 0)], createRng(1)), COUNTDOWN_MS, spyCtx);
    state = tick(applyCommand(state, { type: "choose", lane: 0 }, spyCtx), FEEDBACK_MS.wrong, spyCtx);
    expect(state.status).toBe("stageClear");
  });
});

describe("카드와 일시정지", () => {
  it("카드를 열면 멈추고 그 용어를 가리키며, 닫으면 다시 떨어진다", () => {
    const state = started([makeQuestion("a")]);
    const paused = applyCommand(state, { type: "openCard" }, ctx);
    expect(paused.status).toBe("paused");
    expect(paused.pause).toMatchObject({ reason: "card", cardId: "term-a" });
    expect(tick(paused, 5000, ctx)).toBe(paused);
    const resumed = applyCommand(paused, { type: "closeCard" }, ctx);
    expect(resumed.status).toBe("falling");
    expect(resumed.pause).toBeNull();
  });

  it("카드를 보고 맞히면 힌트 사용: 점수·연속 없이 재출제되고 틀린 목록에 남는다", () => {
    let state = started([makeQuestion("a", 0)]);
    state = applyCommand(state, { type: "openCard" }, ctx);
    state = applyCommand(state, { type: "closeCard" }, ctx);
    expect(state.current?.hinted).toBe(true);
    state = applyCommand(state, { type: "choose", lane: 0 }, ctx);
    expect(state.feedback).toMatchObject({ correct: true, hinted: true });
    expect(state.score).toBe(0);
    expect(state.combo).toBe(0);
    expect(state.answeredCount).toBe(1);
    expect(state.wrongCardIds).toEqual(["term-a"]);
    expect(state.deck.map((question) => question.id)).toEqual(["a"]);
    // 다시 나온 문제는 힌트 표시가 초기화되어 정상 득점
    state = finishFeedback(state);
    expect(state.current?.hinted).toBe(false);
    state = applyCommand(state, { type: "choose", lane: 0 }, ctx);
    expect(state.score).toBe(POINTS_BASE);
  });

  it("카운트다운 중 일시정지하면 카운트다운으로 돌아온다", () => {
    const game = createGame([makeQuestion("a")], createRng(1));
    const paused = applyCommand(game, { type: "pause", reason: "hidden" }, ctx);
    expect(paused.pause).toMatchObject({ reason: "hidden", resumeTo: "countdown" });
    expect(applyCommand(paused, { type: "resume" }, ctx).status).toBe("countdown");
  });

  it("카드가 아닌 일시정지는 closeCard로 풀리지 않는다", () => {
    const paused = applyCommand(started([makeQuestion("a")]), { type: "pause", reason: "user" }, ctx);
    expect(applyCommand(paused, { type: "closeCard" }, ctx)).toBe(paused);
  });

  it("낙하 중이 아니면 카드·이동 명령을 무시한다", () => {
    const resolving = applyCommand(started([makeQuestion("a", 0)]), { type: "choose", lane: 0 }, ctx);
    expect(applyCommand(resolving, { type: "openCard" }, ctx)).toBe(resolving);
    expect(applyCommand(resolving, { type: "left" }, ctx)).toBe(resolving);
    expect(applyCommand(resolving, { type: "resume" }, ctx)).toBe(resolving);
  });
});

// Design play-guard 2장 (PG-06 · PG-09)
describe("일시정지 지킴이", () => {
  it("답한 직후(정답·오답 표시 중)에도 멈추고, 풀면 남은 표시 시간부터 이어 간다", () => {
    const resolving = applyCommand(started([makeQuestion("a", 0), makeQuestion("b", 0)]), { type: "choose", lane: 1 }, ctx);
    const paused = applyCommand(resolving, { type: "pause", reason: "hidden" }, ctx);
    expect(paused.pause).toMatchObject({ reason: "hidden", resumeTo: "resolving" });
    expect(tick(paused, FEEDBACK_MS.wrong * 10, ctx)).toBe(paused);
    const resumed = applyCommand(paused, { type: "resume" }, ctx);
    expect(resumed.status).toBe("resolving");
    expect(resumed.feedback?.remainingMs).toBe(resolving.feedback?.remainingMs);
  });

  it("떨어지다 멈췄으면 3-2-1 뒤에 같은 블록이 같은 높이에서 이어 떨어진다", () => {
    const falling = tick(started([makeQuestion("a"), makeQuestion("b")]), 500, ctx);
    const paused = applyCommand(falling, { type: "pause", reason: "user" }, ctx);
    const resumed = applyCommand(paused, { type: "resume" }, ctx);
    expect(resumed.status).toBe("countdown");
    expect(resumed.countdownMs).toBe(COUNTDOWN_MS);
    const half = tick(resumed, COUNTDOWN_MS / 2, ctx);
    expect(half.status).toBe("countdown");
    expect(half.current?.y).toBe(falling.current?.y);
    const after = tick(resumed, COUNTDOWN_MS, ctx);
    expect(after.status).toBe("falling");
    expect(after.current).toBe(falling.current);
    expect(after.deck).toBe(falling.deck);
  });

  it("카드를 닫을 때는 카운트다운 없이 바로 이어 간다", () => {
    const card = applyCommand(started([makeQuestion("a")]), { type: "openCard" }, ctx);
    expect(applyCommand(card, { type: "closeCard" }, ctx).status).toBe("falling");
  });
});

describe("모드 연결", () => {
  it("classicFall은 용어로 문제를 만든다", () => {
    const { questions, issues } = classicFall.buildRound({
      terms: makeTerms(5),
      authored: [],
      categories: CATEGORIES,
      templates: TEMPLATES,
      rng: createRng(2),
    });
    expect(questions).toHaveLength(10);
    expect(issues).toEqual([]);
  });

  it("current가 없으면 낙하 속도는 0이고 falling tick은 그대로다", () => {
    const broken: GameState = { ...started([makeQuestion("a")]), current: null };
    expect(fallSpeed(broken)).toBe(0);
    expect(tick(broken, 100, ctx)).toBe(broken);
  });
});
