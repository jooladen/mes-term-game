import type { SkillStats } from "../map-skill";
import { FONT_FAMILY } from "../render/text";

// 수료증 그림 (Design skill-cert 3장) — 1200×850 캔버스에 그려 PNG로 저장. 서버 없음, 내 브라우저에서만

export const CERT_SIZE = { width: 1200, height: 850 } as const;

export type CertificateText = {
  heading: string;
  course: string;
  name: string;
  body: string;
  stats: string;
  date: string;
  brand: string;
};

function centered(ctx: CanvasRenderingContext2D, text: string, y: number, font: string, color: string): void {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.fillText(text, CERT_SIZE.width / 2, y);
}

/** 수료증을 캔버스에 그린다 — 테두리 두 겹, 가운데 정렬 글 */
export function drawCertificate(canvas: HTMLCanvasElement, text: CertificateText): void {
  canvas.width = CERT_SIZE.width;
  canvas.height = CERT_SIZE.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#fffdf7";
  ctx.fillRect(0, 0, CERT_SIZE.width, CERT_SIZE.height);
  ctx.strokeStyle = "#0ea5e9";
  ctx.lineWidth = 14;
  ctx.strokeRect(30, 30, CERT_SIZE.width - 60, CERT_SIZE.height - 60);
  ctx.strokeStyle = "#a78bfa";
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 56, CERT_SIZE.width - 112, CERT_SIZE.height - 112);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  centered(ctx, text.heading, 170, `900 72px ${FONT_FAMILY}`, "#0f172a");
  centered(ctx, text.course, 250, `700 34px ${FONT_FAMILY}`, "#0369a1");
  centered(ctx, text.name, 370, `900 64px ${FONT_FAMILY}`, "#0f172a");
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(330, 415, 540, 3);
  centered(ctx, text.body, 490, `400 30px ${FONT_FAMILY}`, "#334155");
  centered(ctx, text.stats, 560, `700 30px ${FONT_FAMILY}`, "#0f172a");
  centered(ctx, text.date, 680, `400 26px ${FONT_FAMILY}`, "#64748b");
  centered(ctx, text.brand, 740, `900 30px ${FONT_FAMILY}`, "#7c3aed");
}

export function statsLine(stats: SkillStats, format: (key: "buttons" | "cards" | "incidents" | "stars", count: { done: number; total: number }) => string): string {
  return (["buttons", "cards", "incidents", "stars"] as const).map((key) => format(key, stats[key])).join(" · ");
}
