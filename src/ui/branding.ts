import type { Category, Pack } from "../core/types";

export type ResolvedBrand = {
  title: string;
  subtitle: string;
  tagline: string;
};

export type BrandDefaults = {
  title: string;
  tagline: string;
};

/** 팩의 브랜드 값을 쓰고, 빠진 값은 기본값으로 채운다 (Design first-impression 1장) */
export function resolveBrand(pack: Pack, defaults: BrandDefaults): ResolvedBrand {
  return {
    title: pack.brand?.title ?? defaults.title,
    subtitle: pack.brand?.subtitle ?? pack.title,
    tagline: pack.brand?.tagline ?? defaults.tagline,
  };
}

/** 분류 라벨 → 아이콘. 아이콘이 없는 분류는 넣지 않는다 */
export function categoryIcons(categories: readonly Category[]): Map<string, string> {
  return new Map(categories.flatMap((category) => (category.icon ? [[category.label, category.icon] as const] : [])));
}

/** 카드 소속 줄 등에 쓰는 "아이콘 + 라벨" */
export function labelWithIcon(category: Category | undefined, fallback: string): string {
  if (!category) return fallback;
  return category.icon ? `${category.icon} ${category.label}` : category.label;
}
