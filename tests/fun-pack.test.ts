import { describe, expect, it } from "vitest";
import { packsForLanguage } from "../src/content-loader/registry";
import { DailyTracker, dailyPick, dateKey, liveStreak, nextDaily, parseDaily } from "../src/daily";
import { MapMode } from "../src/map-mode";
import { skillStats } from "../src/map-skill";
import { createMemoryStorage } from "../src/platform/storage";
import { realPacks } from "./real-packs";

// Design fun-pack 1·2장
const DAY = 86_400_000;
const NOON = new Date(2026, 11, 5, 12).getTime();

describe("FP-01 오늘의 칸 · 연속", () => {
  it("같은 날은 같은 칸, 후보가 없으면 없음", () => {
    const ids = ["a", "b", "c", "d"];
    expect(dailyPick(ids, "2026-12-05")).toBe(dailyPick(ids, "2026-12-05"));
    expect(ids).toContain(dailyPick(ids, "2026-12-06"));
    expect(dailyPick([], "2026-12-05")).toBeUndefined();
    expect(dateKey(NOON)).toBe("2026-12-05");
  });

  it("어제 했으면 +1, 오늘 또 하면 그대로, 하루 빠지면 1부터, 최고 기록 유지", () => {
    let state = parseDaily(null);
    state = nextDaily(state, "2026-12-05", "2026-12-04");
    expect(state).toEqual({ last: "2026-12-05", streak: 1, best: 1 });
    state = nextDaily(state, "2026-12-06", "2026-12-05");
    expect(state.streak).toBe(2);
    expect(nextDaily(state, "2026-12-06", "2026-12-05")).toBe(state);
    expect(liveStreak(state, "2026-12-08", "2026-12-07")).toBe(0);
    state = nextDaily(state, "2026-12-08", "2026-12-07");
    expect(state).toEqual({ last: "2026-12-08", streak: 1, best: 2 });
    expect(parseDaily("깨진 값")).toEqual({ last: null, streak: 0, best: 0 });
  });

  it("오늘의 칸을 깨야만 기록, 다른 칸은 무시 — 저장도 된다", () => {
    const storage = createMemoryStorage();
    let now = NOON;
    const tracker = new DailyTracker("p", storage, () => now);
    const ids = ["a", "b", "c"];
    const today = tracker.view(ids, (id) => id.toUpperCase());
    if (!today) throw new Error("오늘의 칸 없음");
    expect(today.label).toBe(today.nodeId.toUpperCase());
    tracker.onCleared(ids.find((id) => id !== today.nodeId) ?? "", ids);
    expect(tracker.view(ids, String)?.doneToday).toBe(false);
    tracker.onCleared(today.nodeId, ids);
    expect(tracker.view(ids, String)).toMatchObject({ doneToday: true, streak: 1 });
    expect(new DailyTracker("p", storage, () => now).best).toBe(1);
    now += DAY * 3;
    expect(tracker.view(ids, String)?.streak).toBe(0);
  });
});

describe("FP-02 업적", () => {
  const mode = MapMode.from(packsForLanguage(realPacks(), "ko"), createMemoryStorage());
  if (!mode) throw new Error("지도 모드 없음");
  const map = mode.map;
  const earnedIds = (stats: ReturnType<typeof skillStats>): string[] => stats.badges.filter((badge) => badge.earned).map((badge) => badge.id);

  it("처음엔 하나도 없고, 10개 목록", () => {
    const stats = skillStats(map, { stars: {}, solved: [], dex: [] }, new Set());
    expect(stats.badges).toHaveLength(10);
    expect(earnedIds(stats)).toEqual([]);
  });

  it("첫 별·첫 ★★★·연속 3일 — 조건대로 켜진다", () => {
    const first = map.nodes[0]?.id ?? "";
    const stats = skillStats(map, { stars: { [first]: 3 }, solved: [], dex: [] }, new Set(), 3);
    expect(earnedIds(stats)).toEqual(["firstStar", "threeStars", "streak3"]);
  });
});
