import type { GameState, Language, Theme } from "../core/types";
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
  /** 터치 기기의 ⏸ 버튼 — 플레이 중 일시정지/계속 */
  onTogglePause: () => void;
  /** 언어 버튼 — 저장 후 새로 고침 */
  onToggleLanguage: () => void;
};

/** 버튼에는 "바꿀 언어"를 보여 준다 — 한국어 화면이면 EN */
const LANGUAGE_BUTTON: Record<Language, string> = { ko: "EN", en: "한" };

const PAUSE_ICON = { pause: "⏸", resume: "▶" } as const;

export type HudView = {
  state: GameState;
  best: number;
  theme: Theme;
  sfx: boolean;
  bgm: boolean;
  /** 판 플레이 중인가 (⏸ 버튼 활성) */
  playing: boolean;
  /** 이 판에 남은 문제 수 (Design round-feedback 1장) */
  remaining: number;
};

/** 틀림·힌트로 카드가 다시 들어갈 때 남은 수 배지가 빨갛게 보이는 시간 */
const REQUEUE_FLASH_MS = 600;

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
  private readonly pauseButton: HTMLButtonElement;
  private readonly languageButton: HTMLButtonElement;

  private readonly stage = requireElement("hud-stage");
  /** 게임판 왼쪽 위 "남은 n" 배지 */
  private readonly left = requireElement("round-left");
  private flashUntil = 0;

  constructor(stageTitle: string, handlers: HudHandlers, language: Language = "ko") {
    this.stage.textContent = stageTitle;
    requireElement("hud-score-label").textContent = t("hud.score");
    requireElement("hud-best-label").textContent = t("hud.best");
    requireElement("hud-combo-label").textContent = t("hud.combo");
    this.themeButton = bindButton("theme-toggle", "hud.theme", handlers.onToggleTheme);
    this.sfxButton = bindButton("sfx-toggle", "hud.sfx", handlers.onToggleSfx);
    this.bgmButton = bindButton("bgm-toggle", "hud.bgm", handlers.onToggleBgm);
    this.pauseButton = bindButton("pause-btn", "hud.pause", handlers.onTogglePause);
    this.languageButton = bindButton("lang-btn", "hud.language", handlers.onToggleLanguage);
    this.languageButton.textContent = LANGUAGE_BUTTON[language];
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
    this.pauseButton.textContent = view.state.status === "paused" ? PAUSE_ICON.resume : PAUSE_ICON.pause;
    // 플레이 중이 아닐 때(지도·결과)는 누를 일이 없으므로 흐리게
    this.pauseButton.disabled = !view.playing;
    this.pauseButton.classList.toggle("opacity-40", !view.playing);
    // 언어를 바꾸면 새로 고침되므로 플레이 중에는 잠근다 — 판이 날아가지 않게 (Design clarity-pass 4장)
    this.languageButton.disabled = view.playing;
    this.languageButton.classList.toggle("opacity-40", view.playing);
    this.bgmButton.dataset.off = String(!view.bgm);
    this.sfxButton.setAttribute("aria-pressed", String(view.sfx));
    this.bgmButton.setAttribute("aria-pressed", String(view.bgm));
    this.updateRemaining(view);
  }

  /**
   * 판 중에만 "남은 n". 틀리거나 힌트를 보면 그 카드가 뒤로 다시 들어가 숫자가 줄지 않는다 —
   * 그 순간 잠깐 빨갛게 해서 "다시 나온다"를 알려 준다 (Design round-feedback 5장 C2)
   */
  private updateRemaining(view: HudView): void {
    const show = view.playing && view.remaining > 0;
    this.left.classList.toggle("hidden", !show);
    if (!show) return;
    const now = performance.now();
    const feedback = view.state.feedback;
    const requeued = view.state.status === "resolving" && feedback !== null && (!feedback.correct || feedback.hinted);
    if (requeued && now >= this.flashUntil) this.flashUntil = now + REQUEUE_FLASH_MS;
    this.left.textContent = t("hud.left", { count: view.remaining });
    this.left.classList.toggle("bg-red-500", now < this.flashUntil);
  }
}
