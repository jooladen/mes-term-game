import { COUNTDOWN_MS, FEEDBACK_MS, LANE_COUNT, MS_PER_SECOND } from "../core/constants";
import type { GameState, Theme } from "../core/types";
import {
  BLOCK_PADDING,
  CANVAS,
  FIELD_HEIGHT,
  LABEL_AREA_HEIGHT,
  LANE_WIDTH,
  blockRect,
  floorTop,
} from "./layout";

type Palette = {
  background: string;
  laneLine: string;
  laneActive: string;
  floor: string;
  floorStripe: string;
  block: string;
  blockText: string;
  label: string;
  labelText: string;
  labelNumber: string;
  correct: string;
  wrong: string;
  countdown: string;
};

const PALETTES: Record<Theme, Palette> = {
  dark: {
    background: "#0f172a",
    laneLine: "#1e293b",
    laneActive: "rgba(56, 189, 248, 0.10)",
    floor: "#334155",
    floorStripe: "#475569",
    block: "#38bdf8",
    blockText: "#0f172a",
    label: "#1e293b",
    labelText: "#e2e8f0",
    labelNumber: "#94a3b8",
    correct: "#22c55e",
    wrong: "#ef4444",
    countdown: "#f8fafc",
  },
  light: {
    background: "#f8fafc",
    laneLine: "#e2e8f0",
    laneActive: "rgba(2, 132, 199, 0.10)",
    floor: "#cbd5e1",
    floorStripe: "#94a3b8",
    block: "#0284c7",
    blockText: "#ffffff",
    label: "#e2e8f0",
    labelText: "#0f172a",
    labelNumber: "#475569",
    correct: "#16a34a",
    wrong: "#dc2626",
    countdown: "#0f172a",
  },
};

const FONT_FAMILY = "'Pretendard', 'Malgun Gothic', system-ui, sans-serif";
const BLOCK_FONT_PX = 15;
const LABEL_FONT_PX = 14;
const COUNTDOWN_FONT_PX = 96;
const LINE_GAP = 4;
/** "설비 모니터링의 Input은?"처럼 3줄이 되는 문구가 있어 3줄까지 허용 (블록 높이 1.4행 ≈ 63px 안에 들어감) */
const BLOCK_MAX_LINES = 3;
const LABEL_MAX_LINES = 3;
const SHAKE_PX = 8;
const SHAKE_FREQ = 0.06;
const STRIPE_STEP = 12;

/** 한 단어가 칸보다 넓을 때만 글자 단위로 쪼갠다 */
function splitLongWord(ctx: CanvasRenderingContext2D, word: string, maxWidth: number): string[] {
  if (ctx.measureText(word).width <= maxWidth) return [word];
  const pieces: string[] = [];
  let piece = "";
  for (const char of word) {
    if (piece !== "" && ctx.measureText(piece + char).width > maxWidth) {
      pieces.push(piece);
      piece = "";
    }
    piece += char;
  }
  return piece ? [...pieces, piece] : pieces;
}

/**
 * 띄어쓰기 단위로 줄을 나눈다 ("시정조치 보고서" → "시정조치" / "보고서").
 * 최대 줄 수를 넘으면 마지막 줄 끝을 …로 줄인다.
 */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(" ").filter(Boolean).flatMap((word) => splitLongWord(ctx, word, maxWidth));
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = word;
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${(kept[maxLines - 1] ?? "").slice(0, -1)}…`;
  return kept;
}

function drawCenteredLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  centerX: number,
  centerY: number,
  fontPx: number,
): void {
  const lineHeight = fontPx + LINE_GAP;
  const startY = centerY - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((text, index) => ctx.fillText(text, centerX, startY + index * lineHeight));
}

export class CanvasRenderer {
  private readonly ctx: CanvasRenderingContext2D;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D를 사용할 수 없습니다");
    this.ctx = ctx;
    this.resize();
  }

  /** 고해상도 화면에서 글자가 흐리지 않도록 픽셀 비율을 맞춘다 */
  resize(): void {
    const ratio = window.devicePixelRatio || 1;
    this.canvas.width = CANVAS.width * ratio;
    this.canvas.height = CANVAS.height * ratio;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  render(state: GameState, theme: Theme): void {
    const palette = PALETTES[theme];
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    ctx.translate(this.shakeOffset(state), 0);
    this.drawLanes(state, palette);
    this.drawFloor(state, palette);
    this.drawLabels(state, palette);
    this.drawBlock(state, palette);
    ctx.restore();
    if (state.status === "countdown") this.drawCountdown(state, palette);
  }

  private shakeOffset(state: GameState): number {
    const feedback = state.feedback;
    if (!feedback || feedback.correct) return 0;
    const strength = feedback.remainingMs / FEEDBACK_MS.wrong;
    return Math.sin(feedback.remainingMs * SHAKE_FREQ) * SHAKE_PX * strength;
  }

  private drawLanes(state: GameState, palette: Palette): void {
    const ctx = this.ctx;
    const activeLane = state.current?.lane ?? null;
    for (let lane = 0; lane < LANE_COUNT; lane++) {
      if (lane === activeLane && state.status === "falling") {
        ctx.fillStyle = palette.laneActive;
        ctx.fillRect(lane * LANE_WIDTH, 0, LANE_WIDTH, FIELD_HEIGHT);
      }
      if (lane > 0) {
        ctx.fillStyle = palette.laneLine;
        ctx.fillRect(lane * LANE_WIDTH - 1, 0, 2, FIELD_HEIGHT);
      }
    }
  }

  private drawFloor(state: GameState, palette: Palette): void {
    if (state.floorRows === 0) return;
    const ctx = this.ctx;
    const top = floorTop(state);
    ctx.fillStyle = palette.floor;
    ctx.fillRect(0, top, CANVAS.width, FIELD_HEIGHT - top);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top, CANVAS.width, FIELD_HEIGHT - top);
    ctx.clip();
    ctx.strokeStyle = palette.floorStripe;
    ctx.lineWidth = 2;
    for (let x = -FIELD_HEIGHT; x < CANVAS.width; x += STRIPE_STEP) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD_HEIGHT);
      ctx.lineTo(x + FIELD_HEIGHT, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  private labelColor(lane: number, state: GameState, palette: Palette): string {
    const feedback = state.feedback;
    if (!feedback) return palette.label;
    if (lane === feedback.answerIndex) return palette.correct;
    if (lane === feedback.chosenLane && !feedback.correct) return palette.wrong;
    return palette.label;
  }

  private drawLabels(state: GameState, palette: Palette): void {
    const ctx = this.ctx;
    const choices = state.current?.question.choices ?? [];
    const top = FIELD_HEIGHT + BLOCK_PADDING;
    const height = LABEL_AREA_HEIGHT - BLOCK_PADDING * 2;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let lane = 0; lane < LANE_COUNT; lane++) {
      const x = lane * LANE_WIDTH + BLOCK_PADDING;
      const width = LANE_WIDTH - BLOCK_PADDING * 2;
      ctx.fillStyle = this.labelColor(lane, state, palette);
      ctx.beginPath();
      ctx.roundRect(x, top, width, height, 8);
      ctx.fill();
      ctx.fillStyle = palette.labelNumber;
      ctx.font = `600 12px ${FONT_FAMILY}`;
      ctx.fillText(String(lane + 1), x + 12, top + 12);
      const choice = choices[lane];
      if (!choice) continue;
      ctx.fillStyle = palette.labelText;
      ctx.font = `600 ${LABEL_FONT_PX}px ${FONT_FAMILY}`;
      const lines = wrapText(ctx, choice, width - 12, LABEL_MAX_LINES);
      drawCenteredLines(ctx, lines, x + width / 2, top + height / 2 + 4, LABEL_FONT_PX);
    }
  }

  private drawBlock(state: GameState, palette: Palette): void {
    const rect = blockRect(state);
    const current = state.current;
    if (!rect || !current) return;
    const ctx = this.ctx;
    const feedback = state.feedback;
    ctx.fillStyle = feedback ? (feedback.correct ? palette.correct : palette.wrong) : palette.block;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.width, rect.height, 10);
    ctx.fill();
    ctx.fillStyle = palette.blockText;
    ctx.font = `700 ${BLOCK_FONT_PX}px ${FONT_FAMILY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lines = wrapText(ctx, current.question.prompt, rect.width - 10, BLOCK_MAX_LINES);
    drawCenteredLines(ctx, lines, rect.x + rect.width / 2, rect.y + rect.height / 2, BLOCK_FONT_PX);
  }

  private drawCountdown(state: GameState, palette: Palette): void {
    const ctx = this.ctx;
    const seconds = Math.min(COUNTDOWN_MS / MS_PER_SECOND, Math.ceil(state.countdownMs / MS_PER_SECOND));
    ctx.fillStyle = palette.countdown;
    ctx.font = `800 ${COUNTDOWN_FONT_PX}px ${FONT_FAMILY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(Math.max(1, seconds)), CANVAS.width / 2, FIELD_HEIGHT / 2);
  }
}
