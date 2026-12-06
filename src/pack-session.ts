import type { LoadedPack } from "./content-loader/load-pack";
import { isBetterGrade, parseGrade, type Grade } from "./core/grade";
import type { Command } from "./core/types";
import { STORAGE_KEYS, type StoragePort } from "./platform/storage";
import {
  buildPlayContent,
  cardLabel,
  initialSelection,
  movePack,
  selectStage,
  type PlayContent,
  type Selection,
} from "./play-content";
import type { BrandDefaults } from "./ui/branding";
import type { TitleInfo } from "./ui/title-screen";

const DEFAULT_PACK_ICON = "📦";

/**
 * 타이틀에서 고른 팩·판과 그 기록(최고 점수, 판별 최고 등급, 마지막 선택)을 관리한다
 * (Design dev-core-pack 6.1). 화면은 모르고 저장소만 안다.
 */
export class PackSession {
  private selection: Selection;
  private current: PlayContent;
  private bestCache: { key: string; value: number } | null = null;

  constructor(
    private readonly packs: readonly LoadedPack[],
    private readonly storage: StoragePort,
    private readonly defaults: BrandDefaults,
  ) {
    this.selection = initialSelection(packs, storage.get(STORAGE_KEYS.pack), (id) => this.savedStage(id));
    this.current = this.build();
  }

  get content(): PlayContent {
    return this.current;
  }

  get loaded(): LoadedPack {
    const loaded = this.packs[this.selection.packIndex] ?? this.packs[0];
    if (!loaded) throw new Error("팩이 없습니다");
    return loaded;
  }

  /** 타이틀 화면을 다시 그릴지 판단하는 열쇠 */
  get titleKey(): string {
    return `${this.current.pack.id}:${this.current.stage}`;
  }

  private savedStage(packId: string): number | null {
    const value = Number(this.storage.get(STORAGE_KEYS.stage(packId)));
    return Number.isInteger(value) && value > 0 ? value : null;
  }

  private build(): PlayContent {
    const content = buildPlayContent(this.loaded, this.selection.stage, this.defaults);
    this.storage.set(STORAGE_KEYS.pack, content.pack.id);
    this.storage.set(STORAGE_KEYS.stage(content.pack.id), String(content.stage));
    return content;
  }

  /** 선택을 바꾸고, 실제로 바뀌었으면 true */
  private change(next: Selection): boolean {
    if (next.packIndex === this.selection.packIndex && next.stage === this.selection.stage) return false;
    this.selection = next;
    this.current = this.build();
    return true;
  }

  movePack(direction: -1 | 1): boolean {
    return this.change(movePack(this.selection, this.packs, direction, (id) => this.savedStage(id)));
  }

  selectPack(index: number): boolean {
    const pack = this.packs[index]?.pack;
    if (!pack) return false;
    return this.change({ packIndex: index, stage: initialSelection([this.packs[index]!], pack.id, (id) => this.savedStage(id)).stage });
  }

  selectStage(stage: number): boolean {
    return this.change(selectStage(this.selection, this.packs, stage));
  }

  /** 연습장 화면의 키: ← → 팩, 1~4 판. 바뀌었으면 true (화면 다시 반영) */
  titleCommand(command: Command): boolean {
    if (command.type === "left") return this.movePack(-1);
    if (command.type === "right") return this.movePack(1);
    if (command.type === "choose") return this.selectStage(command.lane + 1);
    return false;
  }

  /** 화면이 매 프레임 묻는다 — 팩·판별로 기억해 두고 저장할 때만 새로 읽는다 (Design gap-c 4장) */
  readBest(): number {
    if (this.bestCache?.key !== this.titleKey) {
      this.bestCache = { key: this.titleKey, value: Number(this.storage.get(STORAGE_KEYS.best(this.current.pack.id, this.current.stage))) || 0 };
    }
    return this.bestCache.value;
  }

  private readGrade(stage: number): Grade | null {
    return parseGrade(this.storage.get(STORAGE_KEYS.grade(this.current.pack.id, stage)));
  }

  /** 판이 끝나면 최고 점수·최고 등급을 더 좋을 때만 저장 */
  recordResult(score: number, grade: Grade): void {
    const { pack, stage } = this.current;
    if (score > this.readBest()) this.storage.set(STORAGE_KEYS.best(pack.id, stage), String(score));
    this.bestCache = null;
    if (isBetterGrade(grade, this.readGrade(stage))) this.storage.set(STORAGE_KEYS.grade(pack.id, stage), grade);
  }

  /** 결과 화면의 틀린 카드 이름표 */
  labels(): Map<string, string> {
    return new Map([...this.current.cards].map(([id, card]) => [id, cardLabel(card)]));
  }

  titleInfo(): TitleInfo {
    return {
      brand: this.current.brand,
      packs: this.packs.map(({ pack }) => ({
        id: pack.id,
        title: pack.title,
        icon: pack.icon ?? DEFAULT_PACK_ICON,
        stageCount: pack.stages.length,
      })),
      selectedPack: this.selection.packIndex,
      stages: this.current.pack.stages.map((item) => ({ stage: item.stage, title: item.title, grade: this.readGrade(item.stage) })),
      selectedStage: this.current.stage,
      best: this.readBest(),
    };
  }
}
