import { describe, expect, it } from "vitest";
import enMap from "../content/packs/dev-core-en/map.json";
import koMap from "../content/packs/dev-core/map.json";
import { buildNodeQuestions, confusableGivers } from "../src/core/node-questions";
import { createRng } from "../src/core/rng";
import type { MapData } from "../src/core/types";

// Design master-data-source — 준 규칙: 실습장 기준정보는 이 앱에서 "ERP에서 받음"(회사마다 다름), 소속은 MES
const TEMPLATES = { holds: "{label}", needs: "{label}", giver: "{item}", next: "{label}" };
const SEEDS = 60;
const PACKS = [
  { lang: "ko", map: koMap as MapData, master: "기준정보 (ERP에서 받음)", floor: "현장", old: "기준정보 담당" },
  { lang: "en", map: enMap as MapData, master: "Master data (from ERP)", floor: "Shop floor", old: "Master data owner" },
] as const;

describe("MD-02 헷갈리는 '누가' 이름", () => {
  it("ERP ↔ 기준정보(ERP에서 받음), 앞 버튼: S1 기준정보 ↔ 기준정보(ERP에서 받음)", () => {
    expect(confusableGivers("기준정보 (ERP에서 받음)", "ERP")).toBe(true);
    expect(confusableGivers("ERP", "기준정보 (ERP에서 받음)")).toBe(true);
    expect(confusableGivers("기준정보 (ERP에서 받음)", "앞 버튼: S1 기준정보")).toBe(true);
    expect(confusableGivers("Master data (from ERP)", "Prev button: S1 Master Data")).toBe(true);
  });

  it("관계없는 이름은 헷갈리지 않는다", () => {
    expect(confusableGivers("기준정보 (ERP에서 받음)", "현장")).toBe(false);
    expect(confusableGivers("ERP", "IF 담당")).toBe(false);
    expect(confusableGivers("앞 버튼: S2 확정", "현장")).toBe(false);
  });
});

describe.each(PACKS)("MD-01·02 $lang 지도", ({ map, master, floor, old }) => {
  it("옛 이름이 남지 않고, 표준 이름은 4개 그대로", () => {
    expect(JSON.stringify(map)).not.toContain(old);
    expect(map.givers).toHaveLength(4);
    expect(map.givers).toContain(master);
  });

  it("S1 카드 메모는 '어떻게' — MES 배치(스케줄러)가 IS에서 가져옴, 회사마다 다름 (v0.7.12 준 현장 방식)", () => {
    const notes = map.nodes.find((node) => node.id === "btn-master")?.needs.map((need) => need.note ?? "") ?? [];
    expect(notes.length).toBeGreaterThan(0);
    for (const note of notes) {
      // 가져오는 쪽 = MES 배치, 어디서 = IS, 원본 = ERP
      expect(note).toMatch(/MES(의)? (배치|batch)/);
      expect(note).toMatch(/IS(에서)?/);
      expect(note).toMatch(/(가져|pulls)/);
      expect(note).toMatch(/(회사마다|vary by company)/);
    }
  });

  it("BOM.QTY_PER는 기준정보(ERP에서 받음), PBT·비가동은 현장 (실습장: 착수 화면에서 입력)", () => {
    const needs = map.nodes.flatMap((node) => node.needs);
    expect(needs.find((need) => need.item.startsWith("BOM.QTY_PER"))?.giver).toBe(master);
    expect(needs.find((need) => need.item.startsWith("PBT"))?.giver).toBe(floor);
  });

  it("정답이 기준정보(ERP에서 받음)인 '누가' 문제에는 ERP·앞 버튼: S1이 보기로 안 나오고, 보기는 늘 4개", () => {
    let seen = 0;
    for (const node of map.nodes) {
      for (let seed = 1; seed <= SEEDS; seed += 1) {
        const giver = buildNodeQuestions(node, map.nodes, map.givers, TEMPLATES, createRng(seed), map.previousPrefix).find((question) => question.kind === "giver");
        expect(giver?.choices).toHaveLength(4);
        const answer = giver?.choices[giver.answerIndex] ?? "";
        const wrong = giver?.choices.filter((_, index) => index !== giver.answerIndex) ?? [];
        expect(wrong.some((choice) => confusableGivers(answer, choice))).toBe(false);
        if (answer === master) seen += 1;
      }
    }
    // 정답이 기준정보인 경우를 실제로 여러 번 확인했다
    expect(seen).toBeGreaterThan(SEEDS);
  });
});
