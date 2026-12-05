import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import en from "../content/i18n/en.json";
import ko from "../content/i18n/ko.json";
import { assemblePacks, packsForLanguage } from "../src/content-loader/registry";
import type { LoadedPack } from "../src/content-loader/load-pack";
import { buildNodeQuestions } from "../src/core/node-questions";
import { createRng } from "../src/core/rng";
import type { NodePromptTemplates } from "../src/core/types";
import { MapMode } from "../src/map-mode";
import { createMemoryStorage } from "../src/platform/storage";
import { detectLanguage, setLanguage, t } from "../src/ui/i18n";

const PACKS_DIR = resolve("content", "packs");
const readPackFiles = (file: string): Record<string, unknown> =>
  Object.fromEntries(
    readdirSync(PACKS_DIR).flatMap((dir) => {
      try {
        return [[`/content/packs/${dir}/${file}`, JSON.parse(readFileSync(resolve(PACKS_DIR, dir, file), "utf8"))]];
      } catch {
        return [];
      }
    }),
  );

function allPacks(): LoadedPack[] {
  const result = assemblePacks(readPackFiles("pack.json"), readPackFiles("terms.json"), readPackFiles("questions.json"), readPackFiles("map.json"));
  if (!result.ok) throw new Error(result.errors.join("\n"));
  return result.packs;
}

const byId = (id: string): LoadedPack => {
  const pack = allPacks().find((item) => item.pack.id === id);
  if (!pack) throw new Error(`팩 없음 ${id}`);
  return pack;
};

describe("화면 문구 (i18n)", () => {
  it("영어 사전은 한국어와 키가 똑같다", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(ko).sort());
  });

  it("변수 자리({name} 등)도 언어마다 같다", () => {
    const vars = (text: string): string[] => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(ko) as (keyof typeof ko)[]) expect(vars(en[key]), key).toEqual(vars(ko[key]));
  });

  it("저장값 → 없으면 브라우저 언어 (ko면 한국어, 그 외 영어)", () => {
    expect(detectLanguage("en", "ko-KR")).toBe("en");
    expect(detectLanguage("ko", "en-US")).toBe("ko");
    expect(detectLanguage(null, "ko-KR")).toBe("ko");
    expect(detectLanguage(null, "en-US")).toBe("en");
    expect(detectLanguage("fr", "ja-JP")).toBe("en");
  });

  it("setLanguage로 문구가 바뀐다", () => {
    setLanguage("en");
    expect(t("map.next", { label: "S0 Create Order" })).toBe("▶ Next: S0 Create Order");
    setLanguage("ko");
    expect(t("map.next", { label: "S0 오더생성" })).toBe("▶ 다음 칸: S0 오더생성");
  });
});

describe("언어별 팩 (packsForLanguage)", () => {
  it("고른 언어의 팩만, 없으면 전체", () => {
    const packs = allPacks();
    expect(packsForLanguage(packs, "ko").map((item) => item.pack.id)).toEqual(["dev-core", "mes-basic"]);
    expect(packsForLanguage(packs, "en").map((item) => item.pack.id)).toEqual(["dev-core-en", "mes-basic-en"]);
    const koreanOnly = packs.filter((item) => item.pack.lang !== "en");
    expect(packsForLanguage(koreanOnly, "en")).toHaveLength(koreanOnly.length);
  });
});

describe("영문 팩 = 한국어 팩과 같은 구조", () => {
  const pairs: [string, string][] = [["dev-core", "dev-core-en"], ["mes-basic", "mes-basic-en"]];

  it("판·분류 id, 용어 id·분류·판, 문제 id·판·시스템·★·흐름이 같다", () => {
    for (const [koId, enId] of pairs) {
      const [kr, eng] = [byId(koId), byId(enId)];
      expect(eng.pack.stages.map((stage) => stage.stage)).toEqual(kr.pack.stages.map((stage) => stage.stage));
      expect(eng.pack.categories.map((category) => category.id)).toEqual(kr.pack.categories.map((category) => category.id));
      expect(eng.terms.map((term) => [term.id, term.category, term.stage])).toEqual(kr.terms.map((term) => [term.id, term.category, term.stage]));
      const shape = (pack: LoadedPack) => pack.questions.map((q) => [q.id, q.stage, q.system, q.toErp, q.flow]);
      expect(shape(eng)).toEqual(shape(kr));
    }
  });

  it("지도도 같은 칸·바퀴·사건·연결 문제·★", () => {
    const [kr, eng] = [byId("dev-core").map, byId("dev-core-en").map];
    if (!kr || !eng) throw new Error("지도 없음");
    expect(eng.laps.map((lap) => lap.nodeIds)).toEqual(kr.laps.map((lap) => lap.nodeIds));
    expect(eng.nodes.map((node) => [node.id, node.system, node.toErp, node.flow, node.questionIds, node.needs.length])).toEqual(
      kr.nodes.map((node) => [node.id, node.system, node.toErp, node.flow, node.questionIds, node.needs.length]),
    );
    expect(eng.incidents.map((incident) => [incident.id, incident.nodeId, incident.questionIds])).toEqual(
      kr.incidents.map((incident) => [incident.id, incident.nodeId, incident.questionIds]),
    );
  });

  it("영문 팩에는 한글이 화면 글자로 나오지 않는다 (KR: 부제·현장 별칭 괄호 속 원어만 예외)", () => {
    for (const id of ["dev-core-en", "mes-basic-en"]) {
      const pack = byId(id);
      const visible = [
        ...pack.terms.flatMap((term) => [term.name, term.does, term.owner, term.why, term.output ?? "", ...(term.inputs ?? [])]),
        ...pack.questions.flatMap((q) => [q.prompt, q.answer, ...q.distractors, q.explain]),
        ...(pack.map?.nodes ?? []).flatMap((node) => [node.label, node.holds, node.next, node.can, ...node.needs.map((need) => need.item)]),
      ];
      expect(visible.filter((text) => /[가-힣]/.test(text))).toEqual([]);
    }
  });
});

describe("영문 지도 — 'Prev button: ' 접두어", () => {
  const TEMPLATES: NodePromptTemplates = { holds: "{label} → you get?", needs: "{label} ← needs?", giver: "{item} ← who?", next: "Who uses {label}?" };

  it("모든 칸에서 4종 문제, 정답은 카드 값, '누가' 정답이 Prev button 이름일 수 있다", () => {
    const eng = byId("dev-core-en").map;
    if (!eng) throw new Error("지도 없음");
    let sawPrevious = false;
    for (let seed = 1; seed <= 10; seed += 1) {
      for (const node of eng.nodes) {
        const questions = buildNodeQuestions(node, eng.nodes, eng.givers, TEMPLATES, createRng(seed), eng.previousPrefix);
        expect(questions.map((question) => question.kind)).toEqual(["holds", "needs", "giver", "next"]);
        const giver = questions[2];
        const answer = giver?.choices[giver.answerIndex] ?? "";
        expect(node.needs.map((need) => need.giver)).toContain(answer);
        if (answer.startsWith("Prev button: ")) sawPrevious = true;
      }
    }
    expect(sawPrevious).toBe(true);
  });

  it("지도 모드는 언어별로 진행을 따로 저장한다 (팩 id가 다름)", () => {
    const storage = createMemoryStorage();
    const english = MapMode.from(packsForLanguage(allPacks(), "en"), storage);
    english?.record({ kind: "node", id: "btn-s0" }, 1, true);
    expect(storage.get("mtg.map.dev-core-en")).toContain("btn-s0");
    expect(storage.get("mtg.map.dev-core")).toBeNull();
  });
});
