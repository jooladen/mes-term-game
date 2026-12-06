import type { GameEvent } from "../core/events";
import { barNotes, bgmBpm, secondsPerBar } from "./bgm";
import { notesFor, type Note } from "./sfx";

const MASTER_GAIN = 0.5;
const SFX_GAIN = 1;
const BGM_GAIN = 0.55;
/** 예약 재생: 이만큼 앞의 음까지 미리 걸어 둔다 (끊김 방지, Design 4.2) */
const LOOKAHEAD_SEC = 0.1;
const SCHEDULER_INTERVAL_MS = 25;
const ATTACK_SEC = 0.005;
const RELEASE_TAIL_SEC = 0.02;
const SILENT_GAIN = 0.0001;

type Pending = { note: Note; at: number };

export type SoundSettings = { sfx: boolean; bgm: boolean };

/**
 * Web Audio 합성 엔진. 음원 파일 없이 오실레이터로 소리를 만든다.
 * Web Audio가 없거나 막혀 있으면 아무 소리 없이 넘어간다 (게임은 정상 동작).
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private bgmBus: GainNode | null = null;
  private bgmTimer: ReturnType<typeof setInterval> | null = null;
  private pending: Pending[] = [];
  private barIndex = 0;
  private nextBarAt = 0;
  private bpm = bgmBpm(1);

  constructor(
    private settings: SoundSettings,
    private readonly createContext: () => AudioContext | null = () =>
      typeof AudioContext === "undefined" ? null : new AudioContext(),
  ) {}

  get enabled(): SoundSettings {
    return { ...this.settings };
  }

  /** 브라우저 자동재생 제한 때문에 첫 키 입력·클릭에서 호출한다 */
  unlock(): void {
    if (!this.ctx) this.initContext();
    if (this.ctx?.state === "suspended") void this.ctx.resume();
  }

  private initContext(): void {
    try {
      this.ctx = this.createContext();
    } catch {
      this.ctx = null;
    }
    if (!this.ctx) return;
    const master = this.ctx.createGain();
    master.gain.value = MASTER_GAIN;
    master.connect(this.ctx.destination);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = SFX_GAIN;
    this.sfxBus.connect(master);
    this.bgmBus = this.ctx.createGain();
    this.bgmBus.gain.value = BGM_GAIN;
    this.bgmBus.connect(master);
  }

  play(event: GameEvent): void {
    if (!this.settings.sfx || !this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    for (const note of notesFor(event)) this.schedule(note, now + note.start, this.sfxBus);
  }

  private schedule(note: Note, at: number, bus: GainNode): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const envelope = ctx.createGain();
    osc.type = note.wave;
    osc.frequency.setValueAtTime(note.freq, at);
    if (note.slideTo) osc.frequency.exponentialRampToValueAtTime(note.slideTo, at + note.duration);
    envelope.gain.setValueAtTime(SILENT_GAIN, at);
    envelope.gain.linearRampToValueAtTime(note.gain, at + ATTACK_SEC);
    envelope.gain.exponentialRampToValueAtTime(SILENT_GAIN, at + note.duration);
    osc.connect(envelope);
    envelope.connect(bus);
    osc.start(at);
    osc.stop(at + note.duration + RELEASE_TAIL_SEC);
  }

  setSfx(on: boolean): void {
    this.settings = { ...this.settings, sfx: on };
  }

  setBgm(on: boolean): void {
    this.settings = { ...this.settings, bgm: on };
    if (!on) this.stopBgm();
  }

  /** 효과음·배경음 켜기/끄기 — 바뀐 값을 돌려준다 (저장은 부르는 쪽) */
  toggle(kind: keyof SoundSettings): boolean {
    const next = !this.settings[kind];
    if (kind === "sfx") this.setSfx(next);
    else this.setBgm(next);
    return next;
  }

  /** 매 프레임 호출 — 플레이 중이면 배경음악을 이어 가고 속도에 맞춰 템포를 바꾼다 */
  updateBgm(playing: boolean, speedMultiplier: number): void {
    this.bpm = bgmBpm(speedMultiplier);
    if (playing && this.settings.bgm && this.ctx && this.ctx.state === "running") this.startBgm();
    else this.stopBgm();
  }

  get bgmPlaying(): boolean {
    return this.bgmTimer !== null;
  }

  private startBgm(): void {
    if (this.bgmTimer || !this.ctx) return;
    this.nextBarAt = this.ctx.currentTime + LOOKAHEAD_SEC;
    this.pending = [];
    this.bgmTimer = setInterval(() => this.pumpBgm(), SCHEDULER_INTERVAL_MS);
  }

  /** 탭을 숨기면 그리기가 멈춰 updateBgm이 안 불리므로 앱이 직접 끈다 (Design play-guard 3장) */
  stopBgm(): void {
    if (!this.bgmTimer) return;
    clearInterval(this.bgmTimer);
    this.bgmTimer = null;
    this.pending = [];
  }

  private pumpBgm(): void {
    const ctx = this.ctx;
    const bus = this.bgmBus;
    if (!ctx || !bus) return;
    const horizon = ctx.currentTime + LOOKAHEAD_SEC;
    if (this.nextBarAt < horizon + LOOKAHEAD_SEC) {
      const barStart = this.nextBarAt;
      this.pending.push(...barNotes(this.barIndex, this.bpm).map((note) => ({ note, at: barStart + note.start })));
      this.nextBarAt += secondsPerBar(this.bpm);
      this.barIndex += 1;
    }
    const due = this.pending.filter((item) => item.at < horizon);
    this.pending = this.pending.filter((item) => item.at >= horizon);
    due.forEach((item) => this.schedule(item.note, Math.max(item.at, ctx.currentTime), bus));
  }
}
