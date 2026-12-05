import { LANE_COUNT } from "./constants";
import { pickDistinct, shuffle } from "./rng";
import type {
  Category,
  PromptTemplates,
  Question,
  QuestionIssue,
  Rng,
  Term,
} from "./types";

const DISTRACTOR_COUNT = LANE_COUNT - 1;

export type BuildResult = {
  questions: Question[];
  issues: QuestionIssue[];
};

function fillPrompt(template: string, term: Term): string {
  return template.replaceAll("{name}", term.name);
}

/** 이 용어의 실제 정답이 될 수 있는 값 — 오답 보기에서 반드시 제외 */
function ownValues(term: Term): Set<string> {
  return new Set([...(term.inputs ?? []), ...(term.output ? [term.output] : [])]);
}

function distractorPool(term: Term, allTerms: readonly Term[], kind: "input" | "output"): string[] {
  const excluded = ownValues(term);
  const pool = new Set<string>();
  for (const other of allTerms) {
    if (other.id === term.id) continue;
    if (other.output) pool.add(other.output);
    if (kind === "input") other.inputs?.forEach((value) => pool.add(value));
  }
  return [...pool].filter((value) => !excluded.has(value));
}

/** Input·Output 중 데이터가 있는 쪽만 관계 문제 대상 (Design dev-core-pack 3장) */
function relationKinds(term: Term): ("input" | "output")[] {
  return [...(term.inputs ? (["input"] as const) : []), ...(term.output ? (["output"] as const) : [])];
}

export function buildClassifyQuestion(
  term: Term,
  categories: readonly Category[],
  templates: PromptTemplates,
): Question | QuestionIssue {
  const answerIndex = categories.findIndex((category) => category.id === term.category);
  if (answerIndex < 0) {
    return { cardId: term.id, kind: "classify", reason: `알 수 없는 분류: ${term.category}` };
  }
  return {
    id: `${term.id}:classify`,
    kind: "classify",
    cardId: term.id,
    prompt: fillPrompt(templates.classify, term),
    choices: categories.map((category) => category.label),
    answerIndex,
  };
}

export function buildRelationQuestion(
  term: Term,
  allTerms: readonly Term[],
  kind: "input" | "output",
  templates: PromptTemplates,
  rng: Rng,
): Question | QuestionIssue {
  const candidates = kind === "input" ? (term.inputs ?? []) : term.output ? [term.output] : [];
  const answer = pickDistinct(candidates, 1, rng)[0];
  if (answer === undefined) {
    return { cardId: term.id, kind, reason: "정답 후보가 없음" };
  }
  const pool = distractorPool(term, allTerms, kind);
  if (pool.length < DISTRACTOR_COUNT) {
    return { cardId: term.id, kind, reason: `오답 보기 후보 부족 (${pool.length}개)` };
  }
  const choices = shuffle([answer, ...pickDistinct(pool, DISTRACTOR_COUNT, rng)], rng);
  return {
    id: `${term.id}:${kind}`,
    kind,
    cardId: term.id,
    prompt: fillPrompt(templates[kind], term),
    choices,
    answerIndex: choices.indexOf(answer),
  };
}

function isQuestion(value: Question | QuestionIssue): value is Question {
  return "choices" in value;
}

/** 용어 1개당 분류 1문제 + 관계 1문제 (Input/Output 중 난수, 불가하면 반대쪽) */
export function buildQuestions(
  terms: readonly Term[],
  categories: readonly Category[],
  templates: PromptTemplates,
  rng: Rng,
): BuildResult {
  const questions: Question[] = [];
  const issues: QuestionIssue[] = [];

  for (const term of terms) {
    const classify = buildClassifyQuestion(term, categories, templates);
    if (isQuestion(classify)) questions.push(classify);
    else issues.push(classify);

    // 난수로 순서를 정해 하나를 시도하고, 안 되면 다른 쪽. Input·Output이 없는 용어는 관계 문제 없음
    const kinds = relationKinds(term);
    const ordered = kinds.length === 2 && rng() >= 0.5 ? [...kinds].reverse() : kinds;
    const failures: QuestionIssue[] = [];
    for (const kind of ordered) {
      const relation = buildRelationQuestion(term, terms, kind, templates, rng);
      if (isQuestion(relation)) {
        questions.push(relation);
        failures.length = 0;
        break;
      }
      failures.push(relation);
    }
    issues.push(...failures);
  }

  return { questions, issues };
}

/** 모든 용어가 Input·Output 문제를 둘 다 만들 수 있는지 검사 (validate:content 용) */
export function checkRelationFeasibility(terms: readonly Term[]): QuestionIssue[] {
  const issues: QuestionIssue[] = [];
  for (const term of terms) {
    for (const kind of relationKinds(term)) {
      if (kind === "input" && (term.inputs ?? []).length === 0) {
        issues.push({ cardId: term.id, kind, reason: "Input이 비어 있음" });
        continue;
      }
      const poolSize = distractorPool(term, terms, kind).length;
      if (poolSize < DISTRACTOR_COUNT) {
        issues.push({ cardId: term.id, kind, reason: `오답 보기 후보 부족 (${poolSize}개)` });
      }
    }
  }
  return issues;
}
