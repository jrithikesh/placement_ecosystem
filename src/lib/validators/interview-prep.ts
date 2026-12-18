import { z } from "zod";

const nonEmptyText = z.string().trim().min(1);

export const coreAlgorithmSchema = z.object({
  pattern: nonEmptyText,
  explanation: nonEmptyText,
  why_it_works: nonEmptyText,
  data_structures: z.array(nonEmptyText).min(1),
  time_complexity: nonEmptyText,
  space_complexity: nonEmptyText,
});

export const alternativeApproachSchema = z.object({
  name: nonEmptyText,
  explanation: nonEmptyText,
  time_complexity: nonEmptyText,
  space_complexity: nonEmptyText,
  trade_offs: nonEmptyText,
});

export const interviewVariationSchema = z.object({
  title: nonEmptyText,
  problem_statement: nonEmptyText,
  what_changes: nonEmptyText,
  expected_approach: nonEmptyText,
});

export const interviewPrepNotesSchema = z.object({
  core_algorithm: coreAlgorithmSchema,
  alternative_approaches: z.array(alternativeApproachSchema).max(2),
  variations: z.array(interviewVariationSchema).min(3).max(3),
  follow_up_questions: z.array(nonEmptyText).min(5).max(8),
  common_mistakes: z.array(nonEmptyText).min(2),
  edge_cases: z.array(nonEmptyText).min(2),
  interview_tips: z.array(nonEmptyText).min(2),
  generated_at: z.string().optional(),
  model: z.string().optional(),
});

export type InterviewPrepNotes = z.infer<typeof interviewPrepNotesSchema>;

export function parseCachedInterviewPrep(
  raw: unknown
): InterviewPrepNotes | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const parsed = interviewPrepNotesSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}
