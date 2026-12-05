import { describe, expect, it } from "vitest";
import { ERP_SEND_MARK } from "../src/core/constants";
import { createRng } from "../src/core/rng";
import { MapMode } from "../src/map-mode";
import { STORAGE_KEYS, createMemoryStorage } from "../src/platform/storage";
import { setLanguage, t } from "../src/ui/i18n";
import { realPacks } from "./real-packs";

const TEMPLATES = { holds: "{label}", needs: "{label}", giver: "{item}", next: "{label}" };
/** 안내 문구 "문제 5~6개"의 범위 (Design map-legend 4장) — 문구와 실제 문제 수가 어긋나면 여기서 실패 */
const ROUND_MIN = 5;
const ROUND_MAX = 6;

describe("ML-04 안내 문구 = 실제 문제 수", () => {
  it("지도의 모든 칸 판은 5~6문제", () => {
    const mode = MapMode.from(realPacks(), createMemoryStorage());
    if (!mode) throw new Error("지도 모드 없음");
    const sizes = mode.map.nodes.map((node) => mode.buildRound({ kind: "node", id: node.id }, TEMPLATES, createRng(1)).length);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(ROUND_MIN);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(ROUND_MAX);
  });

  it("한·영 문구에 같은 범위가 쓰여 있다", () => {
    setLanguage("ko");
    expect(t("map.hint")).toContain(`${ROUND_MIN}~${ROUND_MAX}`);
    expect(t("legend.round")).toContain(`${ROUND_MIN}~${ROUND_MAX}`);
    setLanguage("en");
    expect(t("map.hint")).toContain(`${ROUND_MIN}–${ROUND_MAX}`);
    expect(t("legend.round")).toContain(`${ROUND_MIN}–${ROUND_MAX}`);
    setLanguage("ko");
  });
});

describe("ML-03 첫 방문 범례", () => {
  it("처음엔 열림 → 봤다고 저장하면 다음부턴 닫힘", () => {
    const storage = createMemoryStorage();
    const mode = MapMode.from(realPacks(), storage);
    if (!mode) throw new Error("지도 모드 없음");
    expect(mode.mapView("T").legendOpen).toBe(true);
    mode.markLegendSeen();
    expect(storage.get(STORAGE_KEYS.legendSeen)).not.toBeNull();
    expect(mode.mapView("T").legendOpen).toBe(false);
    // 새로 불러와도 (새로 고침) 닫힘
    expect(MapMode.from(realPacks(), storage)?.mapView("T").legendOpen).toBe(false);
  });
});

describe("ML-01 ERP로 보냄 표시", () => {
  it("받은 별(★)과 다른 모양", () => {
    expect(ERP_SEND_MARK).toBe("✉️");
    expect(ERP_SEND_MARK).not.toContain("★");
  });
});
