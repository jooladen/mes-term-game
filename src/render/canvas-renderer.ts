import { COUNTDOWN_MS, FEEDBACK_MS, LANE_COUNT, MS_PER_SECOND } from "../core/constants";
import type { GameState, QuestionKind, Theme } from "../core/types";
import { ATTRACT_ALPHA, attractRect, type AttractBlock } from "./attract";
import { drawBlockMarks } from "./block-marks";
import { SQUASH_LIFE_MS, drawEffects, type Effects } from "./effects";
import { BLOCK_PADDING, CANVAS, FIELD_HEIGHT, LABEL_AREA_HEIGHT, LANE_WIDTH, ROW_HEIGHT, blockRect } from "./layout";
import { PALETTES, type Palette } from "./palette";
import { LABEL_FONT_SIZES, LABEL_TEXT_BOTTOM, LABEL_TEXT_TOP, LABEL_TEXT_WIDTH, labelFont, labelLineGap, labelMaxLines } from "./label-fit";
import { FONT_FAMILY, drawCenteredLines, fitText } from "./text";

const BLOCK_FONT_PX = 15;
/** 3줄에 안 들어가면 차례로 줄여 본다 — 기본 크기에 들어가는 한국어는 그대로 (Design english-edition 3장) */
const BLOCK_FONT_SIZES = [BLOCK_FONT_PX, 13, 12] as const;
const blockFont = (px: number): string => `800 ${px}px ${FONT_FAMILY}`;
const COUNTDOWN_FONT_PX = 96;
/** "설비 모니터링의 Input은?"처럼 3줄이 되는 문구가 있어 3줄까지 허용 (블록 높이 1.4행 ≈ 63px 안에 들어감) */
const BLOCK_MAX_LINES = 3;
const SHAKE_PX = 8;
const SHAKE_FREQ = 0.06;
const STRIPE_STEP = 12;
const GRID_SIZE = 40;
const GRID_SPEED = 0.02; // px/ms
const FLOOR_EASE_PER_MS = 0.012;
const SQUASH_AMOUNT = 0.18;
const COUNTDOWN_PULSE = 0.5;
/** 블록이 있을 때 카운트다운 숫자 위치 — 게임판 높이의 이 비율(블록이 위쪽이면 아래로, 아래쪽이면 위로) */
const COUNTDOWN_AWAY = 0.72;

export type RenderFrame = {
  state: GameState;
  theme: Theme;
  effects: Effects;
  motionScale: number;
  nowMs: number;
  /** 시작 화면일 때만 — 배경에 떠다니는 용어 블록 */
  attract?: readonly AttractBlock[];
};

const ICON_FONT_PX = 18;
const ICON_OFFSET_Y = 18;

export class CanvasRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private shownFloor = 0;
  private lastNow = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly badgeLabels: Record<QuestionKind, string>,
    /** 보기 문구(분류 라벨) → 아이콘. 분류 문제에서만 칸에 아이콘이 붙는다. 팩을 바꾸면 setChoiceIcons */
    private choiceIcons: ReadonlyMap<string, string> = new Map(),
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D를 사용할 수 없습니다");
    this.ctx = ctx;
    this.resize();
  }

  setChoiceIcons(icons: ReadonlyMap<string, string>): void {
    this.choiceIcons = icons;
  }

  /** 고해상도 화면에서 글자가 흐리지 않도록 픽셀 비율을 맞춘다 */
  resize(): void {
    const ratio = window.devicePixelRatio || 1;
    this.canvas.width = CANVAS.width * ratio;
    this.canvas.height = CANVAS.height * ratio;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  render(frame: RenderFrame): void {
    const { state, theme, effects, nowMs } = frame;
    const palette = PALETTES[theme];
    const dt = this.lastNow ? nowMs - this.lastNow : 0;
    this.lastNow = nowMs;
    // 바닥은 실제 높이로 부드럽게 따라간다 (Design game-polish 6장)
    this.shownFloor += (state.floorRows - this.shownFloor) * Math.min(1, dt * FLOOR_EASE_PER_MS);

    const ctx = this.ctx;
    ctx.save();
    // "움직임 줄이기" 설정이면 배경 격자도 멈춤 (Design gap-c 4장)
    this.drawBackground(palette, frame.motionScale < 1 ? 0 : nowMs);
    if (frame.attract) this.drawAttract(frame.attract, palette);
    ctx.translate(this.shakeOffset(state, frame.motionScale), 0);
    this.drawLanes(state, palette);
    this.drawFloor(palette);
    this.drawLabels(state, palette);
    this.drawBlock(state, palette, effects);
    ctx.restore();
    drawEffects(ctx, effects);
    if (state.status === "countdown") this.drawCountdown(state, palette);
  }

  private shakeOffset(state: GameState, motionScale: number): number {
    const feedback = state.feedback;
    if (!feedback || feedback.correct || motionScale < 1) return 0;
    const strength = feedback.remainingMs / FEEDBACK_MS.wrong;
    return Math.sin(feedback.remainingMs * SHAKE_FREQ) * SHAKE_PX * strength;
  }

  private drawBackground(palette: Palette, nowMs: number): void {
    const ctx = this.ctx;
    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS.height);
    gradient.addColorStop(0, palette.bgTop);
    gradient.addColorStop(1, palette.bgBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    // 천천히 아래로 흐르는 격자 — 컨베이어 느낌
    const offset = (nowMs * GRID_SPEED) % GRID_SIZE;
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = offset - GRID_SIZE; y < FIELD_HEIGHT; y += GRID_SIZE) {
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS.width, y);
    }
    for (let x = 0; x <= CANVAS.width; x += GRID_SIZE) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, FIELD_HEIGHT);
    }
    ctx.stroke();
  }

  private drawLanes(state: GameState, palette: Palette): void {
    const lane = state.current?.lane;
    if (lane == null || state.status !== "falling") return;
    const ctx = this.ctx;
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD_HEIGHT);
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(1, palette.laneActive);
    ctx.fillStyle = gradient;
    ctx.fillRect(lane * LANE_WIDTH, 0, LANE_WIDTH, FIELD_HEIGHT);
  }

  private drawFloor(palette: Palette): void {
    if (this.shownFloor < 0.01) return;
    const ctx = this.ctx;
    const top = FIELD_HEIGHT - this.shownFloor * ROW_HEIGHT;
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
    ctx.fillStyle = palette.wrong;
    ctx.fillRect(0, top, CANVAS.width, 2);
  }

  private labelFill(lane: number, state: GameState, palette: Palette): string {
    const feedback = state.feedback;
    if (!feedback) return palette.label;
    if (lane === feedback.answerIndex) return palette.correct;
    if (lane === feedback.chosenLane && !feedback.correct) return palette.wrong;
    return palette.label;
  }

  private drawLabels(state: GameState, palette: Palette): void {
    const ctx = this.ctx;
    const choices = state.current?.question.choices ?? [];
    const activeLane = state.status === "falling" ? state.current?.lane : null;
    const top = FIELD_HEIGHT + BLOCK_PADDING;
    const height = LABEL_AREA_HEIGHT - BLOCK_PADDING * 2;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let lane = 0; lane < LANE_COUNT; lane++) {
      const x = lane * LANE_WIDTH + BLOCK_PADDING;
      const width = LANE_WIDTH - BLOCK_PADDING * 2;
      const active = lane === activeLane;
      ctx.save();
      ctx.shadowColor = active ? palette.shadow : "transparent";
      ctx.shadowBlur = active ? 16 : 0;
      ctx.fillStyle = this.labelFill(lane, state, palette);
      ctx.beginPath();
      ctx.roundRect(x, top, width, height, 10);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = active ? palette.labelBorderActive : palette.labelBorder;
      ctx.lineWidth = active ? 2 : 1;
      ctx.stroke();
      ctx.fillStyle = palette.labelNumber;
      ctx.font = `700 12px ${FONT_FAMILY}`;
      ctx.fillText(String(lane + 1), x + 12, top + 12);
      const choice = choices[lane];
      if (!choice) continue;
      const icon = this.choiceIcons.get(choice);
      if (icon) {
        ctx.font = `${ICON_FONT_PX}px ${FONT_FAMILY}`;
        ctx.fillText(icon, x + width / 2, top + ICON_OFFSET_Y);
      }
      ctx.fillStyle = palette.labelText;
      const fitted = fitText(ctx, choice, LABEL_TEXT_WIDTH, labelMaxLines, labelFont, LABEL_FONT_SIZES);
      // 4줄 이상이면 칸 번호 밑 ~ 칸 아래 사이 가운데로 내린다 — 번호와 겹치지 않게 (Design label-fit 1장)
      const tall = fitted.lines.length >= 4;
      const textCenterY = tall ? top + (LABEL_TEXT_TOP + height - LABEL_TEXT_BOTTOM) / 2 : icon ? top + height / 2 + 14 : top + height / 2 + 4;
      drawCenteredLines(ctx, fitted.lines, x + width / 2, textCenterY, fitted.px, labelLineGap(fitted.lines.length));
    }
  }

  /** 시작 화면 배경 — 게임 블록과 같은 모양을 흐리게 */
  private drawAttract(blocks: readonly AttractBlock[], palette: Palette): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = ATTRACT_ALPHA;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const block of blocks) {
      const rect = attractRect(block);
      const gradient = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.height);
      gradient.addColorStop(0, palette.blockTop);
      gradient.addColorStop(1, palette.blockBottom);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.width, rect.height, 12);
      ctx.fill();
      ctx.fillStyle = palette.blockText;
      const fitted = fitText(ctx, block.label, rect.width - 10, BLOCK_MAX_LINES, blockFont, BLOCK_FONT_SIZES);
      drawCenteredLines(ctx, fitted.lines, rect.x + rect.width / 2, rect.y + rect.height / 2, fitted.px);
    }
    ctx.restore();
  }

  private drawBlock(state: GameState, palette: Palette, effects: Effects): void {
    const rect = blockRect(state);
    const current = state.current;
    if (!rect || !current) return;
    const ctx = this.ctx;
    const squash = (effects.squashMs / SQUASH_LIFE_MS) * SQUASH_AMOUNT;
    ctx.save();
    // 아래쪽 가운데를 기준으로 착지 찌그러짐
    ctx.translate(rect.x + rect.width / 2, rect.y + rect.height);
    ctx.scale(1 + squash, 1 - squash);
    ctx.translate(-rect.width / 2, -rect.height);
    const feedback = state.feedback;
    const gradient = ctx.createLinearGradient(0, 0, 0, rect.height);
    gradient.addColorStop(0, feedback ? (feedback.correct ? palette.correct : palette.wrong) : palette.blockTop);
    gradient.addColorStop(1, feedback ? (feedback.correct ? palette.correct : palette.wrong) : palette.blockBottom);
    ctx.shadowColor = palette.shadow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(0, 0, rect.width, rect.height, 12);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = palette.blockGloss;
    ctx.beginPath();
    ctx.roundRect(4, 3, rect.width - 8, rect.height * 0.32, 8);
    ctx.fill();
    drawBlockMarks(ctx, current.question, rect.width, this.badgeLabels[current.question.kind], palette);
    ctx.fillStyle = palette.blockText;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fitted = fitText(ctx, current.question.prompt, rect.width - 10, BLOCK_MAX_LINES, blockFont, BLOCK_FONT_SIZES);
    drawCenteredLines(ctx, fitted.lines, rect.width / 2, rect.height / 2 + 3, fitted.px);
    ctx.restore();
  }

  private drawCountdown(state: GameState, palette: Palette): void {
    const ctx = this.ctx;
    const seconds = Math.min(COUNTDOWN_MS / MS_PER_SECOND, Math.ceil(state.countdownMs / MS_PER_SECOND));
    // 각 초가 시작될 때 크게 → 원래 크기로 (펀치)
    const fraction = (state.countdownMs % MS_PER_SECOND) / MS_PER_SECOND;
    const scale = 1 + COUNTDOWN_PULSE * fraction ** 2;
    // 일시정지 뒤 카운트다운엔 블록이 떠 있다 — 숫자가 블록 문구를 가리지 않게 블록 반대쪽 절반에 (Design play-guard 2장)
    const block = blockRect(state);
    const blockInUpperHalf = block ? block.y + block.height / 2 < FIELD_HEIGHT / 2 : false;
    const y = !block ? FIELD_HEIGHT / 2 : blockInUpperHalf ? FIELD_HEIGHT * COUNTDOWN_AWAY : FIELD_HEIGHT * (1 - COUNTDOWN_AWAY);
    ctx.save();
    ctx.translate(CANVAS.width / 2, y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = 0.4 + 0.6 * (1 - fraction);
    ctx.fillStyle = palette.countdown;
    ctx.shadowColor = palette.shadow;
    ctx.shadowBlur = 30;
    ctx.font = `900 ${COUNTDOWN_FONT_PX}px ${FONT_FAMILY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(Math.max(1, seconds)), 0, 0);
    ctx.restore();
  }
}
