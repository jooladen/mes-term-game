import type { Command } from "../core/types";

/**
 * 키보드 입력 → 게임 명령 변환.
 * 모바일 터치(v1.0)는 같은 Command를 만드는 어댑터를 하나 더 추가하면 된다.
 */
export type UiAction = "start" | "escape" | "togglePause";

export type KeyResult = { command: Command } | { ui: UiAction } | null;

const LANE_KEYS: Record<string, number> = { "1": 0, "2": 1, "3": 2, "4": 3 };

/** 입력칸(수료증 이름 등)에 쓰는 중이면 게임 키로 가로채지 않는다 (Design play-guard 1장) */
export function isTyping(target: EventTarget | null): boolean {
  const element = target as { tagName?: string; isContentEditable?: boolean } | null;
  return Boolean(element?.isContentEditable) || ["INPUT", "TEXTAREA", "SELECT"].includes(element?.tagName ?? "");
}

/**
 * 한글 입력 상태면 key가 "ㅊ"나 "Process"로 와서 C·P·숫자가 안 먹는다 — 자판 위치(code)로 되찾는다 (Design play-guard 1장).
 * Enter·Escape·Arrow…는 code 이름이 key 이름과 같다
 */
export function keyOf(key: string, code: string): string {
  const typedLatin = key.length > 1 ? key !== "Process" : /^[\x20-\x7e]$/.test(key);
  if (typedLatin || code === "") return key;
  const match = /^(?:Key([A-Z])|Digit(\d))$/.exec(code);
  if (match) return (match[1] ?? match[2] ?? "").toLowerCase();
  return code === "Space" ? " " : code;
}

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
