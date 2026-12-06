import { labEntry } from "./core/lab-link";
import type { MapMode, RoundSpec } from "./map-mode";
import type { PackSession } from "./pack-session";
import type { Card } from "./play-content";
import type { Category } from "./core/types";
import type { EndSummary } from "./ui/dom";
import { t } from "./ui/i18n";
import type { OverlayDeps, Phase } from "./ui/overlay-views";

/** GameApp이 오버레이에 넘기는 동작들 */
export type AppActions = {
  startRound: (spec: RoundSpec) => void;
  startNext: () => void;
  retry: () => void;
  leaveEnd: () => void;
  goPractice: () => void;
  toMap: () => void;
  setReview: (cardId: string | null) => void;
  setDex: (open: boolean) => void;
  setDexCard: (cardId: string | null) => void;
  selectPack: (index: number) => void;
  selectStage: (stage: number) => void;
  closeCard: () => void;
  resume: () => void;
  playSound: (kind: "token" | "envelope") => void;
};

export type OverlayContext = {
  phase: Phase;
  session: PackSession;
  mapMode: MapMode | null;
  round: RoundSpec;
  summary: EndSummary | null;
};

/** 지금 쓰는 카드 묶음 — 지도 화면(도감)이나 지도의 칸·사건이면 지도 팩, 연습장이면 고른 팩 */
export function activeCards(context: OverlayContext): { cards: ReadonlyMap<string, Card>; categories: readonly Category[]; lab: string | undefined } {
  const pack = context.mapMode && (context.phase === "map" || context.round.kind !== "stage") ? context.mapMode.loaded.pack : context.session.content.pack;
  const cards = context.mapMode && pack === context.mapMode.loaded.pack ? context.mapMode.cards : context.session.content.cards;
  // 영문 팩이면 "?lang=en" — 실습장에 영어 안내 띠 (Design lab-entry 1장)
  return { cards, categories: pack.categories, lab: labEntry(pack.lab, pack.lang) };
}

/** 오버레이 화면들이 쓰는 데이터와 동작을 한곳에서 묶는다 (app.ts 300줄 기준으로 분리) */
export function overlayDeps(context: OverlayContext, actions: AppActions): OverlayDeps {
  const { session, mapMode } = context;
  const { cards, categories, lab } = activeCards(context);
  return {
    cards,
    categories,
    lab,
    previousPrefix: mapMode?.map.previousPrefix,
    summary: context.summary,
    endTitleLabel: context.round.kind === "stage" ? t("end.title") : t("map.toMap"),
    title: session.titleInfo(),
    mapView: () => mapMode?.mapView(session.content.brand.title) ?? null,
    mapHandlers: {
      onNode: (id) => actions.startRound({ kind: "node", id }),
      onIncident: (id) => actions.startRound({ kind: "incident", id }),
      onNext: actions.startNext,
      onDex: () => actions.setDex(true),
      onPractice: actions.goPractice,
      onReview: () => actions.startRound({ kind: "review" }),
      onAnimate: actions.playSound,
      onLegendShown: () => mapMode?.markLegendSeen(),
      onReset: () => mapMode?.resetProgress(),
    },
    dexGroups: () => mapMode?.dexGroups() ?? [],
    dexStat: () => mapMode?.recallLabel() ?? null,
    onOpenDexCard: (id) => actions.setDexCard(id),
    onCloseDex: () => actions.setDex(false),
    onCloseDexCard: () => actions.setDexCard(null),
    onStart: () => actions.startRound({ kind: "stage" }),
    onToMap: mapMode ? actions.toMap : undefined,
    onSelectPack: actions.selectPack,
    onSelectStage: actions.selectStage,
    onReview: (cardId) => actions.setReview(cardId),
    onRetry: actions.retry,
    onTitle: actions.leaveEnd,
    onCloseReview: () => actions.setReview(null),
    onCloseCard: actions.closeCard,
    onResume: actions.resume,
    // 결과 창의 나가기와 같은 곳(지도 판 → 지도, 연습장 → 판 고르기). finishGame을 거치지 않아 기록·복습 반영 없음
    onQuit: actions.leaveEnd,
  };
}
