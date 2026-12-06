import { ERP_SEND_MARK } from "../core/constants";
import { button, el } from "./dom";
import { t, type MessageKey } from "./i18n";

// 지도 보는 법 — "?" 버튼과 범례 상자 (Design map-legend 2장). 열기/닫기는 화면 안에서만, 앱 상태 없음

/** 범례 한 줄 = 표시 + 뜻. 표시 글은 시스템 이름·기호라 한·영 같다 (바탕·순서 없음은 화면 말과 같게 i18n) */
const ROWS: readonly { mark: string | MessageKey; text: MessageKey; markClass: string }[] = [
  { mark: "🏢 ERP", text: "legend.erp", markClass: "text-amber-600 dark:text-amber-400" },
  { mark: "🔗 IS", text: "legend.is", markClass: "rounded bg-violet-500 px-1 text-white" },
  { mark: "🏭 MES", text: "legend.mes", markClass: "text-sky-600 dark:text-sky-300" },
  { mark: ERP_SEND_MARK, text: "legend.send", markClass: "" },
  { mark: "★★☆", text: "legend.stars", markClass: "text-amber-400" },
  { mark: "🚚 AUFNR", text: "legend.token", markClass: "" },
  { mark: "map.base", text: "legend.base", markClass: "text-slate-500 dark:text-slate-400" },
  { mark: "map.anyOrder", text: "legend.anyOrder", markClass: "rounded bg-emerald-500 px-1 text-white" },
  { mark: "legend.roundMark", text: "legend.round", markClass: "" },
  { mark: "🧪", text: "legend.lab", markClass: "" },
];

const isKey = (mark: string): mark is MessageKey => /^[a-z]+\.[a-zA-Z]+$/.test(mark);

/** 처음 온 사람용 30초 안내 — 3단계 + 바로 한 판 + 건너뛰기 (Design first-steps 1장, FS-04) */
function introSection(onTry: () => void, onSkip: () => void): HTMLElement {
  const steps = (["intro.step1", "intro.step2", "intro.step3"] as const).map((key, index) =>
    el("li", "flex gap-2 text-xs leading-snug", "", [el("span", "flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-500 text-[11px] font-black text-white", String(index + 1)), el("span", "", t(key))]),
  );
  // 건너뛰기는 제목 오른쪽 위 — 상자가 길어 맨 아래 [알겠어요]는 휴대폰에서 "▶ 시작" 띠에 가려지므로 첫눈에 보이는 자리에
  const skip = button(t("intro.skip"), onSkip, "shrink-0 rounded-lg bg-slate-200 px-2.5 py-1 text-xs font-bold hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600");
  skip.dataset.introSkip = "true";
  const section = el("div", "mb-3 border-b border-slate-200 pb-3 dark:border-slate-700", "", [
    el("div", "flex items-start gap-2", "", [el("p", "flex-1 text-sm font-extrabold", t("intro.title")), skip]),
    el("ol", "mt-2 flex flex-col gap-1.5", "", steps),
    button(t("intro.try"), onTry, "mt-2.5 w-full rounded-lg bg-sky-600 px-3 py-2 text-sm font-bold text-white hover:bg-sky-500"),
  ]);
  section.dataset.intro = "true";
  return section;
}

/** 범례 상자 — 머리줄과 지도 사이에 끼운다 (덮지 않아 휴대폰에서도 겹치지 않음). onTry가 있으면 맨 위에 처음 안내 */
export function legendBox(onClose: () => void, onTry?: () => void): HTMLElement {
  // 왼쪽 칸은 폭 고정, 표시는 글 길이만큼 (색 배경이 칸 전체로 늘어나지 않게)
  const rows = ROWS.map(({ mark, text, markClass }) =>
    el("div", "flex items-baseline gap-2", "", [
      el("span", "w-[4.5rem] shrink-0", "", [el("span", `inline-block whitespace-nowrap text-[11px] font-black ${markClass}`, isKey(mark) ? t(mark) : mark)]),
      el("span", "text-xs leading-snug", t(text)),
    ]),
  );
  const box = el("div", "panel-pop break-keep mt-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/70 sm:p-3", "", [
    ...(onTry ? [introSection(onTry, onClose)] : []),
    el("p", "mb-1.5 text-sm font-extrabold", t("legend.title")),
    el("div", "flex flex-col gap-1", "", rows),
    button(t("legend.close"), onClose, "mt-2.5 w-full rounded-lg bg-slate-200 px-3 py-1.5 text-sm font-bold hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600"),
  ]);
  box.dataset.legend = "true";
  return box;
}

/** 머리줄 작은 버튼 모양 — 🧪·? 같은 크기 */
const HEAD_BUTTON = "flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-sm font-black hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700";

/** 🧪 실습장 — 새 탭으로 (Design lab-entry 2장) */
export function labButton(url: string): HTMLElement {
  const link = el("a", HEAD_BUTTON, "🧪");
  link.setAttribute("href", url);
  link.setAttribute("target", "_blank");
  link.setAttribute("rel", "noopener");
  link.setAttribute("aria-label", t("map.lab"));
  link.title = t("map.lab");
  link.dataset.lab = "true";
  return link;
}

/**
 * ↺ 지도 진행 초기화 — 누르면 slot에 확인 상자, [초기화]일 때만 onConfirm (Design progress-reset 2장).
 * 브라우저 확인 창(confirm) 대신 화면 안 상자 — 휴대폰에서도 같은 모양
 */
export function resetControl(slot: HTMLElement, onConfirm: () => void): HTMLElement {
  const close = (): void => slot.replaceChildren();
  const ask = (): HTMLElement => {
    const box = el("div", "panel-pop mt-3 rounded-xl border border-red-300 bg-red-50 p-3 dark:border-red-800 dark:bg-red-950/40", "", [
      el("p", "text-sm font-bold leading-snug", t("reset.ask")),
      el("div", "mt-2.5 flex gap-2", "", [
        button(t("reset.yes"), () => { close(); onConfirm(); }, "flex-1 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-red-500"),
        button(t("reset.no"), close, "flex-1 rounded-lg bg-slate-200 px-3 py-1.5 text-sm font-bold hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600"),
      ]),
    ]);
    box.dataset.resetAsk = "true";
    return box;
  };
  const toggle = button("↺", () => (slot.hasChildNodes() ? close() : slot.replaceChildren(ask())), HEAD_BUTTON);
  toggle.setAttribute("aria-label", t("map.reset"));
  toggle.title = t("map.reset");
  toggle.dataset.reset = "true";
  return toggle;
}

/**
 * "?" 버튼 + 범례 자리 — open(처음 방문)이면 처음부터 열린 채로.
 * 열 때는 언제나 맨 위에 30초 안내 + 바로 한 판(onTry) — 한 번 닫아도 "?"로 다시 볼 수 있게 (FS-05)
 */
export function legendToggle(slot: HTMLElement, open: boolean, onTry?: () => void): HTMLElement {
  const toggle = button("?", () => show(!slot.hasChildNodes()), HEAD_BUTTON);
  toggle.setAttribute("aria-label", t("map.legend"));
  toggle.title = t("map.legend");
  function show(next: boolean): void {
    slot.replaceChildren(...(next ? [legendBox(() => show(false), onTry)] : []));
    toggle.setAttribute("aria-expanded", String(next));
  }
  show(open);
  return toggle;
}
