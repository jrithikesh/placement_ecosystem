import { z } from "zod";
import { optionalIsoDateSchema } from "./common";

export const aptitudeSectionValues = [
  "Quantitative",
  "Logical",
  "Verbal",
  "Mixed",
] as const;

export const aptitudeTestObjectSchema = z.object({
  section: z.enum(aptitudeSectionValues),
  total_questions: z
    .number({ error: "Total questions must be a whole number" })
    .int("Total questions must be a whole number")
    .positive("Total questions must be greater than 0"),
  correct_answers: z
    .number({ error: "Correct answers must be a whole number" })
    .int("Correct answers must be a whole number")
    .min(0, "Correct answers cannot be negative"),
  time_taken_minutes: z
    .number({ error: "Time taken must be a positive number of minutes" })
    .int("Time taken must be a whole number")
    .positive("Time taken must be greater than 0"),
  test_date: optionalIsoDateSchema,
});

export const aptitudeTestSchema = aptitudeTestObjectSchema.refine(
  (data) => data.correct_answers <= data.total_questions,
  {
    message: "Correct answers cannot exceed total questions",
    path: ["correct_answers"],
  }
);

export const aptitudeTestPatchSchema = aptitudeTestObjectSchema.partial();

export function validateAptitudeConsistency(data: {
  total_questions: number;
  correct_answers: number;
}): string | null {
  if (data.correct_answers > data.total_questions) {
    return "Correct answers cannot exceed total questions";
  }
  return null;
}

export type AptitudeTestInput = z.infer<typeof aptitudeTestSchema>;
export type AptitudeTestPatchInput = z.infer<typeof aptitudeTestPatchSchema>;
