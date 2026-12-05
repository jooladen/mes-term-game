import type { Grade } from "../core/grade";
import type { Category, Term } from "../core/types";
import { labelWithIcon, type ResolvedBrand } from "./branding";
import { t, type MessageKey } from "./i18n";

// 오버레이 화면 빌더 — 데이터는 textContent로만 넣는다 (innerHTML 미사용)

const PANEL =
  "w-full max-h-full overflow-y-auto rounded-2xl bg-white/95 p-6 text-slate-900 shadow-2xl " +
  "dark:bg-slate-900/95 dark:text-slate-100";
const BUTTON =
  "mt-4 w-full rounded-xl bg-sky-600 px-4 py-3 font-bold text-white hover:bg-sky-500 " +
  "focus:outline-none focus:ring-4 focus:ring-sky-400/50";
const SUB_BUTTON =
  "rounded-lg bg-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-300 " +
  "dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600";

function el<K extends keyof HTMLElementTagNameMap>(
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

function button(label: string, onClick: () => void, className = BUTTON): HTMLButtonElement {
  const node = el("button", className, label);
  node.type = "button";
  node.addEventListener("click", onClick);
  return node;
}

function panel(children: HTMLElement[]): HTMLElement {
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

export type TitleInfo = {
  brand: ResolvedBrand;
  stageTitle: string;
  best: number;
};

/** 타이틀 화면 — 로고, 부제, 판, 소개, 최고 점수, 시작, 조작법 (Design first-impression 3장) */
export function startScreen(info: TitleInfo, onStart: () => void): HTMLElement {
  const bestLine = info.best > 0 ? [el("p", "mt-2 text-sm font-semibold text-amber-500 dark:text-amber-300", t("start.best", { best: info.best }))] : [];
  return panel([
    el("div", "text-center", "", [
      el("h1", "logo-title text-5xl font-black tracking-tight", info.brand.title),
      el("p", "mt-1 text-lg font-bold text-slate-700 dark:text-slate-200", info.brand.subtitle),
      el("p", "mt-2 inline-block rounded-full bg-sky-100 px-3 py-0.5 text-sm font-semibold text-sky-700 dark:bg-sky-900/50 dark:text-sky-300", info.stageTitle),
      ...bestLine,
    ]),
    el("p", "mt-5 text-center leading-relaxed", info.brand.tagline),
    button(t("start.button"), onStart),
    el("p", "mt-4 text-center text-xs text-slate-500 dark:text-slate-400 leading-relaxed", t("start.controls")),
  ]);
}

function cardRow(labelKey: MessageKey, value: string): HTMLElement {
  return el("div", "grid grid-cols-[6.5rem_1fr] gap-2 py-1.5 border-b border-slate-200 dark:border-slate-700", "", [
    el("dt", "text-sm font-semibold text-slate-500 dark:text-slate-400", t(labelKey)),
    el("dd", "leading-snug", value),
  ]);
}

export function cardScreen(
  term: Term,
  categories: readonly Category[],
  onClose: () => void,
  note = "",
): HTMLElement {
  const category = labelWithIcon(categories.find((item) => item.id === term.category), term.category);
  const noteNodes = note
    ? [el("p", "mb-3 rounded-lg bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-200", note)]
    : [];
  return panel([
    ...noteNodes,
    el("h2", "text-2xl font-extrabold", term.name),
    el("p", "text-sm text-slate-500 dark:text-slate-400", term.nameEn),
    el("dl", "mt-3", "", [
      cardRow("card.category", category),
      cardRow("card.does", term.does),
      cardRow("card.output", term.output),
      cardRow("card.input", term.inputs.join(", ")),
      cardRow("card.owner", term.owner),
      cardRow("card.aliases", term.aliases.join(", ") || "-"),
      cardRow("card.why", term.why),
      cardRow("card.source", term.source),
    ]),
    button(t("card.close"), onClose),
  ]);
}

export function pauseScreen(onResume: () => void): HTMLElement {
  return panel([el("h2", "text-2xl font-extrabold text-center", t("pause.title")), button(t("pause.resume"), onResume)]);
}

export type EndSummary = {
  cleared: boolean;
  score: number;
  best: number;
  newBest: boolean;
  maxCombo: number;
  wrongTerms: Term[];
  grade: Grade;
  accuracyPercent: number;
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

export function endScreen(summary: EndSummary, onReview: (term: Term) => void, onRetry: () => void): HTMLElement {
  const wrongList =
    summary.wrongTerms.length === 0
      ? [el("p", "text-sm text-slate-500 dark:text-slate-400", t("end.noWrong"))]
      : [el("div", "flex flex-wrap gap-2", "", summary.wrongTerms.map((term) => button(term.name, () => onReview(term), SUB_BUTTON)))];
  const scoreLine = el("p", "mt-3 text-xl font-bold tabular-nums");
  countUp(scoreLine, (value) => t("end.score", { score: value }), summary.score);
  const root = panel([
    el("h2", "text-3xl font-extrabold pr-24", summary.cleared ? t("end.clear") : t("end.over")),
    scoreLine,
    el("p", "text-slate-600 dark:text-slate-400", t("end.accuracy", { accuracy: summary.accuracyPercent })),
    el("p", "text-slate-600 dark:text-slate-400", `${t("end.best", { best: summary.best })}${summary.newBest ? ` · ${t("end.newBest")}` : ""}`),
    el("p", "text-slate-600 dark:text-slate-400", t("end.maxCombo", { maxCombo: summary.maxCombo })),
    el("h3", "mt-4 mb-2 font-semibold", t("end.wrongTitle")),
    ...wrongList,
    button(t("end.retry"), onRetry),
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
