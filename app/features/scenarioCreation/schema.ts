import { z } from "zod";

export const EffectSchema = z.object({
  type: z.string(),
  value: z.number()
});

export const ScenarioSchema = z.object({
  metadata: z.object({
    title: z.string(),
    language: z.string()
  }),
  nodes: z.array(z.object({
    id: z.string(),
    title: z.string(),
    text: z.string()
  }))
});
