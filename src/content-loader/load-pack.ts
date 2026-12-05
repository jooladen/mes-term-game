import type * as z from "zod";
import { LANE_COUNT } from "../core/constants";
import type { Pack, Term } from "../core/types";
import { packSchema, termsSchema } from "./schema";

export type LoadResult =
  | { ok: true; pack: Pack; terms: Term[] }
  | { ok: false; errors: string[] };

/** 오류 위치를 "[항목 id] 필드: 메시지" 형태로 바꾼다 (Plan 실패 지도) */
function termLabel(rawTerms: unknown, index: unknown): string {
  if (typeof index !== "number" || !Array.isArray(rawTerms)) return "terms";
  const item: unknown = rawTerms[index];
  if (item && typeof item === "object" && "id" in item && typeof item.id === "string") return item.id;
  return `#${index}`;
}

function formatIssues(issues: readonly z.core.$ZodIssue[], label: (path: PropertyKey[]) => string): string[] {
  return issues.map((issue) => {
    const field = issue.path.slice(1).map(String).join(".") || "(전체)";
    return `[${label(issue.path)}] ${field}: ${issue.message}`;
  });
}

function crossCheck(pack: Pack, terms: readonly Term[]): string[] {
  const errors: string[] = [];
  if (pack.categories.length !== LANE_COUNT) {
    errors.push(`[pack] categories: 분류는 정확히 ${LANE_COUNT}개여야 함 (현재 ${pack.categories.length}개)`);
  }
  const categoryIds = new Set(pack.categories.map((category) => category.id));
  const stageNumbers = new Set(pack.stages.map((stage) => stage.stage));
  const seen = new Set<string>();
  for (const term of terms) {
    if (seen.has(term.id)) errors.push(`[${term.id}] id: 중복된 id`);
    seen.add(term.id);
    if (!categoryIds.has(term.category)) errors.push(`[${term.id}] category: 팩에 없는 분류 '${term.category}'`);
    if (!stageNumbers.has(term.stage)) errors.push(`[${term.id}] stage: 팩에 없는 판 ${term.stage}`);
    // "생산실적의 Output = 생산실적"처럼 자기 이름이면 정답 노릇을 못 한다 (2026-12-05 전수 검사에서 발견)
    if (term.output.trim() === term.name.trim()) {
      errors.push(`[${term.id}] output: 용어 이름과 같음 — 이 용어가 만들어 내는 내용을 적어야 함`);
    }
  }
  return errors;
}

export function loadPack(rawPack: unknown, rawTerms: unknown): LoadResult {
  const packResult = packSchema.safeParse(rawPack);
  const termsResult = termsSchema.safeParse(rawTerms);
  const errors: string[] = [];

  if (!packResult.success) {
    errors.push(
      ...packResult.error.issues.map((issue) => `[pack] ${issue.path.map(String).join(".") || "(전체)"}: ${issue.message}`),
    );
  }
  if (!termsResult.success) {
    errors.push(...formatIssues(termsResult.error.issues, (path) => termLabel(rawTerms, path[0])));
  }
  if (!packResult.success || !termsResult.success) return { ok: false, errors };

  const crossErrors = crossCheck(packResult.data, termsResult.data);
  if (crossErrors.length > 0) return { ok: false, errors: crossErrors };
  return { ok: true, pack: packResult.data, terms: termsResult.data };
}

export function termsForStage(terms: readonly Term[], stage: number): Term[] {
  return terms.filter((term) => term.stage === stage);
}
