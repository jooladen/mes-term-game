import { ERP_SEND_MARK } from "../core/constants";
import type { Question, SystemTag } from "../core/types";
import type { Palette } from "./palette";
import { FONT_FAMILY } from "./text";

// 블록 가장자리에 붙는 표시들 — 종류 배지(가운데), 시스템 칩(왼쪽), ✉️ ERP로 보냄(오른쪽)

const BADGE_FONT_PX = 9;
const CHIP_FONT_PX = 9;
const ERP_MARK_FONT_PX = 13;

/** 시스템 색 — 카드의 Tailwind 칩과 같은 색 (Design dev-core-pack 6.2) */
export const SYSTEM_COLORS: Record<SystemTag, string> = {
  ERP: "#f59e0b",
  IS: "#a78bfa",
  MES: "#38bdf8",
};
const CHIP_TEXT = "#0f172a";

function pill(ctx: CanvasRenderingContext2D, label: string, x: number, fill: string, text: string): void {
  const width = ctx.measureText(label).width + 10;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x - width / 2, -7, width, 13, 6);
  ctx.fill();
  ctx.fillStyle = text;
  ctx.fillText(label, x, 0);
}

/** 블록 좌표계(왼쪽 위 = 0,0) 안에서 그린다 */
export function drawBlockMarks(
  ctx: CanvasRenderingContext2D,
  question: Question,
  blockWidth: number,
  badgeLabel: string,
  palette: Palette,
): void {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${BADGE_FONT_PX}px ${FONT_FAMILY}`;
  pill(ctx, badgeLabel, blockWidth / 2, palette.badgeBg, palette.badgeText);
  if (question.system) {
    ctx.font = `900 ${CHIP_FONT_PX}px ${FONT_FAMILY}`;
    const width = ctx.measureText(question.system).width + 10;
    pill(ctx, question.system, width / 2 + 2, SYSTEM_COLORS[question.system], CHIP_TEXT);
  }
  if (question.toErp) {
    ctx.font = `${ERP_MARK_FONT_PX}px ${FONT_FAMILY}`;
    ctx.fillText(ERP_SEND_MARK, blockWidth - 10, 0);
  }
}
