import type { Language } from "./types";

const STAGE_IN_LABEL = /^(S\d)\b/;

/**
 * 실습장 첫 주소. 영문 팩이면 "?lang=en" — 실습장 연결 코드가 이걸 보고 영어 안내 띠를 띄운다 (Design lab-entry 1장).
 * 팩 파일의 lab은 파일 경로 그대로 (validate:content가 이 경로로 실습장을 읽음)
 */
export function labEntry(lab: string | undefined, lang: Language | undefined): string | undefined {
  if (!lab) return undefined;
  return lang === "en" ? `${lab}?lang=en` : lab;
}

/** 칸 이름 → 실습장 단계 주소 ("S3 불출" → "lab/index.html#S3"). 실습장이 없거나 S 번호가 없으면 null (Design simulator-link 4장) */
export function labStepUrl(lab: string | undefined, label: string): string | null {
  const stage = label.match(STAGE_IN_LABEL)?.[1];
  return lab && stage ? `${lab}#${stage}` : null;
}
