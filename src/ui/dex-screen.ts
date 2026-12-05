import { button, el, panel } from "./dom";
import { t, type MessageKey } from "./i18n";

// 용어 도감 (Design factory-map 6장) — 모은 카드는 진하게, 아직은 "???"

export type DexItem = { id: string; label: string; collected: boolean };
export type DexGroup = { titleKey: MessageKey; items: DexItem[] };
export type DexHandlers = { onOpen: (cardId: string) => void; onBack: () => void };

const LOCKED = "???";

function group({ titleKey, items }: DexGroup, handlers: DexHandlers): HTMLElement {
  const count = items.filter((item) => item.collected).length;
  return el("section", "mt-3", "", [
    el("h3", "mb-1 text-sm font-bold", `${t(titleKey)} ${count}/${items.length}`),
    el(
      "div",
      "flex flex-wrap gap-1.5",
      "",
      items.map((item) =>
        item.collected
          ? button(item.label, () => handlers.onOpen(item.id),
              "rounded-md bg-sky-100 px-2 py-1 text-xs font-semibold text-sky-900 hover:bg-sky-200 dark:bg-sky-900/50 dark:text-sky-100")
          : el("span", "rounded-md bg-slate-200 px-2 py-1 text-xs text-slate-400 dark:bg-slate-800", LOCKED),
      ),
    ),
  ]);
}

export function dexScreen(groups: DexGroup[], handlers: DexHandlers): HTMLElement {
  return panel([
    el("h2", "text-2xl font-extrabold", t("dex.title")),
    el("p", "text-sm text-slate-500 dark:text-slate-400", t("dex.lead")),
    ...groups.map((item) => group(item, handlers)),
    button(t("dex.back"), handlers.onBack),
  ]);
}
