import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import about from "../content/about.json";
import { contactLinks } from "../src/ui/map-about";

// Design share-about 1·2장
describe("SA-03·04 만든 사람·문의 연락처", () => {
  it("빈 칸은 버튼이 없다 — 값이 있는 칸 수 = 버튼 수 (준이 값을 채워도 그대로 통과)", () => {
    const filled = Object.values(about).filter((value) => value.trim() !== "").length;
    expect(contactLinks(about)).toHaveLength(filled);
  });

  // 준이 값을 붙여 넣을 때의 실수를 막는다 — 카톡 ID·개인 프로필 링크·주소 앞부분 빠짐 (2026-12-06 카톡 넣기 준비)
  it("오픈채팅은 https://open.kakao.com/ 주소만", () => {
    if (about.kakao === "") return;
    expect(about.kakao).toMatch(/^https:\/\/open\.kakao\.com\/[a-z]+\/[A-Za-z0-9]+$/);
  });

  it("이메일은 주소 모양 (mailto: 없이)", () => {
    if (about.email === "") return;
    expect(about.email).toMatch(/^[^\s@:]+@[^\s@]+\.[^\s@]+$/);
  });

  it("값을 넣으면 오픈채팅 · 이메일 · 전화 · GitHub · 이슈 순, 이메일은 mailto, 전화는 숫자만 tel", () => {
    const links = contactLinks({ github: "https://g", issues: "https://g/i", email: "a@b.c", kakao: "https://open.kakao.com/o/x", phone: "010-1234-5678" });
    expect(links.map((link) => link.href)).toEqual(["https://open.kakao.com/o/x", "mailto:a@b.c", "tel:01012345678", "https://g", "https://g/i"]);
    expect(links.filter((link) => link.newTab).map((link) => link.label)).toEqual(["about.kakao", "about.github", "about.issues"]);
  });
});

describe("SA-01 링크 미리보기 머리 정보", () => {
  const html = readFileSync(resolve("index.html"), "utf8");
  it("og 제목·설명·그림(절대 주소)·크기와 트위터 카드가 있다", () => {
    for (const tag of ['property="og:title"', 'property="og:description"', 'property="og:url"', 'name="twitter:card" content="summary_large_image"']) {
      expect(html).toContain(tag);
    }
    expect(html).toMatch(/property="og:image" content="https:\/\/[^"]+\/og\.png"/);
    expect(html).toContain('property="og:image:width" content="1200"');
  });
});
