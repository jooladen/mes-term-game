import { buildAuthoredQuestion } from "./core/authored";
import { labEntry } from "./core/lab-link";
import { DailyTracker, dateKey } from "./daily";
import { skillStats } from "./map-skill";
import { MAX_NODE_QUESTIONS, buildNodeQuestions } from "./core/node-questions";
import { pickDistinct } from "./core/rng";
import type { MapData, MeetingLine, NodePromptTemplates, Question, Rng } from "./core/types";
import type { LoadedPack } from "./content-loader/load-pack";
import {
  collect,
  incidentsUnlocked,
  newlyOpenedLap,
  nextTarget,
  parseProgress,
  recordIncident,
  recordNode,
  starsFor,
  tokenNode,
  visibleLap,
  type MapProgress,
} from "./map-progress";
import { STORAGE_KEYS, type StoragePort } from "./platform/storage";
import { buildCards, cardLabel, type Card } from "./play-content";
import type { DexGroup } from "./ui/dex-screen";
import { promptTemplates, t } from "./ui/i18n";
import { recallRate } from "./review";
import { ReviewMode } from "./review-mode";
import { starText, type MapView, type TokenMove } from "./ui/map-screen";

/** 한 판의 출처 — 연습장의 판, 지도의 칸, 3바퀴의 사건, 복습 (Design review-deck 2장) */
export type RoundSpec = { kind: "stage" } | { kind: "node"; id: string } | { kind: "incident"; id: string } | { kind: "review" };

type MapPack = LoadedPack & { map: MapData };

const PROGRESS_KEY = (packId: string): string => `mtg.map.${packId}`;

/** 칸 문제의 물음 문장 (i18n) */
export function nodeTemplates(): NodePromptTemplates {
  return { holds: t("node.holds"), needs: t("node.needs"), giver: t("node.giver"), next: t("node.next") };
}

/**
 * 공장 지도 모드 (Design factory-map) — 진행 저장, 칸·사건의 문제 만들기, 결과 기록, 지도·도감 화면 데이터.
 * 화면 그리기는 ui/map-screen, 계산은 map-progress가 맡는다.
 */
export class MapMode {
  readonly cards: Map<string, Card>;
  private progress: MapProgress;
  private pendingMove: TokenMove | null = null;
  private pendingBanner: string | null = null;
  private version = 0;
  /** 복습 상자 (Design review-deck) */
  readonly review: ReviewMode;
  /** 오늘의 칸 + 🔥 연속 (Design fun-pack 1장) */
  readonly daily: DailyTracker;

  private constructor(
    readonly loaded: MapPack,
    private readonly storage: StoragePort,
    private readonly now: () => number,
  ) {
    this.cards = buildCards(loaded);
    this.progress = parseProgress(storage.get(PROGRESS_KEY(loaded.pack.id)));
    this.review = new ReviewMode(loaded, storage, now);
    this.daily = new DailyTracker(loaded.pack.id, storage, now);
  }

  /** 오늘의 칸 후보 — 기준정보 + 지금 보이는 바퀴의 칸 */
  private dailyIds(): string[] {
    return [...(this.map.baseIds ?? []), ...(visibleLap(this.map, this.progress)?.nodeIds ?? [])];
  }

  /** 지도가 있는 첫 팩으로 만든다. 없으면 null (지도 없이 연습장만). now = 복습 날짜 계산용 시계 */
  static from(packs: readonly LoadedPack[], storage: StoragePort, now: () => number = Date.now): MapMode | null {
    const loaded = packs.find((item): item is MapPack => item.map !== null);
    return loaded ? new MapMode(loaded, storage, now) : null;
  }

  /** 결과 화면 문장 — 칸은 받은 별, 사건은 해결 여부, 복습은 맞힘·다시 (지도에는 최고 점수 기록이 없다) */
  resultNote(spec: RoundSpec, accuracy: number, cleared: boolean): string {
    if (spec.kind === "incident") return t(cleared ? "end.incidentSolved" : "end.incidentOpen");
    if (spec.kind === "review") return t("end.review", { passed: this.review.lastResult?.passed ?? 0, failed: this.review.lastResult?.failed ?? 0 });
    return t("end.stars", { stars: starText(starsFor(accuracy, cleared)) });
  }

  /** 회의 한 장면 — 지도 칸을 깼을 때만 (Design meeting-scene 2장) */
  meetingFor(spec: RoundSpec, cleared: boolean): MeetingLine[] | undefined {
    if (spec.kind !== "node" || !cleared) return undefined;
    return this.map.nodes.find((node) => node.id === spec.id)?.meeting;
  }

  /**
   * 판이 끝난 뒤 복습 상자 (Design review-deck 3장): 복습 판이면 결과 반영,
   * 지도 칸·사건·같은 팩 연습장이면 틀린(힌트 본) 카드를 1일 뒤로
   */
  afterRound(round: RoundSpec, practicePackId: string, wrongIds: readonly string[]): void {
    if (round.kind === "review") this.review.finish(wrongIds);
    else if (round.kind !== "stage" || practicePackId === this.loaded.pack.id) this.review.addMisses(wrongIds);
    this.version += 1;
  }

  get map(): MapData {
    return this.loaded.map;
  }

  /** 지도 범례를 봤다고 저장 — 다음부턴 자동으로 열지 않는다 (Design map-legend 3장) */
  markLegendSeen(): void {
    this.storage.set(STORAGE_KEYS.legendSeen, "1");
  }

  /** 지도 진행 초기화 — 별·해결한 사건만 비운다. 도감(dex)·복습 상자는 학습 기록이라 남긴다 (Design progress-reset 1장) */
  resetProgress(): void {
    this.pendingMove = null;
    this.pendingBanner = null;
    this.save({ ...this.progress, stars: {}, solved: [] });
  }

  /** 지도 화면을 다시 그릴지 판단하는 열쇠 — 저장할 때 + 날이 바뀔 때 (켜 둔 채 자정을 넘기면 오늘의 칸·복습 수를 새로, Design gap-c 1장) */
  get viewKey(): string {
    return `${this.version}:${dateKey(this.now())}`;
  }

  private save(next: MapProgress): void {
    if (next === this.progress) return;
    this.progress = next;
    this.version += 1;
    this.storage.set(PROGRESS_KEY(this.loaded.pack.id), JSON.stringify(next));
  }

  buildRound(spec: RoundSpec, templates: NodePromptTemplates, rng: Rng): Question[] {
    if (spec.kind === "review") return this.review.buildRound({ node: templates, term: promptTemplates() }, rng);
    const byId = new Map(this.loaded.questions.map((question) => [question.id, question]));
    if (spec.kind === "incident") {
      const incident = this.map.incidents.find((item) => item.id === spec.id);
      return (incident?.questionIds ?? []).flatMap((id) => {
        const question = byId.get(id);
        return question ? [buildAuthoredQuestion(question, rng)] : [];
      });
    }
    const node = spec.kind === "node" ? this.map.nodes.find((item) => item.id === spec.id) : undefined;
    if (!node) return [];
    const auto = buildNodeQuestions(node, this.map.nodes, this.map.givers, templates, rng, this.map.previousPrefix);
    const linked = pickDistinct(node.questionIds, MAX_NODE_QUESTIONS - auto.length, rng).flatMap((id) => {
      const question = byId.get(id);
      return question ? [buildAuthoredQuestion(question, rng)] : [];
    });
    return [...auto, ...linked];
  }

  roundTitle(spec: RoundSpec): string {
    if (spec.kind === "node") return this.map.nodes.find((item) => item.id === spec.id)?.label ?? "";
    if (spec.kind === "incident") return `🚨 ${this.map.incidents.find((item) => item.id === spec.id)?.title ?? ""}`;
    if (spec.kind === "review") return t("review.title");
    return "";
  }

  /** 판 결과 기록 → 별·사건 갱신, 다음 지도에서 보여 줄 토큰 이동·배너 예약. 바퀴가 새로 열렸으면 true */
  record(spec: RoundSpec, accuracy: number, cleared: boolean): boolean {
    if (spec.kind === "stage" || spec.kind === "review") return false;
    const before = this.progress;
    const after = spec.kind === "node" ? recordNode(before, spec.id, starsFor(accuracy, cleared)) : recordIncident(before, spec.id, cleared);
    if (spec.kind === "node" && cleared) this.daily.onCleared(spec.id, this.dailyIds());
    const opened = newlyOpenedLap(this.map, before, after);
    this.save(after);
    this.version += 1;
    this.pendingBanner = this.bannerFor(opened);
    const toId = this.tokenSpot(after);
    const node = spec.kind === "node" ? this.map.nodes.find((item) => item.id === spec.id) : undefined;
    // 바탕 칸(기준정보)은 오더가 지나가지 않으므로 토큰이 움직이지 않는다 (Design factory-map 7-3)
    const onChain = node !== undefined && !(this.map.baseIds ?? []).includes(node.id);
    this.pendingMove = node && onChain && cleared && toId && toId !== node.id ? { fromId: node.id, toId, envelope: Boolean(node.toErp) } : null;
    return opened !== null;
  }

  /** 🚚 토큰 자리 — 사슬의 첫 빈 칸 → 사건 칸 → (완주) 사슬 첫 칸 */
  private tokenSpot(progress: MapProgress): string | undefined {
    const chain = tokenNode(this.map, progress);
    if (chain) return chain;
    const target = nextTarget(this.map, progress);
    if (target.kind === "incident") return this.incidentNode(target.id);
    return visibleLap(this.map, progress)?.nodeIds[0];
  }

  private bannerFor(opened: number | null): string | null {
    if (opened === null) return null;
    if (opened > this.map.laps.length) return t("map.lapIncidents");
    const lap = this.map.laps.find((item) => item.lap === opened);
    const previous = this.map.laps.find((item) => item.lap === opened - 1);
    const added = (lap?.nodeIds.length ?? 0) - (previous?.nodeIds.length ?? 0);
    return t("map.lapNew", { lap: opened, count: added });
  }

  private incidentNode(incidentId: string): string | undefined {
    return this.map.incidents.find((item) => item.id === incidentId)?.nodeId;
  }

  /**
   * 도감 — 이 팩의 카드를 힌트 없이 맞히면 모인다.
   * 다른 팩에 같은 id가 있을 수 있어(MES 기본 `work-order`) 지금 판의 팩 id가 지도 팩일 때만 (Design factory-map 7-3)
   */
  collect(cardId: string, packId: string): void {
    if (packId === this.loaded.pack.id && this.cards.has(cardId)) this.save(collect(this.progress, cardId));
  }

  /** 지금 판에서 맞힌 카드 — 지도의 칸·사건이면 지도 팩, 연습장이면 연습장에서 고른 팩의 카드 */
  collectFrom(round: RoundSpec, practicePackId: string, cardId: string): void {
    this.collect(cardId, round.kind === "stage" ? practicePackId : this.loaded.pack.id);
    // 복습 판에서 힌트 없이 맞힌 카드 → 다음 간격으로 (판이 끝날 때 반영)
    if (round.kind === "review") this.review.markPassed(cardId);
  }

  /** "▶ 다음 칸"이 시작할 판. 완주했으면 보이는 바퀴의 첫 칸부터 다시 */
  nextSpec(): RoundSpec | null {
    const target = nextTarget(this.map, this.progress);
    if (target.kind === "node") return { kind: "node", id: target.id };
    if (target.kind === "incident") return { kind: "incident", id: target.id };
    const first = visibleLap(this.map, this.progress)?.nodeIds[0];
    return first ? { kind: "node", id: first } : null;
  }

  private nextLabel(): string {
    const target = nextTarget(this.map, this.progress);
    if (target.kind === "node") return t("map.next", { label: this.roundTitle({ kind: "node", id: target.id }) });
    if (target.kind === "incident") return t("map.nextIncident", { title: this.map.incidents.find((item) => item.id === target.id)?.title ?? "" });
    return t("map.done");
  }

  /** 지도 화면 데이터. 예약된 토큰 이동·배너는 한 번만 보여 준다 */
  mapView(brandTitle: string): MapView {
    const lap = visibleLap(this.map, this.progress);
    const unlocked = incidentsUnlocked(this.map, this.progress);
    const alerts = new Set(unlocked ? this.map.incidents.filter((item) => !this.progress.solved.includes(item.id)).map((item) => item.nodeId) : []);
    const chainIds = lap?.nodeIds ?? [];
    const groupOf = new Map((this.map.groups ?? []).flatMap((group, index) => group.map((id): [string, number] => [id, index])));
    const viewOf = (id: string, index = -1) => {
      const node = this.map.nodes.find((item) => item.id === id);
      const next = chainIds[index + 1];
      // 다음 칸과 같은 순서 없는 묶음(준비 3종)이면 화살표 대신 "＋"
      const joinNext = index >= 0 && next !== undefined && groupOf.has(id) && groupOf.get(id) === groupOf.get(next);
      return node ? [{ node, stars: this.progress.stars[id] ?? 0, alert: alerts.has(id), joinNext, anyOrder: groupOf.has(id) && index >= 0 && this.groupVisible(id, chainIds, groupOf) }] : [];
    };
    const target = nextTarget(this.map, this.progress);
    const view: MapView = {
      brandTitle,
      lapTitle: unlocked ? t("map.lap3Title") : (lap?.title ?? ""),
      nodes: chainIds.flatMap((id, index) => viewOf(id, index)),
      base: (this.map.baseIds ?? []).flatMap((id) => viewOf(id)),
      targetId: target.kind === "node" ? target.id : "",
      tokenAt: this.tokenSpot(this.progress) ?? "",
      nextLabel: this.nextLabel(),
      incidents: unlocked ? this.map.incidents.map((incident) => ({ incident, solved: this.progress.solved.includes(incident.id) })) : null,
      dexLabel: t("map.dex", { count: this.progress.dex.filter((id) => this.cards.has(id)).length, total: this.cards.size }),
      reviewDue: this.review.dueCount,
      reviewNext: this.review.upcoming,
      banner: this.pendingBanner,
      move: this.pendingMove,
      legendOpen: this.storage.get(STORAGE_KEYS.legendSeen) === null,
      labUrl: labEntry(this.loaded.pack.lab, this.loaded.pack.lang) ?? null,
      skill: skillStats(this.map, this.progress, new Set(this.cards.keys()), this.daily.best),
      daily: this.daily.view(this.dailyIds(), (id) => this.map.nodes.find((node) => node.id === id)?.label ?? id),
    };
    this.pendingBanner = null;
    this.pendingMove = null;
    return view;
  }

  /** 묶음 칸이 이 바퀴에 2개 이상 있을 때만 "순서 없음" (1바퀴엔 불출 하나뿐) */
  private groupVisible(id: string, chainIds: readonly string[], groupOf: ReadonlyMap<string, number>): boolean {
    return chainIds.filter((other) => groupOf.get(other) === groupOf.get(id)).length > 1;
  }

  /** "3일 뒤 재시험 정답률 n% (m장)" — 3일 간격 복습을 한 번도 안 했으면 null */
  recallLabel(): string | null {
    const deck = this.review.snapshot;
    const rate = recallRate(deck);
    return rate === null ? null : t("dex.recall", { rate, asked: deck.recall.asked });
  }

  dexGroups(): DexGroup[] {
    const item = (id: string) => {
      const card = this.cards.get(id);
      return { id, label: card ? cardLabel(card) : id, collected: this.progress.dex.includes(id) };
    };
    return [
      { titleKey: "dex.buttons", items: this.map.nodes.map((node) => item(node.id)) },
      { titleKey: "dex.questions", items: this.loaded.questions.map((question) => item(question.id)) },
      // 용어 카드는 지도 판에 나오지 않는다 — 연습장에서 모인다는 것을 알려 준다
      { titleKey: "dex.terms", items: this.loaded.terms.map((term) => item(term.id)), noteKey: "dex.termsNote" },
    ];
  }

  labels(): Map<string, string> {
    return new Map([...this.cards].map(([id, card]) => [id, cardLabel(card)]));
  }
}
