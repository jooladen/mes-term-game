/** 내장한 굵기 3개 (styles.css @font-face와 일치) */
const WEIGHTS = [400, 700, 900] as const;
const FAMILY = "Pretendard";
const SAMPLE_PX = 16;

/**
 * 글꼴은 그 굵기가 처음 쓰일 때 내려받는다. Canvas는 DOM과 달리 그린다고 글꼴 로딩을 시작하지 않으므로
 * 게임 시작 전에 미리 요청해 둔다. 실패해도 대체 글꼴로 게임은 진행되고,
 * Canvas는 매 프레임 다시 그리므로 로딩되면 자동 반영된다.
 */
export function preloadFonts(texts: readonly string[]): void {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  const sample = [...new Set(texts.join(""))].join("");
  for (const weight of WEIGHTS) {
    document.fonts.load(`${weight} ${SAMPLE_PX}px ${FAMILY}`, sample).catch(() => undefined);
  }
}
