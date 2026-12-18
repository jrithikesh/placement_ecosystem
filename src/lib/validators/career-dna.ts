import { z } from "zod";
import { optionalTrimmedTextSchema } from "./common";

const stringTagArray = z
  .array(z.string().trim().min(1).max(80))
  .max(20)
  .default([]);

export const careerPreferencesSchema = z.object({
  preferred_roles: stringTagArray,
  areas_of_interest: stringTagArray,
  preferred_technologies: stringTagArray,
  career_direction: optionalTrimmedTextSchema(500),
});

export type CareerPreferencesInput = z.infer<typeof careerPreferencesSchema>;

const nonEmptyLine = z.string().trim().min(1);

export const careerDnaNarrativeSchema = z.object({
  executive_summary: nonEmptyLine,
  strength_synthesis: nonEmptyLine,
  role_strategy: nonEmptyLine,
  gap_focus_note: nonEmptyLine,
  generated_at: z.string().optional(),
  model: z.string().optional(),
});

export type CareerDnaNarrative = z.infer<typeof careerDnaNarrativeSchema>;
