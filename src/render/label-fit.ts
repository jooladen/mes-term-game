import { BLOCK_PADDING, LANE_WIDTH } from "./layout";
import { FONT_FAMILY } from "./text";

// 답 칸(아래 4칸) 글자 맞춤 규칙 — 그리기(canvas-renderer)와 잘림 0 테스트가 같은 값을 쓴다 (Design label-fit 1장)

/** 큰 크기부터 들어가는 첫 크기를 고른다 */
export const LABEL_FONT_SIZES = [14, 12, 11] as const;
export const labelFont = (px: number): string => `600 ${px}px ${FONT_FAMILY}`;

/** 작은 글자일수록 줄을 더 쓴다 — 14px 3줄 · 12px 4줄 · 11px 5줄 (5×11 + 간격 2×4 = 63px = 글자 자리 높이) */
export const labelMaxLines = (px: number): number => (px >= 14 ? 3 : px >= 12 ? 4 : 5);

/** 줄이 많을수록 줄 간격을 좁힌다 — 3줄 이하는 원래 간격 4 그대로 */
export const labelLineGap = (lines: number): number => (lines >= 5 ? 2 : lines === 4 ? 3 : 4);

/** 칸 안 글자 폭 — 칸 폭에서 좌우 여백 6씩 */
export const LABEL_TEXT_WIDTH = LANE_WIDTH - BLOCK_PADDING * 2 - 12;

/** 4줄 이상일 때 글자 자리: 칸 위에서 이만큼 아래(칸 번호 밑) ~ 칸 아래에서 이만큼 위 */
export const LABEL_TEXT_TOP = 19;
export const LABEL_TEXT_BOTTOM = 2;
