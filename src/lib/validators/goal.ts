import { z } from "zod";
import { optionalIsoDateSchema } from "./common";

export const goalCategoryValues = [
  "DSA",
  "Project",
  "Mock Interview",
  "Aptitude",
  "Other",
] as const;

export const goalStatusValues = ["Active", "Completed", "Overdue"] as const;

export const goalObjectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Goal title must be at least 2 characters")
    .max(160, "Goal title must be at most 160 characters"),
  category: z.enum(goalCategoryValues),
  target_value: z
    .number({ error: "Target value must be a positive whole number" })
    .int("Target value must be a whole number")
    .positive("Target value must be greater than 0"),
  current_value: z
    .number({ error: "Current value must be a whole number" })
    .int("Current value must be a whole number")
    .min(0, "Current value cannot be negative"),
  deadline: optionalIsoDateSchema,
  status: z.enum(goalStatusValues),
});

export const goalSchema = goalObjectSchema.refine(
  (data) =>
    data.status !== "Completed" || data.current_value >= data.target_value,
  {
    message:
      "A goal cannot be marked Completed before current value reaches target value",
    path: ["status"],
  }
);

export const goalPatchSchema = goalObjectSchema.partial();

export function validateGoalConsistency(data: {
  target_value: number;
  current_value: number;
  status: (typeof goalStatusValues)[number];
}): string | null {
  if (data.status === "Completed" && data.current_value < data.target_value) {
    return "A goal cannot be marked Completed before current value reaches target value";
  }
  return null;
}

export function isGoalPastDeadline(
  deadline: string | null | undefined,
  status: (typeof goalStatusValues)[number],
  todayIso: string
): boolean {
  if (!deadline || status === "Completed") {
    return false;
  }
  return deadline < todayIso;
}

export type GoalInput = z.infer<typeof goalSchema>;
export type GoalPatchInput = z.infer<typeof goalPatchSchema>;
