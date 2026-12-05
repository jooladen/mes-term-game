import { MAX_STARS } from "../core/constants";
import type { ButtonCard, Incident, SystemTag } from "../core/types";
import { button, el, panel } from "./dom";
import { t } from "./i18n";

// 공장 지도 첫 화면 (Design factory-map 1·4장) — 지도 한 장 + "▶ 다음 칸" 버튼 하나

export type MapNodeView = { node: ButtonCard; stars: number; alert: boolean };
export type MapIncidentView = { incident: Incident; solved: boolean };
export type TokenMove = { fromId: string; toId: string; envelope: boolean };

export type MapView = {
  brandTitle: string;
  lapTitle: string;
  nodes: MapNodeView[];
  tokenAt: string;
  nextLabel: string;
  incidents: MapIncidentView[] | null;
  dexLabel: string;
  banner: string | null;
  move: TokenMove | null;
};

export type MapHandlers = {
  onNode: (nodeId: string) => void;
  onIncident: (incidentId: string) => void;
  onNext: () => void;
  onDex: () => void;
  onPractice: () => void;
  /** 토큰이 달리기 시작할 때 / 봉투가 날아갈 때 — 소리 */
  onAnimate: (kind: "token" | "envelope") => void;
};

const COLUMNS = 4;
const TOKEN_MOVE_MS = 600;
const ENVELOPE_MS = 900;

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

const ARROW_PLACE: Record<"▶" | "◀" | "▼", string> = {
  "▶": "-right-2.5 top-1/2 -translate-y-1/2",
  "◀": "-left-2.5 top-1/2 -translate-y-1/2",
  "▼": "-bottom-3 left-1/2 -translate-x-1/2",
};

/** ★★☆ — 받은 별은 채운 별, 나머지는 빈 별 */
export function starText(stars: number): string {
  return "★".repeat(stars) + "☆".repeat(MAX_STARS - stars);
}

function nodeCard(view: MapNodeView, index: number, total: number, isTarget: boolean, handlers: MapHandlers): HTMLElement {
  const { node, stars, alert } = view;
  const { row, col } = snakePosition(index);
  const ring = alert ? "ring-4 ring-red-500 animate-pulse" : isTarget ? "ring-4 ring-sky-400" : "";
  const card = button("", () => handlers.onNode(node.id),
    `relative rounded-xl border-t-4 ${node.system ? SYSTEM_BORDER[node.system] : "border-t-slate-400"} bg-white px-1 pb-1.5 pt-2 text-center shadow ` +
      `hover:-translate-y-0.5 transition dark:bg-slate-800 ${ring}`);
  card.dataset.node = node.id;
  card.style.gridRow = String(row + 1);
  card.style.gridColumn = String(col + 1);
  card.append(
    el("div", "text-2xl leading-none", node.icon),
    el("div", "mt-1 text-[11px] font-extrabold leading-tight break-keep sm:text-xs", node.label),
    el("div", `mt-0.5 text-[11px] tracking-tight ${stars > 0 ? "text-amber-400" : "text-slate-400"}`, starText(stars)),
  );
  if (node.toErp) card.append(el("span", "absolute -right-1 -top-2 text-sm text-amber-400", "★"));
  const arrow = arrowTo(index, total);
  if (arrow) card.append(el("span", `pointer-events-none absolute z-10 text-xs text-slate-400 ${ARROW_PLACE[arrow]}`, arrow));
  return card;
}

function placeAt(container: HTMLElement, mover: HTMLElement, nodeId: string): void {
  const target = container.querySelector<HTMLElement>(`[data-node="${nodeId}"]`);
  if (!target) return;
  const box = container.getBoundingClientRect();
  const rect = target.getBoundingClientRect();
  mover.style.left = `${rect.left - box.left + rect.width / 2}px`;
  mover.style.top = `${rect.top - box.top}px`;
}

/** 토큰 이동·봉투 비행 — 화면에 붙은 뒤 위치를 재서 움직인다 */
function animate(container: HTMLElement, token: HTMLElement, view: MapView, handlers: MapHandlers): void {
  const erpNode = view.nodes.find((item) => item.node.system === "ERP")?.node.id;
  requestAnimationFrame(() => {
    placeAt(container, token, view.move?.fromId ?? view.tokenAt);
    if (!view.move) return;
    const move = view.move;
    requestAnimationFrame(() => {
      handlers.onAnimate("token");
      token.style.transition = `left ${TOKEN_MOVE_MS}ms ease-in-out, top ${TOKEN_MOVE_MS}ms ease-in-out`;
      placeAt(container, token, move.toId);
      if (!move.envelope || !erpNode) return;
      const envelope = el("span", "pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 text-2xl", "✉️");
      container.append(envelope);
      placeAt(container, envelope, move.fromId);
      requestAnimationFrame(() => {
        handlers.onAnimate("envelope");
        envelope.style.transition = `left ${ENVELOPE_MS}ms cubic-bezier(0.3, 0, 0.3, 1), top ${ENVELOPE_MS}ms cubic-bezier(0.5, -0.6, 0.5, 1), opacity 300ms ${ENVELOPE_MS}ms`;
        placeAt(container, envelope, erpNode);
        envelope.style.opacity = "0";
      });
    });
  });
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

export function mapScreen(view: MapView, handlers: MapHandlers): HTMLElement {
  const rows = Math.ceil(view.nodes.length / COLUMNS);
  // 배너가 있다 = 방금 바퀴가 새로 열렸다 → 지도 전체 반짝임
  // 좁은 화면(휴대폰)은 칸 사이를 좁힌다. 폭 640 이상(sm)은 그대로 (Design mobile-fit 2장)
  const grid = el("div", `relative mt-3 grid grid-cols-4 gap-x-2 gap-y-5 sm:gap-x-4 ${view.banner ? "map-shine" : ""}`);
  grid.style.gridTemplateRows = `repeat(${rows}, auto)`;
  view.nodes.forEach((item, index) => grid.append(nodeCard(item, index, view.nodes.length, item.node.id === view.tokenAt, handlers)));
  // 오더 토큰 = 🚚 + AUFNR (이 오더번호가 사슬 끝까지 따라간다)
  const token = el("span", "pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-3/4 items-center gap-0.5 drop-shadow", "", [
    el("span", "text-xl leading-none", "🚚"),
    el("span", "rounded bg-amber-400 px-1 text-[9px] font-black leading-tight text-slate-900", "AUFNR"),
  ]);
  grid.append(token);
  animate(grid, token, view, handlers);

  return panel([
    el("div", "flex items-center justify-between", "", [
      el("div", "", "", [
        el("h1", "logo-title text-3xl font-black tracking-tight leading-none", view.brandTitle),
        el("p", "text-xs font-bold text-slate-500 dark:text-slate-400", `${t("map.title")} · ${view.lapTitle}`),
      ]),
      button(view.dexLabel, handlers.onDex, "rounded-lg bg-slate-100 px-2 py-1 text-sm font-bold hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"),
    ]),
    ...(view.banner ? [el("p", "panel-pop mt-2 rounded-lg bg-amber-100 px-3 py-1.5 text-center text-sm font-extrabold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200", view.banner)] : []),
    grid,
    ...(view.incidents ? [incidentList(view.incidents, handlers)] : []),
    button(view.nextLabel, handlers.onNext),
    el("div", "mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400", "", [
      el("span", "", t("map.hint")),
      button(t("map.practice"), handlers.onPractice, "shrink-0 pl-2 font-semibold underline-offset-2 hover:underline"),
    ]),
  ]);
}
