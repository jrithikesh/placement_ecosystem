import { z } from "zod";

const nonEmptyLine = z.string().trim().min(1);

export const riskNarrativeSchema = z.object({
  risk_summary: nonEmptyLine,
  top_gaps_explained: nonEmptyLine,
  recovery_guidance: nonEmptyLine,
  generated_at: z.string().optional(),
  model: z.string().optional(),
});

export type RiskNarrative = z.infer<typeof riskNarrativeSchema>;
