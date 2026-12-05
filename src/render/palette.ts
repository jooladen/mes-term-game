import type { Theme } from "../core/types";

/** Canvas 색상표 — 다크/라이트가 같은 연출을 쓰고 색만 바꾼다 (Design game-polish 6장) */
export type Palette = {
  bgTop: string;
  bgBottom: string;
  grid: string;
  laneActive: string;
  floor: string;
  floorStripe: string;
  blockTop: string;
  blockBottom: string;
  blockGloss: string;
  blockText: string;
  badgeBg: string;
  badgeText: string;
  label: string;
  labelBorder: string;
  labelBorderActive: string;
  labelText: string;
  labelNumber: string;
  correct: string;
  wrong: string;
  countdown: string;
  shadow: string;
};

export const PALETTES: Record<Theme, Palette> = {
  dark: {
    bgTop: "#0b1224",
    bgBottom: "#111c38",
    grid: "rgba(56, 189, 248, 0.07)",
    laneActive: "rgba(56, 189, 248, 0.12)",
    floor: "#334155",
    floorStripe: "#475569",
    blockTop: "#7dd3fc",
    blockBottom: "#0ea5e9",
    blockGloss: "rgba(255, 255, 255, 0.35)",
    blockText: "#0b1224",
    badgeBg: "rgba(11, 18, 36, 0.75)",
    badgeText: "#e0f2fe",
    label: "#15203d",
    labelBorder: "rgba(56, 189, 248, 0.25)",
    labelBorderActive: "#38bdf8",
    labelText: "#e2e8f0",
    labelNumber: "#7dd3fc",
    correct: "#22c55e",
    wrong: "#ef4444",
    countdown: "#f8fafc",
    shadow: "rgba(56, 189, 248, 0.55)",
  },
  light: {
    bgTop: "#f0f9ff",
    bgBottom: "#e0f2fe",
    grid: "rgba(2, 132, 199, 0.09)",
    laneActive: "rgba(2, 132, 199, 0.10)",
    floor: "#cbd5e1",
    floorStripe: "#94a3b8",
    blockTop: "#38bdf8",
    blockBottom: "#0369a1",
    blockGloss: "rgba(255, 255, 255, 0.4)",
    blockText: "#ffffff",
    badgeBg: "rgba(255, 255, 255, 0.85)",
    badgeText: "#0369a1",
    label: "#ffffff",
    labelBorder: "rgba(2, 132, 199, 0.25)",
    labelBorderActive: "#0284c7",
    labelText: "#0f172a",
    labelNumber: "#0284c7",
    correct: "#16a34a",
    wrong: "#dc2626",
    countdown: "#0f172a",
    shadow: "rgba(2, 132, 199, 0.45)",
  },
};
