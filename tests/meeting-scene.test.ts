import { describe, expect, it } from "vitest";
import { packsForLanguage } from "../src/content-loader/registry";
import { MapMode } from "../src/map-mode";
import { createMemoryStorage } from "../src/platform/storage";
import { realPacks } from "./real-packs";

// Design meeting-scene 1·2장 — 칸을 깨면 결과 화면에 회의 한 장면
describe.each([["ko", "나"], ["en", "Me"]] as const)("MS %s 회의 한 장면", (lang, me) => {
  const mode = MapMode.from(packsForLanguage(realPacks(), lang), createMemoryStorage());
  if (!mode) throw new Error("지도 모드 없음");

  it("모든 칸에 대화가 있고, 마지막은 '나'가 알아듣는 말", () => {
    for (const node of mode.map.nodes) {
      expect(node.meeting?.length ?? 0).toBeGreaterThanOrEqual(2);
      expect(node.meeting?.at(-1)?.who).toBe(me);
    }
  });

  it("칸을 깼을 때만 나온다 — 못 깼거나 사건·복습 판이면 없음", () => {
    expect(mode.meetingFor({ kind: "node", id: "btn-issue" }, true)?.length).toBe(2);
    expect(mode.meetingFor({ kind: "node", id: "btn-issue" }, false)).toBeUndefined();
    expect(mode.meetingFor({ kind: "incident", id: "inc-twice" }, true)).toBeUndefined();
    expect(mode.meetingFor({ kind: "review" }, true)).toBeUndefined();
  });
});
