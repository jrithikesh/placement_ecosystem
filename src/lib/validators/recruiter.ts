import { z } from "zod";
import {
  optionalHttpUrlSchema,
  optionalIsoDateSchema,
  optionalTrimmedTextSchema,
} from "./common";

export const employmentTypeValues = [
  "Full-Time",
  "Internship",
  "Full-Time + Internship",
  "Contract",
] as const;

export const workModeValues = ["On-Site", "Hybrid", "Remote"] as const;

export const jobStatusValues = ["Draft", "Published", "Closed"] as const;

export const jobApplicationStatusValues = [
  "Applied",
  "Under Review",
  "Shortlisted",
  "Rejected",
] as const;

export const recruiterRegisterSchema = z
  .object({
    recruiter_name: z
      .string()
      .trim()
      .min(2, "Recruiter name must be at least 2 characters")
      .max(120, "Recruiter name must be at most 120 characters"),
    designation: z
      .string()
      .trim()
      .min(2, "Designation must be at least 2 characters")
      .max(120, "Designation must be at most 120 characters"),
    official_email: z.string().trim().email("Enter a valid official email"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password must be at most 72 characters"),
    confirm_password: z.string().min(1, "Please confirm your password"),
    company_name: z
      .string()
      .trim()
      .min(2, "Company name must be at least 2 characters")
      .max(140, "Company name must be at most 140 characters"),
    industry: z
      .string()
      .trim()
      .min(2, "Industry must be at least 2 characters")
      .max(120, "Industry must be at most 120 characters"),
    company_website: optionalHttpUrlSchema,
    company_description: optionalTrimmedTextSchema(1000),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export type RecruiterRegisterInput = z.infer<typeof recruiterRegisterSchema>;

export const recruiterOnboardingSchema = z.object({
  recruiter_name: z
    .string()
    .trim()
    .min(2, "Recruiter name must be at least 2 characters")
    .max(120),
  designation: z
    .string()
    .trim()
    .min(2, "Designation must be at least 2 characters")
    .max(120),
  official_email: z.string().trim().email("Enter a valid official email"),
  company_name: z
    .string()
    .trim()
    .min(2, "Company name must be at least 2 characters")
    .max(140),
  industry: z
    .string()
    .trim()
    .min(2, "Industry must be at least 2 characters")
    .max(120),
  company_website: optionalHttpUrlSchema,
  company_description: optionalTrimmedTextSchema(1000),
});

export type RecruiterOnboardingInput = z.infer<typeof recruiterOnboardingSchema>;

export const jobCreateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Job title must be at least 3 characters")
    .max(140, "Job title must be at most 140 characters"),
  description: z
    .string()
    .trim()
    .min(20, "Job description must be at least 20 characters")
    .max(4000, "Job description must be at most 4000 characters"),
  employment_type: z.enum(employmentTypeValues),
  required_skills: z
    .array(z.string().trim().min(1).max(60))
    .min(1, "Add at least one required skill or technology")
    .max(20, "Limit required skills to 20 items"),
  preferred_skills: z
    .array(z.string().trim().min(1).max(60))
    .max(20, "Limit preferred skills to 20 items")
    .default([]),
  eligibility_criteria: optionalTrimmedTextSchema(600),
  min_cgpa: z
    .number({ error: "Enter a valid minimum CGPA" })
    .min(0, "Minimum CGPA cannot be negative")
    .max(10, "Minimum CGPA cannot exceed 10")
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? null : v)),
  min_aptitude_score: z
    .number({ error: "Enter a valid minimum aptitude percentage" })
    .int("Minimum aptitude score must be a whole number")
    .min(0, "Minimum aptitude score cannot be negative")
    .max(100, "Minimum aptitude score cannot exceed 100")
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? null : v)),
  min_dsa_solved: z
    .number({ error: "Enter a valid minimum solved DSA count" })
    .int("Minimum solved DSA problems must be a whole number")
    .min(0, "Minimum solved DSA count cannot be negative")
    .max(2000, "Minimum solved DSA count is too high")
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? null : v)),
  application_deadline: optionalIsoDateSchema,
  location: z
    .string()
    .trim()
    .min(2, "Location is required")
    .max(120, "Location must be at most 120 characters"),
  work_mode: z.enum(workModeValues),
  openings: z
    .number({ error: "Openings must be a positive integer" })
    .int("Openings must be a whole number")
    .min(1, "Openings must be at least 1")
    .max(500, "Openings cannot exceed 500"),
  status: z.enum(jobStatusValues).default("Draft"),
});

export type JobCreateInput = z.infer<typeof jobCreateSchema>;

export const jobUpdateSchema = jobCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export const studentConsentSchema = z.object({
  is_discoverable: z.boolean(),
  share_display_name: z.boolean(),
  share_education: z.boolean(),
  share_aptitude_summary: z.boolean(),
  share_interview_summary: z.boolean(),
  share_profile_links: z.boolean(),
});

export type StudentConsentInput = z.infer<typeof studentConsentSchema>;

export const jobApplicationCreateSchema = z.object({
  job_id: z.string().uuid("Invalid opportunity ID"),
  cover_note: optionalTrimmedTextSchema(1000),
});

export const jobApplicationStatusUpdateSchema = z.object({
  status: z.enum(["Applied", "Under Review", "Shortlisted", "Rejected"]),
});

export const recruiterNoteCreateSchema = z.object({
  note: z
    .string()
    .trim()
    .min(2, "Note must be at least 2 characters")
    .max(1500, "Note must be at most 1500 characters"),
});
