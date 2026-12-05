import type { GameState, Theme } from "../core/types";
import { t, type MessageKey } from "./i18n";

export function requireElement<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`#${id} 요소가 없습니다`);
  return node as T;
}

const THEME_ICON: Record<Theme, string> = { dark: "☀️", light: "🌙" };
const SFX_ICON = { on: "🔊", off: "🔇" } as const;
const BGM_ICON = "🎵";

export type HudHandlers = {
  onToggleTheme: () => void;
  onToggleSfx: () => void;
  onToggleBgm: () => void;
};

export type HudView = {
  state: GameState;
  best: number;
  theme: Theme;
  sfx: boolean;
  bgm: boolean;
};

function bindButton(id: string, labelKey: MessageKey, onClick: () => void): HTMLButtonElement {
  const button = requireElement<HTMLButtonElement>(id);
  button.setAttribute("aria-label", t(labelKey));
  button.title = t(labelKey);
  button.addEventListener("click", () => {
    onClick();
    // 포커스가 남으면 Space·Enter가 버튼을 다시 눌러 설정이 또 바뀌므로 해제
    button.blur();
  });
  return button;
}

/** 상단 HUD — 판 제목, 점수, 최고 점수, 연속 정답, 효과음·배경음악·테마 토글 */
export class Hud {
  private readonly score = requireElement("hud-score");
  private readonly best = requireElement("hud-best");
  private readonly combo = requireElement("hud-combo");
  private readonly themeButton: HTMLButtonElement;
  private readonly sfxButton: HTMLButtonElement;
  private readonly bgmButton: HTMLButtonElement;

  private readonly stage = requireElement("hud-stage");

  constructor(stageTitle: string, handlers: HudHandlers) {
    this.stage.textContent = stageTitle;
    requireElement("hud-score-label").textContent = t("hud.score");
    requireElement("hud-best-label").textContent = t("hud.best");
    requireElement("hud-combo-label").textContent = t("hud.combo");
    this.themeButton = bindButton("theme-toggle", "hud.theme", handlers.onToggleTheme);
    this.sfxButton = bindButton("sfx-toggle", "hud.sfx", handlers.onToggleSfx);
    this.bgmButton = bindButton("bgm-toggle", "hud.bgm", handlers.onToggleBgm);
  }

  /** 타이틀에서 팩·판을 바꾸면 상단 제목도 바뀐다 */
  setStageTitle(title: string): void {
    this.stage.textContent = title;
  }

  update(view: HudView): void {
    this.score.textContent = String(view.state.score);
    this.best.textContent = String(view.best);
    this.combo.textContent = String(view.state.combo);
    this.themeButton.textContent = THEME_ICON[view.theme];
    this.sfxButton.textContent = view.sfx ? SFX_ICON.on : SFX_ICON.off;
    this.sfxButton.dataset.off = String(!view.sfx);
    this.bgmButton.textContent = BGM_ICON;
    this.bgmButton.dataset.off = String(!view.bgm);
    this.sfxButton.setAttribute("aria-pressed", String(view.sfx));
    this.bgmButton.setAttribute("aria-pressed", String(view.bgm));
  }
}
