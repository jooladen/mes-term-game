import type { GameState, Theme } from "../core/types";
import { t } from "./i18n";

export function requireElement<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`#${id} 요소가 없습니다`);
  return node as T;
}

const THEME_ICON: Record<Theme, string> = { dark: "☀️", light: "🌙" };

/** 상단 HUD — 판 제목, 점수, 최고 점수, 연속 정답, 테마 토글 */
export class Hud {
  private readonly score = requireElement("hud-score");
  private readonly best = requireElement("hud-best");
  private readonly combo = requireElement("hud-combo");
  private readonly themeButton = requireElement<HTMLButtonElement>("theme-toggle");

  constructor(stageTitle: string, onToggleTheme: () => void) {
    requireElement("hud-stage").textContent = stageTitle;
    requireElement("hud-score-label").textContent = t("hud.score");
    requireElement("hud-best-label").textContent = t("hud.best");
    requireElement("hud-combo-label").textContent = t("hud.combo");
    this.themeButton.setAttribute("aria-label", t("hud.theme"));
    this.themeButton.title = t("hud.theme");
    this.themeButton.addEventListener("click", () => {
      onToggleTheme();
      // 포커스가 남으면 Space·Enter가 버튼을 다시 눌러 테마가 바뀌므로 해제
      this.themeButton.blur();
    });
  }

  update(state: GameState, best: number, theme: Theme): void {
    this.score.textContent = String(state.score);
    this.best.textContent = String(best);
    this.combo.textContent = String(state.combo);
    this.themeButton.textContent = THEME_ICON[theme];
  }
}
