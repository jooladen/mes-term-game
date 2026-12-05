import { describe, expect, it } from "vitest";
import { packsForLanguage } from "../src/content-loader/registry";
import { MapMode } from "../src/map-mode";
import { createMemoryStorage } from "../src/platform/storage";
import { realPacks } from "./real-packs";

// Design progress-reset 1장 — 별·해결한 사건만 비우고 도감·복습은 남긴다
describe("PR-02 지도 진행 초기화", () => {
  it("별·사건은 처음으로, 도감·복습 상자는 그대로, 저장도 바뀐다", () => {
    const storage = createMemoryStorage();
    const key = "mtg.map.dev-core";
    storage.set(key, JSON.stringify({ stars: { "btn-master": 3, "btn-s0": 2 }, solved: ["inc-recv-missing"], dex: ["s0-create", "btn-s0"] }));
    storage.set("mtg.review.dev-core", JSON.stringify({ items: [{ cardId: "s0-create", box: 1, due: 0 }], recall: { asked: 1, correct: 1 } }));
    const mode = MapMode.from(packsForLanguage(realPacks(), "ko"), storage);
    if (!mode) throw new Error("지도 모드 없음");
    const before = mode.viewKey;
    expect(mode.mapView("T").base[0]?.stars).toBe(3);

    mode.resetProgress();

    const view = mode.mapView("T");
    expect(view.base[0]?.stars).toBe(0);
    expect(view.nodes.every((item) => item.stars === 0)).toBe(true);
    // 처음 상태 — 다음 판은 기준정보부터
    expect(view.targetId).toBe("btn-master");
    // 화면이 다시 그려지도록 열쇠가 바뀐다
    expect(mode.viewKey).not.toBe(before);
    const saved = JSON.parse(storage.get(key) ?? "{}");
    expect(saved).toEqual({ stars: {}, solved: [], dex: ["s0-create", "btn-s0"] });
    // 복습 상자는 손대지 않는다
    expect(storage.get("mtg.review.dev-core")).toContain("s0-create");
  });
});
