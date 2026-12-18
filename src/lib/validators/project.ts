import { z } from "zod";
import { optionalHttpUrlSchema, optionalTrimmedTextSchema } from "./common";

export const projectStatusValues = ["In Progress", "Completed"] as const;

export const projectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Project title must be at least 2 characters")
    .max(140, "Project title must be at most 140 characters"),
  description: optionalTrimmedTextSchema(2000),
  tech_stack: z
    .array(z.string().trim().min(1).max(50))
    .max(25)
    .nullable()
    .optional(),
  status: z.enum(projectStatusValues),
  repo_url: optionalHttpUrlSchema,
  live_url: optionalHttpUrlSchema,
});

export const projectPatchSchema = projectSchema.partial();

export type ProjectInput = z.infer<typeof projectSchema>;
export type ProjectPatchInput = z.infer<typeof projectPatchSchema>;
