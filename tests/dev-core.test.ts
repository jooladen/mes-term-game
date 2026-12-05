import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { authoredForStage, buildAuthoredQuestion, buildAuthoredQuestions } from "../src/core/authored";
import { isBetterGrade, parseGrade } from "../src/core/grade";
import { classicFall } from "../src/core/modes/classic-fall";
import { buildQuestions, checkRelationFeasibility } from "../src/core/question-factory";
import { createRng } from "../src/core/rng";
import type { AuthoredQuestion, Pack } from "../src/core/types";
import { loadPack } from "../src/content-loader/load-pack";
import { assemblePacks, packDirOf, packsForLanguage } from "../src/content-loader/registry";
import { buildPlayContent, cardLabel, initialSelection, movePack, selectStage } from "../src/play-content";
import { CATEGORIES, TEMPLATES, makeTerm, makeTerms } from "./helpers";

const PACKS_DIR = resolve("content", "packs");
const readPackFiles = (file: string): Record<string, unknown> =>
  Object.fromEntries(
    readdirSync(PACKS_DIR).flatMap((dir) => {
      try {
        return [[`/content/packs/${dir}/${file}`, JSON.parse(readFileSync(resolve(PACKS_DIR, dir, file), "utf8"))]];
      } catch {
        return [];
      }
    }),
  );

const pack: Pack = { id: "p", title: "팩", version: "1", categories: CATEGORIES, stages: [{ stage: 1, title: "1판" }, { stage: 2, title: "2판" }] };
const question = (overrides: Partial<AuthoredQuestion> = {}): AuthoredQuestion => ({
  id: "q1",
  stage: 1,
  prompt: "S5 실적 → 테이블?",
  answer: "OPER_RESULT",
  distractors: ["FG_RECEIPT", "LOT_INPUT", "MAT_ISSUE"],
  explain: "S5 실적은 OPER_RESULT에 쌓입니다.",
  source: "필수1",
  ...overrides,
});

describe("직접 쓴 문제 → 게임 문제", () => {
  it("보기 4개 안에 정답이 있고, 정답 위치가 맞고, 시스템 표시가 전달된다", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const built = buildAuthoredQuestion(question({ system: "MES", toErp: true, flow: "send" }), createRng(seed));
      expect(built.choices).toHaveLength(4);
      expect(built.choices[built.answerIndex]).toBe("OPER_RESULT");
      expect(built).toMatchObject({ kind: "authored", cardId: "q1", system: "MES", toErp: true, flow: "send" });
    }
  });

  it("판별로 고르고, 여러 개를 한 번에 만든다", () => {
    const items = [question(), question({ id: "q2", stage: 2 })];
    expect(authoredForStage(items, 2).map((item) => item.id)).toEqual(["q2"]);
    expect(buildAuthoredQuestions(items, createRng(1))).toHaveLength(2);
  });

  it("A 모드는 용어 자동 문제 + 직접 쓴 문제를 합친다", () => {
    const { questions } = classicFall.buildRound({
      terms: makeTerms(5),
      authored: [question()],
      categories: CATEGORIES,
      templates: TEMPLATES,
      rng: createRng(2),
    });
    expect(questions).toHaveLength(11);
    expect(questions.filter((item) => item.kind === "authored")).toHaveLength(1);
  });
});

describe("문제지 검증", () => {
  const load = (items: unknown[]) => loadPack(pack, [], items);
  const errorsOf = (items: unknown[]): string => {
    const result = load(items);
    return result.ok ? "" : result.errors.join("\n");
  };

  it("정상 문제지는 통과하고 questions.json이 없으면 빈 목록", () => {
    expect(load([question()]).ok).toBe(true);
    const noQuestions = loadPack(pack, []);
    expect(noQuestions.ok && noQuestions.questions).toEqual([]);
  });

  it("해설에 정답이 없으면 오류 — 카드에 정답 원칙", () => {
    expect(errorsOf([question({ explain: "실적 테이블에 쌓입니다." })])).toContain("[q1] explain: 해설에 정답");
  });

  it("오답 중복, 정답이 오답에, 없는 판, id 중복, 오답 개수", () => {
    expect(errorsOf([question({ distractors: ["A", "A", "B"] })])).toContain("오답끼리 중복");
    expect(errorsOf([question({ distractors: ["OPER_RESULT", "A", "B"] })])).toContain("정답이 오답에 들어 있음");
    expect(errorsOf([question({ stage: 9 })])).toContain("[q1] stage");
    expect(errorsOf([question(), question()])).toContain("중복된 id");
    expect(errorsOf([question({ distractors: ["A", "B"] })])).toContain("[q1] distractors");
    expect(errorsOf([{ ...question(), system: "SAP" }])).toContain("[q1] system");
  });

  it("용어 id와 문제 id가 겹쳐도 오류", () => {
    const result = loadPack(pack, [makeTerm("q1")], [question()]);
    expect(!result.ok && result.errors.join()).toContain("중복된 id");
  });
});

describe("Input·Output이 없는 용어 (4판 개발자 용어 방식)", () => {
  const bare = makeTerm("bare", { output: undefined, inputs: undefined });

  it("관계 문제 없이 분류 문제만, 경고도 없음", () => {
    const { questions, issues } = buildQuestions([bare, ...makeTerms(4)], CATEGORIES, TEMPLATES, createRng(1));
    expect(questions.filter((item) => item.cardId === "bare").map((item) => item.kind)).toEqual(["classify"]);
    expect(issues).toEqual([]);
    expect(checkRelationFeasibility([bare])).toEqual([]);
  });

  it("검증 통과 (Output = 이름 규칙은 Output이 있을 때만)", () => {
    expect(loadPack(pack, [bare]).ok).toBe(true);
  });

  it("Output만 있는 용어는 Output 문제만 시도", () => {
    const outputOnly = makeTerm("o", { inputs: undefined });
    const { questions } = buildQuestions([outputOnly, ...makeTerms(4)], CATEGORIES, TEMPLATES, createRng(3));
    expect(questions.find((item) => item.cardId === "o" && item.kind !== "classify")?.kind).toBe("output");
  });
});

describe("빌드에 묶이는 팩 (loadBundledPacks)", () => {
  it("Vite glob으로 실제 팩 4개(한국어 2 + 영어 2)를 읽는다 — 옵션을 변수로 빼면 여기서 실패해야 함", async () => {
    const { loadBundledPacks } = await import("../src/content-loader/bundled-packs");
    const result = loadBundledPacks();
    if (!result.ok) throw new Error(result.errors.join("\n"));
    expect(result.packs.map((loaded) => loaded.pack.id)).toEqual(["dev-core", "dev-core-en", "mes-basic", "mes-basic-en"]);
  });
});

describe("팩 묶음 (registry)", () => {
  it("경로에서 팩 폴더 이름을 뽑는다", () => {
    expect(packDirOf("/content/packs/dev-core/pack.json")).toBe("dev-core");
  });

  it("실제 팩 4개를 이름순으로 읽고, 한국어로 고르면 2개 — 개발자 필수 팩에 문제지가 있다", () => {
    const result = assemblePacks(readPackFiles("pack.json"), readPackFiles("terms.json"), readPackFiles("questions.json"));
    if (!result.ok) throw new Error(result.errors.join("\n"));
    expect(result.packs.map((loaded) => loaded.pack.id)).toEqual(["dev-core", "dev-core-en", "mes-basic", "mes-basic-en"]);
    const korean = packsForLanguage(result.packs, "ko");
    expect(korean.map((loaded) => loaded.pack.id)).toEqual(["dev-core", "mes-basic"]);
    expect(korean[0]!.questions.length).toBeGreaterThan(0);
    expect(korean[1]!.questions).toEqual([]);
  });

  it("한 팩이라도 틀리면 팩 폴더 이름을 붙여 오류, 팩이 없으면 오류", () => {
    const bad = assemblePacks({ "/content/packs/x/pack.json": { id: "x" } }, {}, {});
    expect(!bad.ok && bad.errors[0]).toMatch(/^\(x\) /);
    expect(assemblePacks({}, {}, {})).toEqual({ ok: false, errors: ["(packs) 팩이 하나도 없음"] });
  });
});

describe("실제 콘텐츠: 개발자 필수 (dev-core)", () => {
  const result = assemblePacks(readPackFiles("pack.json"), readPackFiles("terms.json"), readPackFiles("questions.json"));
  if (!result.ok) throw new Error(result.errors.join("\n"));
  const dev = result.packs.find((loaded) => loaded.pack.id === "dev-core")!;

  it("1~4판 모두 문제가 있다 (1~3판 직접 쓴 문제, 4판 용어)", () => {
    for (const stage of [1, 2, 3]) expect(authoredForStage(dev.questions, stage).length).toBeGreaterThan(0);
    expect(dev.terms.every((term) => term.stage === 4)).toBe(true);
  });

  it("모든 직접 쓴 문제의 정답이 해설 카드에 있다", () => {
    expect(dev.questions.filter((item) => !item.explain.includes(item.answer)).map((item) => item.id)).toEqual([]);
  });

  it("ERP 표기 원칙: 블록 문구·보기에 'SAP'를 쓰지 않는다 (테이블 실명 MOCK_SAP_ORDER는 예외)", () => {
    const visible = dev.questions.flatMap((item) => [item.prompt, item.answer, ...item.distractors]);
    expect(visible.filter((text) => /SAP/.test(text) && !text.includes("MOCK_SAP_ORDER"))).toEqual([]);
  });

  it("★(ERP로 보냄)는 송신 대상에만 — MAT_ISSUE·OPER_RESULT·FG_RECEIPT 문제에 있다", () => {
    const starred = dev.questions.filter((item) => item.toErp).map((item) => item.id);
    expect(starred).toEqual(expect.arrayContaining(["s3-issue", "s5-result", "s7-receipt"]));
    expect(starred).not.toContain("s2-confirm");
  });
});

describe("팩·판 선택", () => {
  const result = assemblePacks(readPackFiles("pack.json"), readPackFiles("terms.json"), readPackFiles("questions.json"));
  if (!result.ok) throw new Error(result.errors.join("\n"));
  // 게임은 고른 언어의 팩만 쓴다 (main.ts) — 한국어 기준으로 검사
  const packs = packsForLanguage(result.packs, "ko");
  const none = (): number | null => null;

  it("저장된 팩·판으로 시작, 없거나 사라졌으면 첫 번째", () => {
    expect(initialSelection(packs, "mes-basic", () => 1)).toEqual({ packIndex: 1, stage: 1 });
    expect(initialSelection(packs, "dev-core", () => 3)).toEqual({ packIndex: 0, stage: 3 });
    expect(initialSelection(packs, "gone", none)).toEqual({ packIndex: 0, stage: 1 });
    expect(initialSelection(packs, "dev-core", () => 99)).toEqual({ packIndex: 0, stage: 1 });
  });

  it("← → 는 끝에서 반대쪽으로 넘어가고, 판은 그 팩의 마지막 선택", () => {
    expect(movePack({ packIndex: 0, stage: 3 }, packs, -1, none)).toEqual({ packIndex: 1, stage: 1 });
    expect(movePack({ packIndex: 1, stage: 1 }, packs, 1, () => 2)).toEqual({ packIndex: 0, stage: 2 });
  });

  it("없는 판은 고를 수 없다 (모든 판은 처음부터 열림)", () => {
    expect(selectStage({ packIndex: 0, stage: 1 }, packs, 4)).toEqual({ packIndex: 0, stage: 4 });
    expect(selectStage({ packIndex: 1, stage: 1 }, packs, 2)).toEqual({ packIndex: 1, stage: 1 });
  });

  it("플레이 내용: 판별 용어·문제, 카드 목록, 대기 블록 글자", () => {
    const dev = packs[0]!;
    const first = buildPlayContent(dev, 1, { title: "T", tagline: "L" });
    expect(first.terms).toEqual([]);
    expect(first.authored.length).toBeGreaterThan(0);
    expect(first.attractLabels).toContain("OPER_RESULT");
    expect(first.cards.size).toBe(dev.terms.length + dev.questions.length);
    const termCard = first.cards.get("aufnr");
    expect(termCard && cardLabel(termCard)).toBe("AUFNR");
    const questionCard = first.cards.get("s5-result");
    expect(questionCard && cardLabel(questionCard)).toBe("S5 실적 → 테이블?");
  });

  it("판별 최고 등급은 더 좋을 때만 갱신", () => {
    expect(isBetterGrade("A", null)).toBe(true);
    expect(isBetterGrade("S", "A")).toBe(true);
    expect(isBetterGrade("B", "A")).toBe(false);
    expect(parseGrade("S")).toBe("S");
    expect(parseGrade("Z")).toBeNull();
  });
});
