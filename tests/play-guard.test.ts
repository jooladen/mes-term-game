import { describe, expect, it } from "vitest";
import { SoundEngine } from "../src/audio/sound-engine";
import { COUNTDOWN_MS } from "../src/core/constants";
import { deriveEvents, type GameEvent } from "../src/core/events";
import { applyCommand, createGame, tick, type GameContext } from "../src/core/game-state";
import { classicFall } from "../src/core/modes/classic-fall";
import { createRng } from "../src/core/rng";
import { isTyping, keyOf, keyToAction } from "../src/platform/input";
import { setLanguage, setTouch, t } from "../src/ui/i18n";
import { makeQuestion } from "./helpers";

// Design play-guard — 조작·화면 지킴이 (gap-hunt 묶음 A)
const ctx: GameContext = { rng: createRng(7), mode: classicFall };
const types = (events: GameEvent[]): string[] => events.map((event) => event.type);

describe("PG-04 한글 입력 상태에서도 게임 키", () => {
  it("영문 입력이면 key 그대로", () => {
    expect(keyOf("c", "KeyC")).toBe("c");
    expect(keyOf("Enter", "Enter")).toBe("Enter");
    expect(keyOf("ArrowLeft", "ArrowLeft")).toBe("ArrowLeft");
  });

  it("한글 자모·Process면 자판 위치로 되찾아 C·P·숫자·스페이스가 먹는다", () => {
    expect(keyToAction(keyOf("ㅊ", "KeyC"))).toEqual({ command: { type: "openCard" } });
    expect(keyToAction(keyOf("ㅔ", "KeyP"))).toEqual({ ui: "togglePause" });
    expect(keyToAction(keyOf("Process", "KeyP"))).toEqual({ ui: "togglePause" });
    expect(keyToAction(keyOf("Process", "Digit2"))).toEqual({ command: { type: "choose", lane: 1 } });
    expect(keyToAction(keyOf("Process", "Space"))).toEqual({ command: { type: "drop" } });
    expect(keyToAction(keyOf("Process", "Enter"))).toEqual({ ui: "start" });
  });

  it("code가 없으면(일부 기기) key 그대로", () => {
    expect(keyOf("ㅊ", "")).toBe("ㅊ");
  });
});

describe("PG-01 입력칸에 쓰는 중이면 게임 키로 가로채지 않음", () => {
  it("INPUT·TEXTAREA·SELECT·글 편집 칸", () => {
    for (const tagName of ["INPUT", "TEXTAREA", "SELECT"]) expect(isTyping({ tagName } as unknown as EventTarget)).toBe(true);
    expect(isTyping({ tagName: "DIV", isContentEditable: true } as unknown as EventTarget)).toBe(true);
  });

  it("버튼·캔버스·문서 전체는 게임 키", () => {
    expect(isTyping({ tagName: "BUTTON" } as unknown as EventTarget)).toBe(false);
    expect(isTyping({ tagName: "CANVAS" } as unknown as EventTarget)).toBe(false);
    expect(isTyping(null)).toBe(false);
  });
});

describe("PG-09 일시정지 뒤 3-2-1이 끝나도 새 블록 소리는 안 냄", () => {
  it("같은 블록이 이어질 때는 spawn 없이 시작 신호만", () => {
    const falling = tick(tick(createGame([makeQuestion("a"), makeQuestion("b")], createRng(1)), COUNTDOWN_MS, ctx), 300, ctx);
    const resumed = applyCommand(applyCommand(falling, { type: "pause", reason: "user" }, ctx), { type: "resume" }, ctx);
    const going = tick(resumed, COUNTDOWN_MS, ctx);
    expect(types(deriveEvents(resumed, going))).toEqual(["countdownTick"]);
  });

  it("판 처음 카운트다운이 끝나면 지금처럼 새 블록 소리", () => {
    const game = createGame([makeQuestion("a")], createRng(1));
    expect(types(deriveEvents(game, tick(game, COUNTDOWN_MS, ctx)))).toContain("spawn");
  });
});

describe("PG-05 소리 켜기/끄기", () => {
  it("toggle은 바뀐 값을 돌려주고, 배경음악을 끄면 멈춘다", () => {
    const sound = new SoundEngine({ sfx: true, bgm: true }, () => null);
    expect(sound.toggle("sfx")).toBe(false);
    expect(sound.enabled).toEqual({ sfx: false, bgm: true });
    expect(sound.toggle("bgm")).toBe(false);
    expect(sound.bgmPlaying).toBe(false);
    sound.stopBgm();
    expect(sound.bgmPlaying).toBe(false);
  });
});

describe("PG-03 · PG-07 문구", () => {
  it("일시정지에 나가기, 휴대폰 가로면 세로로 돌려 달라고", () => {
    setLanguage("ko");
    expect(t("pause.quit")).toBe("그만하고 나가기");
    setTouch(true);
    expect(t("tooSmall.message", { width: 320, height: 480 })).toBe("휴대폰을 세로로 돌려 주세요");
    setTouch(false);
    expect(t("tooSmall.message", { width: 320, height: 480 })).toContain("320 × 480");
    setLanguage("en");
    expect(t("pause.quit")).toBe("Quit this round");
    setLanguage("ko");
  });
});
