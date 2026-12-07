import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// 다크 모드 hover 지킴이 — 다크 배경(dark:bg-)을 따로 준 버튼에 hover 색이 밝은 모드 것뿐이면,
// 다크 모드에서 마우스를 올릴 때 배경이 거의 흰색이 되고 글자는 밝은 색 그대로라 글자가 안 보인다
// (2026-12-08 준 발견: 📅 오늘의 칸 · 🎓 수료증 · 카드 실습장 링크 · 도감 칸)

const STRING_LITERAL = /"[^"\n]*"|`[^`]*`/g;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return path.endsWith(".ts") ? [path] : [];
  });
}

/** hover 배경 + 다크 배경은 있는데 다크 hover 배경이 없는 클래스 묶음 */
function missingDarkHover(text: string): string[] {
  return (text.match(STRING_LITERAL) ?? []).filter(
    (literal) => literal.includes("hover:bg-") && literal.includes("dark:bg-") && !literal.includes("dark:hover:bg-"),
  );
}

describe("다크 모드 hover 지킴이", () => {
  it("다크 배경이 있는 버튼은 다크 hover 배경도 있다 (src 전부 + index.html)", () => {
    const files = [...sourceFiles(resolve("src")), resolve("index.html")];
    const problems = files.flatMap((file) => missingDarkHover(readFileSync(file, "utf8")).map((literal) => `${file}: ${literal}`));
    expect(problems).toEqual([]);
  });

  it("검사 자체가 문제를 잡는다", () => {
    expect(missingDarkHover(`"bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/40"`)).toHaveLength(1);
    expect(missingDarkHover(`"bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/40 dark:hover:bg-orange-900/50"`)).toHaveLength(0);
    expect(missingDarkHover(`"bg-sky-600 text-white hover:bg-sky-500"`)).toHaveLength(0);
  });
});
