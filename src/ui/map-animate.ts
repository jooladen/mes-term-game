import { el } from "./dom";

// 공장 지도 움직임 — 🚚 토큰 이동, ✉️ 봉투 비행 (Design factory-map 7-3, is-gate 3장). map-screen.ts 300줄 기준으로 분리

export type TokenMove = { fromId: string; toId: string; envelope: boolean };
export type AnimateKind = "token" | "envelope";

const TOKEN_MOVE_MS = 600;
const ENVELOPE_MS = 900;
/** 봉투 2단(IS 관문 → ERP 구역) — 가까워서 짧게 */
const ENVELOPE_HOP_MS = 500;

/** 토큰이 칸 왼쪽 위에 설 때 왼쪽 끝에서 떨어지는 거리 — 오른쪽의 "＋"·▼ 연결과 겹치지 않게 (폭 390 실측) */
const TOKEN_INSET_PX = 14;

const nodeSelector = (id: string): string => `[data-node="${id}"]`;

/** anchor "center" = 칸 위 가운데(봉투), "left" = 칸 왼쪽 위(🚚 토큰) */
function placeAt(container: HTMLElement, mover: HTMLElement, selector: string, anchor: "center" | "left" = "center"): void {
  const target = container.querySelector<HTMLElement>(selector);
  if (!target) return;
  const box = container.getBoundingClientRect();
  const rect = target.getBoundingClientRect();
  const x = anchor === "left" ? rect.left + TOKEN_INSET_PX : rect.left + rect.width / 2;
  mover.style.left = `${x - box.left}px`;
  mover.style.top = `${rect.top - box.top}px`;
}

/** 봉투 한 구간 비행 — 포물선(위로 솟았다 내려옴). fadeAfter면 도착 뒤 사라진다 */
function flyTo(container: HTMLElement, envelope: HTMLElement, selector: string, ms: number, fadeAfter: boolean): void {
  envelope.style.transition = `left ${ms}ms cubic-bezier(0.3, 0, 0.3, 1), top ${ms}ms cubic-bezier(0.5, -0.6, 0.5, 1)` + (fadeAfter ? `, opacity 300ms ${ms}ms` : "");
  placeAt(container, envelope, selector);
  if (fadeAfter) envelope.style.opacity = "0";
}

/**
 * ★ = MES가 IS에 POST → IS가 ERP로 (Design is-gate 3장).
 * 봉투: ★ 칸 → 🔗 IS 관문 → 🏢 ERP 구역. 관문이 없는 지도면 ERP로 바로
 */
function flyEnvelope(container: HTMLElement, fromId: string, onAnimate: (kind: AnimateKind) => void): void {
  const envelope = el("span", "pointer-events-none absolute z-40 -translate-x-1/2 -translate-y-1/2 text-2xl", "✉️");
  container.append(envelope);
  placeAt(container, envelope, nodeSelector(fromId));
  const viaIs = container.querySelector("[data-is]") !== null;
  requestAnimationFrame(() => {
    onAnimate("envelope");
    if (!viaIs) return flyTo(container, envelope, "[data-erp]", ENVELOPE_MS, true);
    flyTo(container, envelope, "[data-is]", ENVELOPE_MS, false);
    window.setTimeout(() => flyTo(container, envelope, "[data-erp]", ENVELOPE_HOP_MS, true), ENVELOPE_MS);
  });
}

/** 토큰 이동·봉투 비행 — 화면에 붙은 뒤 위치를 재서 움직인다 */
export function animateMap(container: HTMLElement, token: HTMLElement, tokenAt: string, move: TokenMove | null, onAnimate: (kind: AnimateKind) => void): void {
  requestAnimationFrame(() => {
    placeAt(container, token, nodeSelector(move?.fromId ?? tokenAt), "left");
    if (!move) return;
    requestAnimationFrame(() => {
      onAnimate("token");
      token.style.transition = `left ${TOKEN_MOVE_MS}ms ease-in-out, top ${TOKEN_MOVE_MS}ms ease-in-out`;
      placeAt(container, token, nodeSelector(move.toId), "left");
      if (move.envelope) flyEnvelope(container, move.fromId, onAnimate);
    });
  });
}
