import { z } from "zod";

export const arenaRound1SubmitSchema = z.object({
  roundNumber: z.literal(1),
  answers: z.record(z.string(), z.number().int().min(0).max(3)),
  elapsedSeconds: z.number().int().min(0).max(3600),
  timedOut: z.boolean().optional().default(false),
});

export const arenaRound2SubmitSchema = z.object({
  roundNumber: z.literal(2),
  language: z.enum(["TypeScript", "Python", "Java", "C++", "Pseudocode"]),
  code: z.string().max(15000),
  explanation: z.string().max(6000),
  timeComplexity: z.string().trim().max(80),
  spaceComplexity: z.string().trim().max(80),
  elapsedSeconds: z.number().int().min(0).max(3600),
  timedOut: z.boolean().optional().default(false),
});

export const arenaRound3SubmitSchema = z.object({
  roundNumber: z.literal(3),
  answers: z.record(z.string(), z.string().max(5000)),
  elapsedSeconds: z.number().int().min(0).max(3600),
  timedOut: z.boolean().optional().default(false),
});

export const arenaRound4SubmitSchema = z.object({
  roundNumber: z.literal(4),
  selectedProjectId: z.string().uuid().nullable().optional(),
  answers: z.record(z.string(), z.string().max(5000)),
  elapsedSeconds: z.number().int().min(0).max(3600),
  timedOut: z.boolean().optional().default(false),
});

export const arenaRound5SubmitSchema = z.object({
  roundNumber: z.literal(5),
  answers: z.record(z.string(), z.string().max(5000)),
  elapsedSeconds: z.number().int().min(0).max(3600),
  timedOut: z.boolean().optional().default(false),
});

export const arenaRoundSubmitSchema = z.discriminatedUnion("roundNumber", [
  arenaRound1SubmitSchema,
  arenaRound2SubmitSchema,
  arenaRound3SubmitSchema,
  arenaRound4SubmitSchema,
  arenaRound5SubmitSchema,
]);

export const arenaPatchSessionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("abandon"),
  }),
  z.object({
    action: z.literal("select_project"),
    projectId: z.string().uuid().nullable(),
  }),
  z.object({
    action: z.literal("save_draft"),
    roundNumber: z.union([
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
      z.literal(5),
    ]),
    elapsedSeconds: z.number().int().min(0).max(3600),
    payload: z.unknown(),
  }),
]);

export const aiArenaEvaluationSchema = z.object({
  score: z.number().min(0).max(100),
  rubric: z
    .array(
      z.object({
        criterion: z.string().trim().min(2).max(80),
        score: z.number().min(0).max(100),
      })
    )
    .min(2)
    .max(6),
  strengths: z.array(z.string().trim().min(4).max(300)).min(1).max(5),
  weaknesses: z.array(z.string().trim().min(4).max(300)).min(1).max(5),
  detailed_feedback: z.string().trim().min(20).max(1500),
  suggested_improvements: z.array(z.string().trim().min(4).max(300)).min(1).max(5),
  question_notes: z
    .array(
      z.object({
        question_id: z.string().trim().min(1).max(60),
        explanation: z.string().trim().min(5).max(500),
        misconception_note: z.string().trim().max(400).optional(),
      })
    )
    .optional(),
});

export const aiProjectQuestionsSchema = z.object({
  questions: z
    .array(
      z.object({
        focusArea: z.enum([
          "Architecture",
          "Trade-offs",
          "Challenge",
          "Scaling",
          "Improvement",
        ]),
        prompt: z.string().trim().min(15).max(400),
      })
    )
    .min(3)
    .max(5),
});
