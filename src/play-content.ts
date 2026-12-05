import { authoredForStage } from "./core/authored";
import type { AuthoredQuestion, ButtonCard, Pack, Term } from "./core/types";
import type { LoadedPack } from "./content-loader/load-pack";
import { termsForStage } from "./content-loader/load-pack";
import { categoryIcons, resolveBrand, type BrandDefaults, type ResolvedBrand } from "./ui/branding";

/** 블록을 누르면 나오는 카드 — 용어 카드, 직접 쓴 문제의 해설 카드, 공장 지도의 버튼 카드 */
export type Card =
  | { kind: "term"; term: Term }
  | { kind: "question"; question: AuthoredQuestion }
  | { kind: "button"; node: ButtonCard };

/** 고른 팩·판으로 실제 플레이할 내용 (Design dev-core-pack 6.1) */
export type PlayContent = {
  pack: Pack;
  stage: number;
  stageTitle: string;
  brand: ResolvedBrand;
  icons: Map<string, string>;
  terms: Term[];
  authored: AuthoredQuestion[];
  cards: Map<string, Card>;
  attractLabels: string[];
};

export function cardLabel(card: Card): string {
  if (card.kind === "term") return card.term.name;
  if (card.kind === "button") return `${card.node.icon} ${card.node.label}`;
  return card.question.prompt;
}

/** 팩의 모든 카드 — 용어 + 직접 쓴 문제 + 지도 버튼 카드 */
export function buildCards(loaded: LoadedPack): Map<string, Card> {
  return new Map<string, Card>([
    ...loaded.terms.map((term): [string, Card] => [term.id, { kind: "term", term }]),
    ...loaded.questions.map((question): [string, Card] => [question.id, { kind: "question", question }]),
    ...(loaded.map?.nodes ?? []).map((node): [string, Card] => [node.id, { kind: "button", node }]),
  ]);
}

/** 대기 화면에 떠다닐 글자 — 그 판의 용어 이름 + 직접 쓴 문제의 정답. 비면 팩 전체 용어 */
function attractLabelsFor(loaded: LoadedPack, terms: readonly Term[], authored: readonly AuthoredQuestion[]): string[] {
  const labels = [...terms.map((term) => term.name), ...authored.map((question) => question.answer)];
  return labels.length > 0 ? labels : loaded.terms.map((term) => term.name);
}

export function buildPlayContent(loaded: LoadedPack, stage: number, defaults: BrandDefaults): PlayContent {
  const { pack } = loaded;
  const terms = termsForStage(loaded.terms, stage);
  const authored = authoredForStage(loaded.questions, stage);
  const cards = buildCards(loaded);
  return {
    pack,
    stage,
    stageTitle: pack.stages.find((item) => item.stage === stage)?.title ?? "",
    brand: resolveBrand(pack, defaults),
    icons: categoryIcons(pack.categories),
    terms,
    authored,
    cards,
    attractLabels: attractLabelsFor(loaded, terms, authored),
  };
}

export type Selection = { packIndex: number; stage: number };

function firstStage(pack: Pack): number {
  return pack.stages[0]?.stage ?? 1;
}

function validStage(pack: Pack, stage: number | null): number {
  return stage !== null && pack.stages.some((item) => item.stage === stage) ? stage : firstStage(pack);
}

/** 저장된 마지막 팩·판으로 시작. 없거나 사라진 팩·판이면 첫 번째 */
export function initialSelection(
  packs: readonly LoadedPack[],
  savedPackId: string | null,
  savedStage: (packId: string) => number | null,
): Selection {
  const found = packs.findIndex((loaded) => loaded.pack.id === savedPackId);
  const packIndex = found >= 0 ? found : 0;
  const pack = packs[packIndex]?.pack;
  return { packIndex, stage: pack ? validStage(pack, savedStage(pack.id)) : 1 };
}

/** ← → 로 팩 바꾸기 (끝에서 반대쪽으로 넘어감). 판은 그 팩에서 마지막으로 고른 판 */
export function movePack(
  selection: Selection,
  packs: readonly LoadedPack[],
  direction: -1 | 1,
  savedStage: (packId: string) => number | null,
): Selection {
  if (packs.length === 0) return selection;
  const packIndex = (selection.packIndex + direction + packs.length) % packs.length;
  const pack = packs[packIndex]?.pack;
  return { packIndex, stage: pack ? validStage(pack, savedStage(pack.id)) : 1 };
}

/** 판 고르기 — 없는 판이면 그대로 */
export function selectStage(selection: Selection, packs: readonly LoadedPack[], stage: number): Selection {
  const pack = packs[selection.packIndex]?.pack;
  return pack?.stages.some((item) => item.stage === stage) ? { ...selection, stage } : selection;
}
