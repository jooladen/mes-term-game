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

/**
 * 지도 아래 글자 링크 모양 ("만든 사람·문의 ›" · "용어 연습장 ›") — 글자는 작게 두고 누르는 자리만 손가락 크기(높이 32px)로.
 * 글자 높이만 하면 휴대폰에서 잘 안 눌리고 두 줄이 붙어 엉뚱한 쪽이 눌린다 (Design nav-touch 2장)
 */
export const FOOT_LINK = "inline-flex min-h-8 shrink-0 items-center rounded-md px-2 font-semibold underline-offset-2 hover:underline active:bg-slate-200 dark:active:bg-slate-700";

/** 지도 아래 "만든 사람·문의 ›" — 누르면 slot에 상자, 다시 누르면 닫힘 */
export function aboutToggle(slot: HTMLElement): HTMLElement {
  const open = (): void => {
    const box = aboutBox(() => slot.replaceChildren());
    slot.replaceChildren(box);
    // 상자는 지도 맨 아래에 열려 휴대폰에선 화면 밖 — 안 보이면 "눌러도 안 된다"로 느끼므로 보이는 곳까지 굴린다
    box.scrollIntoView({ block: "nearest" });
  };
  const toggle = button(t("map.about"), () => (slot.hasChildNodes() ? slot.replaceChildren() : open()), FOOT_LINK);
  toggle.dataset.aboutToggle = "true";
  return toggle;
}
