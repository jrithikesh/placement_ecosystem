import { z } from "zod";
import {
  optionalHttpUrlSchema,
  optionalIsoDateSchema,
  optionalTrimmedTextSchema,
} from "./common";

export const DSA_TOPICS = [
  "Arrays",
  "Strings",
  "Linked Lists",
  "Stacks",
  "Queues",
  "Trees",
  "Graphs",
  "Dynamic Programming",
  "Greedy",
  "Binary Search",
  "Recursion",
] as const;

export const dsaDifficultyValues = ["Easy", "Medium", "Hard"] as const;

export const dsaStatusValues = [
  "Solved",
  "Attempted",
  "Needs Revision",
  "Synced from GitHub",
] as const;

export const dsaAttemptSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Problem title must be at least 2 characters")
    .max(160, "Problem title must be at most 160 characters"),
  platform: z
    .string()
    .trim()
    .min(2, "Platform is required")
    .max(60, "Platform must be at most 60 characters"),
  problem_url: optionalHttpUrlSchema,
  topic: z
    .string()
    .trim()
    .min(2, "Topic is required")
    .max(80, "Topic must be at most 80 characters"),
  difficulty: z
    .union([z.enum(dsaDifficultyValues), z.null()])
    .optional()
    .default("Medium"),
  status: z.enum(dsaStatusValues),
  notes: optionalTrimmedTextSchema(2000),
  ai_interview_notes: z.record(z.string(), z.unknown()).nullable().optional(),
  solved_at: optionalIsoDateSchema,
});

export const dsaAttemptPatchSchema = dsaAttemptSchema.partial();

export type DsaAttemptInput = z.infer<typeof dsaAttemptSchema>;
export type DsaAttemptPatchInput = z.infer<typeof dsaAttemptPatchSchema>;
