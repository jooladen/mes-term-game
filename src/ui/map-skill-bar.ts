import type { MapDailyView } from "../daily";
import type { BadgeId, SkillStats } from "../map-skill";
import { CERT_SIZE, drawCertificate, statsLine } from "./certificate";
import { button, el } from "./dom";
import { getLanguage, t, type MessageKey } from "./i18n";

// 실력 줄 + 🎓 수료증 상자 (Design skill-cert 2장). 앱 상태 없음, 이름은 저장하지 않음

const STAT_KEY: Record<"buttons" | "cards" | "incidents" | "stars", MessageKey> = {
  buttons: "skill.buttons",
  cards: "skill.cards",
  incidents: "skill.incidents",
  stars: "skill.stars",
};

const formatStat = (key: keyof typeof STAT_KEY, count: { done: number; total: number }): string => t(STAT_KEY[key], count);

/** 이름 칸 + 미리보기 + PNG 저장 — 이름을 바꾸면 미리보기가 바로 다시 그려진다 */
function certificateForm(stats: SkillStats): HTMLElement[] {
  const canvas = el("canvas", "mt-2 w-full rounded-lg border border-slate-200 dark:border-slate-700");
  const input = el("input", "mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900") as HTMLInputElement;
  input.placeholder = t("cert.namePlaceholder");
  input.maxLength = 20;
  input.setAttribute("aria-label", t("cert.name"));
  const date = new Date().toLocaleDateString(getLanguage() === "en" ? "en-US" : "ko-KR");
  const redraw = (): void =>
    drawCertificate(canvas as HTMLCanvasElement, {
      heading: t("cert.heading"), course: t("cert.course"), name: input.value.trim() || t("cert.namePlaceholder"),
      body: t("cert.body"), stats: statsLine(stats, formatStat), date: t("cert.date", { date }), brand: t("cert.brand"),
    });
  input.addEventListener("input", redraw);
  redraw();
  const save = button(t("cert.save"), () => {
    const link = document.createElement("a");
    link.href = (canvas as HTMLCanvasElement).toDataURL("image/png");
    link.download = t("cert.file");
    link.click();
  }, "mt-2 w-full rounded-lg bg-violet-600 px-3 py-2 text-sm font-bold text-white hover:bg-violet-500");
  canvas.setAttribute("aria-label", t("cert.heading"));
  canvas.style.aspectRatio = `${CERT_SIZE.width} / ${CERT_SIZE.height}`;
  return [el("label", "mt-1 block text-xs font-bold", t("cert.name")), input, canvas, save];
}

/** 업적 이름 문구 키 — i18n "badge.<id>" */
const badgeKey = (id: BadgeId): MessageKey => `badge.${id}` as MessageKey;

/** 🏅 업적 — 얻은 것은 색, 아직은 흐리게 (Design fun-pack 2장) */
function badgeGrid(badges: SkillStats["badges"]): HTMLElement {
  const earned = badges.filter((badge) => badge.earned).length;
  const grid = el("div", "mt-2 grid grid-cols-2 gap-1", "", badges.map(({ id, earned: got }) =>
    el("span", `rounded-md px-1.5 py-1 text-[11px] font-bold leading-tight ${got ? "bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200" : "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500"}`, t(badgeKey(id)))));
  grid.dataset.badges = "true";
  return el("div", "", "", [el("p", "mt-2 text-xs font-extrabold", t("badge.title", { done: earned, total: badges.length })), grid]);
}

function certificateBox(stats: SkillStats, onClose: () => void): HTMLElement {
  const left = stats.buttons.total - stats.buttons.done;
  const box = el("div", "panel-pop break-keep mt-3 rounded-xl border border-violet-300 bg-violet-50 p-3 dark:border-violet-800 dark:bg-violet-950/40", "", [
    el("p", "text-sm font-extrabold", t("skill.cert")),
    ...(stats.complete ? certificateForm(stats) : [el("p", "mt-1.5 text-sm leading-snug", t("cert.locked", { left }))]),
    badgeGrid(stats.badges),
    button(t("legend.close"), onClose, "mt-2.5 w-full rounded-lg bg-slate-200 px-3 py-1.5 text-sm font-bold hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600"),
  ]);
  box.dataset.cert = "true";
  return box;
}

/** 📅 오늘의 칸 줄 — 누르면 그 칸 판 시작. 오늘 했으면 ✅ (Design fun-pack 1장).
 *  마우스를 올려도 색이 안 바뀐다 — 준 2026-12-08 "아무 변화도 없어야지, 공장 지도·1바퀴 글처럼" */
function dailyLine(daily: MapDailyView, onPlay: (nodeId: string) => void): HTMLElement {
  const text = daily.doneToday ? t("daily.done", { label: daily.label, streak: daily.streak }) : t("daily.todo", { label: daily.label, streak: daily.streak + 1 });
  const line = button(text, () => onPlay(daily.nodeId), `mt-1.5 w-full rounded-lg px-2 py-1.5 text-left text-xs font-bold ${daily.doneToday ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-orange-50 text-orange-800 dark:bg-orange-950/40 dark:text-orange-300"}`);
  line.dataset.daily = "true";
  return line;
}

/** 지도 머리 아래: 버튼·카드·사건·별 + [🎓 수료증], 그 아래 📅 오늘의 칸 (Design skill-cert 2장, fun-pack 1장) */
export function skillBar(stats: SkillStats, slot: HTMLElement, daily: MapDailyView | null, onPlay: (nodeId: string) => void): HTMLElement {
  const toggle = button(t("skill.cert"), () => (slot.hasChildNodes() ? slot.replaceChildren() : slot.replaceChildren(certificateBox(stats, () => slot.replaceChildren()))),
    `shrink-0 rounded-lg px-2 py-1 text-xs font-bold ${stats.complete ? "bg-violet-600 text-white hover:bg-violet-500" : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"}`);
  toggle.dataset.certToggle = "true";
  const bar = el("div", "mt-2 flex items-center justify-between gap-2", "", [
    el("span", "text-[11px] font-bold leading-snug text-slate-500 tabular-nums dark:text-slate-400", statsLine(stats, formatStat)),
    toggle,
  ]);
  bar.dataset.skill = "true";
  return el("div", "", "", [bar, ...(daily ? [dailyLine(daily, onPlay)] : [])]);
}
