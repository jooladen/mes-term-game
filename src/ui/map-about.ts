import about from "../../content/about.json";
import { button, el } from "./dom";
import { t, type MessageKey } from "./i18n";

// 만든 사람·문의 — 지도 아래 링크로 여닫는 상자 (Design share-about 2장). 앱 상태 없음

/** 연락처 칸 — content/about.json. 빈 값은 화면에 안 나온다 (준이 실제 값을 줄 때만 채움) */
export type AboutContacts = { github: string; issues: string; email: string; kakao: string; phone: string };

type ContactLink = { label: MessageKey; href: string; newTab: boolean };

/** 빈 칸을 빼고 버튼으로 만들 연락처 목록 — 순서: 오픈채팅 · 이메일 · 전화 · GitHub · 이슈 */
export function contactLinks(contacts: AboutContacts): ContactLink[] {
  const links: (ContactLink | null)[] = [
    contacts.kakao ? { label: "about.kakao", href: contacts.kakao, newTab: true } : null,
    contacts.email ? { label: "about.email", href: `mailto:${contacts.email}`, newTab: false } : null,
    contacts.phone ? { label: "about.phone", href: `tel:${contacts.phone.replace(/[^\d+]/g, "")}`, newTab: false } : null,
    contacts.github ? { label: "about.github", href: contacts.github, newTab: true } : null,
    contacts.issues ? { label: "about.issues", href: contacts.issues, newTab: true } : null,
  ];
  return links.filter((link): link is ContactLink => link !== null);
}

function contactButton(link: ContactLink): HTMLElement {
  const a = el("a", "rounded-lg bg-sky-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-sky-500", t(link.label));
  a.setAttribute("href", link.href);
  if (link.newTab) {
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener");
  }
  return a;
}

function aboutBox(onClose: () => void): HTMLElement {
  // break-keep: 한글이 낱말 중간("문 / 서")에서 줄바꿈되지 않게
  const box = el("div", "panel-pop break-keep mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/70", "", [
    el("p", "text-sm font-extrabold", t("about.title")),
    el("p", "mt-1.5 text-xs leading-snug", t("about.intro")),
    el("p", "mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400", t("about.basis")),
    el("p", "mt-2 text-sm font-bold text-emerald-700 dark:text-emerald-300", t("about.invite")),
    el("div", "mt-2 flex flex-wrap gap-1.5", "", contactLinks(about).map(contactButton)),
    button(t("legend.close"), onClose, "mt-2.5 w-full rounded-lg bg-slate-200 px-3 py-1.5 text-sm font-bold hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600"),
  ]);
  box.dataset.about = "true";
  return box;
}

/** 지도 아래 "만든 사람·문의 ›" — 누르면 slot에 상자, 다시 누르면 닫힘 */
export function aboutToggle(slot: HTMLElement): HTMLElement {
  const toggle = button(t("map.about"), () => (slot.hasChildNodes() ? slot.replaceChildren() : slot.replaceChildren(aboutBox(() => slot.replaceChildren()))),
    "shrink-0 pl-2 font-semibold underline-offset-2 hover:underline");
  toggle.dataset.aboutToggle = "true";
  return toggle;
}
