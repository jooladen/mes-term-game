import type * as z from "zod";
import { LANE_COUNT } from "../core/constants";
import type { AuthoredQuestion, MapData, Pack, Term } from "../core/types";
import { checkMap } from "./check-map";
import { mapSchema, packSchema, questionsSchema, termsSchema } from "./schema";

export type LoadedPack = { pack: Pack; terms: Term[]; questions: AuthoredQuestion[]; map: MapData | null };

export type LoadResult = ({ ok: true } & LoadedPack) | { ok: false; errors: string[] };

/** 오류 위치를 "[항목 id] 필드: 메시지" 형태로 바꾼다 (Plan 실패 지도) */
function itemLabel(rawItems: unknown, index: unknown, fallback: string): string {
  if (typeof index !== "number" || !Array.isArray(rawItems)) return fallback;
  const item: unknown = rawItems[index];
  if (item && typeof item === "object" && "id" in item && typeof item.id === "string") return item.id;
  return `#${index}`;
}

function formatIssues(issues: readonly z.core.$ZodIssue[], label: (path: PropertyKey[]) => string): string[] {
  return issues.map((issue) => {
    const field = issue.path.slice(1).map(String).join(".") || "(전체)";
    return `[${label(issue.path)}] ${field}: ${issue.message}`;
  });
}

function checkTerms(pack: Pack, terms: readonly Term[], seen: Set<string>, stageNumbers: Set<number>): string[] {
  const errors: string[] = [];
  const categoryIds = new Set(pack.categories.map((category) => category.id));
  for (const term of terms) {
    if (seen.has(term.id)) errors.push(`[${term.id}] id: 중복된 id`);
    seen.add(term.id);
    if (!categoryIds.has(term.category)) errors.push(`[${term.id}] category: 팩에 없는 분류 '${term.category}'`);
    if (!stageNumbers.has(term.stage)) errors.push(`[${term.id}] stage: 팩에 없는 판 ${term.stage}`);
    // "생산실적의 Output = 생산실적"처럼 자기 이름이면 정답 노릇을 못 한다 (2026-12-05 전수 검사에서 발견)
    if (term.output !== undefined && term.output.trim() === term.name.trim()) {
      errors.push(`[${term.id}] output: 용어 이름과 같음 — 이 용어가 만들어 내는 내용을 적어야 함`);
    }
  }
  return errors;
}

/** 직접 쓴 문제 교차 검사 (Design dev-core-pack 2장) — 특히 "해설에 정답이 있어야 한다" */
function checkQuestions(questions: readonly AuthoredQuestion[], seen: Set<string>, stageNumbers: Set<number>): string[] {
  const errors: string[] = [];
  for (const question of questions) {
    const label = `[${question.id}]`;
    if (seen.has(question.id)) errors.push(`${label} id: 중복된 id (용어 id 포함)`);
    seen.add(question.id);
    if (!stageNumbers.has(question.stage)) errors.push(`${label} stage: 팩에 없는 판 ${question.stage}`);
    if (new Set(question.distractors).size !== question.distractors.length) errors.push(`${label} distractors: 오답끼리 중복`);
    if (question.distractors.includes(question.answer)) errors.push(`${label} distractors: 정답이 오답에 들어 있음`);
    if (!question.explain.includes(question.answer)) {
      errors.push(`${label} explain: 해설에 정답 '${question.answer}'이 없음 — 카드에 정답이 반드시 있어야 함`);
    }
  }
  return errors;
}

function crossCheck(loaded: LoadedPack): string[] {
  const { pack, terms, questions, map } = loaded;
  const errors: string[] = [];
  if (pack.categories.length !== LANE_COUNT) {
    errors.push(`[pack] categories: 분류는 정확히 ${LANE_COUNT}개여야 함 (현재 ${pack.categories.length}개)`);
  }
  const stageNumbers = new Set(pack.stages.map((stage) => stage.stage));
  const seen = new Set<string>();
  errors.push(...checkTerms(pack, terms, seen, stageNumbers), ...checkQuestions(questions, seen, stageNumbers));
  if (map) errors.push(...checkMap(map, questions, seen));
  return errors;
}

/** 팩 하나 로딩 — 형식 검사(Zod) 후 교차 검사. 문제지(questions)·지도(map)는 선택 */
export function loadPack(rawPack: unknown, rawTerms: unknown, rawQuestions: unknown = [], rawMap: unknown = null): LoadResult {
  const packResult = packSchema.safeParse(rawPack);
  const termsResult = termsSchema.safeParse(rawTerms);
  const questionsResult = questionsSchema.safeParse(rawQuestions);
  const mapResult = rawMap === null ? null : mapSchema.safeParse(rawMap);
  const errors: string[] = [];
  if (mapResult && !mapResult.success) {
    errors.push(...mapResult.error.issues.map((issue) => `[map] ${issue.path.map(String).join(".") || "(전체)"}: ${issue.message}`));
  }

  if (!packResult.success) {
    errors.push(
      ...packResult.error.issues.map((issue) => `[pack] ${issue.path.map(String).join(".") || "(전체)"}: ${issue.message}`),
    );
  }
  if (!termsResult.success) {
    errors.push(...formatIssues(termsResult.error.issues, (path) => itemLabel(rawTerms, path[0], "terms")));
  }
  if (!questionsResult.success) {
    errors.push(...formatIssues(questionsResult.error.issues, (path) => itemLabel(rawQuestions, path[0], "questions")));
  }
  if (!packResult.success || !termsResult.success || !questionsResult.success || (mapResult && !mapResult.success)) {
    return { ok: false, errors };
  }

  const loaded: LoadedPack = {
    pack: packResult.data,
    terms: termsResult.data,
    questions: questionsResult.data,
    map: mapResult ? mapResult.data : null,
  };
  const crossErrors = crossCheck(loaded);
  if (crossErrors.length > 0) return { ok: false, errors: crossErrors };
  return { ok: true, ...loaded };
}

export function termsForStage(terms: readonly Term[], stage: number): Term[] {
  return terms.filter((term) => term.stage === stage);
}
