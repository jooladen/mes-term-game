import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import type { LoadedPack } from "../src/content-loader/load-pack";
import { assemblePacks } from "../src/content-loader/registry";

// 실제 content/packs 파일을 읽는 테스트 도우미 — 4개 테스트에 같은 코드가 복사돼 있던 것을 모음

const PACKS_DIR = resolve("content", "packs");

/** 팩 폴더마다 file을 읽어 번들러(import.meta.glob)와 같은 모양 { "/content/packs/<id>/<file>": JSON }으로 */
export const readPackFiles = (file: string): Record<string, unknown> =>
  Object.fromEntries(
    readdirSync(PACKS_DIR).flatMap((dir) => {
      try {
        return [[`/content/packs/${dir}/${file}`, JSON.parse(readFileSync(resolve(PACKS_DIR, dir, file), "utf8"))]];
      } catch {
        return [];
      }
    }),
  );

/** 지도까지 포함한 실제 팩 전부 */
export function realPacks(): LoadedPack[] {
  const result = assemblePacks(readPackFiles("pack.json"), readPackFiles("terms.json"), readPackFiles("questions.json"), readPackFiles("map.json"));
  if (!result.ok) throw new Error(result.errors.join("\n"));
  return result.packs;
}
