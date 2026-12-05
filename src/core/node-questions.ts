import { LANE_COUNT } from "./constants";
import { pickDistinct, shuffle } from "./rng";
import type { ButtonCard, NodePromptTemplates, Question, Rng } from "./types";

const DISTRACTOR_COUNT = LANE_COUNT - 1;
/** 칸 하나 = 문제 5~6개 한 판 (지도 안내 문구, tests/map-legend가 고정) — 자동 4문제 + 연결된 직접 쓴 문제를 합쳐 이 수를 넘지 않는다 (Design factory-map 3장) */
export const MAX_NODE_QUESTIONS = 6;
export const PREVIOUS_BUTTON_PREFIX = "앞 버튼: ";
const STAGE_CODES = /S\d/g;
/** 칸 이름 앞의 단계 번호 — "S3 불출" → "불출" */
const STAGE_PREFIX = /^S\d\s*/;
/** 블록 문구에서 뺄 끝 괄호 설명 — "INSPECTION.PASS_QTY (합격 수량)" → "INSPECTION.PASS_QTY" (블록은 3줄까지) */
const TRAILING_NOTE = /\s*\([^()]*\)$/;

export function shortItem(item: string): string {
  return item.replace(TRAILING_NOTE, "") || item;
}

function fill(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, value), template);
}

/** 오답 고르기 — 1순위 후보에서 먼저, 모자라면 2순위에서 채운다. 정답과 같은 값은 뺀다 */
function pickDistractors(answer: string, preferred: readonly string[], fallback: readonly string[], rng: Rng): string[] {
  const first = pickDistinct([...new Set(preferred)].filter((value) => value !== answer), DISTRACTOR_COUNT, rng);
  const rest = [...new Set(fallback)].filter((value) => value !== answer && !first.includes(value));
  return [...first, ...pickDistinct(rest, DISTRACTOR_COUNT - first.length, rng)];
}

/** 이름의 핵심 — 소문자, "앞 버튼: "·"S3 " 같은 머리를 뗀다 ("앞 버튼: S1 기준정보" → "기준정보") */
function coreName(name: string): string {
  return name.toLowerCase().replace(/^[^:]*:\s*/, "").replace(STAGE_PREFIX_LOWER, "").trim();
}
const STAGE_PREFIX_LOWER = /^s\d\s*/;

/**
 * 두 "누가" 이름이 함께 나오면 둘 다 맞아 보이는가 — 한쪽 핵심이 다른 쪽을 포함하면 그렇다 (Design master-data-source 2장).
 * 예: "ERP" ⊂ "기준정보 (ERP에서 받음)", "앞 버튼: S1 기준정보" ⊂ "기준정보 (ERP에서 받음)"
 */
export function confusableGivers(a: string, b: string): boolean {
  const left = coreName(a);
  const right = coreName(b);
  return left.includes(right) || right.includes(left);
}

/** "누가" 오답 — 표준 이름 중 헷갈리지 않는 것 먼저, 모자라면 다른 칸의 "앞 버튼: ○○"로 채운다 (문제가 사라지지 않게) */
function giverDistractors(answer: string, givers: readonly string[], others: readonly ButtonCard[], previousPrefix: string, rng: Rng): string[] {
  const clear = (name: string): boolean => !confusableGivers(answer, name);
  return pickDistractors(answer, givers.filter(clear), others.map((other) => `${previousPrefix}${other.label}`).filter(clear), rng);
}

function makeQuestion(node: ButtonCard, kind: Question["kind"], prompt: string, answer: string, distractors: string[], rng: Rng): Question | null {
  if (distractors.length < DISTRACTOR_COUNT) return null;
  const choices = shuffle([answer, ...distractors], rng);
  return {
    id: `${node.id}:${kind}`,
    kind,
    cardId: node.id,
    prompt,
    choices,
    answerIndex: choices.indexOf(answer),
    system: node.system,
    toErp: node.toErp,
    flow: node.flow,
  };
}

/**
 * "필요한 것?" 오답 후보.
 * 1순위 = 이 버튼이나 뒤 버튼이 만드는 것(아직 존재하지 않으므로 확실한 오답),
 * 2순위 = 다른 칸의 나머지 재료. 이 칸의 실제 재료는 어디에도 넣지 않는다.
 */
function needDistractorPools(node: ButtonCard, allNodes: readonly ButtonCard[], prefix: string): { preferred: string[]; fallback: string[] } {
  const own = new Set(node.needs.map((need) => need.item));
  const order = new Map(allNodes.map((item, index) => [item.label, index]));
  const here = allNodes.findIndex((item) => item.id === node.id);
  const others = allNodes.filter((item) => item.id !== node.id).flatMap((item) => item.needs).filter((need) => !own.has(need.item));
  const madeLater = (giver: string): boolean => giver.startsWith(prefix) && (order.get(giver.slice(prefix.length)) ?? -1) >= here;
  return {
    preferred: others.filter((need) => madeLater(need.giver)).map((need) => need.item),
    fallback: others.map((need) => need.item),
  };
}

/** 문장이 언급하는 단계 — S 번호(S4 등)와 버튼 이름(불출·확정 등) */
function stepsIn(text: string, buttonNames: readonly string[]): Set<string> {
  return new Set([...(text.match(STAGE_CODES) ?? []), ...buttonNames.filter((name) => text.includes(name))]);
}

/**
 * "다음?" 오답 후보 — 정답과 같은 단계를 하나라도 언급하는 것은 헷갈리므로 뺀다.
 * 예: 점검·배치·불출의 다음은 모두 "S4 착수…", S1의 "불출·점검·배치"와 확정의 "준비 3종: 불출·점검·배치"
 */
function nextDistractors(node: ButtonCard, others: readonly ButtonCard[], allNodes: readonly ButtonCard[]): string[] {
  const buttonNames = allNodes.map((item) => item.label.replace(STAGE_PREFIX, "")).filter((name) => name.length > 0);
  const answerSteps = stepsIn(node.next, buttonNames);
  return others
    .map((other) => other.next)
    .filter((next) => ![...stepsIn(next, buttonNames)].some((step) => answerSteps.has(step)));
}

/**
 * 버튼 카드 → 4가지 문제 (순수 함수).
 * holds: 손에 쥐는 것 / needs: 필요한 것 / giver: 그건 누가 / next: 다음에 받는 것.
 * 정답은 항상 이 칸의 카드에 적힌 값이다.
 */
export function buildNodeQuestions(
  node: ButtonCard,
  allNodes: readonly ButtonCard[],
  givers: readonly string[],
  templates: NodePromptTemplates,
  rng: Rng,
  /** "앞 버튼: " — 영문 팩은 "Prev button: " (map.previousPrefix) */
  previousPrefix: string = PREVIOUS_BUTTON_PREFIX,
): Question[] {
  const others = allNodes.filter((other) => other.id !== node.id);
  const [need] = pickDistinct(node.needs, 1, rng);
  const [giverNeed] = pickDistinct(node.needs, 1, rng);
  const pools = needDistractorPools(node, allNodes, previousPrefix);
  const vars = { label: node.label };
  const built = [
    makeQuestion(node, "holds", fill(templates.holds, vars), node.holds, pickDistractors(node.holds, others.map((other) => other.holds), [], rng), rng),
    need ? makeQuestion(node, "needs", fill(templates.needs, vars), need.item, pickDistractors(need.item, pools.preferred, pools.fallback, rng), rng) : null,
    // 보기 = 표준 이름 중 정답이 아니고 헷갈리지 않는 것 (ERP ↔ 기준정보(ERP에서 받음) 같이 안 냄), 모자라면 "앞 버튼: ○○"
    giverNeed
      ? makeQuestion(node, "giver", fill(templates.giver, { ...vars, item: shortItem(giverNeed.item) }), giverNeed.giver, giverDistractors(giverNeed.giver, givers, others, previousPrefix, rng), rng)
      : null,
    makeQuestion(node, "next", fill(templates.next, vars), node.next, pickDistractors(node.next, nextDistractors(node, others, allNodes), [], rng), rng),
  ];
  return built.filter((question): question is Question => question !== null);
}
