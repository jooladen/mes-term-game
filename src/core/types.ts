// core 타입 — 브라우저·라이브러리에 의존하지 않는다

export type Category = {
  id: string;
  label: string;
  /** 분류 아이콘 (이모지 1개). 없으면 글자만 표시 */
  icon?: string | undefined;
};

/** 팩이 정하는 게임 겉모습 — 새 팩 = 새 게임 (Design first-impression 1장) */
export type Brand = {
  title?: string | undefined;
  subtitle?: string | undefined;
  tagline?: string | undefined;
};

export type StageInfo = {
  stage: number;
  title: string;
};

export type Pack = {
  id: string;
  title: string;
  version: string;
  /** 타이틀 선반에 표시할 팩 아이콘 */
  icon?: string | undefined;
  brand?: Brand | undefined;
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
  /** 없으면 이 용어로 관계 문제를 만들지 않고 카드에서 줄을 숨긴다 (Design dev-core-pack 3장) */
  output?: string | undefined;
  inputs?: string[] | undefined;
  owner: string;
  aliases: string[];
  why: string;
  source: string;
  stage: number;
};

export const QUESTION_KINDS = ["classify", "input", "output", "authored"] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];

/** MES 바깥까지 포함한 시스템 구분 — 배지 색으로 표시 (SAP 대신 ERP로 표기) */
export const SYSTEMS = ["ERP", "IS", "MES"] as const;
export type SystemTag = (typeof SYSTEMS)[number];

/** 카드 흐름 그림: 수신(ERP → IS → MES) · 송신(MES ─★→ IS → ERP) */
export const FLOWS = ["receive", "send"] as const;
export type Flow = (typeof FLOWS)[number];

/** 블록과 카드에 붙는 시스템 표시 */
export type SystemMarks = {
  system?: SystemTag | undefined;
  /** ERP로 보내는 항목 → ★ */
  toErp?: boolean | undefined;
  flow?: Flow | undefined;
};

export type Question = SystemMarks & {
  id: string;
  kind: QuestionKind;
  /** 이 문제의 카드 — 용어 카드 id 또는 직접 쓴 문제 id */
  cardId: string;
  prompt: string;
  choices: string[];
  answerIndex: number;
};

/** 직접 쓴 문제지 한 장 (`questions.json`) — 해설에 정답이 반드시 들어 있다 */
export type AuthoredQuestion = SystemMarks & {
  id: string;
  stage: number;
  prompt: string;
  answer: string;
  distractors: string[];
  explain: string;
  source: string;
};

/** 문제 문구 템플릿 — `{name}` 자리에 용어 이름이 들어간다 (직접 쓴 문제는 템플릿을 쓰지 않음) */
export type PromptTemplates = Record<Exclude<QuestionKind, "authored">, string>;

export type QuestionIssue = {
  cardId: string;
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
  cardId?: string;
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
  wrongCardIds: string[];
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
