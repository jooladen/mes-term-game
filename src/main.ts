import { GameApp } from "./app";
import { loadBundledPacks } from "./content-loader/bundled-packs";
import { packsForLanguage } from "./content-loader/registry";
import { STORAGE_KEYS, createBrowserStorage } from "./platform/storage";
import { errorScreen, showOverlay } from "./ui/dom";
import { requireElement } from "./ui/hud";
import { detectLanguage, setLanguage, setTouch } from "./ui/i18n";

const overlay = requireElement<HTMLDivElement>("overlay");
const storage = createBrowserStorage(() => window.localStorage);
// 언어는 시작할 때 한 번 정한다 — 바꾸면 저장 후 새로 고침 (Design english-edition 1장)
const language = detectLanguage(storage.get(STORAGE_KEYS.lang), navigator.language);
setLanguage(language);
// 손가락 기기(휴대폰·태블릿)는 "(Esc)" 같은 키보드 안내 대신 터치 문구 (Design clarity-pass 3장)
setTouch(window.matchMedia("(pointer: coarse)").matches);
document.documentElement.lang = language;
// content/packs/* 의 모든 팩을 읽는다 — 팩 폴더를 추가하면 타이틀 선반에 자동으로 나타난다
const loaded = loadBundledPacks();

if (loaded.ok) {
  new GameApp({
    packs: packsForLanguage(loaded.packs, language),
    storage,
    canvas: requireElement<HTMLCanvasElement>("game"),
    overlay,
    language,
  }).run();
} else {
  showOverlay(overlay, errorScreen(loaded.errors));
}
