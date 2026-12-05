import en from "../../content/i18n/en.json";
import ko from "../../content/i18n/ko.json";
import { QUESTION_KINDS, type Language, type PromptTemplates, type QuestionKind } from "../core/types";

export type MessageKey = keyof typeof ko;

/** 영어 사전은 한국어와 같은 키를 모두 가져야 한다 — 빠지면 typecheck 오류 (Design english-edition 1장) */
const DICTIONARIES: Record<Language, Record<MessageKey, string>> = { ko, en };

let active: Record<MessageKey, string> = ko;

export function setLanguage(language: Language): void {
  active = DICTIONARIES[language];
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
    active[key],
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
