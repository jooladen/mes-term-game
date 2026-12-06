export const FONT_FAMILY = "'Pretendard', 'Malgun Gothic', system-ui, sans-serif";
const LINE_GAP = 4;

/** 글자 단위로 쪼갠다 (마지막 수단) */
function splitByChar(ctx: CanvasRenderingContext2D, word: string, maxWidth: number): string[] {
  const pieces: string[] = [];
  let piece = "";
  for (const char of word) {
    if (piece !== "" && ctx.measureText(piece + char).width > maxWidth) {
      pieces.push(piece);
      piece = "";
    }
    piece += char;
  }
  return piece ? [...pieces, piece] : pieces;
}

/**
 * 한 단어가 칸보다 넓을 때만 쪼갠다. 테이블 이름은 밑줄·가운뎃점 뒤에서 먼저 끊는다
 * ("IF_PROD_ORDER" → "IF_" / "PROD_ORDER", "ITEM·BOM·ROUTING" → "ITEM·BOM·" / "ROUTING").
 * 그래도 넓은 조각만 글자 단위로 자른다.
 */
function splitLongWord(ctx: CanvasRenderingContext2D, word: string, maxWidth: number): string[] {
  if (ctx.measureText(word).width <= maxWidth) return [word];
  const parts = word.match(/[^_·]+[_·]?|[_·]/g) ?? [word];
  const lines: string[] = [];
  let line = "";
  for (const part of parts) {
    if (ctx.measureText(line + part).width <= maxWidth) {
      line += part;
      continue;
    }
    if (line) lines.push(line);
    if (ctx.measureText(part).width <= maxWidth) {
      line = part;
      continue;
    }
    const pieces = splitByChar(ctx, part, maxWidth);
    lines.push(...pieces.slice(0, -1));
    line = pieces[pieces.length - 1] ?? "";
  }
  return line ? [...lines, line] : lines;
}

/**
 * 띄어쓰기 단위로 줄을 나눈다 ("시정조치 보고서" → "시정조치" / "보고서").
 * 최대 줄 수를 넘으면 마지막 줄 끝을 …로 줄인다.
 */
export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(" ").filter(Boolean).flatMap((word) => splitLongWord(ctx, word, maxWidth));
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = word;
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${(kept[maxLines - 1] ?? "").slice(0, -1)}…`;
  return kept;
}

/**
 * 최대 줄 수 안에 들어가는 가장 큰 글자 크기를 고른다 (큰 크기부터).
 * 한국어는 대부분 기본 크기에서 들어가 화면이 그대로이고, 긴 영어 문장만 작아진다 (Design english-edition 3장).
 * 어느 크기로도 안 들어가면 가장 작은 크기로 자르고 …를 붙인다.
 */
export function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number | ((px: number) => number),
  font: (px: number) => string,
  sizes: readonly number[],
): { lines: string[]; px: number } {
  // 작은 글자는 줄을 더 쓸 수 있다 — 답 칸은 크기별로 다르게 (Design label-fit 1장)
  const limit = (px: number): number => (typeof maxLines === "number" ? maxLines : maxLines(px));
  for (const px of sizes) {
    ctx.font = font(px);
    const lines = wrapText(ctx, text, maxWidth, Number.MAX_SAFE_INTEGER);
    if (lines.length <= limit(px)) return { lines, px };
  }
  const smallest = sizes[sizes.length - 1] ?? 12;
  ctx.font = font(smallest);
  return { lines: wrapText(ctx, text, maxWidth, limit(smallest)), px: smallest };
}

export function drawCenteredLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  centerX: number,
  centerY: number,
  fontPx: number,
  lineGap = LINE_GAP,
): void {
  const lineHeight = fontPx + lineGap;
  const startY = centerY - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((text, index) => ctx.fillText(text, centerX, startY + index * lineHeight));
}
