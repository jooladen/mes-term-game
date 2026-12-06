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
  /** 실습장(시뮬레이터) 주소 — 있으면 카드 이름 대조 + 버튼 카드 링크 */
  lab?: string | undefined;
  /** 팩 언어 (없으면 ko) */
  lang?: Language | undefined;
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

/** holds·needs·giver·next = 공장 지도 버튼 카드에서 자동으로 만드는 4가지 (Design factory-map 3장) */
export const QUESTION_KINDS = ["classify", "input", "output", "authored", "holds", "needs", "giver", "next"] as const;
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

/** 문제 문구 템플릿 — `{name}` 자리에 용어 이름이 들어간다 (용어 카드 문제에만 씀) */
export type PromptTemplates = Record<"classify" | "input" | "output", string>;

/** 버튼 카드 문제 문구 — `{label}`(버튼 이름), `{item}`(필요한 것) */
export type NodePromptTemplates = Record<"holds" | "needs" | "giver" | "next", string>;

/** 필요한 것 하나와 그걸 만들어 주는 쪽 (giver: 표준 이름 또는 "앞 버튼: …") */
export type NeedItem = { item: string; giver: string; note?: string | undefined };

/** 회의 한 장면의 한 줄 — 누가 + 말 (Design meeting-scene 1장) */
export type MeetingLine = { who: string; line: string };

/** 공장 지도의 칸 = 버튼 하나 = 다섯 줄 카드 (Design factory-map 2장) */
export type ButtonCard = SystemMarks & {
  id: string;
  label: string;
  icon: string;
  /** ① 손에 쥐는 것 */
  holds: string;
  /** ② 필요한 것 + 누가 */
  needs: NeedItem[];
  /** ⑤ 다음에 받는 것 */
  next: string;
  /** ③ 열리는 조건 */
  can: string;
  source: string;
  /** 헷갈리기 쉬운 점 — 카드 맨 위 "⚠ 헷갈림 주의" (예: S0 ≠ SO) */
  caution?: string | undefined;
  /** 이 칸에서 함께 나오는 직접 쓴 문제 id */
  questionIds: string[];
  /** 칸을 깨면 뜨는 회의 한 장면 */
  meeting?: MeetingLine[] | undefined;
};

/** 사건 파일 (3바퀴) — 증상 하나, 깜빡이는 칸 하나, 원인을 맞히는 문제들 */
export type Incident = { id: string; title: string; nodeId: string; questionIds: string[] };

export type MapLap = { lap: number; title: string; nodeIds: string[] };

/** 지도 "누가"의 앞 버튼 접두어 — 팩 언어마다 다름 (기본 "앞 버튼: ", Design english-edition 1장) */
export type MapData = {
  givers: string[];
  laps: MapLap[];
  nodes: ButtonCard[];
  incidents: Incident[];
  previousPrefix?: string | undefined;
  /** 사슬 밖 "바탕" 칸 (기준정보) — 오더가 지나가지 않음, 바퀴마다 함께 밝혀야 함 (Design factory-map 7-3) */
  baseIds?: string[] | undefined;
  /** 순서 없는 묶음 (준비 3종) — 지도에서 화살표 대신 "＋" */
  groups?: string[][] | undefined;
};

/** 화면·팩 언어 (Design english-edition 1장) */
export const LANGUAGES = ["ko", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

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
  /** resolving = 답한 직후 정답·오답 표시 중에 멈춘 경우 (Design play-guard 2장) */
  resumeTo: "falling" | "countdown" | "resolving";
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
