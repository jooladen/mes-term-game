import * as z from "zod";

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
  output: nonEmpty,
  inputs: z.array(nonEmpty).min(1),
  owner: nonEmpty,
  aliases: z.array(nonEmpty),
  why: nonEmpty,
  source: nonEmpty,
  stage: z.number().int().positive(),
});

export const termsSchema = z.array(termSchema);
