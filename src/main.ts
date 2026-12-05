import packJson from "../content/packs/mes-basic/pack.json";
import termsJson from "../content/packs/mes-basic/terms.json";
import { GameApp } from "./app";
import { loadPack } from "./content-loader/load-pack";
import { createBrowserStorage } from "./platform/storage";
import { errorScreen, showOverlay } from "./ui/dom";
import { requireElement } from "./ui/hud";

const STAGE = 1;

const overlay = requireElement<HTMLDivElement>("overlay");
const loaded = loadPack(packJson, termsJson);

if (loaded.ok) {
  new GameApp({
    pack: loaded.pack,
    terms: loaded.terms,
    stage: STAGE,
    storage: createBrowserStorage(() => window.localStorage),
    canvas: requireElement<HTMLCanvasElement>("game"),
    overlay,
  }).run();
} else {
  showOverlay(overlay, errorScreen(loaded.errors));
}
