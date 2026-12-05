import { describe, expect, it } from "vitest";
import koMap from "../content/packs/dev-core/map.json";
import enMap from "../content/packs/dev-core-en/map.json";

// Design is-gate 4장 — IS는 버튼이 아니라 관문. 버튼은 ERP(S0) 아니면 MES에서 누른다
// 근거: 실습장 "MES는 SAP를 직접 보지 못하고, IS를 거쳐서만 받습니다", IF-PP-001 수신 = MES가 IS에 GET → MES DB의 IF_PROD_ORDER
describe("IG 지도 시스템 표시", () => {
  it.each([["ko", koMap], ["en", enMap]])("%s: S2 수신은 MES 버튼", (_lang, map) => {
    expect(map.nodes.find((node) => node.id === "btn-receive")?.system).toBe("MES");
  });

  it.each([["ko", koMap], ["en", enMap]])("%s: IS로 표시된 버튼이 없다 (IS = 칸 사이 관문)", (_lang, map) => {
    expect(map.nodes.filter((node) => node.system === "IS").map((node) => node.id)).toEqual([]);
  });

  it.each([["ko", koMap], ["en", enMap]])("%s: ERP 버튼은 S0 하나 — IS 관문이 그 다음 화살표 자리에 붙는다", (_lang, map) => {
    expect(map.nodes.filter((node) => node.system === "ERP").map((node) => node.id)).toEqual(["btn-s0"]);
  });
});
