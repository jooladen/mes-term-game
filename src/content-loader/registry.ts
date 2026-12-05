import type { Language } from "../core/types";
import { loadPack, type LoadedPack } from "./load-pack";

export type RegistryResult = { ok: true; packs: LoadedPack[] } | { ok: false; errors: string[] };

/** 파일 경로 `.../packs/{팩 폴더}/파일.json` → 팩 폴더 이름 */
export function packDirOf(path: string): string {
  const parts = path.split("/");
  return parts[parts.length - 2] ?? path;
}

function byDir(files: Record<string, unknown>): Map<string, unknown> {
  return new Map(Object.entries(files).map(([path, data]) => [packDirOf(path), data]));
}

/**
 * 팩 폴더마다 pack.json + terms.json + questions.json(선택)을 묶어 로딩한다 (Design dev-core-pack 4장).
 * 순수 함수 — 실제 파일 읽기는 bundledPackFiles(Vite)나 validate 스크립트(fs)가 맡는다.
 */
/** 고른 언어의 팩만 (pack.lang 없으면 ko). 그 언어 팩이 하나도 없으면 전체 — 게임은 계속 (Design english-edition 1장) */
export function packsForLanguage(packs: readonly LoadedPack[], language: Language): LoadedPack[] {
  const matched = packs.filter((item) => (item.pack.lang ?? "ko") === language);
  return matched.length > 0 ? matched : [...packs];
}

export function assemblePacks(
  packFiles: Record<string, unknown>,
  termFiles: Record<string, unknown>,
  questionFiles: Record<string, unknown>,
  mapFiles: Record<string, unknown> = {},
): RegistryResult {
  const terms = byDir(termFiles);
  const questions = byDir(questionFiles);
  const maps = byDir(mapFiles);
  const packs: LoadedPack[] = [];
  const errors: string[] = [];
  const dirs = [...byDir(packFiles).entries()].sort(([a], [b]) => a.localeCompare(b));
  for (const [dir, rawPack] of dirs) {
    const result = loadPack(rawPack, terms.get(dir) ?? [], questions.get(dir) ?? [], maps.get(dir) ?? null);
    if (result.ok) packs.push({ pack: result.pack, terms: result.terms, questions: result.questions, map: result.map });
    else errors.push(...result.errors.map((message) => `(${dir}) ${message}`));
  }
  if (errors.length > 0) return { ok: false, errors };
  if (packs.length === 0) return { ok: false, errors: ["(packs) 팩이 하나도 없음"] };
  return { ok: true, packs };
}
