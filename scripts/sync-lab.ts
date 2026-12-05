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
    /* 실습장은 load 뒤에도 화면을 더 그려 페이지가 길어진다 → 휴대폰에서 스크롤이 덜 감 (폭 390 실측). 자리 잡은 뒤 한 번 더 맞춘다 */
    setTimeout(() => card.scrollIntoView({ block: "center", behavior: "smooth" }), SETTLE_MS);
  };
  const SETTLE_MS = 700;
  window.addEventListener("hashchange", go);
  window.addEventListener("load", go);

  /* 영문판 게임에서 연 실습장(?lang=en)만 — 영어 안내 띠 + 번역 금지 표시 (Design lab-entry 3장). 한국어판은 그대로 */
  if (new URLSearchParams(location.search).get("lang") !== "en") return;
  const HANGUL = /[\\uAC00-\\uD7A3]/;
  /* 한글이 하나도 없는 글(테이블·칼럼·SQL·숫자·Y/N)과 pre·code는 브라우저 번역이 바꾸지 못하게 */
  const protect = () => {
    document.querySelectorAll("pre, code").forEach((node) => node.setAttribute("translate", "no"));
    document.querySelectorAll("body *:not(script):not(style)").forEach((node) => {
      const text = node.textContent || "";
      if (text.trim() && !HANGUL.test(text) && !node.hasAttribute("translate")) node.setAttribute("translate", "no");
    });
  };
  let queued = false;
  const later = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; protect(); });
  };
  const notice = () => {
    const bar = document.createElement("div");
    bar.setAttribute("translate", "no");
    bar.setAttribute("role", "note");
    bar.style.cssText = "position:sticky;top:0;z-index:9999;display:flex;gap:12px;align-items:center;padding:10px 14px;background:#4f46e5;color:#fff;font:600 14px/1.4 system-ui,sans-serif";
    const text = document.createElement("span");
    text.style.flex = "1";
    text.textContent = "This lab is in Korean — use your browser's Translate (Chrome: right-click → Translate to English). Table/column names stay as they are.";
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "Got it";
    close.style.cssText = "border:0;border-radius:8px;padding:6px 12px;background:#fff;color:#312e81;font:700 13px system-ui,sans-serif;cursor:pointer";
    close.addEventListener("click", () => bar.remove());
    bar.append(text, close);
    document.body.prepend(bar);
  };
  const start = () => {
    notice();
    protect();
    new MutationObserver(later).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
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
