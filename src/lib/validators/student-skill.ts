import { z } from "zod";
import { optionalTrimmedTextSchema } from "./common";

export const SKILL_CATEGORIES = [
  "Language",
  "Framework",
  "Core CS",
  "Tool",
] as const;

export const skillProficiencyValues = [
  "Beginner",
  "Intermediate",
  "Advanced",
] as const;

export const studentSkillSchema = z.object({
  skill_name: z
    .string()
    .trim()
    .min(1, "Skill name is required")
    .max(80, "Skill name must be at most 80 characters"),
  category: optionalTrimmedTextSchema(60),
  proficiency: z.enum(skillProficiencyValues),
  evidence_note: optionalTrimmedTextSchema(500),
});

export const studentSkillPatchSchema = studentSkillSchema.partial();

export type StudentSkillInput = z.infer<typeof studentSkillSchema>;
export type StudentSkillPatchInput = z.infer<typeof studentSkillPatchSchema>;
