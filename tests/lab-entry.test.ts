import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { packsForLanguage } from "../src/content-loader/registry";
import { labEntry, labStepUrl } from "../src/core/lab-link";
import { MapMode } from "../src/map-mode";
import { createMemoryStorage } from "../src/platform/storage";
import { realPacks } from "./real-packs";

// Design lab-entry 1·2·3장
describe("LE-03 실습장 주소", () => {
  it("영문 팩이면 ?lang=en, 아니면 그대로, 실습장 없으면 없음", () => {
    expect(labEntry("lab/index.html", "en")).toBe("lab/index.html?lang=en");
    expect(labEntry("lab/index.html", "ko")).toBe("lab/index.html");
    expect(labEntry("lab/index.html", undefined)).toBe("lab/index.html");
    expect(labEntry(undefined, "en")).toBeUndefined();
  });

  it("칸 카드의 단계 링크도 영어 표시를 달고 간다", () => {
    expect(labStepUrl(labEntry("lab/index.html", "en"), "S3 Material Issue")).toBe("lab/index.html?lang=en#S3");
  });

  it("지도의 🧪 주소 — 한국어 지도는 그대로, 영문 지도는 ?lang=en", () => {
    const ko = MapMode.from(packsForLanguage(realPacks(), "ko"), createMemoryStorage());
    const en = MapMode.from(packsForLanguage(realPacks(), "en"), createMemoryStorage());
    expect(ko?.mapView("T").labUrl).toBe("lab/index.html");
    expect(en?.mapView("T").labUrl).toBe("lab/index.html?lang=en");
  });
});

describe("LE-04 실습장 연결 코드", () => {
  const lab = readFileSync(resolve("public", "lab", "index.html"), "utf8");
  const bridge = lab.slice(lab.indexOf("/* TERM DROP 실습장 연결 코드"));

  it("영어 안내·번역 금지는 ?lang=en일 때만 (한국어판은 그 앞에서 끝남)", () => {
    const guard = bridge.indexOf('get("lang") !== "en") return;');
    expect(guard).toBeGreaterThan(0);
    expect(bridge.indexOf("This lab is in Korean")).toBeGreaterThan(guard);
    expect(bridge.indexOf('setAttribute("translate", "no")')).toBeGreaterThan(guard);
  });
});
