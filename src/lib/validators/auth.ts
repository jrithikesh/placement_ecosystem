import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(120, "Full name must be at most 120 characters"),
    email: z.string().trim().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password must be at most 72 characters"),
    confirm_password: z.string().min(1, "Please confirm your password"),
    department: z
      .string()
      .trim()
      .min(2, "Department must be at least 2 characters")
      .max(100, "Department must be at most 100 characters"),
    graduation_year: z
      .number({ error: "Enter a valid graduation year" })
      .int("Graduation year must be a whole number")
      .min(2000, "Graduation year must be 2000 or later")
      .max(2040, "Graduation year must be 2040 or earlier"),
    cgpa: z
      .number({ error: "Enter a valid CGPA between 0 and 10" })
      .min(0, "CGPA cannot be negative")
      .max(10, "CGPA cannot exceed 10"),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
