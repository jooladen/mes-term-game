import type { Category, PromptTemplates, Question, Term } from "../src/core/types";

export const CATEGORIES: Category[] = [
  { id: "production", label: "생산" },
  { id: "quality", label: "품질" },
  { id: "maintenance", label: "설비보전" },
  { id: "inventory", label: "재고" },
];

export const TEMPLATES: PromptTemplates = {
  classify: "{name}",
  input: "{name}의 Input은?",
  output: "{name}의 Output은?",
};

export function makeTerm(id: string, overrides: Partial<Term> = {}): Term {
  return {
    id,
    name: `이름-${id}`,
    nameEn: `name-${id}`,
    category: "production",
    does: "하는 일",
    output: `out-${id}`,
    inputs: [`in-${id}`],
    owner: "누가",
    aliases: [],
    why: "왜",
    source: "테스트",
    stage: 1,
    ...overrides,
  };
}

/** 오답 보기 후보가 충분한 용어 묶음 */
export function makeTerms(count: number): Term[] {
  return Array.from({ length: count }, (_, index) => makeTerm(`t${index}`));
}

export function makeQuestion(id: string, answerIndex = 0, kind: Question["kind"] = "classify"): Question {
  return {
    id,
    kind,
    termId: `term-${id}`,
    prompt: `문제 ${id}`,
    choices: ["A", "B", "C", "D"],
    answerIndex,
  };
}
