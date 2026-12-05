import { semitone, type Note } from "./sfx";

/** 배경음악 (Design game-polish 4.2) — Am · F · C · G, 4/4, 마디당 1코드 */
export const BGM_BASE_BPM = 100;
export const BGM_MAX_TEMPO_SCALE = 1.5;
export const BEATS_PER_BAR = 4;
const EIGHTHS_PER_BAR = 8;
const SECONDS_PER_MINUTE = 60;

/** 각 코드의 근음과 아르페지오 (A4 기준 반음 수) */
const PROGRESSION: { bass: number; arp: number[] }[] = [
  { bass: -24, arp: [0, 3, 7, 12] }, // Am
  { bass: -28, arp: [-4, 0, 3, 8] }, // F
  { bass: -21, arp: [3, 7, 10, 15] }, // C
  { bass: -26, arp: [-2, 2, 5, 10] }, // G
];

export const BAR_COUNT = PROGRESSION.length;

export function bgmBpm(speedMultiplier: number): number {
  return BGM_BASE_BPM * Math.min(Math.max(speedMultiplier, 1), BGM_MAX_TEMPO_SCALE);
}

export function secondsPerBar(bpm: number): number {
  return (SECONDS_PER_MINUTE / bpm) * BEATS_PER_BAR;
}

/** 한 마디의 음표 — 베이스 4분음 4개 + 아르페지오 8분음 8개 */
export function barNotes(barIndex: number, bpm: number): Note[] {
  const chord = PROGRESSION[barIndex % BAR_COUNT] ?? PROGRESSION[0]!;
  const beat = SECONDS_PER_MINUTE / bpm;
  const eighth = beat / 2;
  const bass: Note[] = Array.from({ length: BEATS_PER_BAR }, (_, index) => ({
    freq: semitone(chord.bass),
    start: index * beat,
    duration: beat * 0.8,
    wave: "triangle",
    gain: 0.22,
  }));
  const arp: Note[] = Array.from({ length: EIGHTHS_PER_BAR }, (_, index) => ({
    freq: semitone(chord.arp[index % chord.arp.length] ?? 0),
    start: index * eighth,
    duration: eighth * 0.7,
    wave: "square",
    gain: 0.05,
  }));
  return [...bass, ...arp];
}
