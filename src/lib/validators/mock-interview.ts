import { z } from "zod";
import { optionalIsoDateSchema, optionalTrimmedTextSchema } from "./common";

export const interviewTypeValues = [
  "Technical",
  "HR",
  "System Design",
] as const;

const scoreSchema = z
  .number({ error: "Score must be a whole number between 0 and 100" })
  .int("Score must be a whole number")
  .min(0, "Score must be between 0 and 100")
  .max(100, "Score must be between 0 and 100")
  .nullable()
  .optional();

export const mockInterviewSchema = z.object({
  interview_type: z.enum(interviewTypeValues),
  interviewer: optionalTrimmedTextSchema(120),
  problem_solving_score: scoreSchema,
  code_quality_score: scoreSchema,
  communication_score: scoreSchema,
  confidence_score: scoreSchema,
  feedback: optionalTrimmedTextSchema(3000),
  interview_date: optionalIsoDateSchema,
});

export const mockInterviewPatchSchema = mockInterviewSchema.partial();

export type MockInterviewInput = z.infer<typeof mockInterviewSchema>;
export type MockInterviewPatchInput = z.infer<typeof mockInterviewPatchSchema>;
