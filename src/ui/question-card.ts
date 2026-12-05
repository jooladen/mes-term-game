import { ERP_SEND_MARK } from "../core/constants";
import type { AuthoredQuestion, Flow, SystemTag } from "../core/types";
import { button, cardRow, el, hintNote, panel } from "./dom";
import { t } from "./i18n";

/** 시스템 색 — Canvas 블록 칩과 같은 색 (Design dev-core-pack 6.2). SAP 대신 ERP로 표기 */
const SYSTEM_STYLE: Record<SystemTag, string> = {
  ERP: "bg-amber-500 text-slate-900",
  IS: "bg-violet-400 text-slate-900",
  MES: "bg-sky-400 text-slate-900",
};

export function systemChip(tag: SystemTag): HTMLElement {
  return el("span", `inline-block rounded-md px-1.5 py-0.5 text-xs font-black ${SYSTEM_STYLE[tag]}`, tag);
}

const FLOW_ORDER: Record<Flow, SystemTag[]> = {
  receive: ["ERP", "IS", "MES"],
  send: ["MES", "IS", "ERP"],
};

/** 흐름 그림 — 수신 ERP → IS → MES, 송신 MES ─★→ IS → ERP */
export function flowDiagram(flow: Flow): HTMLElement {
  const nodes: HTMLElement[] = [];
  FLOW_ORDER[flow].forEach((tag, index) => {
    if (index > 0) {
      const arrow = flow === "send" && index === 1 ? "─★→" : "→";
      nodes.push(el("span", "px-1 font-bold text-slate-500 dark:text-slate-400", arrow));
    }
    nodes.push(systemChip(tag));
  });
  const diagram = el("span", "inline-flex flex-wrap items-center", "", nodes);
  diagram.setAttribute("aria-label", t(flow === "send" ? "card.flowSend" : "card.flowReceive"));
  return diagram;
}

function flowRow(flow: Flow): HTMLElement {
  const row = cardRow("card.flow", "");
  row.lastElementChild?.append(flowDiagram(flow), el("span", "ml-2 text-sm text-slate-500 dark:text-slate-400", t(flow === "send" ? "card.flowSend" : "card.flowReceive")));
  return row;
}

/** ✉️ ERP로 보냄 표시 — 뜻을 툴팁·화면 읽기로도 (Design map-legend 1장) */
export function erpSendMark(className = "text-lg leading-none"): HTMLElement {
  const mark = el("span", className, ERP_SEND_MARK);
  mark.title = t("card.flowSend");
  mark.setAttribute("aria-label", t("card.flowSend"));
  return mark;
}

/** 직접 쓴 문제의 해설 카드 — 정답이 맨 위에 크게 (카드에 정답 원칙) */
export function questionCardScreen(question: AuthoredQuestion, onClose: () => void, note = ""): HTMLElement {
  const marks = [
    ...(question.system ? [systemChip(question.system)] : []),
    ...(question.toErp ? [erpSendMark()] : []),
  ];
  return panel([
    ...hintNote(note),
    el("div", "flex flex-wrap items-center gap-2", "", [el("h2", "text-xl font-extrabold", question.prompt), ...marks]),
    el("dl", "mt-3", "", [
      cardRow("card.answer", question.answer),
      cardRow("card.explain", question.explain),
      ...(question.flow ? [flowRow(question.flow)] : []),
      cardRow("card.source", question.source),
    ]),
    button(t("card.close"), onClose),
  ]);
}
