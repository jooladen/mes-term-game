import type { Command } from "../core/types";

/**
 * 키보드 입력 → 게임 명령 변환.
 * 모바일 터치(v1.0)는 같은 Command를 만드는 어댑터를 하나 더 추가하면 된다.
 */
export type UiAction = "start" | "escape" | "togglePause";

export type KeyResult = { command: Command } | { ui: UiAction } | null;

const LANE_KEYS: Record<string, number> = { "1": 0, "2": 1, "3": 2, "4": 3 };

export function keyToAction(key: string): KeyResult {
  const lane = LANE_KEYS[key];
  if (lane !== undefined) return { command: { type: "choose", lane } };

  switch (key) {
    case "ArrowLeft":
      return { command: { type: "left" } };
    case "ArrowRight":
      return { command: { type: "right" } };
    case "ArrowDown":
    case " ":
      return { command: { type: "drop" } };
    case "c":
    case "C":
      return { command: { type: "openCard" } };
    case "p":
    case "P":
      return { ui: "togglePause" };
    case "Escape":
      return { ui: "escape" };
    case "Enter":
      return { ui: "start" };
    default:
      return null;
  }
}
