import { MIN_VIEWPORT } from "../core/constants";
import type { Category, GameState, Term } from "../core/types";
import { cardScreen, endScreen, pauseScreen, startScreen, tooSmallScreen, type EndSummary, type TitleInfo } from "./dom";
import { t } from "./i18n";

export type Phase = "start" | "playing" | "ended";

export type ViewInput = {
  tooSmall: boolean;
  phase: Phase;
  reviewTermId: string | null;
  state: GameState;
};

/** 지금 띄워야 할 오버레이 이름 — 바뀔 때만 DOM을 다시 만든다 (순수 함수) */
export function viewKeyFor({ tooSmall, phase, reviewTermId, state }: ViewInput): string {
  if (tooSmall) return "tooSmall";
  if (phase === "start") return "start";
  if (phase === "ended") return reviewTermId ? `review:${reviewTermId}` : "end";
  if (state.status !== "paused") return "none";
  return state.pause?.reason === "card" ? `card:${state.pause.termId ?? ""}` : "pause";
}

export type OverlayDeps = {
  termById: ReadonlyMap<string, Term>;
  categories: readonly Category[];
  summary: EndSummary | null;
  title: TitleInfo;
  onStart: () => void;
  onReview: (termId: string) => void;
  onCloseReview: () => void;
  onCloseCard: () => void;
  onResume: () => void;
};

export function buildOverlay(view: string, deps: OverlayDeps): HTMLElement | null {
  const [kind, termId = ""] = view.split(":");
  const term = deps.termById.get(termId);
  switch (kind) {
    case "tooSmall":
      return tooSmallScreen(MIN_VIEWPORT.width, MIN_VIEWPORT.height);
    case "start":
      return startScreen(deps.title, deps.onStart);
    case "end":
      return deps.summary ? endScreen(deps.summary, (picked) => deps.onReview(picked.id), deps.onStart) : null;
    case "review":
      return term ? cardScreen(term, deps.categories, deps.onCloseReview) : null;
    case "card":
      return term ? cardScreen(term, deps.categories, deps.onCloseCard, t("card.hintNote")) : null;
    case "pause":
      return pauseScreen(deps.onResume);
    default:
      return null;
  }
}
