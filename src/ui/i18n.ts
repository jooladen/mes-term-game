import ko from "../../content/i18n/ko.json";
import type { PromptTemplates } from "../core/types";

export type MessageKey = keyof typeof ko;

/** 화면 문구 조회 — `{name}` 형태 변수를 치환한다. v1.0에서 언어 파일만 추가한다 */
export function t(key: MessageKey, vars: Record<string, string | number> = {}): string {
  return Object.entries(vars).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    ko[key],
  );
}

export function promptTemplates(): PromptTemplates {
  return {
    classify: ko["prompt.classify"],
    input: ko["prompt.input"],
    output: ko["prompt.output"],
  };
}
