import { describe, expect, it } from "vitest";
import { uiIntent, type UiContext } from "../src/app-input";
import { createGame, tick, applyCommand, type GameContext } from "../src/core/game-state";
import { classicFall } from "../src/core/modes/classic-fall";
import { remainingQuestions, roundOver } from "../src/core/progress";
import { createRng } from "../src/core/rng";
import { END_BEAT_MS, EndBeat } from "../src/end-beat";
import { viewKeyFor } from "../src/ui/overlay-views";
import { makeQuestion } from "./helpers";

const ctx: GameContext = { rng: createRng(1), mode: classicFall };
const COUNTDOWN_MS = 5000;

describe("RF-01 남은 문제 수", () => {
  it("시작은 전체 수, 맞히면 줄고, 틀리면 그대로(다시 들어가서)", () => {
    let state = createGame([makeQuestion("a", 0), makeQuestion("b", 0), makeQuestion("c", 0)], createRng(1));
    expect(remainingQuestions(state)).toBe(3);
    state = tick(state, COUNTDOWN_MS, ctx);
    expect(state.status).toBe("falling");
    expect(remainingQuestions(state)).toBe(3);
    // 맞힘 → 판정 중에도 이미 2
    state = applyCommand(state, { type: "choose", lane: 0 }, ctx);
    expect(state.status).toBe("resolving");
    expect(remainingQuestions(state)).toBe(2);
    state = tick(state, COUNTDOWN_MS, ctx);
    // 틀림 → 덱 뒤로 다시 들어가 2 그대로
    state = applyCommand(state, { type: "choose", lane: 1 }, ctx);
    expect(remainingQuestions(state)).toBe(2);
  });

  it("게임 오버·클리어 순간에 지금 블록을 다시 세지 않는다 (숫자가 1 늘어 보이던 문제)", () => {
    const state = createGame([makeQuestion("a", 0), makeQuestion("b", 0)], createRng(1));
    const falling = tick(state, COUNTDOWN_MS, ctx);
    expect(remainingQuestions(falling)).toBe(2);
    expect(remainingQuestions({ ...falling, status: "gameOver" })).toBe(1);
    expect(roundOver({ ...falling, status: "gameOver" })).toBe(true);
    expect(roundOver(falling)).toBe(false);
  });
});

describe("RF-03 끝 한 박자", () => {
  it("1초 동안 문구, 그 뒤 done", () => {
    const beat = new EndBeat();
    expect(beat.active).toBe(false);
    beat.start("🎉 S3 불출 클리어!", 1000);
    expect(beat.active).toBe(true);
    expect(beat.done(1000 + END_BEAT_MS - 1)).toBe(false);
    expect(beat.done(1000 + END_BEAT_MS)).toBe(true);
    beat.clear();
    expect(beat.text).toBeNull();
  });

  it("오버레이는 한 박자 동안 beat 화면 (창이 작으면 안내가 먼저)", () => {
    const base = { tooSmall: false, phase: "playing" as const, reviewCardId: null, state: createGame([], createRng(1)), titleKey: "x", mapKey: "0", dexOpen: false, dexCardId: null };
    expect(viewKeyFor({ ...base, beat: "🎉 S3 불출 클리어!" })).toBe("beat:🎉 S3 불출 클리어!");
    expect(viewKeyFor({ ...base, beat: null })).toBe("none");
    expect(viewKeyFor({ ...base, tooSmall: true, beat: "x" })).toBe("tooSmall");
  });
});

describe("RF-05 화면 키 (uiIntent) — 예전 handleUi와 같은 동작", () => {
  const ctxOf = (over: Partial<UiContext>): UiContext => ({ phase: "map", reviewOpen: false, dexOpen: false, dexCardOpen: false, cardPause: false, hasMap: true, ...over });

  it("결과: 카드 열림이면 닫기, Enter 다시 하기, Esc 돌아가기", () => {
    expect(uiIntent("start", ctxOf({ phase: "ended", reviewOpen: true }))).toBe("closeReview");
    expect(uiIntent("start", ctxOf({ phase: "ended" }))).toBe("retry");
    expect(uiIntent("escape", ctxOf({ phase: "ended" }))).toBe("leaveEnd");
    expect(uiIntent("togglePause", ctxOf({ phase: "ended" }))).toBeNull();
  });

  it("지도: 도감 카드 → 닫기, 도감은 Esc로만 닫기, 아니면 Enter 다음 칸", () => {
    expect(uiIntent("start", ctxOf({ dexCardOpen: true, dexOpen: true }))).toBe("closeDexCard");
    expect(uiIntent("start", ctxOf({ dexOpen: true }))).toBeNull();
    expect(uiIntent("escape", ctxOf({ dexOpen: true }))).toBe("closeDex");
    expect(uiIntent("start", ctxOf({}))).toBe("next");
    expect(uiIntent("escape", ctxOf({}))).toBeNull();
  });

  it("연습장: Enter 시작, Esc는 지도가 있을 때만 지도로", () => {
    expect(uiIntent("start", ctxOf({ phase: "start" }))).toBe("startStage");
    expect(uiIntent("escape", ctxOf({ phase: "start" }))).toBe("toMap");
    expect(uiIntent("escape", ctxOf({ phase: "start", hasMap: false }))).toBeNull();
  });

  it("플레이: 카드 일시정지면 Enter로 닫기, Esc·P는 일시정지 전환", () => {
    expect(uiIntent("start", ctxOf({ phase: "playing", cardPause: true }))).toBe("closeCard");
    expect(uiIntent("start", ctxOf({ phase: "playing" }))).toBeNull();
    expect(uiIntent("escape", ctxOf({ phase: "playing" }))).toBe("togglePause");
    expect(uiIntent("togglePause", ctxOf({ phase: "playing" }))).toBe("togglePause");
  });
});
