import {
  BASE_SPEED,
  COUNTDOWN_MS,
  FEEDBACK_MS,
  FIELD_ROWS,
  FLOOR_LIMIT,
  LANE_COUNT,
  MS_PER_SECOND,
} from "./constants";
import { createDeck, draw, requeue } from "./deck";
import { applyAnswer } from "./judge";
import type { GameMode } from "./modes/game-mode";
import type { Command, GameState, PauseInfo, Question, Rng } from "./types";

/** tick·명령 처리에 필요한 외부 요소 — 난수와 모드를 주입받아 테스트 가능하게 한다 */
export type GameContext = {
  rng: Rng;
  mode: GameMode;
};

export function createGame(questions: readonly Question[], rng: Rng): GameState {
  return {
    status: "countdown",
    countdownMs: COUNTDOWN_MS,
    deck: createDeck(questions, rng),
    current: null,
    floorRows: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    correctCount: 0,
    answeredCount: 0,
    speedMultiplier: 1,
    wrongCardIds: [],
    feedback: null,
    pause: null,
  };
}

/** 블록이 멈추는 행 — 바닥이 올라올수록 빨리 닿는다 */
export function landingRow(state: GameState): number {
  return FIELD_ROWS - state.floorRows - 1;
}

export function fallSpeed(state: GameState): number {
  if (!state.current) return 0;
  const base = state.current.question.kind === "classify" ? BASE_SPEED.classify : BASE_SPEED.relation;
  return base * state.speedMultiplier;
}

function spawnNext(state: GameState, ctx: GameContext): GameState {
  const { question, rest } = draw(state.deck);
  if (!question) return endStage(state, ctx);
  return {
    ...state,
    status: "falling",
    deck: rest,
    current: { question, lane: null, y: 0, hinted: false },
    feedback: null,
  };
}

function land(state: GameState, lane: number | null, ctx: GameContext): GameState {
  const current = state.current;
  if (!current) return state;
  const { question, hinted } = current;
  const correct = lane !== null && lane === question.answerIndex;
  // 카드를 보고 맞힌 문제는 "힌트 사용": 점수·연속 변화 없이 답한 수만 올리고 다시 출제
  const progress = correct && hinted ? { answeredCount: state.answeredCount + 1 } : applyAnswer(state, correct);
  const mastered = correct && !hinted;
  const wrongCardIds =
    mastered || state.wrongCardIds.includes(question.cardId)
      ? state.wrongCardIds
      : [...state.wrongCardIds, question.cardId];

  return {
    ...state,
    ...progress,
    status: "resolving",
    deck: mastered ? state.deck : requeue(state.deck, question, ctx.rng),
    current: { ...current, lane, y: landingRow(state) },
    wrongCardIds,
    feedback: {
      correct,
      hinted,
      chosenLane: lane,
      answerIndex: question.answerIndex,
      remainingMs: correct ? FEEDBACK_MS.correct : FEEDBACK_MS.wrong,
    },
  };
}

function finishResolving(state: GameState, ctx: GameContext): GameState {
  if (state.floorRows >= FLOOR_LIMIT) {
    return { ...state, status: "gameOver", feedback: null };
  }
  if (state.deck.length === 0) return endStage(state, ctx);
  return spawnNext(state, ctx);
}

/** 판 종료 후 어디로 갈지는 GameMode가 정한다 (B 모드 확장 지점) */
function endStage(state: GameState, ctx: GameContext): GameState {
  return { ...state, status: ctx.mode.onStageEnd(state), current: null, feedback: null };
}

export function tick(state: GameState, dtMs: number, ctx: GameContext): GameState {
  switch (state.status) {
    case "countdown": {
      const countdownMs = state.countdownMs - dtMs;
      if (countdownMs > 0) return { ...state, countdownMs };
      // 일시정지 뒤 카운트다운이면 떨어지던 블록을 그대로 이어 간다 (Design play-guard 2장)
      return state.current ? { ...state, status: "falling", countdownMs: 0 } : spawnNext({ ...state, countdownMs: 0 }, ctx);
    }
    case "falling": {
      if (!state.current) return state;
      const y = state.current.y + (fallSpeed(state) * dtMs) / MS_PER_SECOND;
      if (y >= landingRow(state)) return land(state, state.current.lane, ctx);
      return { ...state, current: { ...state.current, y } };
    }
    case "resolving": {
      if (!state.feedback) return finishResolving(state, ctx);
      const remainingMs = state.feedback.remainingMs - dtMs;
      if (remainingMs <= 0) return finishResolving(state, ctx);
      return { ...state, feedback: { ...state.feedback, remainingMs } };
    }
    default:
      return state;
  }
}

function moveLane(state: GameState, direction: -1 | 1): GameState {
  if (state.status !== "falling" || !state.current) return state;
  const { lane } = state.current;
  // 미선택 상태에서는 가운데 두 칸 중 방향 쪽으로 들어간다
  const centerLeft = LANE_COUNT / 2 - 1;
  const next = lane === null ? (direction < 0 ? centerLeft : centerLeft + 1) : lane + direction;
  const clamped = Math.max(0, Math.min(LANE_COUNT - 1, next));
  return { ...state, current: { ...state.current, lane: clamped } };
}

/** 멈췄다 다시 할 땐 3-2-1 뒤에 이어서. 카드는 읽고 닫는 것이라 바로 이어서 (Design play-guard 2장) */
function resume(state: GameState): GameState {
  if (state.status !== "paused" || !state.pause) return state;
  if (state.pause.reason !== "card" && state.pause.resumeTo === "falling") {
    return { ...state, status: "countdown", countdownMs: COUNTDOWN_MS, pause: null };
  }
  return { ...state, status: state.pause.resumeTo, pause: null };
}

/** 멈출 수 있는 상태 — 답한 직후(resolving)도 포함: 그 사이에 탭을 바꿔도 멈춘다 */
const isPausable = (status: GameState["status"]): status is PauseInfo["resumeTo"] =>
  status === "falling" || status === "countdown" || status === "resolving";

export function applyCommand(state: GameState, command: Command, ctx: GameContext): GameState {
  switch (command.type) {
    case "left":
      return moveLane(state, -1);
    case "right":
      return moveLane(state, 1);
    case "drop":
      if (state.status !== "falling" || state.current?.lane == null) return state;
      return land(state, state.current.lane, ctx);
    case "choose":
      if (state.status !== "falling" || command.lane < 0 || command.lane >= LANE_COUNT) return state;
      return land(state, command.lane, ctx);
    case "openCard":
      if (state.status !== "falling" || !state.current) return state;
      return {
        ...state,
        status: "paused",
        current: { ...state.current, hinted: true },
        pause: { reason: "card", cardId: state.current.question.cardId, resumeTo: "falling" },
      };
    case "pause":
      if (!isPausable(state.status)) return state;
      return { ...state, status: "paused", pause: { reason: command.reason, resumeTo: state.status } };
    case "closeCard":
      return state.pause?.reason === "card" ? resume(state) : state;
    case "resume":
      return resume(state);
  }
}
