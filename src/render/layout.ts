import { FIELD_ROWS, LANE_COUNT } from "../core/constants";
import type { GameState } from "../core/types";

/** Canvas 논리 크기와 영역 (Design 6.1) */
export const CANVAS = { width: 480, height: 640 } as const;
export const LABEL_AREA_HEIGHT = 96;
export const FIELD_HEIGHT = CANVAS.height - LABEL_AREA_HEIGHT;
export const ROW_HEIGHT = FIELD_HEIGHT / FIELD_ROWS;
export const LANE_WIDTH = CANVAS.width / LANE_COUNT;
export const BLOCK_PADDING = 6;
export const BLOCK_HEIGHT_ROWS = 1.4;

export type Rect = { x: number; y: number; width: number; height: number };

export function blockRect(state: GameState): Rect | null {
  const current = state.current;
  if (!current) return null;
  const width = LANE_WIDTH - BLOCK_PADDING * 2;
  const x =
    current.lane === null
      ? (CANVAS.width - width) / 2
      : current.lane * LANE_WIDTH + BLOCK_PADDING;
  // 블록 아래쪽이 착지 행의 아래쪽과 맞도록 위치를 잡는다
  const height = ROW_HEIGHT * BLOCK_HEIGHT_ROWS;
  const y = (current.y + 1) * ROW_HEIGHT - height;
  return { x, y, width, height };
}

export function floorTop(state: GameState): number {
  return FIELD_HEIGHT - state.floorRows * ROW_HEIGHT;
}

function inside(rect: Rect, px: number, py: number): boolean {
  return px >= rect.x && px <= rect.x + rect.width && py >= rect.y && py <= rect.y + rect.height;
}

/** 움직이는 블록을 누르기 쉽도록 판정 범위를 넓힌다 */
export const BLOCK_HIT_SLOP = 12;

export type HitResult = { kind: "card" } | { kind: "lane"; lane: number } | null;

function expand(rect: Rect, by: number): Rect {
  return { x: rect.x - by, y: rect.y - by, width: rect.width + by * 2, height: rect.height + by * 2 };
}

/**
 * 클릭 판정 (Design 6.2)
 * - 블록(여유 범위 포함) → 카드
 * - 하단 라벨 영역 → 해당 칸 선택
 * - 그 외 낙하 영역 → 무시 (카드를 누르려다 빗나간 클릭이 오답이 되지 않게)
 */
export function hitTest(state: GameState, px: number, py: number): HitResult {
  if (px < 0 || py < 0 || px > CANVAS.width || py > CANVAS.height) return null;
  const block = blockRect(state);
  if (block && inside(expand(block, BLOCK_HIT_SLOP), px, py)) return { kind: "card" };
  if (py < FIELD_HEIGHT) return null;
  const lane = Math.min(LANE_COUNT - 1, Math.floor(px / LANE_WIDTH));
  return { kind: "lane", lane };
}
