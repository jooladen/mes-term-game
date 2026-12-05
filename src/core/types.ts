// core 타입 — 브라우저·라이브러리에 의존하지 않는다

export type Category = {
  id: string;
  label: string;
};

export type StageInfo = {
  stage: number;
  title: string;
};

export type Pack = {
  id: string;
  title: string;
  version: string;
  categories: Category[];
  stages: StageInfo[];
};

/** 인물 카드 = 문제 생성의 원천 데이터 */
export type Term = {
  id: string;
  name: string;
  nameEn: string;
  category: string;
  does: string;
  output: string;
  inputs: string[];
  owner: string;
  aliases: string[];
  why: string;
  source: string;
  stage: number;
};

export const QUESTION_KINDS = ["classify", "input", "output"] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];

export type Question = {
  id: string;
  kind: QuestionKind;
  termId: string;
  prompt: string;
  choices: string[];
  answerIndex: number;
};

/** 문제 문구 템플릿 — `{name}` 자리에 용어 이름이 들어간다 */
export type PromptTemplates = Record<QuestionKind, string>;

export type QuestionIssue = {
  termId: string;
  kind: QuestionKind;
  reason: string;
};

export type Rng = () => number;

export type GameStatus =
  | "countdown"
  | "falling"
  | "resolving"
  | "paused"
  | "stageClear"
  | "gameOver";

export type PauseReason = "card" | "hidden" | "user";

export type FallingBlock = {
  question: Question;
  /** null = 아직 칸을 고르지 않음 */
  lane: number | null;
  /** 위에서부터 내려온 행 수 */
  y: number;
  /** 이 문제를 푸는 중 카드를 열었는지 (힌트 사용 → 점수 없음 + 재출제) */
  hinted: boolean;
};

export type Feedback = {
  correct: boolean;
  hinted: boolean;
  chosenLane: number | null;
  answerIndex: number;
  remainingMs: number;
};

export type PauseInfo = {
  reason: PauseReason;
  termId?: string;
  resumeTo: "falling" | "countdown";
};

export type GameState = {
  status: GameStatus;
  countdownMs: number;
  deck: Question[];
  current: FallingBlock | null;
  floorRows: number;
  score: number;
  combo: number;
  maxCombo: number;
  correctCount: number;
  answeredCount: number;
  speedMultiplier: number;
  wrongTermIds: string[];
  feedback: Feedback | null;
  pause: PauseInfo | null;
};

/** 화면 테마 — render와 ui가 같이 쓰므로 core에 둔다 (레이어 간 가로 의존 방지) */
export type Theme = "dark" | "light";

export type Command =
  | { type: "left" }
  | { type: "right" }
  | { type: "drop" }
  | { type: "choose"; lane: number }
  | { type: "openCard" }
  | { type: "closeCard" }
  | { type: "pause"; reason: PauseReason }
  | { type: "resume" };
