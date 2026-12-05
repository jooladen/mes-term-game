import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadPack, termsForStage } from "../src/content-loader/load-pack";
import { checkRelationFeasibility } from "../src/core/question-factory";

// 사용법: pnpm validate:content [팩 id]  (기본 mes-basic)
// 형식 오류 또는 관계 문제 생성 불가 용어가 있으면 exit 1

const packId = process.argv[2] ?? "mes-basic";
const packDir = resolve("content", "packs", packId);

function readJson(file: string): unknown {
  return JSON.parse(readFileSync(resolve(packDir, file), "utf8"));
}

const loaded = loadPack(readJson("pack.json"), readJson("terms.json"));
if (!loaded.ok) {
  console.error(`✗ ${packId}: 형식 오류 ${loaded.errors.length}건`);
  loaded.errors.forEach((message) => console.error(`  ${message}`));
  process.exit(1);
}

let warningCount = 0;
for (const { stage, title } of loaded.pack.stages) {
  const terms = termsForStage(loaded.terms, stage);
  const issues = checkRelationFeasibility(terms);
  warningCount += issues.length;
  console.log(`${issues.length === 0 ? "✓" : "✗"} ${title}: 용어 ${terms.length}개, 관계 문제 경고 ${issues.length}건`);
  issues.forEach((issue) => console.log(`  [${issue.termId}] ${issue.kind}: ${issue.reason}`));
}

if (warningCount > 0) process.exit(1);
console.log(`✓ ${packId}: 검증 통과`);
