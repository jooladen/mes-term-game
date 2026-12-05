import { SoundEngine } from "./audio/sound-engine";
import { termsForStage } from "./content-loader/load-pack";
import { createEndSummary } from "./end-summary";
import { MIN_VIEWPORT } from "./core/constants";
import { deriveEvents } from "./core/events";
import { applyCommand, createGame, tick, type GameContext } from "./core/game-state";
import { classicFall } from "./core/modes/classic-fall";
import type { GameMode } from "./core/modes/game-mode";
import type { Command, GameState, Pack, Term, Theme } from "./core/types";
import { keyToAction, type UiAction } from "./platform/input";
import { STORAGE_KEYS, type StoragePort } from "./platform/storage";
import { CanvasRenderer } from "./render/canvas-renderer";
import {
  CONFETTI_COUNT,
  REDUCED_MOTION_SCALE,
  applyEvent,
  confetti,
  createEffects,
  updateEffects,
  type Effects,
} from "./render/effects";
import { createAttract, updateAttract, type AttractBlock } from "./render/attract";
import { CANVAS, hitTest } from "./render/layout";
import { categoryIcons, resolveBrand, type ResolvedBrand } from "./ui/branding";
import { showOverlay, type EndSummary } from "./ui/dom";
import { preloadFonts } from "./ui/fonts";
import { Hud } from "./ui/hud";
import { promptTemplates, t } from "./ui/i18n";
import { buildOverlay, viewKeyFor, type Phase } from "./ui/overlay-views";
import { applyTheme, loadTheme, toggleTheme } from "./ui/theme";

/** 탭 복귀 등으로 프레임 간격이 크게 벌어져도 블록이 순간이동하지 않게 자른다 */
const MAX_FRAME_MS = 100;
/** 키를 누르고 있을 때 착지·카드 명령이 연달아 들어가지 않게 반복 입력을 막는다 */
const NO_REPEAT_COMMANDS: ReadonlySet<Command["type"]> = new Set(["drop", "choose", "openCard"]);

/** 배경음악이 흐르는 상태 — 일시정지·카드·종료에서는 멈춘다 */
const MUSIC_STATUSES: ReadonlySet<GameState["status"]> = new Set(["countdown", "falling", "resolving"]);

/** 시작 화면 뒤 Canvas에 그릴 빈 판 (카운트다운 숫자가 나오지 않는 상태) */
function idleState(): GameState {
  return { ...createGame([], Math.random), status: "stageClear" };
}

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
  private readonly sound: SoundEngine;
  /** 움직임 줄이기 설정이면 파편·꽃가루를 줄이고 흔들림을 끈다 */
  private readonly motionScale: number;
  private readonly brand: ResolvedBrand;
  private readonly attractLabels: string[];
  private attract: AttractBlock[];

  private theme: Theme;
  private phase: Phase = "start";
  private ctx: GameContext;
  private state: GameState;
  private prevState: GameState;
  private effects: Effects = createEffects();
  private summary: EndSummary | null = null;
  private reviewTermId: string | null = null;
  private tooSmall = false;
  private currentView = "";
  private lastFrame = 0;

  constructor(private readonly options: AppOptions) {
    const { pack, terms, stage, storage, canvas } = options;
    this.mode = options.mode ?? classicFall;
    this.renderer = new CanvasRenderer(
      canvas,
      { classify: t("badge.classify"), input: t("badge.input"), output: t("badge.output") },
      categoryIcons(pack.categories),
    );
    this.brand = resolveBrand(pack, { title: t("gameTitle"), tagline: t("start.lead") });
    this.sound = new SoundEngine({
      sfx: storage.get(STORAGE_KEYS.sfx) !== "off",
      bgm: storage.get(STORAGE_KEYS.bgm) !== "off",
    });
    this.motionScale = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? REDUCED_MOTION_SCALE : 1;
    this.stageTerms = termsForStage(terms, stage);
    this.attractLabels = this.stageTerms.map((term) => term.name);
    this.attract = createAttract(this.attractLabels, Math.random);
    this.stageTitle = pack.stages.find((item) => item.stage === stage)?.title ?? "";
    this.bestKey = STORAGE_KEYS.best(pack.id, stage);
    this.termById = new Map(terms.map((term) => [term.id, term]));
    this.theme = loadTheme(storage);
    this.ctx = { rng: Math.random, mode: this.mode };
    this.state = idleState();
    this.prevState = this.state;
    this.hud = new Hud(this.stageTitle, {
      onToggleTheme: () => this.toggleTheme(),
      onToggleSfx: () => this.toggleSound("sfx"),
      onToggleBgm: () => this.toggleSound("bgm"),
    });
  }

  private toggleSound(kind: "sfx" | "bgm"): void {
    const next = !this.sound.enabled[kind];
    if (kind === "sfx") this.sound.setSfx(next);
    else this.sound.setBgm(next);
    this.options.storage.set(STORAGE_KEYS[kind], next ? "on" : "off");
  }

  run(): void {
    applyTheme(this.theme);
    document.title = `${this.brand.title} · ${this.brand.subtitle}`;
    // Canvas 글자도 내장 글꼴로 보이도록 팩·화면 문구의 글자를 미리 내려받는다
    preloadFonts([JSON.stringify(this.options.pack), JSON.stringify(this.stageTerms), this.brand.tagline]);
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
    // 이전 판의 바닥·점수와 비교하지 않도록 "빈 판 → 카운트다운"으로 시작한다
    this.prevState = { ...this.state, status: "stageClear" };
    this.effects = createEffects();
    this.phase = "playing";
    this.summary = null;
    this.reviewTermId = null;
  }

  private finishGame(): void {
    const summary = createEndSummary(this.state, this.readBest(), this.termById);
    if (summary.newBest) this.options.storage.set(this.bestKey, String(summary.score));
    // 판 클리어는 이벤트로 꽃가루가 나오므로, 게임 오버 신기록일 때만 여기서 뿌린다
    if (summary.newBest && !summary.cleared) {
      this.effects = confetti(this.effects, Math.round(CONFETTI_COUNT * this.motionScale), Math.random);
    }
    this.summary = summary;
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

  private syncView(): void {
    const view = viewKeyFor({ tooSmall: this.tooSmall, phase: this.phase, reviewTermId: this.reviewTermId, state: this.state });
    if (view === this.currentView) return;
    this.currentView = view;
    showOverlay(
      this.options.overlay,
      buildOverlay(view, {
        termById: this.termById,
        categories: this.options.pack.categories,
        summary: this.summary,
        title: { brand: this.brand, stageTitle: this.stageTitle, best: this.readBest() },
        onStart: () => this.startGame(),
        onReview: (termId) => (this.reviewTermId = termId),
        onCloseReview: () => (this.reviewTermId = null),
        onCloseCard: () => this.send({ type: "closeCard" }),
        onResume: () => this.send({ type: "resume" }),
      }),
    );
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
    // 브라우저는 사용자 입력이 있어야 소리를 허용하므로 첫 입력 때 소리를 깨운다
    window.addEventListener("keydown", () => this.sound.unlock());
    window.addEventListener("pointerdown", () => this.sound.unlock());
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
      this.react();
      if (this.state.status === "stageClear" || this.state.status === "gameOver") this.finishGame();
    }
    this.effects = updateEffects(this.effects, dt);
    if (this.phase === "start") this.attract = updateAttract(this.attract, dt, this.attractLabels, Math.random);
    this.sound.updateBgm(this.phase === "playing" && MUSIC_STATUSES.has(this.state.status), this.state.speedMultiplier);
    this.renderer.render({
      state: this.state,
      theme: this.theme,
      effects: this.effects,
      motionScale: this.motionScale,
      nowMs: now,
      ...(this.phase === "start" ? { attract: this.attract } : {}),
    });
    const { sfx, bgm } = this.sound.enabled;
    this.hud.update({ state: this.state, best: Math.max(this.readBest(), this.state.score), theme: this.theme, sfx, bgm });
    this.syncView();
    requestAnimationFrame((next) => this.frame(next));
  }

  /** 지난 프레임 이후 일어난 일(이벤트)에 소리와 연출로 반응한다 (Design game-polish 1장) */
  private react(): void {
    for (const event of deriveEvents(this.prevState, this.state)) {
      this.sound.play(event);
      this.effects = applyEvent(this.effects, event, this.state, this.motionScale, Math.random);
    }
    this.prevState = this.state;
  }
}
