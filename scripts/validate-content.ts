import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { authoredForStage } from "../src/core/authored";
import { checkLabNames, parseLabSchema } from "../src/content-loader/lab-schema";
import { loadPack, termsForStage } from "../src/content-loader/load-pack";
import { checkRelationFeasibility } from "../src/core/question-factory";

// 사용법: pnpm validate:content [팩 id]  (생략하면 content/packs 아래 모든 팩)
// 형식 오류(해설에 정답 없음 포함), 관계 문제 생성 불가, 문제가 하나도 없는 판이 있으면 exit 1

const PACKS_DIR = resolve("content", "packs");
const packIds = process.argv[2] ? [process.argv[2]] : readdirSync(PACKS_DIR).filter((name) => existsSync(resolve(PACKS_DIR, name, "pack.json")));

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

function readText(packId: string, file: string): string | null {
  const path = resolve(PACKS_DIR, packId, file);
  return existsSync(path) ? readFileSync(path, "utf8") : null;
}

/** 팩 하나 검사 → 실패 건수 */
function validatePack(packId: string): number {
  const packText = readText(packId, "pack.json");
  const termsText = readText(packId, "terms.json");
  const questionsText = readText(packId, "questions.json");
  const mapText = readText(packId, "map.json");
  const texts = [packText, termsText, questionsText, mapText];
  if (packText === null) {
    console.error(`✗ ${packId}: pack.json 없음`);
    return 1;
  }
  const loaded = loadPack(
    JSON.parse(packText),
    JSON.parse(termsText ?? "[]"),
    JSON.parse(questionsText ?? "[]"),
    mapText === null ? null : JSON.parse(mapText),
  );
  if (!loaded.ok) {
    console.error(`✗ ${packId}: 오류 ${loaded.errors.length}건`);
    loaded.errors.forEach((message) => console.error(`  ${message}`));
    return loaded.errors.length;
  }

  let failures = 0;
  for (const { stage, title } of loaded.pack.stages) {
    const terms = termsForStage(loaded.terms, stage);
    const authored = authoredForStage(loaded.questions, stage);
    const issues = checkRelationFeasibility(terms);
    const empty = terms.length + authored.length === 0;
    failures += issues.length + (empty ? 1 : 0);
    const ok = issues.length === 0 && !empty;
    console.log(`${ok ? "✓" : "✗"} [${packId}] ${title}: 용어 ${terms.length}개, 직접 쓴 문제 ${authored.length}개, 관계 문제 경고 ${issues.length}건${empty ? " — 문제가 하나도 없음" : ""}`);
    issues.forEach((issue) => console.log(`  [${issue.cardId}] ${issue.kind}: ${issue.reason}`));
  }

  if (loaded.map) {
    const map = loaded.map;
    console.log(`✓ [${packId}] 공장 지도: 칸 ${map.nodes.length}개, 바퀴 ${map.laps.length}개 + 사건 ${map.incidents.length}건`);
  }
  failures += checkLab(packId, loaded.pack.lab, [termsText, questionsText, mapText].join("\n"));

  reportFontRange(packId, texts.join(""));
  return failures;
}

/** 실습장 대조 — 카드의 테이블·칼럼 이름이 시뮬레이터 사본에 있는지 (Design simulator-link 2장) → 실패 건수 */
function checkLab(packId: string, lab: string | undefined, text: string): number {
  if (!lab) return 0;
  const path = resolve("public", lab);
  if (!existsSync(path)) {
    console.error(`✗ [${packId}] 실습장 사본 없음: ${path} — pnpm sync:lab`);
    return 1;
  }
  const result = checkLabNames(text, parseLabSchema(readFileSync(path, "utf8")));
  const ok = result.errors.length === 0;
  console.log(`${ok ? "✓" : "✗"} [${packId}] 실습장 대조: 테이블.칼럼 ${result.dotted}개 · 이름 ${result.names}개, 없는 이름 ${result.errors.length}건`);
  result.errors.forEach((message) => console.error(`  ${message}`));
  return result.errors.length;
}

function reportFontRange(label: string, text: string): void {
  const outside = [...new Set(text.match(/[가-힣]/g) ?? [])].filter((char) => !covered.has(char));
  console.log(outside.length === 0 ? `✓ [${label}] 글꼴: 모든 한글이 내장 글꼴 범위 안` : `ℹ [${label}] 글꼴 범위 밖 한글 ${outside.length}자 (대체 글꼴로 표시): ${outside.join("")}`);
}

const totalFailures = packIds.reduce((sum, packId) => sum + validatePack(packId), 0);
// 화면 문구(i18n)도 같은 글꼴로 그려지므로 함께 본다
reportFontRange("i18n", readFileSync(resolve("content", "i18n", "ko.json"), "utf8"));
if (totalFailures > 0) process.exit(1);
console.log(`✓ 팩 ${packIds.length}개 검증 통과: ${packIds.join(", ")}`);
