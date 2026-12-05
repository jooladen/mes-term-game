import { MAX_STARS } from "./core/constants";
import type { MapData, MapLap } from "./core/types";

/** 공장 지도 진행 — 칸별 별, 해결한 사건, 모은 카드 (Design factory-map 3·5·6장) */
export type MapProgress = { stars: Record<string, number>; solved: string[]; dex: string[] };

/** 별 기준: 정답률 90% 이상 ⭐⭐⭐ · 70% 이상 ⭐⭐ · 그 외 클리어 ⭐ · 게임 오버 0 */
export const STAR_THRESHOLDS = { three: 0.9, two: 0.7 } as const;

export function emptyProgress(): MapProgress {
  return { stars: {}, solved: [], dex: [] };
}

/** 저장된 문자열 → 진행. 깨졌거나 없으면 빈 진행 (게임은 계속) */
export function parseProgress(raw: string | null): MapProgress {
  if (!raw) return emptyProgress();
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object") return emptyProgress();
    const record = data as Partial<MapProgress>;
    const stars = record.stars && typeof record.stars === "object" ? record.stars : {};
    return {
      stars: Object.fromEntries(Object.entries(stars).filter(([, value]) => typeof value === "number")),
      solved: Array.isArray(record.solved) ? record.solved.filter((id) => typeof id === "string") : [],
      dex: Array.isArray(record.dex) ? record.dex.filter((id) => typeof id === "string") : [],
    };
  } catch {
    return emptyProgress();
  }
}

export function starsFor(accuracy: number, cleared: boolean): number {
  if (!cleared) return 0;
  if (accuracy >= STAR_THRESHOLDS.three) return MAX_STARS;
  if (accuracy >= STAR_THRESHOLDS.two) return 2;
  return 1;
}

/** 칸 결과 기록 — 별은 더 좋을 때만 갱신 */
export function recordNode(progress: MapProgress, nodeId: string, stars: number): MapProgress {
  const previous = progress.stars[nodeId] ?? 0;
  return stars > previous ? { ...progress, stars: { ...progress.stars, [nodeId]: stars } } : progress;
}

export function recordIncident(progress: MapProgress, incidentId: string, cleared: boolean): MapProgress {
  if (!cleared || progress.solved.includes(incidentId)) return progress;
  return { ...progress, solved: [...progress.solved, incidentId] };
}

/** 도감 — 힌트 없이 맞힌 카드를 모은다 */
export function collect(progress: MapProgress, cardId: string): MapProgress {
  return progress.dex.includes(cardId) ? progress : { ...progress, dex: [...progress.dex, cardId] };
}

export function lapLit(lap: MapLap, progress: MapProgress): boolean {
  return lap.nodeIds.every((id) => (progress.stars[id] ?? 0) > 0);
}

/**
 * 지금 지도에 보이는 바퀴 — 앞 바퀴를 다 밝혀야 다음 바퀴가 나타난다 (준 승인).
 * 칸 자체는 잠그지 않는다 (v0.4 "모두 열림").
 */
export function visibleLap(map: MapData, progress: MapProgress): MapLap | undefined {
  let current = map.laps[0];
  for (const lap of map.laps.slice(1)) {
    if (!current || !lapLit(current, progress)) break;
    current = lap;
  }
  return current;
}

/** 3바퀴 = 사건 파일: 마지막 바퀴까지 다 밝히면 나타난다 */
export function incidentsUnlocked(map: MapData, progress: MapProgress): boolean {
  const last = map.laps[map.laps.length - 1];
  return map.incidents.length > 0 && last !== undefined && visibleLap(map, progress) === last && lapLit(last, progress);
}

export type MapTarget = { kind: "node"; id: string } | { kind: "incident"; id: string } | { kind: "done" };

/** "▶ 다음 칸" — 보이는 바퀴에서 별 0개인 첫 칸 → 안 풀린 사건 → 완주 */
export function nextTarget(map: MapData, progress: MapProgress): MapTarget {
  const lap = visibleLap(map, progress);
  const node = lap?.nodeIds.find((id) => (progress.stars[id] ?? 0) === 0);
  if (node) return { kind: "node", id: node };
  if (incidentsUnlocked(map, progress)) {
    const incident = map.incidents.find((item) => !progress.solved.includes(item.id));
    if (incident) return { kind: "incident", id: incident.id };
  }
  return { kind: "done" };
}

/** 칸 하나를 끝낸 뒤 바퀴가 새로 열렸는지 (배너용) — 2바퀴 = 2, 사건 = laps.length + 1 */
export function newlyOpenedLap(map: MapData, before: MapProgress, after: MapProgress): number | null {
  const lapBefore = visibleLap(map, before)?.lap;
  const lapAfter = visibleLap(map, after)?.lap;
  if (lapAfter !== undefined && lapAfter !== lapBefore) return lapAfter;
  if (!incidentsUnlocked(map, before) && incidentsUnlocked(map, after)) return map.laps.length + 1;
  return null;
}
