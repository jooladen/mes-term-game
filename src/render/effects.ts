import type { GameEvent } from "../core/events";
import type { GameState, Rng } from "../core/types";
import { CANVAS, FIELD_HEIGHT, blockRect } from "./layout";

// 연출 상수 (Design game-polish 5장)
export const BURST_COUNT = 24;
export const BIG_BURST_COUNT = 40;
export const BIG_BURST_COMBO = 5;
export const MAX_PARTICLES = 300;
export const PARTICLE_LIFE_MS = 700;
export const POPUP_LIFE_MS = 900;
export const COMBO_TEXT_LIFE_MS = 1000;
export const FLASH_LIFE_MS = 350;
export const SQUASH_LIFE_MS = 180;
export const CONFETTI_COUNT = 120;
export const CONFETTI_LIFE_MS = 2500;
export const REDUCED_MOTION_SCALE = 0.3;

const GRAVITY = 0.0012; // px/ms²
const BURST_SPEED = 0.45; // px/ms
const CONFETTI_SPEED = 0.25;
const POPUP_RISE = 0.06; // px/ms
const BURST_COLORS = ["#38bdf8", "#7dd3fc", "#a5f3fc", "#fde047", "#ffffff"];
const CONFETTI_COLORS = ["#f472b6", "#facc15", "#34d399", "#60a5fa", "#a78bfa", "#fb923c"];

export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  spin: number;
  angle: number;
};

export type Popup = { x: number; y: number; text: string; kind: "score" | "combo"; life: number; maxLife: number };

export type Effects = {
  particles: Particle[];
  popups: Popup[];
  flashMs: number;
  squashMs: number;
};

export function createEffects(): Effects {
  return { particles: [], popups: [], flashMs: 0, squashMs: 0 };
}

function pick<T>(items: readonly T[], rng: Rng): T {
  return items[Math.floor(rng() * items.length)] as T;
}

function addParticles(effects: Effects, fresh: Particle[]): Effects {
  const particles = [...effects.particles, ...fresh];
  return { ...effects, particles: particles.slice(Math.max(0, particles.length - MAX_PARTICLES)) };
}

export function burst(effects: Effects, x: number, y: number, count: number, rng: Rng): Effects {
  const fresh = Array.from({ length: count }, (): Particle => {
    const angle = rng() * Math.PI * 2;
    const speed = BURST_SPEED * (0.4 + rng() * 0.8);
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.15,
      size: 2 + rng() * 4,
      color: pick(BURST_COLORS, rng),
      life: PARTICLE_LIFE_MS,
      maxLife: PARTICLE_LIFE_MS,
      spin: 0,
      angle: 0,
    };
  });
  return addParticles(effects, fresh);
}

export function confetti(effects: Effects, count: number, rng: Rng): Effects {
  const fresh = Array.from({ length: count }, (): Particle => ({
    x: rng() * CANVAS.width,
    y: -10 - rng() * 120,
    vx: (rng() - 0.5) * CONFETTI_SPEED,
    vy: CONFETTI_SPEED * (0.3 + rng() * 0.7),
    size: 4 + rng() * 5,
    color: pick(CONFETTI_COLORS, rng),
    life: CONFETTI_LIFE_MS,
    maxLife: CONFETTI_LIFE_MS,
    spin: (rng() - 0.5) * 0.02,
    angle: rng() * Math.PI,
  }));
  return addParticles(effects, fresh);
}

function scaled(count: number, motionScale: number): number {
  return Math.max(1, Math.round(count * motionScale));
}

/** 게임 이벤트 → 연출 추가 (Design game-polish 5장) */
export function applyEvent(effects: Effects, event: GameEvent, game: GameState, motionScale: number, rng: Rng): Effects {
  const rect = blockRect(game);
  const cx = rect ? rect.x + rect.width / 2 : CANVAS.width / 2;
  const cy = rect ? rect.y + rect.height / 2 : FIELD_HEIGHT / 2;
  switch (event.type) {
    case "land": {
      const squashed = { ...effects, squashMs: SQUASH_LIFE_MS };
      if (!event.correct) return { ...squashed, flashMs: FLASH_LIFE_MS };
      if (event.hinted) return squashed;
      const count = event.combo >= BIG_BURST_COMBO ? BIG_BURST_COUNT : BURST_COUNT;
      const withBurst = burst(squashed, cx, cy, scaled(count, motionScale), rng);
      const popup: Popup = { x: cx, y: cy - 20, text: `+${event.scoreGained}`, kind: "score", life: POPUP_LIFE_MS, maxLife: POPUP_LIFE_MS };
      return { ...withBurst, popups: [...withBurst.popups, popup] };
    }
    case "comboMilestone": {
      const popup: Popup = {
        x: CANVAS.width / 2,
        y: FIELD_HEIGHT * 0.35,
        text: `${event.combo} COMBO!`,
        kind: "combo",
        life: COMBO_TEXT_LIFE_MS,
        maxLife: COMBO_TEXT_LIFE_MS,
      };
      return { ...effects, popups: [...effects.popups, popup] };
    }
    case "stageClear":
      return confetti(effects, scaled(CONFETTI_COUNT, motionScale), rng);
    default:
      return effects;
  }
}

/** 시간 경과 — 수명이 다한 파편·팝업은 사라진다 (순수 함수) */
export function updateEffects(effects: Effects, dtMs: number): Effects {
  const particles = effects.particles
    .map((p) => ({
      ...p,
      x: p.x + p.vx * dtMs,
      y: p.y + p.vy * dtMs,
      vy: p.vy + GRAVITY * dtMs * (p.spin === 0 ? 1 : 0.15),
      angle: p.angle + p.spin * dtMs,
      life: p.life - dtMs,
    }))
    .filter((p) => p.life > 0 && p.y < CANVAS.height + 40);
  const popups = effects.popups
    .map((popup) => ({ ...popup, life: popup.life - dtMs, y: popup.kind === "score" ? popup.y - POPUP_RISE * dtMs : popup.y }))
    .filter((popup) => popup.life > 0);
  return {
    particles,
    popups,
    flashMs: Math.max(0, effects.flashMs - dtMs),
    squashMs: Math.max(0, effects.squashMs - dtMs),
  };
}

const COMBO_FONT_PX = 44;
const SCORE_FONT_PX = 20;
const FLASH_EDGE_PX = 26;
const FONT_FAMILY = "'Pretendard', 'Malgun Gothic', system-ui, sans-serif";

function easeOutBack(t: number): number {
  const c = 1.70158;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}

export function drawEffects(ctx: CanvasRenderingContext2D, effects: Effects): void {
  for (const p of effects.particles) {
    ctx.globalAlpha = Math.min(1, p.life / (p.maxLife * 0.4));
    ctx.fillStyle = p.color;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.spin === 0 ? p.size : p.size * 0.5);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const popup of effects.popups) {
    const t = 1 - popup.life / popup.maxLife;
    ctx.globalAlpha = Math.min(1, (popup.life / popup.maxLife) * 2.5);
    if (popup.kind === "combo") {
      const scale = easeOutBack(Math.min(1, t * 4));
      ctx.font = `900 ${COMBO_FONT_PX * scale}px ${FONT_FAMILY}`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.85)";
      ctx.strokeText(popup.text, popup.x, popup.y);
      ctx.fillStyle = "#facc15";
      ctx.fillText(popup.text, popup.x, popup.y);
    } else {
      ctx.font = `800 ${SCORE_FONT_PX}px ${FONT_FAMILY}`;
      ctx.fillStyle = "#fde047";
      ctx.fillText(popup.text, popup.x, popup.y);
    }
  }
  ctx.globalAlpha = 1;
  if (effects.flashMs > 0) {
    const alpha = effects.flashMs / FLASH_LIFE_MS;
    const gradient = ctx.createRadialGradient(CANVAS.width / 2, CANVAS.height / 2, CANVAS.width * 0.35, CANVAS.width / 2, CANVAS.height / 2, CANVAS.width * 0.85);
    gradient.addColorStop(0, "rgba(239, 68, 68, 0)");
    gradient.addColorStop(1, `rgba(239, 68, 68, ${0.55 * alpha})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.8 * alpha})`;
    ctx.lineWidth = FLASH_EDGE_PX * alpha;
    ctx.strokeRect(0, 0, CANVAS.width, CANVAS.height);
  }
}
