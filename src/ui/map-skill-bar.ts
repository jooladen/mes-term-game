import type { SkillStats } from "../map-skill";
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

function certificateBox(stats: SkillStats, onClose: () => void): HTMLElement {
  const left = stats.buttons.total - stats.buttons.done;
  const box = el("div", "panel-pop break-keep mt-3 rounded-xl border border-violet-300 bg-violet-50 p-3 dark:border-violet-800 dark:bg-violet-950/40", "", [
    el("p", "text-sm font-extrabold", t("skill.cert")),
    ...(stats.complete ? certificateForm(stats) : [el("p", "mt-1.5 text-sm leading-snug", t("cert.locked", { left }))]),
    button(t("legend.close"), onClose, "mt-2.5 w-full rounded-lg bg-slate-200 px-3 py-1.5 text-sm font-bold hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600"),
  ]);
  box.dataset.cert = "true";
  return box;
}

/** 지도 머리 아래 한 줄: 버튼·카드·사건·별 + [🎓 수료증] (Design skill-cert 2장) */
export function skillBar(stats: SkillStats, slot: HTMLElement): HTMLElement {
  const toggle = button(t("skill.cert"), () => (slot.hasChildNodes() ? slot.replaceChildren() : slot.replaceChildren(certificateBox(stats, () => slot.replaceChildren()))),
    `shrink-0 rounded-lg px-2 py-1 text-xs font-bold ${stats.complete ? "bg-violet-600 text-white hover:bg-violet-500" : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400"}`);
  toggle.dataset.certToggle = "true";
  const bar = el("div", "mt-2 flex items-center justify-between gap-2", "", [
    el("span", "text-[11px] font-bold leading-snug text-slate-500 tabular-nums dark:text-slate-400", statsLine(stats, formatStat)),
    toggle,
  ]);
  bar.dataset.skill = "true";
  return bar;
}
