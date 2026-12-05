import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { ButtonCard, MapData, Term } from "../src/core/types";
import { setLanguage, setTouch, t } from "../src/ui/i18n";

const read = <T>(path: string): T => JSON.parse(readFileSync(resolve(path), "utf8")) as T;

describe("CP-03 터치 기기 문구", () => {
  afterEach(() => {
    setTouch(false);
    setLanguage("ko");
  });

  it("PC는 키 안내 그대로, 터치는 끝의 (Esc)·(Enter)·(P)를 뺀다", () => {
    expect(t("card.close")).toBe("닫기 (Esc)");
    setTouch(true);
    expect(t("card.close")).toBe("닫기");
    expect(t("end.retry")).toBe("다시 하기");
    expect(t("pause.resume")).toBe("계속하기");
    expect(t("map.toMap")).toBe("공장 지도로");
  });

  it("터치용 문구가 따로 있으면 그것 (연습장 조작 안내)", () => {
    setTouch(true);
    expect(t("start.controls")).toBe("블록 탭 = 카드 · 아래 칸 탭 = 고르기 · ⏸ 일시정지");
    expect(t("start.titleControls")).toBe("팩·판을 눌러 고르기");
    setLanguage("en");
    expect(t("card.close")).toBe("Close");
    expect(t("start.controls")).toMatch(/^Tap a block/);
  });

  it("키 안내가 없는 문구는 그대로", () => {
    setTouch(true);
    expect(t("map.title")).toBe("공장 지도");
  });
});

describe("CP-02 '입고' 두 뜻", () => {
  it("MES 기본 팩은 '자재입고'(현장 별칭에 '입고'), 지도 S7은 생산입고라고 주의 줄", () => {
    const receiving = read<Term[]>("content/packs/mes-basic/terms.json").find((term) => term.id === "receiving");
    expect(receiving?.name).toBe("자재입고");
    expect(receiving?.aliases).toContain("입고");
    const s7 = (path: string): ButtonCard | undefined => read<MapData>(path).nodes.find((node) => node.id === "btn-receipt");
    expect(s7("content/packs/dev-core/map.json")?.caution).toMatch(/생산입고.*자재입고와 다름/);
    expect(s7("content/packs/dev-core-en/map.json")?.caution).toMatch(/not material receiving/);
  });

  it("한국어 용어 이름에 '입고' 하나만 쓰는 곳이 없다", () => {
    const names = [...read<Term[]>("content/packs/mes-basic/terms.json"), ...read<Term[]>("content/packs/dev-core/terms.json")].map((term) => term.name);
    expect(names).not.toContain("입고");
  });
});
