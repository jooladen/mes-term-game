import { MAX_STARS } from "./core/constants";
import type { MapData } from "./core/types";
import type { MapProgress } from "./map-progress";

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
};

export function skillStats(map: MapData, progress: MapProgress, cardIds: ReadonlySet<string>): SkillStats {
  const buttons = map.nodes.filter((node) => (progress.stars[node.id] ?? 0) > 0).length;
  const stars = map.nodes.reduce((sum, node) => sum + (progress.stars[node.id] ?? 0), 0);
  return {
    buttons: { done: buttons, total: map.nodes.length },
    cards: { done: progress.dex.filter((id) => cardIds.has(id)).length, total: cardIds.size },
    incidents: { done: progress.solved.filter((id) => map.incidents.some((item) => item.id === id)).length, total: map.incidents.length },
    stars: { done: stars, total: map.nodes.length * MAX_STARS },
    complete: map.nodes.length > 0 && buttons === map.nodes.length,
  };
}
