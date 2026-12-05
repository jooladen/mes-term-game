import { termsForStage } from "./content-loader/load-pack";
import { MIN_VIEWPORT } from "./core/constants";
import { applyCommand, createGame, tick, type GameContext } from "./core/game-state";
import { classicFall } from "./core/modes/classic-fall";
import type { GameMode } from "./core/modes/game-mode";
import type { Command, GameState, Pack, Term, Theme } from "./core/types";
import { keyToAction, type UiAction } from "./platform/input";
import { STORAGE_KEYS, type StoragePort } from "./platform/storage";
import { CanvasRenderer } from "./render/canvas-renderer";
import { CANVAS, hitTest } from "./render/layout";
import {
  cardScreen,
  endScreen,
  pauseScreen,
  showOverlay,
  startScreen,
  tooSmallScreen,
  type EndSummary,
} from "./ui/dom";
import { Hud } from "./ui/hud";
import { promptTemplates, t } from "./ui/i18n";
import { applyTheme, loadTheme, toggleTheme } from "./ui/theme";

/** 탭 복귀 등으로 프레임 간격이 크게 벌어져도 블록이 순간이동하지 않게 자른다 */
const MAX_FRAME_MS = 100;
/** 키를 누르고 있을 때 착지·카드 명령이 연달아 들어가지 않게 반복 입력을 막는다 */
const NO_REPEAT_COMMANDS: ReadonlySet<Command["type"]> = new Set(["drop", "choose", "openCard"]);

type Phase = "start" | "playing" | "ended";

export type AppOptions = {
  pack: Pack;
  terms: Term[];
  stage: number;
  storage: StoragePort;
  canvas: HTMLCanvasElement;
  overlay: HTMLElement;
  mode?: GameMode;
};

/** 레이어 조립 + 화면 흐름(시작 → 플레이 → 종료). 게임 규칙은 core가, 그리기는 render가 맡는다 */
export class GameApp {
  private readonly renderer: CanvasRenderer;
  private readonly hud: Hud;
  private readonly stageTerms: Term[];
  private readonly stageTitle: string;
  private readonly bestKey: string;
  private readonly termById: Map<string, Term>;
  private readonly mode: GameMode;

  private theme: Theme;
  private phase: Phase = "start";
  private ctx: GameContext;
  private state: GameState;
  private summary: EndSummary | null = null;
  private reviewTermId: string | null = null;
  private tooSmall = false;
  private currentView = "";
  private lastFrame = 0;

  constructor(private readonly options: AppOptions) {
    const { pack, terms, stage, storage, canvas } = options;
    this.mode = options.mode ?? classicFall;
    this.renderer = new CanvasRenderer(canvas);
    this.stageTerms = termsForStage(terms, stage);
    this.stageTitle = pack.stages.find((item) => item.stage === stage)?.title ?? "";
    this.bestKey = STORAGE_KEYS.best(pack.id, stage);
    this.termById = new Map(terms.map((term) => [term.id, term]));
    this.theme = loadTheme(storage);
    this.ctx = { rng: Math.random, mode: this.mode };
    // 시작 화면 뒤 Canvas에는 빈 판을 그린다 (카운트다운 숫자가 나오지 않는 상태)
    this.state = { ...createGame([], Math.random), status: "stageClear" };
    this.hud = new Hud(this.stageTitle, () => this.toggleTheme());
  }

  run(): void {
    applyTheme(this.theme);
    this.bindEvents();
    this.checkViewport();
    this.lastFrame = performance.now();
    requestAnimationFrame((now) => this.frame(now));
  }

  private readBest(): number {
    return Number(this.options.storage.get(this.bestKey)) || 0;
  }

  private toggleTheme(): void {
    this.theme = toggleTheme(this.theme, this.options.storage);
  }

  private startGame(): void {
    const rng = Math.random;
    const round = this.mode.buildRound({
      terms: this.stageTerms,
      categories: this.options.pack.categories,
      templates: promptTemplates(),
      rng,
    });
    this.ctx = { rng, mode: this.mode };
    this.state = createGame(round.questions, rng);
    this.phase = "playing";
    this.summary = null;
    this.reviewTermId = null;
  }

  private finishGame(): void {
    const best = this.readBest();
    const newBest = this.state.score > best;
    if (newBest) this.options.storage.set(this.bestKey, String(this.state.score));
    this.summary = {
      cleared: this.state.status === "stageClear",
      score: this.state.score,
      best: Math.max(best, this.state.score),
      newBest,
      maxCombo: this.state.maxCombo,
      wrongTerms: this.state.wrongTermIds.flatMap((id) => this.termById.get(id) ?? []),
    };
    this.phase = "ended";
  }

  private send(command: Command): void {
    if (this.phase === "playing") this.state = applyCommand(this.state, command, this.ctx);
  }

  private handleUi(action: UiAction): void {
    if (this.phase === "ended") {
      if (this.reviewTermId) this.reviewTermId = null;
      else if (action === "start") this.startGame();
      return;
    }
    if (this.phase === "start") {
      if (action === "start") this.startGame();
      return;
    }
    const paused = this.state.status === "paused";
    if (action === "start" && this.state.pause?.reason === "card") this.send({ type: "closeCard" });
    if (action === "escape" || action === "togglePause") {
      this.send(paused ? { type: "resume" } : { type: "pause", reason: "user" });
    }
  }

  private desiredView(): string {
    if (this.tooSmall) return "tooSmall";
    if (this.phase === "start") return "start";
    if (this.phase === "ended") return this.reviewTermId ? `review:${this.reviewTermId}` : "end";
    if (this.state.status !== "paused") return "none";
    return this.state.pause?.reason === "card" ? `card:${this.state.pause.termId ?? ""}` : "pause";
  }

  private buildView(view: string): HTMLElement | null {
    const [kind, termId = ""] = view.split(":");
    const term = this.termById.get(termId);
    const categories = this.options.pack.categories;
    switch (kind) {
      case "tooSmall":
        return tooSmallScreen(MIN_VIEWPORT.width, MIN_VIEWPORT.height);
      case "start":
        return startScreen(this.stageTitle, () => this.startGame());
      case "end":
        return this.summary
          ? endScreen(this.summary, (picked) => (this.reviewTermId = picked.id), () => this.startGame())
          : null;
      case "review":
        return term ? cardScreen(term, categories, () => (this.reviewTermId = null)) : null;
      case "card":
        return term ? cardScreen(term, categories, () => this.send({ type: "closeCard" }), t("card.hintNote")) : null;
      case "pause":
        return pauseScreen(() => this.send({ type: "resume" }));
      default:
        return null;
    }
  }

  private syncView(): void {
    const view = this.desiredView();
    if (view === this.currentView) return;
    this.currentView = view;
    showOverlay(this.options.overlay, this.buildView(view));
  }

  private checkViewport(): void {
    this.tooSmall = window.innerWidth < MIN_VIEWPORT.width || window.innerHeight < MIN_VIEWPORT.height;
    if (this.tooSmall) this.send({ type: "pause", reason: "user" });
  }

  private onKeyDown(event: KeyboardEvent): void {
    const action = keyToAction(event.key);
    if (!action) return;
    event.preventDefault();
    if (this.tooSmall) return;
    if ("ui" in action) {
      this.handleUi(action.ui);
      return;
    }
    if (event.repeat && NO_REPEAT_COMMANDS.has(action.command.type)) return;
    this.send(action.command);
  }

  private onCanvasClick(event: MouseEvent): void {
    const rect = this.options.canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * CANVAS.width;
    const y = ((event.clientY - rect.top) / rect.height) * CANVAS.height;
    const hit = hitTest(this.state, x, y);
    if (!hit) return;
    this.send(hit.kind === "card" ? { type: "openCard" } : { type: "choose", lane: hit.lane });
  }

  private bindEvents(): void {
    window.addEventListener("keydown", (event) => this.onKeyDown(event));
    this.options.canvas.addEventListener("click", (event) => this.onCanvasClick(event));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.send({ type: "pause", reason: "hidden" });
    });
    window.addEventListener("resize", () => this.checkViewport());
  }

  private frame(now: number): void {
    const dt = Math.min(MAX_FRAME_MS, now - this.lastFrame);
    this.lastFrame = now;
    if (this.phase === "playing") {
      this.state = tick(this.state, dt, this.ctx);
      if (this.state.status === "stageClear" || this.state.status === "gameOver") this.finishGame();
    }
    this.renderer.render(this.state, this.theme);
    this.hud.update(this.state, Math.max(this.readBest(), this.state.score), this.theme);
    this.syncView();
    requestAnimationFrame((next) => this.frame(next));
  }
}
