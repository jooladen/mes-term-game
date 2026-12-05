import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { loadPack } from "../src/content-loader/load-pack";
import { FIELD_HEIGHT } from "../src/render/layout";
import { createGame } from "../src/core/game-state";
import { createRng } from "../src/core/rng";
import type { Pack } from "../src/core/types";
import { ATTRACT_BLOCK_COUNT, createAttract, updateAttract } from "../src/render/attract";
import { categoryIcons, labelWithIcon, resolveBrand } from "../src/ui/branding";
import { viewKeyFor } from "../src/ui/overlay-views";
import { makeTerm } from "./helpers";

const PACK_DIR = resolve("content", "packs", "mes-basic");
const readJson = (file: string): unknown => JSON.parse(readFileSync(resolve(PACK_DIR, file), "utf8"));

const basePack: Pack = {
  id: "p",
  title: "ERP 용어",
  version: "1",
  categories: [
    { id: "a", label: "회계", icon: "💰" },
    { id: "b", label: "구매" },
    { id: "c", label: "영업", icon: "🤝" },
    { id: "d", label: "인사", icon: "👥" },
  ],
  stages: [{ stage: 1, title: "1판" }],
};
const defaults = { title: "기본 제목", tagline: "기본 소개" };

describe("팩 브랜드 (새 팩 = 새 게임)", () => {
  it("팩에 브랜드가 없으면 기본값, 부제는 팩 제목", () => {
    expect(resolveBrand(basePack, defaults)).toEqual({ title: "기본 제목", subtitle: "ERP 용어", tagline: "기본 소개" });
  });

  it("팩의 브랜드 값이 있으면 그것을 쓴다 — 코드 수정 없이 타이틀이 바뀜", () => {
    const pack: Pack = { ...basePack, brand: { title: "ERP DROP", tagline: "회계부터 인사까지" } };
    expect(resolveBrand(pack, defaults)).toEqual({ title: "ERP DROP", subtitle: "ERP 용어", tagline: "회계부터 인사까지" });
  });

  it("아이콘이 있는 분류만 아이콘 맵에 들어가고, 카드에는 아이콘 + 라벨", () => {
    const icons = categoryIcons(basePack.categories);
    expect(icons.get("회계")).toBe("💰");
    expect(icons.has("구매")).toBe(false);
    expect(labelWithIcon(basePack.categories[0], "x")).toBe("💰 회계");
    expect(labelWithIcon(basePack.categories[1], "x")).toBe("구매");
    expect(labelWithIcon(undefined, "없는분류")).toBe("없는분류");
  });

  it("스키마: brand·icon이 있어도 없어도 통과, 타입이 틀리면 오류", () => {
    const terms = [makeTerm("t", { category: "a" })];
    expect(loadPack(basePack, terms).ok).toBe(true);
    expect(loadPack({ ...basePack, brand: undefined }, terms).ok).toBe(true);
    const bad = loadPack({ ...basePack, brand: { title: 123 } }, terms);
    expect(!bad.ok && bad.errors.some((message) => message.startsWith("[pack] brand.title"))).toBe(true);
  });

  it("실제 팩 mes-basic: 브랜드 제목이 있고 4개 분류 모두 아이콘이 있다", () => {
    const loaded = loadPack(readJson("pack.json"), readJson("terms.json"));
    if (!loaded.ok) throw new Error(loaded.errors.join("\n"));
    expect(loaded.pack.brand?.title).toBeTruthy();
    expect(loaded.pack.categories.every((category) => Boolean(category.icon))).toBe(true);
  });
});

describe("대기 화면 블록 (attract)", () => {
  const labels = ["작업지시", "BOM", "LOT"];

  it("정해진 수만큼 팩 용어로 만든다, 용어가 없으면 빈 목록", () => {
    const blocks = createAttract(labels, createRng(1));
    expect(blocks).toHaveLength(ATTRACT_BLOCK_COUNT);
    blocks.forEach((block) => expect(labels).toContain(block.label));
    expect(createAttract([], createRng(1))).toEqual([]);
  });

  it("시간이 지나면 아래로 내려간다", () => {
    const blocks = [{ lane: 0, y: 10, label: "BOM", speed: 0.03 }];
    expect(updateAttract(blocks, 1000, labels, createRng(1))[0]?.y).toBeCloseTo(40);
  });

  it("화면 아래로 나가면 위쪽 화면 밖에서 새 용어로 다시 시작", () => {
    const blocks = [{ lane: 0, y: FIELD_HEIGHT - 1, label: "BOM", speed: 0.03 }];
    const [next] = updateAttract(blocks, 1000, labels, createRng(2));
    expect(next?.y).toBeLessThan(0);
    expect(labels).toContain(next?.label);
  });
});

describe("오버레이 선택 (viewKeyFor)", () => {
  const idle = createGame([], createRng(1));

  const base = { reviewCardId: null, titleKey: "mes-basic:1", mapKey: "0", dexOpen: false, dexCardId: null };

  it("창이 작으면 무조건 안내, 시작·종료·복습 화면", () => {
    expect(viewKeyFor({ ...base, tooSmall: true, phase: "playing", state: idle })).toBe("tooSmall");
    expect(viewKeyFor({ ...base, tooSmall: false, phase: "ended", state: idle })).toBe("end");
    expect(viewKeyFor({ ...base, tooSmall: false, phase: "ended", reviewCardId: "lot", state: idle })).toBe("review:lot");
  });

  it("타이틀은 고른 팩·판이 바뀌면 열쇠가 바뀌어 다시 그려진다", () => {
    expect(viewKeyFor({ ...base, tooSmall: false, phase: "start", state: idle })).toBe("start:mes-basic:1");
    expect(viewKeyFor({ ...base, titleKey: "dev-core:2", tooSmall: false, phase: "start", state: idle })).toBe("start:dev-core:2");
  });

  it("플레이 중: 낙하면 없음, 카드면 card:카드, 그 외 일시정지면 pause", () => {
    const playing = { ...base, tooSmall: false, phase: "playing" as const };
    expect(viewKeyFor({ ...playing, state: { ...idle, status: "falling" } })).toBe("none");
    const card = { ...idle, status: "paused" as const, pause: { reason: "card" as const, cardId: "bom", resumeTo: "falling" as const } };
    expect(viewKeyFor({ ...playing, state: card })).toBe("card:bom");
    const user = { ...idle, status: "paused" as const, pause: { reason: "user" as const, resumeTo: "falling" as const } };
    expect(viewKeyFor({ ...playing, state: user })).toBe("pause");
  });

  it("공장 지도: 진행 버전이 바뀌면 다시 그리고, 도감·도감 카드가 지도 위에 열린다", () => {
    const map = { ...base, tooSmall: false, phase: "map" as const, state: idle };
    expect(viewKeyFor(map)).toBe("map:0");
    expect(viewKeyFor({ ...map, mapKey: "3" })).toBe("map:3");
    expect(viewKeyFor({ ...map, dexOpen: true })).toBe("dex");
    expect(viewKeyFor({ ...map, dexOpen: true, dexCardId: "btn-issue" })).toBe("dexcard:btn-issue");
  });
});
