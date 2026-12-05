import { buildAuthoredQuestion } from "./core/authored";
import { buildNodeQuestions } from "./core/node-questions";
import { buildQuestions } from "./core/question-factory";
import { pickDistinct } from "./core/rng";
import type { MapData, NodePromptTemplates, PromptTemplates, Question, Rng } from "./core/types";
import type { LoadedPack } from "./content-loader/load-pack";
import { REVIEW_MAX, addMisses, applyReview, dueItems, nextDue, parseReview, type ReviewDeck } from "./review";
import type { StoragePort } from "./platform/storage";

const REVIEW_KEY = (packId: string): string => `mtg.review.${packId}`;

export type ReviewTemplates = { node: NodePromptTemplates; term: PromptTemplates };

/**
 * 복습 판 (Design review-deck 2·3장) — 복습 상자 저장, 오늘 카드로 문제 만들기, 판 결과 반영.
 * 계산은 review.ts, 이 클래스는 저장소·카드 종류를 안다.
 */
export class ReviewMode {
  private deck: ReviewDeck;
  private asked: string[] = [];
  private passed = new Set<string>();
  /** 마지막 복습 판 결과 — 결과 화면 문장용 */
  lastResult: { passed: number; failed: number } | null = null;

  constructor(
    private readonly loaded: LoadedPack & { map: MapData },
    private readonly storage: StoragePort,
    private readonly now: () => number,
  ) {
    this.deck = parseReview(storage.get(REVIEW_KEY(loaded.pack.id)));
  }

  private save(next: ReviewDeck): void {
    this.deck = next;
    this.storage.set(REVIEW_KEY(this.loaded.pack.id), JSON.stringify(next));
  }

  get dueCount(): number {
    return dueItems(this.deck, this.now()).length;
  }

  get upcoming(): { days: number; count: number } | null {
    return nextDue(this.deck, this.now());
  }

  get snapshot(): ReviewDeck {
    return this.deck;
  }

  /** 틀린(힌트 본) 카드를 상자에 — 지도 팩의 카드만 */
  addMisses(cardIds: readonly string[]): void {
    const own = cardIds.filter((id) => this.isOwnCard(id));
    if (own.length > 0) this.save(addMisses(this.deck, own, this.now()));
  }

  /** 오늘 카드 최대 6장 → 카드마다 문제 하나 */
  buildRound(templates: ReviewTemplates, rng: Rng): Question[] {
    const cards = dueItems(this.deck, this.now()).slice(0, REVIEW_MAX).map((item) => item.cardId);
    const questions = cards.flatMap((cardId) => this.questionFor(cardId, templates, rng));
    this.asked = questions.map((question) => question.cardId);
    this.passed = new Set();
    return questions;
  }

  /** 복습 판에서 힌트 없이 맞힌 카드 */
  markPassed(cardId: string): void {
    if (this.asked.includes(cardId)) this.passed.add(cardId);
  }

  /** 복습 판이 끝났을 때 — 틀림은 1일 뒤, 맞힘은 다음 칸 (답 못 한 카드는 그대로) */
  finish(failed: readonly string[]): void {
    const failedOwn = failed.filter((id) => this.asked.includes(id));
    const passed = [...this.passed].filter((id) => !failedOwn.includes(id));
    this.save(applyReview(this.deck, { asked: this.asked, failed: failedOwn, passed }, this.now()));
    this.lastResult = { passed: passed.length, failed: failedOwn.length };
    this.asked = [];
    this.passed = new Set();
  }

  private isOwnCard(id: string): boolean {
    const { map, questions, terms } = this.loaded;
    return map.nodes.some((node) => node.id === id) || questions.some((item) => item.id === id) || terms.some((term) => term.id === id);
  }

  /** 카드 종류별 문제: 버튼 카드 4종 중 하나 · 직접 쓴 문제 · 용어 문제 */
  private questionFor(cardId: string, templates: ReviewTemplates, rng: Rng): Question[] {
    const { map, questions, terms, pack } = this.loaded;
    const node = map.nodes.find((item) => item.id === cardId);
    if (node) return pickDistinct(buildNodeQuestions(node, map.nodes, map.givers, templates.node, rng, map.previousPrefix), 1, rng);
    const authored = questions.find((item) => item.id === cardId);
    if (authored) return [buildAuthoredQuestion(authored, rng)];
    if (!terms.some((term) => term.id === cardId)) return [];
    const termQuestions = buildQuestions(terms, pack.categories, templates.term, rng).questions.filter((question) => question.cardId === cardId);
    return pickDistinct(termQuestions, 1, rng);
  }
}
