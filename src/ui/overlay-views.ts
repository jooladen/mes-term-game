import { MIN_VIEWPORT } from "../core/constants";
import type { Category, GameState } from "../core/types";
import type { Card } from "../play-content";
import { buttonCardScreen } from "./button-card";
import { dexScreen, type DexGroup } from "./dex-screen";
import { beatScreen, cardScreen, endScreen, pauseScreen, tooSmallScreen, type EndHandlers, type EndSummary } from "./dom";
import { t } from "./i18n";
import { mapScreen, type MapHandlers, type MapView } from "./map-screen";
import { questionCardScreen } from "./question-card";
import { startScreen, type TitleHandlers, type TitleInfo } from "./title-screen";

/** map = 공장 지도(첫 화면), start = 용어 연습장(팩·판 고르기), playing, ended */
export type Phase = "map" | "start" | "playing" | "ended";

export type ViewInput = {
  tooSmall: boolean;
  phase: Phase;
  reviewCardId: string | null;
  state: GameState;
  /** 타이틀에서 고른 팩·판 — 바뀌면 타이틀 화면을 다시 그린다 */
  titleKey: string;
  /** 지도 진행 버전 — 바뀌면 지도를 다시 그린다 */
  mapKey: string;
  dexOpen: boolean;
  dexCardId: string | null;
  /** 판이 끝난 순간 1초 문구 (Design round-feedback 2장) */
  beat?: string | null;
};

/** 지금 띄워야 할 오버레이 이름 — 바뀔 때만 DOM을 다시 만든다 (순수 함수) */
export function viewKeyFor(input: ViewInput): string {
  const { tooSmall, phase, reviewCardId, state, titleKey } = input;
  if (tooSmall) return "tooSmall";
  if (input.beat) return `beat:${input.beat}`;
  if (phase === "map") {
    if (input.dexCardId) return `dexcard:${input.dexCardId}`;
    return input.dexOpen ? "dex" : `map:${input.mapKey}`;
  }
  if (phase === "start") return `start:${titleKey}`;
  if (phase === "ended") return reviewCardId ? `review:${reviewCardId}` : "end";
  if (state.status !== "paused") return "none";
  return state.pause?.reason === "card" ? `card:${state.pause.cardId ?? ""}` : "pause";
}

export type OverlayDeps = TitleHandlers &
  EndHandlers & {
    cards: ReadonlyMap<string, Card>;
    categories: readonly Category[];
    /** 지금 카드 묶음 팩의 실습장 주소 (없으면 링크 없음) */
    lab?: string | undefined;
    /** 지도 "누가"의 앞 버튼 접두어 (팩 언어별) */
    previousPrefix?: string | undefined;
    summary: EndSummary | null;
    endTitleLabel: string;
    title: TitleInfo;
    mapView: () => MapView | null;
    mapHandlers: MapHandlers;
    dexGroups: () => DexGroup[];
    /** 도감 위 "3일 뒤 재시험 정답률" (없으면 null) */
    dexStat: () => string | null;
    onOpenDexCard: (cardId: string) => void;
    onCloseDex: () => void;
    onCloseDexCard: () => void;
    onCloseReview: () => void;
    onCloseCard: () => void;
    onResume: () => void;
    /** 일시정지에서 판을 그만두고 나감 — 기록 없이 (Design play-guard 4장) */
    onQuit: () => void;
  };

/** 카드 종류에 맞는 화면 — 용어 카드, 직접 쓴 문제 해설 카드, 버튼 카드 */
function cardView(card: Card | undefined, deps: OverlayDeps, onClose: () => void, note: string): HTMLElement | null {
  if (!card) return null;
  if (card.kind === "term") return cardScreen(card.term, deps.categories, onClose, note);
  if (card.kind === "button") return buttonCardScreen(card.node, onClose, note, { lab: deps.lab, previousPrefix: deps.previousPrefix });
  return questionCardScreen(card.question, onClose, note);
}

export function buildOverlay(view: string, deps: OverlayDeps): HTMLElement | null {
  const separator = view.indexOf(":");
  const kind = separator < 0 ? view : view.slice(0, separator);
  const card = deps.cards.get(separator < 0 ? "" : view.slice(separator + 1));
  switch (kind) {
    case "tooSmall":
      return tooSmallScreen(MIN_VIEWPORT.width, MIN_VIEWPORT.height);
    case "beat":
      return beatScreen(view.slice(separator + 1));
    case "map": {
      const mapView = deps.mapView();
      return mapView ? mapScreen(mapView, deps.mapHandlers) : null;
    }
    case "dex":
      return dexScreen(deps.dexGroups(), { onOpen: deps.onOpenDexCard, onBack: deps.onCloseDex }, deps.dexStat());
    case "dexcard":
      return cardView(card, deps, deps.onCloseDexCard, "");
    case "start":
      return startScreen(deps.title, deps);
    case "end":
      return deps.summary ? endScreen(deps.summary, deps, deps.endTitleLabel) : null;
    case "review":
      return cardView(card, deps, deps.onCloseReview, "");
    case "card":
      return cardView(card, deps, deps.onCloseCard, t("card.hintNote"));
    case "pause":
      return pauseScreen(deps.onResume, deps.onQuit);
    default:
      return null;
  }
}
