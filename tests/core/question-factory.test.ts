import { describe, expect, it } from "vitest";
import {
  buildClassifyQuestion,
  buildQuestions,
  buildRelationQuestion,
  checkRelationFeasibility,
} from "../../src/core/question-factory";
import { createRng } from "../../src/core/rng";
import type { Question, QuestionIssue } from "../../src/core/types";
import { CATEGORIES, TEMPLATES, makeTerm, makeTerms } from "../helpers";

function asQuestion(value: Question | QuestionIssue): Question {
  if (!("choices" in value)) throw new Error(`문제가 아니라 issue: ${value.reason}`);
  return value;
}

describe("분류 문제", () => {
  it("정답 칸은 용어의 소속 위치이고 보기는 분류 라벨 순서 그대로다", () => {
    const question = asQuestion(buildClassifyQuestion(makeTerm("a", { category: "maintenance" }), CATEGORIES, TEMPLATES));
    expect(question.choices).toEqual(["생산", "품질", "설비보전", "재고"]);
    expect(question.answerIndex).toBe(2);
    expect(question.prompt).toBe("이름-a");
  });

  it("팩에 없는 분류면 issue를 돌려준다", () => {
    const result = buildClassifyQuestion(makeTerm("a", { category: "unknown" }), CATEGORIES, TEMPLATES);
    expect("reason" in result).toBe(true);
  });
});

describe("관계 문제", () => {
  it("Input 문제의 오답 보기에는 이 용어의 실제 Input·Output이 절대 섞이지 않는다", () => {
    const target = makeTerm("target", { inputs: ["공통A", "공통B"], output: "결과T" });
    // 다른 용어들도 같은 값(공통A·결과T)을 갖고 있어 후보 풀에 들어올 수 있는 상황
    const others = [
      makeTerm("o1", { inputs: ["공통A", "x1"], output: "결과T" }),
      makeTerm("o2", { inputs: ["공통B", "x2"], output: "y2" }),
      makeTerm("o3", { inputs: ["x3"], output: "y3" }),
      makeTerm("o4", { inputs: ["x4"], output: "y4" }),
    ];
    const all = [target, ...others];
    for (let seed = 1; seed <= 50; seed++) {
      const question = asQuestion(buildRelationQuestion(target, all, "input", TEMPLATES, createRng(seed)));
      const answer = question.choices[question.answerIndex];
      expect(target.inputs).toContain(answer);
      const distractors = question.choices.filter((_, index) => index !== question.answerIndex);
      for (const value of distractors) {
        expect(target.inputs).not.toContain(value);
        expect(value).not.toBe(target.output);
      }
      expect(new Set(question.choices).size).toBe(4);
    }
  });

  it("Output 문제는 정답이 output이고 오답은 다른 용어의 output이다", () => {
    const terms = makeTerms(5);
    const target = terms[0]!;
    const question = asQuestion(buildRelationQuestion(target, terms, "output", TEMPLATES, createRng(7)));
    expect(question.choices[question.answerIndex]).toBe(target.output);
    expect(question.prompt).toBe(`${target.name}의 Output은?`);
    const otherOutputs = terms.slice(1).map((term) => term.output);
    question.choices
      .filter((_, index) => index !== question.answerIndex)
      .forEach((value) => expect(otherOutputs).toContain(value));
  });

  it("오답 후보가 3개 미만이면 issue를 돌려준다", () => {
    const terms = makeTerms(3);
    const result = buildRelationQuestion(terms[0]!, terms, "output", TEMPLATES, createRng(1));
    expect("reason" in result && result.reason).toContain("후보 부족");
  });

  it("Input이 비어 있으면 issue를 돌려준다", () => {
    const term = makeTerm("empty", { inputs: [] });
    const result = buildRelationQuestion(term, [term, ...makeTerms(5)], "input", TEMPLATES, createRng(1));
    expect("reason" in result && result.reason).toBe("정답 후보가 없음");
  });
});

describe("buildQuestions", () => {
  it("용어 1개당 분류 1문제 + 관계 1문제를 만든다", () => {
    const { questions, issues } = buildQuestions(makeTerms(6), CATEGORIES, TEMPLATES, createRng(3));
    expect(issues).toEqual([]);
    expect(questions).toHaveLength(12);
    expect(questions.filter((question) => question.kind === "classify")).toHaveLength(6);
  });

  it("한쪽 관계 문제가 불가능하면 반대쪽으로 대체한다", () => {
    // Input이 비어 있어 Input 문제는 불가 → Output 문제로 대체
    const terms = [makeTerm("noInput", { inputs: [] }), ...makeTerms(5)];
    for (let seed = 1; seed <= 20; seed++) {
      const { questions } = buildQuestions(terms, CATEGORIES, TEMPLATES, createRng(seed));
      const relation = questions.find((question) => question.cardId === "noInput" && question.kind !== "classify");
      expect(relation?.kind).toBe("output");
    }
  });

  it("양쪽 다 불가능하면 용어마다 issue 2건(Input·Output)을 남기고 관계 문제를 건너뛴다", () => {
    const terms = makeTerms(2);
    const { questions, issues } = buildQuestions(terms, CATEGORIES, TEMPLATES, createRng(1));
    expect(questions.every((question) => question.kind === "classify")).toBe(true);
    expect(issues).toHaveLength(4);
  });

  it("분류가 잘못된 용어는 분류 issue를 남긴다", () => {
    const terms = [makeTerm("bad", { category: "unknown" }), ...makeTerms(5)];
    const { issues } = buildQuestions(terms, CATEGORIES, TEMPLATES, createRng(1));
    expect(issues).toContainEqual(expect.objectContaining({ cardId: "bad", kind: "classify" }));
  });
});

describe("checkRelationFeasibility", () => {
  it("후보가 충분하면 issue가 없다", () => {
    expect(checkRelationFeasibility(makeTerms(5))).toEqual([]);
  });

  it("Input이 비었거나 후보가 부족하면 알려준다", () => {
    const issues = checkRelationFeasibility([makeTerm("x", { inputs: [] }), makeTerm("y")]);
    expect(issues).toContainEqual(expect.objectContaining({ cardId: "x", kind: "input", reason: "Input이 비어 있음" }));
    expect(issues.some((issue) => issue.reason.includes("후보 부족"))).toBe(true);
  });
});
