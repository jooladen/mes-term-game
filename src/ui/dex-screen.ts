import { button, el, panel } from "./dom";
import { t, type MessageKey } from "./i18n";

// 용어 도감 (Design factory-map 6장) — 모은 카드는 진하게, 아직은 "???"

export type DexItem = { id: string; label: string; collected: boolean };
/** noteKey — 제목 아래 작은 안내 (예: 용어 카드는 연습장 4판에서 모임, Design clarity-pass 1장) */
export type DexGroup = { titleKey: MessageKey; items: DexItem[]; noteKey?: MessageKey };
export type DexHandlers = { onOpen: (cardId: string) => void; onBack: () => void };

const LOCKED = "???";

function group({ titleKey, items, noteKey }: DexGroup, handlers: DexHandlers): HTMLElement {
  const count = items.filter((item) => item.collected).length;
  return el("section", "mt-3", "", [
    el("h3", "mb-1 text-sm font-bold", `${t(titleKey)} ${count}/${items.length}`),
    ...(noteKey ? [el("p", "mb-1 text-xs text-sky-600 dark:text-sky-300", t(noteKey))] : []),
    el(
      "div",
      "flex flex-wrap gap-1.5",
      "",
      items.map((item) =>
        item.collected
          ? button(item.label, () => handlers.onOpen(item.id),
              "rounded-md bg-sky-100 px-2 py-1 text-xs font-semibold text-sky-900 hover:bg-sky-200 dark:bg-sky-900/50 dark:text-sky-100 dark:hover:bg-sky-900/80")
          : el("span", "rounded-md bg-slate-200 px-2 py-1 text-xs text-slate-400 dark:bg-slate-800", LOCKED),
      ),
    ),
  ]);
}

/** stat — "3일 뒤 재시험 정답률" 한 줄 (처음 Plan 성공 지표, Design review-deck 4장). 아직 없으면 null */
export function dexScreen(groups: DexGroup[], handlers: DexHandlers, stat: string | null = null): HTMLElement {
  return panel([
    el("h2", "text-2xl font-extrabold", t("dex.title")),
    el("p", "text-sm text-slate-500 dark:text-slate-400", t("dex.lead")),
    ...(stat ? [el("p", "mt-2 rounded-lg bg-amber-100 px-3 py-1.5 text-sm font-bold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200", stat)] : []),
    ...groups.map((item) => group(item, handlers)),
    button(t("dex.back"), handlers.onBack),
  ]);
}
