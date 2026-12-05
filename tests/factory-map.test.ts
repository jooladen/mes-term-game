import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { MAX_NODE_QUESTIONS, buildNodeQuestions, shortItem } from "../src/core/node-questions";
import { createRng } from "../src/core/rng";
import type { MapData, NodePromptTemplates } from "../src/core/types";
import { checkMap } from "../src/content-loader/check-map";
import type { LoadedPack } from "../src/content-loader/load-pack";
import { assemblePacks } from "../src/content-loader/registry";
import { MapMode } from "../src/map-mode";
import {
  collect,
  emptyProgress,
  incidentsUnlocked,
  newlyOpenedLap,
  nextTarget,
  parseProgress,
  recordIncident,
  recordNode,
  starsFor,
  tokenNode,
  visibleLap,
  type MapProgress,
} from "../src/map-progress";
import { createMemoryStorage } from "../src/platform/storage";
import { arrowTo, snakePosition } from "../src/ui/map-screen";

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

const TEMPLATES: NodePromptTemplates = { holds: "{label} 쥐는 것", needs: "{label} 필요", giver: "{item} 누가", next: "{label} 다음" };

function realPacks(): LoadedPack[] {
  const result = assemblePacks(readPackFiles("pack.json"), readPackFiles("terms.json"), readPackFiles("questions.json"), readPackFiles("map.json"));
  if (!result.ok) throw new Error(result.errors.join("\n"));
  return result.packs;
}

const devCore = (): LoadedPack & { map: MapData } => {
  const pack = realPacks().find((item) => item.map !== null);
  if (!pack?.map) throw new Error("지도 팩 없음");
  return { ...pack, map: pack.map };
};

/** 바퀴의 모든 칸에 별 1개 */
function lightLap(progress: MapProgress, nodeIds: readonly string[]): MapProgress {
  return nodeIds.reduce((acc, id) => recordNode(acc, id, 1), progress);
}

describe("실제 공장 지도 (dev-core/map.json)", () => {
  it("지도가 로딩되고 칸 11개 · 바퀴 2개 · 사건 4건 — S1 기준정보는 사슬 밖 바탕, 준비 3종은 순서 없는 묶음", () => {
    const { map } = devCore();
    expect(map.nodes).toHaveLength(11);
    expect(map.baseIds).toEqual(["btn-master"]);
    expect(map.laps.map((lap) => lap.nodeIds.length)).toEqual([7, 10]);
    expect(map.laps.every((lap) => lap.nodeIds[0] === "btn-s0" && !lap.nodeIds.includes("btn-master"))).toBe(true);
    expect(map.groups).toEqual([["btn-issue", "btn-check", "btn-assign"]]);
    expect(map.incidents).toHaveLength(4);
  });

  it("S0 카드는 'SO 아님'을 주의 줄로, S1 칸은 버튼 없음·표 5개를 담는다", () => {
    const { map, questions } = devCore();
    const s0 = map.nodes.find((node) => node.id === "btn-s0");
    const s1 = map.nodes.find((node) => node.id === "btn-master");
    expect(s0?.caution).toMatch(/판매오더\(SO\) 아님/);
    expect(s0?.questionIds).toContain("s0-not-so");
    expect(s1?.holds).toMatch(/^ITEM·BOM·ROUTING·EQUIPMENT·WORKER/);
    expect(s1?.can).toMatch(/버튼 없음/);
    expect(questions.find((question) => question.id === "s1-no-button")?.answer).toBe("없음 (표 펼치기만)");
  });

  it("'다음' 오답은 정답과 같은 버튼·단계를 언급하지 않는다 (S1 ↔ 확정의 '불출·점검·배치')", () => {
    const { map } = devCore();
    const confirm = map.nodes.find((node) => node.id === "btn-confirm");
    const master = map.nodes.find((node) => node.id === "btn-master");
    if (!confirm || !master) throw new Error("칸 없음");
    for (let seed = 1; seed <= 10; seed += 1) {
      const [, , , next] = buildNodeQuestions(master, map.nodes, map.givers, TEMPLATES, createRng(seed));
      expect(next?.choices).not.toContain(confirm.next);
      const [, , , confirmNext] = buildNodeQuestions(confirm, map.nodes, map.givers, TEMPLATES, createRng(seed));
      expect(confirmNext?.choices).not.toContain(master.next);
    }
  });

  it("칸마다 자동 문제 4개 — 정답은 카드에 적힌 값, 보기 4개는 서로 다르다", () => {
    const { map } = devCore();
    for (let seed = 1; seed <= 20; seed += 1) {
      for (const node of map.nodes) {
        const questions = buildNodeQuestions(node, map.nodes, map.givers, TEMPLATES, createRng(seed));
        expect(questions.map((question) => question.kind)).toEqual(["holds", "needs", "giver", "next"]);
        for (const question of questions) {
          expect(new Set(question.choices).size).toBe(4);
          expect(question.cardId).toBe(node.id);
        }
        const answer = (index: number): string => questions[index]?.choices[questions[index]?.answerIndex ?? -1] ?? "";
        expect(answer(0)).toBe(node.holds);
        expect(node.needs.map((need) => need.item)).toContain(answer(1));
        expect(node.needs.map((need) => need.giver)).toContain(answer(2));
        expect(answer(3)).toBe(node.next);
      }
    }
  });

  it("'손에 쥐는 것'은 칸마다 첫 낱말(테이블명)이 달라, 보기 칸에서 3줄로 잘려도 구별된다", () => {
    const { map } = devCore();
    const firstWords = map.nodes.map((node) => node.holds.split(" ")[0]);
    expect(new Set(firstWords).size).toBe(map.nodes.length);
  });

  it("'필요한 것' 오답에 이 칸의 진짜 재료가 섞이지 않는다", () => {
    const { map } = devCore();
    for (const node of map.nodes) {
      const own = new Set(node.needs.map((need) => need.item));
      const needs = buildNodeQuestions(node, map.nodes, map.givers, TEMPLATES, createRng(7))[1];
      const wrong = needs?.choices.filter((_, index) => index !== needs.answerIndex) ?? [];
      expect(wrong.some((choice) => own.has(choice))).toBe(false);
    }
  });

  it("'필요한 것' 오답은 이 버튼 이후에 생기는 것을 먼저 쓴다 (S0이면 S0·뒤 버튼이 만드는 것만)", () => {
    const { map } = devCore();
    const s0 = map.nodes[0];
    if (!s0) throw new Error("칸 없음");
    const madeByChain = new Set(map.nodes.flatMap((node) => node.needs).filter((need) => need.giver.startsWith("앞 버튼: ")).map((need) => need.item));
    const needs = buildNodeQuestions(s0, map.nodes, map.givers, TEMPLATES, createRng(3))[1];
    const wrong = needs?.choices.filter((_, index) => index !== needs.answerIndex) ?? [];
    expect(wrong.every((choice) => madeByChain.has(choice))).toBe(true);
  });

  it("'누가?' 블록 문구는 끝 괄호 설명을 빼서 3줄 안에 물음이 보인다", () => {
    expect(shortItem("INSPECTION.PASS_QTY (합격 수량)")).toBe("INSPECTION.PASS_QTY");
    expect(shortItem("MOCK_SAP_ORDER (DELIVERED_YN = N)")).toBe("MOCK_SAP_ORDER");
    expect(shortItem("BOM.QTY_PER")).toBe("BOM.QTY_PER");
    const { map } = devCore();
    for (const node of map.nodes) {
      const giver = buildNodeQuestions(node, map.nodes, map.givers, TEMPLATES, createRng(2))[2];
      expect(giver?.prompt).not.toMatch(/\)/);
    }
  });

  it("'다음' 오답에 같은 단계(S4 등)로 시작하는 헷갈리는 보기가 없다", () => {
    const { map } = devCore();
    const check = map.nodes.find((node) => node.id === "btn-check");
    if (!check) throw new Error("점검 칸 없음");
    const next = buildNodeQuestions(check, map.nodes, map.givers, TEMPLATES, createRng(5))[3];
    const wrong = next?.choices.filter((_, index) => index !== next.answerIndex) ?? [];
    expect(wrong.some((choice) => choice.startsWith("S4"))).toBe(false);
  });

  it("칸 한 판 = 자동 4 + 연결 문제, 최대 6문제 · 사건 판 = 연결된 문제 전부", () => {
    const mode = MapMode.from(realPacks(), createMemoryStorage());
    if (!mode) throw new Error("지도 모드 없음");
    for (const node of mode.map.nodes) {
      const round = mode.buildRound({ kind: "node", id: node.id }, TEMPLATES, createRng(1));
      expect(round.length).toBe(Math.min(MAX_NODE_QUESTIONS, 4 + node.questionIds.length));
    }
    for (const incident of mode.map.incidents) {
      expect(mode.buildRound({ kind: "incident", id: incident.id }, TEMPLATES, createRng(1))).toHaveLength(incident.questionIds.length);
    }
    expect(mode.buildRound({ kind: "node", id: "없는칸" }, TEMPLATES, createRng(1))).toEqual([]);
  });
});

describe("지도 진행 (map-progress)", () => {
  it("별 기준: 90% ⭐⭐⭐ · 70% ⭐⭐ · 그 외 ⭐ · 게임 오버 0", () => {
    expect(starsFor(0.95, true)).toBe(3);
    expect(starsFor(0.9, true)).toBe(3);
    expect(starsFor(0.7, true)).toBe(2);
    expect(starsFor(0.5, true)).toBe(1);
    expect(starsFor(1, false)).toBe(0);
  });

  it("별은 더 좋을 때만 갱신, 사건은 클리어해야 해결, 도감은 중복 없이", () => {
    let progress = recordNode(emptyProgress(), "a", 2);
    expect(recordNode(progress, "a", 1)).toBe(progress);
    progress = recordNode(progress, "a", 3);
    expect(progress.stars.a).toBe(3);
    expect(recordIncident(progress, "i", false).solved).toEqual([]);
    expect(recordIncident(progress, "i", true).solved).toEqual(["i"]);
    const once = collect(progress, "c");
    expect(collect(once, "c")).toBe(once);
  });

  it("1바퀴를 다 밝혀야 2바퀴, 2바퀴를 다 밝혀야 사건 파일이 나타난다", () => {
    const { map } = devCore();
    const [lap1, lap2] = map.laps;
    if (!lap1 || !lap2) throw new Error("바퀴 없음");
    const base = map.baseIds ?? [];
    let progress = emptyProgress();
    expect(visibleLap(map, progress)).toBe(lap1);
    // 기준정보(바탕)가 먼저 — 원본 사슬 "① 초기화(기준정보) → ② S0". 토큰은 사슬 첫 칸에서 대기
    expect(nextTarget(map, progress)).toEqual({ kind: "node", id: "btn-master" });
    expect(tokenNode(map, progress)).toBe("btn-s0");
    expect(nextTarget(map, lightLap(progress, base))).toEqual({ kind: "node", id: lap1.nodeIds[0] });
    // 바탕을 안 밝히면 사슬을 다 밝혀도 2바퀴가 안 열린다
    expect(visibleLap(map, lightLap(progress, lap1.nodeIds))).toBe(lap1);
    const almost = lightLap(progress, [...base, ...lap1.nodeIds.slice(0, -1)]);
    expect(visibleLap(map, almost)).toBe(lap1);
    progress = lightLap(progress, [...base, ...lap1.nodeIds]);
    expect(newlyOpenedLap(map, almost, progress)).toBe(2);
    expect(visibleLap(map, progress)).toBe(lap2);
    // 2바퀴에서 새로 들어온 칸(점검)이 다음 칸
    expect(nextTarget(map, progress)).toEqual({ kind: "node", id: "btn-check" });
    const lit = lightLap(progress, lap2.nodeIds);
    expect(incidentsUnlocked(map, lit)).toBe(true);
    expect(newlyOpenedLap(map, progress, lit)).toBe(3);
    expect(nextTarget(map, lit)).toEqual({ kind: "incident", id: map.incidents[0]?.id });
    const done = map.incidents.reduce((acc, incident) => recordIncident(acc, incident.id, true), lit);
    expect(nextTarget(map, done)).toEqual({ kind: "done" });
  });

  it("저장값이 깨져도 빈 진행으로 계속 (게임은 멈추지 않는다)", () => {
    expect(parseProgress(null)).toEqual(emptyProgress());
    expect(parseProgress("{깨짐")).toEqual(emptyProgress());
    expect(parseProgress('{"stars":{"a":2,"b":"x"},"solved":[1,"i"],"dex":"no"}')).toEqual({ stars: { a: 2 }, solved: ["i"], dex: [] });
  });
});

describe("지도 모드 (MapMode)", () => {
  it("기준정보(바탕)를 깨도 토큰은 그대로, 사슬 칸을 깨면 토큰이 다음 사슬 칸으로 달린다", () => {
    const storage = createMemoryStorage();
    const mode = MapMode.from(realPacks(), storage);
    if (!mode) throw new Error("지도 모드 없음");
    expect(mode.nextSpec()).toEqual({ kind: "node", id: "btn-master" });
    mode.record({ kind: "node", id: "btn-master" }, 1, true);
    const afterBase = mode.mapView("T");
    expect(afterBase.move).toBeNull();
    expect(afterBase.base[0]?.stars).toBe(3);
    expect(afterBase.tokenAt).toBe("btn-s0");
    expect(mode.record({ kind: "node", id: "btn-s0" }, 1, true)).toBe(false);
    const view = mode.mapView("TERM DROP");
    expect(view.nodes[0]?.stars).toBe(3);
    expect(view.move).toEqual({ fromId: "btn-s0", toId: "btn-receive", envelope: false });
    expect(mode.mapView("TERM DROP").move).toBeNull();
    // 새로 만들어도 저장소에서 진행을 읽는다
    expect(MapMode.from(realPacks(), storage)?.nextSpec()).toEqual({ kind: "node", id: "btn-receive" });
  });

  it("★ 칸을 깨면 봉투가 날아간다 (화면에서 🏢 ERP 표지로)", () => {
    const mode = MapMode.from(realPacks(), createMemoryStorage());
    if (!mode) throw new Error("지도 모드 없음");
    mode.record({ kind: "node", id: "btn-issue" }, 1, true);
    expect(mode.mapView("T").move).toEqual({ fromId: "btn-issue", toId: "btn-s0", envelope: true });
  });

  it("1바퀴 마지막 칸을 깨면 true + 2바퀴 배너, 게임 오버면 별 0 · 토큰 그대로", () => {
    const mode = MapMode.from(realPacks(), createMemoryStorage());
    if (!mode) throw new Error("지도 모드 없음");
    const lap1 = mode.map.laps[0]?.nodeIds ?? [];
    expect(mode.record({ kind: "node", id: lap1[0] ?? "" }, 0.1, false)).toBe(false);
    expect(mode.mapView("T").move).toBeNull();
    mode.record({ kind: "node", id: "btn-master" }, 1, true);
    lap1.slice(0, -1).forEach((id) => mode.record({ kind: "node", id }, 1, true));
    expect(mode.record({ kind: "node", id: lap1.at(-1) ?? "" }, 1, true)).toBe(true);
    const view = mode.mapView("T");
    expect(view.banner).toContain("2");
    expect(view.nodes).toHaveLength(10);
    expect(view.base.map((item) => item.node.id)).toEqual(["btn-master"]);
  });

  it("준비 3종: 2바퀴에서 불출 ＋ 점검 ＋ 배치 (순서 없음), 1바퀴엔 불출 하나라 표시 없음", () => {
    const mode = MapMode.from(realPacks(), createMemoryStorage());
    if (!mode) throw new Error("지도 모드 없음");
    const lap1View = mode.mapView("T").nodes;
    expect(lap1View.some((item) => item.joinNext || item.anyOrder)).toBe(false);
    ["btn-master", ...(mode.map.laps[0]?.nodeIds ?? [])].forEach((id) => mode.record({ kind: "node", id }, 1, true));
    const lap2View = mode.mapView("T").nodes;
    const flags = Object.fromEntries(lap2View.map((item) => [item.node.id, [item.joinNext, item.anyOrder]]));
    expect(flags["btn-issue"]).toEqual([true, true]);
    expect(flags["btn-check"]).toEqual([true, true]);
    expect(flags["btn-assign"]).toEqual([false, true]);
    expect(flags["btn-confirm"]).toEqual([false, false]);
  });

  it("도감: 지도 팩 카드만 — 다른 팩의 같은 id(MES 기본 work-order)는 모이지 않는다", () => {
    const mode = MapMode.from(realPacks(), createMemoryStorage());
    if (!mode) throw new Error("지도 모드 없음");
    mode.collect("btn-issue", "dev-core");
    mode.collect("팩에없는카드", "dev-core");
    mode.collectFrom({ kind: "stage" }, "mes-basic", "work-order");
    expect(mode.dexGroups()[2]?.items.find((item) => item.id === "work-order")?.collected).toBe(false);
    // CP-01: 용어 카드 줄에는 "연습장 4판에서 모입니다" 안내
    expect(mode.dexGroups()[2]?.noteKey).toBe("dex.termsNote");
    mode.collectFrom({ kind: "stage" }, "dev-core", "work-order");
    mode.collectFrom({ kind: "node", id: "btn-s0" }, "mes-basic", "s0-create");
    const groups = mode.dexGroups();
    expect(groups[0]?.items.find((item) => item.id === "btn-issue")?.collected).toBe(true);
    expect(groups[2]?.items.find((item) => item.id === "work-order")?.collected).toBe(true);
    expect(groups[1]?.items.find((item) => item.id === "s0-create")?.collected).toBe(true);
    expect(mode.mapView("T").dexLabel).toMatch(/^📖 3\//);
  });

  it("지도가 없는 팩만 있으면 지도 모드도 없다 (연습장만)", () => {
    const packs = realPacks().map((pack) => ({ ...pack, map: null }));
    expect(MapMode.from(packs, createMemoryStorage())).toBeNull();
  });
});

describe("지도 검사 (checkMap)", () => {
  const base = (): MapData => ({
    givers: ["기준정보 담당", "ERP", "IF 담당", "현장"],
    laps: [{ lap: 1, title: "1바퀴", nodeIds: ["a"] }],
    nodes: [{ id: "a", label: "A", icon: "🅰", holds: "h", needs: [{ item: "x", giver: "ERP" }], next: "n", can: "c", source: "s", questionIds: [] }],
    incidents: [],
  });

  it("정상 지도는 오류 0건", () => {
    expect(checkMap(base(), [], new Set())).toEqual([]);
  });

  it("표준이 아닌 '누가', 없는 앞 버튼, 없는 문제, 없는 칸, 중복 id를 잡는다", () => {
    const map = base();
    const node = map.nodes[0];
    if (!node) throw new Error("칸 없음");
    node.needs.push({ item: "y", giver: "구매팀" }, { item: "z", giver: "앞 버튼: 없는버튼" });
    node.questionIds = ["q-없음"];
    map.laps.push({ lap: 2, title: "2바퀴", nodeIds: ["유령"] });
    map.incidents.push({ id: "inc", title: "사건", nodeId: "유령", questionIds: ["q-없음"] });
    const errors = checkMap(map, [], new Set(["a"]));
    expect(errors.join("\n")).toMatch(/중복된 id/);
    expect(errors.join("\n")).toMatch(/표준 이름이 아님 '구매팀'/);
    expect(errors.join("\n")).toMatch(/없는 버튼 '없는버튼'/);
    expect(errors.join("\n")).toMatch(/없는 문제 'q-없음'/);
    expect(errors.join("\n")).toMatch(/없는 칸 '유령'/);
  });

  it("바탕 칸을 사슬에 또 넣거나, 바탕·묶음에 없는 칸을 쓰면 잡는다", () => {
    const map = { ...base(), baseIds: ["a", "없는바탕"], groups: [["a", "없는묶음"]] };
    const errors = checkMap(map, [], new Set()).join("\n");
    expect(errors).toMatch(/바탕 칸 'a'은 사슬에 넣지 않음/);
    expect(errors).toMatch(/baseIds: 없는 칸 '없는바탕'/);
    expect(errors).toMatch(/groups: 없는 칸 '없는묶음'/);
  });
});

describe("지도 배치 (뱀 모양)", () => {
  it("4칸씩 ㄹ자로 꺾이고, 화살표가 다음 칸을 가리킨다", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map(snakePosition).map(({ row, col }) => `${row}${col}`)).toEqual([
      "00", "01", "02", "03", "13", "12", "11", "10", "20",
    ]);
    expect([0, 3, 4, 7, 9].map((index) => arrowTo(index, 10))).toEqual(["▶", "▼", "◀", "▼", null]);
  });
});
