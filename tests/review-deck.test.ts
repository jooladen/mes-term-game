import { readPackFiles } from "./real-packs";
import { describe, expect, it } from "vitest";
import { assemblePacks, packsForLanguage } from "../src/content-loader/registry";
import { createRng } from "../src/core/rng";
import type { NodePromptTemplates } from "../src/core/types";
import { MapMode } from "../src/map-mode";
import { createMemoryStorage } from "../src/platform/storage";
import {
  DAY_MS,
  REVIEW_MAX,
  addMisses,
  applyReview,
  dayStartAfter,
  dueItems,
  emptyReview,
  nextDue,
  parseReview,
  recallRate,
} from "../src/review";

const T0 = Date.UTC(2026, 11, 5, 9);
const TEMPLATES: NodePromptTemplates = { holds: "{label} 쥐는 것", needs: "{label} 필요", giver: "{item} 누가", next: "{label} 다음" };

describe("복습 상자 (review.ts)", () => {
  it("틀린 카드 → 1칸, 내일 0시. 같은 카드가 또 틀리면 1칸으로 되돌림", () => {
    const deck = addMisses(emptyReview(), ["a", "b", "a"], T0);
    expect(deck.items).toEqual([
      { cardId: "a", box: 1, due: dayStartAfter(T0, 1) },
      { cardId: "b", box: 1, due: dayStartAfter(T0, 1) },
    ]);
    const promoted = { ...deck, items: deck.items.map((item) => (item.cardId === "a" ? { ...item, box: 2 as const, due: T0 + 9 * DAY_MS } : item)) };
    expect(addMisses(promoted, ["a"], T0 + DAY_MS).items.find((item) => item.cardId === "a")).toEqual({ cardId: "a", box: 1, due: dayStartAfter(T0 + DAY_MS, 1) });
  });

  // Design gap-c 1장 (GC-01)
  it("\"내일\"은 24시간 뒤가 아니라 내일 0시 — 밤 10시에 틀려도 다음 날 아침에 나온다", () => {
    const night = new Date(2026, 11, 5, 22, 0).getTime();
    const nextMorning = new Date(2026, 11, 6, 8, 0).getTime();
    const deck = addMisses(emptyReview(), ["a"], night);
    expect(deck.items[0]?.due).toBe(new Date(2026, 11, 6).getTime());
    expect(dueItems(deck, nextMorning).map((item) => item.cardId)).toEqual(["a"]);
    expect(nextDue(deck, night)).toEqual({ days: 1, count: 1 });
    expect(dayStartAfter(new Date(2026, 11, 31, 23, 59).getTime(), 1)).toBe(new Date(2027, 0, 1).getTime());
  });

  it("오늘 카드는 날짜가 된 것만, 오래 기다린 것부터", () => {
    const deck = addMisses(addMisses(emptyReview(), ["old"], T0), ["new"], T0 + DAY_MS);
    expect(dueItems(deck, T0)).toEqual([]);
    expect(dueItems(deck, T0 + DAY_MS).map((item) => item.cardId)).toEqual(["old"]);
    expect(dueItems(deck, T0 + 2 * DAY_MS).map((item) => item.cardId)).toEqual(["old", "new"]);
  });

  it("맞힘: 1칸 → 2칸(3일 뒤) → 졸업 / 틀림: 1칸(1일 뒤) / 답 못 함: 그대로", () => {
    let deck = addMisses(emptyReview(), ["a", "b", "c"], T0);
    const day1 = T0 + DAY_MS;
    deck = applyReview(deck, { asked: ["a", "b", "c"], failed: ["b"], passed: ["a"] }, day1);
    expect(deck.items).toEqual([
      { cardId: "a", box: 2, due: dayStartAfter(day1, 3) },
      { cardId: "b", box: 1, due: dayStartAfter(day1, 1) },
      { cardId: "c", box: 1, due: dayStartAfter(T0, 1) },
    ]);
    deck = applyReview(deck, { asked: ["a"], failed: [], passed: ["a"] }, day1 + 3 * DAY_MS);
    expect(deck.items.map((item) => item.cardId)).toEqual(["b", "c"]);
  });

  it("3일 뒤 재시험 정답률 = 2칸 카드를 복습한 수 중 맞힌 비율 (처음 Plan 성공 지표)", () => {
    let deck = applyReview(addMisses(emptyReview(), ["a", "b"], T0), { asked: ["a", "b"], failed: [], passed: ["a", "b"] }, T0 + DAY_MS);
    expect(recallRate(deck)).toBeNull();
    deck = applyReview(deck, { asked: ["a", "b"], failed: ["b"], passed: ["a"] }, T0 + 4 * DAY_MS);
    expect(deck.recall).toEqual({ asked: 2, correct: 1 });
    expect(recallRate(deck)).toBe(50);
  });

  it("다음 복습 안내: 남은 날(올림)과 그날 장수, 상자가 비면 null", () => {
    expect(nextDue(emptyReview(), T0)).toBeNull();
    const deck = addMisses(emptyReview(), ["a", "b"], T0);
    expect(nextDue(deck, T0)).toEqual({ days: 1, count: 2 });
    expect(nextDue(deck, T0 + DAY_MS)).toBeNull();
  });

  it("깨진 저장값은 빈 상자", () => {
    expect(parseReview("{깨짐")).toEqual(emptyReview());
    expect(parseReview('{"items":[{"cardId":"a","box":1,"due":5},{"cardId":"x","box":9,"due":1}]}')).toEqual({ items: [{ cardId: "a", box: 1, due: 5 }], recall: { asked: 0, correct: 0 } });
  });
});


function korean() {
  const result = assemblePacks(readPackFiles("pack.json"), readPackFiles("terms.json"), readPackFiles("questions.json"), readPackFiles("map.json"));
  if (!result.ok) throw new Error(result.errors.join("\n"));
  return packsForLanguage(result.packs, "ko");
}

describe("복습 판 (MapMode + ReviewMode)", () => {
  function setup() {
    let now = T0;
    const storage = createMemoryStorage();
    const mode = MapMode.from(korean(), storage, () => now);
    if (!mode) throw new Error("지도 모드 없음");
    return { mode, storage, advance: (days: number) => (now += days * DAY_MS) };
  }

  it("지도 칸에서 틀린 카드 → 다음 날 지도에 '오늘 복습'", () => {
    const { mode, storage, advance } = setup();
    mode.afterRound({ kind: "node", id: "btn-s0" }, "dev-core", ["btn-s0", "s0-create"]);
    expect(mode.mapView("T").reviewDue).toBe(0);
    expect(mode.mapView("T").reviewNext).toEqual({ days: 1, count: 2 });
    advance(1);
    expect(mode.mapView("T").reviewDue).toBe(2);
    expect(storage.get("mtg.review.dev-core")).toContain("s0-create");
  });

  it("연습장: 지도 팩과 같은 팩만 복습 상자에 (MES 기본은 아님)", () => {
    const { mode } = setup();
    mode.afterRound({ kind: "stage" }, "mes-basic", ["work-order"]);
    expect(mode.review.snapshot.items).toEqual([]);
    mode.afterRound({ kind: "stage" }, "dev-core", ["work-order", "aufnr"]);
    expect(mode.review.snapshot.items.map((item) => item.cardId)).toEqual(["work-order", "aufnr"]);
  });

  it("복습 판: 카드 종류별로 문제 1개씩, 최대 6장", () => {
    const { mode, advance } = setup();
    const cards = ["btn-issue", "s3-issue", "work-order", "btn-check", "light-start", "if-flag", "bat"];
    mode.afterRound({ kind: "node", id: "btn-issue" }, "dev-core", cards);
    advance(1);
    const questions = mode.buildRound({ kind: "review" }, TEMPLATES, createRng(1));
    expect(questions).toHaveLength(REVIEW_MAX);
    expect(questions.map((question) => question.cardId)).toEqual(cards.slice(0, REVIEW_MAX));
    expect(questions[0]?.kind).toMatch(/holds|needs|giver|next/);
    expect(questions[1]?.kind).toBe("authored");
    expect(questions[2]?.kind).toMatch(/classify|input|output/);
    expect(mode.roundTitle({ kind: "review" })).toBe("🔁 복습");
  });

  it("복습 판 결과: 힌트 없이 맞힌 카드는 3일 뒤, 틀린 카드는 내일, 결과 문장", () => {
    const { mode, advance } = setup();
    mode.afterRound({ kind: "node", id: "btn-s0" }, "dev-core", ["btn-s0", "s0-create"]);
    advance(1);
    mode.buildRound({ kind: "review" }, TEMPLATES, createRng(2));
    mode.collectFrom({ kind: "review" }, "dev-core", "btn-s0");
    mode.collectFrom({ kind: "review" }, "dev-core", "s0-create");
    mode.afterRound({ kind: "review" }, "dev-core", ["s0-create"]);
    const items = Object.fromEntries(mode.review.snapshot.items.map((item) => [item.cardId, item.box]));
    expect(items).toEqual({ "btn-s0": 2, "s0-create": 1 });
    expect(mode.resultNote({ kind: "review" }, 0.5, true)).toBe("🔁 맞힘 1장 → 다음 간격 · 다시 1장 → 내일");
    expect(mode.record({ kind: "review" }, 1, true)).toBe(false);
  });

  it("도감 위 '3일 뒤 재시험 정답률' — 3일 간격 복습 전에는 없음, 후에는 % 표시", () => {
    const { mode, advance } = setup();
    expect(mode.recallLabel()).toBeNull();
    mode.afterRound({ kind: "node", id: "btn-s0" }, "dev-core", ["btn-s0"]);
    advance(1);
    mode.buildRound({ kind: "review" }, TEMPLATES, createRng(3));
    mode.collectFrom({ kind: "review" }, "dev-core", "btn-s0");
    mode.afterRound({ kind: "review" }, "dev-core", []);
    expect(mode.recallLabel()).toBeNull();
    advance(3);
    mode.buildRound({ kind: "review" }, TEMPLATES, createRng(4));
    mode.collectFrom({ kind: "review" }, "dev-core", "btn-s0");
    mode.afterRound({ kind: "review" }, "dev-core", []);
    expect(mode.recallLabel()).toBe("🎯 3일 뒤 재시험 정답률 100% (1장)");
    expect(mode.review.snapshot.items).toEqual([]);
  });
});
