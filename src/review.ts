/**
 * 복습 상자 (Design review-deck 1장) — 틀렸거나 힌트 본 카드를 1일 뒤 → 3일 뒤에 다시, 3일 뒤에도 맞히면 졸업.
 * 순수 계산: 지금 시각(now)은 인자로 받는다.
 */
export type ReviewBox = 1 | 2;
export type ReviewItem = { cardId: string; box: ReviewBox; due: number };
/** recall = "3일 뒤 재시험" 누적 — 2칸(3일 간격) 카드를 복습한 수와 그중 맞힌 수 (처음 Plan 성공 지표) */
export type ReviewDeck = { items: ReviewItem[]; recall: { asked: number; correct: number } };

export const DAY_MS = 86_400_000;
export const REVIEW_INTERVAL_DAYS: Record<ReviewBox, number> = { 1: 1, 2: 3 };
/** 복습 판 한 번에 최대 장수 — 칸 판(최대 6문제)과 같은 길이 */
export const REVIEW_MAX = 6;

export function emptyReview(): ReviewDeck {
  return { items: [], recall: { asked: 0, correct: 0 } };
}

/**
 * 내 기기 날짜로 days일 뒤 0시 — "내일 복습"은 24시간 뒤가 아니라 내일이 되면 (Design gap-c 1장).
 * 밤 10시에 틀린 카드도 다음 날 아침에 나온다. 서머타임이 있는 나라에서도 날짜로 계산
 */
export function dayStartAfter(now: number, days: number): number {
  const date = new Date(now);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

const dueAfter = (box: ReviewBox, now: number): number => dayStartAfter(now, REVIEW_INTERVAL_DAYS[box]);

/** 틀린(힌트 본) 카드 → 1칸, 1일 뒤. 이미 상자에 있으면 1칸으로 되돌린다 */
export function addMisses(deck: ReviewDeck, cardIds: readonly string[], now: number): ReviewDeck {
  if (cardIds.length === 0) return deck;
  const missed = new Set(cardIds);
  const kept = deck.items.filter((item) => !missed.has(item.cardId));
  return { ...deck, items: [...kept, ...[...missed].map((cardId) => ({ cardId, box: 1 as const, due: dueAfter(1, now) }))] };
}

/** 오늘(now까지) 복습할 카드 — 오래 기다린 것부터 */
export function dueItems(deck: ReviewDeck, now: number): ReviewItem[] {
  return deck.items.filter((item) => item.due <= now).sort((a, b) => a.due - b.due);
}

export type ReviewResult = { asked: readonly string[]; failed: readonly string[]; passed: readonly string[] };

/**
 * 복습 판 결과 반영 — 틀림: 1칸·1일 뒤 / 맞힘: 1칸 → 2칸·3일 뒤, 2칸 → 졸업.
 * 답하지 못한 카드(게임 오버)는 그대로. 2칸 카드는 "3일 뒤 재시험"으로 센다.
 */
export function applyReview(deck: ReviewDeck, result: ReviewResult, now: number): ReviewDeck {
  const failed = new Set(result.failed);
  const passed = new Set(result.passed.filter((id) => !failed.has(id)));
  const asked = new Set(result.asked);
  const recalled = deck.items.filter((item) => item.box === 2 && asked.has(item.cardId) && (failed.has(item.cardId) || passed.has(item.cardId)));
  const items = deck.items.flatMap((item): ReviewItem[] => {
    if (!asked.has(item.cardId)) return [item];
    if (failed.has(item.cardId)) return [{ ...item, box: 1, due: dueAfter(1, now) }];
    if (!passed.has(item.cardId)) return [item];
    return item.box === 1 ? [{ ...item, box: 2, due: dueAfter(2, now) }] : [];
  });
  return {
    items,
    recall: {
      asked: deck.recall.asked + recalled.length,
      correct: deck.recall.correct + recalled.filter((item) => passed.has(item.cardId)).length,
    },
  };
}

/** 오늘 복습할 게 없을 때 안내 — 가장 빠른 날까지 남은 날 수(올림)와 그날 장수. 상자가 비면 null */
export function nextDue(deck: ReviewDeck, now: number): { days: number; count: number } | null {
  const upcoming = deck.items.filter((item) => item.due > now);
  if (upcoming.length === 0) return null;
  const first = Math.min(...upcoming.map((item) => item.due));
  const days = Math.max(1, Math.ceil((first - now) / DAY_MS));
  return { days, count: upcoming.filter((item) => Math.ceil((item.due - now) / DAY_MS) <= days).length };
}

const PERCENT = 100;

/** 3일 뒤 재시험 정답률(%) — 아직 없으면 null */
export function recallRate(deck: ReviewDeck): number | null {
  return deck.recall.asked === 0 ? null : Math.round((deck.recall.correct / deck.recall.asked) * PERCENT);
}

/** 저장값 → 상자. 깨졌으면 빈 상자 (게임은 계속) */
export function parseReview(raw: string | null): ReviewDeck {
  if (!raw) return emptyReview();
  try {
    const data = JSON.parse(raw) as Partial<ReviewDeck>;
    const items = Array.isArray(data.items)
      ? data.items.filter((item): item is ReviewItem => typeof item?.cardId === "string" && (item.box === 1 || item.box === 2) && typeof item.due === "number")
      : [];
    const recall = data.recall && typeof data.recall.asked === "number" && typeof data.recall.correct === "number" ? data.recall : { asked: 0, correct: 0 };
    return { items, recall };
  } catch {
    return emptyReview();
  }
}
