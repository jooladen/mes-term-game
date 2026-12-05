import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

// 사용법: pnpm sync:lab [원본 경로]  (기본: ../../mes-plus2/index.html)
// mes-plus2 시뮬레이터를 실습장 사본 public/lab/index.html 로 복사하고, 단계 이동 연결 코드 1곳을 붙인다.
// 원본은 손대지 않는다 (Design simulator-link 1·3장)

const SOURCE = resolve(process.argv[2] ?? "../../mes-plus2/index.html");
const TARGET = resolve("public", "lab", "index.html");
const BODY_END = "</body>";

const HEADER = "<!-- 실습장 사본 — 원본 mes-plus2/index.html. 이 파일을 고치지 말고 원본을 고친 뒤 `pnpm sync:lab` -->\n";

/** 주소 #S0~#S7 → 그 단계 카드로 스크롤 + 2초 강조. 읽기·스크롤만 하고 앱 동작에는 끼어들지 않는다 */
const BRIDGE = `<script>
/* TERM DROP 실습장 연결 코드 (sync-lab이 붙임) */
(() => {
  const HIGHLIGHT_MS = 2000;
  const go = () => {
    const step = location.hash.slice(1);
    if (!/^S[0-7]$/.test(step)) return;
    const card = document.querySelector('.step[data-step="' + step + '"]');
    if (!card) return;
    card.scrollIntoView({ block: "center", behavior: "smooth" });
    card.style.outline = "4px solid #f59e0b";
    card.style.outlineOffset = "4px";
    setTimeout(() => { card.style.outline = ""; card.style.outlineOffset = ""; }, HIGHLIGHT_MS);
  };
  window.addEventListener("hashchange", go);
  window.addEventListener("load", go);
})();
</script>
`;

const html = readFileSync(SOURCE, "utf8");
const at = html.lastIndexOf(BODY_END);
if (at < 0) throw new Error(`원본에 ${BODY_END}가 없습니다: ${SOURCE}`);
// 주석이 <!DOCTYPE> 앞에 오면 브라우저가 호환 모드로 그리므로 DOCTYPE 줄 바로 뒤에 넣는다
const doctypeEnd = /^<!DOCTYPE[^>]*>\r?\n?/i.exec(html)?.[0].length ?? 0;
mkdirSync(dirname(TARGET), { recursive: true });
writeFileSync(TARGET, html.slice(0, doctypeEnd) + HEADER + html.slice(doctypeEnd, at) + BRIDGE + html.slice(at));
console.log(`✓ 실습장 사본: ${SOURCE} → ${TARGET} (${Math.round(html.length / 1024)}KB + 연결 코드)`);
