import { labStepUrl } from "../core/lab-link";
import { PREVIOUS_BUTTON_PREFIX } from "../core/node-questions";
import type { ButtonCard } from "../core/types";
import { button, cardRow, el, hintNote, panel } from "./dom";
import { t } from "./i18n";
import { erpSendMark, flowDiagram, systemChip } from "./question-card";

/** 필요한 것 목록 — "BOM.QTY_PER ← 기준정보 (ERP에서 받음)" + 메모 (회사마다 다름) */
function needsList(node: ButtonCard): HTMLElement {
  return el(
    "ul",
    "space-y-1",
    "",
    node.needs.map((need) =>
      el("li", "leading-snug", "", [
        el("span", "font-semibold", need.item),
        el("span", "text-sky-600 dark:text-sky-300", ` ← ${need.giver}`),
        ...(need.note ? [el("span", "block text-xs text-slate-500 dark:text-slate-400", need.note)] : []),
      ]),
    ),
  );
}

/** 사슬 한 줄 — 앞 버튼들 ─▶ [이 칸] ─▶ 다음 (Design factory-map 3장) */
function chainLine(node: ButtonCard, prefix: string): HTMLElement {
  const previous = [...new Set(node.needs.map((need) => need.giver).filter((giver) => giver.startsWith(prefix)))].map((giver) =>
    giver.slice(prefix.length),
  );
  return el("p", "mt-3 rounded-lg bg-slate-100 px-3 py-2 text-sm leading-relaxed dark:bg-slate-800", "", [
    el("span", "text-slate-500 dark:text-slate-400", previous.length > 0 ? `${previous.join(" · ")} ─▶ ` : ""),
    el("span", "font-extrabold", `[${node.icon} ${node.label}]`),
    el("span", "text-slate-500 dark:text-slate-400", ` ─▶ ${node.next}`),
  ]);
}

/** 실습장 링크 — 시뮬레이터의 그 단계로 (새 탭, Design simulator-link 4장) */
function labLink(url: string | null, label: string): HTMLElement[] {
  if (!url) return [];
  const link = el("a", "mt-3 block rounded-lg bg-emerald-100 px-3 py-2 text-center text-sm font-bold text-emerald-900 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:hover:bg-emerald-900/70", t("card.lab", { step: label.split(" ")[0] ?? "" }));
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  return [link];
}

/** 버튼 카드 — 다섯 줄(손에 쥐는 것 · 필요한 것 ← 누가 · 다음 · 조건 · 근거) + 실습장 링크 */
export type ButtonCardOptions = { lab?: string | undefined; previousPrefix?: string | undefined };

export function buttonCardScreen(node: ButtonCard, onClose: () => void, note = "", options: ButtonCardOptions = {}): HTMLElement {
  const { lab, previousPrefix = PREVIOUS_BUTTON_PREFIX } = options;
  const marks = [
    ...(node.system ? [systemChip(node.system)] : []),
    ...(node.toErp ? [erpSendMark()] : []),
  ];
  const needsRow = cardRow("card.needs", "");
  needsRow.lastElementChild?.append(needsList(node));
  return panel([
    ...hintNote(note),
    el("div", "flex flex-wrap items-center gap-2", "", [el("h2", "text-2xl font-extrabold", `${node.icon} ${node.label}`), ...marks]),
    chainLine(node, previousPrefix),
    ...(node.caution
      ? [el("p", "mt-2 rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-900 dark:bg-red-900/40 dark:text-red-200", `${t("card.caution")} ${node.caution}`)]
      : []),
    el("dl", "mt-2", "", [
      cardRow("card.holds", node.holds),
      needsRow,
      cardRow("card.next", node.next),
      cardRow("card.can", node.can),
      ...(node.flow ? [flowRowFor(node)] : []),
      cardRow("card.source", node.source),
    ]),
    ...labLink(labStepUrl(lab, node.label), node.label),
    button(t("card.close"), onClose),
  ]);
}

function flowRowFor(node: ButtonCard): HTMLElement {
  const row = cardRow("card.flow", "");
  if (node.flow) row.lastElementChild?.append(flowDiagram(node.flow));
  return row;
}
