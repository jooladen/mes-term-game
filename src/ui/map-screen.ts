import { MAX_STARS } from "../core/constants";
import type { ButtonCard, Incident, SystemTag } from "../core/types";
import { button, el, panel } from "./dom";
import { t } from "./i18n";
import { animateMap, type AnimateKind, type TokenMove } from "./map-animate";
import type { MapDailyView } from "../daily";
import type { SkillStats } from "../map-skill";
import { aboutToggle } from "./map-about";
import { skillBar } from "./map-skill-bar";
import { labButton, legendToggle, resetControl } from "./map-legend";
import { erpSendMark } from "./question-card";

// 공장 지도 첫 화면 (Design factory-map 1·4장) — 지도 한 장 + "▶ 다음 칸" 버튼 하나

/** joinNext = 다음 칸과 순서 없는 묶음(준비 3종) → 화살표 대신 "＋", anyOrder = "순서 없음" 꼬리표 */
export type MapNodeView = { node: ButtonCard; stars: number; alert: boolean; joinNext?: boolean; anyOrder?: boolean };
export type MapIncidentView = { incident: Incident; solved: boolean };
export type { TokenMove } from "./map-animate";

export type MapView = {
  brandTitle: string;
  lapTitle: string;
  /** 사슬 칸 (뱀 배치) */
  nodes: MapNodeView[];
  /** 사슬 밖 바탕 칸 (기준정보) — 위 줄에 따로 */
  base: MapNodeView[];
  /** "▶ 다음"이 가리키는 칸 (파란 테두리) */
  targetId: string;
  /** 🚚 토큰 자리 (사슬 칸만) */
  tokenAt: string;
  nextLabel: string;
  incidents: MapIncidentView[] | null;
  dexLabel: string;
  /** 오늘 복습할 장수 / 오늘 없으면 다음 복습 (Design review-deck 4장) */
  reviewDue: number;
  reviewNext: { days: number; count: number } | null;
  banner: string | null;
  move: TokenMove | null;
  /** 처음 지도에 왔으면 범례를 열어 둔다 (Design map-legend 3장) */
  legendOpen: boolean;
  /** 실습장 주소 (영문 팩이면 ?lang=en) — 없으면 🧪 버튼 없음 (Design lab-entry 2장) */
  labUrl: string | null;
  /** 실력 대시보드 숫자 (Design skill-cert 1장) */
  skill: SkillStats;
  /** 오늘의 칸 + 🔥 연속 (Design fun-pack 1장) */
  daily: MapDailyView | null;
};

export type MapHandlers = {
  onNode: (nodeId: string) => void;
  onIncident: (incidentId: string) => void;
  onNext: () => void;
  onDex: () => void;
  onPractice: () => void;
  onReview: () => void;
  /** 토큰이 달리기 시작할 때 / 봉투가 날아갈 때 — 소리 */
  onAnimate: (kind: AnimateKind) => void;
  /** 범례를 자동으로 열었을 때 — 다음부턴 열지 않게 저장 */
  onLegendShown: () => void;
  /** ↺ 확인 뒤 — 지도 별·사건 초기화 (Design progress-reset) */
  onReset: () => void;
};

const COLUMNS = 4;

const SYSTEM_BORDER: Record<SystemTag, string> = {
  ERP: "border-t-amber-500",
  IS: "border-t-violet-400",
  MES: "border-t-sky-400",
};

/** 뱀(ㄹ자) 배치 — 짝수 줄은 왼→오, 홀수 줄은 오→왼. 사슬이 끊기지 않고 이어진다 */
export function snakePosition(index: number): { row: number; col: number } {
  const row = Math.floor(index / COLUMNS);
  const offset = index % COLUMNS;
  return { row, col: row % 2 === 0 ? offset : COLUMNS - 1 - offset };
}

/** 다음 칸으로 가는 화살표 방향 */
export function arrowTo(index: number, total: number): "▶" | "◀" | "▼" | null {
  if (index >= total - 1) return null;
  const here = snakePosition(index);
  const next = snakePosition(index + 1);
  if (next.row !== here.row) return "▼";
  return next.col > here.col ? "▶" : "◀";
}

/** 순서 없는 묶음 사이 연결 표시 (Design factory-map 7-3) */
const JOIN = "＋";

const ARROW_PLACE: Record<"▶" | "◀" | "▼", string> = {
  "▶": "-right-2.5 top-1/2 -translate-y-1/2",
  "◀": "-left-2.5 top-1/2 -translate-y-1/2",
  // 아래로 꺾이는 연결은 오른쪽 끝에 — 가운데 위에 서는 🚚 토큰과 겹치지 않게
  "▼": "-bottom-3.5 right-2",
};

/** ★★☆ — 받은 별은 채운 별, 나머지는 빈 별 */
export function starText(stars: number): string {
  return "★".repeat(stars) + "☆".repeat(MAX_STARS - stars);
}

function nodeCard(view: MapNodeView, isTarget: boolean, handlers: MapHandlers): HTMLElement {
  const { node, stars, alert } = view;
  const ring = alert ? "ring-4 ring-red-500 animate-pulse" : isTarget ? "ring-4 ring-sky-400" : "";
  const card = button("", () => handlers.onNode(node.id),
    `relative rounded-xl border-t-4 ${node.system ? SYSTEM_BORDER[node.system] : "border-t-slate-400"} bg-white px-1 pb-1.5 pt-2 text-center shadow ` +
      `hover:-translate-y-0.5 transition dark:bg-slate-800 ${ring}`);
  card.dataset.node = node.id;
  card.append(
    el("div", "text-2xl leading-none", node.icon),
    el("div", "mt-1 text-[11px] font-extrabold leading-tight break-keep sm:text-xs", node.label),
    el("div", `mt-0.5 text-[11px] tracking-tight ${stars > 0 ? "text-amber-400" : "text-slate-400"}`, starText(stars)),
  );
  if (node.toErp) card.append(erpSendMark("absolute -right-1.5 -top-2.5 text-sm leading-none"));
  if (view.anyOrder) card.append(el("span", "absolute -left-1 -top-2 rounded bg-emerald-500 px-1 text-[9px] font-black leading-tight text-white", t("map.anyOrder")));
  return card;
}

/** 사슬 칸 — 뱀 자리 + 다음 칸으로 가는 화살표 (같은 묶음이면 "＋") */
function chainCard(view: MapNodeView, index: number, total: number, isTarget: boolean, handlers: MapHandlers): HTMLElement {
  const card = nodeCard(view, isTarget, handlers);
  const { row, col } = snakePosition(index);
  card.style.gridRow = String(row + 1);
  card.style.gridColumn = String(col + 1);
  const arrow = arrowTo(index, total);
  // ERP 칸에서 MES로 넘어가는 자리 = IS 관문 (Design is-gate 2장)
  if (view.node.system === "ERP" && (arrow === "▶" || arrow === "◀")) card.append(isGate(arrow));
  else if (arrow) {
    // 같은 묶음이면 방향 없는 초록 "＋" 동그라미 — 화살표("다음에 이것")로 읽히지 않게
    const look = view.joinNext
      ? "z-30 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[11px] font-black leading-none text-white shadow"
      : "z-10 text-xs text-slate-400";
    card.append(el("span", `pointer-events-none absolute ${look} ${ARROW_PLACE[arrow]}`, view.joinNext ? JOIN : arrow));
  }
  return card;
}

/**
 * 관문 자리 — 칸 사이 가운데에 폭 18px 세로 알약 (휴대폰 칸 사이 8px → 오른쪽 -13px, sm 16px → -17px).
 * 세로 가운데: 위 왼쪽(🚚 토큰)·아래 가운데(ERP 이름표)를 피한다
 */
const GATE_PLACE: Record<"▶" | "◀", string> = {
  "▶": "-right-[13px] sm:-right-[17px]",
  "◀": "-left-[13px] sm:-left-[17px]",
};

/**
 * 🔗 IS 관문 — 버튼이 아니라 ERP와 MES 사이 중계 지점 (Design is-gate 2장).
 * 실습장 원본: "MES는 SAP를 직접 보지 못하고, IS를 거쳐서만 받습니다" — 수신(GET)·송신(POST) 모두 IS를 지난다
 */
function isGate(arrow: "▶" | "◀"): HTMLElement {
  const gate = el("span", `pointer-events-none absolute top-1/2 z-30 flex w-[18px] -translate-y-1/2 flex-col items-center rounded-full bg-violet-500 py-1 text-[9px] font-black leading-tight text-white shadow ${GATE_PLACE[arrow]}`, "", [
    el("span", "text-[10px] leading-none", "🔗"),
    el("span", "mt-0.5", "IS"),
    el("span", "", arrow),
  ]);
  gate.dataset.is = "true";
  return gate;
}

/** 시스템 이름표 글 — 시스템 이름이라 한·영 같다 (Design system-zones 2장) */
const MES_LABEL = "🏭 MES";

/**
 * 위 줄: 왼쪽 "🏢 ERP → 🔗 IS 배치 →" 흐름 글, 오른쪽 "🏭 MES" 이름표 아래 기준정보 칸 (Design master-data-source 3-2).
 * 기준정보는 MES 소속 — ERP 구역(S0) 위가 아니라 MES 쪽에 두고, ERP에서 IS 거쳐 들어오는 길을 글로 보인다
 */
function baseRow(view: MapView, handlers: MapHandlers): HTMLElement {
  const tiles = view.base.map((item) => {
    const card = nodeCard(item, item.node.id === view.targetId, handlers);
    card.classList.add("w-24");
    return card;
  });
  const hasMes = view.nodes.some((item) => item.node.system === "MES");
  const mes = el("span", "text-xs font-black text-sky-600 dark:text-sky-300", MES_LABEL);
  mes.dataset.mes = "true";
  // 좁은 화면에서 "배치"가 "배 / 치"로 갈리지 않게 낱말 단위 줄바꿈 (폭 320 실측)
  const flow = el("span", "break-keep text-[11px] font-bold leading-snug text-slate-500 dark:text-slate-400", t("map.masterFlow"));
  flow.dataset.masterFlow = "true";
  return el("div", "mt-3 flex items-center justify-between gap-2", "", [
    ...(tiles.length > 0 ? [flow] : [el("span")]),
    el("div", "flex flex-col items-end gap-1", "", [...(hasMes ? [mes] : []), ...tiles]),
  ]);
}

/**
 * 점선 구역이 있는 시스템 — 색은 칸 윗줄(SYSTEM_BORDER)과 같다.
 * MES는 구역 대신 이름표, IS는 칸이 아니라 관문(isGate) — Design is-gate 2장
 */
const ZONES: Partial<Record<SystemTag, { border: string; text: string; label: string }>> = {
  ERP: { border: "border-amber-500", text: "text-amber-600 dark:text-amber-400", label: "🏢 ERP" },
};

/**
 * ERP 칸(S0) 둘레의 점선 구역 — 같은 격자 칸에 겹쳐 놓는 장식 (Design system-zones 2장).
 * ★ 봉투는 IS 관문을 거쳐 이 구역(data-erp)으로 돌아온다.
 * 이름표는 아래 가운데 — 위 왼쪽은 🚚 AUFNR 토큰 자리. 휴대폰은 관문이 들어갈 틈이 남게 2px만 바깥으로
 */
function systemZone(system: SystemTag, row: number, col: number): HTMLElement | null {
  const style = ZONES[system];
  if (!style) return null;
  const zone = el("div", `pointer-events-none relative -m-0.5 rounded-2xl border-2 border-dashed sm:-m-1 ${style.border}`, "", [
    el("span", `absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-white px-1 text-[10px] font-black leading-tight dark:bg-slate-900 ${style.text}`, style.label),
  ]);
  zone.style.gridRow = String(row + 1);
  zone.style.gridColumn = String(col + 1);
  zone.dataset.zone = system;
  if (system === "ERP") zone.dataset.erp = "true";
  return zone;
}

function incidentList(incidents: MapIncidentView[], handlers: MapHandlers): HTMLElement {
  return el("div", "mt-3", "", [
    el("p", "mb-1 text-xs font-bold text-red-500 dark:text-red-400", t("map.incidents")),
    el(
      "div",
      "grid grid-cols-2 gap-1.5",
      "",
      incidents.map(({ incident, solved }) =>
        button(`${solved ? "✅" : "🚨"} ${incident.title}`, () => handlers.onIncident(incident.id),
          `rounded-lg px-2 py-1.5 text-left text-xs font-semibold ${solved ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200" : "bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200"}`),
      ),
    ),
  ]);
}

/** 복습: 오늘 카드가 있으면 노란 버튼, 없고 상자에 카드가 있으면 다음 날 안내 (Design review-deck 4장) */
function reviewLine(view: MapView, handlers: MapHandlers): HTMLElement[] {
  if (view.reviewDue > 0) {
    return [button(t("review.today", { count: view.reviewDue }), handlers.onReview,
      "mt-3 w-full rounded-xl bg-amber-400 px-4 py-2.5 font-bold text-slate-900 hover:bg-amber-300 focus:outline-none focus:ring-4 focus:ring-amber-300/50")];
  }
  if (!view.reviewNext) return [];
  const when = view.reviewNext.days === 1 ? t("review.tomorrow") : t("review.inDays", { days: view.reviewNext.days });
  return [el("p", "mt-2 text-center text-xs font-semibold text-amber-600 dark:text-amber-300", t("review.next", { when, count: view.reviewNext.count }))];
}

export function mapScreen(view: MapView, handlers: MapHandlers): HTMLElement {
  const rows = Math.ceil(view.nodes.length / COLUMNS);
  // 배너가 있다 = 방금 바퀴가 새로 열렸다 → 지도 전체 반짝임
  // 좁은 화면(휴대폰)은 칸 사이를 좁힌다. 폭 640 이상(sm)은 그대로 (Design mobile-fit 2장)
  const grid = el("div", "mt-4 grid grid-cols-4 gap-x-2 gap-y-5 sm:gap-x-4");
  grid.style.gridTemplateRows = `repeat(${rows}, auto)`;
  view.nodes.forEach((item, index) => {
    // 구역을 먼저 넣어야 칸 카드가 점선 위에 그려진다
    const { row, col } = snakePosition(index);
    const zone = item.node.system ? systemZone(item.node.system, row, col) : null;
    if (zone) grid.append(zone);
    grid.append(chainCard(item, index, view.nodes.length, item.node.id === view.targetId, handlers));
  });
  // 바탕 줄 + 사슬 격자를 한 상자에 — 토큰·봉투가 둘 사이를 오갈 수 있게
  const field = el("div", `relative ${view.banner ? "map-shine" : ""}`, "", [baseRow(view, handlers), grid]);
  // 오더 토큰 = 🚚 + AUFNR (이 오더번호가 사슬 끝까지 따라간다)
  const token = el("span", "pointer-events-none absolute z-20 flex -translate-x-1/4 -translate-y-3/4 items-center gap-0.5 drop-shadow", "", [
    el("span", "text-xl leading-none", "🚚"),
    // 폭 360 미만은 칸이 좁아 이름표를 숨김 (🚚만) — 연결 표시와 겹치지 않게
    el("span", "rounded bg-amber-400 px-1 text-[9px] font-black leading-tight text-slate-900 max-[359px]:hidden", "AUFNR"),
  ]);
  field.append(token);
  animateMap(field, token, view.tokenAt, view.move, handlers.onAnimate);
  // 범례 자리 — "?"로 열고 닫는다. 처음 방문이면 열린 채로 시작하고 곧바로 저장
  const legendSlot = el("div");
  const resetSlot = el("div");
  const aboutSlot = el("div");
  const certSlot = el("div");
  if (view.legendOpen) handlers.onLegendShown();

  return panel([
    el("div", "flex items-center justify-between", "", [
      el("div", "", "", [
        el("h1", "logo-title text-3xl font-black tracking-tight leading-none", view.brandTitle),
        el("p", "text-xs font-bold text-slate-500 dark:text-slate-400", `${t("map.title")} · ${view.lapTitle}`),
      ]),
      // 좁은 화면(320)에서 버튼 4개가 넘치지 않게 줄바꿈 허용
      el("div", "flex flex-wrap items-center justify-end gap-1.5", "", [
        ...(view.labUrl ? [labButton(view.labUrl)] : []),
        legendToggle(legendSlot, view.legendOpen, handlers.onNext),
        resetControl(resetSlot, handlers.onReset),
        button(view.dexLabel, handlers.onDex, "rounded-lg bg-slate-100 px-2 py-1 text-sm font-bold hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"),
      ]),
    ]),
    skillBar(view.skill, certSlot, view.daily, handlers.onNode),
    certSlot,
    legendSlot,
    resetSlot,
    ...(view.banner ? [el("p", "panel-pop mt-2 rounded-lg bg-amber-100 px-3 py-1.5 text-center text-sm font-extrabold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200", view.banner)] : []),
    field,
    ...(view.incidents ? [incidentList(view.incidents, handlers)] : []),
    // 휴대폰에서 지도가 길어져도(바탕 줄·2바퀴·사건) 주 버튼은 항상 보이게 — 패널 아래에 붙음
    el("div", "sticky bottom-0 z-40 -mx-1 bg-white/95 px-1 pb-1 dark:bg-slate-900/95", "", [...reviewLine(view, handlers), button(view.nextLabel, handlers.onNext)]),
    el("div", "mt-2 flex items-start justify-between text-xs text-slate-500 dark:text-slate-400", "", [
      el("span", "", t("map.hint")),
      // 만든 사람·문의 (Design share-about 2장) — 연습장 링크와 한 묶음
      el("div", "flex shrink-0 flex-col items-end gap-1", "", [aboutToggle(aboutSlot), button(t("map.practice"), handlers.onPractice, "shrink-0 pl-2 font-semibold underline-offset-2 hover:underline")]),
    ]),
    aboutSlot,
  ]);
}
