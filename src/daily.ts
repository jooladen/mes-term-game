import type { StoragePort } from "./platform/storage";

// 오늘의 칸 + 🔥 연속 출석 (Design fun-pack 1장). 날짜로 칸을 고르는 순수 함수 + 저장하는 작은 클래스

export type DailyState = { last: string | null; streak: number; best: number };
export type DailyView = { nodeId: string; doneToday: boolean; streak: number };
/** 지도 화면용 — 칸 이름까지 */
export type MapDailyView = DailyView & { label: string };

const DAY_MS = 86_400_000;
const KEY = (packId: string): string => `mtg.daily.${packId}`;

/** 내 기기 날짜 "YYYY-MM-DD" (자정 기준) */
export function dateKey(ms: number): string {
  const date = new Date(ms);
  const pad = (value: number): string => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 날짜 글자로 정해지는 칸 — 같은 날엔 늘 같은 칸, 날이 바뀌면 다른 칸 (간단한 글자 해시) */
export function dailyPick(ids: readonly string[], today: string): string | undefined {
  if (ids.length === 0) return undefined;
  const hash = [...today].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 1_000_003, 7);
  return ids[hash % ids.length];
}

/** 오늘의 칸을 깼을 때 — 오늘 이미 했으면 그대로, 어제 했으면 +1, 아니면 1부터 */
export function nextDaily(state: DailyState, today: string, yesterday: string): DailyState {
  if (state.last === today) return state;
  const streak = state.last === yesterday ? state.streak + 1 : 1;
  return { last: today, streak, best: Math.max(state.best, streak) };
}

/** 지금 보이는 연속 — 어제나 오늘 했으면 이어짐, 아니면 끊김(0) */
export function liveStreak(state: DailyState, today: string, yesterday: string): number {
  return state.last === today || state.last === yesterday ? state.streak : 0;
}

export function parseDaily(raw: string | null): DailyState {
  try {
    const data = JSON.parse(raw ?? "null") as Partial<DailyState> | null;
    if (!data || typeof data !== "object") return { last: null, streak: 0, best: 0 };
    return { last: typeof data.last === "string" ? data.last : null, streak: Number(data.streak) || 0, best: Number(data.best) || 0 };
  } catch {
    return { last: null, streak: 0, best: 0 };
  }
}

/** 팩별 저장 + 화면용 값 */
export class DailyTracker {
  private state: DailyState;

  constructor(private readonly packId: string, private readonly storage: StoragePort, private readonly now: () => number) {
    this.state = parseDaily(storage.get(KEY(packId)));
  }

  private days(): { today: string; yesterday: string } {
    const ms = this.now();
    return { today: dateKey(ms), yesterday: dateKey(ms - DAY_MS) };
  }

  get best(): number {
    return this.state.best;
  }

  /** 지도 화면용 — labelOf로 칸 이름까지 붙인다 */
  view(candidateIds: readonly string[], labelOf: (id: string) => string): MapDailyView | null {
    const { today, yesterday } = this.days();
    const nodeId = dailyPick(candidateIds, today);
    if (!nodeId) return null;
    return { nodeId, label: labelOf(nodeId), doneToday: this.state.last === today, streak: liveStreak(this.state, today, yesterday) };
  }

  /** 칸을 깼을 때 — 오늘의 칸이면 연속 기록 */
  onCleared(nodeId: string, candidateIds: readonly string[]): void {
    const { today, yesterday } = this.days();
    if (dailyPick(candidateIds, today) !== nodeId) return;
    this.state = nextDaily(this.state, today, yesterday);
    this.storage.set(KEY(this.packId), JSON.stringify(this.state));
  }
}
