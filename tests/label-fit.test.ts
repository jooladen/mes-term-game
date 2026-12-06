/**
 * LF-04 답 칸(아래 4칸) 글자 잘림 0 (Design label-fit 3장).
 * 테스트(node)엔 글자 폭을 재는 canvas가 없어서, 브라우저에서 잰 Pretendard 600 글자 폭 표를 쓴다.
 * 표 다시 재기: dev 서버를 띄우고 브라우저 콘솔에서 content 전체 글자를 `600 100px` + 게임 FONT_FAMILY로 measureText →
 * tests/fixtures/pretendard-600-widths.json ({ widths: { 글자: 폭 } }) 으로 저장 (2026-12-06 Playwright로 잼)
 */
import { describe, expect, it } from "vitest";
import metrics from "./fixtures/pretendard-600-widths.json";
import { classicFall } from "../src/core/modes/classic-fall";
import { createRng } from "../src/core/rng";
import { MapMode, nodeTemplates } from "../src/map-mode";
import { buildPlayContent } from "../src/play-content";
import { createMemoryStorage } from "../src/platform/storage";
import { LABEL_FONT_SIZES, LABEL_TEXT_WIDTH, labelFont, labelMaxLines } from "../src/render/label-fit";
import { fitText } from "../src/render/text";
import { promptTemplates, setLanguage } from "../src/ui/i18n";
import { realPacks } from "./real-packs";

const WIDTHS: Record<string, number> = metrics.widths;
/** 커닝·반올림 여유 — 실제보다 조금 넓게 잡아 "통과했는데 화면에선 잘림"을 막는다 */
const SAFETY = 1.03;
/** 표에 없는 글자는 한글보다 넓게(안전 쪽) */
const UNKNOWN_WIDTH = 100;
const MAP_SEEDS = 60;
const STAGE_SEEDS = 20;

/** measureText만 흉내 내는 가짜 그림판 */
function fakeContext(): CanvasRenderingContext2D {
  let px = 14;
  const ctx = {
    set font(value: string) {
      px = Number(/(\d+)px/.exec(value)?.[1] ?? 14);
    },
    measureText: (text: string) => ({ width: ([...text].reduce((sum, char) => sum + (WIDTHS[char] ?? UNKNOWN_WIDTH), 0) * px * SAFETY) / 100 }),
  };
  return ctx as unknown as CanvasRenderingContext2D;
}

const ctx = fakeContext();
const fit = (text: string) => fitText(ctx, text, LABEL_TEXT_WIDTH, labelMaxLines, labelFont, LABEL_FONT_SIZES);
const isCut = (text: string): boolean => fit(text).lines.some((line) => line.endsWith("…"));

/** 영어 문구 2개는 준이 줄일 말을 고르는 중 (Plan label-fit LF-03) — 고르면 여기서 지운다 */
const WAITING_FOR_JUN = new Set([
  "PROD_LOT + LOT_INPUT + line stock − + WORK_ORDER RUNNING + first equipment RUNNING",
  "S3 Material Issue (BOM) · Equip Check · Assign Workers (ROUTING · WORKER) · S4 Chaksu (ROUTING)",
]);

function mapChoices(lang: "ko" | "en"): Set<string> {
  setLanguage(lang);
  const packs = realPacks().filter((pack) => (pack.pack.lang ?? "ko") === lang);
  const mode = MapMode.from(packs, createMemoryStorage());
  const choices = new Set<string>();
  if (!mode) return choices;
  const specs = [...mode.map.nodes.map((node) => ({ kind: "node" as const, id: node.id })), ...mode.map.incidents.map((item) => ({ kind: "incident" as const, id: item.id }))];
  for (const spec of specs) {
    for (let seed = 1; seed <= MAP_SEEDS; seed += 1) {
      mode.buildRound(spec, nodeTemplates(), createRng(seed)).forEach((question) => question.choices.forEach((choice) => choices.add(choice)));
    }
  }
  setLanguage("ko");
  return choices;
}

/** 연습장 — 팩·판 전부. 분류 보기(칸 아이콘 있음)는 아이콘 자리 때문에 3줄까지만 */
function stageChoices(lang: "ko" | "en"): { all: Set<string>; withIcon: Set<string> } {
  setLanguage(lang);
  const all = new Set<string>();
  const withIcon = new Set<string>();
  for (const loaded of realPacks().filter((pack) => (pack.pack.lang ?? "ko") === lang)) {
    for (const { stage } of loaded.pack.stages) {
      const content = buildPlayContent(loaded, stage, { title: "", tagline: "" });
      for (let seed = 1; seed <= STAGE_SEEDS; seed += 1) {
        const round = classicFall.buildRound({ terms: content.terms, authored: content.authored, categories: content.pack.categories, templates: promptTemplates(), rng: createRng(seed) });
        round.questions.forEach((question) => question.choices.forEach((choice) => (content.icons.has(choice) ? withIcon : all).add(choice)));
      }
    }
  }
  setLanguage("ko");
  return { all, withIcon };
}

describe("LF-04 답 칸 글자 잘림 0", () => {
  for (const lang of ["ko", "en"] as const) {
    it(`${lang}: 지도 판(칸·사건) 보기가 모두 칸 안에`, () => {
      const choices = mapChoices(lang);
      expect(choices.size).toBeGreaterThan(100);
      expect([...choices].filter((choice) => isCut(choice) && !WAITING_FOR_JUN.has(choice))).toEqual([]);
    });

    it(`${lang}: 연습장 보기가 모두 칸 안에, 아이콘 있는 분류는 3줄까지`, () => {
      const { all, withIcon } = stageChoices(lang);
      expect(all.size + withIcon.size).toBeGreaterThan(10);
      expect([...all, ...withIcon].filter(isCut)).toEqual([]);
      expect([...withIcon].filter((choice) => fit(choice).lines.length > 3)).toEqual([]);
    });
  }

  it("준 확인 대기 문구가 아직 실제로 잘리는지 (정리되면 이 목록을 비울 것)", () => {
    for (const text of WAITING_FOR_JUN) expect(isCut(text)).toBe(true);
  });

  it("크기별 줄 수: 14px 3줄 · 12px 4줄 · 11px 5줄", () => {
    expect(LABEL_FONT_SIZES.map(labelMaxLines)).toEqual([3, 4, 5]);
  });
});
