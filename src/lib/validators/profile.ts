import { z } from "zod";
import { optionalHttpUrlSchema, optionalTrimmedTextSchema } from "./common";

export const profileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(120, "Full name must be at most 120 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  department: optionalTrimmedTextSchema(100),
  graduation_year: z
    .number({ error: "Enter a valid graduation year" })
    .int("Graduation year must be a whole number")
    .min(2000, "Graduation year must be 2000 or later")
    .max(2040, "Graduation year must be 2040 or earlier")
    .nullable()
    .optional(),
  cgpa: z
    .number({ error: "Enter a valid CGPA between 0 and 10" })
    .min(0, "CGPA cannot be negative")
    .max(10, "CGPA cannot exceed 10")
    .nullable()
    .optional(),
  target_role: optionalTrimmedTextSchema(120),
  target_companies: z
    .array(z.string().trim().min(1).max(80))
    .max(20)
    .nullable()
    .optional(),
  github_url: optionalHttpUrlSchema,
  linkedin_url: optionalHttpUrlSchema,
  leetcode_url: optionalHttpUrlSchema,
  resume_url: optionalHttpUrlSchema,
});

export const profileUpdateSchema = profileSchema.omit({ email: true });
export const profilePatchSchema = profileUpdateSchema.partial();

export type ProfileInput = z.infer<typeof profileSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type ProfilePatchInput = z.infer<typeof profilePatchSchema>;
