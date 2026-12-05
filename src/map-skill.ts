import { MAX_STARS } from "./core/constants";
import type { MapData } from "./core/types";
import { lapLit, type MapProgress } from "./map-progress";

/** 실력 대시보드 숫자 (Design skill-cert 1장) — 지도·진행만 보고 계산하는 순수 함수 */
export type Count = { done: number; total: number };
export type SkillStats = {
  /** 별을 1개 이상 받은 칸(버튼) / 전체 칸 */
  buttons: Count;
  /** 도감에 모은 카드 / 전체 카드 */
  cards: Count;
  /** 해결한 사건 / 전체 사건 */
  incidents: Count;
  /** 받은 별 합 / 최대 별 */
  stars: Count;
  /** 모든 칸에 별이 있으면 수료 */
  complete: boolean;
  /** 🏅 업적 — 얻은 것 / 아직 (Design fun-pack 2장) */
  badges: { id: BadgeId; earned: boolean }[];
};

export const BADGE_IDS = ["firstStar", "threeStars", "lap1", "allButtons", "incident1", "incidentAll", "cards30", "cardsAll", "streak3", "streak7"] as const;
export type BadgeId = (typeof BADGE_IDS)[number];
const CARDS_BADGE = 30;
const STREAK_SHORT = 3;
const STREAK_LONG = 7;

export function skillStats(map: MapData, progress: MapProgress, cardIds: ReadonlySet<string>, bestStreak = 0): SkillStats {
  const buttons = map.nodes.filter((node) => (progress.stars[node.id] ?? 0) > 0).length;
  const stars = map.nodes.reduce((sum, node) => sum + (progress.stars[node.id] ?? 0), 0);
  const cards = progress.dex.filter((id) => cardIds.has(id)).length;
  const solved = progress.solved.filter((id) => map.incidents.some((item) => item.id === id)).length;
  const complete = map.nodes.length > 0 && buttons === map.nodes.length;
  const firstLap = map.laps[0];
  const earned: Record<BadgeId, boolean> = {
    firstStar: buttons > 0,
    threeStars: map.nodes.some((node) => (progress.stars[node.id] ?? 0) >= MAX_STARS),
    lap1: firstLap !== undefined && lapLit(map, firstLap, progress),
    allButtons: complete,
    incident1: solved > 0,
    incidentAll: map.incidents.length > 0 && solved === map.incidents.length,
    cards30: cards >= CARDS_BADGE,
    cardsAll: cardIds.size > 0 && cards === cardIds.size,
    streak3: bestStreak >= STREAK_SHORT,
    streak7: bestStreak >= STREAK_LONG,
  };
  return {
    badges: BADGE_IDS.map((id) => ({ id, earned: earned[id] })),
    buttons: { done: buttons, total: map.nodes.length },
    cards: { done: cards, total: cardIds.size },
    incidents: { done: solved, total: map.incidents.length },
    stars: { done: stars, total: map.nodes.length * MAX_STARS },
    complete,
  };
}
