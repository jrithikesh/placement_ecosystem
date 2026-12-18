import { z } from "zod";

export const selectGitHubRepositorySchema = z.object({
  repository_id: z
    .number({ error: "Select a valid GitHub repository" })
    .int("Repository ID must be a positive integer")
    .positive("Repository ID must be positive"),
  full_name: z
    .string()
    .trim()
    .regex(
      /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/,
      "Repository full_name must be in owner/repo format"
    ),
});

export type SelectGitHubRepositoryInput = z.infer<
  typeof selectGitHubRepositorySchema
>;
