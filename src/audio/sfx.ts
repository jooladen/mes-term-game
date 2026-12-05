import type { GameEvent } from "../core/events";

/** 합성할 음 하나. start·duration은 초 단위 (이벤트 시점 기준) */
export type Note = {
  freq: number;
  start: number;
  duration: number;
  wave: OscillatorType;
  gain: number;
  slideTo?: number;
};

const A4 = 440;
const SEMITONES_PER_OCTAVE = 12;
/** 5음계 단계 — 연속 정답마다 한 칸씩 올라가 "띠링"이 점점 높아진다 */
const PENTATONIC = [0, 2, 4, 7, 9];
const MAX_COMBO_STEPS = 10;
const CORRECT_BASE_SEMITONE = 3; // C5 근처 (A4에서 +3)

export function semitone(fromA4: number): number {
  return A4 * 2 ** (fromA4 / SEMITONES_PER_OCTAVE);
}

/** 연속 정답 수 → 기준음. 최대 2옥타브까지 오르고 멈춘다 */
export function comboPitch(combo: number): number {
  const step = Math.min(Math.max(combo - 1, 0), MAX_COMBO_STEPS - 1);
  const octave = Math.floor(step / PENTATONIC.length);
  const degree = PENTATONIC[step % PENTATONIC.length] ?? 0;
  return semitone(CORRECT_BASE_SEMITONE + octave * SEMITONES_PER_OCTAVE + degree);
}

function arpeggio(semitones: number[], step: number, duration: number, wave: OscillatorType, gain: number): Note[] {
  return semitones.map((value, index) => ({ freq: semitone(value), start: index * step, duration, wave, gain }));
}

function landNotes(event: Extract<GameEvent, { type: "land" }>): Note[] {
  if (!event.correct) {
    return [
      { freq: 220, start: 0, duration: 0.28, wave: "sawtooth", gain: 0.35, slideTo: 90 },
      { freq: 70, start: 0, duration: 0.2, wave: "square", gain: 0.25, slideTo: 45 },
    ];
  }
  if (event.hinted) return [{ freq: semitone(-2), start: 0, duration: 0.12, wave: "triangle", gain: 0.2 }];
  const base = comboPitch(event.combo);
  return [
    { freq: base, start: 0, duration: 0.09, wave: "square", gain: 0.22 },
    { freq: base * 2 ** (7 / SEMITONES_PER_OCTAVE), start: 0.07, duration: 0.16, wave: "triangle", gain: 0.32 },
  ];
}

/** 이벤트 → 음표 목록 (Design game-polish 4.1). 소리가 없는 이벤트는 빈 배열 */
export function notesFor(event: GameEvent): Note[] {
  switch (event.type) {
    case "move":
      return [{ freq: 1320, start: 0, duration: 0.03, wave: "square", gain: 0.08 }];
    case "land":
      return landNotes(event);
    case "comboMilestone":
      return arpeggio([3, 7, 10, 15], 0.06, 0.18, "square", 0.22);
    case "countdownTick":
      return [{ freq: semitone(event.seconds <= 0 ? 15 : 3), start: 0, duration: 0.12, wave: "square", gain: 0.2 }];
    case "spawn":
      return [{ freq: 900, start: 0, duration: 0.08, wave: "sine", gain: 0.06, slideTo: 500 }];
    case "cardOpen":
      return arpeggio([7, 12], 0.05, 0.14, "sine", 0.18);
    case "floorUp":
      return [{ freq: 110, start: 0, duration: 0.25, wave: "triangle", gain: 0.4, slideTo: 55 }];
    case "stageClear":
      return arpeggio([3, 7, 10, 15, 19, 22], 0.09, 0.3, "square", 0.25);
    case "gameOver":
      return arpeggio([3, -2, -5, -9], 0.18, 0.35, "sawtooth", 0.22);
    default:
      return [];
  }
}
