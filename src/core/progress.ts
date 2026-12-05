import type { GameState, GameStatus } from "./types";

/** 지금 블록을 "아직 답하지 않은 문제"로 세는 상태 — 판정 중·끝난 뒤에는 이미 처리됐거나 판이 끝났다 */
const CURRENT_PENDING: ReadonlySet<GameStatus> = new Set(["countdown", "falling", "paused"]);

/**
 * 이 판에 남은 문제 수 (Design round-feedback 1장).
 * 판정 중(resolving)에는 지금 블록이 이미 처리됐다 — 맞힘은 빠지고, 틀림·힌트는 덱 뒤로 들어가 있다.
 * 게임 오버·클리어 뒤에도 지금 블록은 세지 않는다 (끝나는 순간 숫자가 1 늘어 보이지 않게)
 */
export function remainingQuestions(state: GameState): number {
  const current = state.current !== null && CURRENT_PENDING.has(state.status) ? 1 : 0;
  return state.deck.length + current;
}

/** 판이 끝났는가 — 끝 한 박자 동안 남은 수 배지를 숨긴다 */
export function roundOver(state: GameState): boolean {
  return state.status === "stageClear" || state.status === "gameOver";
}
