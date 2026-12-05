import en from "../../content/i18n/en.json";
import ko from "../../content/i18n/ko.json";
import { QUESTION_KINDS, type Language, type PromptTemplates, type QuestionKind } from "../core/types";

export type MessageKey = keyof typeof ko;

/** 영어 사전은 한국어와 같은 키를 모두 가져야 한다 — 빠지면 typecheck 오류 (Design english-edition 1장) */
const DICTIONARIES: Record<Language, Record<MessageKey, string>> = { ko, en };

let active: Record<MessageKey, string> = ko;
let touch = false;
/** 버튼 문구 끝의 키보드 안내 — 터치 기기에서는 뺀다 (Design clarity-pass 3장) */
const KEY_HINT = /\s*\((?:Esc|Enter|P)\)$/;

export function setLanguage(language: Language): void {
  active = DICTIONARIES[language];
}

/** 지금 화면 언어 (날짜 형식 등) */
export function getLanguage(): Language {
  return active === en ? "en" : "ko";
}

/** 손가락 기기면 키보드 안내 대신 터치 문구 */
export function setTouch(isTouch: boolean): void {
  touch = isTouch;
}

/** 터치일 때: "{key}Touch" 문구가 있으면 그것, 없으면 끝의 "(Esc)" 등을 뺀 문구 */
function lookup(key: MessageKey): string {
  if (!touch) return active[key];
  const touchKey = `${key}Touch`;
  if (touchKey in active) return active[touchKey as MessageKey];
  return active[key].replace(KEY_HINT, "");
}

/** 저장된 언어 → 없으면 브라우저 언어(한국어면 ko, 그 외 en) */
export function detectLanguage(saved: string | null, browserLanguage: string): Language {
  if (saved === "ko" || saved === "en") return saved;
  return browserLanguage.toLowerCase().startsWith("ko") ? "ko" : "en";
}

/** 화면 문구 조회 — `{name}` 형태 변수를 치환한다 */
export function t(key: MessageKey, vars: Record<string, string | number> = {}): string {
  return Object.entries(vars).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    lookup(key),
  );
}

/** 블록 위 배지 문구 — 문제 종류마다 (badge.classify …) */
export function badgeLabels(): Record<QuestionKind, string> {
  return Object.fromEntries(QUESTION_KINDS.map((kind) => [kind, active[`badge.${kind}`]])) as Record<QuestionKind, string>;
}

export function promptTemplates(): PromptTemplates {
  return {
    classify: active["prompt.classify"],
    input: active["prompt.input"],
    output: active["prompt.output"],
  };
}
