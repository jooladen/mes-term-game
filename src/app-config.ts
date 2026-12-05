import type { LoadedPack } from "./content-loader/load-pack";
import { createGame } from "./core/game-state";
import type { GameMode } from "./core/modes/game-mode";
import type { Command, GameState, Language } from "./core/types";
import type { StoragePort } from "./platform/storage";

/** GameApp 설정과 상수 — app.ts 300줄 기준으로 분리 */

/** 탭 복귀 등으로 프레임 간격이 크게 벌어져도 블록이 순간이동하지 않게 자른다 */
export const MAX_FRAME_MS = 100;
/** 키를 누르고 있을 때 착지·카드 명령이 연달아 들어가지 않게 반복 입력을 막는다 */
export const NO_REPEAT_COMMANDS: ReadonlySet<Command["type"]> = new Set(["drop", "choose", "openCard"]);
/** 배경음악이 흐르는 상태 — 일시정지·카드·종료에서는 멈춘다 */
export const MUSIC_STATUSES: ReadonlySet<GameState["status"]> = new Set(["countdown", "falling", "resolving"]);
export const PERCENT = 100;

/** 판이 없는 대기 상태 (지도·연습장 화면) */
export function idleState(): GameState {
  return { ...createGame([], Math.random), status: "stageClear" };
}

export type AppOptions = {
  packs: LoadedPack[];
  storage: StoragePort;
  canvas: HTMLCanvasElement;
  overlay: HTMLElement;
  mode?: GameMode;
  /** 지금 화면 언어 — HUD 버튼은 반대 언어로 바꾼다 */
  language?: Language;
};
