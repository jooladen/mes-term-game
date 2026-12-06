import { MAX_FRAME_MS, MUSIC_STATUSES, NO_REPEAT_COMMANDS, PERCENT, idleState, type AppOptions } from "./app-config";
import { uiIntent, type UiIntent } from "./app-input";
import { overlayDeps, type AppActions } from "./app-overlay";
import { SoundEngine } from "./audio/sound-engine";
import { MIN_VIEWPORT } from "./core/constants";
import { deriveEvents } from "./core/events";
import { applyCommand, createGame, tick, type GameContext } from "./core/game-state";
import { classicFall } from "./core/modes/classic-fall";
import type { GameMode } from "./core/modes/game-mode";
import type { Command, GameState, Question, Theme } from "./core/types";
import { EndBeat } from "./end-beat";
import { createEndSummary } from "./end-summary";
import { remainingQuestions, roundOver } from "./core/progress";
import { MapMode, nodeTemplates, type RoundSpec } from "./map-mode";
import { PackSession } from "./pack-session";
import { isTyping, keyOf, keyToAction, type UiAction } from "./platform/input";
import { switchLanguage } from "./platform/language";
import { STORAGE_KEYS } from "./platform/storage";
import { createAttract, updateAttract, type AttractBlock } from "./render/attract";
import { CanvasRenderer } from "./render/canvas-renderer";
import { CONFETTI_COUNT, REDUCED_MOTION_SCALE, applyEvent, confetti, createEffects, updateEffects, type Effects } from "./render/effects";
import { CANVAS, hitTest } from "./render/layout";
import { showOverlay, type EndSummary } from "./ui/dom";
import { preloadFonts } from "./ui/fonts";
import { Hud } from "./ui/hud";
import { badgeLabels, promptTemplates, t } from "./ui/i18n";
import { buildOverlay, viewKeyFor, type Phase } from "./ui/overlay-views";
import { applyTheme, loadTheme, toggleTheme } from "./ui/theme";

export type { AppOptions } from "./app-config";

/** 화면 흐름: 공장 지도 → 칸 플레이 → 결과 → 지도 (연습장: 팩·판 고르기 → 플레이). 규칙은 core, 지도 진행은 MapMode */
export class GameApp {
  private readonly renderer: CanvasRenderer;
  private readonly hud: Hud;
  private readonly session: PackSession;
  private readonly mapMode: MapMode | null;
  private readonly mode: GameMode;
  private readonly sound: SoundEngine;
  private readonly motionScale: number;
  private attract: AttractBlock[] = [];
  private theme: Theme;
  private phase: Phase;
  private round: RoundSpec = { kind: "stage" };
  private ctx: GameContext;
  private state: GameState = idleState();
  private prevState: GameState = this.state;
  private effects: Effects = createEffects();
  private summary: EndSummary | null = null;
  private reviewCardId: string | null = null;
  private dexOpen = false;
  private dexCardId: string | null = null;
  private celebrate = false;
  private tooSmall = false;
  private currentView = "";
  private lastFrame = 0;
  private readonly beat = new EndBeat();

  constructor(private readonly options: AppOptions) {
    const { storage, canvas } = options;
    this.mode = options.mode ?? classicFall;
    this.session = new PackSession(options.packs, storage, { title: t("gameTitle"), tagline: t("start.lead") });
    this.mapMode = MapMode.from(options.packs, storage);
    this.phase = this.mapMode ? "map" : "start";
    this.renderer = new CanvasRenderer(canvas, badgeLabels());
    this.sound = new SoundEngine({ sfx: storage.get(STORAGE_KEYS.sfx) !== "off", bgm: storage.get(STORAGE_KEYS.bgm) !== "off" });
    this.motionScale = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? REDUCED_MOTION_SCALE : 1;
    this.theme = loadTheme(storage);
    this.ctx = { rng: Math.random, mode: this.mode };
    this.hud = new Hud("", {
      onToggleTheme: () => (this.theme = toggleTheme(this.theme, storage)),
      onToggleSfx: () => storage.set(STORAGE_KEYS.sfx, this.sound.toggle("sfx") ? "on" : "off"),
      onToggleBgm: () => storage.set(STORAGE_KEYS.bgm, this.sound.toggle("bgm") ? "on" : "off"),
      onTogglePause: () => this.handleUi("togglePause"),
      onToggleLanguage: () => switchLanguage(storage, options.language ?? "ko"),
    }, options.language ?? "ko");
    this.applySelection();
  }

  /** 고른 팩·판을 화면에 반영 — 칸 아이콘, 대기 블록, 제목, 글꼴 */
  private applySelection(): void {
    const content = this.session.content;
    this.renderer.setChoiceIcons(content.icons);
    this.attract = createAttract(content.attractLabels, Math.random);
    this.hud.setStageTitle(this.phase === "map" ? t("map.title") : `${content.pack.title} · ${content.stageTitle}`);
    document.title = `${content.brand.title} · ${this.phase === "map" ? t("map.title") : content.brand.subtitle}`;
    preloadFonts([JSON.stringify(this.session.loaded), JSON.stringify(this.mapMode?.loaded ?? ""), content.brand.tagline]);
  }

  run(): void {
    applyTheme(this.theme);
    this.bindEvents();
    this.checkViewport();
    this.lastFrame = performance.now();
    requestAnimationFrame((now) => this.frame(now));
  }

  private roundQuestions(spec: RoundSpec): Question[] {
    if (spec.kind !== "stage") return this.mapMode?.buildRound(spec, nodeTemplates(), Math.random) ?? [];
    const content = this.session.content;
    return this.mode.buildRound({ terms: content.terms, authored: content.authored, categories: content.pack.categories, templates: promptTemplates(), rng: Math.random }).questions;
  }

  /** 판 시작 — 낼 문제가 없으면(예: 오늘 복습을 다 끝냄) 시작하지 않고 false */
  private startRound(spec: RoundSpec): boolean {
    const questions = this.roundQuestions(spec);
    if (questions.length === 0) return false;
    this.round = spec;
    this.ctx = { rng: Math.random, mode: this.mode };
    this.state = createGame(questions, Math.random);
    // 이전 판의 바닥·점수와 비교하지 않도록 "빈 판 → 카운트다운"으로 시작한다
    this.prevState = { ...this.state, status: "stageClear" };
    this.effects = createEffects();
    Object.assign(this, { phase: "playing", summary: null, reviewCardId: null, dexOpen: false, dexCardId: null });
    document.body.dataset.round = spec.kind; // 사건 판 = 보스 판 연출 (styles.css, Design fun-pack 3장)
    const content = this.session.content;
    // 지도 판의 보기는 분류가 아니므로 칸 아이콘을 끈다 (연습장으로 돌아가면 applySelection이 되살린다)
    this.renderer.setChoiceIcons(spec.kind === "stage" ? content.icons : new Map());
    this.hud.setStageTitle(spec.kind === "stage" ? `${content.pack.title} · ${this.roundName()}` : `${t("map.title")} · ${this.roundName()}`);
    return true;
  }

  /** 지금 판 이름 — 연습장 판 제목 · 칸 이름 · 사건 제목 · "🔁 복습" (HUD·끝 한 박자·결과 제목) */
  private roundName(): string {
    return this.round.kind === "stage" ? this.session.content.stageTitle : (this.mapMode?.roundTitle(this.round) ?? "");
  }

  /** 판이 끝나면 1초 동안 크게 알린 뒤 결과 창 — "화면이 죽는 느낌" 방지 (Design round-feedback 2장) */
  private endBeat(now: number): void {
    const cleared = this.state.status === "stageClear";
    if (!this.beat.active) this.beat.start(cleared ? t("beat.clear", { title: this.roundName() }) : t("beat.over"), now);
    else if (this.beat.done(now)) {
      this.beat.clear();
      this.finishGame();
    }
  }

  /** 지도 또는 연습장 타이틀로 돌아간다 */
  private goHome(phase: "map" | "start"): void {
    Object.assign(this, { phase, summary: null, reviewCardId: null, dexOpen: false, dexCardId: null });
    delete document.body.dataset.round;
    this.state = idleState();
    this.prevState = this.state;
    this.effects = createEffects();
    this.applySelection();
    if (phase === "map" && this.celebrate) {
      this.celebrate = false;
      this.effects = confetti(this.effects, Math.round(CONFETTI_COUNT * this.motionScale), Math.random);
      this.sound.play({ type: "stageClear" });
    }
  }

  private finishGame(): void {
    const isStage = this.round.kind === "stage";
    const summary = createEndSummary(this.state, isStage ? this.session.readBest() : 0, isStage ? this.session.labels() : (this.mapMode?.labels() ?? new Map()));
    // 틀린(힌트 본) 카드는 복습 상자로, 복습 판이면 결과 반영 (Design review-deck 3장)
    this.mapMode?.afterRound(this.round, this.session.content.pack.id, this.state.wrongCardIds);
    if (isStage) this.session.recordResult(summary.score, summary.grade);
    else {
      this.celebrate = this.mapMode?.record(this.round, summary.accuracyPercent / PERCENT, summary.cleared) ?? false;
      Object.assign(summary, { newBest: false, note: this.mapMode?.resultNote(this.round, summary.accuracyPercent / PERCENT, summary.cleared), meeting: this.mapMode?.meetingFor(this.round, summary.cleared) });
    }
    summary.title = this.roundName();
    // 판 클리어는 이벤트로 꽃가루가 나오므로, 연습장 게임 오버 신기록일 때만 여기서 뿌린다
    if (isStage && summary.newBest && !summary.cleared) {
      this.effects = confetti(this.effects, Math.round(CONFETTI_COUNT * this.motionScale), Math.random);
    }
    this.summary = summary;
    this.phase = "ended";
  }

  private send(command: Command): void {
    if (this.phase === "playing") this.state = applyCommand(this.state, command, this.ctx);
  }

  private readonly actions: AppActions = {
    startRound: (spec) => this.startRound(spec),
    startNext: () => {
      const spec = this.mapMode?.nextSpec();
      if (spec) this.startRound(spec);
    },
    // 오늘 복습을 다 해서 다시 할 카드가 없으면 지도로 (Design review-deck 4장)
    retry: () => void (this.startRound(this.round) || this.actions.leaveEnd()),
    leaveEnd: () => this.goHome(this.round.kind === "stage" || !this.mapMode ? "start" : "map"),
    goPractice: () => this.goHome("start"),
    toMap: () => this.goHome("map"),
    setReview: (cardId) => (this.reviewCardId = cardId),
    setDex: (open) => (this.dexOpen = open),
    setDexCard: (cardId) => (this.dexCardId = cardId),
    selectPack: (index) => this.session.selectPack(index) && this.applySelection(),
    selectStage: (stage) => this.session.selectStage(stage) && this.applySelection(),
    closeCard: () => this.send({ type: "closeCard" }),
    resume: () => this.send({ type: "resume" }),
    playSound: (kind) => this.sound.play(kind === "token" ? { type: "spawn" } : { type: "comboMilestone", combo: 5 }),
  };

  /** 화면별 키 — 할 일은 `uiIntent`(순수)가 고르고 여기서는 실행만 (Design round-feedback 4장) */
  private handleUi(action: UiAction): void {
    const intent = uiIntent(action, {
      phase: this.phase, reviewOpen: this.reviewCardId !== null, dexOpen: this.dexOpen, dexCardOpen: this.dexCardId !== null,
      cardPause: this.state.pause?.reason === "card", hasMap: this.mapMode !== null,
    });
    if (intent) this.intents[intent]();
  }

  private readonly intents: Record<UiIntent, () => void> = {
    closeReview: () => (this.reviewCardId = null),
    retry: () => this.actions.retry(),
    leaveEnd: () => this.actions.leaveEnd(),
    closeDexCard: () => (this.dexCardId = null),
    closeDex: () => (this.dexOpen = false),
    next: () => this.actions.startNext(),
    startStage: () => this.startRound({ kind: "stage" }),
    toMap: () => this.actions.toMap(),
    closeCard: () => this.send({ type: "closeCard" }),
    togglePause: () => this.send(this.state.status === "paused" ? { type: "resume" } : { type: "pause", reason: "user" }),
  };

  private syncView(): void {
    const view = viewKeyFor({
      tooSmall: this.tooSmall, phase: this.phase, reviewCardId: this.reviewCardId, state: this.state,
      titleKey: this.session.titleKey, mapKey: this.mapMode?.viewKey ?? "", dexOpen: this.dexOpen, dexCardId: this.dexCardId, beat: this.beat.text,
    });
    if (view === this.currentView) return;
    this.currentView = view;
    const context = { phase: this.phase, session: this.session, mapMode: this.mapMode, round: this.round, summary: this.summary };
    showOverlay(this.options.overlay, buildOverlay(view, overlayDeps(context, this.actions)));
  }

  private checkViewport(): void {
    this.tooSmall = window.innerWidth < MIN_VIEWPORT.width || window.innerHeight < MIN_VIEWPORT.height;
    this.renderer.resize(); // 확대 배율이 바뀌면 그림판 해상도도 다시 — 글자가 흐려지지 않게 (Design gap-c 4장)
    if (this.tooSmall) this.send({ type: "pause", reason: "user" });
  }

  private onKeyDown(event: KeyboardEvent): void {
    const action = keyToAction(keyOf(event.key, event.code));
    if (!action || isTyping(event.target)) return;
    event.preventDefault();
    if (this.tooSmall) return;
    if ("ui" in action) return void (!event.repeat && this.handleUi(action.ui)); // 꾹 눌러도 한 번 (Design gap-c 4장)
    if (this.phase === "start") return void (this.session.titleCommand(action.command) && this.applySelection());
    if (event.repeat && NO_REPEAT_COMMANDS.has(action.command.type)) return;
    this.send(action.command);
  }

  private onCanvasClick(event: MouseEvent): void {
    const rect = this.options.canvas.getBoundingClientRect();
    const hit = hitTest(this.state, ((event.clientX - rect.left) / rect.width) * CANVAS.width, ((event.clientY - rect.top) / rect.height) * CANVAS.height);
    if (hit) this.send(hit.kind === "card" ? { type: "openCard" } : { type: "choose", lane: hit.lane });
  }

  private bindEvents(): void {
    // 브라우저는 사용자 입력이 있어야 소리를 허용하므로 첫 입력 때 소리를 깨운다
    window.addEventListener("keydown", () => this.sound.unlock());
    window.addEventListener("pointerdown", () => this.sound.unlock());
    window.addEventListener("keydown", (event) => this.onKeyDown(event));
    this.options.canvas.addEventListener("click", (event) => this.onCanvasClick(event));
    document.addEventListener("visibilitychange", () => document.hidden && this.leavePage());
    window.addEventListener("blur", () => this.leavePage());
    window.addEventListener("resize", () => this.checkViewport());
  }

  /** 탭·앱·창을 떠나면 멈추고 음악도 끈다 — 숨긴 탭은 그리기가 멈춰 음악이 스스로 안 꺼짐 (Design play-guard 3장) */
  private leavePage(): void {
    this.send({ type: "pause", reason: "hidden" });
    this.sound.stopBgm();
  }

  private frame(now: number): void {
    const dt = Math.min(MAX_FRAME_MS, now - this.lastFrame);
    this.lastFrame = now;
    if (this.phase === "playing") {
      this.state = tick(this.state, dt, this.ctx);
      this.react();
      if (this.state.status === "stageClear" || this.state.status === "gameOver") this.endBeat(now);
    }
    const idle = this.phase === "start" || this.phase === "map";
    this.effects = updateEffects(this.effects, dt);
    if (idle && this.motionScale === 1) this.attract = updateAttract(this.attract, dt, this.session.content.attractLabels, Math.random); // 움직임 줄이기면 제자리
    this.sound.updateBgm(this.phase === "playing" && MUSIC_STATUSES.has(this.state.status), this.state.speedMultiplier);
    this.renderer.render({ state: this.state, theme: this.theme, effects: this.effects, motionScale: this.motionScale, nowMs: now, ...(idle ? { attract: this.attract } : {}) });
    const { sfx, bgm } = this.sound.enabled;
    const best = this.round.kind === "stage" ? Math.max(this.session.readBest(), this.state.score) : this.state.score;
    this.hud.update({ state: this.state, best, theme: this.theme, sfx, bgm, playing: this.phase === "playing", remaining: roundOver(this.state) ? 0 : remainingQuestions(this.state) });
    this.syncView();
    requestAnimationFrame((next) => this.frame(next));
  }

  /** 지난 프레임 이후 일어난 일에 소리·연출로 반응하고, 힌트 없이 맞힌 카드는 도감에 모은다 */
  private react(): void {
    for (const event of deriveEvents(this.prevState, this.state)) {
      this.sound.play(event);
      this.effects = applyEvent(this.effects, event, this.state, this.motionScale, Math.random);
      const cardId = this.state.current?.question.cardId;
      if (event.type === "land" && event.correct && !event.hinted && cardId) this.mapMode?.collectFrom(this.round, this.session.content.pack.id, cardId);
    }
    this.prevState = this.state;
  }
}
