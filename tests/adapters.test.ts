import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { loadPack, termsForStage } from "../src/content-loader/load-pack";
import { createGame } from "../src/core/game-state";
import { buildQuestions, checkRelationFeasibility } from "../src/core/question-factory";
import { createRng } from "../src/core/rng";
import { keyToAction } from "../src/platform/input";
import { createBrowserStorage, createMemoryStorage } from "../src/platform/storage";
import { BLOCK_HIT_SLOP, CANVAS, FIELD_HEIGHT, LANE_WIDTH, blockRect, hitTest } from "../src/render/layout";
import { TEMPLATES, makeQuestion, makeTerm } from "./helpers";

const PACK_DIR = resolve("content", "packs", "mes-basic");
const readJson = (file: string): unknown => JSON.parse(readFileSync(resolve(PACK_DIR, file), "utf8"));
const validPack = {
  id: "p",
  title: "팩",
  version: "1",
  categories: [
    { id: "production", label: "생산" },
    { id: "quality", label: "품질" },
    { id: "maintenance", label: "설비보전" },
    { id: "inventory", label: "재고" },
  ],
  stages: [{ stage: 1, title: "1판" }],
};

describe("실제 콘텐츠 (mes-basic)", () => {
  it("검증을 통과하고 1판 용어가 30개이며 관계 문제 경고가 0건이다", () => {
    const loaded = loadPack(readJson("pack.json"), readJson("terms.json"));
    if (!loaded.ok) throw new Error(loaded.errors.join("\n"));
    const stageOne = termsForStage(loaded.terms, 1);
    expect(stageOne).toHaveLength(30);
    expect(checkRelationFeasibility(stageOne)).toEqual([]);
  });

  it("모든 문제의 정답이 그 용어의 카드에 반드시 들어 있다 (카드 보고 맞히는 흐름 보장)", () => {
    const loaded = loadPack(readJson("pack.json"), readJson("terms.json"));
    if (!loaded.ok) throw new Error(loaded.errors.join("\n"));
    const { pack, terms } = loaded;
    const termById = new Map(terms.map((term) => [term.id, term]));
    const missing: string[] = [];
    // 관계 문제는 Input/Output을 난수로 고르므로 시드를 바꿔 가며 가능한 문제를 모두 만든다
    for (let seed = 1; seed <= 60; seed++) {
      const { questions } = buildQuestions(terms, pack.categories, TEMPLATES, createRng(seed));
      for (const question of questions) {
        const term = termById.get(question.cardId);
        const answer = question.choices[question.answerIndex];
        if (!term || answer === undefined) throw new Error(`잘못된 문제 ${question.id}`);
        const categoryLabel = pack.categories.find((category) => category.id === term.category)?.label;
        const onCard =
          question.kind === "classify" ? answer === categoryLabel
          : question.kind === "input" ? (term.inputs ?? []).includes(answer)
          : answer === term.output;
        if (!onCard) missing.push(`${question.id} → ${answer}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("Output이 자기 이름인 용어는 없다", () => {
    const loaded = loadPack(readJson("pack.json"), readJson("terms.json"));
    if (!loaded.ok) throw new Error(loaded.errors.join("\n"));
    expect(loaded.terms.filter((term) => term.output === term.name).map((term) => term.name)).toEqual([]);
  });
});

describe("load-pack", () => {
  it("형식 오류는 [항목 id] 필드 형태로 알려준다", () => {
    const result = loadPack(validPack, [{ ...makeTerm("bad-term"), inputs: [] }]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]).toMatch(/^\[bad-term\] inputs: /);
  });

  it("id를 읽을 수 없는 항목은 순번으로 표시한다", () => {
    const result = loadPack(validPack, [{ name: "id 없음" }]);
    expect(!result.ok && result.errors.some((message) => message.startsWith("[#0]"))).toBe(true);
  });

  it("팩 형식 오류는 [pack]으로 표시한다", () => {
    const result = loadPack({ ...validPack, stages: [] }, []);
    expect(!result.ok && result.errors.some((message) => message.startsWith("[pack] stages"))).toBe(true);
  });

  it("교차 검사: 분류 수, 중복 id, 없는 분류, 없는 판", () => {
    const result = loadPack({ ...validPack, categories: validPack.categories.slice(0, 3) }, [
      makeTerm("dup"),
      makeTerm("dup", { category: "nope", stage: 9 }),
    ]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    const text = result.errors.join("\n");
    expect(text).toContain("정확히 4개");
    expect(text).toContain("[dup] id: 중복된 id");
    expect(text).toContain("[dup] category");
    expect(text).toContain("[dup] stage");
  });

  it("Output이 용어 이름과 같으면 오류", () => {
    const result = loadPack(validPack, [makeTerm("self", { name: "생산실적", output: "생산실적" })]);
    expect(!result.ok && result.errors.some((message) => message.startsWith("[self] output: 용어 이름과 같음"))).toBe(true);
  });
});

describe("storage", () => {
  it("localStorage 접근이 예외를 던지면 메모리 저장으로 대체한다", () => {
    const storage = createBrowserStorage(() => {
      throw new Error("blocked");
    });
    storage.set("k", "v");
    expect(storage.get("k")).toBe("v");
  });

  it("정상 백엔드에는 그대로 저장하고, 쓰기 실패 시 메모리로 대체한다", () => {
    const backend = createMemoryStorage();
    let failWrites = false;
    const storage = createBrowserStorage(() => ({
      getItem: (key: string) => backend.get(key),
      setItem: (key: string, value: string) => {
        if (failWrites) throw new Error("quota");
        backend.set(key, value);
      },
    }));
    storage.set("a", "1");
    expect(backend.get("a")).toBe("1");
    failWrites = true;
    storage.set("b", "2");
    expect(backend.get("b")).toBeNull();
  });
});

describe("input", () => {
  it("키를 명령으로 바꾼다", () => {
    expect(keyToAction("3")).toEqual({ command: { type: "choose", lane: 2 } });
    expect(keyToAction("ArrowLeft")).toEqual({ command: { type: "left" } });
    expect(keyToAction(" ")).toEqual({ command: { type: "drop" } });
    expect(keyToAction("c")).toEqual({ command: { type: "openCard" } });
    expect(keyToAction("Enter")).toEqual({ ui: "start" });
    expect(keyToAction("P")).toEqual({ ui: "togglePause" });
    expect(keyToAction("Escape")).toEqual({ ui: "escape" });
    expect(keyToAction("x")).toBeNull();
  });
});

describe("layout.hitTest", () => {
  const state = createGame([makeQuestion("a")], createRng(1));
  const falling = { ...state, status: "falling" as const, current: { question: makeQuestion("a"), lane: 2, y: 5, hinted: false } };

  it("블록 안을 누르면 카드", () => {
    const rect = blockRect(falling);
    if (!rect) throw new Error("블록 없음");
    expect(hitTest(falling, rect.x + rect.width / 2, rect.y + rect.height / 2)).toEqual({ kind: "card" });
  });

  it("블록 가장자리 바깥 여유 범위도 카드로 본다", () => {
    const rect = blockRect(falling);
    if (!rect) throw new Error("블록 없음");
    expect(hitTest(falling, rect.x - BLOCK_HIT_SLOP + 1, rect.y)).toEqual({ kind: "card" });
  });

  it("하단 라벨 영역을 누르면 그 칸", () => {
    expect(hitTest(falling, LANE_WIDTH * 0.5, CANVAS.height - 10)).toEqual({ kind: "lane", lane: 0 });
    expect(hitTest(falling, CANVAS.width, FIELD_HEIGHT + 1)).toEqual({ kind: "lane", lane: 3 });
  });

  it("블록이 아닌 낙하 영역 클릭은 무시한다 (빗나간 카드 클릭이 오답이 되지 않게)", () => {
    expect(hitTest(falling, LANE_WIDTH * 0.5, 10)).toBeNull();
  });

  it("영역 밖은 null, 블록이 없으면 라벨 영역만 판정", () => {
    expect(hitTest(falling, -1, 10)).toBeNull();
    expect(hitTest(state, LANE_WIDTH * 1.5, CANVAS.height - 1)).toEqual({ kind: "lane", lane: 1 });
    expect(blockRect(state)).toBeNull();
  });
});
