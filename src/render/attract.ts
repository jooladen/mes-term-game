import { LANE_COUNT } from "../core/constants";
import type { Rng } from "../core/types";
import { BLOCK_PADDING, FIELD_HEIGHT, LANE_WIDTH, ROW_HEIGHT } from "./layout";

// 시작 화면 뒤에서 용어 블록이 떠다니는 연출 (Design first-impression 4장)
export const ATTRACT_BLOCK_COUNT = 7;
export const ATTRACT_SPEED = 0.03; // px/ms
export const ATTRACT_ALPHA = 0.35;
const SPEED_JITTER = 0.6;

export type AttractBlock = { lane: number; y: number; label: string; speed: number };

function pickLabel(labels: readonly string[], rng: Rng): string {
  return labels[Math.floor(rng() * labels.length)] ?? "";
}

export const ATTRACT_BLOCK_HEIGHT = ROW_HEIGHT * 1.4;

/** 처음에는 화면 위아래에 흩어 놓아 바로 꽉 찬 느낌이 나게 한다 */
export function createAttract(labels: readonly string[], rng: Rng): AttractBlock[] {
  if (labels.length === 0) return [];
  return Array.from({ length: ATTRACT_BLOCK_COUNT }, (_, index) => ({
    lane: index % LANE_COUNT,
    y: rng() * FIELD_HEIGHT - ATTRACT_BLOCK_HEIGHT,
    label: pickLabel(labels, rng),
    speed: ATTRACT_SPEED * (1 - SPEED_JITTER / 2 + rng() * SPEED_JITTER),
  }));
}

/** 아래로 흘려보내고, 화면 밖으로 나가면 위에서 새 용어로 다시 시작 (순수 함수) */
export function updateAttract(blocks: readonly AttractBlock[], dtMs: number, labels: readonly string[], rng: Rng): AttractBlock[] {
  return blocks.map((block) => {
    const y = block.y + block.speed * dtMs;
    if (y < FIELD_HEIGHT) return { ...block, y };
    return {
      lane: Math.floor(rng() * LANE_COUNT),
      y: -ATTRACT_BLOCK_HEIGHT - rng() * FIELD_HEIGHT * 0.3,
      label: pickLabel(labels, rng),
      speed: block.speed,
    };
  });
}

export function attractRect(block: AttractBlock): { x: number; y: number; width: number; height: number } {
  return {
    x: block.lane * LANE_WIDTH + BLOCK_PADDING,
    y: block.y,
    width: LANE_WIDTH - BLOCK_PADDING * 2,
    height: ATTRACT_BLOCK_HEIGHT,
  };
}
