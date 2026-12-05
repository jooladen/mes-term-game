import { GameApp } from "./app";
import { loadBundledPacks } from "./content-loader/bundled-packs";
import { createBrowserStorage } from "./platform/storage";
import { errorScreen, showOverlay } from "./ui/dom";
import { requireElement } from "./ui/hud";

const overlay = requireElement<HTMLDivElement>("overlay");
// content/packs/* 의 모든 팩을 읽는다 — 팩 폴더를 추가하면 타이틀 선반에 자동으로 나타난다
const loaded = loadBundledPacks();

if (loaded.ok) {
  new GameApp({
    packs: loaded.packs,
    storage: createBrowserStorage(() => window.localStorage),
    canvas: requireElement<HTMLCanvasElement>("game"),
    overlay,
  }).run();
} else {
  showOverlay(overlay, errorScreen(loaded.errors));
}
