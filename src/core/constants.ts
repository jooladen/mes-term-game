// 게임 상수 — 밸런스 조정은 이 파일에서만 한다 (Design 3장)

export const LANE_COUNT = 4;
export const FIELD_ROWS = 12;
export const FLOOR_LIMIT = 8;
export const COMBO_FOR_FLOOR_DOWN = 5;

/** 행/초 — 관계 문제는 읽을 거리가 많아 느리게 */
export const BASE_SPEED = { classify: 1.0, relation: 0.6 } as const;
export const SPEED_STEP_PER_CORRECT = 0.03;
export const MAX_SPEED_MULTIPLIER = 1.8;

export const POINTS_BASE = 100;
export const POINTS_PER_COMBO = 10;

export const FEEDBACK_MS = { correct: 400, wrong: 1200 } as const;
export const REQUEUE_GAP = { min: 2, max: 5 } as const;
export const COUNTDOWN_MS = 3000;

/** 이보다 작으면 "창을 키워 주세요". 휴대폰 세로(폭 320~)는 게임판을 줄여 보여 준다 (Design mobile-fit 2장) */
export const MIN_VIEWPORT = { width: 320, height: 480 } as const;

export const MS_PER_SECOND = 1000;

/** 공장 지도 칸의 별 최대 개수 (Design factory-map 3장) */
export const MAX_STARS = 3;

/** ERP로 보내는(송신) 버튼 표시 — 받은 별(★)과 헷갈리지 않게 봉투, 지도의 ✉️ 비행과 같은 모양 (Design map-legend 1장) */
export const ERP_SEND_MARK = "✉️";
