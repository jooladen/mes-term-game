import type { UiAction } from "./platform/input";
import type { Phase } from "./ui/overlay-views";

/** 화면 키(Enter·Esc·P)가 할 일 (Design round-feedback 4장) */
export type UiIntent =
  | "closeReview"
  | "retry"
  | "leaveEnd"
  | "closeDexCard"
  | "closeDex"
  | "next"
  | "startStage"
  | "toMap"
  | "closeCard"
  | "togglePause";

export type UiContext = {
  phase: Phase;
  /** 결과 창에서 틀린 카드를 열어 보는 중 */
  reviewOpen: boolean;
  dexOpen: boolean;
  dexCardOpen: boolean;
  /** 카드를 열어 일시정지된 중 */
  cardPause: boolean;
  hasMap: boolean;
};

/**
 * 순수 함수 — 지금 화면과 열린 것에 따라 키가 할 일을 고른다.
 * 결과: Enter 다시 하기 · Esc 돌아가기 / 지도: Enter 다음 칸 · Esc 도감 닫기 / 연습장: Enter 시작 · Esc 지도 / 플레이: Esc·P 일시정지, 카드면 Enter로 닫기
 */
export function uiIntent(action: UiAction, ctx: UiContext): UiIntent | null {
  switch (ctx.phase) {
    case "ended":
      if (ctx.reviewOpen) return "closeReview";
      return action === "start" ? "retry" : action === "escape" ? "leaveEnd" : null;
    case "map":
      if (ctx.dexCardOpen) return "closeDexCard";
      if (ctx.dexOpen) return action === "escape" ? "closeDex" : null;
      return action === "start" ? "next" : null;
    case "start":
      if (action === "start") return "startStage";
      return action === "escape" && ctx.hasMap ? "toMap" : null;
    case "playing":
      if (action === "start") return ctx.cardPause ? "closeCard" : null;
      return "togglePause";
  }
}
