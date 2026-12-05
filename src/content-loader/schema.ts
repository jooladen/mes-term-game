import * as z from "zod";
import { FLOWS, LANGUAGES, SYSTEMS } from "../core/types";

const nonEmpty = z.string().trim().min(1);

export const categorySchema = z.object({ id: nonEmpty, label: nonEmpty, icon: nonEmpty.optional() });

export const brandSchema = z.object({
  title: nonEmpty.optional(),
  subtitle: nonEmpty.optional(),
  tagline: nonEmpty.optional(),
});

export const packSchema = z.object({
  id: nonEmpty,
  title: nonEmpty,
  version: nonEmpty,
  icon: nonEmpty.optional(),
  brand: brandSchema.optional(),
  /** 실습장(시뮬레이터) 주소 — public/ 기준 (Design simulator-link 1장) */
  lab: nonEmpty.optional(),
  lang: z.enum(LANGUAGES).optional(),
  categories: z.array(categorySchema),
  stages: z.array(z.object({ stage: z.number().int().positive(), title: nonEmpty })).min(1),
});

export const termSchema = z.object({
  id: nonEmpty,
  name: nonEmpty,
  nameEn: nonEmpty,
  category: nonEmpty,
  does: nonEmpty,
  // 없으면 관계 문제를 만들지 않는다 (Design dev-core-pack 3장)
  output: nonEmpty.optional(),
  inputs: z.array(nonEmpty).min(1).optional(),
  owner: nonEmpty,
  aliases: z.array(nonEmpty),
  why: nonEmpty,
  source: nonEmpty,
  stage: z.number().int().positive(),
});

export const termsSchema = z.array(termSchema);

const DISTRACTOR_COUNT = 3;

/** 직접 쓴 문제지 한 장 (Design dev-core-pack 2장) */
export const authoredQuestionSchema = z.object({
  id: nonEmpty,
  stage: z.number().int().positive(),
  prompt: nonEmpty,
  answer: nonEmpty,
  distractors: z.array(nonEmpty).length(DISTRACTOR_COUNT),
  explain: nonEmpty,
  system: z.enum(SYSTEMS).optional(),
  toErp: z.boolean().optional(),
  flow: z.enum(FLOWS).optional(),
  source: nonEmpty,
});

export const questionsSchema = z.array(authoredQuestionSchema);

/** 공장 지도 (`map.json`, 선택 파일 — Design factory-map 2장) */
const needItemSchema = z.object({ item: nonEmpty, giver: nonEmpty, note: nonEmpty.optional() });

const buttonCardSchema = z.object({
  id: nonEmpty,
  label: nonEmpty,
  icon: nonEmpty,
  system: z.enum(SYSTEMS).optional(),
  toErp: z.boolean().optional(),
  flow: z.enum(FLOWS).optional(),
  holds: nonEmpty,
  needs: z.array(needItemSchema).min(1),
  next: nonEmpty,
  can: nonEmpty,
  source: nonEmpty,
  caution: nonEmpty.optional(),
  questionIds: z.array(nonEmpty).default([]),
  /** 칸을 깨면 결과 화면에 뜨는 짧은 회의 대화 (Design meeting-scene 1장) */
  meeting: z.array(z.object({ who: nonEmpty, line: nonEmpty })).min(1).max(4).optional(),
});

export const mapSchema = z.object({
  givers: z.array(nonEmpty).length(DISTRACTOR_COUNT + 1),
  laps: z.array(z.object({ lap: z.number().int().positive(), title: nonEmpty, nodeIds: z.array(nonEmpty).min(1) })).min(1),
  nodes: z.array(buttonCardSchema).min(1),
  incidents: z.array(z.object({ id: nonEmpty, title: nonEmpty, nodeId: nonEmpty, questionIds: z.array(nonEmpty).min(1) })).default([]),
  // 끝 공백까지 접두어의 일부 ("Prev button: ") — trim하면 버튼 이름 앞에 공백이 남는다
  previousPrefix: z.string().min(1).optional(),
  baseIds: z.array(nonEmpty).optional(),
  groups: z.array(z.array(nonEmpty).min(2)).optional(),
});
