import { buildAuthoredQuestion } from "./core/authored";
import { MAX_NODE_QUESTIONS, buildNodeQuestions } from "./core/node-questions";
import { pickDistinct } from "./core/rng";
import type { MapData, NodePromptTemplates, Question, Rng } from "./core/types";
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
import type { StoragePort } from "./platform/storage";
import { buildCards, cardLabel, type Card } from "./play-content";
import type { DexGroup } from "./ui/dex-screen";
import { t } from "./ui/i18n";
import { starText, type MapView, type TokenMove } from "./ui/map-screen";

/** 한 판의 출처 — 연습장의 판, 지도의 칸, 3바퀴의 사건 */
export type RoundSpec = { kind: "stage" } | { kind: "node"; id: string } | { kind: "incident"; id: string };

type MapPack = LoadedPack & { map: MapData };

const PROGRESS_KEY = (packId: string): string => `mtg.map.${packId}`;

/** 칸 문제의 물음 문장 (i18n) */
export function nodeTemplates(): NodePromptTemplates {
  return { holds: t("node.holds"), needs: t("node.needs"), giver: t("node.giver"), next: t("node.next") };
}

/** 결과 화면 문장 — 칸은 받은 별, 사건은 해결 여부 (지도에는 최고 점수 기록이 없다) */
export function mapResultNote(spec: RoundSpec, accuracy: number, cleared: boolean): string {
  if (spec.kind === "incident") return t(cleared ? "end.incidentSolved" : "end.incidentOpen");
  const stars = starsFor(accuracy, cleared);
  return t("end.stars", { stars: starText(stars) });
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

  private constructor(
    readonly loaded: MapPack,
    private readonly storage: StoragePort,
  ) {
    this.cards = buildCards(loaded);
    this.progress = parseProgress(storage.get(PROGRESS_KEY(loaded.pack.id)));
  }

  /** 지도가 있는 첫 팩으로 만든다. 없으면 null (지도 없이 연습장만) */
  static from(packs: readonly LoadedPack[], storage: StoragePort): MapMode | null {
    const loaded = packs.find((item): item is MapPack => item.map !== null);
    return loaded ? new MapMode(loaded, storage) : null;
  }

  get map(): MapData {
    return this.loaded.map;
  }

  /** 지도 화면을 다시 그릴지 판단하는 열쇠 */
  get viewKey(): string {
    return String(this.version);
  }

  private save(next: MapProgress): void {
    if (next === this.progress) return;
    this.progress = next;
    this.version += 1;
    this.storage.set(PROGRESS_KEY(this.loaded.pack.id), JSON.stringify(next));
  }

  buildRound(spec: RoundSpec, templates: NodePromptTemplates, rng: Rng): Question[] {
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
    return "";
  }

  /** 판 결과 기록 → 별·사건 갱신, 다음 지도에서 보여 줄 토큰 이동·배너 예약. 바퀴가 새로 열렸으면 true */
  record(spec: RoundSpec, accuracy: number, cleared: boolean): boolean {
    if (spec.kind === "stage") return false;
    const before = this.progress;
    const after = spec.kind === "node" ? recordNode(before, spec.id, starsFor(accuracy, cleared)) : recordIncident(before, spec.id, cleared);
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
      banner: this.pendingBanner,
      move: this.pendingMove,
    };
    this.pendingBanner = null;
    this.pendingMove = null;
    return view;
  }

  /** 묶음 칸이 이 바퀴에 2개 이상 있을 때만 "순서 없음" (1바퀴엔 불출 하나뿐) */
  private groupVisible(id: string, chainIds: readonly string[], groupOf: ReadonlyMap<string, number>): boolean {
    return chainIds.filter((other) => groupOf.get(other) === groupOf.get(id)).length > 1;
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
