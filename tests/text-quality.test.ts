import { describe, expect, it } from "vitest";
import en from "../content/i18n/en.json";
import ko from "../content/i18n/ko.json";

// 마감 품질 (Design polish 1장) — 화면 문구가 한·영에서 같은 자리표시를 쓰고, 지저분한 공백·옛 표현이 없는지
const placeholders = (text: string): string => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort().join(",");
/** 영문판에 한글이 일부러 들어가는 문구 — "한국어로 보기" 버튼은 한국어 사용자가 알아보게 한글 */
const HANGUL_ALLOWED_IN_EN = new Set(["hud.language"]);
/** 잰 적 없는 시간("1분")이나 바꾼 이름("바탕 칸")이 다시 들어오지 않게 */
const RETIRED = /1분|1-min|바탕 칸/;

describe("TQ 화면 문구 품질", () => {
  const keys = Object.keys(ko) as (keyof typeof ko)[];

  it("한·영 키가 같고, 자리표시({count} 등)도 같다", () => {
    expect(Object.keys(en).sort()).toEqual([...keys].sort());
    for (const key of keys) expect(`${key}:${placeholders(en[key])}`).toBe(`${key}:${placeholders(ko[key])}`);
  });

  it("공백 두 칸·앞뒤 공백·옛 표현이 없다", () => {
    for (const [lang, dict] of [["ko", ko], ["en", en]] as const) {
      for (const key of keys) {
        const text = dict[key];
        expect(/ {2}|^\s|\s$/.test(text), `${lang}.${key} 공백`).toBe(false);
        expect(RETIRED.test(text), `${lang}.${key} 옛 표현`).toBe(false);
      }
    }
  });

  it("영문 문구에 한글 없음 (한국어로 보기 버튼만 예외)", () => {
    for (const key of keys) {
      if (HANGUL_ALLOWED_IN_EN.has(key)) continue;
      expect(/[가-힣]/.test(en[key]), `en.${key}`).toBe(false);
    }
  });
});
