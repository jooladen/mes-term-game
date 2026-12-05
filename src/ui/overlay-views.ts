import { MIN_VIEWPORT } from "../core/constants";
import type { Category, GameState } from "../core/types";
import type { Card } from "../play-content";
import { cardScreen, endScreen, pauseScreen, tooSmallScreen, type EndHandlers, type EndSummary } from "./dom";
import { t } from "./i18n";
import { questionCardScreen } from "./question-card";
import { startScreen, type TitleHandlers, type TitleInfo } from "./title-screen";

export type Phase = "start" | "playing" | "ended";

export type ViewInput = {
  tooSmall: boolean;
  phase: Phase;
  reviewCardId: string | null;
  state: GameState;
  /** 타이틀에서 고른 팩·판 — 바뀌면 타이틀 화면을 다시 그린다 */
  titleKey: string;
};

/** 지금 띄워야 할 오버레이 이름 — 바뀔 때만 DOM을 다시 만든다 (순수 함수) */
export function viewKeyFor({ tooSmall, phase, reviewCardId, state, titleKey }: ViewInput): string {
  if (tooSmall) return "tooSmall";
  if (phase === "start") return `start:${titleKey}`;
  if (phase === "ended") return reviewCardId ? `review:${reviewCardId}` : "end";
  if (state.status !== "paused") return "none";
  return state.pause?.reason === "card" ? `card:${state.pause.cardId ?? ""}` : "pause";
}

export type OverlayDeps = TitleHandlers &
  EndHandlers & {
    cards: ReadonlyMap<string, Card>;
    categories: readonly Category[];
    summary: EndSummary | null;
    title: TitleInfo;
    onCloseReview: () => void;
    onCloseCard: () => void;
    onResume: () => void;
  };

/** 카드 종류에 맞는 화면 — 용어 카드 또는 직접 쓴 문제의 해설 카드 */
function cardView(card: Card | undefined, deps: OverlayDeps, onClose: () => void, note: string): HTMLElement | null {
  if (!card) return null;
  return card.kind === "term" ? cardScreen(card.term, deps.categories, onClose, note) : questionCardScreen(card.question, onClose, note);
}

export function buildOverlay(view: string, deps: OverlayDeps): HTMLElement | null {
  const separator = view.indexOf(":");
  const kind = separator < 0 ? view : view.slice(0, separator);
  const card = deps.cards.get(separator < 0 ? "" : view.slice(separator + 1));
  switch (kind) {
    case "tooSmall":
      return tooSmallScreen(MIN_VIEWPORT.width, MIN_VIEWPORT.height);
    case "start":
      return startScreen(deps.title, deps);
    case "end":
      return deps.summary ? endScreen(deps.summary, deps) : null;
    case "review":
      return cardView(card, deps, deps.onCloseReview, "");
    case "card":
      return cardView(card, deps, deps.onCloseCard, t("card.hintNote"));
    case "pause":
      return pauseScreen(deps.onResume);
    default:
      return null;
  }
}
