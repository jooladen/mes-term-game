import type { Grade } from "../core/grade";
import type { ResolvedBrand } from "./branding";
import { button, el, panel } from "./dom";
import { t } from "./i18n";

export type ShelfPack = { id: string; title: string; icon: string; stageCount: number };
export type StageButton = { stage: number; title: string; grade: Grade | null };

export type TitleInfo = {
  brand: ResolvedBrand;
  packs: ShelfPack[];
  selectedPack: number;
  stages: StageButton[];
  selectedStage: number;
  best: number;
};

export type TitleHandlers = {
  onSelectPack: (index: number) => void;
  onSelectStage: (stage: number) => void;
  onStart: () => void;
  /** 지도가 있는 배포일 때만 — 연습장에서 지도로 (휴대폰엔 Esc가 없어 버튼이 유일한 길, Design nav-touch 1장) */
  onToMap?: (() => void) | undefined;
};

const SELECTED = "ring-4 ring-sky-400 bg-sky-50 dark:bg-sky-900/40";
const NORMAL = "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700";

/** 팩 선반 — 카트리지처럼 나란히 놓고 고른 것이 빛난다 (Design dev-core-pack 6.1) */
function shelf(info: TitleInfo, handlers: TitleHandlers): HTMLElement {
  return el(
    "div",
    "mt-4 grid grid-cols-2 gap-2",
    "",
    info.packs.map((pack, index) => {
      const card = button("", () => handlers.onSelectPack(index), `rounded-xl px-3 py-2 text-left transition ${index === info.selectedPack ? SELECTED : NORMAL}`);
      card.append(
        el("div", "text-base font-extrabold", `${pack.icon} ${pack.title}`),
        el("div", "text-xs text-slate-500 dark:text-slate-400", t("shelf.stages", { count: pack.stageCount })),
      );
      card.setAttribute("aria-pressed", String(index === info.selectedPack));
      return card;
    }),
  );
}

/** 판 버튼 — 처음부터 모두 열림, 판별 최고 등급 표시 */
function stageButtons(info: TitleInfo, handlers: TitleHandlers): HTMLElement {
  return el(
    "div",
    "mt-3 flex flex-wrap justify-center gap-2",
    "",
    info.stages.map((item) => {
      const selected = item.stage === info.selectedStage;
      const node = button(
        t("shelf.stage", { stage: item.stage, grade: item.grade ?? "–" }),
        () => handlers.onSelectStage(item.stage),
        `rounded-lg px-3 py-1.5 text-sm font-bold transition ${selected ? SELECTED : NORMAL}`,
      );
      node.title = item.title;
      node.setAttribute("aria-pressed", String(selected));
      return node;
    }),
  );
}

/** 타이틀 화면 — 로고, 팩 선반, 판 버튼, 소개, 시작 (Design first-impression 3장 + dev-core-pack 6.1) */
export function startScreen(info: TitleInfo, handlers: TitleHandlers): HTMLElement {
  const stageTitle = info.stages.find((item) => item.stage === info.selectedStage)?.title ?? "";
  const bestLine = info.best > 0 ? [el("span", "ml-2 text-amber-500 dark:text-amber-300", t("start.best", { best: info.best }))] : [];
  // 맨 위 왼쪽 — 스크롤 안 해도 첫눈에 보이는 자리
  const toMap = handlers.onToMap
    ? [el("div", "flex", "", [button(t("start.toMap"), handlers.onToMap, "inline-flex min-h-8 items-center rounded-lg bg-slate-100 px-3 text-sm font-bold hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700")])]
    : [];
  return panel([
    ...toMap,
    el("div", "text-center", "", [
      el("h1", "logo-title text-5xl font-black tracking-tight", info.brand.title),
      el("p", "mt-1 text-lg font-bold text-slate-700 dark:text-slate-200", info.brand.subtitle),
    ]),
    shelf(info, handlers),
    stageButtons(info, handlers),
    el("p", "mt-2 text-center text-sm font-semibold text-sky-700 dark:text-sky-300", "", [el("span", "", stageTitle), ...bestLine]),
    el("p", "mt-3 text-center text-sm leading-relaxed", info.brand.tagline),
    button(t("start.button"), handlers.onStart),
    el("p", "mt-3 text-center text-xs text-slate-500 dark:text-slate-400 leading-relaxed", `${t("start.titleControls")} · ${t("start.controls")}`),
  ]);
}
