import type { Grade } from "../core/grade";
import type { Category, MeetingLine, Term } from "../core/types";
import { labelWithIcon } from "./branding";
import { t, type MessageKey } from "./i18n";

// 오버레이 화면 빌더 — 데이터는 textContent로만 넣는다 (innerHTML 미사용)

const PANEL =
  // overflow-x-hidden: 등급 도장이 3배 크기에서 내려앉는 동안 가로 스크롤바가 생기지 않게 (폭 320에서 발견)
  "w-full max-h-full overflow-y-auto overflow-x-hidden rounded-2xl bg-white/95 p-4 sm:p-6 text-slate-900 shadow-2xl " +
  "dark:bg-slate-900/95 dark:text-slate-100";
const BUTTON =
  "mt-4 w-full rounded-xl bg-sky-600 px-4 py-3 font-bold text-white hover:bg-sky-500 " +
  "focus:outline-none focus:ring-4 focus:ring-sky-400/50";
export const SUB_BUTTON =
  "rounded-lg bg-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-300 " +
  "dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600";

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = "",
  text = "",
  children: HTMLElement[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  children.forEach((child) => node.append(child));
  return node;
}

export function button(label: string, onClick: () => void, className = BUTTON): HTMLButtonElement {
  const node = el("button", className, label);
  node.type = "button";
  node.addEventListener("click", onClick);
  return node;
}

export function panel(children: HTMLElement[]): HTMLElement {
  return el("div", `${PANEL} panel-pop`, "", children);
}

const COUNT_UP_MS = 800;

/** 결과 점수를 0부터 최종값까지 올린다 (Design game-polish 6장) */
function countUp(node: HTMLElement, format: (value: number) => string, target: number): void {
  const started = performance.now();
  const step = (now: number): void => {
    const t = Math.min(1, (now - started) / COUNT_UP_MS);
    const eased = 1 - (1 - t) ** 3;
    node.textContent = format(Math.round(target * eased));
    if (t < 1) requestAnimationFrame(step);
  };
  node.textContent = format(0);
  requestAnimationFrame(step);
}

const GRADE_COLORS: Record<Grade, string> = {
  S: "text-amber-400 border-amber-400",
  A: "text-emerald-400 border-emerald-400",
  B: "text-sky-400 border-sky-400",
  C: "text-slate-400 border-slate-400",
};

export function cardRow(labelKey: MessageKey, value: string): HTMLElement {
  return el("div", "grid grid-cols-[6.5rem_1fr] gap-2 py-1.5 border-b border-slate-200 dark:border-slate-700", "", [
    el("dt", "text-sm font-semibold text-slate-500 dark:text-slate-400", t(labelKey)),
    // min-w-0 + break-words: 끊을 곳 없는 긴 이름(ITEM·BOM·ROUTING·…)이 칸 밖으로 넘쳐 가로 스크롤이 생기지 않게
    el("dd", "min-w-0 break-words leading-snug", value),
  ]);
}

export function cardScreen(
  term: Term,
  categories: readonly Category[],
  onClose: () => void,
  note = "",
): HTMLElement {
  const category = labelWithIcon(categories.find((item) => item.id === term.category), term.category);
  return panel([
    ...hintNote(note),
    el("h2", "text-2xl font-extrabold", term.name),
    el("p", "text-sm text-slate-500 dark:text-slate-400", term.nameEn),
    el("dl", "mt-3", "", [
      cardRow("card.category", category),
      cardRow("card.does", term.does),
      // Output·Input이 없는 용어는 그 줄을 숨긴다 (Design dev-core-pack 3장)
      ...(term.output ? [cardRow("card.output", term.output)] : []),
      ...(term.inputs ? [cardRow("card.input", term.inputs.join(", "))] : []),
      cardRow("card.owner", term.owner),
      cardRow("card.aliases", term.aliases.join(", ") || "-"),
      cardRow("card.why", term.why),
      cardRow("card.source", term.source),
    ]),
    button(t("card.close"), onClose),
  ]);
}

/** 플레이 중 카드를 열면 맨 위에 붙는 "힌트 사용" 안내 */
export function hintNote(note: string): HTMLElement[] {
  return note
    ? [el("p", "mb-3 rounded-lg bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200", note)]
    : [];
}

/** 끝 한 박자 — 패널 없이 가운데 큰 글 (뒤의 꽃가루가 보이게, Design round-feedback 2장) */
export function beatScreen(text: string): HTMLElement {
  return el("p", "panel-pop pointer-events-none px-4 text-center text-3xl font-black leading-snug text-white drop-shadow-lg sm:text-4xl", text);
}

/** 일시정지 — [계속하기] + [그만하고 나가기]: 판 도중에 나갈 길 (기록 없이, Design play-guard 4장) */
export function pauseScreen(onResume: () => void, onQuit: () => void): HTMLElement {
  return panel([
    el("h2", "text-2xl font-extrabold text-center", t("pause.title")),
    button(t("pause.resume"), onResume),
    // 결과 창의 [공장 지도로]와 같은 보조 버튼 모양
    button(t("pause.quit"), onQuit, `${SUB_BUTTON} mt-2 w-full py-2.5`),
  ]);
}

export type EndSummary = {
  cleared: boolean;
  score: number;
  best: number;
  newBest: boolean;
  maxCombo: number;
  /** 틀린 카드 — 용어 이름 또는 직접 쓴 문제 문구 */
  wrongCards: { id: string; label: string }[];
  grade: Grade;
  accuracyPercent: number;
  /** 지도의 칸이면 최고 점수 줄 대신 보여 줄 문장 (예: "받은 별 ★★☆") */
  note?: string;
  /** 판 이름 — 클리어 제목 "S3 불출 클리어!" (Design round-feedback 3장) */
  title?: string;
  /** 지도 칸을 깼을 때 회의 한 장면 (Design meeting-scene 2장) */
  meeting?: MeetingLine[] | undefined;
};

export type EndHandlers = {
  onReview: (cardId: string) => void;
  onRetry: () => void;
  onTitle: () => void;
};

/** 등급 도장 — 오른쪽 위에 비스듬히 찍힌다 */
function gradeStamp(grade: Grade): HTMLElement {
  const stamp = el(
    "div",
    `grade-stamp absolute right-5 top-4 flex h-20 w-20 flex-col items-center justify-center rounded-full border-4 ${GRADE_COLORS[grade]}`,
  );
  stamp.append(el("span", "text-4xl font-black leading-none", grade), el("span", "text-[10px] font-bold", t("end.grade")));
  stamp.setAttribute("aria-label", `${t("end.grade")} ${grade}`);
  return stamp;
}

/** titleLabel — 연습장이면 "다른 판 고르기", 지도의 칸이면 "공장 지도로" */
/** 💬 회의 한 장면 — 말풍선 줄. "나"(Me)는 오른쪽 파란 말풍선 (Design meeting-scene 2장) */
function meetingScene(lines: readonly MeetingLine[]): HTMLElement {
  const bubbles = lines.map(({ who, line }, index) => {
    const mine = index === lines.length - 1;
    return el("div", `flex flex-col ${mine ? "items-end" : "items-start"}`, "", [
      el("span", "text-[11px] font-bold text-slate-500 dark:text-slate-400", who),
      el("p", `max-w-[90%] rounded-2xl px-3 py-1.5 text-sm leading-snug ${mine ? "bg-sky-600 text-white" : "bg-slate-200 dark:bg-slate-700"}`, line),
    ]);
  });
  const scene = el("div", "mt-3 break-keep rounded-xl border border-slate-200 p-3 dark:border-slate-700", "", [el("p", "mb-2 text-sm font-extrabold", t("end.meeting")), el("div", "flex flex-col gap-2", "", bubbles)]);
  scene.dataset.meeting = "true";
  return scene;
}

export function endScreen(summary: EndSummary, handlers: EndHandlers, titleLabel = t("end.title")): HTMLElement {
  const wrongList =
    summary.wrongCards.length === 0
      ? [el("p", "text-sm text-slate-500 dark:text-slate-400", t("end.noWrong"))]
      : [el("div", "flex flex-wrap gap-2", "", summary.wrongCards.map((card) => button(card.label, () => handlers.onReview(card.id), SUB_BUTTON)))];
  const scoreLine = el("p", "mt-3 text-xl font-bold tabular-nums");
  countUp(scoreLine, (value) => t("end.score", { score: value }), summary.score);
  const root = panel([
    el("h2", "text-3xl font-extrabold pr-24", summary.cleared ? (summary.title ? t("end.clearNamed", { title: summary.title }) : t("end.clear")) : t("end.over")),
    scoreLine,
    el("p", "text-slate-600 dark:text-slate-400", t("end.accuracy", { accuracy: summary.accuracyPercent })),
    summary.note
      ? el("p", "font-bold text-amber-500 dark:text-amber-300", summary.note)
      : el("p", "text-slate-600 dark:text-slate-400", `${t("end.best", { best: summary.best })}${summary.newBest ? ` · ${t("end.newBest")}` : ""}`),
    el("p", "text-slate-600 dark:text-slate-400", t("end.maxCombo", { maxCombo: summary.maxCombo })),
    ...(summary.meeting ? [meetingScene(summary.meeting)] : []),
    el("h3", "mt-4 mb-2 font-semibold", t("end.wrongTitle")),
    ...wrongList,
    button(t("end.retry"), handlers.onRetry),
    button(titleLabel, handlers.onTitle, `${SUB_BUTTON} mt-2 w-full py-2.5`),
  ]);
  root.classList.add("relative");
  root.append(gradeStamp(summary.grade));
  return root;
}

export function errorScreen(errors: readonly string[]): HTMLElement {
  return panel([
    el("h2", "text-2xl font-extrabold text-red-600 dark:text-red-400", t("error.title")),
    el("ul", "mt-3 list-disc pl-5 space-y-1 text-sm", "", errors.map((message) => el("li", "", message))),
  ]);
}

export function tooSmallScreen(width: number, height: number): HTMLElement {
  return panel([el("p", "text-center text-lg font-semibold", t("tooSmall.message", { width, height }))]);
}

/** 오버레이 내용을 바꾼다. null이면 숨긴다 (키보드 조작은 main의 keydown이 처리) */
export function showOverlay(container: HTMLElement, content: HTMLElement | null): void {
  container.replaceChildren(...(content ? [content] : []));
  // hidden과 flex는 둘 다 display를 정하므로 동시에 붙지 않게 바꿔 끼운다
  container.classList.toggle("hidden", content === null);
  container.classList.toggle("flex", content !== null);
}
