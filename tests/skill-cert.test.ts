import { describe, expect, it } from "vitest";
import { packsForLanguage } from "../src/content-loader/registry";
import { MapMode } from "../src/map-mode";
import { skillStats } from "../src/map-skill";
import { createMemoryStorage } from "../src/platform/storage";
import { realPacks } from "./real-packs";

// Design skill-cert 1장
describe("SC-01 실력 대시보드 숫자", () => {
  const mode = MapMode.from(packsForLanguage(realPacks(), "ko"), createMemoryStorage());
  if (!mode) throw new Error("지도 모드 없음");
  const map = mode.map;
  const ids = new Set(["a", "b", "c"]);

  it("처음엔 모두 0, 버튼·사건 전체 수는 지도에서", () => {
    const stats = skillStats(map, { stars: {}, solved: [], dex: [] }, ids);
    expect(stats.buttons).toEqual({ done: 0, total: map.nodes.length });
    expect(stats.incidents).toEqual({ done: 0, total: map.incidents.length });
    expect(stats.cards).toEqual({ done: 0, total: 3 });
    expect(stats.complete).toBe(false);
  });

  it("별 1개 이상인 칸만 셈, 도감은 있는 카드만, 모든 칸에 별이면 수료", () => {
    const allStars = Object.fromEntries(map.nodes.map((node) => [node.id, 1]));
    const stats = skillStats(map, { stars: { ...allStars, [map.nodes[0]?.id ?? ""]: 3 }, solved: [map.incidents[0]?.id ?? "", "없는사건"], dex: ["a", "없는카드"] }, ids);
    expect(stats.buttons.done).toBe(map.nodes.length);
    expect(stats.stars.done).toBe(map.nodes.length + 2);
    expect(stats.incidents.done).toBe(1);
    expect(stats.cards.done).toBe(1);
    expect(stats.complete).toBe(true);
  });

  it("지도 화면에 같은 숫자가 실린다", () => {
    expect(mode.mapView("T").skill.buttons.total).toBe(map.nodes.length);
  });
});
