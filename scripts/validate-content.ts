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

// 내장 글꼴(Pretendard 2,350자 subset = KS X 1001) 밖의 한글은 대체 글꼴로 보인다 — 안내만, 실패는 아님
const EUC_KR_HANGUL_FIRST = 0xb0;
const EUC_KR_HANGUL_LAST = 0xc8;
const EUC_KR_TRAIL_FIRST = 0xa1;
const EUC_KR_TRAIL_LAST = 0xfe;
const decoder = new TextDecoder("euc-kr");
const covered = new Set<string>();
for (let lead = EUC_KR_HANGUL_FIRST; lead <= EUC_KR_HANGUL_LAST; lead++) {
  for (let trail = EUC_KR_TRAIL_FIRST; trail <= EUC_KR_TRAIL_LAST; trail++) {
    covered.add(decoder.decode(new Uint8Array([lead, trail])));
  }
}
const allText = readFileSync(resolve(packDir, "pack.json"), "utf8") + readFileSync(resolve(packDir, "terms.json"), "utf8");
const outside = [...new Set(allText.match(/[가-힣]/g) ?? [])].filter((char) => !covered.has(char));
console.log(outside.length === 0 ? "✓ 글꼴: 모든 한글이 내장 글꼴 범위 안" : `ℹ 글꼴 범위 밖 한글 ${outside.length}자 (대체 글꼴로 표시): ${outside.join("")}`);

if (warningCount > 0) process.exit(1);
console.log(`✓ ${packId}: 검증 통과`);
