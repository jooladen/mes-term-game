import * as z from "zod";
import { FLOWS, SYSTEMS } from "../core/types";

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
