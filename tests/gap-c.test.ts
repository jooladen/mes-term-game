import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { createGame, landingRow } from "../src/core/game-state";
import { createRng } from "../src/core/rng";
import { MapMode } from "../src/map-mode";
import { PackSession } from "../src/pack-session";
import { STORAGE_KEYS, createMemoryStorage } from "../src/platform/storage";
import { OFFLINE_CACHE } from "../src/platform/pwa";
import { BLOCK_HIT_SLOP, FIELD_HEIGHT, LANE_WIDTH, blockRect, hitTest } from "../src/render/layout";
import { makeQuestion } from "./helpers";
import { realPacks } from "./real-packs";

// Design gap-c — 날짜·터치 판정·오프라인·작은 것 (gap-hunt 묶음 C)

describe("GC-02 날이 바뀌면 지도를 새로 그린다", () => {
  it("저장이 없어도 자정을 넘기면 viewKey가 바뀐다", () => {
    let now = new Date(2026, 11, 6, 23, 59).getTime();
    const mode = MapMode.from(realPacks(), createMemoryStorage(), () => now);
    if (!mode) throw new Error("지도 모드 없음");
    const before = mode.viewKey;
    now += 30 * 60 * 1000;
    expect(mode.viewKey).not.toBe(before);
    const sameDay = mode.viewKey;
    now += 60 * 60 * 1000;
    expect(mode.viewKey).toBe(sameDay);
  });
});

describe("GC-03 답 칸을 누르면 언제나 그 답", () => {
  const state = createGame([makeQuestion("a")], createRng(1));
  // 바닥까지 내려와 착지 직전 — 블록 아래 여유 범위가 답 칸(라벨) 위로 넘어오는 자리
  const landing = { ...state, status: "falling" as const, current: { question: makeQuestion("a"), lane: 1, y: landingRow(state) - 0.05, hinted: false } };

  it("블록 여유 범위가 답 칸까지 내려와 있어도 답 칸을 누르면 그 칸", () => {
    const rect = blockRect(landing);
    if (!rect) throw new Error("블록 없음");
    expect(rect.y + rect.height + BLOCK_HIT_SLOP).toBeGreaterThan(FIELD_HEIGHT);
    expect(hitTest(landing, LANE_WIDTH * 1.5, FIELD_HEIGHT + 2)).toEqual({ kind: "lane", lane: 1 });
  });

  it("낙하 영역 안의 블록(여유 포함)은 지금처럼 카드", () => {
    const rect = blockRect(landing);
    if (!rect) throw new Error("블록 없음");
    expect(hitTest(landing, rect.x + rect.width / 2, rect.y + rect.height / 2)).toEqual({ kind: "card" });
    expect(hitTest(landing, rect.x + rect.width / 2, FIELD_HEIGHT - 1)).toEqual({ kind: "card" });
  });
});

describe("GC-04 오프라인 캐시 이름", () => {
  it("페이지가 담는 캐시와 sw.js의 캐시가 같은 이름", () => {
    const sw = readFileSync(resolve("public", "sw.js"), "utf8");
    expect(sw).toContain(`const CACHE = "${OFFLINE_CACHE}";`);
  });
});

describe("GC-08 최고 점수는 기억해 두고 저장할 때만 새로", () => {
  it("같은 판이면 저장소를 다시 읽지 않고, 기록하면 새 값", () => {
    const storage = createMemoryStorage();
    let reads = 0;
    const counting = { ...storage, get: (key: string) => ((reads += 1), storage.get(key)) };
    const session = new PackSession(realPacks(), counting, { title: "", tagline: "" });
    const key = STORAGE_KEYS.best(session.content.pack.id, session.content.stage);
    session.readBest();
    const after = reads;
    for (let i = 0; i < 100; i += 1) session.readBest();
    expect(reads).toBe(after);
    session.recordResult(500, "A");
    expect(storage.get(key)).toBe("500");
    expect(session.readBest()).toBe(500);
  });
});
