import { COMBO_FOR_FLOOR_DOWN, MS_PER_SECOND } from "./constants";
import type { GameState } from "./types";

/** 소리·연출이 반응할 게임 이벤트 (Design game-polish 2장) */
export type GameEvent =
  | { type: "countdownTick"; seconds: number }
  | { type: "spawn" }
  | { type: "move"; lane: number }
  | {
      type: "land";
      correct: boolean;
      hinted: boolean;
      combo: number;
      scoreGained: number;
      chosenLane: number | null;
      answerIndex: number;
    }
  | { type: "comboMilestone"; combo: number }
  | { type: "floorUp"; floorRows: number }
  | { type: "floorDown"; floorRows: number }
  | { type: "cardOpen" }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "stageClear" }
  | { type: "gameOver" };

const COMBO_MILESTONE = COMBO_FOR_FLOOR_DOWN;

function secondsLeft(state: GameState): number {
  return Math.ceil(state.countdownMs / MS_PER_SECOND);
}

function statusEvents(prev: GameState, next: GameState): GameEvent[] {
  const events: GameEvent[] = [];
  if (prev.status === next.status) return events;
  // 카운트다운 시작(3)과 끝(0 = 시작 신호)
  if (next.status === "countdown" && prev.status !== "paused") {
    events.push({ type: "countdownTick", seconds: secondsLeft(next) });
  }
  if (prev.status === "countdown" && next.status === "falling") events.push({ type: "countdownTick", seconds: 0 });
  // 새 블록이 나올 때만 — 일시정지 뒤 카운트다운이 끝나 같은 블록이 이어질 때는 아님 (Design play-guard 2장)
  const newBlock = prev.current !== next.current;
  if (next.status === "falling" && newBlock && (prev.status === "countdown" || prev.status === "resolving")) {
    events.push({ type: "spawn" });
  }
  if (next.status === "paused") {
    events.push(next.pause?.reason === "card" ? { type: "cardOpen" } : { type: "pause" });
  }
  if (prev.status === "paused") events.push({ type: "resume" });
  if (next.status === "stageClear") events.push({ type: "stageClear" });
  if (next.status === "gameOver") events.push({ type: "gameOver" });
  return events;
}

function landEvent(prev: GameState, next: GameState): GameEvent[] {
  if (prev.status !== "falling" || next.status !== "resolving" || !next.feedback) return [];
  const { correct, hinted, chosenLane, answerIndex } = next.feedback;
  const events: GameEvent[] = [
    {
      type: "land",
      correct,
      hinted,
      combo: next.combo,
      scoreGained: next.score - prev.score,
      chosenLane,
      answerIndex,
    },
  ];
  if (next.combo > prev.combo && next.combo % COMBO_MILESTONE === 0) {
    events.push({ type: "comboMilestone", combo: next.combo });
  }
  return events;
}

/** 이전 프레임과 현재 상태를 비교해 일어난 일을 뽑는다 (순수 함수) */
export function deriveEvents(prev: GameState, next: GameState): GameEvent[] {
  if (prev === next) return [];
  const events: GameEvent[] = [];

  if (prev.status === "countdown" && next.status === "countdown" && secondsLeft(next) < secondsLeft(prev)) {
    events.push({ type: "countdownTick", seconds: secondsLeft(next) });
  }
  const sameBlock = prev.current?.question.id === next.current?.question.id;
  const laneChanged = prev.current?.lane !== next.current?.lane;
  if (prev.status === "falling" && next.status === "falling" && sameBlock && laneChanged && next.current?.lane != null) {
    events.push({ type: "move", lane: next.current.lane });
  }
  events.push(...landEvent(prev, next));
  if (next.floorRows > prev.floorRows) events.push({ type: "floorUp", floorRows: next.floorRows });
  if (next.floorRows < prev.floorRows) events.push({ type: "floorDown", floorRows: next.floorRows });
  events.push(...statusEvents(prev, next));
  return events;
}
