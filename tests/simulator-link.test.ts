import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { checkLabNames, parseLabSchema } from "../src/content-loader/lab-schema";
import { labStepUrl } from "../src/core/lab-link";

const SAMPLE = `
<script>const WO = { OPS_DONE: 'OPS_DONE' }; const FG_ITEM = 'FG-1';</script>
CREATE TABLE BOM (
  PARENT_ITEM_CD VARCHAR(20) NOT NULL,
  QTY_PER        NUMBER      NOT NULL
);
CREATE TABLE INSPECTION (
  INSP_NO  VARCHAR(20) PRIMARY KEY,
  INSP_QTY NUMBER NOT NULL, PASS_QTY NUMBER NOT NULL, FAIL_QTY NUMBER NOT NULL
);
CREATE VIEW V_WO_KPI_BASE AS SELECT 1;
`;

describe("실습장 대조 (lab-schema)", () => {
  const schema = parseLabSchema(SAMPLE);

  it("테이블·뷰와 칼럼을 읽는다 — 한 줄에 칼럼이 여러 개여도", () => {
    expect([...schema.tables.keys()]).toEqual(["BOM", "INSPECTION", "V_WO_KPI_BASE"]);
    expect([...(schema.tables.get("INSPECTION") ?? [])]).toEqual(["INSP_NO", "INSP_QTY", "PASS_QTY", "FAIL_QTY"]);
  });

  it("맞는 이름은 통과 — 상태값·코드 상수도 앱의 이름", () => {
    const result = checkLabNames("BOM.QTY_PER · INSPECTION.PASS_QTY · OPS_DONE · FG_ITEM · PARENT_ITEM_CD", schema);
    expect(result).toEqual({ dotted: 2, names: 5, errors: [] });
  });

  it("없는 테이블·없는 칼럼·없는 이름을 잡는다", () => {
    const { errors } = checkLabNames("BOM.QTY_PERR · WORKORDER.PLAN_QTY · IF_FLAGG", schema);
    expect(errors.join("\n")).toMatch(/BOM에 칼럼 QTY_PERR 이 없음/);
    expect(errors.join("\n")).toMatch(/테이블 WORKORDER 이 시뮬레이터에 없음/);
    expect(errors.join("\n")).toMatch(/'IF_FLAGG': 시뮬레이터 어디에도 없는 이름/);
  });

  it("실제 실습장 사본과 dev-core 콘텐츠는 대조 0건", () => {
    const path = resolve("public", "lab", "index.html");
    expect(existsSync(path)).toBe(true);
    const lab = parseLabSchema(readFileSync(path, "utf8"));
    const dir = resolve("content", "packs", "dev-core");
    const text = ["terms.json", "questions.json", "map.json"].map((file) => readFileSync(resolve(dir, file), "utf8")).join("\n");
    const result = checkLabNames(text, lab);
    expect(result.errors).toEqual([]);
    expect(lab.tables.size).toBeGreaterThanOrEqual(25);
    expect(result.dotted).toBeGreaterThan(0);
  });

  it("실습장 사본에 단계 이동 연결 코드가 붙어 있고, DOCTYPE이 맨 앞", () => {
    const html = readFileSync(resolve("public", "lab", "index.html"), "utf8");
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("TERM DROP 실습장 연결 코드");
    expect(html.indexOf("TERM DROP 실습장 연결 코드")).toBeLessThan(html.lastIndexOf("</body>"));
  });
});

describe("실습장 링크 (labStepUrl)", () => {
  it("칸 이름의 S 번호로 단계 주소를 만든다", () => {
    expect(labStepUrl("lab/index.html", "S3 불출")).toBe("lab/index.html#S3");
    expect(labStepUrl("lab/index.html", "S1 기준정보")).toBe("lab/index.html#S1");
  });

  it("실습장이 없거나 S 번호가 없으면 링크 없음", () => {
    expect(labStepUrl(undefined, "S3 불출")).toBeNull();
    expect(labStepUrl("lab/index.html", "불출")).toBeNull();
  });
});
